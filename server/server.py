"""Máy chủ HánFlash: phục vụ web tĩnh + API từ điển tiếng Trung (SQLite).

Chạy:   python server/server.py            (mặc định http://localhost:5179)
        python server/server.py --port 8080 --host 0.0.0.0

API:
  GET /api/zh/health
  GET /api/zh/search?q=<chữ Hán | pinyin | nghĩa Việt | âm Hán Việt>&limit=30
  GET /api/zh/word?w=<chữ Hán>      chi tiết từ: các mục từ điển, từng chữ, câu ví dụ

Database tạo bởi:  python tools/build_zh.py
Chỉ dùng thư viện chuẩn của Python.
"""
import argparse
import json
import re
import sqlite3
import sys
import threading
import unicodedata
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / 'data' / 'zh' / 'hanflash_zh.sqlite'
HAN = re.compile(r'[㐀-鿿豈-﫿]')
BLOCKED = ('/data/', '/tools/', '/server/', '/.git', '/.claude/')
ENTRY_COLS = 'simp, trad, py, hv, vi_short, vi, cl, hsk'

_local = threading.local()


def db():
    if not hasattr(_local, 'con'):
        con = sqlite3.connect(f'file:{DB_PATH}?mode=ro', uri=True, check_same_thread=False)
        con.row_factory = sqlite3.Row
        _local.con = con
    return _local.con


def fold(s):
    s = unicodedata.normalize('NFD', s.lower()).replace('đ', 'd')
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn')


def entry(r):
    return {'hz': r['simp'], 'trad': r['trad'] if r['trad'] != r['simp'] else '', 'py': r['py'], 'hv': r['hv'],
            'vi': r['vi_short'], 'viFull': r['vi'], 'cl': r['cl'], 'hsk': r['hsk']}


def search(q, limit):
    q = q.strip()[:40]
    if not q:
        return []
    con, seen, out = db(), set(), []

    def add(rows):
        for r in rows:
            key = (r['simp'], r['py'])
            if key not in seen and len(out) < limit:
                seen.add(key)
                out.append(entry(r))

    if HAN.search(q):
        han = ''.join(HAN.findall(q))
        add(con.execute(f'SELECT {ENTRY_COLS} FROM entries WHERE simp=? OR trad=? ORDER BY proper, rank', (han, han)))
        add(con.execute(f'SELECT {ENTRY_COLS} FROM entries WHERE simp LIKE ? ORDER BY proper, rank LIMIT ?',
                        (han + '%', limit)))
        add(con.execute(f'SELECT {ENTRY_COLS} FROM entries WHERE simp LIKE ? ORDER BY proper, rank LIMIT ?',
                        ('%' + han + '%', limit)))
        return out

    plain = re.sub(r'[^a-z]', '', fold(q).replace('ü', 'v').replace('u:', 'v'))
    folded, low = fold(q), q.lower()
    sel = f'SELECT {ENTRY_COLS} FROM entries WHERE '
    steps = []  # (câu lệnh, tham số) theo thứ tự ưu tiên; dừng khi đủ kết quả
    if plain:
        steps.append((sel + 'py_plain=? ORDER BY proper, rank LIMIT ?', (plain, limit)))
    if low != folded:  # có dấu tiếng Việt: ưu tiên khớp đúng dấu
        steps += [
            (sel + 'hv_norm=? AND lower(hv)=? AND rank < 100 ORDER BY rank', (folded, low)),
            (sel + "rank < 100 AND (lower(vi_short)=? OR lower(vi_short) LIKE ? OR lower(vi_short) LIKE ?) "
                   'ORDER BY rank LIMIT ?', (low, low + ';%', '%; ' + low + '%', limit)),
            (sel + 'hv_norm=? AND lower(hv)=? ORDER BY proper, rank LIMIT ?', (folded, low, limit)),
            (sel + 'rank < 100 AND lower(vi) LIKE ? ORDER BY rank, length(vi) LIMIT ?', ('%' + low + '%', limit)),
        ]
    # âm Hán Việt khớp trọn (vd "hoc sinh", "học sinh")
    steps.append((sel + 'hv_norm=? ORDER BY proper, rank LIMIT ?', (folded, limit)))
    if len(folded) >= 2:  # nghĩa tiếng Việt: ưu tiên từ có trong HSK
        steps.append((sel + 'rank < 100 AND vi_norm LIKE ? ORDER BY rank, length(vi) LIMIT ?',
                      ('%' + folded + '%', limit)))
    if plain and len(plain) >= 2:
        steps.append((sel + 'py_plain LIKE ? ORDER BY proper, rank LIMIT ?', (plain + '%', limit)))
    broad = None
    if len(folded) >= 2:  # quét toàn bộ nghĩa: chậm, chỉ chạy khi còn ít kết quả
        broad = (sel + 'vi_norm LIKE ? ORDER BY proper, rank, length(vi) LIMIT ?', ('%' + folded + '%', limit))
    for sql, params in steps:
        if len(out) >= limit:
            break
        add(con.execute(sql, params))
    if broad and len(out) < 10:
        add(con.execute(*broad))
    return out


