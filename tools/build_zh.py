"""Gộp 6 nguồn dữ liệu tiếng Trung thành database cho HánFlash.

Nguồn (tải vào data/raw/, xem README):
  cvdict/CVDICT.u8                 Từ điển Trung–Việt (CC BY-SA 4.0)
  hsk/complete.json                Từ vựng HSK 2.0 / 3.0 (MIT)
  hanviet/src/hanvietData.js       Âm Hán Việt theo pinyin (MIT)
  makemeahanzi/dictionary.txt      Cấu tạo chữ, bộ thủ, thành phần gợi âm (LGPL / Arphic)
  hanzi-writer/{lib,data}          Thứ tự nét (MIT / Arphic)
  tatoeba/*.tsv.bz2                Câu ví dụ (CC BY 2.0 FR)
  unihan/Unihan.zip                (tùy chọn) bổ sung âm Hán Việt khi thiếu

Kết quả:
  data/zh/hanflash_zh.sqlite       Database đầy đủ cho backend (server/server.py)
  zh/data/hsk.json                 Từ vựng HSK 3.0 cấp 1–7 (7 = 7–9) cho giao diện
  zh/data/work.json                Từ vựng tiếng Trung công việc
  zh/data/chars.json               Thông tin từng chữ: Hán Việt, bộ thủ, cấu tạo, gợi âm
  zh/data/sentences.json           Câu ví dụ cho từng từ (pinyin tự động)
  zh/data/strokes/<chữ>.json       Dữ liệu nét (chỉ những chữ dùng trong app)
  zh/vendor/hanzi-writer.min.js

Chạy:  python tools/build_zh.py
"""
import bz2
import json
import re
import shutil
import sqlite3
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / 'data' / 'raw'
DB_PATH = ROOT / 'data' / 'zh' / 'hanflash_zh.sqlite'
WEB = ROOT / 'zh' / 'data'
VENDOR = ROOT / 'zh' / 'vendor'

HAN = re.compile(r'[㐀-鿿豈-﫿]')


def log(*a):
    print(*a, flush=True)


# ---------------------------------------------------------------- pinyin
MARKS = {'a': 'āáǎà', 'e': 'ēéěè', 'i': 'īíǐì', 'o': 'ōóǒò', 'u': 'ūúǔù', 'ü': 'ǖǘǚǜ'}


def norm_num(s):
    """Chuẩn hóa pinyin số về dạng khóa: chữ thường, ü viết là 'u:'."""
    return s.strip().lower().replace('ü', 'u:').replace('v', 'u:')


def syl_to_mark(syl):
    """'xue2' -> 'xué', 'lu:4' -> 'lǜ', 'ma5' -> 'ma'."""
    s = syl.strip()
    m = re.fullmatch(r"([a-zA-Zü:]+)([1-5])?", s)
    if not m:
        return s
    base, tone = m.group(1), int(m.group(2) or 5)
    upper = base[:1].isupper()
    base = base.lower().replace('u:', 'ü').replace('v', 'ü')
    if tone == 5:
        out = base
    else:
        idx = -1
        for v in 'ae':
            if v in base:
                idx = base.index(v)
                break
        if idx < 0 and 'ou' in base:
            idx = base.index('o')
        if idx < 0:
            for i in range(len(base) - 1, -1, -1):
                if base[i] in 'aeiouü':
                    idx = i
                    break
        out = base if idx < 0 else base[:idx] + MARKS[base[idx]][tone - 1] + base[idx + 1:]
    return out[:1].upper() + out[1:] if upper else out


SYL = re.compile(r"[a-zA-Zü:]+[1-5]?")


def syllables(py_num):
    return SYL.findall(py_num.replace('·', ' '))


def nums_to_marks(py_num):
    return ' '.join(syl_to_mark(s) for s in syllables(py_num))


def strip_tone(s):
    # Đổi ü (kể cả ǖǘǚǜ) thành v TRƯỚC khi tách dấu: NFD sẽ xóa cả dấu hai chấm của ü (nǚ → nu).
    s = re.sub('[üǖǘǚǜ]', 'v', re.sub('[ÜǕǗǙǛ]', 'V', unicodedata.normalize('NFC', s)))
    s = unicodedata.normalize('NFD', s)
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn')


