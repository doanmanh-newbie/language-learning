/* =========================================================
   HánFlash – lộ trình mới, bài tập thực hành, từ điển, thư mục từ
   Nạp sau data.js, learn-data.js, app.js. Ghi đè một số màn hình của app.js
   bằng phép gán (không khai báo lại hàm) để các tham chiếu cũ dùng bản mới.
   ========================================================= */

/* ---------- Dữ liệu ---------- */
const API = new URL('../api/zh/', location.href).href;
let API_OK = false;
const H3 = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] }; // HSK 3.0 theo thứ tự tần suất
let WORK = { groups: [], words: [] };
let CHARS = {};          // chữ -> {py,hv,vi,radical,decomp,type,semantic,phonetic,hint,en}
let SENT = null;         // câu ví dụ (nạp khi cần)
let FOUNDATION = [];     // 100 chữ nền tảng
const BY_HZ = new Map(); // chữ Hán -> mục từ trong VOCAB
const RESULTS = {};      // kết quả tra từ điển (từ ngoài kho) để thêm vào thư mục
const SYL_INDEX = {};    // 'ma' -> {1:[妈], 2:[麻], ...}
const HAN_RE = /[\u3400-\u9fff]/;

const getJSON = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const W = hz => BY_HZ.get(hz);

function addVocab(o) {
  const ex = BY_HZ.get(o.hz);
  if (ex) { for (const k of ['h3', 'work', 'cl', 'trad']) if (o[k] && !ex[k]) ex[k] = o[k]; if (o.h3) ex.hsk = o.h3; return ex; }
  const w = { id: VOCAB.length, topic: '', ...o };
  VOCAB.push(w); BY_HZ.set(w.hz, w);
  return w;
}

async function loadAll() {
  VOCAB.forEach(w => BY_HZ.set(w.hz, w));
  const [hsk, work, chars] = await Promise.all([getJSON('data/hsk.json'), getJSON('data/work.json'), getJSON('data/chars.json')]);
  for (const [hz, py, hv, vi, lv, en, cl, trad] of hsk.words) {
    const w = addVocab({ hz, py, hv, vi: vi || en, en: !vi && !!en, hsk: lv, h3: lv, cl, trad });
    H3[lv].push(w);
  }
  WORK = { groups: work.groups, words: [] };
  for (const [hz, py, hv, vi, lv, en, cl, trad, g] of work.words) {
    const w = addVocab({ hz, py, hv, vi, hsk: lv || 0, cl, trad });
    w.work = g; WORK.words.push(w);
  }
  for (const [hz, o] of Object.entries(S.wordBank || {})) addVocab({ hz, ...o, user: true });
  const f = chars.fields;
  for (const [c, arr] of Object.entries(chars.chars)) {
    const o = {}; f.forEach((k, i) => { o[k] = arr[i]; });
    CHARS[c] = o;
    if (!CHAR_INFO[c] && o.py) CHAR_INFO[c] = { py: o.py, hv: o.hv };
  }
  // chỉ mục âm tiết: ưu tiên chữ xuất hiện sớm trong HSK
  const seen = new Set();
  const addSyl = (c, py) => {
    if (!py || seen.has(c)) return; seen.add(c);
    const base = stripTone(py.toLowerCase()), t = toneOf(py);
    (SYL_INDEX[base] = SYL_INDEX[base] || {});
    (SYL_INDEX[base][t] = SYL_INDEX[base][t] || []).push(c);
  };
  for (let lv = 1; lv <= 7; lv++) for (const w of H3[lv]) if ([...w.hz].length === 1) addSyl(w.hz, w.py);
  for (const [c, o] of Object.entries(CHARS)) addSyl(c, o.py);
  // 100 chữ nền tảng: chữ gặp sớm nhất trong từ HSK 1–2
  const fs = [];
  for (const lv of [1, 2]) for (const w of H3[lv]) for (const c of w.hz) if (HAN_RE.test(c) && CHARS[c] && !fs.includes(c)) fs.push(c);
  FOUNDATION = fs.slice(0, 100);
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && (location.port === '5179' || localStorage.getItem('hf_use_api') === '1')) {
    fetch(API + 'health').then(r => r.ok ? r.json() : null).then(d => { API_OK = !!(d && d.ok); }).catch(() => {});
  }
}
const loadSentences = () => SENT ? Promise.resolve(SENT) : getJSON('data/sentences.json').then(d => (SENT = d));
function sentencesFor(hz, n = 3) {
  if (!SENT) return [];
  return (SENT.byWord[hz] || []).slice(0, n).map(i => { const [zh, py, vi, en] = SENT.sentences[i]; return { zh, py, vi, en }; });
}

