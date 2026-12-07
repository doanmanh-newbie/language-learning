/* Dựng zh/data/saga.json cho Saga map (Hành trình).
   Chạy:  node tools/build_saga.cjs <đường dẫn complete.min.json>
   Nguồn: complete-hsk-vocabulary (danh sách HSK 2.0 "o1..o3" và HSK 3.0 "n1..n3", thứ hạng tần suất "q"),
          zh/data/hsk.json (pinyin, Hán Việt, nghĩa tiếng Việt), zh/data/sentences.json (câu ví dụ có bản dịch).
   Bản dịch tiếng Việt cho câu chỉ có tiếng Anh: tools/saga_vi.tsv (mỗi dòng: câu chữ Hán <TAB> bản dịch).
   Mỗi cấp chia thành nhiều "màn". Một màn gồm 2–3 nhóm 5 từ (10–15 từ): từ dễ thì màn dài, từ khó thì màn ngắn. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'zh', 'data');
const SRC = process.argv[2];
if (!SRC) { console.error('Thiếu đường dẫn complete.min.json'); process.exit(1); }

const complete = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const hsk = JSON.parse(fs.readFileSync(path.join(ROOT, 'hsk.json'), 'utf8'));
const sent = JSON.parse(fs.readFileSync(path.join(ROOT, 'sentences.json'), 'utf8'));
const H = new Map(hsk.words.map(w => [w[0], w]));
/* Nghĩa soạn tay trong zh/js/data.js (VOCAB) được ưu tiên hơn nghĩa máy trong hsk.json */
const vm = require('vm'), box = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, '..', 'js', 'data.js'), 'utf8') + ';this.V = VOCAB;', box);
const HAND = new Map(box.V.map(w => [w.hz, w]));
/* Nghĩa soát tay cho Saga (ưu tiên cao nhất): tools/saga_nghia.tsv — chữ Hán <TAB> nghĩa ngắn [<TAB> nghĩa đầy đủ] */
const NGHIA_FILE = path.join(__dirname, 'saga_nghia.tsv');
const NGHIA = new Map(fs.existsSync(NGHIA_FILE) ? fs.readFileSync(NGHIA_FILE, 'utf8').split(/\r?\n/).filter(l => l.includes('\t')).map(l => { const [hz, vs, vi] = l.split('\t').map(x => x.trim()); return [hz, { vs, vi: vi || vs }]; }) : []);
/* Câu tự viết thay cho câu ví dụ khó/không hợp người mới: tools/saga_cau.tsv — từ <TAB> câu <TAB> pinyin <TAB> nghĩa */
const CAU_FILE = path.join(__dirname, 'saga_cau.tsv');
const CAU = new Map(fs.existsSync(CAU_FILE) ? fs.readFileSync(CAU_FILE, 'utf8').split(/\r?\n/).filter(l => l.includes('\t')).map(l => { const [hz, zh, py, vi] = l.split('\t').map(x => x.trim()); return [hz, { zh, py, vi }]; }) : []);
const VI_FILE = path.join(__dirname, 'saga_vi.tsv');
const VI = new Map(fs.existsSync(VI_FILE) ? fs.readFileSync(VI_FILE, 'utf8').split(/\r?\n/).filter(l => l.includes('\t')).map(l => l.split('\t').map(x => x.trim())) : []);

/* Vài từ HSK 2.0 không có trong hsk.json */
const EXTRA = {
  '火车站': ['hỏa xa trạm', 'ga tàu hỏa'], '打篮球': ['đả lam cầu', 'chơi bóng rổ'], '第一': ['đệ nhất', 'thứ nhất'],
  '玩': ['ngoạn', 'chơi'], '羊肉': ['dương nhục', 'thịt cừu'], '表示': ['biểu thị', 'biểu thị, tỏ ý'], '春': ['xuân', 'mùa xuân'],
  '电子': ['điện tử', 'điện tử'], '冬': ['đông', 'mùa đông'], '面条': ['diện điều', 'mì sợi'], '秋': ['thu', 'mùa thu'],
  '数学': ['số học', 'toán học'], '夏': ['hạ', 'mùa hè'], '行李箱': ['hành lý tương', 'va li'], '熊猫': ['hùng miêu', 'gấu trúc'],
};