# Sửa tay pinyin sai trong nguồn (pinyin có dấu, cách nhau theo âm tiết; 儿 cuốn lưỡi viết 'r').
PY_FIX = {
    '不一会儿': 'bù yī huì r', '着眼于': 'zhuó yǎn yú',
    '吧': 'ba', '吗': 'ma', '呢': 'ne', '啊': 'a', '的': 'de', '了': 'le', '着': 'zhe',
}
# Bổ sung nghĩa tiếng Việt & Hán Việt cho các mục từ ghép không có sẵn trong CVDICT.
VI_FIX = {
    '车上': 'trên xe', '这时候': 'lúc này', '送到': 'giao đến, đưa đến', '不一会儿': 'một lát sau, chẳng mấy chốc',
    '不太': 'không quá, không lắm', '见过': 'đã từng gặp, đã từng thấy', '放到': 'đặt vào, để vào',
    '能不能': 'có thể… không', '眼里': 'trong mắt', '有劲儿': 'có sức, sung sức; thú vị',
    '城里': 'trong thành phố', '一番': 'một phen, một hồi', '很难说': 'khó mà nói trước',
    '指着': 'chỉ vào; trông cậy vào', '致力于': 'dốc sức vào, cống hiến cho', '怀着': 'mang theo, ấp ủ (tâm trạng)',
    '飞往': 'bay tới', '不肯': 'không chịu, không bằng lòng', '不如说': 'chi bằng nói là, đúng hơn là',
    '趁着': 'nhân lúc, tranh thủ lúc', '不予': 'không cho phép, không cấp', '公益性': 'tính công ích',
    '定为': 'ấn định là, quy định là', '不难': 'không khó', '不利于': 'bất lợi cho, có hại cho',
    '难以想象': 'khó mà tưởng tượng nổi', '说起来': 'nói ra thì, nhắc tới thì', '着眼于': 'chú trọng vào, hướng tới',
}
HV_FIX = {'着眼于': 'trước nhãn ư', '照相机': 'chiếu tướng cơ'}


def plain_py(py):
    return re.sub(r'[^a-z]', '', strip_tone(py.lower()).replace('u:', 'v'))


def vi_norm(s):
    s = unicodedata.normalize('NFD', s.lower()).replace('đ', 'd')
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn')


# ---------------------------------------------------------------- Hán Việt
def load_hanviet():
    src = (RAW / 'hanviet' / 'src' / 'hanvietData.js').read_text(encoding='utf8')
    return json.loads(src[src.index('{'):src.rindex('}') + 1])


def load_unihan_vi():
    """kVietnamese của Unihan: chỉ dùng làm phương án cuối vì lẫn nhiều âm Nôm."""
    z = RAW / 'unihan' / 'Unihan.zip'
    out = {}
    if not z.exists():
        return out
    import zipfile
    with zipfile.ZipFile(z) as f:
        for line in f.read('Unihan_Readings.txt').decode('utf8').splitlines():
            p = line.split('\t')
            if len(p) == 3 and p[1] == 'kVietnamese':
                out[chr(int(p[0][2:], 16))] = p[2].split()[0]
    return out


class HanViet:
    def __init__(self):
        self.data = load_hanviet()
        self.unihan = load_unihan_vi()
        self.override = {}  # chữ -> âm (lấy từ kho từ vựng biên soạn tay)

    def char(self, chars, py):
        """chars: danh sách ứng viên (phồn thể trước), py: pinyin số của âm tiết."""
        key = norm_num(py)
        base = re.sub(r'\d', '', key)
        for c in chars:
            d = self.data.get(c)
            if not d:
                continue
            if d.get('*'):
                return d['*'][0]
            if key and d.get(key):
                return d[key][0]
            for t in '12345':
                if base and d.get(base + t):
                    return d[base + t][0]
        for c in chars:
            for v in (self.data.get(c) or {}).values():
                if v:
                    return v[0]
        for c in chars:
            if c in self.unihan:
                return self.unihan[c]
        return ''

    def word(self, simp, trad, py_num, alt=()):
        syls = syllables(py_num)
        s, t = list(simp), list(trad or simp)
        alts = [list(a) for a in alt if len(a) == len(simp)]
        if len(syls) != len(s):
            return ''
        if len(t) != len(s):
            t = s
        out = []
        for i, syl in enumerate(syls):
            if not HAN.match(s[i]):
                out.append(s[i])
                continue
            ov = self.override.get((s[i], syl_to_mark(syl).lower()))
            out.append(ov or self.char([t[i], *[a[i] for a in alts], s[i]], syl) or '?')
        return ' '.join(out)