/* ---------- Tiện ích ---------- */
const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
const learnedWords = () => VOCAB.filter(w => S.wordMemory[w.hz]);
const pct = x => Math.round(Math.min(1, x) * 100);
const bar = x => `<span class="lv-bar"><i style="width:${pct(x)}%"></i></span>`;
const back = (href, label = 'Quay lại') => `<a href="${href}" class="muted" style="text-decoration:none">← ${label}</a>`;
const pHead = (eyebrow, title, lead, b = '#/tools', bl = 'Luyện kỹ năng') => `${back(b, bl)}<div class="page-head mt"><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div></div>`;
function pyToNum(py) { return String(py).split(' ').map(s => stripTone(s.toLowerCase()).replace('ü', 'v') + toneOf(s)).join(''); }
function hanOnly(s) { return [...String(s)].filter(c => HAN_RE.test(c)).join(''); }
function segment(text) {
  const out = []; let i = 0; const s = [...text];
  while (i < s.length) {
    let L = Math.min(4, s.length - i);
    for (; L > 1; L--) if (BY_HZ.has(s.slice(i, i + L).join(''))) break;
    out.push(s.slice(i, i + L).join('')); i += L;
  }
  return out;
}
function lcs(a, b) {
  a = [...a]; b = [...b];
  const dp = Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) { let prev = 0; for (let j = 1; j <= b.length; j++) { const tmp = dp[j]; dp[j] = a[i - 1] === b[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1]); prev = tmp; } }
  return dp[b.length];
}
function speakThen(text, cb, rate = 0.8, opts = {}) {
  if (!canSpeak()) { cb && cb(); return; }
  if (!zhVoice() && typeof speakCloud === 'function' && cloudTtsReady()) {
    stopAudio();
    speakCloud(text, rate, cb);
    return;
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const vs = typeof zhVoices === 'function' ? zhVoices() : [];
  const vIdx = opts && typeof opts.voiceIdx === 'number' ? opts.voiceIdx : 0;
  u.lang = 'zh-CN';
  u.voice = (vs.length > 1 && vIdx > 0) ? vs[vIdx % vs.length] : zhVoice();
  u.rate = rate;
  if (opts && typeof opts.pitch === 'number') u.pitch = opts.pitch;
  else if (vIdx % 2 === 1 && vs.length <= 1) u.pitch = 0.88;
  u.onend = () => cb && cb();
  speechSynthesis.speak(u);
}

/* ---------- Ngày học & tiến độ ---------- */
function day() {
  const t = today();
  S.days = S.days || {};
  if (!S.days[t]) {
    S.days[t] = {};
    const keys = Object.keys(S.days).sort();
    while (keys.length > 60) delete S.days[keys.shift()];
  }
  return S.days[t];
}
function markDay(k) { const d = day(); if (!d[k]) { d[k] = true; save(); if (window.HF_SYNC) HF_SYNC.afterLesson(); } }
function markUnit(id) { if (!S.units[id]) { S.units[id] = true; save(); toast('Đã hoàn thành một bài trong lộ trình ✓'); if (window.HF_SYNC) HF_SYNC.afterLesson(); } }

const levelOf = id => (id.match(/(\d)$/) || [])[1];
function unitProgress(u) {
  const id = u.id;
  if (S.units[id]) return 1;
  if (id === 'b-chars1' || id === 'b-chars2') { const ks = id === 'b-chars1' ? range(0, 5) : range(5, 10); return ks.filter(k => S.units['chars-' + k]).length / 5; }
  if (/^h-[1-7]$/.test(id)) { const L = H3[+levelOf(id)]; return L.length ? L.filter(w => S.wordMemory[w.hz]).length / L.length : 0; }
  if (id === 'b-grammar' || /^h-g\d$/.test(id)) {
    const lvs = id === 'b-grammar' ? [1] : id === 'h-g5' ? [5, 6] : [+levelOf(id)];
    const ls = GRAMMAR.filter(g => lvs.includes(g.level)); return ls.length ? ls.filter(g => starsOf(g.id) > 0).length / ls.length : 0;
  }
  if (id === 'w-vocab') return WORK.words.length ? WORK.words.filter(w => S.wordMemory[w.hz]).length / WORK.words.length : 0;
  if (id === 'w-scenes') return Object.keys(S.units).filter(k => k.startsWith('scene-')).length / WORK_SCENES.length;
  if (id === 'py-chart') return Math.min(1, (S.units.pyPlays || 0) / 15);
  return 0;
}
const stageProgress = st => st.units.reduce((a, u) => a + unitProgress(u), 0) / st.units.length;
function currentStage() {
  for (const id of ['pinyin', 'base', 'hsk13']) { const st = STAGES_PATH.find(s => s.id === id); if (stageProgress(st) < 0.7) return st; }
  return STAGES_PATH.find(s => s.id === (S.track === 'hsk' ? 'hsk49' : 'work'));
}
const nextUnit = st => st.units.find(u => unitProgress(u) < 1) || st.units[0];

/* Từ mới hôm nay: cố định trong ngày */
function newToday() {
  const d = day();
  if (d.newWords) return d.newWords.map(W).filter(Boolean);
  const n = +S.newPerDay || 8, st = currentStage(), pick = [];
  const take = (list, k) => { for (const w of list) { if (pick.length >= k) break; if (!S.wordMemory[w.hz] && !pick.includes(w)) pick.push(w); } };
  if (st.id === 'pinyin' || st.id === 'base') take(VOCAB.slice(0, 366).filter(w => w.h3 === 1 && w.topic), Math.ceil(n / 2));
  else if (st.id === 'hsk13') {
    const lv = [1, 2, 3].find(l => H3[l].some(w => !S.wordMemory[w.hz])) || 3;
    if (S.track !== 'hsk') take(WORK.words, 2);
    take(H3[lv], n);
  } else if (st.id === 'work') { take(WORK.words, n); take(H3[4], n); }
  else { const lv = [4, 5, 6, 7].find(l => H3[l].some(w => !S.wordMemory[w.hz])) || 7; take(H3[lv], n); }
  d.newWords = pick.map(w => w.hz); save();
  return pick;
}
const dueChars = () => Object.entries(S.charMemory || {}).filter(([, m]) => m.due <= today()).map(([c]) => c);
function rememberChar(c, r) {
  const m = S.charMemory[c] || { box: 0, due: today() };
  if (r === 'good') { m.box = Math.min(INTERVALS.length - 1, m.box + 1); m.due = addDays(today(), INTERVALS[m.box]); }
  else if (r === 'hard') m.due = addDays(today(), 1);
  else { m.box = 0; m.due = today(); }
  S.charMemory[c] = m;
}

/* ---------- Nguồn từ cho bài tập ---------- */
function weakWordsList() {
  const wm = S.weakWords || {};
  return Object.entries(wm)
    .filter(([, v]) => v && v.c > 0)
    .sort((a, b) => (b[1].c - a[1].c) || (b[1].t - a[1].t))
    .map(([hz]) => W(hz))
    .filter(Boolean);
}
function poolOptions() {
  const learnedN = learnedWords().length;
  const weakN = weakWordsList().length;
  const opts = [
    ['auto', `Tự động`],
    ['learned', `Từ đã học (${learnedN})`],
  ];
  if (weakN > 0) opts.push(['weak', `Từ hay sai (${weakN})`]);
  opts.push(
    ['h1', `HSK 1 (${H3[1].length})`],
    ['h2', `HSK 2 (${H3[2].length})`],
    ['h3', `HSK 3 (${H3[3].length})`],
    ['h4', `HSK 4 (${H3[4].length})`],
    ['work', `Công việc (${WORK.words.length})`],
    ...Object.entries(S.folders || {}).map(([id, f]) => ['f:' + id, `📁 ${f.name} (${f.words.length})`])
  );
  return opts;
}
function poolRawWords(key = S.pool || 'auto') {
  if (key === 'learned') return learnedWords();
  if (key === 'weak') return weakWordsList();
  if (/^h\d$/.test(key)) return H3[+key[1]];
  if (key === 'work') return WORK.words;
  if (key.startsWith('f:')) { const f = S.folders[key.slice(2)]; return f ? f.words.map(W).filter(Boolean) : []; }
  const l = learnedWords();
  return l.length >= 12 ? l : [...l, ...H3[1].slice(0, 60)];
}
function poolWords(key = S.pool || 'auto') {
  const raw = poolRawWords(key);
  return raw.length >= 4 ? raw : [...raw, ...H3[1].filter(w => !raw.includes(w))].slice(0, Math.max(20, raw.length));
}
function poolBar() {
  const cur = S.pool || 'auto';
  const rawN = poolRawWords(cur).length;
  const warn = cur !== 'auto' && rawN < 4
    ? `<p class="pool-warn">Nguồn này mới có ${rawN} từ — bài tập sẽ tự bổ sung thêm từ HSK 1 cho đủ câu hỏi.</p>` : '';
  return `<div class="tabs pool-tabs" role="tablist" aria-label="Nguồn từ">${poolOptions().map(([k, n]) => `<button data-action="pool" data-p="${esc(k)}" class="${cur === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>${warn}`;
}

/* =========================================================
   THƯ MỤC TỪ
   ========================================================= */
function ensureWord(hz) {
  if (W(hz)) return W(hz);
  const r = RESULTS[hz];
  if (!r) return null;
  S.wordBank[hz] = { py: r.py, hv: r.hv, vi: r.vi, hsk: r.hsk || 0, cl: r.cl || '' };
  return addVocab({ hz, py: r.py, hv: r.hv, vi: r.vi, hsk: r.hsk || 0, cl: r.cl || '', user: true });
}
function newFolder(name) {
  const id = Date.now().toString(36);
  S.folders[id] = { name: name.slice(0, 40), words: [], created: today() };
  save(); return id;
}
function folderPicker(hz) {
  const fs = Object.entries(S.folders);
  openModal(`<span class="eyebrow">Thêm vào thư mục</span><h2 class="mt"><span class="hz">${esc(hz)}</span></h2>
    <div class="folder-pick mt">${fs.length ? fs.map(([id, f]) => `<button class="opt ${f.words.includes(hz) ? 'right' : ''}" data-action="fp-toggle" data-f="${id}" data-hz="${esc(hz)}">${f.words.includes(hz) ? '✓ ' : '＋ '}${esc(f.name)} <small class="muted">· ${f.words.length} từ</small></button>`).join('') : '<p class="muted">Bạn chưa có thư mục nào.</p>'}</div>
    <form class="row mt" data-action="lf-folder-new" data-hz="${esc(hz)}"><input class="tool-input" style="flex:1" name="name" maxlength="40" placeholder="Tên thư mục mới, vd: Từ ở xưởng" required><button class="btn">Tạo & thêm</button></form>`);
}
function addToFolder(id, hz) {
  const f = S.folders[id]; if (!f || !ensureWord(hz)) return false;
  if (!f.words.includes(hz)) f.words.push(hz);
  save(); return true;
}
function viewFolders() {
  const fs = Object.entries(S.folders);
  const starred = VOCAB.filter(w => S.starred[w.hz]);
  render(`<div class="page-head"><div><span class="eyebrow">Thư mục từ của bạn</span><h1>Kho từ riêng</h1><p class="lead">Gom những từ bạn thực sự cần (công việc, ngành nghề, tên sản phẩm…). Mỗi thư mục học được bằng thẻ, bài kiểm tra, viết chữ và được đưa vào lịch ôn tập.</p></div></div>
    <form class="card row" data-action="lf-folder-new"><input class="tool-input" style="flex:1;min-width:200px" name="name" maxlength="40" placeholder="Tên thư mục mới, vd: Từ ở xưởng, Khách hàng, Email…" required><button class="btn">＋ Tạo thư mục</button></form>
    <div class="grid g3 rot deck-grid mt-lg">
      <a class="card deck" href="#/deck/starred"><div class="deck-top"><span class="deck-ic">藏</span></div><h3>Sổ tay ★</h3><div class="preview">${starred.slice(0, 6).map(w => w.hz).join(' · ') || 'Bấm ★ ở bất kỳ từ nào'}</div><div class="muted" style="font-size:.85rem">${starred.length} từ</div></a>
      ${fs.map(([id, f]) => { const ws = f.words.map(W).filter(Boolean), l = ws.filter(w => S.wordMemory[w.hz]).length; return `<a class="card deck" href="#/folder/${id}"><div class="deck-top"><span class="deck-ic">📁</span><span class="chip">${f.words.length} từ</span></div><h3>${esc(f.name)}</h3><div class="preview">${ws.slice(0, 6).map(w => w.hz).join(' · ') || 'Chưa có từ'}</div><div class="muted" style="font-size:.85rem">Đã học ${l}/${ws.length}</div>${bar(ws.length ? l / ws.length : 0)}</a>`; }).join('')}
    </div>
    ${fs.length ? '' : `<div class="empty"><span class="hz">夹</span><p>Tạo thư mục đầu tiên ở trên, rồi thêm từ từ <a href="#/tools/dict">Từ điển</a> hoặc dán cả danh sách vào thư mục.</p></div>`}`);
}
function viewFolder(id) {
  const f = S.folders[id];
  if (!f) return viewNotFound();
  const ws = f.words.map(W).filter(Boolean);
  render(`${back('#/folders', 'Thư mục')}
    <div class="lesson-hero mt"><div><span class="eyebrow">Thư mục · ${ws.length} từ</span><h1>📁 ${esc(f.name)}</h1>
      <div class="row">${ws.length ? `<a class="btn" href="#/flash/folder-${id}">Học bằng thẻ</a><a class="btn ghost" href="#/quiz/deck/folder-${id}">Kiểm tra</a><a class="btn ghost" href="#/practice/recall/f:${id}">✍ Viết từ trí nhớ</a>` : ''}</div></div>
      <div class="row" style="align-items:flex-start"><button class="btn ghost small" data-action="folder-rename" data-f="${id}">Đổi tên</button><button class="btn ghost small" style="color:var(--bad);border-color:var(--bad)" data-action="folder-del" data-f="${id}">Xóa thư mục</button></div></div>
    <div class="grid g2 mt-lg" style="align-items:start">
      <div class="card"><h3>Thêm một từ</h3><input class="tool-input mt" id="fAdd" placeholder="Gõ chữ Hán, pinyin hoặc nghĩa tiếng Việt…" autocomplete="off"><div id="fAddRes" class="word-list mt"></div></div>
      <form class="card" data-action="lf-bulk" data-f="${id}"><h3>Dán cả danh sách</h3><p class="muted" style="margin:6px 0">Mỗi dòng một từ chữ Hán (có thể kèm nghĩa sau dấu | hoặc tab, vd <span class="hz">报价</span>|báo giá).</p><textarea class="tool-input hz" name="list" rows="5" placeholder="报价&#10;订单&#10;交货"></textarea><div class="row mt"><button class="btn">Thêm tất cả</button><span class="muted" id="bulkMsg" style="font-size:.85rem"></span></div></form>
    </div>
    <div class="section"><div class="word-list">${ws.map(w => wordRow(w).replace('<span class="acts">', `<span class="acts"><button class="icon-btn" data-action="folder-rm" data-f="${id}" data-hz="${esc(w.hz)}" title="Bỏ khỏi thư mục" aria-label="Bỏ khỏi thư mục">✕</button>`)).join('') || '<div class="empty"><span class="hz">空</span>Thư mục trống.</div>'}</div></div>`);
  const inp = $('#fAdd'), out = $('#fAddRes');
  let tm;
  inp.addEventListener('input', () => {
    clearTimeout(tm);
    tm = setTimeout(async () => {
      const res = (await dictSearch(inp.value)).slice(0, 8);
      out.innerHTML = res.map(r => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><span class="hz" style="font-size:1.3rem">${esc(r.hz)}</span>${pyHTML(r.py)}<span class="muted" style="flex:1">${esc(r.vi)}</span><button class="btn small" data-action="fadd" data-f="${id}" data-hz="${esc(r.hz)}">＋ Thêm</button></div>`).join('') || (inp.value.trim() ? '<p class="muted">Không tìm thấy.</p>' : '');
    }, 220);
  });
}

/* =========================================================
   TỪ ĐIỂN (hỗ trợ cả API cục bộ lẫn 122.596 mục CVDICT dạng mảnh tĩnh)
   ========================================================= */
let DICT_META = null, DICT_META_P = null;
const DICT_CACHE = new Map();
const normDictStr = s => String(s || '').replace(/đ/gi, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
function loadDictMeta() {
  if (DICT_META) return Promise.resolve(DICT_META);
  return DICT_META_P || (DICT_META_P = getJSON('data/dict/meta.json').then(m => { DICT_META = m; return m; }).catch(() => { DICT_META_P = null; return null; }));
}
function loadDictShard(path) {
  if (DICT_CACHE.has(path)) return Promise.resolve(DICT_CACHE.get(path));
  return getJSON('data/dict/' + path).then(arr => { DICT_CACHE.set(path, arr); return arr; }).catch(() => []);
}
const unpackShard = a => ({ hz: a[0], py: a[1], hv: a[2], vi: a[3], hsk: a[4] || 0, trad: a[5] || '', cl: a[6] || '', pyp: a[7] || '' });

async function staticDictLookupHz(hz) {
  const meta = await loadDictMeta();
  if (!meta) return null;
  const c0 = [...hz].find(c => HAN_RE.test(c));
  if (!c0) return null;
  const b = (c0.codePointAt(0) % (meta.hzBuckets || 64)).toString(16).padStart(2, '0');
  const arr = await loadDictShard(`hz/${b}.json`);
  const hit = arr.find(a => a[0] === hz || a[5] === hz);
  if (!hit) return null;
  const obj = unpackShard(hit);
  RESULTS[obj.hz] = RESULTS[obj.hz] || obj;
  return obj;
}

async function staticDictSearch(q) {
  const meta = await loadDictMeta();
  if (!meta) return [];
  const scored = new Map();
  const put = (a, sc) => {
    const prev = scored.get(a[0]);
    if (!prev || sc > prev.sc) scored.set(a[0], { a, sc });
  };
  if (HAN_RE.test(q)) {
    const c0 = [...q].find(c => HAN_RE.test(c));
    const b = (c0.codePointAt(0) % (meta.hzBuckets || 64)).toString(16).padStart(2, '0');
    const arr = await loadDictShard(`hz/${b}.json`);
    for (const a of arr) {
      const s = a[0], tr = a[5];
      if (s === q || tr === q) put(a, 1200 + (a[4] ? 40 - a[4] * 3 : 0));
      else if (s.startsWith(q) || (tr && tr.startsWith(q))) put(a, 700 - s.length * 5 + (a[4] ? 30 - a[4] * 2 : 0));
      else if (s.includes(q) || (tr && tr.includes(q))) put(a, 300 - s.length * 5);
    }
  } else {
    const nq = normDictStr(q);
    if (!nq) return [];
    const nosp = nq.replace(/\s+/g, '');
    const nospU = nosp.replace(/v/g, 'u');
    const toks = nq.split(' ').filter(Boolean);
    const loads = [];
    const pySet = new Set(meta.pyKeys || []);
    const viSet = new Set(meta.viKeys || []);
    const p2a = nosp.length >= 2 ? nosp.slice(0, 2) : (nosp + '_');
    const p2b = nospU.length >= 2 ? nospU.slice(0, 2) : (nospU + '_');
    if (pySet.has(p2a)) loads.push(loadDictShard(`py/${p2a}.json`));
    if (p2b !== p2a && pySet.has(p2b)) loads.push(loadDictShard(`py/${p2b}.json`));
    const vt = toks.find(t => t.length >= 2);
    if (vt && viSet.has(vt.slice(0, 2))) loads.push(loadDictShard(`vi/${vt.slice(0, 2)}.json`));
    const shards = await Promise.all(loads);
    for (const arr of shards) {
      for (const a of arr) {
        const pyp = a[7] || '', hv = normDictStr(a[2]), vi = normDictStr(a[3]);
        const hskBoost = a[4] ? 45 - a[4] * 4 : 0;
        let sc = 0;
        if (pyp === nosp || pyp === nospU) sc = 1000 + hskBoost - a[0].length * 3;
        else if (hv === nq) sc = 980 + hskBoost;
        else if (vi === nq) sc = 960 + hskBoost;
        else if (pyp.startsWith(nosp) || pyp.startsWith(nospU)) sc = 650 + hskBoost - pyp.length * 2;
        else if (hv.startsWith(nq) || vi.startsWith(nq)) sc = 620 + hskBoost;
        else if (toks.every(t => hv.includes(t) || vi.includes(t))) sc = 360 + hskBoost - vi.length * 0.2;
        else if (nosp.length >= 3 && (pyp.includes(nosp) || pyp.includes(nospU))) sc = 240 + hskBoost;
        if (sc > 0) put(a, sc);
      }
    }
  }
  return [...scored.values()]
    .sort((x, y) => y.sc - x.sc)
    .slice(0, 45)
    .map(({ a }) => {
      const obj = unpackShard(a);
      RESULTS[obj.hz] = RESULTS[obj.hz] || obj;
      return obj;
    });
}

async function dictSearch(q) {
  q = q.trim();
  if (!q) return [];
  if (API_OK) {
    try {
      const d = await getJSON(API + 'search?limit=30&q=' + encodeURIComponent(q));
      d.results.forEach(r => { RESULTS[r.hz] = RESULTS[r.hz] || r; });
      return d.results;
    } catch (e) { /* rơi về mảnh tĩnh / cục bộ */ }
  }
  const local = searchVocab(q).slice(0, 25).map(w => ({ hz: w.hz, py: w.py, hv: w.hv, vi: w.vi, hsk: w.h3 || w.hsk, cl: w.cl, trad: w.trad }));
  const shardRes = await staticDictSearch(q);
  if (!shardRes.length) return local;
  const seen = new Set(), merged = [];
  const exact = r => r.hz === q || r.trad === q;
  for (const r of [...local.filter(exact), ...shardRes.filter(exact), ...local, ...shardRes]) {
    if (!seen.has(r.hz)) { seen.add(r.hz); merged.push(r); }
    if (merged.length >= 45) break;
  }
  return merged;
}
function resultRow(r) {
  return `<div class="word-row"><span class="hz" data-action="word" data-hz="${esc(r.hz)}" style="cursor:pointer">${esc(r.hz)}</span>
    <span>${pyHTML(r.py)}<br><span class="hv" style="font-size:1.02rem">${esc(r.hv || '')}</span></span>
    <span class="vi">${esc(r.vi || '')}${r.hsk ? ` <span class="chip">HSK ${r.hsk > 6 ? '7–9' : r.hsk}</span>` : ''}</span>
    <span class="acts">${speakBtn(r.hz)}<button class="icon-btn" data-action="add-folder" data-hz="${esc(r.hz)}" title="Thêm vào thư mục" aria-label="Thêm vào thư mục">＋</button><button class="icon-btn" data-action="word" data-hz="${esc(r.hz)}" title="Chi tiết" aria-label="Chi tiết">⋯</button></span></div>`;
}
viewDict = function () {
  render(`<div class="page-head"><div><span class="eyebrow">Từ điển Trung – Việt</span><h1>Tra từ</h1><p class="lead">Gõ chữ Hán (学), pinyin không dấu (xuesheng), nghĩa tiếng Việt (báo giá) hoặc âm Hán Việt (học sinh). Bấm ＋ để đưa từ vào thư mục của bạn.</p></div></div>
    <input class="tool-input" id="dictQ" placeholder="Tìm từ…" autocomplete="off" aria-label="Từ cần tra" style="font-size:1.15rem">
    <p class="muted" id="dictSrc" style="font-size:.82rem;margin:8px 0 0"></p>
    <div id="dictRes" class="word-list mt"></div>`);
  const inp = $('#dictQ'), out = $('#dictRes');
  const setSrc = () => {
    const el = $('#dictSrc'); if (!el) return;
    el.textContent = API_OK ? 'Đang dùng từ điển đầy đủ CVDICT (≈122.596 mục) qua máy chủ.'
      : DICT_META ? `Từ điển đầy đủ CVDICT (${DICT_META.total.toLocaleString('vi')} mục Trung–Việt · tra trực tiếp trên web tĩnh, không cần máy chủ).`
      : `Đang tải chỉ mục CVDICT (122.596 mục)… (tạm tra ${VOCAB.length.toLocaleString('vi')} từ HSK cục bộ).`;
  };
  setSrc();
  if (!API_OK && !DICT_META) loadDictMeta().then(setSrc);
  let tm, seq = 0;
  const run = async () => {
    const my = ++seq, q = inp.value;
    if (!q.trim()) { out.innerHTML = `<div class="empty"><span class="hz">典</span>Gợi ý: <a href="#" data-action="dq" data-q="工作">工作</a> · <a href="#" data-action="dq" data-q="bao gia">bao gia</a> · <a href="#" data-action="dq" data-q="cảm ơn">cảm ơn</a></div>`; return; }
    const res = await dictSearch(q);
    if (my !== seq) return;
    out.innerHTML = res.length ? res.map(resultRow).join('') : `<div class="empty"><span class="hz">无</span>Không tìm thấy “${esc(q)}”.</div>`;
  };
  inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(run, 200); });
  const q0 = sessionStorage.getItem('hf-dq'); if (q0) { inp.value = q0; sessionStorage.removeItem('hf-dq'); }
  run(); inp.focus();
};

/* ---------- Thông tin chữ ---------- */
const TYPE_VI = { pictophonetic: 'Hình thanh (một phần chỉ nghĩa, một phần gợi âm)', ideographic: 'Hội ý (ghép nghĩa)', pictographic: 'Tượng hình' };
function charInfoHTML(c, { words = true } = {}) {
  const o = CHARS[c] || {};
  const part = (x, role) => { if (!x || !HAN_RE.test(x)) return ''; const p = CHARS[x] || {}; return `<div class="part"><span class="hz">${x}</span><small>${role}</small><small class="pinyin t${toneOf(p.py)}">${esc(p.py || '')}</small><small class="hv">${esc(p.hv || '')}</small></div>`; };
  const ws = words ? VOCAB.filter(w => w.hz.includes(c) && w.hz !== c).sort((a, b) => (a.h3 || 9) - (b.h3 || 9)).slice(0, 6) : [];
  return `<div class="char-card"><div class="row" style="align-items:center"><span class="hz big-char">${c}</span><div>
      <div class="pinyin t${toneOf(o.py)}" style="font-size:1.4rem">${esc(o.py || '')}</div><div class="hv">${esc(o.hv || '')}</div>
      <div style="font-weight:600">${esc(o.vi || '')}</div></div><span class="spacer"></span>${speakBtn(c)}</div>
    ${o.type || o.radical ? `<div class="parts mt">${o.type === 'pictophonetic' ? part(o.semantic, 'gợi nghĩa') + part(o.phonetic, 'gợi âm') : ''}${o.radical && o.radical !== o.semantic ? part(o.radical, 'bộ thủ') : ''}</div>
      <p class="muted" style="font-size:.9rem;margin:8px 0 0">${o.type ? `<b>${esc(TYPE_VI[o.type] || o.type)}</b>` : ''}${o.decomp && o.decomp !== '？' ? ` · cấu tạo <span class="hz">${esc(o.decomp.replace(/[⿰-⿻]/g, ' ').replace(/？/g, '').trim())}</span>` : ''}${o.hint ? ` · <i>${esc(o.hint)}</i>` : ''}</p>` : ''}
    ${ws.length ? `<div class="row mt" style="flex-wrap:wrap;gap:6px">${ws.map(w => `<button class="btn small ghost" data-action="word" data-hz="${esc(w.hz)}"><span class="hz">${w.hz}</span> ${esc(w.vi.split(';')[0].slice(0, 18))}</button>`).join('')}</div>` : ''}</div>`;
}

wordModal = async function (hz) {
  const local = W(hz), r = local || RESULTS[hz];
  if (!r) {
    if (API_OK) {
      try { const d = await getJSON(API + 'search?limit=5&q=' + encodeURIComponent(hz)); d.results.forEach(x => { RESULTS[x.hz] = RESULTS[x.hz] || x; }); } catch (e) {}
    }
    if (!RESULTS[hz]) await staticDictLookupHz(hz);
    if (!RESULTS[hz]) return toast('Không tìm thấy từ này');
    return wordModal(hz);
  }
  const m = S.wordMemory[hz];
  const srsLv = typeof srsLevelOf === 'function' ? srsLevelOf(hz) : 0;
  const activeVidId = typeof window.HF_ACTIVE_VIDEO_LESSON === 'function' ? window.HF_ACTIVE_VIDEO_LESSON() : '';
  const inFolders = Object.values(S.folders).filter(f => f.words.includes(hz)).map(f => f.name);
  const hanChars = [...new Set([...hz].filter(c => HAN_RE.test(c)))];
  const srsBtnHTML = srsLv > 0
    ? `<span class="chip" style="color:var(--ok);font-weight:800">✓ Trong SRS · cấp ${srsLv}</span>`
    : `<button class="btn small" type="button" data-action="save-srs" data-hz="${esc(hz)}" data-vid="${esc(activeVidId)}">📥 Lưu SRS (1 chạm)</button>`;
  openModal(`<span class="eyebrow">${r.h3 || r.hsk ? `HSK ${(r.h3 || r.hsk) > 6 ? '7–9' : (r.h3 || r.hsk)}` : 'Từ điển'}${r.cl ? ` · lượng từ <span class="hz">${esc(r.cl)}</span>` : ''}${r.trad ? ` · phồn thể <span class="hz">${esc(r.trad)}</span>` : ''}</span>
    <div class="row mt"><span class="hz" style="font-size:3.6rem;line-height:1.1">${esc(hz)}</span><div><div style="font-size:1.4rem">${pyHTML(r.py)}${spokenPy(r.py, hz) ? ` <small class="muted">(đọc: ${esc(spokenPy(r.py, hz))})</small>` : ''}</div><div class="hv">${esc(r.hv || '')}</div></div></div>
    <p style="font-size:1.1rem;font-weight:600;margin:10px 0" id="wmVi">${esc(r.vi || '')}</p>
    <div class="row" style="flex-wrap:wrap;gap:8px">${speakBtn(hz)}${slowBtn(hz)}${srsBtnHTML}${local ? starBtn(hz) : ''}<button class="btn small ghost" data-action="add-folder" data-hz="${esc(hz)}">＋ Thư mục</button>${hanChars.map(c => `<button class="btn small ghost" type="button" data-action="wm-stroke" data-c="${esc(c)}">▶ Xem nét ${esc(c)}</button>`).join('')}<a class="btn small ghost" href="#/tools/write/${encodeURIComponent(hanChars[0] || hz)}">✍ Tập viết</a>
      <span class="muted" style="font-size:.85rem">${m ? `Hộp ${m.box + 1} · ôn ${wordIsDue(m) ? 'ngay' : (m.dueAt ? fmtDate(new Date(m.dueAt)) : m.due).split('-').reverse().join('/')}` : 'Chưa học'}${inFolders.length ? ' · 📁 ' + esc(inFolders.join(', ')) : ''}</span></div>
    <div id="wmStrokeBox" hidden style="margin-top:12px;text-align:center"></div>
    <h3 class="mt">Từng chữ</h3><div class="grid g2" style="gap:10px">${hanChars.map(c => charInfoHTML(c, { words: false })).join('')}</div>
    <h3 class="mt">Câu ví dụ</h3><div id="wmSent" class="muted">Đang tải…</div>`);
  const fill = list => {
    const el = $('#wmSent'); if (!el) return;
    el.classList.remove('muted');
    el.innerHTML = list.length ? list.map(s => `<div class="ex"><div><div class="zh hz">${esc(s.zh)}</div><div class="py">${esc(s.py || '')}</div><div class="vi">${esc(s.vi || s.en || '')}${!s.vi && s.en ? ' <small class="chip">EN</small>' : ''}</div></div>${speakBtn(s.zh)}</div>`).join('') : '<p class="muted">Chưa có câu ví dụ cho từ này. Hãy tự đặt một câu ở <a href="#/practice/make">Đặt câu</a>!</p>';
  };
  if (API_OK) {
    getJSON(API + 'word?w=' + encodeURIComponent(hz)).then(d => {
      fill(d.sentences || []);
      const full = (d.entries || []).map(e => e.viFull).filter(Boolean)[0];
      if (full && $('#wmVi')) $('#wmVi').innerHTML = `${esc(r.vi || '')}<details style="font-weight:400;font-size:.92rem;margin-top:6px"><summary class="muted">Nghĩa đầy đủ</summary>${esc(full)}</details>`;
    }).catch(() => loadSentences().then(() => fill(sentencesFor(hz, 4))));
  } else loadSentences().then(() => fill(sentencesFor(hz, 4))).catch(() => fill([]));
};

/* =========================================================
   VIẾT CHỮ (Hanzi Writer, dữ liệu nét cục bộ)
   ========================================================= */
function makeWriter(el, ch, opts = {}) {
  return loadHanziWriter().then(() => {
    if (!el.isConnected) return null;
    el.innerHTML = '';
    const css = getComputedStyle(document.documentElement), size = opts.size || 260;
    return HanziWriter.create(el, ch, {
      width: size, height: size, padding: 14, showOutline: opts.outline !== false, showCharacter: !!opts.showChar,
      strokeColor: css.getPropertyValue('--text').trim() || '#222', radicalColor: css.getPropertyValue('--son').trim(),
      outlineColor: css.getPropertyValue('--line-2').trim(), drawingColor: css.getPropertyValue('--c1').trim(),
      highlightColor: css.getPropertyValue('--kim').trim(), strokeAnimationSpeed: 1.1, delayBetweenStrokes: 200, drawingWidth: 6,
      charDataLoader: (c, done, fail) => getJSON('data/strokes/' + encodeURIComponent(c) + '.json')
        .catch(() => getJSON('https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/' + encodeURIComponent(c) + '.json')).then(done, fail),
      onLoadCharDataError: () => { el.innerHTML = '<span class="muted" style="padding:20px">Không có dữ liệu nét cho chữ này.</span>'; },
    });
  });
}
let WR = null;
viewWrite = function (ch) {
  const c = [...(ch || '')].find(x => HAN_RE.test(x)) || FOUNDATION[dayIndex() % Math.max(1, FOUNDATION.length)] || '学';
  WR = { c, mode: 'animate', writer: null };
  render(`${pHead('Chữ viết', 'Vẽ nét chữ', 'Ba bước: <b>xem nét</b> → <b>tô theo mẫu</b> → <b>tự viết không mẫu</b>. Viết bằng chuột hoặc ngón tay; sai 2–3 lần, nét gợi ý sẽ nhấp nháy.')}
    <div class="grid g2" style="align-items:start">
      <div class="card" style="text-align:center">
        <div class="tabs" style="justify-content:center;margin-bottom:14px">${[['animate', '① Xem nét'], ['trace', '② Tô theo mẫu'], ['recall', '③ Tự viết']].map(([m, l]) => `<button data-action="wr-mode" data-m="${m}" class="${m === 'animate' ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="writer-box" id="writer"><span class="muted">Đang tải nét chữ…</span></div>
        <p class="muted" id="wrStatus" style="font-size:.9rem;margin:14px 0 0">Quan sát thứ tự nét, rồi chuyển sang bước ②.</p>
        <div class="row" style="justify-content:center;margin-top:10px"><button class="btn ghost small" data-action="wr-again">↺ Làm lại</button>${speakBtn(c)}</div>
      </div>
      <div>${charInfoHTML(c)}
        <form class="row mt" data-action="hw-form"><input class="tool-input" style="flex:1;min-width:140px;font-family:var(--font-hz)" name="c" maxlength="8" placeholder="Chữ khác, vd 爱" aria-label="Chữ cần tập"><button class="btn">Tập chữ này</button></form>
        <h3 class="mt">100 chữ nền tảng</h3><div class="pick-row mt">${FOUNDATION.map(x => `<button class="${x === c ? 'on' : ''}" data-action="hw-pick" data-c="${x}">${x}</button>`).join('')}</div></div>
    </div>`);
  wrStart();
};
function wrStart() {
  const el = $('#writer'); if (!el) return;
  makeWriter(el, WR.c, { outline: WR.mode !== 'recall', showChar: WR.mode === 'animate' }).then(w => {
    WR.writer = w; if (!w) return;
    const st = $('#wrStatus');
    if (WR.mode === 'animate') { w.loopCharacterAnimation(); st.textContent = 'Quan sát thứ tự nét (lặp lại liên tục). Xong thì bấm ② Tô theo mẫu.'; }
    else w.quiz({
      showHintAfterMisses: WR.mode === 'trace' ? 2 : 3,
      onMistake: d => { st.textContent = `Nét ${d.strokeNum + 1} chưa đúng — thử lại.`; },
      onCorrectStroke: d => { st.textContent = `Đúng nét ${d.strokeNum + 1}/${d.strokeNum + 1 + d.strokesRemaining}`; },
      onComplete: d => {
        const ok = d.totalMistakes <= 2;
        st.textContent = ok ? `Hoàn thành, ${d.totalMistakes} lỗi. ${WR.mode === 'trace' ? 'Giờ thử ③ Tự viết!' : 'Tuyệt!'}` : `Xong với ${d.totalMistakes} lỗi — viết lại thêm lần nữa.`;
        study(ok ? 6 : 3);
        if (WR.mode === 'recall') {
          rememberChar(WR.c, d.totalMistakes <= 2 ? 'good' : d.totalMistakes <= 5 ? 'hard' : 'again');
          S.units.strokeCount = (S.units.strokeCount || 0) + (ok ? 1 : 0);
          if (S.units.strokeCount >= 5) markUnit('b-strokes');
          save();
        }
      },
    });
  });
}

/* =========================================================
   TRANG CHỦ = KẾ HOẠCH HÔM NAY
   ========================================================= */
function taskCard(n, done, ic, title, desc, href, btn) {
  return `<div class="task ${done ? 'done' : ''}"><span class="task-n">${done ? '✓' : n}</span><span class="task-ic hz">${ic}</span>
    <div class="task-body"><b>${title}</b><span class="muted">${desc}</span></div><a class="btn ${done ? 'ghost' : ''} small" href="${href}">${done ? 'Làm thêm' : btn}</a></div>`;
}
const PRON_ROT = [['#/practice/tonepair', 'Cặp thanh điệu'], ['#/practice/minimal/', 'Cặp âm dễ nhầm'], ['#/practice/shadow', 'Nghe – nhại – thu âm'], ['#/practice/dictation', 'Nghe chép pinyin']];
viewHome = function () {
  if (!S.track) return viewStart();
  const t = today(), d = day();
  if (S.startDate && S.startDate > t) {
    return render(`<section class="hero"><div class="hero-main"><span class="eyebrow">Lộ trình của bạn</span><h1>Bắt đầu vào <em>${S.startDate.split('-').reverse().join('/')}</em></h1>
      <p>Hôm nay hãy đọc trang <b>Cách học & ghi nhớ</b> (10 phút), xem qua bảng chữ cái và cài giọng đọc tiếng Trung cho máy. Ngày mai trang này sẽ thành danh sách việc cần làm mỗi ngày.</p>
      <div class="hero-actions"><a class="btn" href="#/guide">Đọc cách học →</a><a class="btn ghost" href="#/alphabet">Xem bảng chữ cái</a><button class="btn ghost" data-action="start-now">Bắt đầu luôn hôm nay</button></div>
      <span class="hero-glyph" aria-hidden="true">始</span></div>
      <div class="card daily"><span class="eyebrow">Chuẩn bị</span><ul class="points mt">
        <li><span>${canSpeak() ? '✓ Máy đã có giọng đọc tiếng Trung' : '⚠ Chưa có giọng đọc tiếng Trung: Windows → Settings → Time & language → Speech → Add voices → Chinese (Simplified)'}</span></li>
        <li><span>${'mediaDevices' in navigator ? '✓ Có thể thu âm để luyện phát âm' : '⚠ Trình duyệt không hỗ trợ thu âm'}</span></li>
        <li><span>${window.SpeechRecognition || window.webkitSpeechRecognition ? '✓ Máy chấm phát âm được (nhận dạng giọng nói)' : 'ⓘ Dùng Chrome/Edge để máy chấm phát âm'}</span></li>
        <li><span>Mỗi ngày ${S.newPerDay} từ mới · mục tiêu ${dailyGoal()} XP</span></li></ul></div></section>`);
  }
  const st = currentStage(), nu = nextUnit(st);
  const due = dueWords().length, dc = dueChars().length;
  const nw = newToday(), newDone = nw.length && nw.every(w => S.wordMemory[w.hz]);
  const reviewDone = !due && !dc;
  const pr = PRON_ROT[dayIndex() % PRON_ROT.length];
  const pronHref = pr[0].endsWith('/') ? pr[0] + MINIMAL_SETS[dayIndex() % MINIMAL_SETS.length].id : pr[0];
  const tasks = [reviewDone, newDone, !!d.lesson, !!d.pron, !!d.write, !!d.make];
  const doneN = tasks.filter(Boolean).length;
  const streak = currentStreak();
  const dayNo = S.startDate ? Math.max(1, Math.round((new Date(t) - new Date(S.startDate)) / 864e5) + 1) : 1;
  render(`
  ${window.HF_SYNC ? HF_SYNC.bannerHTML(false) : ''}
  <div class="page-head"><div><span class="eyebrow">Ngày học thứ ${dayNo} · chuỗi ${streak} ngày 火</span><h1>Hôm nay học gì?</h1>
    <p class="lead">${doneN === 6 ? 'Xong cả 6 việc hôm nay. Rất tốt! Muốn học thêm thì vào Luyện tập.' : `Làm lần lượt từ trên xuống, khoảng 25 phút. Đã xong <b>${doneN}/6</b>.`}</p></div>
    <button class="btn ghost small" data-action="plan">⚙ Kế hoạch</button></div>
  <div class="meter" style="margin:-6px 0 22px"><i style="width:${doneN / 6 * 100}%"></i></div>
  <div class="today-list">
    ${taskCard(1, reviewDone, '温', 'Ôn tập đến hạn', reviewDone ? 'Không còn thẻ đến hạn.' : `${due} từ${dc ? ` · ${dc} chữ cần viết lại` : ''} — ôn trước khi học mới để không quên.`, due ? '#/review/session' : '#/practice/recall', due ? 'Ôn ngay' : 'Viết lại')}
    ${taskCard(2, newDone, '新', `${nw.length} từ mới hôm nay`, nw.length ? nw.map(w => w.hz).join(' · ') : 'Đã học hết danh sách hiện tại!', '#/flash/new-today', 'Học thẻ')}
    ${taskCard(3, !!d.lesson, st.icon, `Lộ trình: ${nu.title}`, `${st.name} · ${pct(stageProgress(st))}% chặng`, nu.href, 'Vào bài')}
    ${taskCard(4, !!d.pron, '声', `Phát âm 3 phút: ${pr[1]}`, 'Nghe – chọn – nhại lại. Thanh điệu là thứ khó nhất, luyện mỗi ngày một ít.', pronHref, 'Luyện')}
    ${taskCard(5, !!d.write, '笔', 'Viết 5 chữ từ trí nhớ', 'Nhìn pinyin và nghĩa, tự viết lại chữ — chống “biết pinyin mà quên mặt chữ”.', '#/practice/recall', 'Viết')}
    ${taskCard(6, !!d.make, '造', 'Đặt 1 câu với từ mới', 'Tự viết câu, máy đọc lại, so với câu mẫu. Nhớ từ qua cách dùng.', '#/practice/make', 'Đặt câu')}
  </div>
  <section class="section"><div class="section-head"><div><span class="num">路 · Lộ trình</span><h2>Bạn đang ở đâu</h2></div><a class="btn ghost small" href="#/path">Xem toàn bộ →</a></div>
    <div class="grid g3 rot">${STAGES_PATH.filter(s => !s.branch || s.id === (S.track === 'hsk' ? 'hsk49' : 'work')).map(s => `<a class="card stage-mini ${s === st ? 'now' : ''}" href="#/path"><span class="hz stage-ic">${s.icon}</span><div style="flex:1"><b>${esc(s.name)}</b><small class="muted" style="display:block">${s.time}</small>${bar(stageProgress(s))}</div></a>`).join('')}</div></section>
  <section class="section"><div class="grid g4 rot">
    <a class="card feature" href="#/tools/dict"><span class="feature-ic">典</span><h3>Từ điển</h3><p>122.596 mục Trung–Việt (CVDICT)</p></a>
    <a class="card feature" href="#/folders"><span class="feature-ic">夹</span><h3>Thư mục từ</h3><p>${Object.keys(S.folders).length} thư mục của bạn</p></a>
    <a class="card feature" href="#/alphabet"><span class="feature-ic">拼</span><h3>Bảng chữ cái</h3><p>Pinyin bấm để nghe</p></a>
    <a class="card feature" href="#/guide"><span class="feature-ic">法</span><h3>Cách học & ghi nhớ</h3><p>Phương pháp + kế hoạch</p></a>
  </div></section>`);
};

/* ---------- Bắt đầu / kế hoạch ---------- */
function viewStart() {
  render(`${window.HF_SYNC ? HF_SYNC.bannerHTML(true) : ''}<div class="page-head"><div><span class="eyebrow">Thiết lập một lần</span><h1>Lập kế hoạch học tiếng Trung</h1><p class="lead">Ba câu hỏi để HánFlash sắp lộ trình và danh sách việc mỗi ngày cho bạn. Đổi lại được bất cứ lúc nào.</p></div></div>
    <form class="card" data-action="lf-plan">${planFields()}<div class="row mt-lg"><button class="btn" name="when" value="tomorrow">Bắt đầu từ ngày mai</button><button class="btn ghost" name="when" value="today">Bắt đầu ngay hôm nay</button></div></form>`);
}
function planFields() {
  const r = (name, val, cur, title, desc) => `<label class="choice ${String(cur) === String(val) ? 'on' : ''}"><input type="radio" name="${name}" value="${val}" ${String(cur) === String(val) ? 'checked' : ''}><b>${title}</b><span class="muted">${desc}</span></label>`;
  const lvl = S.units['py-chart'] ? 'pinyin' : 'zero';
  return `<h3>1. Mục tiêu chính</h3><div class="choices mt">
      ${r('track', 'work', S.track || 'work', '💼 Giao tiếp & đi làm với người Trung', 'Pinyin → nền tảng → HSK 1–3 → tiếng Trung công việc → BCT / giao tiếp thương mại.')}
      ${r('track', 'hsk', S.track, '🎓 Thi HSK', 'Pinyin → nền tảng → HSK 1–3 → HSK 4–9.')}</div>
    <h3 class="mt-lg">2. Trình độ hiện tại</h3><div class="choices mt">
      ${r('level', 'zero', lvl, 'Mới bắt đầu', 'Học từ bảng chữ cái pinyin.')}
      ${r('level', 'pinyin', '', 'Đã biết pinyin', 'Bỏ qua chặng 1, vào chữ Hán nền tảng.')}
      ${r('level', 'hsk2', '', 'Đã học khoảng HSK 1–2', 'Đánh dấu xong pinyin & nền tảng, vào thẳng HSK.')}</div>
    <h3 class="mt-lg">3. Số từ mới mỗi ngày</h3><div class="choices mt">
      ${r('n', 5, S.newPerDay, '5 từ', '≈15 phút/ngày · 1 năm ≈ 1.800 từ')}
      ${r('n', 8, S.newPerDay || 8, '8 từ', '≈25 phút/ngày · 1 năm ≈ 2.900 từ')}
      ${r('n', 12, S.newPerDay, '12 từ', '≈40 phút/ngày · 1 năm ≈ 4.300 từ')}</div>`;
}
function applyPlan(fd, when) {
  S.track = fd.get('track') || 'work';
  S.newPerDay = +fd.get('n') || 8;
  const lv = fd.get('level');
  if (lv === 'pinyin' || lv === 'hsk2') STAGES_PATH[0].units.forEach(u => { S.units[u.id] = true; });
  if (lv === 'hsk2') { ['b-strokes', 'b-radicals', 'b-confuse', 'b-chars1', 'b-chars2'].forEach(id => { S.units[id] = true; }); range(0, 10).forEach(k => { S.units['chars-' + k] = true; }); }
  if (when) S.startDate = when === 'tomorrow' ? addDays(today(), 1) : today();
  S.onboarded = true;
  delete day().newWords;
  save(); renderRailFoot();
}
openWelcome = function () {
  openModal(`<h2>Kế hoạch học</h2><form data-action="lf-plan-modal">${planFields()}<div class="row mt-lg"><button class="btn">Lưu kế hoạch</button></div></form>`);
};
ACTIONS.welcome = openWelcome;

/* =========================================================
   LỘ TRÌNH
   ========================================================= */
function viewPath() {
  const cur = currentStage();
  const stageHTML = st => `<div class="card stage ${st === cur ? 'now' : ''}" id="st-${st.id}">
      <div class="row"><span class="hz stage-ic">${st.icon}</span><div style="flex:1"><span class="eyebrow">${st.time}${st === cur ? ' · đang học' : ''}</span><h2 style="margin:4px 0">${esc(st.name)}</h2><p class="muted" style="margin:0">${esc(st.goal)}</p></div><b style="font-size:1.4rem;color:var(--c1)">${pct(stageProgress(st))}%</b></div>
      <div class="units mt">${st.units.map((u, i) => { const p = unitProgress(u); return `<a class="unit ${p >= 1 ? 'done' : ''}" href="${u.href}"><span class="lesson-node">${p >= 1 ? '✓' : i + 1}</span><span style="flex:1"><small class="muted">${u.kind}</small><b style="display:block">${esc(u.title)}</b>${p > 0 && p < 1 ? bar(p) : ''}</span><span class="muted">${p > 0 && p < 1 ? pct(p) + '%' : ''} →</span></a>`; }).join('')}</div></div>`;
  const main = STAGES_PATH.filter(s => !s.branch), br = STAGES_PATH.filter(s => s.branch);
  render(`<div class="page-head"><div><span class="eyebrow">Lộ trình</span><h1>Pinyin → Nền tảng → HSK 1–3 → chọn nhánh</h1><p class="lead">Mỗi bài là một bài <b>thực hành</b>. Xong 70% một chặng là chuyển chặng sau, phần còn lại sẽ được ôn dần qua lịch ôn tập.</p></div></div>
    <div class="path-flow">${main.map(stageHTML).join('<div class="path-arrow">↓</div>')}</div>
    <div class="path-arrow">↓ chọn một nhánh (đổi được bất cứ lúc nào)</div>
    <div class="grid g2" style="align-items:start">${br.map(st => `<div>${stageHTML(st)}<button class="btn ${S.track === (st.id === 'work' ? 'work' : 'hsk') ? '' : 'ghost'} small mt" data-action="track" data-t="${st.id === 'work' ? 'work' : 'hsk'}">${S.track === (st.id === 'work' ? 'work' : 'hsk') ? '✓ Nhánh của bạn' : 'Chọn nhánh này'}</button></div>`).join('')}</div>`);
}

/* ---------- Từ vựng HSK 3.0 ---------- */
const DECK = 20;
const LV_NAME = lv => lv === 7 ? 'HSK 7–9' : 'HSK ' + lv;
viewHskRoadmap = function (lv) {
  if (!H3[lv]) return viewNotFound();
  const L = H3[lv], n = Math.ceil(L.length / DECK);
  const learned = L.filter(w => S.wordMemory[w.hz]).length;
  const cards = range(0, n).map(k => {
    const ws = L.slice(k * DECK, k * DECK + DECK), id = `h3-${lv}-${k}`, s = S.vocabStars[id] || 0, l = ws.filter(w => S.wordMemory[w.hz]).length;
    return `<a class="card deck" href="#/deck/${id}"><div class="deck-top"><span class="deck-ic">${ws[0].hz[0]}</span>${starsHTML(s)}</div><h3>Bộ ${k + 1}</h3><div class="preview">${ws.slice(0, 5).map(w => w.hz).join(' · ')}</div><div class="muted" style="font-size:.85rem">${ws.length} từ · đã học ${l}</div>${bar(l / ws.length)}</a>`;
  }).join('');
  render(`<div class="page-head"><div><span class="eyebrow">Từ vựng HSK 3.0 · xếp theo tần suất</span><h1>${LV_NAME(lv)}</h1><p class="lead">${L.length.toLocaleString('vi')} từ, chia ${n} bộ × ${DECK} từ. Đã học ${learned} (${pct(learned / L.length)}%). Từ thông dụng nhất đứng trước.</p></div>${roadmapTabs('h')}</div>
    <div class="tabs" style="margin-bottom:22px">${range(1, 8).map(l => `<a href="#/roadmap/hsk/${l}" class="${l === lv ? 'on' : ''}">${LV_NAME(l)}</a>`).join('')}</div>
    <div class="grid g4 rot deck-grid">${cards}</div>`);
};
const _getDeck = getDeck;
getDeck = function (id) {
  let m;
  if ((m = id.match(/^h3-(\d)-(\d+)$/)) && H3[m[1]]) {
    const lv = +m[1], k = +m[2], words = H3[lv].slice(k * DECK, k * DECK + DECK);
    if (words.length) return { id, title: `${LV_NAME(lv)} · Bộ ${k + 1}`, icon: words[0].hz[0], words, back: `#/roadmap/hsk/${lv}`, kind: LV_NAME(lv) };
  }
  if ((m = id.match(/^work-(\w+)$/))) {
    const g = WORK.groups.find(x => x.id === m[1]);
    if (g) return { id, title: g.name, icon: g.icon, words: WORK.words.filter(w => w.work === g.id), back: '#/work', kind: 'Tiếng Trung công việc' };
  }
  if ((m = id.match(/^folder-(\w+)$/)) && S.folders[m[1]]) {
    const f = S.folders[m[1]];
    return { id, title: f.name, icon: '📁', words: f.words.map(W).filter(Boolean), back: `#/folder/${m[1]}`, kind: 'Thư mục' };
  }
  if (id === 'new-today') return { id, title: 'Từ mới hôm nay', icon: '新', words: newToday(), back: '#/homnay', kind: 'Hôm nay' };
  return _getDeck(id);
};

/* ---------- 100 chữ nền tảng ---------- */
function viewChars() {
  render(`<div class="page-head"><div><span class="eyebrow">Chặng 2 · Nền tảng</span><h1>100 chữ nền tảng</h1><p class="lead">Những chữ xuất hiện nhiều nhất trong HSK 1–2. Mỗi chữ học theo 3 bước: <b>hiểu cấu tạo</b> (bộ nghĩa + phần gợi âm + Hán Việt) → <b>tô nét</b> → <b>tự viết</b>.</p></div></div>
    <div class="grid g4 rot deck-grid">${range(0, 10).map(k => { const cs = FOUNDATION.slice(k * 10, k * 10 + 10), l = cs.filter(c => S.charMemory[c]).length; return `<a class="card deck" href="#/chars/${k}"><div class="deck-top"><span class="deck-ic">${cs[0] || ''}</span>${S.units['chars-' + k] ? '<span class="chip">✓ Xong</span>' : ''}</div><h3>Bộ ${k + 1}</h3><div class="preview hz" style="font-size:1.3rem">${cs.join(' ')}</div>${bar(l / Math.max(1, cs.length))}</a>`; }).join('')}</div>`);
}
let CL = null;
function viewCharDeck(k) {
  const cs = FOUNDATION.slice(k * 10, k * 10 + 10);
  if (!cs.length) return viewNotFound();
  CL = { k, cs, i: 0, step: 0 };
  drawCharDeck();
}
function drawCharDeck() {
  const { cs, i, step, k } = CL;
  if (i >= cs.length) {
    S.units['chars-' + k] = true; save(); study(20);
    return render(`<div class="quiz-wrap"><div class="card result"><div class="big-stars"><span class="on">✦</span></div><h2>Xong bộ ${k + 1}!</h2><p class="muted">10 chữ đã vào lịch ôn viết. Ngày mai bạn sẽ được nhắc viết lại.</p><div class="row"><a class="btn" href="#/chars/${k + 1}">Bộ tiếp theo →</a><a class="btn ghost" href="#/chars">Danh sách</a></div></div></div>`);
  }
  const c = cs[i];
  const steps = ['① Hiểu chữ & xem nét', '② Tô theo mẫu', '③ Tự viết không mẫu'];
  render(`<div class="quiz-top" style="max-width:900px;margin:0 auto 22px"><a class="icon-btn" href="#/chars" aria-label="Thoát">✕</a><div class="meter"><i style="width:${(i * 3 + step) / (cs.length * 3) * 100}%"></i></div><span class="quiz-count">${i + 1} / ${cs.length}</span></div>
    <div class="grid g2" style="align-items:start;max-width:900px;margin:0 auto">
      <div>${charInfoHTML(c)}</div>
      <div class="card" style="text-align:center"><span class="eyebrow" style="justify-content:center">${steps[step]}</span>
        <div class="writer-box mt" id="writer"></div><p class="muted" id="wrStatus" style="font-size:.9rem"></p>
        <div class="row" style="justify-content:center">${step === 0 ? '<button class="btn" data-action="cd-next">Tôi đã nhớ cấu tạo → Tô nét</button>' : '<button class="btn ghost small" data-action="cd-skip">Bỏ qua bước này</button>'}</div></div>
    </div>`);
  const el = $('#writer'), stEl = $('#wrStatus');
  if (step === 0) speak(c);
  makeWriter(el, c, { outline: step < 2, showChar: step === 0 }).then(w => {
    if (!w) return;
    if (step === 0) { w.loopCharacterAnimation(); stEl.textContent = 'Đọc to âm và nghĩa, nhìn phần gợi nghĩa/gợi âm, theo dõi thứ tự nét.'; return; }
    stEl.textContent = step === 1 ? 'Tô theo nét mờ.' : 'Tự viết, không có mẫu. Sai 3 lần sẽ có gợi ý.';
    w.quiz({ showHintAfterMisses: step === 1 ? 2 : 3,
      onMistake: d => { stEl.textContent = `Nét ${d.strokeNum + 1} chưa đúng.`; },
      onComplete: d => {
        if (step === 2) { rememberChar(c, d.totalMistakes <= 2 ? 'good' : 'again'); study(d.totalMistakes <= 2 ? 6 : 3); save(); }
        stEl.textContent = `Xong, ${d.totalMistakes} lỗi.`;
        setTimeout(() => { if (CL && CL.cs[CL.i] === c) { cdAdvance(); } }, 700);
      } });
  });
}
function cdAdvance() { if (CL.step < 2) CL.step++; else { CL.step = 0; CL.i++; } drawCharDeck(); }

/* =========================================================
   BẢNG CHỮ CÁI PINYIN
   ========================================================= */
function sylChar(syl, tone) { const s = SYL_INDEX[syl]; if (!s) return null; if (tone) return (s[tone] || [])[0] || null; for (const t of [1, 2, 3, 4, 5]) if (s[t] && s[t].length) return s[t][0]; return null; }
function viewAlphabet(tab = 'table') {
  const tabs = [['table', 'Bảng ghép'], ['initials', 'Phụ âm đầu (21)'], ['finals', 'Vận mẫu (36)'], ['tones', 'Thanh điệu & 20 cặp thanh']];
  let body = '';
  if (tab === 'initials') {
    body = `<div class="grid g4 rot">${PY_INITIALS.slice(1).map(i => { const ex = (INITIALS.find(x => x[0] === i) || [])[1] || sylChar(pySpell(i, i.length > 1 || /[zcsr]/.test(i) ? 'i' : 'a')); return `<button class="initial" data-speak="${ex}"><b>${i}</b><span class="hz">${ex}</span><span>${esc(INITIAL_TIPS[i] || '')}</span></button>`; }).join('')}</div>`;
  } else if (tab === 'finals') {
    body = PY_FINAL_GROUPS.map(([g, fs]) => `<h3 class="mt">${g}</h3><div class="grid g4 rot mt">${fs.map(f => { const s = pySpell('', f) || f, c = sylChar(s.replace('ü', 'u')) || sylChar(s); return `<button class="initial" ${c ? `data-speak="${c}"` : ''}><b>${f}</b><span class="hz">${c || ''}</span><span>${esc(FINAL_TIPS[f] || '')}${s !== f ? ` · viết “${s}” khi đứng một mình` : ''}</span></button>`; }).join('')}</div>`).join('');
  } else if (tab === 'tones') {
    const pairs = toneTable();
    body = `<div class="grid g4 rot">${TONE_INFO.slice(0, 4).map(t => `<div class="card tone-card"><div class="row"><span class="tone-mark">${t.mark}</span><span class="spacer"></span>${speakBtn(t.ex[0])}</div><h3>${t.name}</h3><svg class="tone-svg" viewBox="0 0 100 86" preserveAspectRatio="none"><path d="${t.path}"/></svg><p class="muted" style="margin:0;font-size:.9rem">${esc(t.vi)}</p></div>`).join('')}</div>
      <div class="card section"><h3>20 cặp thanh điệu</h3><p class="muted">Tiếng Trung chủ yếu là từ 2 âm tiết. Luyện thuộc 20 “giai điệu” này là nói đúng thanh gần hết. Bấm để nghe. (3+3 thực tế đọc thành 2+3.)</p>
      <table class="tp-table"><thead><tr><th></th>${[1, 2, 3, 4, 5].map(b => `<th>+ ${b === 5 ? 'nhẹ' : 'T' + b}</th>`).join('')}</tr></thead><tbody>${[1, 2, 3, 4].map(a => `<tr><th>T${a}</th>${[1, 2, 3, 4, 5].map(b => { const w = pairs[a + '' + b]; return `<td>${w ? `<button class="tp" data-speak="${w.hz}"><span class="hz">${w.hz}</span><small>${pyHTML(w.py)}</small></button>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>
      <div class="row mt"><a class="btn" href="#/practice/tonepair">Luyện cặp thanh →</a><a class="btn ghost" href="#/practice/tone1">Luyện thanh đơn</a></div></div>`;
  } else {
    const fins = PY_FINAL_GROUPS.flatMap(g => g[1]);
    body = `<p class="muted">Hàng ngang: phụ âm đầu · Hàng dọc: vận mẫu. Bấm vào ô để nghe 4 thanh của âm tiết đó. Ô trống là tổ hợp không tồn tại.</p>
      <div class="py-scroll"><table class="py-table"><thead><tr><th></th>${PY_INITIALS.map(i => `<th>${i || '∅'}</th>`).join('')}</tr></thead><tbody>
      ${fins.map(f => `<tr><th>${f}</th>${PY_INITIALS.map(i => { const s = pySpell(i, f); const key = s.replace('ü', i && /[jqxy]/.test(i) ? 'u' : 'ü'); const ok = s && SYL_INDEX[key]; return `<td>${ok ? `<button data-action="py-cell" data-s="${esc(key)}">${esc(s)}</button>` : ''}</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div>`;
  }
  render(`<div class="page-head"><div><span class="eyebrow">Chặng 1 · Pinyin</span><h1>Bảng chữ cái pinyin</h1><p class="lead">Pinyin = phụ âm đầu + vận mẫu + thanh điệu. Nghe nhiều, đọc theo to, rồi sang bài tập.</p></div>
    <div class="tabs">${tabs.map(t => `<a href="#/alphabet/${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</a>`).join('')}</div></div>${body}
    <div class="row mt-lg"><a class="btn" href="#/practice/tone1">Bài tập: nghe chọn thanh →</a><a class="btn ghost" href="#/practice/minimal/zh-z">Cặp âm dễ nhầm</a></div>`);
}
function toneTable() {
  const out = {};
  for (let lv = 1; lv <= 4; lv++) for (const w of H3[lv]) {
    const syl = w.py.split(' ');
    if ([...w.hz].length !== 2 || syl.length !== 2) continue;
    const k = toneOf(syl[0]) + '' + toneOf(syl[1]);
    if (toneOf(syl[0]) < 5 && !out[k]) out[k] = w;
  }
  return out;
}
function pyCellModal(s) {
  S.units.pyPlays = (S.units.pyPlays || 0) + 1; save();
  const marks = [1, 2, 3, 4].map(t => { const c = sylChar(s, t); return `<button class="initial" ${c ? `data-speak="${c}"` : 'disabled'}><b class="pinyin t${t}">${markSyl(s, t)}</b><span class="hz">${c || '—'}</span><span>${c && CHARS[c] ? esc((CHARS[c].vi || '').split(';')[0]) : 'không có chữ thông dụng'}</span></button>`; }).join('');
  openModal(`<span class="eyebrow">Âm tiết</span><h2 class="mt">${esc(s)}</h2><div class="grid g2 rot mt">${marks}</div><p class="muted mt" style="font-size:.85rem">Đọc to theo từng thanh: cao ngang → đi lên → xuống rồi lên → rơi mạnh.</p>`);
  const c = sylChar(s); if (c) speak(c);
}

/* =========================================================
   LUYỆN TẬP
   ========================================================= */
const PRACTICE_META = {
  tone1: '~2 phút', tonepair: '~3 phút', minimal: '~3 phút', shadow: '~4 phút', dictation: '~3 phút',
  strokes: '~3 phút', recall: '~3 phút', radical: '~3 phút', confuse: '~3 phút',
  vocab: '~3 phút', cloze: '~3 phút', order: '~4 phút', make: '~3 phút', speak: '~4 phút',
  'speak/work': '~4 phút', bct: '~4 phút',
};
function recordPracticeStat(id, scorePct) {
  if (!id) return;
  S.practiceStats = S.practiceStats || {};
  const prev = S.practiceStats[id] || { best: 0, count: 0 };
  S.practiceStats[id] = { best: Math.max(prev.best || 0, Math.round(scorePct)), count: (prev.count || 0) + 1, last: today() };
  save();
}
function practiceRecommendation() {
  const weak = weakWordsList();
  const dc = dueChars();
  const stats = S.practiceStats || {};
  if (weak.length >= 4) {
    return { tag: 'Khắc phục điểm yếu', title: `Cày lại ${weak.length} từ hay sai`, desc: `Tập trung ôn đúng những từ bạn vừa nhầm gần đây (${weak.slice(0, 4).map(w => w.hz).join(' · ')}…).`, href: '#/practice/vocab', pool: 'weak', cta: 'Luyện ngay (~3 phút) →' };
  }
  if (dc.length > 0) {
    return { tag: 'Giữ mặt chữ', title: `Viết lại ${dc.length} chữ đến hạn từ trí nhớ`, desc: 'Nhìn pinyin & nghĩa, tự viết không mẫu để chống “biết đọc mà quên viết”.', href: '#/practice/recall', cta: 'Cầm bút ngay →' };
  }
  if (!stats.tonepair || stats.tonepair.best < 80) {
    return { tag: 'Nền tảng phát âm', title: 'Luyện 20 cặp thanh điệu', desc: 'Thanh điệu là điểm khó nhất với người Việt. Đạt 80% để vững nhịp 2 âm tiết.', href: '#/practice/tonepair', cta: 'Luyện 3 phút →' };
  }
  return { tag: 'Đọc hiểu theo ngữ cảnh', title: 'Đọc 1 truyện ngắn ở Tàng Kinh Các', desc: 'Đọc truyện & đoạn chat WeChat theo cấp HSK, chạm bất kỳ từ nào để tra nghĩa & nét chữ.', href: '#/doc', cta: 'Mở Tàng Kinh Các →' };
}
function viewPractice() {
  const rec = practiceRecommendation();
  const activeTab = S.practiceTab || 'all';
  const stats = S.practiceStats || {};
  const groups = activeTab === 'all' ? PRACTICES : PRACTICES.filter(([g]) => g === activeTab);
  const filterTabs = [['all', 'Tất cả'], ...PRACTICES.map(([g]) => [g, g])];
  const folderCount = Object.keys(S.folders || {}).length;
  render(`<div class="page-head"><div><span class="eyebrow">Luyện tập · Phòng Gym 4 kỹ năng</span><h1>Luyện tập & Thực hành</h1><p class="lead">Đọc truyện ngắn chạm tra từ, thi thử 3 kỹ năng, nói chuyện với Gia sư AI hoặc luyện nhanh từng kỹ năng lẻ.</p></div></div>
    <section class="pr-rec card">
      <div class="pr-rec-body">
        <span class="chip" style="background:var(--c1s);color:var(--c1)">★ Gợi ý hôm nay · ${esc(rec.tag)}</span>
        <h2>${esc(rec.title)}</h2>
        <p class="muted">${esc(rec.desc)}</p>
      </div>
      <a class="btn" href="${rec.href}" ${rec.pool ? `data-action="pr-rec-go" data-p="${rec.pool}" data-href="${rec.href}"` : ''}>${esc(rec.cta)}</a>
    </section>
    <section class="section" style="margin-top:20px"><div class="grid g3 rot">
      <a class="card feature" href="#/doc"><span class="feature-ic">藏</span><h3>Tàng Kinh Các · Đọc ngắn</h3><p>10 truyện & đoạn chat WeChat HSK 1–4, BCT. Chạm bất kỳ từ nào để tra nghĩa & nét chữ.</p><span class="go">Đọc ngay →</span></a>
      <a class="card feature" href="#/thithu"><span class="feature-ic">考</span><h3>Đề thi thử cuối cấp</h3><p>5 bộ đề chuẩn 3 phần Nghe – Đọc – Viết (HSK 1–4 & BCT A), bấm giờ & chấm thang 300.</p><span class="go">Vào phòng thi →</span></a>
      <a class="card feature" href="#/dauvao"><span class="feature-ic">测</span><h3>Kiểm tra đầu vào (3 phút)</h3><p>16 câu thích ứng tự tăng/giảm độ khó để xếp đúng màn học và rải lịch ôn từ cũ.</p><span class="go">Xếp lớp ngay →</span></a>
    </div>
    <div class="pr-quick-strip mt">
      <a class="pr-quick-pill" href="#/tools/pitch"><span>📈</span><div><b>Soi đường cong thanh điệu</b><small class="muted">Thu micro & vẽ cao độ so với 4 thanh chuẩn</small></div><span class="go">Mở →</span></a>
      <a class="pr-quick-pill" href="#/tutor"><span>🤖</span><div><b>Gia sư AI hội thoại</b><small class="muted">Luyện chat & sửa câu theo tình huống</small></div><span class="go">Mở →</span></a>
      <a class="pr-quick-pill" href="#/folders"><span>📁</span><div><b>Kho từ riêng (${folderCount} thư mục)</b><small class="muted">Luyện riêng bộ từ công việc của bạn</small></div><span class="go">Mở →</span></a>
    </div></section>
    <section class="section">
      <div class="card pr-pool-card">
        <div class="row" style="justify-content:space-between;gap:8px"><b>Nguồn từ cho bài tập lẻ</b><small class="muted">Áp dụng cho Trắc nghiệm, Nghe chép, Điền từ, Xếp câu</small></div>
        ${poolBar()}
      </div>
      <div class="tabs pr-filter-tabs mt" role="tablist" aria-label="Lọc kỹ năng">${filterTabs.map(([k, l]) => `<button data-action="pr-tab" data-t="${esc(k)}" class="${activeTab === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
      ${groups.map(([g, items]) => `<div class="pr-group"><div class="section-head"><h2>${g}</h2><span class="muted">${items.length} bài</span></div>
        <div class="grid g4 rot">${items.map(([id, ic, t, d]) => {
          const st = stats[id];
          const dur = PRACTICE_META[id] || '~3 phút';
          const badge = st ? `<span class="pr-stat ${st.best >= 80 ? 'ok' : ''}">${st.best >= 80 ? '✓ ' : ''}${st.best}%</span>` : '';
          return `<a class="card feature pr-card" href="#/practice/${id}"><div class="pr-card-top"><span class="feature-ic">${ic}</span>${badge}</div><h3>${t}</h3><p>${d}</p><div class="pr-card-foot"><small class="muted">${dur}</small><span class="go">Làm bài →</span></div></a>`;
        }).join('')}</div></div>`).join('')}
    </section>`);
}
const finishCfg = (unit, dayKey, practiceId = '') => score => {
  if (dayKey) markDay(dayKey);
  if (unit && score >= 0.8) markUnit(unit);
  if (practiceId) recordPracticeStat(practiceId, score * 100);
  return { stars: score === 1 ? 3 : score >= .8 ? 2 : score >= .6 ? 1 : 0, total: 3, msg: score >= .8 ? 'Rất tốt! Bài này đã được tính vào lộ trình.' : 'Đạt từ 80% để hoàn thành bài trong lộ trình. Làm lại nhé!' };
};
const QBACK = '#/tools';

/* --- Nghe chọn thanh --- */
function practiceTone1() {
  const pool = H3[1].concat(H3[2]).filter(w => [...w.hz].length === 1 && toneOf(w.py) < 5);
  const qs = pick(pool, 10).map(w => {
    const base = stripTone(w.py);
    return { kind: 'Nghe và chọn thanh', type: 'mcq', listen: w.hz, speak: w.hz,
      html: `<div class="q-big">🔊</div><div class="q-sub" style="text-align:center">Âm tiết <b>${esc(base)}</b> — thanh mấy?</div>`,
      options: [1, 2, 3, 4].map(t => markSyl(base, t)), answer: w.py, optHTML: o => `<span class="pinyin t${toneOf(o)}" style="font-size:1.4rem">${esc(o)}</span> <small class="muted">thanh ${toneOf(o)}</small>`,
      explain: `<span class="hz">${w.hz}</span> ${pyHTML(w.py)} · ${esc(w.vi)}` };
  });
  runQuiz({ title: 'Nghe chọn thanh', qs, back: QBACK, retry: '#/practice/tone1', onFinish: finishCfg('py-tone1', 'pron', 'tone1') });
}
/* --- Cặp thanh --- */
function practiceTonePair() {
  const pool = [1, 2, 3].flatMap(l => H3[l]).filter(w => [...w.hz].length === 2 && w.py.split(' ').length === 2 && toneOf(w.py.split(' ')[0]) < 5);
  const qs = pick(pool, 10).map(w => {
    const syl = w.py.split(' '), base = syl.map(stripTone);
    const correct = syl.map(toneOf).join('-'), set = new Set([correct]);
    while (set.size < 4) set.add([rand([1, 2, 3, 4]), rand([1, 2, 3, 4, 5])].join('-'));
    const show = p => p.split('-').map((t, i) => markSyl(base[i], +t)).join(' ');
    return { kind: 'Cặp thanh điệu', type: 'mcq', listen: w.hz, speak: w.hz, word: w.hz,
      html: `<div class="q-big">🔊</div><div class="q-sub" style="text-align:center">Nghe từ 2 âm tiết, chọn cách đọc đúng</div>`,
      options: shuffle([...set]), answer: correct, optHTML: o => `${pyHTML(show(o))} <small class="muted">${o.replace('5', 'nhẹ')}</small>`,
      explain: `<span class="hz">${w.hz}</span> ${pyHTML(w.py)} · ${esc(w.vi)}${correct === '3-3' ? '<div class="muted">3+3 đọc thành 2+3.</div>' : ''}` };
  });
  runQuiz({ title: 'Cặp thanh điệu', qs, back: QBACK, retry: '#/practice/tonepair', onFinish: finishCfg('py-pairs', 'pron', 'tonepair') });
}
/* --- Cặp âm dễ nhầm --- */
function practiceMinimal(id) {
  const set = MINIMAL_SETS.find(s => s.id === id) || MINIMAL_SETS[0];
  const unit = ['zh-z', 'ch-c', 'sh-s', 'jqx-zhchsh'].includes(set.id) ? 'py-zh' : 'py-nl';
  const items = [];
  for (let k = 0; k < 10; k++) { const p = set.pairs[k % set.pairs.length]; const first = Math.random() < .5; items.push({ p, ans: first ? 0 : 2 }); }
  const qs = shuffle(items).map(({ p, ans }) => ({
    kind: `Nghe phân biệt ${set.name}`, type: 'mcq', listen: p[ans], speak: p[ans],
    html: `<div class="q-big">🔊</div><div class="q-sub" style="text-align:center">Bạn nghe thấy âm nào?</div>`,
    options: [p[0] + '|' + p[1], p[2] + '|' + p[3]], answer: p[ans] + '|' + p[ans + 1], hzOpts: true,
    optHTML: o => { const [c, y] = o.split('|'); return `<span class="hz">${c}</span> <span class="pinyin t${toneOf(y)}">${y}</span>`; },
    explain: `<div class="muted">${esc(set.tip)}</div><div class="row mt">${speakBtn(p[0])} <span class="hz">${p[0]}</span> ${p[1]} &nbsp; ${speakBtn(p[2])} <span class="hz">${p[2]}</span> ${p[3]}</div>`,
  }));
  runQuiz({ title: `Cặp âm ${set.name}`, qs, back: '#/practice/minimal', retry: `#/practice/minimal/${set.id}`, onFinish: finishCfg(unit, 'pron', 'minimal') });
}
function viewMinimalHub() {
  render(`${pHead('Phát âm', 'Cặp âm dễ nhầm', 'Chọn một cặp. Mỗi bài 10 câu: máy đọc một trong hai chữ, bạn chọn chữ nghe thấy. Sau đó vào “Nghe – nhại – thu âm” để tự nói.')}
    <div class="grid g3 rot">${MINIMAL_SETS.map(s => `<a class="card feature" href="#/practice/minimal/${s.id}"><span class="feature-ic" style="font-family:var(--font-ui);font-size:1.1rem">${esc(s.name)}</span><p>${esc(s.tip)}</p><div class="row">${s.pairs.slice(0, 3).map(p => `<span class="hz">${p[0]}/${p[2]}</span>`).join(' ')}</div><span class="go">Luyện →</span></a>`).join('')}</div>`);
}

/* --- Nghe – nhại – thu âm, Nói theo câu mẫu --- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let SH = null;
function shadowItems(kind, arg) {
  if (kind === 'work') { const sc = WORK_SCENES.find(s => s.id === arg); return (sc ? sc.lines : WORK_SCENES.flatMap(s => s.lines)).map(l => ({ zh: l[0], py: l[1], vi: l[2] })); }
  if (kind === 'speak') {
    const ws = poolWords().filter(w => SENT && SENT.byWord[w.hz]);
    const list = [];
    for (const w of shuffle(ws)) { const s = sentencesFor(w.hz, 1)[0]; if (s && hanOnly(s.zh).length <= 14) list.push({ zh: s.zh, py: s.py, vi: s.vi || s.en }); if (list.length >= 12) break; }
    return list.length ? list : H3[1].slice(0, 12).map(w => ({ zh: w.hz, py: w.py, vi: w.vi }));
  }
  const list = [];
  MINIMAL_SETS.forEach(s => s.pairs.slice(0, 2).forEach(p => list.push({ zh: p[0], py: p[1], vi: 'so với ' + p[2] + ' ' + p[3] }, { zh: p[2], py: p[3], vi: 'so với ' + p[0] + ' ' + p[1] })));
  Object.values(toneTable()).forEach(w => list.push({ zh: w.hz, py: w.py, vi: w.vi }));
  return shuffle(list).slice(0, 16);
}
function viewShadow(kind = 'shadow', arg = '') {
  const go = () => { SH = { kind, arg, items: shadowItems(kind, arg), i: 0, clip: null, rec: null, score: null, heard: '', count: 0 }; VIEW = 'shadow'; drawShadow(); };
  if (kind === 'speak' && !SENT) { render('<div class="empty"><span class="hz">载</span>Đang tải câu…</div>'); loadSentences().then(go, go); } else go();
}
function drawShadow() {
  const it = SH.items[SH.i]; if (!it) return;
  const title = SH.kind === 'work' ? 'Hội thoại công việc' : SH.kind === 'speak' ? 'Nói theo câu mẫu' : 'Nghe – nhại – thu âm';
  const canRec = !!(navigator.mediaDevices && window.MediaRecorder);
  const hasPitch = !!(window.HF_PITCH && window.HF_PITCH.drawFreeContour);
  render(`${pHead('Phát âm & nói', title, 'Bấm 🔊 nghe mẫu → 🎙 thu giọng bạn → ⇄ nghe đối chiếu [Mẫu → Giọng bạn] & soi đường cong cao độ F0.', SH.kind === 'work' ? '#/work/scenes' : QBACK)}
    <div class="card q-card shadow-card" style="text-align:center">
      <div class="quiz-count">${SH.i + 1} / ${SH.items.length}</div>
      <div class="hz shadow-zh" id="shZh">${esc(it.zh)}</div>
      <div class="py" style="font-size:1.2rem">${esc(it.py || '')}</div><div class="muted">${esc(it.vi || '')}</div>
      <div class="row rec-btns" style="justify-content:center;margin-top:18px">
        <button class="btn" data-speak="${esc(it.zh)}">🔊 Nghe mẫu</button>
        <button class="btn ghost" data-action="sh-slow">🐢 Chậm</button>
        ${canRec ? `<button class="btn ${SH.rec ? '' : 'ghost'}" data-action="sh-rec">${SH.rec ? '■ Dừng' : '🎙 Thu âm'}</button>` : ''}
        ${SH.clip ? `<button class="btn ghost" data-action="sh-play">▶ Giọng bạn</button><button class="btn" data-action="sh-cmp">⇄ Mẫu → Giọng bạn</button>` : ''}
        ${SR ? `<button class="btn ghost" data-action="sh-sr" title="Chỉ nhận diện mặt chữ qua trình duyệt, không đánh giá chuẩn thanh điệu 100%">🔤 So mặt chữ (SR)</button>` : ''}
      </div>
      ${SH.clip && hasPitch ? `<div class="pv-inline-box mt"><div class="pv-inline-head"><small><b>📈 Đường cong cao độ F0 (giọng bạn)</b> · thang tương đối 1–5</small><a href="#/tools/pitch" class="hj-inline-link" style="font-size:.78rem">Luyện 4 thanh chuẩn →</a></div><canvas id="shPitchCv" width="380" height="86"></canvas></div>` : ''}
      <div id="shRes" class="mt">${SH.score != null ? srResultHTML(it.zh, SH.heard, SH.score) : ''}</div>
      <div class="row" style="justify-content:center;margin-top:18px"><button class="btn ghost small" data-action="sh-move" data-d="-1" ${SH.i ? '' : 'disabled'}>← Trước</button><button class="btn small" data-action="sh-move" data-d="1">${SH.i === SH.items.length - 1 ? 'Hoàn thành ✓' : 'Câu sau →'}</button></div>
      ${canRec ? '' : '<p class="muted" style="font-size:.85rem">Trình duyệt này không thu âm được; hãy nghe rồi đọc to theo.</p>'}
    </div>`);
  if (SH.clip && hasPitch && Array.isArray(SH.f0)) {
    const cv = $('#shPitchCv');
    if (cv) window.HF_PITCH.drawFreeContour(cv, SH.f0);
  }
}
function srResultHTML(target, heard, score) {
  const t = hanOnly(target), h = hanOnly(heard);
  const marked = [...t].map(c => `<span class="${h.includes(c) ? 'ok-c' : 'bad-c'}">${c}</span>`).join('');
  return `<div class="feedback ${score >= .8 ? 'ok' : 'no'}" style="text-align:left"><div><b>${score >= .8 ? '🔤 Khớp mặt chữ tốt' : score >= .5 ? '🔤 Khớp mặt chữ một phần' : '🔤 Chưa nhận diện ra mặt chữ'} · ${pct(score)}%</b><div class="mt hz" style="font-size:1.4rem">${marked}</div><div class="muted">Nhận diện mặt chữ: <span class="hz">${esc(heard || '(không nghe thấy)')}</span> · <i>không đánh giá chuẩn thanh điệu 100%, hãy nghe đối chiếu Mẫu → Giọng bạn.</i></div></div></div>`;
}
function stopPracticeMedia() {
  if (!SH) return;
  if (SH.rec) {
    try { if (SH.rec.state === 'recording') SH.rec.stop(); } catch (e) {}
    SH.rec = null;
  }
  if (SH.stream) {
    try { SH.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    SH.stream = null;
  }
  if (SH.srObj) {
    try { SH.srObj.abort(); } catch (e) {}
    SH.srObj = null;
  }
  if (SH.clip) {
    try { URL.revokeObjectURL(SH.clip); } catch (e) {}
    SH.clip = null;
  }
}
window.stopPracticeMedia = stopPracticeMedia;
async function shRecord() {
  if (SH.rec) { SH.rec.stop(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    SH.stream = stream;
    const mr = new MediaRecorder(stream), chunks = [];
    mr.ondataavailable = e => chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      if (SH && SH.stream === stream) SH.stream = null;
      if (!SH || VIEW !== 'shadow') return;
      if (SH.clip) URL.revokeObjectURL(SH.clip);
      const blob = new Blob(chunks, { type: mr.mimeType });
      SH.clip = URL.createObjectURL(blob); SH.rec = null; SH.count++; SH.f0 = [];
      if (SH.count >= 5 && SH.kind === 'shadow') { markUnit('py-shadow'); }
      markDay('pron'); drawShadow();
      if (window.HF_PITCH && window.HF_PITCH.extractF0FromBlob) {
        const curIdx = SH.i;
        window.HF_PITCH.extractF0FromBlob(blob).then(freqs => {
          if (!SH || SH.i !== curIdx || VIEW !== 'shadow') return;
          SH.f0 = freqs;
          const cv = $('#shPitchCv');
          if (cv) window.HF_PITCH.drawFreeContour(cv, freqs);
        });
      }
    };
    mr.start(); SH.rec = mr; drawShadow();
    setTimeout(() => { if (mr.state === 'recording') mr.stop(); }, 1500 + hanOnly(SH.items[SH.i].zh).length * 450);
  } catch (e) { toast('Không dùng được micro: hãy cho phép quyền micro cho trang này'); }
}
function shPlay(cb) { if (!SH.clip) return; const a = new Audio(SH.clip); a.onended = () => cb && cb(); a.play(); }
function shCompare() { speakThen(SH.items[SH.i].zh, () => setTimeout(() => shPlay(), 250)); }
function shRecognize() {
  const it = SH.items[SH.i];
  if (SH.srObj) { try { SH.srObj.abort(); } catch (e) {} }
  const r = new SR(); r.lang = 'zh-CN'; r.interimResults = false; r.maxAlternatives = 3;
  SH.srObj = r;
  $('#shRes').innerHTML = '<p class="muted">🎙 Đang nghe… hãy đọc to câu trên.</p>';
  r.onresult = e => {
    if (SH) SH.srObj = null;
    if (!SH || VIEW !== 'shadow') return;
    const alts = [...e.results[0]].map(a => a.transcript);
    const t = hanOnly(it.zh);
    let best = '', sc = 0;
    alts.forEach(a => { const s = lcs(t, hanOnly(a)) / Math.max(1, t.length); if (s > sc) { sc = s; best = a; } });
    SH.heard = best || alts[0] || ''; SH.score = sc;
    if (sc >= .8) { study(4); S.units.speakOk = (S.units.speakOk || 0) + 1; if (S.units.speakOk >= 8) markUnit(SH.kind === 'work' ? 'w-speak' : 'h-talk'); }
    markDay('pron'); save(); drawShadow();
  };
  r.onerror = e => { if (SH) SH.srObj = null; if ($('#shRes')) $('#shRes').innerHTML = `<p class="muted">Không nhận dạng được (${esc(e.error)}). Nhận dạng giọng nói cần Chrome/Edge và kết nối mạng.</p>`; };
  r.onend = () => { if (SH && SH.srObj === r) SH.srObj = null; };
  r.start();
}
function shMove(d) {
  const n = SH.i + d;
  if (n >= SH.items.length) {
    if (SH.kind === 'work' && SH.arg) markUnit('scene-' + SH.arg);
    if (SH.kind === 'work' && SH.count + (S.units.speakOk || 0) >= 6) markUnit('w-speak');
    if (SH.kind === 'speak' && SH.count >= 5) markUnit('h-talk');
    markDay('pron'); study(10); toast('Hoàn thành lượt luyện nói! +10 XP');
    location.hash = SH.kind === 'work' ? '#/work/scenes' : QBACK; return;
  }
  if (n < 0) return;
  if (SH.clip) URL.revokeObjectURL(SH.clip);
  SH.i = n; SH.clip = null; SH.f0 = null; SH.score = null; SH.heard = ''; drawShadow();
  speak(SH.items[SH.i].zh);
}

/* --- Nghe chép pinyin --- */
let DT = null;
function viewDictation() {
  const pool = poolWords().filter(w => w.py && [...w.hz].length <= 3);
  DT = { items: pick(pool.length >= 10 ? pool : H3[1], 10), i: 0, right: 0, checked: null };
  VIEW = 'dictation'; drawDictation();
}
function drawDictation() {
  const w = DT.items[DT.i];
  if (!w) {
    const sc = DT.right / DT.items.length; markDay('pron'); if (sc >= .8) markUnit('py-dict'); study(DT.right * 5); recordPracticeStat('dictation', sc * 100);
    return render(`<div class="quiz-wrap"><div class="card result"><h2>${DT.right}/${DT.items.length} từ đúng · ${pct(sc)}%</h2><p class="muted">${sc >= .8 ? 'Tai bạn đã quen pinyin!' : 'Nghe lại bảng chữ cái và luyện cặp thanh nhé.'}</p><div class="row"><a class="btn" href="#/practice/dictation" data-action="retry">Làm lại</a><a class="btn ghost" href="${QBACK}">Luyện tập</a></div></div></div>`);
  }
  render(`<div class="quiz-wrap"><div class="quiz-top"><a class="icon-btn" href="${QBACK}" aria-label="Thoát">✕</a><div class="meter"><i style="width:${DT.i / DT.items.length * 100}%"></i></div><span class="quiz-count">${DT.i + 1} / ${DT.items.length}</span></div>
    <div class="card q-card"><span class="q-kind">Nghe chép pinyin</span>
      <div class="row" style="justify-content:center;gap:10px"><button class="btn" data-speak="${esc(w.hz)}" style="font-size:1.1rem">🔊 Nghe</button><button class="btn ghost" data-speak-slow="${esc(w.hz)}">🐢 Nghe chậm</button></div>
      <form data-action="lf-dict" class="mt"><input class="tool-input" id="dtIn" name="py" autocomplete="off" placeholder="Gõ pinyin + số thanh, vd: ni3hao3 (thanh nhẹ có thể bỏ số)" ${DT.checked ? 'disabled' : ''} style="font-size:1.2rem;text-align:center">
        ${DT.checked ? '' : '<div class="row mt" style="justify-content:center"><button class="btn" type="submit">Kiểm tra</button><button class="btn ghost small" type="button" data-action="dt-skip">Bỏ qua</button></div>'}</form>
      <div id="fb">${DT.checked ? `<div class="feedback ${DT.checked.ok ? 'ok' : 'no'}"><div><b>${DT.checked.ok ? '✓ Chính xác' : '✗ Chưa đúng'}</b><div><span class="hz">${w.hz}</span> ${pyHTML(w.py)} · <span class="muted">${esc(pyToNum(w.py))}</span> · ${esc(w.vi)}</div>${DT.checked.ok || !DT.checked.input ? '' : `<div class="muted">Bạn gõ: ${esc(DT.checked.input)}</div>`}</div><button class="btn" data-action="dt-next" id="nextBtn">Tiếp →</button></div>` : '<p class="muted" style="text-align:center;font-size:.85rem">Enter để kiểm tra · có thể gõ dấu: nǐhǎo</p>'}</div>
    </div></div>`);
  if (!DT.checked) { setTimeout(() => speak(w.hz, .75), 250); $('#dtIn').focus(); } else $('#nextBtn').focus();
}
function checkPinyinInput(input, py, hz = '') {
  return pinyinMatch(input, py, hz);
}

/* --- Viết từ trí nhớ --- */
let RC = null;
function viewRecall(src) {
  let chars = [];
  const due = dueChars();
  if (src && src.startsWith('f:')) chars = [...new Set(poolWords(src).flatMap(w => [...w.hz]).filter(c => HAN_RE.test(c)))];
  else {
    chars = [...due];
    const fromWords = [...new Set(learnedWords().flatMap(w => [...w.hz]))].filter(c => HAN_RE.test(c) && !S.charMemory[c]);
    chars = chars.concat(shuffle(fromWords));
    if (chars.length < 5) chars = chars.concat(FOUNDATION.filter(c => !chars.includes(c)));
  }
  RC = { chars: chars.slice(0, 5), i: 0, res: [] };
  drawRecall();
}
function recallPrompt(c) {
  const w = VOCAB.filter(x => x.hz.includes(c) && [...x.hz].length <= 3).sort((a, b) => (S.wordMemory[b.hz] ? 1 : 0) - (S.wordMemory[a.hz] ? 1 : 0) || (a.h3 || 9) - (b.h3 || 9))[0];
  return { o: CHARS[c] || {}, w };
}
function drawRecall() {
  const c = RC.chars[RC.i];
  if (!c) {
    markDay('write'); save();
    const good = RC.res.filter(r => r <= 2).length;
    recordPracticeStat('recall', RC.res.length ? good / RC.res.length * 100 : 100);
    return render(`<div class="quiz-wrap"><div class="card result"><h2>Viết đúng ${good}/${RC.res.length} chữ</h2><p class="muted">Chữ viết sai đã được đưa vào lịch ôn, ngày mai sẽ gặp lại.</p><div class="row"><a class="btn" href="#/practice/recall" data-action="retry">Viết tiếp 5 chữ</a><a class="btn ghost" href="#/review">Về phòng ôn tập</a><a class="btn ghost" href="#/practice">Luyện tập</a></div></div></div>`);
  }
  const { o, w } = recallPrompt(c);
  render(`<div class="quiz-wrap"><div class="quiz-top"><a class="icon-btn" href="#/" aria-label="Thoát">✕</a><div class="meter"><i style="width:${RC.i / RC.chars.length * 100}%"></i></div><span class="quiz-count">${RC.i + 1} / ${RC.chars.length}</span></div>
    <div class="card q-card" style="text-align:center"><span class="q-kind">Viết từ trí nhớ</span>
      <div class="pinyin t${toneOf(o.py)}" style="font-size:2rem;margin-top:8px">${esc(o.py || '')}</div>
      <div class="hv" style="font-size:1.3rem">${esc(o.hv || '')}</div><div style="font-weight:600">${esc(o.vi || '')}</div>
      ${w && w.hz !== c ? `<div class="muted mt">trong từ <span class="hz" style="font-size:1.3rem">${esc(w.hz.replace(c, '＿'))}</span> ${pyHTML(w.py)} · ${esc(w.vi.split(';')[0])}</div>` : ''}
      <div class="writer-box mt" id="writer" style="margin:16px auto 0"></div><p class="muted" id="wrStatus" style="font-size:.9rem">Viết lại chữ, không có mẫu. Sai 3 lần sẽ hiện gợi ý.</p>
      <div class="row" style="justify-content:center">${speakBtn(c)}<button class="btn ghost small" data-action="rc-show">Không nhớ — cho xem</button></div></div></div>`);
  makeWriter($('#writer'), c, { outline: false }).then(wr => {
    if (!wr) return; RC.writer = wr;
    wr.quiz({ showHintAfterMisses: 3, onMistake: d => { $('#wrStatus').textContent = `Nét ${d.strokeNum + 1} chưa đúng.`; },
      onComplete: d => {
        const m = d.totalMistakes; RC.res.push(m);
        rememberChar(c, m <= 2 ? 'good' : m <= 5 ? 'hard' : 'again'); study(m <= 2 ? 6 : 2); save();
        $('#wrStatus').innerHTML = `<b>${m <= 2 ? '✓ Nhớ tốt' : '△ Cần ôn thêm'}</b> · ${m} lỗi`;
        setTimeout(() => { if (RC && RC.chars[RC.i] === c) { RC.i++; drawRecall(); } }, 900);
      } });
  });
}

/* --- Cấu tạo & bộ thủ --- */
function practiceRadical() {
  const chars = [...new Set(poolWords().concat(H3[1], H3[2]).flatMap(w => [...w.hz]))].filter(c => CHARS[c] && CHARS[c].type === 'pictophonetic' && CHARS[c].semantic && CHARS[c].phonetic && HAN_RE.test(CHARS[c].semantic) && HAN_RE.test(CHARS[c].phonetic));
  const comps = [...new Set(Object.values(CHARS).map(o => o.radical).filter(x => x && HAN_RE.test(x)))];
  const qs = pick(chars, 10).map(c => {
    const o = CHARS[c], askSem = Math.random() < .55, ans = askSem ? o.semantic : o.phonetic;
    const opts = uniq([o.semantic, o.phonetic, ...pick(comps.filter(x => x !== o.semantic && x !== o.phonetic), 4)]).slice(0, 4);
    const sp = CHARS[o.phonetic] || {};
    return { kind: askSem ? 'Phần nào gợi NGHĨA?' : 'Phần nào gợi ÂM?', type: 'mcq', hzOpts: true, speak: c,
      html: `<div class="q-big">${c}</div><div class="q-sub" style="text-align:center">${pyHTML(o.py)} · <span class="hv">${esc(o.hv)}</span> · ${esc(o.vi)}</div>`,
      options: shuffle(opts), answer: ans,
      explain: `<span class="hz">${c}</span> = <span class="hz">${o.semantic}</span> (gợi nghĩa${CHARS[o.semantic] ? ': ' + esc((CHARS[o.semantic].vi || '').split(';')[0]) : ''}) + <span class="hz">${o.phonetic}</span> (gợi âm: ${esc(sp.py || '')} ${sp.hv ? '· ' + esc(sp.hv) : ''})` };
  });
  runQuiz({ title: 'Cấu tạo & bộ thủ', qs, back: QBACK, retry: '#/practice/radical', onFinish: finishCfg('b-radicals', 'lesson', 'radical') });
}
/* --- Chữ dễ nhầm --- */
function practiceConfuse() {
  const items = shuffle(CONFUSABLES.flatMap(g => g.chars.map(c => ({ c, g }))).filter(x => CHARS[x.c])).slice(0, 12);
  const qs = items.map(({ c, g }) => {
    const o = CHARS[c];
    let opts = [...g.chars];
    if (opts.length < 3) opts = opts.concat(pick(CONFUSABLES.filter(x => x !== g).flatMap(x => x.chars), 3 - opts.length));
    return { kind: 'Chọn đúng chữ', type: 'mcq', hzOpts: true, speak: c,
      html: `<div class="q-prompt">Chữ nào là</div><div class="q-big" style="font-size:2rem">${pyHTML(o.py)} · <span class="hv">${esc(o.hv)}</span></div><div class="q-sub" style="text-align:center">${esc(o.vi)}</div>`,
      options: shuffle(opts.slice(0, 5)), answer: c,
      explain: `<div class="diff-chars">${g.chars.map(x => `<span class="hz">${x}</span>`).join('')}</div><div class="muted">${esc(g.note)}</div>` };
  });
  runQuiz({ title: 'Chữ dễ nhầm', qs, back: QBACK, retry: '#/practice/confuse', onFinish: finishCfg('b-confuse', 'lesson', 'confuse') });
}
function viewConfuseList() {
  render(`${pHead('Chữ Hán', 'Chữ dễ nhầm', 'Đặt các chữ cạnh nhau để thấy điểm khác. Bấm chữ để nghe, rồi làm bài kiểm tra.')}
    <div class="row" style="margin-bottom:18px"><a class="btn" href="#/practice/confuse/quiz">Làm bài kiểm tra →</a></div>
    <div class="grid g3 rot">${CONFUSABLES.map(g => `<div class="card"><div class="diff-chars">${g.chars.map(c => `<button class="hz" data-speak="${c}" title="${esc((CHARS[c] || {}).py || '')}">${c}<small class="pinyin t${toneOf((CHARS[c] || {}).py)}">${esc((CHARS[c] || {}).py || '')}</small></button>`).join('')}</div><p class="muted" style="margin:8px 0 0;font-size:.92rem">${esc(g.note)}</p></div>`).join('')}</div>`);
}
/* --- Trắc nghiệm từ vựng --- */
function practiceVocab() {
  const pool = poolWords(), words = pick(pool, 12);
  runQuiz({ title: 'Trắc nghiệm từ vựng', qs: words.map(w => vocabQ(w, pool)), back: QBACK, retry: '#/practice/vocab', onFinish: finishCfg(null, 'lesson', 'vocab') });
}
/* --- Điền từ & xếp câu --- */
function sentenceItems(n, maxLen = 16) {
  const out = [];
  for (const w of shuffle(poolWords().concat(H3[1]))) {
    const s = sentencesFor(w.hz, 3).find(x => hanOnly(x.zh).length <= maxLen && x.zh.includes(w.hz));
    if (s && !out.some(o => o.s.zh === s.zh)) out.push({ w, s });
    if (out.length >= n) break;
  }
  return out;
}
function practiceCloze() {
  loadSentences().then(() => {
    const pool = poolWords(), items = sentenceItems(10);
    const qs = items.map(({ w, s }) => {
      const others = pick(pool.concat(H3[1]).filter(x => x.hz !== w.hz && [...x.hz].length === [...w.hz].length && !s.zh.includes(x.hz)), 3).map(x => x.hz);
      return { kind: 'Điền từ vào câu', type: 'mcq', hzOpts: true, word: w.hz, speak: s.zh,
        html: `<div class="q-sentence hz" style="text-align:center">${esc(s.zh).split(esc(w.hz)).join('<span class="blank">？</span>')}</div><div class="q-sub" style="text-align:center">${esc(s.vi || s.en)}</div>`,
        options: shuffle([w.hz, ...others]), answer: w.hz, explain: `<div class="hz">${esc(s.zh)}</div><div class="muted">${esc(s.py)}</div>` };
    });
    if (!qs.length) return toast('Chưa có câu ví dụ cho nguồn từ này');
    runQuiz({ title: 'Điền từ vào câu', qs, back: QBACK, retry: '#/practice/cloze', onFinish: finishCfg(null, 'lesson', 'cloze') });
  });
}
function practiceOrder() {
  loadSentences().then(() => {
    const items = sentenceItems(8, 12);
    const qs = items.map(({ s }) => {
      const toks = segment(s.zh.replace(/[。？！，、；：?!.,;:“”"]/g, '')).filter(Boolean);
      return { kind: 'Sắp xếp thành câu', type: 'order', tokens: toks, answer: toks.join(''), speak: s.zh,
        html: `<div class="q-prompt">Xếp các từ thành câu có nghĩa:</div><div class="q-sub" style="font-size:1.1rem">“${esc(s.vi || s.en)}”</div>`,
        explain: `<div class="hz">${esc(s.zh)}</div><div class="muted">${esc(s.py)}</div>` };
    }).filter(q => q.tokens.length >= 3 && q.tokens.length <= 8);
    if (!qs.length) return toast('Chưa có câu phù hợp cho nguồn từ này');
    runQuiz({ title: 'Sắp xếp câu', qs, back: QBACK, retry: '#/practice/order', onFinish: finishCfg(null, 'lesson', 'order') });
  });
}
/* --- Đặt câu --- */
let MK = null;
function viewMake() {
  loadSentences().catch(() => {}).finally(() => {
    const cand = newToday().concat(shuffle(learnedWords()).slice(0, 10), H3[1].slice(0, 30));
    const w = (MK && MK.w && !MK.done) ? MK.w : cand.find(x => !(S.mySentences[x.hz] || []).length) || cand[0];
    MK = { w, done: false };
    drawMake();
  });
}
function drawMake() {
  const w = MK.w, ex = sentencesFor(w.hz, 2), mine = Object.entries(S.mySentences || {}).flatMap(([hz, l]) => l.map(s => ({ hz, ...s }))).sort((a, b) => (b.d > a.d ? 1 : -1)).slice(0, 12);
  render(`${pHead('Từ & câu', 'Đặt câu với từ mới', 'Viết một câu tiếng Trung có dùng từ này (gõ bằng bộ gõ pinyin của máy). Câu càng gắn với công việc/cuộc sống của bạn càng nhớ lâu.')}
    <div class="grid g2" style="align-items:start">
      <div class="card"><div class="row"><span class="hz" style="font-size:3rem">${esc(w.hz)}</span><div>${pyHTML(w.py)}<div class="hv">${esc(w.hv)}</div><div style="font-weight:600">${esc(w.vi)}</div></div><span class="spacer"></span>${speakBtn(w.hz)}</div>
        <form data-action="lf-make" class="mt"><textarea class="tool-input hz" name="s" rows="3" placeholder="Ví dụ: 我每天都${esc(w.hz)}…" style="font-size:1.25rem"></textarea><input class="tool-input mt" name="vi" placeholder="Nghĩa tiếng Việt của câu (không bắt buộc)"><div class="row mt"><button class="btn">Lưu & nghe máy đọc</button><button type="button" class="btn ghost" data-action="mk-next">Từ khác</button></div></form>
        <div id="mkFb"></div>
        <details class="mt"><summary class="muted">Xem câu mẫu (${ex.length})</summary>${ex.map(s => `<div class="ex"><div><div class="zh hz">${esc(s.zh)}</div><div class="py">${esc(s.py)}</div><div class="vi">${esc(s.vi || s.en)}</div></div>${speakBtn(s.zh)}</div>`).join('') || '<p class="muted">Chưa có câu mẫu.</p>'}</details></div>
      <div class="card"><h3>Sổ câu của tôi</h3>${mine.length ? mine.map(s => `<div class="ex"><div><div class="zh hz">${esc(s.s)}</div><div class="vi">${esc(s.vi || '')} <small class="muted">· ${esc(s.hz)} · ${s.d.split('-').reverse().join('/')}</small></div></div>${speakBtn(s.s)}</div>`).join('') : '<p class="muted">Câu bạn đặt sẽ hiện ở đây — đọc lại chúng khi ôn tập.</p>'}</div>
    </div>`);
}
/* --- BCT --- */
function practiceBCT() {
  const lines = WORK_SCENES.flatMap(s => s.lines);
  const ww = WORK.words;
  const qs = [];
  pick(ww, 5).forEach(w => qs.push(vocabQ(w, ww)));
  pick(lines, 4).forEach(l => qs.push({ kind: 'Chọn câu tiếng Trung đúng nghĩa', type: 'mcq', hzOpts: true, speak: l[0],
    html: `<div class="q-prompt">Câu nào có nghĩa:</div><div class="q-big" style="font-size:1.3rem;font-family:var(--font-ui)">“${esc(l[2])}”</div>`,
    options: shuffle([l[0], ...pick(lines.filter(x => x !== l), 3).map(x => x[0])]), answer: l[0], optHTML: o => `<span class="hz" style="font-size:1.05rem">${esc(o)}</span>`, explain: `<div class="muted">${esc(l[1])}</div>` }));
  pick(lines.filter(l => ww.some(w => [...w.hz].length >= 2 && l[0].includes(w.hz))), 3).forEach(l => {
    const w = ww.find(x => [...x.hz].length >= 2 && l[0].includes(x.hz));
    qs.push({ kind: 'Điền từ thương mại', type: 'mcq', hzOpts: true, word: w.hz, speak: l[0],
      html: `<div class="q-sentence hz" style="text-align:center">${esc(l[0]).replace(esc(w.hz), '<span class="blank">？</span>')}</div><div class="q-sub" style="text-align:center">${esc(l[2])}</div>`,
      options: shuffle([w.hz, ...pick(ww.filter(x => x.hz !== w.hz && [...x.hz].length === [...w.hz].length), 3).map(x => x.hz)]), answer: w.hz, explain: `<div class="muted">${esc(l[1])}</div>` });
  });
  runQuiz({ title: 'Kiểu đề BCT', qs: shuffle(qs), back: QBACK, retry: '#/practice/bct', onFinish: finishCfg('w-bct', 'lesson', 'bct') });
}
/* --- Nét cơ bản --- */
function viewStrokes() {
  render(`${pHead('Chữ Hán', 'Nét cơ bản & quy tắc viết', 'Mọi chữ Hán được ghép từ khoảng 8 nét cơ bản và viết theo 7 quy tắc. Xem, rồi tự viết 5 chữ đầu tiên (không mẫu) để hoàn thành bài.')}
    <h3>8 nét cơ bản</h3><div class="grid g4 rot mt">${BASIC_STROKES.map(s => `<div class="card stroke-card"><span class="hz">${s[0]}</span><b>${s[1]}</b><small class="muted">${s[2]}</small></div>`).join('')}</div>
    <h3 class="mt-lg">7 quy tắc thứ tự nét</h3><div class="grid g4 rot mt">${STROKE_RULES.map(r => `<a class="card stroke-card" href="#/tools/write/${encodeURIComponent(r[1])}"><span class="hz">${r[1]}</span><b>${r[0]}</b><small class="muted">Bấm để xem nét →</small></a>`).join('')}</div>
    <h3 class="mt-lg">Chữ đầu tiên để luyện tay</h3><div class="pick-row mt">${FIRST_CHARS.map(c => `<a href="#/tools/write/${encodeURIComponent(c)}" class="hz">${c}</a>`).join('')}</div>
    <p class="muted mt">Đã tự viết đạt: ${S.units.strokeCount || 0}/5 chữ.</p>`);
}

/* =========================================================
   TIẾNG TRUNG CÔNG VIỆC
   ========================================================= */
function viewWork() {
  render(`<div class="page-head"><div><span class="eyebrow">Nhánh A</span><h1>Tiếng Trung công việc</h1><p class="lead">${WORK.words.length} từ công sở trong ${WORK.groups.length} nhóm và ${WORK_SCENES.length} tình huống hội thoại. Học từ trước, rồi luyện nói theo tình huống.</p></div></div>
    <div class="row" style="margin-bottom:18px"><a class="btn" href="#/work/scenes">Tình huống hội thoại →</a><a class="btn ghost" href="#/practice/bct">Luyện kiểu đề BCT</a></div>
    <div class="grid g3 rot deck-grid">${WORK.groups.map(g => { const d = getDeck('work-' + g.id), l = d.words.filter(w => S.wordMemory[w.hz]).length; return `<a class="card deck" href="#/deck/work-${g.id}"><div class="deck-top"><span class="deck-ic">${g.icon}</span>${starsHTML(S.vocabStars['work-' + g.id] || 0)}</div><h3>${esc(g.name)}</h3><div class="preview">${d.words.slice(0, 6).map(w => w.hz).join(' · ')}</div><div class="muted" style="font-size:.85rem">${d.words.length} từ · đã học ${l}</div>${bar(l / d.words.length)}</a>`; }).join('')}</div>`);
}
function viewScenes() {
  render(`${back('#/work', 'Tiếng Trung công việc')}<div class="page-head mt"><div><span class="eyebrow">Hội thoại công việc</span><h1>${WORK_SCENES.length} tình huống</h1><p class="lead">Đọc – nghe – che nghĩa tự dịch – rồi luyện nói từng câu với máy chấm.</p></div></div>
    <div class="grid g3 rot">${WORK_SCENES.map(s => `<a class="card feature" href="#/work/scene/${s.id}">${S.units['scene-' + s.id] ? '<span class="tag-new">ĐÃ LUYỆN</span>' : ''}<span class="feature-ic">${s.icon}</span><h3>${esc(s.title)}</h3><p class="hz">${esc(s.lines[0][0])}</p><span class="go">Mở →</span></a>`).join('')}</div>`);
}
let SC_HIDE = false;
function viewScene(id) {
  const s = WORK_SCENES.find(x => x.id === id);
  if (!s) return viewNotFound();
  render(`${back('#/work/scenes', 'Tình huống')}<div class="lesson-hero mt"><div><span class="eyebrow">Hội thoại công việc</span><h1><span class="hz" style="color:var(--c1)">${s.icon}</span> ${esc(s.title)}</h1>
      <div class="row"><button class="btn" data-action="scene-all" data-id="${s.id}">🔊 Nghe cả bài</button><a class="btn ghost" href="#/practice/speak/work/${s.id}">🎙 Luyện nói từng câu</a><button class="btn ghost" data-action="scene-hide" data-id="${s.id}">${SC_HIDE ? 'Hiện nghĩa' : 'Che nghĩa để tự dịch'}</button></div></div></div>
    <div class="section">${s.lines.map(l => `<div class="ex"><div><div class="zh hz">${segment(l[0]).map(t => W(t) ? `<span class="tok" data-action="word" data-hz="${esc(t)}">${esc(t)}</span>` : esc(t)).join('')}</div><div class="py">${esc(l[1])}</div><div class="vi ${SC_HIDE ? 'hidden-vi' : ''}">${esc(l[2])}</div></div>${speakBtn(l[0])}</div>`).join('')}
    <p class="muted" style="font-size:.85rem">Bấm vào từng từ trong câu để xem nghĩa và thêm vào thư mục.</p></div>`);
}

/* =========================================================
   ÔN TẬP
   ========================================================= */
const _viewReview = viewReview;
viewReview = function () {
  if (window.JOURNEY_APP && !JOURNEY_APP.ready()) {
    JOURNEY_APP.load().then(() => { if (/^#\/review\/?$/.test(location.hash)) viewReview(); }).catch(() => {});
  }
  const due = dueWords(), dc = dueChars(), learned = learnedWords();
  const sagaDues = window.JOURNEY_APP && JOURNEY_APP.ready() ? JOURNEY_APP.dueMans() : [];
  const counts = [0, 0, 0, 0, 0, 0];
  learned.forEach(w => {
    const lv = srsLevelOf(w.hz);
    if (lv >= 1 && lv <= 6) counts[lv - 1]++;
  });
  const maxBox = Math.max(1, ...counts);
  const acc = S.totalAttempts ? Math.round(S.totalCorrect / S.totalAttempts * 100) : 0;
  const starredN = Object.keys(S.starred || {}).length;
  const folderN = Object.keys(S.folders || {}).length;
  const cap = String(S.reviewCap || 20);
  const nextDays = range(1, 8).map(k => {
    const d = addDays(today(), k);
    const n = learned.filter(w => {
      const wm = S.wordMemory[w.hz];
      return (wm.dueAt ? fmtDate(new Date(wm.dueAt)) : wm.due) === d;
    }).length;
    return [d, n];
  });
  const maxDay = Math.max(1, ...nextDays.map(([, n]) => n));
  const capPills = [['10', '10 thẻ · ~2p'], ['20', '20 thẻ · ~4p'], ['all', `Tất cả (${due.length})`]]
    .map(([v, l]) => `<button type="button" data-action="rv-cap" data-v="${v}" class="${cap === v ? 'on' : ''}">${l}</button>`).join('');
  const heroHTML = (due.length || dc.length) ? `
    <section class="card rv-hero">
      <div class="rv-hero-top">
        <div>
          <span class="eyebrow">Cần ôn hôm nay</span>
          <div class="rv-hero-nums">
            <span class="rv-num"><b style="color:var(--c1)">${due.length}</b> <small>thẻ từ</small></span>
            ${dc.length ? `<span class="rv-dot">·</span><span class="rv-num"><b style="color:var(--son)">${dc.length}</b> <small>chữ viết</small></span>` : ''}
          </div>
        </div>
        ${due.length > 10 ? `<div class="rv-cap-wrap"><small class="muted">Cỡ phiên ôn</small><div class="tabs rv-cap-tabs">${capPills}</div></div>` : ''}
      </div>
      <div class="rv-hero-acts">
        ${due.length ? `<a class="btn" href="#/review/session/active/${cap}">▶ Ôn chủ động (4 kỹ năng)</a><a class="btn ghost" href="#/review/session/flash/${cap}">🃏 Lật thẻ nhanh</a>` : ''}
        ${dc.length ? `<a class="btn ${due.length ? 'ghost' : ''}" href="#/practice/recall">✍ Ôn ${dc.length} chữ viết</a>` : `<a class="btn ghost" href="#/practice/recall">✍ Luyện viết trí nhớ</a>`}
      </div>
    </section>` : `
    <section class="card rv-hero rv-empty">
      <div class="rv-empty-ic" aria-hidden="true">🎋</div>
      <div>
        <h2>Hôm nay không còn thẻ đến hạn!</h2>
        <p class="muted">Trí nhớ của bạn đang rất ổn định. Hãy học thêm màn mới trên Hành trình hoặc đọc 1 truyện ngắn để nạp từ theo ngữ cảnh.</p>
        <div class="row mt"><a class="btn" href="#/">Về Hành trình →</a><a class="btn ghost" href="#/practice">🎧 Luyện nghe</a><a class="btn ghost" href="#/tools">🎯 Luyện 15 kỹ năng</a></div>
      </div>
    </section>`;

  render(`<div class="page-head"><div><span class="eyebrow">Phòng ôn tập · lặp lại ngắt quãng</span><h1>Ôn đúng lúc sắp quên</h1><p class="lead">Đồng bộ 6 cấp trí nhớ thống nhất với Hành trình: 20 phút → 10 giờ → 1 ngày → 3 ngày → 7 ngày → 21 ngày+.</p></div></div>
    ${heroHTML}
    ${sagaDues.length ? `<div class="card rv-saga-banner mt"><div style="flex:1;min-width:200px"><b>⏰ ${sagaDues.length} màn Hành trình có từ đến hạn ôn</b><div class="muted" style="font-size:.88rem">${sagaDues.slice(0, 4).map(m => JOURNEY_APP.label(m)).join(' · ')}${sagaDues.length > 4 ? '…' : ''}</div></div><a class="btn small" href="#/on/${JOURNEY_APP.href(sagaDues[0])}">Ôn ${JOURNEY_APP.label(sagaDues[0])} →</a></div>` : ''}
    <div class="grid g3 rot mt rv-kpis">
      <div class="card rv-kpi"><span class="eyebrow">Đã học</span><div class="streak-num"><b style="color:var(--a)">${learned.length}</b><span class="muted">từ · ${Object.keys(S.charMemory || {}).length} chữ</span></div><a class="btn ghost small" href="#/deck/learned">Xem & kiểm tra</a></div>
      <div class="card rv-kpi"><span class="eyebrow">Độ chính xác</span><div class="streak-num"><b style="color:var(--a)">${acc}%</b><span class="muted">${S.totalCorrect}/${S.totalAttempts} câu</span></div><a class="btn ghost small" href="#/practice/vocab">Luyện từ vựng</a></div>
      <div class="card rv-kpi"><span class="eyebrow">Kho từ riêng</span><div class="streak-num"><b style="color:var(--a)">${starredN}</b><span class="muted">★ · ${folderN} thư mục</span></div><a class="btn ghost small" href="#/folders">Mở thư mục</a></div>
    </div>
    ${window.HF_PROGRESS_METRICS ? `<div class="card section"><div class="section-head"><h3>Tiến bộ nghe video &amp; SRS</h3><a class="btn ghost small" href="#/practice/video/hsk1">▶ Mở kho Video</a></div>${window.HF_PROGRESS_METRICS.cardsHTML()}</div>` : ''}
    <div class="card section"><div class="section-head"><h3>Phân bố 6 cấp trí nhớ</h3><span class="muted">Cấp càng cao, từ càng bám rễ lâu.</span></div>
      <div class="boxes rot">${counts.map((c, i) => `<div class="box-col"><b>${c}</b><div class="box-bar-wrap"><i style="height:${c ? Math.max(8, Math.round(c / maxBox * 100)) : 4}%"></i></div><span>${SRS_NAMES[i + 1]}<small>${SRS_SHORT[i + 1]}</small></span></div>`).join('')}</div></div>
    <div class="card section"><div class="section-head"><h3>Dự báo 7 ngày tới</h3><span class="muted">Số thẻ dự kiến đến hạn mỗi ngày</span></div>
      <div class="week-load">${nextDays.map(([d, n]) => `<div class="wl-day"><b>${n}</b><div class="wl-bar"><i style="height:${n ? Math.max(12, Math.round(n / maxDay * 100)) : 4}%"></i></div><span class="muted">${d.slice(8)}/${d.slice(5, 7)}</span></div>`).join('')}</div></div>`);
};

/* =========================================================
   CÁCH HỌC & GHI NHỚ
   ========================================================= */
function viewGuide() {
  const hard = [
    ['Phát âm sai thanh điệu', 'Nghe và nhại lại từng cặp âm', '#/practice/tonepair', '20 cặp thanh + thu âm so sánh'],
    ['Nhầm zh, ch, sh', 'Thu âm giọng mình, so sánh với giọng mẫu', '#/practice/minimal/zh-z', 'Cặp âm dễ nhầm + 🎙'],
    ['Hay quên chữ Hán', 'Học chữ theo bộ thủ, cấu tạo, thành phần gợi âm', '#/chars', '100 chữ nền tảng có phân tích'],
    ['Nhầm chữ gần giống', 'Đặt các chữ cạnh nhau để so sánh (日/目, 土/士)', '#/practice/confuse', 'Bảng chữ dễ nhầm + bài tập'],
    ['Biết pinyin, quên mặt chữ', 'Mỗi ngày đọc chữ, viết lại từ trí nhớ, ôn cách quãng', '#/practice/recall', 'Viết từ trí nhớ + lịch ôn chữ'],
  ];
  const week = [
    ['Ngày 1', 'Bảng chữ cái: phụ âm đầu + 4 thanh. Bài “Nghe chọn thanh”.', '#/alphabet'],
    ['Ngày 2', 'Vận mẫu + 20 cặp thanh điệu. Thu âm 5 từ.', '#/practice/tonepair'],
    ['Ngày 3', 'zh/ch/sh · z/c/s · j/q/x và n/l. Thu âm so sánh.', '#/practice/minimal/zh-z'],
    ['Ngày 4', 'Nét cơ bản + quy tắc viết. Viết 一二三十人口大小.', '#/practice/strokes'],
    ['Ngày 5', 'Bộ thủ + bộ 1 của 100 chữ nền tảng.', '#/chars/0'],
    ['Ngày 6', 'Nghe chép pinyin + ngữ pháp 是 / 吗.', '#/practice/dictation'],
    ['Ngày 7', 'Ôn tập + tình huống “Tự giới thiệu ở công ty”.', '#/work/scene/gioithieu'],
  ];
  render(`<div class="page-head"><div><span class="eyebrow">Hướng dẫn</span><h1>Cách học & ghi nhớ</h1><p class="lead">Tiếng Trung khó nhất ở <b>thanh điệu</b> và <b>chữ Hán</b>. HánFlash được thiết kế để luyện đúng hai thứ đó mỗi ngày, bằng thực hành chứ không chỉ đọc lý thuyết.</p></div></div>

    <section class="card"><h2>1. Lộ trình tổng thể</h2>
      <div class="flow mt">${['Pinyin<small>1–2 tuần</small>', 'Nền tảng<small>2–3 tuần</small>', 'HSK 1–3<small>4–6 tháng</small>'].map(x => `<div class="flow-step">${x}</div>`).join('<span class="flow-arr">→</span>')}<span class="flow-arr">→</span>
        <div class="flow-fork"><div class="flow-step">Tiếng Trung công việc → BCT<small>3–6 tháng · giao tiếp & đi làm</small></div><div class="flow-step">HSK 4–9<small>1–3 năm · thi chứng chỉ</small></div></div></div>
      <p class="muted mt">Vì sao HSK 1–3 trước công việc? Tiếng Trung công sở dùng lại ~80% từ cơ bản (的, 了, 要, 可以, 时候…). Có nền HSK 3 (~2.200 từ), bạn học từ chuyên ngành rất nhanh. Nếu đi làm sớm, HánFlash cài sẵn 2 từ công việc mỗi ngày ngay trong giai đoạn HSK 1–3.</p></section>

    <section class="card section"><h2>2. Một buổi học 25 phút (màn hình “Hôm nay”)</h2><div class="grid g3 rot mt">
      ${[['5′', 'Ôn thẻ đến hạn', 'Luôn ôn trước khi học mới.'], ['8′', 'Từ mới + đặt câu', 'Thẻ lật → kiểm tra → đặt 1 câu.'], ['5′', 'Phát âm', 'Cặp thanh, cặp âm, thu âm.'], ['5′', 'Viết chữ từ trí nhớ', '5 chữ, không mẫu.'], ['2′', 'Nói 1 câu công việc', 'Nghe – nhại – máy chấm.']].map(x => `<div class="card"><b style="font-size:1.6rem;color:var(--c1)">${x[0]}</b><h3>${x[1]}</h3><p class="muted" style="margin:0">${x[2]}</p></div>`).join('')}</div></section>

    <section class="card section"><h2>3. Bảy nguyên tắc ghi nhớ</h2><ol class="guide-list mt">
      <li><b>Lặp lại ngắt quãng.</b> Ôn đúng lúc sắp quên: 1 → 3 → 7 → 14 → 30 → 60 → 120 ngày. Mỗi lần nhớ lại thành công, trí nhớ bền gấp đôi. Đừng ôn dồn một lúc.</li>
      <li><b>Chủ động nhớ lại, không đọc lại.</b> Nhìn chữ → tự nói âm và nghĩa → rồi mới lật thẻ. Nhìn pinyin → tự viết chữ. Việc “cố nhớ” mới tạo trí nhớ.</li>
      <li><b>Dùng âm Hán Việt làm cầu nối.</b> 学生 = học sinh, 经济 = kinh tế. Khoảng 60% từ tiếng Việt có gốc Hán; hãy đọc âm Hán Việt mỗi khi học từ. Cẩn thận “bẫy nghĩa” (走 tẩu = đi bộ, không phải chạy).</li>
      <li><b>Tách chữ thành mảnh.</b> ~80% chữ Hán là chữ hình thanh = bộ gợi nghĩa + phần gợi âm: 妈 = 女 (phụ nữ) + 马 (mǎ). Nhớ 200 mảnh là đọc được hàng nghìn chữ.</li>
      <li><b>Đặt chữ dễ nhầm cạnh nhau.</b> 日/目, 土/士, 己/已: học chung, so điểm khác, làm bài chọn đúng chữ.</li>
      <li><b>Học từ trong câu, gắn với đời mình.</b> Mỗi từ mới, tự đặt 1 câu về công việc của bạn. Câu do chính mình nghĩ ra nhớ lâu hơn nhiều câu đọc sẵn.</li>
      <li><b>Nghe – nhại – thu âm.</b> Thanh điệu là kỹ năng cơ bắp: nghe mẫu, nói to ngay, thu lại và so sánh. Nói thành tiếng chứ không đọc thầm.</li>
    </ol></section>

    <section class="card section"><h2>4. Điểm khó và cách HánFlash xử lý</h2><table class="sandhi mt"><thead><tr><th>Khó khăn</th><th>Cách xử lý</th><th>Bài tập</th></tr></thead><tbody>
      ${hard.map(h => `<tr><td><b>${h[0]}</b></td><td>${h[1]}</td><td><a href="${h[2]}">${h[3]} →</a></td></tr>`).join('')}</tbody></table></section>

    <section class="card section"><h2>5. Bảy ngày đầu tiên</h2><div class="grid g4 rot mt">${week.map(w => `<a class="card" href="${w[2]}" style="text-decoration:none"><b style="color:var(--c1)">${w[0]}</b><p style="margin:6px 0 0">${w[1]}</p></a>`).join('')}</div></section>

    <section class="card section"><h2>6. Mốc dài hạn (8 từ mới/ngày)</h2><table class="sandhi mt"><tbody>
      <tr><td><b>Tháng 1</b></td><td>Pinyin vững, 100 chữ nền tảng, ≈200 từ HSK 1, tự giới thiệu được.</td></tr>
      <tr><td><b>Tháng 2–3</b></td><td>Xong HSK 1 (500 từ) và nửa HSK 2. Hỏi đường, mua bán, nói chuyện đơn giản.</td></tr>
      <tr><td><b>Tháng 4–6</b></td><td>HSK 2–3 (≈2.200 từ) + từ công việc. Nghe hiểu chỉ thị, báo cáo ngắn, nhắn WeChat.</td></tr>
      <tr><td><b>Tháng 7–12</b></td><td>Nhánh công việc: họp, báo giá, đơn hàng, nhà máy; luyện đề BCT. Hoặc HSK 4.</td></tr>
      <tr><td><b>Năm 2+</b></td><td>HSK 5–6 / BCT B; đọc email, hợp đồng; nói chuyện tự nhiên.</td></tr></tbody></table></section>

    <section class="card section"><h2>7. Quy tắc vàng</h2><ul class="points mt">
      <li><span>Ôn trước, học mới sau. Nếu bận, chỉ cần làm việc số 1 (ôn tập) cũng giữ được chuỗi.</span></li>
      <li><span>Không nghỉ quá 1 ngày. 15 phút mỗi ngày tốt hơn 2 tiếng mỗi cuối tuần.</span></li>
      <li><span>Luôn nói to. Tai và miệng phải cùng học.</span></li>
      <li><span>Gặp từ cần cho công việc → tra từ điển → bấm ＋ đưa vào thư mục. Từ của bạn quan trọng hơn mọi giáo trình.</span></li>
      <li><span>Xuất tiến độ (Cài đặt → Xuất .json) mỗi tuần để không mất dữ liệu.</span></li>
    </ul></section>
    <div class="row mt-lg"><a class="btn" href="#/homnay">Về “Hôm nay” →</a><a class="btn ghost" href="#/path">Xem lộ trình</a></div>`);
}

/* =========================================================
   ĐĂNG KÝ ROUTE, ĐIỀU HƯỚNG, SỰ KIỆN
   ========================================================= */
routes.unshift(
  [/^$/, () => viewHome()],
  [/^tutor$/, () => window.HFAI && window.HFAI.view()],
  [/^start$/, viewStart],
  [/^guide$/, viewGuide],
  [/^path$/, viewPath],
  [/^alphabet(?:\/(\w+))?$/, m => viewAlphabet(m[1] || 'table')],
  [/^chars$/, viewChars],
  [/^chars\/(\d+)$/, m => viewCharDeck(+m[1])],
  [/^practice$/, viewPractice],
  [/^practice\/tone1$/, practiceTone1],
  [/^practice\/tonepair$/, practiceTonePair],
  [/^practice\/minimal$/, viewMinimalHub],
  [/^practice\/minimal\/([\w-]+)$/, m => practiceMinimal(m[1])],
  [/^practice\/shadow$/, () => viewShadow('shadow')],
  [/^practice\/speak$/, () => viewShadow('speak')],
  [/^practice\/speak\/work(?:\/(\w+))?$/, m => viewShadow('work', m[1] || '')],
  [/^practice\/dictation$/, viewDictation],
  [/^practice\/strokes$/, viewStrokes],
  [/^practice\/recall(?:\/(.+))?$/, m => viewRecall(m[1] ? decodeURIComponent(m[1]) : '')],
  [/^practice\/radical$/, practiceRadical],
  [/^practice\/confuse$/, viewConfuseList],
  [/^practice\/confuse\/quiz$/, practiceConfuse],
  [/^practice\/vocab$/, practiceVocab],
  [/^practice\/cloze$/, practiceCloze],
  [/^practice\/order$/, practiceOrder],
  [/^practice\/make$/, viewMake],
  [/^practice\/bct$/, practiceBCT],
  [/^work$/, viewWork],
  [/^work\/scenes$/, viewScenes],
  [/^work\/scene\/(\w+)$/, m => viewScene(m[1])],
  [/^folders$/, viewFolders],
  [/^folder\/(\w+)$/, m => viewFolder(m[1])],
  [/^review$/, () => viewReview()],
  [/^tools$/, viewPractice],
  [/^tools\/dict$/, () => viewDict()],
);
navKey = function (h) {
  if (!h) return 'home';
  if (/^(path|roadmap|lesson|quiz\/(grammar|placement)|alphabet|chars|work|deck\/(h3|work)|flash\/(h3|work))/.test(h)) return 'path';
  if (/^(folders?|deck\/folder|flash\/folder)/.test(h)) return 'folders';
  if (/^tools\/dict/.test(h)) return 'dict';
  if (/^(practice|tools|quiz\/deck)/.test(h)) return 'practice';
  return h.split('/')[0];
};
roadmapTabs = function (on) {
  return `<div class="tabs" role="tablist"><a href="#/path">Lộ trình</a><a href="#/roadmap/grammar/1" class="${on === 'g' ? 'on' : ''}">Ngữ pháp</a><a href="#/roadmap/hsk/1" class="${on === 'h' ? 'on' : ''}">Từ vựng HSK</a><a href="#/work">Công việc</a></div>`;
};
const _finishQuiz = finishQuiz;
finishQuiz = function () { markDay('lesson'); return _finishQuiz(); };
const _updateBadge = updateBadge;
updateBadge = function () { const n = dueWords().length + dueChars().length, b = $('#dueBadge'); if (!b) return; b.hidden = !n; b.textContent = n > 99 ? '99+' : n; };

Object.assign(ACTIONS, {
  'add-folder': el => folderPicker(el.dataset.hz),
  'wm-stroke': el => {
    const box = $('#wmStrokeBox'), c = el.dataset.c;
    if (!box || !c) return;
    box.hidden = false;
    box.innerHTML = `<div class="writer-box" id="wmWriter" style="margin:0 auto"></div><p class="muted" style="font-size:.84rem;margin:6px 0 0">Thứ tự nét của chữ <b class="hz">${esc(c)}</b> (lặp lại tự động)</p>`;
    makeWriter($('#wmWriter'), c, { size: 190, outline: true, showChar: true }).then(w => w && w.loopCharacterAnimation());
  },
  'fp-toggle': el => {
    const f = S.folders[el.dataset.f], hz = el.dataset.hz; if (!f) return;
    if (f.words.includes(hz)) { f.words = f.words.filter(x => x !== hz); save(); } else if (!addToFolder(el.dataset.f, hz)) return toast('Không thêm được từ này');
    folderPicker(hz); toast(f.words.includes(hz) ? `Đã thêm vào “${f.name}”` : `Đã bỏ khỏi “${f.name}”`);
  },
  fadd: el => { if (addToFolder(el.dataset.f, el.dataset.hz)) { toast('Đã thêm ' + el.dataset.hz); viewFolder(el.dataset.f); } },
  'folder-rm': el => { const f = S.folders[el.dataset.f]; f.words = f.words.filter(x => x !== el.dataset.hz); save(); viewFolder(el.dataset.f); },
  'folder-del': el => { if (!confirm('Xóa thư mục này? Các từ vẫn còn trong lịch ôn tập.')) return; delete S.folders[el.dataset.f]; save(); location.hash = '#/folders'; },
  'folder-rename': el => { const f = S.folders[el.dataset.f]; const n = prompt('Tên mới', f.name); if (n && n.trim()) { f.name = n.trim().slice(0, 40); save(); viewFolder(el.dataset.f); } },
  dq: el => { $('#dictQ').value = el.dataset.q; $('#dictQ').dispatchEvent(new Event('input')); },
  pool: el => { S.pool = el.dataset.p; save(); if (/^#\/(practice|tools)\/?$/.test(location.hash)) viewPractice(); else $$('.pool-tabs button').forEach(b => b.classList.toggle('on', b === el)); },
  'pr-tab': el => { S.practiceTab = el.dataset.t; save(); viewPractice(); },
  'pr-rec-go': el => { if (el.dataset.p) { S.pool = el.dataset.p; save(); } location.hash = el.dataset.href || '#/practice/vocab'; },
  'rv-cap': el => { S.reviewCap = el.dataset.v === 'all' ? 'all' : +el.dataset.v; save(); viewReview(); },
  'dt-skip': () => { if (!DT || DT.checked) return; const w = DT.items[DT.i]; DT.checked = { ok: false, input: '' }; recordWeak(w.hz, false); drawDictation(); speak(w.hz); },
  'py-cell': el => pyCellModal(el.dataset.s),
  plan: () => openWelcome(),
  'start-now': () => { S.startDate = today(); save(); router(); },
  track: el => { S.track = el.dataset.t; delete day().newWords; save(); viewPath(); toast('Đã chọn nhánh học'); },
  'wr-mode': el => { WR.mode = el.dataset.m; $$('[data-action="wr-mode"]').forEach(b => b.classList.toggle('on', b === el)); wrStart(); },
  'wr-again': () => wrStart(),
  'cd-next': () => cdAdvance(),
  'cd-skip': () => cdAdvance(),
  'sh-rec': () => shRecord(),
  'sh-play': () => shPlay(),
  'sh-cmp': () => shCompare(),
  'sh-sr': () => shRecognize(),
  'sh-slow': () => speak(SH.items[SH.i].zh, 0.55),
  'sh-move': el => shMove(+el.dataset.d),
  'dt-next': () => { DT.i++; DT.checked = null; drawDictation(); },
  'rc-show': () => { if (RC && RC.writer) { RC.writer.showOutline(); $('#wrStatus').textContent = 'Nhìn mẫu mờ và viết theo — chữ này sẽ được ôn lại sớm.'; } },
  'mk-next': () => { MK = null; viewMake(); },
  'scene-all': el => { const s = WORK_SCENES.find(x => x.id === el.dataset.id); let i = 0; const nx = () => { if (i < s.lines.length && location.hash.includes(s.id)) speakThen(s.lines[i++][0], () => setTimeout(nx, 500)); }; nx(); },
  'scene-hide': el => { SC_HIDE = !SC_HIDE; viewScene(el.dataset.id); },
});
/* Thẻ lật & thẻ ôn: hiện chip HSK đúng cho từ ngoài HSK */
const _drawFlash = drawFlash;
drawFlash = function () { _drawFlash(); const w = FL.d.words[FL.i], c = $('.flash-face.front .corner'); if (c) c.textContent = w.h3 ? LV_NAME(w.h3) : w.work ? 'Công việc' : w.user ? 'Từ của bạn' : `HSK ${w.hsk}`; };

document.addEventListener('submit', e => {
  const f = e.target, a = f.dataset.action;
  if (!a || !a.startsWith('lf-')) return;
  e.preventDefault();
  const fd = new FormData(f);
  if (a === 'lf-folder-new') {
    const name = (fd.get('name') || '').trim(); if (!name) return;
    const id = newFolder(name);
    if (f.dataset.hz) { addToFolder(id, f.dataset.hz); folderPicker(f.dataset.hz); toast(`Đã tạo “${name}” và thêm từ`); }
    else location.hash = '#/folder/' + id;
  } else if (a === 'lf-bulk') {
    const id = f.dataset.f, lines = String(fd.get('list') || '').split(/\n/).map(l => l.trim()).filter(Boolean);
    (async () => {
      let ok = 0; const miss = [];
      for (const l of lines) {
        const [hzRaw, viRaw] = l.split(/\s*[|\t]\s*/), hz = hanOnly(hzRaw);
        if (!hz) continue;
        if (!W(hz) && !RESULTS[hz] && API_OK) { try { (await getJSON(API + 'search?limit=3&q=' + encodeURIComponent(hz))).results.forEach(r => { RESULTS[r.hz] = RESULTS[r.hz] || r; }); } catch (err) { /* bỏ qua */ } }
        if (!W(hz) && !RESULTS[hz] && viRaw) RESULTS[hz] = { hz, py: [...hz].map(c => (CHARS[c] || {}).py || '?').join(' '), hv: [...hz].map(c => (CHARS[c] || {}).hv || '').join(' '), vi: viRaw };
        if (addToFolder(id, hz)) ok++; else miss.push(hz);
      }
      viewFolder(id); toast(`Đã thêm ${ok} từ${miss.length ? ` · không tìm thấy: ${miss.join(', ')}` : ''}`);
    })();
  } else if (a === 'lf-plan' || a === 'lf-plan-modal') {
    applyPlan(fd, a === 'lf-plan' ? (e.submitter && e.submitter.value) || 'tomorrow' : null);
    closeModal(); location.hash = '#/homnay'; router();
  } else if (a === 'lf-dict') {
    if (DT.checked) return;
    const v = String(fd.get('py') || '').trim(); if (!v) return;
    const w = DT.items[DT.i], ok = checkPinyinInput(v, w.py, w.hz);
    if (ok) DT.right++;
    S.totalAttempts++; if (ok) S.totalCorrect++;
    if (S.wordMemory[w.hz] || (S.saga && S.saga.mem && S.saga.mem[w.hz])) remember(w.hz, ok ? 'good' : 'again');
    else recordWeak(w.hz, ok);
    save();
    DT.checked = { ok, input: v }; drawDictation(); speak(w.hz);
  } else if (a === 'lf-make') {
    const s = String(fd.get('s') || '').trim(), w = MK.w;
    const fb = $('#mkFb');
    if (hanOnly(s).length < [...w.hz].length + 2) { fb.innerHTML = '<div class="feedback no"><div>Câu hơi ngắn — hãy viết ít nhất một câu hoàn chỉnh có chủ ngữ và động từ.</div></div>'; return; }
    if (!s.includes(w.hz)) { fb.innerHTML = `<div class="feedback no"><div>Câu chưa có từ <span class="hz">${esc(w.hz)}</span>. Hãy dùng đúng từ đang học.</div></div>`; return; }
    (S.mySentences[w.hz] = S.mySentences[w.hz] || []).push({ s, vi: String(fd.get('vi') || '').trim(), d: today() });
    markDay('make'); study(8); save();
    speak(s);
    MK.done = true;
    drawMake();
    $('#mkFb').innerHTML = `<div class="feedback ok"><div><b>✓ Đã lưu vào sổ câu (+8 XP)</b><div class="muted">Nghe máy đọc lại câu của bạn. So với câu mẫu bên dưới xem trật tự từ có giống không. Mẹo: Chủ ngữ + thời gian + nơi chốn + động từ + tân ngữ.</div></div><button class="btn small" data-action="mk-next">Từ khác →</button></div>`;
  }
});
document.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (VIEW === 'dictation' && DT && e.key === 'Enter' && DT.checked) { e.preventDefault(); ACTIONS['dt-next'](); }
  if (VIEW === 'shadow' && SH) {
    if (e.key === ' ') { e.preventDefault(); speak(SH.items[SH.i].zh); }
    else if (e.key === 'ArrowRight') shMove(1);
    else if (e.key === 'ArrowLeft') shMove(-1);
    else if (e.key.toLowerCase() === 'r') shRecord();
  }
});
/* Thanh điệu tô màu cho mục pinyin trong cài đặt — dùng lại applySettings sẵn có */

/* ---------- Khởi động ---------- */
main.innerHTML = '<div class="empty"><span class="hz">载</span><p>Đang nạp từ điển…</p></div>';
loadAll().then(() => {
  bootApp();
  if (window.HF_SYNC) HF_SYNC.start();
  if (!S.startDate && S.onboarded && S.track) { S.startDate = today(); save(); }
}).catch(err => {
  console.error(err);
  main.innerHTML = `<div class="empty"><span class="hz">错</span><h2>Không nạp được dữ liệu</h2><p>Hãy chạy qua máy chủ: <code>python server/server.py</code> rồi mở http://localhost:5179/zh/</p></div>`;
});