const HAN = /^[㐀-鿿]+$/;
const DICT = new Set([...H.keys(), ...complete.map(w => w.s)].filter(s => HAN.test(s)));
/* Nghĩa ngắn cho câu hỏi trắc nghiệm: đoạn đầu trước dấu ;, bỏ phần chú thích trong ngoặc nếu còn chữ */
const short = vi => {
  const s = String(vi || '').split(/[;；]/)[0].replace(/^~\s*/, '').trim();
  const bare = s.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  return bare.length >= 2 ? bare : s.replace(/[()]/g, '').trim();
};
const isFunc = vi => /^\s*\(/.test(String(vi || '')) || /trợ từ|lượng từ|giới từ|phó từ|liên từ/.test(String(vi || '').split(/[;；]/)[0]);

/* Bảng từ dùng chung cho mọi lộ trình */
const WORDS = [], WI = new Map();
function wordIdx(c) {
  if (WI.has(c.s)) return WI.get(c.s);
  const h = H.get(c.s), ex = EXTRA[c.s];
  const hand = HAND.get(c.s);
  const py = h ? h[1] : c.f[0].i.y, hv = hand ? hand.hv : h ? h[2] : ex ? ex[0] : '';
  const vi = h ? (h[3] || h[5]) : ex ? ex[1] : c.f[0].m[0];
  if (!h && !ex) console.warn('thiếu nghĩa tiếng Việt:', c.s);
  const i = WORDS.length;
  const fix = NGHIA.get(c.s);
  WORDS.push({ hz: c.s, py, hv, vs: fix ? fix.vs : hand ? hand.vi : short(vi), vi: fix ? fix.vi : hand ? hand.vi : vi, func: isFunc(vi), q: c.q || 99999, sent: -1 });
  WI.set(c.s, i);
  return i;
}

/* Tách câu thành ô chữ (khớp dài nhất theo từ điển), giữ từ đích thành một ô */
function segment(zh, target) {
  const clean = zh.replace(/[^㐀-鿿]/g, '');
  const parts = clean.split(target), out = [];
  const greedy = s => { let i = 0; while (i < s.length) { let L = Math.min(4, s.length - i); while (L > 1 && !DICT.has(s.slice(i, i + L))) L--; out.push(s.slice(i, i + L)); i += L; } };
  parts.forEach((p, k) => { greedy(p); if (k < parts.length - 1) out.push(target); });
  return out;
}

/* Chỉ mục câu ngắn để tìm câu cho từ không có sẵn byWord */
const SHORT = [];
sent.sentences.forEach((s, i) => { const n = s[0].replace(/[^㐀-鿿]/g, '').length; if (n >= 3 && n <= 16 && !/[A-Za-z0-9]/.test(s[0])) SHORT.push(i); });

const SENTS = [], SI = new Map();
function pickSentence(w, known) {
  const mine = CAU.get(w.hz);
  if (mine) { SENTS.push([mine.zh, mine.py, mine.vi, segment(mine.zh, w.hz).join('|'), '']); return SENTS.length - 1; }
  const own = sent.byWord[w.hz] || [];
  const more = () => SHORT.filter(i => sent.sentences[i][0].includes(w.hz) && !own.includes(i)).slice(0, 60);
  const best = choose(w, known, own) || choose(w, known, more());
  if (!best) return -1;
  if (!SI.has(best.id)) { SI.set(best.id, SENTS.length); SENTS.push([best.zh, best.py, best.vi, best.tiles.join('|'), best.vi ? '' : best.en]); }
  return SI.get(best.id);
}
function choose(w, known, ids) {
  let best = null;
  for (const id of ids) {
    const [zh, py, vi0, en] = sent.sentences[id], vi = vi0 || VI.get(zh) || '';
    if ((!vi && !en) || /[A-Za-z0-9]/.test(zh) || !zh.includes(w.hz)) continue;
    const tiles = segment(zh, w.hz), n = zh.replace(/[^㐀-鿿]/g, '').length;
    if (tiles.length < 2 || tiles.length > 9 || n > 18) continue;
    const unknown = tiles.filter(t => t !== w.hz && !known.has(t) && ![...t].every(ch => known.has(ch))).length;
    const score = unknown * 4 + Math.abs(n - 8) + (tiles.length > 6 ? 2 : 0) + (vi ? 0 : 3);
    if (!best || score < best.score) best = { id, score, zh, py, vi, en, tiles };
  }
  return best;
}

/* Độ khó một từ: dài ≥3 chữ, không có âm Hán Việt, ít gặp */
/* Độ khó một từ: hư từ (trợ từ, lượng từ…) khó nhất, rồi từ không có âm Hán Việt, từ dài, từ ít gặp */
const diff = w => (w.func ? 2 : 0) + (w.hv ? 0 : 1) + (w.hz.length >= 3 ? 1 : 0) + (w.q > 3000 ? 1 : 0);
const capOf = avg => avg < 0.6 ? 15 : 10; // tối đa 15 từ (3 nhóm), tối thiểu 10 từ (2 nhóm)

function buildLevel(tag, known) {
  const list = complete.filter(c => c.l.includes(tag)).sort((a, b) => (a.q || 99999) - (b.q || 99999));
  const idx = list.map(wordIdx);
  idx.forEach(i => { const w = WORDS[i]; known.add(w.hz); [...w.hz].forEach(ch => known.add(ch)); });
  idx.forEach(i => { if (WORDS[i].sent < 0) WORDS[i].sent = pickSentence(WORDS[i], known); });
  const batches = []; for (let k = 0; k < idx.length; k += 5) batches.push(idx.slice(k, k + 5));
  const mans = []; let cur = [];
  for (const b of batches) {
    cur.push(...b);
    const avg = cur.reduce((s, i) => s + diff(WORDS[i]), 0) / cur.length;
    if (cur.length >= 10 && cur.length >= capOf(avg)) { mans.push(cur); cur = []; }
  }
  if (cur.length) { if (cur.length < 10 && mans.length) mans[mans.length - 1].push(...cur); else mans.push(cur); }
  return { n: idx.length, man: mans };
}

const TRACKS = {};
for (const [key, name, tags] of [['hsk3', 'HSK 3.0', ['n1', 'n2', 'n3']], ['hsk2', 'HSK 2.0', ['o1', 'o2', 'o3']]]) {
  const known = new Set();
  TRACKS[key] = { name, levels: tags.map(tag => buildLevel(tag, known)) };
}

const out = { v: 1, fields: ['hz', 'py', 'hv', 'vs', 'vi', 'sent'], tracks: TRACKS,
  words: WORDS.map(w => [w.hz, w.py, w.hv, w.vs, w.vi === w.vs ? '' : w.vi, w.sent]),
  sents: SENTS };
fs.writeFileSync(path.join(ROOT, 'saga.json'), JSON.stringify(out));
for (const [k, t] of Object.entries(TRACKS)) console.log(k, t.levels.map((l, i) => `HSK${i + 1}: ${l.n} từ / ${l.man.length} màn (${l.man.map(m => m.length).join(',')})`).join(' | '));
console.log('từ', WORDS.length, 'câu', SENTS.length, 'không có câu', WORDS.filter(w => w.sent < 0).length, 'câu thiếu tiếng Việt', SENTS.filter(s => !s[2]).length, 'KB', Math.round(fs.statSync(path.join(ROOT, 'saga.json')).size / 1024));