def word(w):
    w = ''.join(HAN.findall(w))[:12]
    if not w:
        return None
    con = db()
    entries = [entry(r) for r in con.execute(
        f'SELECT {ENTRY_COLS} FROM entries WHERE simp=? OR trad=? ORDER BY proper, rank', (w, w))]
    chars = {}
    for c in dict.fromkeys(w):
        r = con.execute('SELECT * FROM chars WHERE c=?', (c,)).fetchone()
        if r:
            chars[c] = {k: r[k] for k in r.keys()}
    sents = [dict(r) for r in con.execute(
        "SELECT s.zh, s.py, s.vi, s.en FROM word_sentences ws JOIN sentences s ON s.id = ws.sid "
        "WHERE ws.word=? ORDER BY s.vi = '', s.diff, length(s.zh) LIMIT 8", (w,))]
    if not sents:
        sents = [dict(r) for r in con.execute(
            "SELECT zh, py, vi, en FROM sentences WHERE zh LIKE ? ORDER BY vi = '', diff, length(zh) LIMIT 8",
            ('%' + w + '%',))]
    return {'word': w, 'entries': entries, 'chars': chars, 'sentences': sents}


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.webmanifest': 'application/manifest+json',
                      '.js': 'text/javascript', '.json': 'application/json'}

    def log_message(self, fmt, *args):
        if '/api/' in (self.path or ''):
            sys.stderr.write('%s %s\n' % (self.log_date_time_string(), fmt % args))

    def send_json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False).encode('utf8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urlparse(self.path)
        if u.path.startswith('/api/'):
            return self.api(u)
        if any(u.path.startswith(b) for b in BLOCKED):
            return self.send_error(404)
        return super().do_GET()

    def api(self, u):
        qs = parse_qs(u.query)
        try:
            if not DB_PATH.exists():
                return self.send_json({'error': 'Chưa có database. Chạy: python tools/build_zh.py'}, 503)
            if u.path == '/api/zh/health':
                n = db().execute('SELECT count(*) FROM entries').fetchone()[0]
                return self.send_json({'ok': True, 'entries': n})
            if u.path == '/api/zh/search':
                limit = max(1, min(60, int((qs.get('limit') or ['30'])[0])))
                return self.send_json({'results': search((qs.get('q') or [''])[0], limit)})
            if u.path == '/api/zh/word':
                res = word((qs.get('w') or [''])[0])
                return self.send_json(res if res else {'error': 'Không có chữ Hán'}, 200 if res else 400)
            return self.send_json({'error': 'Không có API này'}, 404)
        except (sqlite3.Error, ValueError) as ex:
            return self.send_json({'error': str(ex)}, 500)


def main():
    for st in (sys.stdout, sys.stderr):
        try:
            st.reconfigure(encoding='utf-8', errors='replace')
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser()
    ap.add_argument('--port', type=int, default=5179)
    ap.add_argument('--host', default='127.0.0.1')
    a = ap.parse_args()
    srv = ThreadingHTTPServer((a.host, a.port), partial(Handler, directory=str(ROOT)))
    print(f'HánFlash đang chạy: http://localhost:{a.port}/zh/  (Ctrl+C để dừng)', flush=True)
    if not DB_PATH.exists():
        print('Cảnh báo: chưa có database — chạy python tools/build_zh.py để bật từ điển đầy đủ.', flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