# ---------------------------------------------------------------- CVDICT
CV_LINE = re.compile(r'^(\S+) (\S+) \[([^\]]*)\] /(.*)/\s*$')
CL_RE = re.compile(r'^(?:lượng từ|LT)\s*:\s*(.+)$')
XREF = re.compile(r'(?:[^\s|/\[\]]+\|)?([^\s|/\[\]]+)\[[a-zA-Z:1-5 ,]+\]')


def clean_sense(s):
    """'自個兒|自个儿[zi4 ge3 r5]' -> '自个儿'."""
    return XREF.sub(r'\1', s).strip()


def load_cvdict():
    by_simp = defaultdict(list)
    rows = []
    for line in (RAW / 'cvdict' / 'CVDICT.u8').read_text(encoding='utf8').splitlines():
        if line.startswith('#'):
            continue
        m = CV_LINE.match(line)
        if not m:
            continue
        trad, simp, py, senses = m.groups()
        senses = [x.strip() for x in senses.split('/') if x.strip()]
        cls, keep = [], []
        for s in senses:
            cm = CL_RE.match(s)
            if cm:
                cls += [re.sub(r'\[.*?\]', '', x).split('|')[-1].strip() for x in re.split(r',\s*', cm.group(1))]
            else:
                keep.append(clean_sense(s))
        e = {'trad': trad, 'simp': simp, 'py': py, 'senses': keep, 'cl': [c for c in cls if c],
             'proper': py[:1].isupper()}
        by_simp[simp].append(e)
        rows.append(e)
    return by_simp, rows


def short_vi(senses, limit=70):
    """Nghĩa ngắn gọn cho thẻ từ: bỏ nghĩa 'biến thể…', ghép tối đa 3 nghĩa."""
    good = [s for s in senses if not re.match(r'^(biến thể|dạng cổ|viết tắt của|xem )', s)] or senses
    out = ''
    for s in good[:3]:
        nxt = (out + '; ' + s) if out else s
        if len(nxt) > limit and out:
            break
        out = nxt
    return out


VARIANT = re.compile(r'^biến thể (?:er hoá |cũ |)của (\S+)')


def resolve_vi(e, by_simp, limit=70):
    """Nếu nghĩa chỉ là 'biến thể của X' thì lấy nghĩa của X."""
    v = short_vi(e['senses'], limit)
    m = VARIANT.match(v)
    if m and by_simp.get(m.group(1)):
        tgt = best_entry([x for x in by_simp[m.group(1)] if x is not e] or by_simp[m.group(1)])
        v2 = short_vi(tgt['senses'], limit)
        if v2 and not VARIANT.match(v2):
            return v2
    return v


def best_entry(cands):
    return sorted(cands, key=lambda e: (e['proper'], -len(e['senses'])))[0]


def cv_lookup(by_simp, simp, py_num):
    cands = by_simp.get(simp, [])
    if not cands:
        return None
    key = norm_num(py_num).replace(' ', '')
    exact = [e for e in cands if norm_num(e['py']).replace(' ', '') == key]
    return best_entry(exact or cands)


# ---------------------------------------------------------------- makemeahanzi
def load_mmah():
    out = {}
    for line in (RAW / 'makemeahanzi' / 'dictionary.txt').read_text(encoding='utf8').splitlines():
        if line.strip():
            d = json.loads(line)
            out[d['character']] = d
    return out


# ---------------------------------------------------------------- curated
def load_curated():
    """Từ vựng biên soạn tay trong zh/js/data.js: âm Hán Việt và nghĩa đã soát."""
    src = (ROOT / 'zh' / 'js' / 'data.js').read_text(encoding='utf8')
    block = src.split('const VOCAB_RAW = `', 1)[1].split('`', 1)[0]
    out = {}
    for line in block.strip().splitlines():
        p = line.split('|')
        if len(p) >= 4:
            out[p[0]] = {'py': p[1], 'hv': p[2], 'vi': p[3]}
    return out


