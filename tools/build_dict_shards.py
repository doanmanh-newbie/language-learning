#!/usr/bin/env python3
"""
Băm kho từ điển CVDICT 122.596 mục từ data/zh/hanflash_zh.sqlite
thành các mảnh JSON tĩnh dưới zh/data/dict/ để chạy 100% trên Firebase Hosting (không cần server.py).

Cấu trúc mảnh (nhẹ, tổng ~350 file):
  - zh/data/dict/meta.json          : thông tin tổng số mục, cấu hình băm
  - zh/data/dict/hz/<00..3f>.json   : 64 mảnh theo (codepoint(ký tự đầu) % 64), hỗ trợ cả giản thể & phồn thể
  - zh/data/dict/py/<p2>.json       : mảnh theo 2 chữ cái đầu của py_plain (a-z), sắp sẵn theo rank
  - zh/data/dict/vi/<p2>.json       : mảnh theo 2 chữ cái đầu của cụm nghĩa Việt / âm Hán Việt (tối đa 1200 mục phổ biến/mảnh)

Định dạng mỗi mục (mảng gọn để tiết kiệm băng thông):
  [simp, py, hv, vi_short, hsk, trad_or_empty, cl_or_empty, py_plain]
"""
import json
import os
import re
import shutil
import sqlite3
import unicodedata
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(ROOT, 'data', 'zh', 'hanflash_zh.sqlite')
OUT_DIR = os.path.join(ROOT, 'zh', 'data', 'dict')
HZ_BUCKETS = 64
MAX_VI_PER_BUCKET = 1800

STOP_VI = {
    'va', 'la', 'cua', 'cho', 'voi', 'trong', 'mot', 'cac', 'nhung', 'nguoi', 'cai', 'khi',
    'den', 'tu', 've', 'ra', 'vao', 'len', 'xuong', 'co', 'khong', 'duoc', 'bi', 'lam', 'di',
    'theo', 'nhu', 'hay', 'hoac', 'de', 'tai', 'o', 'tren', 'duoi', 'sau', 'truoc', 'giua',
    'rat', 'qua', 'da', 'se', 'dang', 'con', 'cung', 'chi', 'lai', 'them', 'moi', 'nay', 'do',
    'kia', 'nao', 'gi', 'ai', 'sao', 'vi', 'nen', 'ma', 'thi', 'neu', 'tuy', 'nhung', 'bo',
    'su', 'tinh', 'loai', 'thu', 'nhom', 'phan', 'cach', 'dung', 'noi', 'viet', 'doc', 'xem',
}


def norm_ascii(s: str) -> str:
    if not s:
        return ''
    s = s.replace('đ', 'd').replace('Đ', 'd')
    s = unicodedata.normalize('NFD', s)
    s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    return re.sub(r'[^a-z0-9 ]+', ' ', s.lower()).strip()


def clean_vi_short(vi: str, vi_short: str) -> str:
    s = (vi_short or vi or '').strip()
    if len(s) > 120:
        s = s[:117].rsplit(' ', 1)[0] + '…'
    return s


def main():
    if not os.path.exists(DB_PATH):
        raise SystemExit(f'Missing DB: {DB_PATH}')

    if os.path.exists(OUT_DIR):
        shutil.rmtree(OUT_DIR)
    for sub in ('hz', 'py', 'vi'):
        os.makedirs(os.path.join(OUT_DIR, sub), exist_ok=True)

    con = sqlite3.connect(DB_PATH)
    cur = con.cursor()
    rows = cur.execute(
        """
        SELECT simp, trad, py, py_plain, hv, vi, vi_short, vi_norm, hv_norm, cl, hsk, rank
        FROM entries
        ORDER BY CASE WHEN hsk > 0 THEN hsk ELSE 99 END ASC, rank ASC, length(simp) ASC
        """
    ).fetchall()
    con.close()

    hz_shards = defaultdict(list)
    py_shards = defaultdict(list)
    vi_shards = defaultdict(list)
    vi_seen = defaultdict(set)

    total = 0
    for simp, trad, py, py_plain, hv, vi, vi_short, vi_norm, hv_norm, cl, hsk, rank in rows:
        if not simp:
            continue
        total += 1
        vs = clean_vi_short(vi, vi_short)
        tr = trad if (trad and trad != simp) else ''
        pyp = (py_plain or '').replace(' ', '').lower()
        rec = [simp, py or '', hv or '', vs, int(hsk or 0), tr, cl or '', pyp]

        # 1. Hanzi shard (by first char of simp, and also trad if different first char)
        b_simp = f'{ord(simp[0]) % HZ_BUCKETS:02x}'
        hz_shards[b_simp].append(rec)
        if tr and tr[0] != simp[0]:
            b_trad = f'{ord(tr[0]) % HZ_BUCKETS:02x}'
            hz_shards[b_trad].append(rec)

        # 2. Pinyin shard (by first 2 ASCII letters of py_plain)
        py_alpha = re.sub(r'[^a-z]', '', pyp)
        if py_alpha:
            p2 = py_alpha[:2] if len(py_alpha) >= 2 else (py_alpha + '_')
            py_shards[p2].append(rec)

        # 3. Vietnamese + Han-Viet shard (by 2-letter prefix of first token of hv_norm & key tokens of vi_norm)
        keys = set()
        hvn = norm_ascii(hv_norm or hv or '')
        if hvn:
            toks = [t for t in hvn.split() if len(t) >= 2]
            if toks:
                keys.add(toks[0][:2])
                if len(toks) >= 2 and len(toks[1]) >= 2:
                    keys.add(toks[1][:2])
        vin = norm_ascii(vi_norm or vs or '')
        if vin:
            # First clause before ';' or ','
            head = re.split(r'[;,(]', (vi_short or vi or ''))[0]
            htoks = [t for t in norm_ascii(head).split() if len(t) >= 2 and t not in STOP_VI]
            for t in htoks[:3]:
                keys.add(t[:2])
        for k in keys:
            if not re.match(r'^[a-z]{2}$', k):
                continue
            if len(vi_shards[k]) < MAX_VI_PER_BUCKET and simp not in vi_seen[k]:
                vi_seen[k].add(simp)
                vi_shards[k].append(rec)

    file_count = 0
    total_bytes = 0

    def dump_shard(rel_path, data):
        nonlocal file_count, total_bytes
        p = os.path.join(OUT_DIR, rel_path)
        raw = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
        with open(p, 'w', encoding='utf-8') as f:
            f.write(raw)
        file_count += 1
        total_bytes += len(raw.encode('utf-8'))

    for k, arr in hz_shards.items():
        dump_shard(os.path.join('hz', f'{k}.json'), arr)
    for k, arr in py_shards.items():
        dump_shard(os.path.join('py', f'{k}.json'), arr)
    for k, arr in vi_shards.items():
        dump_shard(os.path.join('vi', f'{k}.json'), arr)

    meta = {
        'v': 1,
        'total': total,
        'hzBuckets': HZ_BUCKETS,
        'pyKeys': sorted(py_shards.keys()),
        'viKeys': sorted(vi_shards.keys()),
    }
    dump_shard('meta.json', meta)

    print(
        f'Built static CVDICT shards: {total:,} entries -> {file_count} files '
        f'({len(hz_shards)} hz, {len(py_shards)} py, {len(vi_shards)} vi), '
        f'{total_bytes / 1024 / 1024:.2f} MB uncompressed'
    )


if __name__ == '__main__':
    main()