def split_marked(simp, marked, mmah):
    """Tách pinyin có dấu viết liền ('jiànguò') thành từng âm tiết theo cách đọc từng chữ."""
    s = marked.replace(' ', '').lower()
    ts = strip_tone(s)
    out = []

    def go(i, pos):
        if i == len(simp):
            return pos == len(s)
        c = simp[i]
        cands = {strip_tone(p.lower()) for p in (mmah.get(c) or {}).get('pinyin', [])}
        if c == '儿':
            cands.add('r')
        for cand in sorted(cands, key=len, reverse=True):
            cand = re.sub(r'[^a-zv]', '', cand)
            if cand and ts.startswith(cand, pos):
                out.append(s[pos:pos + len(cand)])
                if go(i + 1, pos + len(cand)):
                    return True
                out.pop()
        return False
    return out if go(0, 0) else None


def marks_to_num(syl):
    t = 5
    for k, v in MARKS.items():
        for i, ch in enumerate(v):
            if ch in syl:
                t = i + 1
    base = strip_tone(syl).replace('v', 'u:')
    return base + str(t)


def pick_form(forms, simp, mmah, by_simp):
    """Chọn cách đọc chính của từ đa âm: chữ đơn theo makemeahanzi, từ ghép theo mục CVDICT nhiều nghĩa nhất."""
    if len(forms) == 1:
        return forms[0]
    if len(simp) == 1 and (mmah.get(simp) or {}).get('pinyin'):
        want = mmah[simp]['pinyin'][0].lower()
        for f in forms:
            if nums_to_marks(f['transcriptions']['numeric']).lower() == want:
                return f

    def score(f):
        key = norm_num(f['transcriptions']['numeric']).replace(' ', '')
        es = [e for e in by_simp.get(simp, []) if norm_num(e['py']).replace(' ', '') == key and not e['proper']]
        return max((len(e['senses']) for e in es), default=0) + len(f.get('meanings', [])) / 10
    return max(forms, key=score)


# ---------------------------------------------------------------- build
def main():
    for st in (sys.stdout, sys.stderr):
        try:
            st.reconfigure(encoding='utf-8', errors='replace')
        except (AttributeError, ValueError):
            pass
    for need in ['cvdict/CVDICT.u8', 'hsk/complete.json', 'hanviet/src/hanvietData.js',
                 'makemeahanzi/dictionary.txt', 'hanzi-writer/data', 'tatoeba/cmn_sentences.tsv.bz2']:
        if not (RAW / need).exists():
            sys.exit(f'Thiếu {RAW / need}. Xem README mục "Dữ liệu tiếng Trung".')

    WEB.mkdir(parents=True, exist_ok=True)
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)

    log('• Đọc CVDICT…')
    by_simp, cv_rows = load_cvdict()
    log(f'  {len(cv_rows)} mục')
    hv = HanViet()
    curated = load_curated()
    for hz, c in curated.items():
        hs, ps = c['hv'].split(), c['py'].split()
        if len(hs) == len(hz) == len(ps):
            for ch, h, y in zip(hz, hs, ps):
                hv.override.setdefault((ch, y.lower()), h)
    mmah = load_mmah()
    word_py = {}  # pinyin ưu tiên khi phân đoạn câu: HSK trước, rồi CVDICT

    # ---- HSK 3.0
    log('• Đọc HSK…')
    hsk_raw = json.loads((RAW / 'hsk' / 'complete.json').read_text(encoding='utf8'))
    hsk_words, hsk_level = [], {}
    for e in hsk_raw:
        lv = [int(x.split('-')[1]) for x in e['level'] if x.startswith('new-')]
        if not lv:
            continue
        lv = min(lv)
        simp = e['simplified']
        f = pick_form(e['forms'], simp, mmah, by_simp)
        raw_num = f['transcriptions']['numeric']
        if re.search(r'[^\x00-\x7f]', raw_num) or len(syllables(raw_num)) != len(simp):
            parts = split_marked(simp, re.sub(r'[1-5]', '', f['transcriptions']['pinyin']), mmah)
            py_num = ' '.join(marks_to_num(x) for x in parts) if parts else raw_num
        else:
            py_num = ' '.join(syllables(raw_num))
        py = nums_to_marks(py_num).lower() if len(syllables(py_num)) == len(simp) else             re.sub(r'\s+', ' ', f['transcriptions']['pinyin'].strip()).lower()
        if simp in PY_FIX:
            py = PY_FIX[simp]
            py_num = ' '.join(marks_to_num(x) for x in py.split())
        trad = f.get('traditional') or simp
        cur = curated.get(simp)
        cv = cv_lookup(by_simp, simp, py_num)
        if cur and plain_py(cur['py']) == plain_py(py):
            hvw, vi, en = cur['hv'], cur['vi'], ''
        else:
            hvw = HV_FIX.get(simp) or hv.word(simp, trad, py_num, [x['trad'] for x in by_simp.get(simp, [])])
            vi = VI_FIX.get(simp) or (resolve_vi(cv, by_simp) if cv else '')
            en = '' if vi else '; '.join(f['meanings'][:2])
        cl = '、'.join(dict.fromkeys((cv or {}).get('cl', [])))
        hsk_words.append({'hz': simp, 'py': py, 'hv': hvw, 'vi': vi, 'en': en, 'lv': lv,
                          'freq': e.get('frequency') or 999999, 'cl': cl, 'trad': trad if trad != simp else ''})
        hsk_level[simp] = min(lv, hsk_level.get(simp, 99))
        word_py.setdefault(simp, py)
    hsk_words.sort(key=lambda w: (w['lv'], w['freq']))
    log(f'  {len(hsk_words)} từ HSK 3.0 · thiếu nghĩa Việt: {sum(1 for w in hsk_words if not w["vi"])}'
        f' · thiếu Hán Việt: {sum(1 for w in hsk_words if not w["hv"] or "?" in w["hv"])}')

    # ---- tiếng Trung công việc
    log('• Từ vựng công việc…')
    groups, cur_g = [], None
    for line in (ROOT / 'tools' / 'zh_work_words.txt').read_text(encoding='utf8').splitlines():
        line = line.strip()
        if line.startswith('## '):
            k, name, icon = [x.strip() for x in line[3:].split('|')]
            cur_g = {'id': k, 'name': name, 'icon': icon, 'words': []}
            groups.append(cur_g)
        elif line and not line.startswith('#') and cur_g:
            cur_g['words'].append(line)
    work_words, missing = [], []
    for g in groups:
        for item in g['words']:
            parts = [x.strip() for x in item.split('|')]
            simp = parts[0]
            if len(parts) == 3:  # nhập tay: chữ|pinyin số|nghĩa
                work_words.append({'hz': simp, 'py': nums_to_marks(parts[1]).lower(),
                                   'hv': hv.word(simp, simp, parts[1]), 'vi': parts[2], 'en': '',
                                   'lv': hsk_level.get(simp, 0), 'freq': 0, 'cl': '', 'trad': '', 'g': g['id']})
                continue
            cands = [e for e in by_simp.get(simp, []) if not e['proper']] or by_simp.get(simp, [])
            if not cands:
                missing.append(simp)
                continue
            e = best_entry(cands)
            py = word_py.get(simp) or nums_to_marks(e['py']).lower()
            cur = curated.get(simp)
            work_words.append({'hz': simp, 'py': py, 'hv': cur['hv'] if cur else hv.word(simp, e['trad'], e['py']),
                               'vi': cur['vi'] if cur else short_vi(e['senses']), 'en': '',
                               'lv': hsk_level.get(simp, 0), 'freq': 0, 'cl': '、'.join(dict.fromkeys(e['cl'])),
                               'trad': e['trad'] if e['trad'] != simp else '', 'g': g['id']})
    if missing:
        log('  không có trong CVDICT:', ' '.join(missing))
    log(f'  {len(work_words)} từ trong {len(groups)} nhóm')

    # ---- bổ sung pinyin từ CVDICT cho phân đoạn câu
    for e in sorted(cv_rows, key=lambda e: (e['proper'], -len(e['senses']))):
        if e['simp'] not in word_py and len(e['simp']) <= 6:
            p = nums_to_marks(e['py'])
            word_py[e['simp']] = p if e['proper'] else p.lower()
    for c, d in mmah.items():
        if c not in word_py and d.get('pinyin'):
            word_py[c] = d['pinyin'][0]

    # ---- chữ
    log('• Thông tin chữ…')
    char_set = set()
    for w in hsk_words + work_words:
        char_set.update(c for c in w['hz'] if HAN.match(c))
    for hz in curated:
        char_set.update(c for c in hz if HAN.match(c))
    for c in list(char_set):  # thêm thành phần nghĩa / âm để tra ngược
        et = (mmah.get(c) or {}).get('etymology') or {}
        for k in ('semantic', 'phonetic'):
            for x in et.get(k) or '':
                if HAN.match(x):
                    char_set.add(x)
    chars = {}
    for c in sorted(char_set):
        d = mmah.get(c, {})
        py = (d.get('pinyin') or [''])[0] or word_py.get(c, '')
        cvx = sorted(by_simp.get(c, []), key=lambda e: (e['proper'], -len(e['senses'])))
        same = [e for e in cvx if plain_py(nums_to_marks(e['py'])) == plain_py(py)
                and nums_to_marks(e['py']).lower() == py.lower()]
        main_e = (same or cvx or [None])[0]
        trad = main_e['trad'] if main_e else c
        py_num = main_e['py'] if main_e else ''
        hvc = hv.override.get((c, py.lower())) or hv.char([trad, *[x['trad'] for x in cvx], c], py_num)
        vi = resolve_vi(main_e, by_simp, 48) if main_e else ''
        et = d.get('etymology') or {}
        chars[c] = [py, hvc, vi, d.get('radical', ''), d.get('decomposition', ''),
                    et.get('type', ''), et.get('semantic', ''), et.get('phonetic', ''), et.get('hint', ''),
                    d.get('definition', '')]
    log(f'  {len(chars)} chữ · thiếu Hán Việt: {sum(1 for v in chars.values() if not v[1])}')

    # ---- câu ví dụ
    log('• Câu ví dụ Tatoeba…')
    simp_chars = set(''.join(e['simp'] for e in cv_rows))
    trad_only = set(''.join(e['trad'] for e in cv_rows)) - simp_chars

    def read_tsv(name, cols=3):
        p = RAW / 'tatoeba' / name
        if not p.exists():
            return []
        out = []
        try:
            with bz2.open(p, 'rt', encoding='utf8') as f:
                for l in f:
                    if l.count('\t') >= cols - 1:
                        out.append(l.rstrip('\n').split('\t'))
        except (EOFError, OSError) as ex:
            log(f'  {name} bị hỏng ({ex}); dùng {len(out)} dòng đọc được')
        return out

    cmn = {int(r[0]): r[2] for r in read_tsv('cmn_sentences.tsv.bz2')}
    vie_links, eng_links = defaultdict(list), defaultdict(list)
    for r in read_tsv('cmn-vie_links.tsv.bz2', 2):
        vie_links[int(r[0])].append(int(r[1]))
    for r in read_tsv('cmn-eng_links.tsv.bz2', 2):
        eng_links[int(r[0])].append(int(r[1]))
    need_vi = {i for v in vie_links.values() for i in v}
    need_en = {i for v in eng_links.values() for i in v}
    vie = {int(r[0]): r[2] for r in read_tsv('vie_sentences.tsv.bz2') if int(r[0]) in need_vi}
    eng = {int(r[0]): r[2] for r in read_tsv('eng_sentences.tsv.bz2') if int(r[0]) in need_en}
    log(f'  {len(cmn)} câu tiếng Trung · {len(vie)} bản dịch Việt · {len(eng)} bản dịch Anh')

    PUNCT = {'，': ',', '。': '.', '？': '?', '！': '!', '：': ':', '；': ';', '、': ',', '“': '"', '”': '"',
             '（': '(', '）': ')', '…': '…', '—': '-', '《': '«', '》': '»'}

    def segment(s):
        # Khớp dài nhất hai chiều, chọn cách tách ít mảnh hơn (hòa thì lấy chiều ngược):
        # chiều xuôi tách 我没洗头发 thành 洗头|发 (fā), chiều ngược tách đúng 洗|头发 (tóufa).
        fwd, i = [], 0
        while i < len(s):
            for L in range(min(6, len(s) - i), 0, -1):
                t = s[i:i + L]
                if L == 1 or t in word_py:
                    fwd.append(t)
                    i += L
                    break
        bwd, j = [], len(s)
        while j > 0:
            for L in range(min(6, j), 0, -1):
                t = s[j - L:j]
                if L == 1 or t in word_py:
                    bwd.insert(0, t)
                    j -= L
                    break
        singles = lambda ts: sum(1 for t in ts if len(t) == 1)
        return fwd if (len(fwd), singles(fwd)) < (len(bwd), singles(bwd)) else bwd

    def sent_py(toks):
        out = []
        for t in toks:
            if t in PUNCT or t in ',.?!:;':
                if out:
                    out[-1] += PUNCT.get(t, t)
                continue
            if HAN.match(t[0]):
                p = word_py.get(t) or ' '.join(word_py.get(c, '?') for c in t)
                out.append(p.replace(' ', ''))
            elif t.strip():
                out.append(t)
        s = ' '.join(out)
        return s[:1].upper() + s[1:]

    sentences, by_word = [], defaultdict(list)
    hsk_set = {w['hz'] for w in hsk_words} | {w['hz'] for w in work_words}
    for sid, text in cmn.items():
        text = text.strip()
        n_han = len(HAN.findall(text))
        if n_han < 3 or n_han > 24 or any(c in trad_only for c in text):
            continue
        tr_vi = next((vie[i] for i in vie_links.get(sid, []) if i in vie), '')
        tr_en = next((eng[i] for i in eng_links.get(sid, []) if i in eng), '')
        if not (tr_vi or tr_en):
            continue
        toks = segment(text)
        words = [t for t in toks if HAN.match(t[0])]
        diff = max((hsk_level.get(t, 8) for t in words), default=8)
        idx = len(sentences)
        sentences.append({'id': sid, 'zh': text, 'py': sent_py(toks), 'vi': tr_vi, 'en': tr_en,
                          'diff': diff, 'n': n_han})
        for t in set(words):
            if t in hsk_set:
                by_word[t].append(idx)
    pick_for = {}
    for w, ids in by_word.items():
        lv = hsk_level.get(w, 7)
        ids = sorted(ids, key=lambda i: (sentences[i]['vi'] == '', sentences[i]['diff'] > lv + 1,
                                         sentences[i]['diff'], sentences[i]['n']))
        pick_for[w] = ids[:3]
    used = sorted({i for v in pick_for.values() for i in v})
    remap = {old: new for new, old in enumerate(used)}
    web_sent = [[sentences[i]['zh'], sentences[i]['py'], sentences[i]['vi'], sentences[i]['en']] for i in used]
    web_map = {w: [remap[i] for i in v] for w, v in pick_for.items()}
    log(f'  {len(sentences)} câu dùng được · {len(web_map)} từ có câu ví dụ')

    # ---- ghi file cho giao diện
    log('• Ghi zh/data/*.json…')

    def wrow(w):
        return [w['hz'], w['py'], w['hv'], w['vi'], w['lv'], w['en'], w['cl'], w['trad']]

    def dump(name, obj):
        p = WEB / name
        p.write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
        log(f'  {name}: {p.stat().st_size / 1024:.0f} KB')

    dump('hsk.json', {'v': 1, 'fields': ['hz', 'py', 'hv', 'vi', 'lv', 'en', 'cl', 'trad'],
                      'words': [wrow(w) for w in hsk_words]})
    dump('work.json', {'v': 1, 'groups': [{k: g[k] for k in ('id', 'name', 'icon')} for g in groups],
                       'words': [wrow(w) + [w['g']] for w in work_words]})
    dump('chars.json', {'v': 1, 'fields': ['py', 'hv', 'vi', 'radical', 'decomp', 'type', 'semantic',
                                           'phonetic', 'hint', 'en'], 'chars': chars})
    dump('sentences.json', {'v': 1, 'sentences': web_sent, 'byWord': web_map})

    # ---- nét chữ + thư viện
    sdir = WEB / 'strokes'
    sdir.mkdir(exist_ok=True)
    n = 0
    for c in chars:
        src = RAW / 'hanzi-writer' / 'data' / f'{c}.json'
        if src.exists():
            shutil.copyfile(src, sdir / f'{c}.json')
            n += 1
    VENDOR.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(RAW / 'hanzi-writer' / 'lib' / 'dist' / 'hanzi-writer.min.js', VENDOR / 'hanzi-writer.min.js')
    log(f'  strokes/: {n} chữ · vendor/hanzi-writer.min.js')

    # ---- SQLite cho backend
    log('• Ghi SQLite…')
    if DB_PATH.exists():
        DB_PATH.unlink()
    db = sqlite3.connect(DB_PATH)
    db.executescript('''
      CREATE TABLE entries(id INTEGER PRIMARY KEY, simp TEXT, trad TEXT, py TEXT, py_num TEXT, py_plain TEXT,
        hv TEXT, vi TEXT, vi_short TEXT, vi_norm TEXT, hv_norm TEXT, cl TEXT, hsk INTEGER, proper INTEGER, rank INTEGER);
      CREATE TABLE chars(c TEXT PRIMARY KEY, py TEXT, hv TEXT, vi TEXT, radical TEXT, decomp TEXT, type TEXT,
        semantic TEXT, phonetic TEXT, hint TEXT, en TEXT);
      CREATE TABLE sentences(id INTEGER PRIMARY KEY, zh TEXT, py TEXT, vi TEXT, en TEXT, diff INTEGER);
      CREATE TABLE word_sentences(word TEXT, sid INTEGER);
      CREATE TABLE work(simp TEXT, grp TEXT);
      CREATE TABLE meta(k TEXT PRIMARY KEY, v TEXT);
    ''')
    rows = []
    for e in cv_rows:
        py = nums_to_marks(e['py'])
        hvw = hv.word(e['simp'], e['trad'], e['py'])
        vi = ' / '.join(e['senses'])
        lv = hsk_level.get(e['simp'])
        rank = (lv or 20) * 10 + (5 if e['proper'] else 0) + min(len(e['simp']), 9)
        rows.append((e['simp'], e['trad'], py, e['py'], plain_py(py), hvw, vi, short_vi(e['senses']),
                     vi_norm(vi), vi_norm(hvw), '、'.join(dict.fromkeys(e['cl'])), lv, int(e['proper']), rank))
    db.executemany('INSERT INTO entries(simp,trad,py,py_num,py_plain,hv,vi,vi_short,vi_norm,hv_norm,cl,hsk,proper,rank)'
                   ' VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)', rows)
    db.executemany('INSERT INTO chars VALUES (?,?,?,?,?,?,?,?,?,?,?)', [(c, *v) for c, v in chars.items()])
    db.executemany('INSERT INTO sentences VALUES (?,?,?,?,?,?)',
                   [(s['id'], s['zh'], s['py'], s['vi'], s['en'], s['diff']) for s in sentences])
    db.executemany('INSERT INTO word_sentences VALUES (?,?)',
                   [(w, sentences[i]['id']) for w, ids in by_word.items() for i in ids])
    db.executemany('INSERT INTO work VALUES (?,?)', [(w['hz'], w['g']) for w in work_words])
    db.execute('INSERT INTO meta VALUES (?,?)', (
        'sources', 'CVDICT (CC BY-SA 4.0); complete-hsk-vocabulary (MIT); hanviet-pinyin-words (MIT); '
                   'Make Me a Hanzi (LGPL/Arphic); Hanzi Writer data (Arphic); Tatoeba (CC BY 2.0 FR)'))
    db.executescript('''
      CREATE INDEX ix_simp ON entries(simp); CREATE INDEX ix_trad ON entries(trad);
      CREATE INDEX ix_py ON entries(py_plain); CREATE INDEX ix_rank ON entries(rank);
      CREATE INDEX ix_hv ON entries(hv_norm); CREATE INDEX ix_hsk ON entries(hsk, rank);
      CREATE INDEX ix_ws ON word_sentences(word);
    ''')
    db.commit()
    db.execute('VACUUM')
    db.close()
    log(f'  {DB_PATH.relative_to(ROOT)}: {DB_PATH.stat().st_size / 1048576:.1f} MB · {len(rows)} mục')
    log('Xong.')


if __name__ == '__main__':
    main()
