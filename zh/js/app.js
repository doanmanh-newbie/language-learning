'use strict';
/* =========================================================
   HánFlash — ứng dụng học tiếng Trung (SPA thuần, không cần build)
   ========================================================= */

/* ---------- Tiện ích ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const main = $('#main');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const uniq = a => [...new Set(a)];
const rand = a => a[Math.floor(Math.random() * a.length)];
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();

const pad = n => String(n).padStart(2, '0');
const fmtDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => fmtDate(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return fmtDate(d); };
const dayIndex = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };

/* ---------- Trạng thái ---------- */
const KEY = 'hanflash_progress_v1';
const DEFAULT = () => ({
  v: 1, xp: 0, streak: 0, lastPlayed: '', studyDays: [], grammarStars: {}, vocabStars: {}, placementPasses: {},
  wordMemory: {}, starred: {}, totalCorrect: 0, totalAttempts: 0, dailyXp: 0, dailyDate: '',
  charMemory: {}, folders: {}, wordBank: {}, units: {}, days: {}, mySentences: {}, track: '', startDate: '', newPerDay: 8,
  weakWords: {}, practiceStats: {}, reviewCap: 20,
  dictationLogs: [], videoWords: {},
  settings: { theme: 'system', lead: 'auto', size: 'md', pinyin: true, hanviet: true, toneColor: true, fadePinyin: true, goal: 60, rate: 0.82, voiceURI: '', autoNext: true, cloudTts: true },
});
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1) return { ...DEFAULT(), ...s, settings: { ...DEFAULT().settings, ...(s.settings || {}) } };
  } catch (e) { /* dữ liệu hỏng → dùng mặc định */ }
  return DEFAULT();
}
let S = load();
const save = () => {
  S.updatedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Không lưu được tiến độ trên trình duyệt này'); }
  if (window.HF_SYNC) window.HF_SYNC.push();
};
/* Cầu nối cho sync.js: đọc trạng thái và thay bằng bản lấy từ tài khoản. */
window.HF_STATE = {
  get: () => S,
  replace(d) {
    S = { ...DEFAULT(), ...d, settings: { ...DEFAULT().settings, ...(d.settings || {}) } };
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* bộ nhớ đầy */ }
    applySettings(); renderRailFoot(); router();
  },
  clear() {
    const settings = S.settings; S = DEFAULT(); S.settings = settings;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* bộ nhớ đầy */ }
    renderRailFoot(); router();
  },
};

const LEADS = ['muc', 'son', 'kim'];
const LEAD_NAMES = { muc: 'Mực tàu', son: 'Son đỏ', kim: 'Vàng kim' };
const leadToday = () => LEADS[dayIndex() % 3];
function applySettings() {
  const r = document.documentElement, st = S.settings;
  const dark = st.theme === 'dark' || (st.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  r.dataset.theme = dark ? 'dark' : 'light';
  r.dataset.lead = st.lead === 'auto' ? leadToday() : st.lead;
  r.dataset.size = st.size;
  r.dataset.tonecolor = st.toneColor ? 'on' : 'off';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applySettings);

/* ---------- XP, chuỗi ngày, cây trúc ---------- */
const dailyGoal = () => +S.settings.goal || 60;
const STAGES = [[0, 'Hạt mầm'], [150, 'Măng non'], [400, 'Vươn đốt'], [800, 'Phân cành'], [1400, 'Xanh lá'], [2200, 'Rừng trúc']];
const stageOf = xp => STAGES.reduce((acc, s, i) => (xp >= s[0] ? i : acc), 0);
function currentStreak() {
  if (!S.lastPlayed) return 0;
  const t = today();
  return (S.lastPlayed === t || S.lastPlayed === addDays(t, -1)) ? S.streak : 0;
}
function dailyXp() { return S.dailyDate === today() ? S.dailyXp : 0; }
function study(xp) {
  const t = today();
  if (S.dailyDate !== t) { S.dailyDate = t; S.dailyXp = 0; }
  if (S.lastPlayed !== t) {
    S.streak = S.lastPlayed === addDays(t, -1) ? S.streak + 1 : 1;
    S.lastPlayed = t;
    if (!S.studyDays.includes(t)) S.studyDays = [...S.studyDays, t].slice(-120);
  }
  const before = stageOf(S.xp);
  S.xp += xp; S.dailyXp += xp;
  save(); renderRailFoot();
  if (stageOf(S.xp) > before) setTimeout(() => toast(`🎋 Cây trúc đã lên chặng “${STAGES[stageOf(S.xp)][1]}”!`), 600);
}

function bambooSVG(xp) {
  const st = stageOf(xp);
  const segs = Math.min(9, 1 + Math.floor(xp / 110));
  let g = `<ellipse cx="75" cy="178" rx="52" ry="7" fill="var(--line)"/>`;
  if (xp === 0) {
    g += `<path d="M75 176 q-2 -14 0 -20" stroke="var(--c3)" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M75 160 q12 -10 22 -4 q-12 8 -22 4z" fill="var(--c3)"/><ellipse cx="75" cy="176" rx="9" ry="5" fill="var(--kim)"/>`;
    return `<svg class="bamboo-svg" viewBox="0 0 150 190" aria-hidden="true">${g}</svg>`;
  }
  const stalk = (x, n, w, op) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const y = 174 - (i + 1) * 17;
      s += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="15.5" rx="${w / 2.6}" fill="var(--c3)" opacity="${op}"/>`;
      s += `<rect x="${x - w / 2 - 1.5}" y="${y + 14}" width="${w + 3}" height="3" rx="1.5" fill="var(--c3)" opacity="${Math.min(1, op + .2)}"/>`;
    }
    return s;
  };
  if (st >= 5) { g += stalk(42, Math.max(3, segs - 3), 7, .55); g += stalk(108, Math.max(3, segs - 2), 7, .55); }
  g += stalk(75, segs, 11, 1);
  if (st >= 3) {
    for (let i = 2; i < segs; i += 1) {
      const y = 174 - (i + 1) * 17 + 4, left = i % 2 === 0;
      if (st < 4 && i % 2) continue;
      g += left
        ? `<path d="M70 ${y} q-24 -12 -42 -4 q22 10 42 4z" fill="var(--c3)" opacity=".85"/>`
        : `<path d="M80 ${y} q24 -12 42 -4 q-22 10 -42 4z" fill="var(--c3)" opacity=".85"/>`;
    }
  } else if (st >= 1) {
    const y = 174 - segs * 17;
    g += `<path d="M78 ${y} q14 -12 26 -6 q-14 9 -26 6z" fill="var(--c3)"/>`;
  }
  return `<svg class="bamboo-svg" viewBox="0 0 150 190" aria-hidden="true">${g}</svg>`;
}

/* ---------- Pinyin ---------- */
const MARKS = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
const TONE_CH = {}, BASE_CH = {};
Object.entries(MARKS).forEach(([b, m]) => [...m].forEach((c, i) => {
  TONE_CH[c] = i + 1; BASE_CH[c] = b;
  const U = c.toUpperCase(); TONE_CH[U] = i + 1; BASE_CH[U] = b.toUpperCase();
}));
const toneOf = syl => { for (const c of syl || '') if (TONE_CH[c]) return TONE_CH[c]; return 5; };
const stripTone = syl => [...(syl || '')].map(c => BASE_CH[c] || c).join('');
function markSyl(s, t) {
  if (!t || t === 5) return s;
  let idx = s.search(/[aeAE]/);
  if (idx < 0) idx = s.search(/o(?=u)|O(?=U)/i);
  if (idx < 0) for (let i = s.length - 1; i >= 0; i--) if ('iouüIOUÜ'.includes(s[i])) { idx = i; break; }
  if (idx < 0) return s;
  const c = s[idx], low = c.toLowerCase(), m = MARKS[low];
  if (!m) return s;
  const r = m[t - 1];
  return s.slice(0, idx) + (c === low ? r : r.toUpperCase()) + s.slice(idx + 1);
}
function numToMark(text) {
  return text.replace(/([a-zA-ZüÜvV:]+)([0-5])/g, (all, syl, t) => {
    const s = syl.replace(/u:/g, 'ü').replace(/U:/g, 'Ü').replace(/v/g, 'ü').replace(/V/g, 'Ü');
    return markSyl(s, +t || 5);
  });
}
const pyHTML = py => `<span class="pinyin">${String(py).split(' ').map(s => `<span class="t${toneOf(s)}">${esc(s)}</span>`).join('')}</span>`;
const pyJoin = py => String(py).split(' ').join('');
function retone(py) {
  const syls = py.split(' ');
  const i = Math.floor(Math.random() * syls.length);
  const cur = toneOf(syls[i]);
  const t = rand([1, 2, 3, 4].filter(x => x !== cur));
  syls[i] = markSyl(stripTone(syls[i]), t);
  return syls.join(' ');
}

/* Biến điệu khi nói: 不 trước thanh 4 → bú; 一 trước thanh 4 → yí, trước thanh 1/2/3 → yì (cuối từ, sau 第 giữ yī);
   hai thanh 3 liền nhau → thanh 3 đầu đọc thành thanh 2. Trả về mảng thanh đã biến. */
function spokenTones(py, hz) {
  const syl = String(py).split(' '), ch = [...(hz || '')].filter(c => /[\u3400-\u9fff]/.test(c));
  const t = syl.map(toneOf), out = t.slice();
  for (let i = 0; i < t.length - 1; i++) {
    const nx = t[i + 1], c = syl.length === ch.length ? ch[i] : '';
    if (c === '不' && t[i] === 4 && nx === 4) out[i] = 2;
    else if (c === '一' && t[i] === 1 && ch[i - 1] !== '第') out[i] = nx === 4 ? 2 : nx === 5 ? t[i] : 4;
    else if (t[i] === 3 && nx === 3) out[i] = 2;
  }
  return out;
}
/* Pinyin đọc thực tế (đã biến điệu); trả '' nếu giống pinyin gốc */
function spokenPy(py, hz) {
  const syl = String(py).split(' '), st = spokenTones(py, hz);
  const s = syl.map((x, i) => st[i] === toneOf(x) ? x : markSyl(stripTone(x), st[i])).join(' ');
  return s === py ? '' : s;
}
/* Chấm pinyin người học gõ, so từng âm tiết, đúng vị trí thanh.
   Nhận: số thanh (ni3hao3, ni3 hao3) hoặc dấu (nǐhǎo); v / u: thay ü; thanh nhẹ bỏ số, gõ 5/0 hoặc gõ thanh gốc của chữ;
   thanh gốc hoặc thanh đã biến điệu (一, 不, 3+3); 儿 cuốn lưỡi viết r, er hoặc dính vào âm trước (zhe4r, zher4). */
function pinyinMatch(input, py, hz = '') {
  const syl = String(py).toLowerCase().split(' ').filter(Boolean);
  const ch = [...hz].filter(c => /[\u3400-\u9fff]/.test(c)), same = ch.length === syl.length;
  const st = spokenTones(py, hz);
  const opts = syl.map((s, i) => {
    const base = stripTone(s), t = toneOf(s), set = new Set([t, st[i]]);
    if (t === 5 && same) { const c = ch[i], o = (typeof CHARS !== 'undefined' && CHARS[c]) || CHAR_INFO[c]; if (o && o.py) set.add(toneOf(o.py)); }
    if (same && ch[i] === '一') { set.add(2); set.add(4); }
    if (same && ch[i] === '不') set.add(2);
    return { base, tones: [...set], r: base === 'r' };
  });
  let raw = String(input).normalize('NFC').toLowerCase().replace(/u:/g, 'ü').replace(/v/g, 'ü').replace(/[\s'’·-]/g, '');
  if (!raw) return false;
  const marked = [...raw].some(c => TONE_CH[c]);
  const forms = new Set();
  const tail = t => marked ? [''] : t === 5 ? ['', '5', '0'] : [String(t)];
  const mk = (b, t) => marked ? markSyl(b, t) : b;
  (function go(i, acc) {
    if (forms.size > 4000) return;
    if (i === opts.length) { forms.add(acc.join('')); return; }
    const o = opts[i];
    for (const t of o.tones) {
      if (o.r) {
        for (const b of ['r', 'er']) for (const x of (b === 'r' ? tail(5) : [...tail(5), ...(marked ? [] : ['2'])])) go(i + 1, [...acc, (b === 'er' && marked && x === '' ? 'er' : b) + x]);
        if (i > 0 && !marked) { // dính vào âm trước: zher4 / zhe4r
          const prev = acc[acc.length - 1], m = prev.match(/^([a-zü]+)(\d?)$/);
          if (m) { go(i + 1, [...acc.slice(0, -1), m[1] + 'r' + m[2]]); go(i + 1, [...acc.slice(0, -1), m[1] + m[2] + 'r']); }
        }
        if (i > 0 && marked) go(i + 1, [...acc.slice(0, -1), acc[acc.length - 1] + 'r']);
        break;
      }
      for (const x of tail(t)) go(i + 1, [...acc, mk(o.base, t) + x]);
    }
  })(0, []);
  return forms.has(raw);
}

/* ---------- 3 chế độ nhập từ (Pinyin+số · Phím Pinyin · Chữ Hán) & Thẻ Từ Song Hành (Option A) ---------- */
const DICT_MODES = [
  { id: 'num', label: 'Pinyin + số' },
  { id: 'kbd', label: 'Phím Pinyin' },
  { id: 'han', label: 'Chữ Hán' },
];
const OPT_MODES = [
  { id: 'han', label: 'Chữ Hán' },
  { id: 'py', label: 'Pinyin' },
  { id: 'both', label: 'Cả 2' },
];
function getOptMode() {
  const m = S && S.settings && S.settings.optDisplay;
  return (m === 'han' || m === 'py' || m === 'both') ? m : 'both';
}
function setOptMode(m) {
  if (m !== 'han' && m !== 'py' && m !== 'both') return;
  S.settings = S.settings || {};
  S.settings.optDisplay = m;
  save();
}
function optModeBarHTML(disabled = false) {
  const cur = getOptMode();
  return `<div class="hf-opt-bar" role="group" aria-label="Hiển thị đáp án">
    <span class="hf-opt-lbl">Hiển thị:</span>
    ${OPT_MODES.map(x => `<button type="button" class="hf-opt-pill ${cur === x.id ? 'on' : ''}" data-action="opt-mode" data-m="${x.id}" aria-pressed="${cur === x.id}" ${disabled ? 'disabled' : ''}>${esc(x.label)}</button>`).join('')}
  </div>`;
}
function wordOptHTML(o) {
  const m = getOptMode();
  if (m === 'han') return `<span class="hz jt-hz">${esc(o.hz)}</span>`;
  if (m === 'py') return `<span class="hf-opt-py only">${pyHTML(o.py)}</span>`;
  return `<span class="hf-opt-both"><span class="hz jt-hz">${esc(o.hz)}</span><span class="hf-opt-py">${pyHTML(o.py)}</span></span>`;
}
const PY_VOWELS = {
  a: ['ā', 'á', 'ǎ', 'à'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  'ü': ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
};
let PY_KBD_VOWEL = 'a';
function getDictMode() {
  const m = S && S.settings && S.settings.dictInputMode;
  return (m === 'kbd' || m === 'han' || m === 'num') ? m : 'num';
}
function setDictMode(m) {
  if (m !== 'num' && m !== 'kbd' && m !== 'han') return;
  S.settings = S.settings || {};
  S.settings.dictInputMode = m;
  save();
}
function matchDictAnswer(input, w) {
  const raw = String(input || '').trim();
  if (!raw || !w) return false;
  const hIn = [...raw].filter(c => /[\u3400-\u9fff]/.test(c)).join('');
  const hT = [...String(w.hz || '')].filter(c => /[\u3400-\u9fff]/.test(c)).join('');
  if (hIn && hT && hIn === hT) return true;
  if (w.py && pinyinMatch(raw, w.py, w.hz || '')) return true;
  return false;
}
function dictModeHint(hasVoice) {
  const m = getDictMode();
  if (m === 'han') return hasVoice
    ? 'Nghe rồi gõ trực tiếp <b>chữ Hán</b> bằng bộ gõ tiếng Trung (vẫn nhận Pinyin nếu muốn)'
    : 'Nhìn nghĩa rồi gõ trực tiếp <b>chữ Hán</b> (vd <b>大家</b>)';
  if (m === 'kbd') return hasVoice
    ? 'Nghe rồi gõ chữ thường + bấm <b>phím thanh điệu</b> bên dưới để tự gắn dấu (vd gõ <b>da</b> + bấm <b>4ˋ</b> → <b>dà</b>)'
    : 'Gõ chữ thường + bấm <b>phím thanh điệu</b> bên dưới để gắn dấu Pinyin';
  return hasVoice
    ? 'Nghe rồi gõ <b>pinyin + số thanh</b> (vd <b>ni3 hao3</b> · dùng <b>v</b> cho <b>ü</b> · nhận cả biến điệu & chữ Hán)'
    : 'Nhìn chữ & nghĩa rồi gõ <b>pinyin + số thanh</b> (vd <b>ni3 hao3</b> · dùng <b>v</b> cho <b>ü</b>)';
}
function dictModePlaceholder() {
  const m = getDictMode();
  if (m === 'han') return 'Gõ chữ Hán (vd: 大家)';
  if (m === 'kbd') return 'Gõ chữ rồi bấm phím thanh bên dưới…';
  return 'pinyin + số thanh (vd: da4 jia1)';
}
function dictModeBarHTML(targetId, disabled = false) {
  const cur = getDictMode();
  return `<div class="hf-mode-bar" role="tablist" aria-label="Chọn cách nhập">${DICT_MODES.map(x => `<button type="button" role="tab" aria-selected="${cur === x.id}" class="hf-mode-tab ${cur === x.id ? 'on' : ''}" data-action="dict-mode" data-m="${x.id}" data-target="${esc(targetId)}" ${disabled ? 'disabled' : ''}>${esc(x.label)}</button>`).join('')}</div>`;
}
function pinyinKbdHTML(targetId, disabled = false) {
  if (getDictMode() !== 'kbd' || disabled) return '';
  const tones = PY_VOWELS[PY_KBD_VOWEL] || PY_VOWELS.a;
  return `<div class="hf-pykbd" data-target="${esc(targetId)}" aria-label="Bàn phím Pinyin">
    <div class="hf-pykbd-row">
      <span class="hf-pykbd-lbl">Gắn thanh:</span>
      <button type="button" class="hf-pykey t1" data-action="py-tone" data-t="1" data-target="${esc(targetId)}" title="Thanh 1 (ngang)">1 ˉ</button>
      <button type="button" class="hf-pykey t2" data-action="py-tone" data-t="2" data-target="${esc(targetId)}" title="Thanh 2 (lên)">2 ˊ</button>
      <button type="button" class="hf-pykey t3" data-action="py-tone" data-t="3" data-target="${esc(targetId)}" title="Thanh 3 (trầm)">3 ˇ</button>
      <button type="button" class="hf-pykey t4" data-action="py-tone" data-t="4" data-target="${esc(targetId)}" title="Thanh 4 (rơi)">4 ˋ</button>
      <button type="button" class="hf-pykey" data-action="py-char" data-ch="ü" data-target="${esc(targetId)}" title="Chèn ü">ü</button>
      <button type="button" class="hf-pykey" data-action="py-back" data-target="${esc(targetId)}" title="Xóa 1 ký tự">⌫</button>
    </div>
    <div class="hf-pykbd-row">
      <div class="hf-pykbd-vows">${Object.keys(PY_VOWELS).map(v => `<button type="button" class="hf-pyvow ${v === PY_KBD_VOWEL ? 'on' : ''}" data-action="py-vowel" data-v="${v}" data-target="${esc(targetId)}">${v}</button>`).join('')}</div>
      <div class="hf-pykbd-tones">${tones.map((ch, idx) => `<button type="button" class="hf-pykey t${idx + 1}" data-action="py-char" data-ch="${ch}" data-target="${esc(targetId)}">${ch}</button>`).join('')}</div>
    </div>
  </div>`;
}
function applyToneToInput(inp, tone) {
  if (!inp || inp.disabled) return;
  const val = inp.value;
  const pos = inp.selectionStart != null ? inp.selectionStart : val.length;
  const before = val.slice(0, pos), after = val.slice(pos);
  const m = before.match(/([a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)$/i);
  if (!m) { inp.focus(); return; }
  const rawSyl = m[1].replace(/v/gi, 'ü');
  const base = stripTone(rawSyl.toLowerCase());
  const marked = markSyl(base, tone);
  const nextBefore = before.slice(0, before.length - m[1].length) + marked;
  inp.value = nextBefore + after;
  inp.setSelectionRange(nextBefore.length, nextBefore.length);
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.focus();
}
function insertCharToInput(inp, ch) {
  if (!inp || inp.disabled) return;
  const val = inp.value;
  const start = inp.selectionStart != null ? inp.selectionStart : val.length;
  const end = inp.selectionEnd != null ? inp.selectionEnd : val.length;
  inp.value = val.slice(0, start) + ch + val.slice(end);
  const next = start + ch.length;
  inp.setSelectionRange(next, next);
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.focus();
}

/* Giao diện Option A: Song hành 50/50 (Chữ Hán ↔ Pinyin ngang tầm nhau) — hỗ trợ Cai Pinyin tự động */
function twinWordHTML(w, { full = false, showHv = true, revealHvAct = '', spkHTML = '', hidePy = false } = {}) {
  if (!w) return '';
  const sandhi = spokenPy(w.py, w.hz);
  const hzLen = [...String(w.hz || '')].length;
  const lenCls = hzLen >= 4 ? ' long' : hzLen === 3 ? ' med' : '';
  const hvBlock = w.hv
    ? (showHv ? `<div class="hf-twin-hv">Hán Việt: <b>${esc(w.hv)}</b></div>`
      : revealHvAct ? `<button type="button" class="sg-hv-btn" data-jp="${esc(revealHvAct)}">Hiện âm Hán Việt</button>` : '')
    : '';
  const spk = spkHTML || `${speakBtn(w.hz)}${canSpeak() ? slowBtn(w.hz) : ''}`;
  const pyBlock = hidePy
    ? `<button type="button" class="sg-hv-btn" data-action="reveal-py" data-py="${esc(w.py)}" data-sandhi="${esc(sandhi)}">👁 Chạm hiện Pinyin (đã quen)</button>`
    : `<div class="hf-twin-py">${pyHTML(w.py)}</div>${sandhi ? `<div class="hf-twin-sandhi" title="Cách đọc thực tế sau biến điệu">đọc: <b>${esc(sandhi)}</b></div>` : ''}`;
  return `<div class="hf-twin${lenCls}">
    <div class="hf-twin-col hf-twin-hz-col">
      <div class="hf-twin-hz hz">${esc(w.hz)}</div>
    </div>
    <div class="hf-twin-div" aria-hidden="true"></div>
    <div class="hf-twin-col hf-twin-py-col">
      ${pyBlock}
      <div class="hf-twin-audio">${spk}</div>
      ${full ? `${hvBlock}<div class="hf-twin-vi">${esc(w.vi || w.vs || '')}</div>` : ''}
    </div>
  </div>`;
}

/* Widget Từ điển nổi trượt từ đáy lên ngay sau khi trả lời (gọn khi đúng, tự mở khi sai) */
function postAnswerDictHTML(w, { clickableSentFn = null, spkPairFn = null, ok = true, statusTitle = '', statusSub = '', nextHTML = '', compact = false } = {}) {
  if (!w || !w.hz) return '';
  const local = (typeof W === 'function' ? W(w.hz) : null) || VOCAB.find(x => x.hz === w.hz) || {};
  const hz = w.hz;
  const py = w.py || local.py || '';
  const hv = w.hv || local.hv || '';
  const vi = w.vi || local.vi || w.vs || '';
  const tip = w.tip || local.tip || '';
  const hskLv = local.h3 || local.hsk || '';
  const cl = local.cl || '';
  const trad = local.trad || '';
  const sandhi = py ? spokenPy(py, hz) : '';
  const hanChars = [...new Set([...hz].filter(c => /[\u3400-\u9fff]/.test(c)))];
  const TYPE_SHORT = { pictophonetic: 'Hình thanh', ideographic: 'Hội ý', pictographic: 'Tượng hình' };
  const charsHTML = (typeof CHARS !== 'undefined' ? hanChars.map(c => {
    const o = CHARS[c];
    if (!o) return '';
    const bits = [];
    if (o.type === 'pictophonetic' && o.semantic && o.phonetic) {
      const sv = (CHARS[o.semantic] && CHARS[o.semantic].vi || '').split(/[;；,/]/)[0].trim();
      const pp = CHARS[o.phonetic] && CHARS[o.phonetic].py || '';
      bits.push(`gợi nghĩa <b class="hz">${esc(o.semantic)}</b>${sv ? ` (${esc(sv)})` : ''} + gợi âm <b class="hz">${esc(o.phonetic)}</b>${pp ? ` (${esc(pp)})` : ''}`);
    } else if (o.radical && o.radical !== c) {
      bits.push(`bộ <b class="hz">${esc(o.radical)}</b>${o.decomp && o.decomp !== '？' ? ` · ghép <span class="hz">${esc(o.decomp.replace(/[⿰-⿻？]/g, ' ').trim())}</span>` : ''}`);
    } else if (o.decomp && o.decomp !== '？') {
      const dc = o.decomp.replace(/[⿰-⿻？]/g, ' ').trim();
      if (dc && dc !== c) bits.push(`ghép <span class="hz">${esc(dc)}</span>`);
    }
    return `<div class="hf-dict-ch">
      <span class="hf-dict-ch-hz hz">${esc(c)}</span>
      <div class="hf-dict-ch-info">
        <div>${o.py ? `<span class="pinyin t${toneOf(o.py)}">${esc(o.py)}</span>` : ''}${o.hv ? ` · <span class="hv">${esc(o.hv)}</span>` : ''}${o.type && TYPE_SHORT[o.type] ? ` <span class="hf-dict-tag">${TYPE_SHORT[o.type]}</span>` : ''}</div>
        ${o.vi ? `<div class="hf-dict-ch-vi">${esc(o.vi.split(/[;；]/)[0])}</div>` : ''}
        ${bits.length ? `<small>${bits.join(' · ')}</small>` : ''}
      </div>
    </div>`;
  }).filter(Boolean).join('') : '');

  const sent = w.s || (typeof sentencesFor === 'function' ? sentencesFor(hz, 1)[0] : null);
  const sentZhHTML = sent ? (clickableSentFn ? clickableSentFn(sent) : esc(sent.zh)) : '';
  const spk = spkPairFn ? spkPairFn(hz) : `${speakBtn(hz)}${canSpeak() ? slowBtn(hz) : ''}`;
  const sentSpk = sent ? (spkPairFn ? spkPairFn(sent.zh) : `${speakBtn(sent.zh)}${canSpeak() ? slowBtn(sent.zh) : ''}`) : '';
  const related = VOCAB.filter(x => x.hz !== hz && hanChars.some(c => x.hz.includes(c))).slice(0, 5);
  const statusBar = statusTitle ? `<div class="hf-dw-status ${ok ? 'ok' : 'bad'}">
      <div><b>${statusTitle}</b>${statusSub ? `<small>${statusSub}</small>` : ''}</div>
      <div class="hf-dict-acts">${spk}${compact ? `<button type="button" class="hf-dict-act" data-action="expand-dw" title="Mở phân tích bộ thủ & ví dụ">Chi tiết ▾</button>` : ''}${local.hz ? starBtn(hz) : ''}<button type="button" class="hf-dict-act" data-action="add-folder" data-hz="${esc(hz)}" title="Thêm vào thư mục">＋</button>${compact ? '' : `<button type="button" class="hf-dict-act ghost" data-action="word" data-hz="${esc(hz)}" title="Mở thẻ từ điển đầy đủ">Từ điển ↗</button>`}</div>
    </div>` : '';

  return `<div class="hf-dw-wrap" role="region" aria-label="Widget thông tin từ điển">
    <section class="hf-dict-panel hf-dw${compact ? ' compact' : ''}">
      ${statusBar}
      <div class="hf-dw-scroll"${compact ? ' hidden' : ''}>
        <div class="hf-dict-hero">
          <span class="hf-dict-hz hz">${esc(hz)}</span>
          <div class="hf-dict-meta">
            <div class="hf-dict-py">${pyHTML(py)}${sandhi ? ` <span class="sg-sandhi">đọc: ${esc(sandhi)}</span>` : ''}</div>
            <div class="hf-dict-badges" style="margin-top:3px">
              ${hv ? `<span class="hf-dict-hv">HV: <b>${esc(hv)}</b></span>` : ''}
              ${hskLv ? `<span class="hf-dict-tag">HSK ${hskLv > 6 ? '7–9' : hskLv}</span>` : ''}
              ${cl ? `<span class="hf-dict-tag">lượng từ <b class="hz">${esc(cl)}</b></span>` : ''}
              ${trad ? `<span class="hf-dict-tag">phồn thể <b class="hz">${esc(trad)}</b></span>` : ''}
            </div>
            <div class="hf-dict-vi">${esc(vi)}</div>
          </div>
        </div>
        ${tip ? `<div class="sg-tip">💡 ${esc(tip)}</div>` : ''}
        ${charsHTML ? `<div class="hf-dict-chars">${charsHTML}</div>` : ''}
        ${sent ? `<div class="hf-dict-ex"><div class="hf-dict-ex-zh hz">${sentZhHTML} ${sentSpk}</div>${sent.py ? `<small class="hf-dict-ex-py">${esc(sent.py)}</small>` : ''}<small class="hf-dict-ex-vi">${esc(sent.vi || sent.en || '')}</small></div>` : ''}
        ${related.length ? `<div class="hf-dict-rel"><span class="hf-dict-rel-lbl">Họ chữ:</span>${related.map(r => `<button type="button" class="hf-dict-rel-btn" data-action="word" data-hz="${esc(r.hz)}"><b class="hz">${esc(r.hz)}</b> <span>${esc((r.vi || '').split(/[;；,]/)[0].slice(0, 18))}</span></button>`).join('')}</div>` : ''}
      </div>
      ${nextHTML ? `<div class="hf-dw-foot">${nextHTML}</div>` : ''}
    </section>
  </div>`;
}

/* Bản đồ chữ đơn → pinyin / Hán Việt (rút ra từ kho từ vựng) */
const CHAR_INFO = {};
VOCAB.forEach(w => {
  const hv = w.hv.split(' '), py = w.py.split(' ');
  [...w.hz].forEach((c, i) => { if (!CHAR_INFO[c]) CHAR_INFO[c] = { py: py[i] || '', hv: hv[i] || '' }; });
});

/* ---------- Phát âm (Web Speech API — ưu tiên giọng Phổ thông tự nhiên, loại trừ tiếng Quảng Đông zh-HK) ---------- */
let VOICES = [], hadZhVoice = false, cloudAudio = null;
const zhVoices = () => VOICES
  .filter(v => (/^zh/i.test(v.lang) || /chinese|mandarin|普通话|国语/i.test(v.name)) && !/zh[-_](HK|MO)|cantonese|粤|粵/i.test(v.lang + ' ' + v.name))
  .sort((a, b) => {
    const rank = v => (/natural|neural|online|xiaoxiao|yunxi|google/i.test(v.name) ? 4 : 0)
      + (/zh[-_]CN/i.test(v.lang) ? 2 : /zh[-_]SG/i.test(v.lang) ? 1 : 0);
    return rank(b) - rank(a);
  });
const zhVoice = () => {
  const list = zhVoices();
  if (S && S.settings && S.settings.voiceURI) {
    const picked = list.find(v => v.voiceURI === S.settings.voiceURI);
    if (picked) return picked;
  }
  return list[0] || null;
};
const cloudTtsReady = () => !(S && S.settings && S.settings.cloudTts === false) && navigator.onLine !== false;
const canSpeak = () => ('speechSynthesis' in window && !!zhVoice()) || cloudTtsReady();
const stopAudio = () => {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (cloudAudio) { try { cloudAudio.pause(); cloudAudio.currentTime = 0; } catch (e) {} cloudAudio = null; }
};
const loadVoices = () => {
  VOICES = ('speechSynthesis' in window && speechSynthesis.getVoices()) || [];
  const nowOk = !!zhVoice();
  if (nowOk && !hadZhVoice) {
    hadZhVoice = true;
    if (location.hash === '#/settings' && typeof viewSettings === 'function') viewSettings();
  }
};
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function speakCloud(text, rate, onEnd) {
  const clean = String(text || '').trim().slice(0, 120);
  if (!clean) { onEnd && onEnd(); return; }
  const url = 'https://dict.youdao.com/dictvoice?le=zh&audio=' + encodeURIComponent(clean);
  const a = new Audio(url);
  a.playbackRate = Math.max(0.5, Math.min(1.25, (rate || (+S.settings.rate || 0.82)) / 0.84));
  cloudAudio = a;
  a.onended = () => { if (cloudAudio === a) cloudAudio = null; onEnd && onEnd(); };
  a.onerror = () => {
    if (cloudAudio === a) cloudAudio = null;
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = 'zh-CN'; u.rate = rate || 0.82;
      u.onend = () => onEnd && onEnd();
      speechSynthesis.speak(u);
    } else if (onEnd) onEnd();
  };
  a.play().catch(() => a.onerror && a.onerror());
}
function speak(text, rate) {
  if ('speechSynthesis' in window && !VOICES.length) loadVoices();
  stopAudio();
  const r = rate || (+S.settings.rate || 0.82);
  const v = zhVoice();
  if (v && 'speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN'; u.rate = r; u.voice = v;
    speechSynthesis.speak(u);
    return;
  }
  if (cloudTtsReady()) {
    speakCloud(text, r);
    return;
  }
  if (!('speechSynthesis' in window)) return toast('Trình duyệt không hỗ trợ phát âm');
  if (!speak.warned) { speak.warned = true; toast('Máy chưa có giọng zh-CN — hãy bật “Giọng đọc trực tuyến dự phòng” trong Cài đặt'); }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN'; u.rate = r;
  speechSynthesis.speak(u);
}
const speakBtn = (text, label = 'Nghe phát âm') => `<button class="icon-btn" type="button" data-speak="${esc(text)}" aria-label="${label}" title="${label}">🔊</button>`;
const slowBtn = (text, label = 'Nghe chậm từng chữ') => `<button class="icon-btn" type="button" data-speak-slow="${esc(text)}" aria-label="${label}" title="${label}">🐢</button>`;
function openVoiceHelp() {
  const v = zhVoice();
  openModal(`<span class="eyebrow">Giọng đọc tiếng Trung (Phổ thông)</span>
    <h2 class="mt">${v ? '✓ Máy đã sẵn sàng phát âm' : 'Cách bật giọng đọc chuẩn trong 30 giây'}</h2>
    <p class="muted">${v ? `Đang sử dụng giọng: <b>${esc(v.name)}</b> (${esc(v.lang)}).` : 'Trình duyệt hiện tại chưa tìm thấy gói giọng tiếng Trung Phổ thông (zh-CN) trên thiết bị.'}</p>
    <ul class="points mt">
      <li><span><b>Cách nhanh nhất trên Windows (không cần cài đặt):</b> Mở trang web này bằng trình duyệt <b>Microsoft Edge</b> — Edge có sẵn giọng AI tự nhiên <i>Xiaoxiao / Yunxi</i> đọc chuẩn như người bản xứ.</span></li>
      <li><span><b>Bật cho Chrome trên Windows 10/11:</b> Vào <i>Settings → Time & language → Speech → Add voices</i> → tìm và cài <b>Chinese (Simplified, China)</b>, sau đó khởi động lại Chrome.</span></li>
      <li><span><b>Điện thoại iPhone / Android:</b> Thường đã có sẵn. Nếu mở từ khung chat Zalo/Messenger bị mất tiếng, hãy bấm <b>⋯ → Mở bằng Safari / Chrome</b>.</span></li>
    </ul>
    <div class="row mt"><button class="btn" type="button" data-speak="你好，欢迎学习汉语！">🔊 Nghe thử câu mẫu</button><button class="btn ghost" type="button" data-speak-slow="你好，欢迎学习汉语！">🐢 Nghe chậm</button></div>`);
}
const starBtn = hz => `<button class="icon-btn ${S.starred[hz] ? 'on' : ''}" data-action="star" data-hz="${esc(hz)}" aria-label="Lưu vào sổ tay" title="Lưu vào sổ tay">★</button>`;

/* ---------- Toast & modal ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
function openModal(html) {
  $('#modalCard').innerHTML = `<button class="icon-btn modal-close" data-action="close-modal" aria-label="Đóng">✕</button>${html}`;
  $('#modal').hidden = false;
  $('#modalCard').focus?.();
}
const closeModal = () => { $('#modal').hidden = true; };

/* ---------- Ngữ pháp: tiện ích ---------- */
const PUNCT = /^[。？！，、；：…]$/;
function parseEx(ex) {
  const toks = ex[0].split(' ');
  const ki = toks.findIndex(t => /^\[.+\]$/.test(t));
  const clean = toks.map(t => t.replace(/^\[|\]$/g, ''));
  return { toks: clean, ki, key: clean[ki], text: clean.join(''), py: ex[1], vi: ex[2] };
}
const lessonsOf = lv => GRAMMAR.filter(g => g.level === lv);
const starsOf = id => S.grammarStars[id] || 0;
const levelUnlocked = lv => lv === 1 || !!S.placementPasses[lv - 1] || lessonsOf(lv - 1).every(g => starsOf(g.id) > 0);
function lessonUnlocked(g) {
  if (!levelUnlocked(g.level)) return false;
  if (S.placementPasses[g.level]) return true;
  const list = lessonsOf(g.level), i = list.indexOf(g);
  return i === 0 || starsOf(list[i - 1].id) > 0;
}
const starsHTML = (n, total = 3) => `<span class="stars" aria-label="${n}/${total} sao">${Array.from({ length: total }, (_, i) => `<span class="${i < n ? 'on' : ''}">★</span>`).join('')}</span>`;
const hzWrap = s => esc(s).replace(/([\u3400-\u9fff\uff0c\u3002\uff1f]+)/g, '<span class="hz">$1</span>');
function nextLesson() {
  return GRAMMAR.find(g => lessonUnlocked(g) && starsOf(g.id) === 0) || GRAMMAR.find(g => lessonUnlocked(g) && starsOf(g.id) < 3) || GRAMMAR[0];
}

/* ---------- Bộ thẻ từ ---------- */
function getDeck(id) {
  let m;
  if ((m = id.match(/^topic-(\w+)$/)) && TOPICS[m[1]]) {
    return { id, title: TOPICS[m[1]].name, icon: TOPICS[m[1]].icon, words: VOCAB.filter(w => w.topic === m[1]), back: '#/roadmap/topic', kind: 'Chủ đề' };
  }
  if ((m = id.match(/^hsk(\d)-(\d+)$/))) {
    const lv = +m[1], k = +m[2], words = VOCAB.filter(w => w.hsk === lv).slice(k * 10, k * 10 + 10);
    if (words.length) return { id, title: `HSK ${lv} · Bộ ${k + 1}`, icon: words[0].hz[0], words, back: `#/roadmap/hsk/${lv}`, kind: `HSK ${lv}` };
  }
  if (id === 'starred') return { id, title: 'Sổ tay từ đã lưu', icon: '藏', words: VOCAB.filter(w => S.starred[w.hz]), back: '#/review', kind: 'Sổ tay' };
  if (id === 'learned') return { id, title: 'Từ đã học', icon: '习', words: VOCAB.filter(w => S.wordMemory[w.hz]), back: '#/review', kind: 'Ôn tập' };
  return null;
}
const hskDeckCount = lv => Math.ceil(VOCAB.filter(w => w.hsk === lv).length / 10);

/* ---------- Trí nhớ ngắt quãng thống nhất (5 mức độ nhớ, lâu nhất 12 ngày) ---------- */
const SRS_IV = [0, 86400e3, 2 * 86400e3, 4 * 86400e3, 7 * 86400e3, 12 * 86400e3];
const SRS_NAMES = ['Chưa học', 'Mức 1', 'Mức 2', 'Mức 3', 'Mức 4', 'Mức 5'];
const SRS_SHORT = ['', '1 ngày', '2 ngày', '4 ngày', '7 ngày', '12 ngày'];
const INTERVALS = [0, 1, 2, 4, 7, 12];
const BOX_NAMES = ['Chưa học', '1 ngày', '2 ngày', '4 ngày', '7 ngày', '12 ngày'];
const wordIsDue = m => !!(m && (m.dueAt ? m.dueAt <= Date.now() : m.due <= today()));
function srsLevelOf(hz) {
  if (S.saga && S.saga.mem && S.saga.mem[hz]) return Math.max(1, Math.min(5, S.saga.mem[hz].l || 1));
  const m = S.wordMemory && S.wordMemory[hz];
  if (!m) return 0;
  return Math.max(1, Math.min(5, m.lv5 || ((m.box || 0) + 1)));
}
function nextIntervalLabel(hz, result) {
  const cur = srsLevelOf(hz) || 1;
  if (result === 'good') return SRS_SHORT[Math.min(5, cur + 1)];
  if (result === 'hard') return SRS_SHORT[cur];
  return SRS_SHORT[Math.max(1, cur - 1)];
}
function recordWeak(hz, ok) {
  if (!hz) return;
  S.weakWords = S.weakWords || {};
  if (ok) {
    if (S.weakWords[hz]) {
      S.weakWords[hz].c--;
      if (S.weakWords[hz].c <= 0) delete S.weakWords[hz];
    }
  } else {
    const prev = S.weakWords[hz] || { c: 0, t: 0 };
    S.weakWords[hz] = { c: Math.min(9, (prev.c || 0) + 1), t: Date.now() };
  }
}
function remember(hz, result) {
  recordWeak(hz, result === 'good');
  const cur = srsLevelOf(hz) || 1;
  const nextL = result === 'good' ? Math.min(5, cur + 1) : result === 'hard' ? cur : Math.max(1, cur - 1);
  if (window.JOURNEY_APP && S.saga && S.saga.mem && S.saga.mem[hz]) {
    if (result === 'good') JOURNEY_APP.promote(hz);
    else if (result === 'hard') JOURNEY_APP.keep(hz);
    else JOURNEY_APP.drop(hz);
    return;
  }
  const dueMs = Date.now() + SRS_IV[nextL];
  const dueStr = fmtDate(new Date(dueMs));
  S.wordMemory[hz] = { box: nextL - 1, lv5: nextL, due: dueStr, dueAt: dueMs };
  if (S.saga) {
    S.saga.mem = S.saga.mem || {};
    S.saga.mem[hz] = { l: nextL, d: dueMs };
  }
}
const dueWords = () => VOCAB.filter(w => wordIsDue(S.wordMemory[w.hz]));
window.HF_PROGRESS_METRICS = {
  recordDictationLog(entry) {
    if (!entry || !entry.total) return;
    S.dictationLogs = Array.isArray(S.dictationLogs) ? S.dictationLogs : [];
    S.dictationLogs.push({
      id: String(entry.id || ''),
      lv: String(entry.lv || ''),
      at: entry.at || Date.now(),
      total: Math.max(1, +entry.total || 0),
      firstTryOk: Math.max(0, Math.min(+entry.total || 0, +entry.firstTryOk || 0)),
      hinted: Math.max(0, +entry.hinted || 0),
    });
    if (S.dictationLogs.length > 300) S.dictationLogs = S.dictationLogs.slice(-300);
  },
  tagVideoWord(hz, lessonId = '') {
    if (!hz) return;
    S.videoWords = S.videoWords && typeof S.videoWords === 'object' ? S.videoWords : {};
    if (!S.videoWords[hz]) {
      S.videoWords[hz] = { lessonId: String(lessonId || ''), addedAt: Date.now() };
    }
  },
  summary() {
    const now = Date.now(), DAY = 86400e3;
    const logs = Array.isArray(S.dictationLogs) ? S.dictationLogs : [];
    const vwMap = S.videoWords && typeof S.videoWords === 'object' ? S.videoWords : {};
    const vwKeys = Object.keys(vwMap);
    const agg = arr => {
      const total = arr.reduce((s, x) => s + (+x.total || 0), 0);
      const firstOk = arr.reduce((s, x) => s + (+x.firstTryOk || 0), 0);
      return { sessions: arr.length, lines: total, firstOk, firstPct: total ? Math.round(firstOk / total * 100) : null };
    };
    const allAgg = agg(logs);
    const thisLogs = logs.filter(x => (x.at || 0) >= now - 7 * DAY);
    const prevLogs = logs.filter(x => (x.at || 0) >= now - 14 * DAY && (x.at || 0) < now - 7 * DAY);
    const thisW = agg(thisLogs), prevW = agg(prevLogs);
    thisW.wordsSaved = vwKeys.filter(k => (vwMap[k].addedAt || 0) >= now - 7 * DAY).length;
    prevW.wordsSaved = vwKeys.filter(k => (vwMap[k].addedAt || 0) >= now - 14 * DAY && (vwMap[k].addedAt || 0) < now - 7 * DAY).length;
    const solid = vwKeys.filter(k => srsLevelOf(k) >= 3).length;
    const mastered = vwKeys.filter(k => srsLevelOf(k) >= 4).length;
    const deltaPct = thisW.firstPct != null && prevW.firstPct != null ? (thisW.firstPct - prevW.firstPct) : null;
    return {
      firstPct: allAgg.firstPct, firstOk: allAgg.firstOk, firstTotal: allAgg.lines, sessions: allAgg.sessions,
      videoWordsTotal: vwKeys.length, videoWordsSolid: solid, videoWordsMastered: mastered,
      thisWeek: thisW, prevWeek: prevW, deltaPct,
    };
  },
  cardsHTML(opts = {}) {
    const m = this.summary();
    const s = opts.session || null;
    const firstVal = s ? `${Math.round(s.firstTryOk / Math.max(1, s.total) * 100)}%` : (m.firstPct != null ? `${m.firstPct}%` : '—');
    const firstSub = s
      ? `${s.firstTryOk}/${s.total} câu đúng lần đầu không gợi ý`
      : (m.firstTotal ? `${m.firstOk}/${m.firstTotal} câu (${m.sessions} bài đã xong)` : 'Chưa có bài nghe chép hoàn thành');
    const srsVal = `${m.videoWordsSolid}/${m.videoWordsTotal}`;
    const srsSub = m.videoWordsTotal
      ? `nhớ bền (cấp ≥ 3 · 1 ngày+) · ${m.videoWordsMastered} đã thuộc`
      : 'Chạm từ lạ khi xem video để lưu 1 chạm';
    let weekVal, weekSub;
    if (m.deltaPct != null) {
      weekVal = `${m.deltaPct >= 0 ? '+' : ''}${m.deltaPct}%`;
      weekSub = `Tuần này ${m.thisWeek.firstPct}% (${m.thisWeek.sessions} bài) vs tuần trước ${m.prevWeek.firstPct}% (${m.prevWeek.sessions} bài)`;
    } else if (m.thisWeek.sessions > 0) {
      weekVal = `${m.thisWeek.sessions} bài`;
      weekSub = `Tuần này: ${m.thisWeek.lines} câu · +${m.thisWeek.wordsSaved} từ mới (tuần sau tự so sánh)`;
    } else {
      weekVal = '0 bài';
      weekSub = 'Hoàn thành 1 bài nghe chép tuần này để bắt đầu đo';
    }
    return `<div class="hf-prog3">
      <div class="hf-prog3-card">
        <span class="hf-prog3-lbl">🎯 Nghe đúng lần đầu</span>
        <b class="hf-prog3-val">${firstVal}</b>
        <small>${firstSub}</small>
      </div>
      <div class="hf-prog3-card">
        <span class="hf-prog3-lbl">🧠 Từ video nhớ bền SRS</span>
        <b class="hf-prog3-val">${srsVal}</b>
        <small>${srsSub}</small>
      </div>
      <div class="hf-prog3-card">
        <span class="hf-prog3-lbl">📈 Tiến bộ theo tuần</span>
        <b class="hf-prog3-val">${weekVal}</b>
        <small>${weekSub}</small>
      </div>
    </div>`;
  },
};
function updateBadge() {
  const n = dueWords().length, b = $('#dueBadge');
  if (!b) return;
  b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
}

/* ---------- Router ---------- */
let QZ = null, VIEW = '';
const routes = [
  [/^$/, viewHome],
  [/^roadmap\/grammar\/(\d)$/, m => viewGrammarRoadmap(+m[1])],
  [/^roadmap\/topic$/, viewTopicRoadmap],
  [/^roadmap\/hsk\/(\d)$/, m => viewHskRoadmap(+m[1])],
  [/^lesson\/([\w-]+)$/, m => viewLesson(m[1])],
  [/^quiz\/grammar\/([\w-]+)\/([123])$/, m => startGrammarQuiz(m[1], +m[2])],
  [/^quiz\/placement\/(\d)$/, m => startPlacement(+m[1])],
  [/^deck\/([\w-]+)$/, m => viewDeck(m[1])],
  [/^flash\/([\w-]+)$/, m => viewFlash(m[1])],
  [/^quiz\/deck\/([\w-]+)$/, m => startDeckQuiz(m[1])],
  [/^review$/, viewReview],
  [/^review\/session(?:\/(active|flash))?(?:\/(\d+|all))?$/, m => viewReviewSession(m[1] || 'active', m[2] || '')],
  [/^library(?:\/(\w+))?$/, m => viewLibrary(m[1] || 'tones')],
  [/^tools$/, viewTools],
  [/^tools\/write(?:\/(.+))?$/, m => viewWrite(m[1] ? decodeURIComponent(m[1]) : '')],
  [/^tools\/(\w+)$/, m => viewTool(m[1])],
  [/^settings$/, viewSettings],
  [/^about$/, viewAbout],
];
function navKey(h) {
  if (!h) return 'home';
  if (/^(roadmap|lesson|quiz\/(grammar|placement|deck)|deck|flash)/.test(h)) return 'roadmap';
  return h.split('/')[0];
}
function router() {
  const h = decodeURI(location.hash.replace(/^#\/?/, ''));
  QZ = null; VIEW = ''; FL = null; RV = null;
  if (rvAutoTimer) { clearTimeout(rvAutoTimer); rvAutoTimer = null; }
  if (typeof window.stopPracticeMedia === 'function') window.stopPracticeMedia();
  stopAudio();
  closeModal();
  const k = navKey(h);
  $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.nav === k));
  const r = routes.find(([re]) => re.test(h));
  if (r) r[1](h.match(r[0])); else viewNotFound();
  updateBadge();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}
const render = html => { main.innerHTML = `<div class="fade-in">${html}</div>`; };
function viewNotFound() {
  render(`<div class="empty"><span class="hz">迷</span><h2>Lạc đường rồi</h2><p>Trang này không tồn tại.</p><a class="btn" href="#/">Về trang chủ</a></div>`);
}

function renderRailFoot() {
  const streak = currentStreak();
  const dXp = dailyXp(), goal = dailyGoal();
  const pct = Math.min(100, Math.round(dXp / Math.max(1, goal) * 100));
  const syncEl = window.HF_SYNC ? window.HF_SYNC.footHTML() : '';
  $('#railFoot').innerHTML = `<div class="rail-mini-top"><span>🔥 ${streak} ngày</span><span><b>${dXp}</b>/${goal} XP</span></div>
    <div class="meter" style="margin-top:6px"><i style="width:${pct}%"></i></div>
    ${syncEl ? `<div class="rail-mini-sync">${syncEl}</div>` : ''}`;
}

/* =========================================================
   TRANG CHỦ
   ========================================================= */
function viewHome() {
  const st = stageOf(S.xp), next = STAGES[st + 1];
  const pct = next ? Math.round((S.xp - STAGES[st][0]) / (next[0] - STAGES[st][0]) * 100) : 100;
  const due = dueWords().length;
  const nl = nextLesson();
  const easy = VOCAB.filter(w => w.hsk >= 1 && w.hsk <= 3 && w.kind !== 'sent');
  const word = easy[(dayIndex() * 7) % easy.length];
  const streak = currentStreak();
  const t = today();
  const weekStart = addDays(t, -((new Date().getDay() + 6) % 7));
  const days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const week = days.map((d, i) => {
    const ds = addDays(weekStart, i), on = S.studyDays.includes(ds);
    return `<div>${d}<i class="${on ? 'on' : ''} ${ds === t ? 'today' : ''}">${on ? '火' : ''}</i></div>`;
  }).join('');

  render(`
  <section class="hero">
    <div class="hero-main">
      <span class="eyebrow">汉语 · Lộ trình HSK 1 – 6</span>
      <h1>Học theo từng <em>nét</em>, nhớ theo từng <em>chữ</em>.</h1>
      <p>Ngữ pháp có hệ thống, thẻ từ kèm âm Hán Việt, luyện thanh điệu và tập viết đúng thứ tự nét. Tiến độ lưu ngay trên máy của bạn.</p>
      <div class="hero-stats">
        <div><b>${GRAMMAR.length}</b><span>chủ điểm ngữ pháp</span></div>
        <div><b>${VOCAB.length}</b><span>từ vựng có âm Hán Việt</span></div>
        <div><b>${RADICALS.length}</b><span>bộ thủ</span></div>
      </div>
      <div class="hero-actions">
        <a class="btn" href="#/lesson/${nl.id}">Tiếp tục: ${hzWrap(nl.title.split(' – ')[0])} →</a>
        <a class="btn ghost" href="#/review">${due ? `Ôn ${due} thẻ đến hạn` : 'Mở phòng ôn tập'}</a>
      </div>
      <span class="hero-glyph" aria-hidden="true">学</span>
    </div>
    <div class="card daily">
      <div class="row"><span class="eyebrow">Chữ của ngày</span><span class="spacer"></span><span class="chip">HSK ${word.hsk}</span></div>
      <div class="daily-glyph" style="${word.hz.length > 2 ? 'font-size:72px;padding:32px 0' : word.hz.length === 2 ? 'font-size:92px' : ''}">${word.hz}</div>
      <div class="daily-meta">
        <div><div class="py">${pyHTML(word.py)}</div><div class="hv">${esc(word.hv)}</div></div>
        <div class="row">${speakBtn(word.hz)}<a class="icon-btn" href="#/tools/write/${encodeURIComponent(word.hz[0])}" title="Tập viết" aria-label="Tập viết">✍</a>${starBtn(word.hz)}</div>
      </div>
      <div class="muted">${esc(word.vi)}</div>
    </div>
  </section>

  <section class="progress-row">
    <div class="card bamboo-card">
      ${bambooSVG(S.xp)}
      <div>
        <span class="eyebrow">Cây trúc học tập</span>
        <h2 style="margin-top:8px">${STAGES[st][1]}</h2>
        <p class="muted" style="margin:6px 0 0">Mỗi câu trả lời đúng là một giọt nước. Trúc mọc thêm đốt theo tổng XP của bạn.</p>
        <div class="meter" style="margin-top:14px"><i style="width:${pct}%"></i></div>
        <div class="goal" style="margin-top:6px">${next ? `${S.xp} XP · còn ${next[0] - S.xp} XP để tới “${next[1]}”` : `${S.xp} XP · đã thành rừng trúc`}</div>
        <div class="stages">${STAGES.map((s, i) => `<span class="${i < st ? 'done' : i === st ? 'now' : ''}">${s[1]}</span>`).join('')}</div>
      </div>
    </div>
    <div class="card streak-card">
      <span class="eyebrow">Chuỗi ngày học</span>
      <div class="streak-num"><b>${streak}</b><span class="muted">ngày liên tiếp</span></div>
      <div class="week">${week}</div>
      <div class="goal">Hôm nay: <b>${dailyXp()}/${dailyGoal()} XP</b>${dailyXp() >= dailyGoal() ? ' · đã đạt mục tiêu 🎉' : ' · học một bài hoặc ôn thẻ để giữ lửa'}</div>
      <div class="meter"><i style="width:${Math.min(100, dailyXp() / dailyGoal() * 100)}%"></i></div>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div><span class="num">壹 · 01</span><h2>Chọn con đường</h2></div><p class="muted" style="margin:0">Ba lộ trình bổ trợ nhau, học song song được.</p></div>
    <div class="grid g3 rot">
      <a class="card feature" href="#/roadmap/grammar/1"><span class="feature-ic">法</span><h3>Ngữ pháp HSK</h3><p>${GRAMMAR.length} chủ điểm từ HSK 1 đến 6. Lý thuyết ngắn gọn, ví dụ có phát âm, bài tập ba mức Dễ · Vừa · Khó, có bài xếp câu.</p><span class="go">Vào lộ trình →</span></a>
      <a class="card feature" href="#/roadmap/topic"><span class="feature-ic">词</span><h3>Từ vựng theo chủ đề</h3><p>${Object.keys(TOPICS).length} chủ đề đời sống. Thẻ lật hai mặt với pinyin tô màu theo thanh điệu và âm Hán Việt từng chữ.</p><span class="go">Chọn chủ đề →</span></a>
      <a class="card feature" href="#/roadmap/hsk/1"><span class="feature-ic">级</span><h3>Từ vựng theo cấp HSK</h3><p>Chia bộ 10 từ cho từng cấp, hợp để luyện thi. Mỗi bộ có thẻ học và bài kiểm tra chấm sao.</p><span class="go">Học theo cấp →</span></a>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div><span class="num">贰 · 02</span><h2>Nền móng phát âm & chữ viết</h2></div><p class="muted" style="margin:0">Những thứ chỉ tiếng Trung mới có.</p></div>
    <div class="grid g4 rot">
      <a class="card feature" href="#/tools/tone"><span class="tag-new">ĐẶC TRƯNG</span><span class="feature-ic">声</span><h3>Luyện nghe thanh điệu</h3><p>Nghe từ thật, chọn thanh cho từng âm tiết.</p><span class="go">Luyện ngay →</span></a>
      <a class="card feature" href="#/tools/write"><span class="tag-new">ĐẶC TRƯNG</span><span class="feature-ic">笔</span><h3>Tập viết chữ Hán</h3><p>Xem thứ tự nét và tự viết, có chấm từng nét.</p><span class="go">Cầm bút →</span></a>
      <a class="card feature" href="#/library/radicals"><span class="feature-ic">部</span><h3>Bộ thủ</h3><p>${RADICALS.length} bộ thường gặp, tên Hán Việt và chữ ví dụ.</p><span class="go">Xem bộ thủ →</span></a>
      <a class="card feature" href="#/library/tones"><span class="feature-ic">调</span><h3>Bảng thanh điệu</h3><p>Đường nét cao độ, so sánh với dấu tiếng Việt, quy tắc biến điệu.</p><span class="go">Mở bảng →</span></a>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div><span class="num">叁 · 03</span><h2>Công cụ dành cho người Việt</h2></div></div>
    <div class="grid g4 rot">
      <a class="card feature" href="#/tools/hanviet"><span class="tag-new">ĐẶC TRƯNG</span><span class="feature-ic">桥</span><h3>Cầu nối Hán Việt</h3><p>Dùng vốn từ Hán Việt sẵn có để đoán chữ Hán, cảnh báo từ “bẫy nghĩa”.</p><span class="go">Chơi thử →</span></a>
      <a class="card feature" href="#/tools/dict"><span class="feature-ic">典</span><h3>Tra cứu từ</h3><p>Tìm theo chữ Hán, pinyin không dấu, nghĩa Việt hoặc âm Hán Việt.</p><span class="go">Tra từ →</span></a>
      <a class="card feature" href="#/tools/pinyin"><span class="feature-ic">拼</span><h3>Gõ pinyin có dấu</h3><p>Gõ ni3hao3 ra nǐhǎo, tô màu thanh điệu ngay khi gõ.</p><span class="go">Chuyển đổi →</span></a>
      <a class="card feature" href="#/tools/measure"><span class="feature-ic">量</span><h3>Đấu trường lượng từ</h3><p>个, 本, 张, 条… chọn đúng lượng từ cho danh từ.</p><span class="go">Thử sức →</span></a>
    </div>
  </section>
  <footer class="site-foot">
    <div class="row"><span class="seal" style="width:34px;height:34px;font-size:19px">汉</span><b style="font-family:var(--font-display);font-size:1.3rem">HánFlash</b><span class="muted">· Học theo từng nét, nhớ theo từng chữ</span></div>
    <div class="row"><a href="../">Bộ ba Flash</a><a href="#/about">Giới thiệu</a><a href="#/about">Quyền riêng tư</a><a href="#/settings">Cài đặt</a><a href="#/" data-action="welcome">Chọn lại trình độ</a></div>
  </footer>`);
}

/* =========================================================
   CHÀO MỪNG & GIỚI THIỆU
   ========================================================= */
function openWelcome() {
  S.onboarded = true; save();
  const goalBtns = [[30, 'Nhẹ nhàng', '~5 phút'], [60, 'Đều đặn', '~10 phút'], [100, 'Chăm chỉ', '~20 phút']]
    .map(([g, n, t]) => `<button class="diff ${+S.settings.goal === g ? 'on' : ''}" data-action="pick-goal" data-g="${g}"><b style="font-size:1.1rem">${n}</b><span>${g} XP · ${t}</span></button>`).join('');
  openModal(`<div style="text-align:center"><span class="seal" style="width:64px;height:64px;font-size:38px;margin:0 auto">汉</span>
    <h2 style="margin-top:16px">Chào mừng đến HánFlash</h2><p class="muted">Hai câu hỏi nhỏ để lộ trình vừa sức với bạn.</p></div>
    <h3 class="mt" style="font-size:1.15rem">1. Mục tiêu mỗi ngày</h3><div class="diff-grid rot mt" id="goalGrid">${goalBtns}</div>
    <h3 class="mt-lg" style="font-size:1.15rem">2. Bạn đang ở trình độ nào?</h3>
    <div class="grid mt rot">
      <button class="initial" data-action="onboard" data-go="#/lesson/g1-shi"><b>零</b><span><strong style="color:var(--text)">Mới bắt đầu</strong><br>Học từ bài đầu tiên HSK 1, kèm thanh điệu và pinyin.</span></button>
      <button class="initial" data-action="onboard" data-go="#/quiz/placement/1"><b>一</b><span><strong style="color:var(--text)">Đã biết chút ít</strong><br>Làm bài vượt cấp HSK 1 (12 câu). Đạt 80% sẽ mở HSK 2.</span></button>
      <button class="initial" data-action="onboard" data-go="#/quiz/placement/2"><b>二</b><span><strong style="color:var(--text)">Đã học HSK 2 trở lên</strong><br>Làm bài vượt cấp HSK 2. Đạt sẽ mở thẳng HSK 3.</span></button>
    </div>
    <p class="muted" style="text-align:center;font-size:.82rem;margin:18px 0 0">Tiến độ chỉ lưu trên trình duyệt này, không cần tài khoản.</p>`);
}
function viewAbout() {
  render(`<div class="page-head"><div><span class="eyebrow">Giới thiệu</span><h1>Về HánFlash</h1><p class="lead">Ứng dụng học tiếng Trung miễn phí cho người Việt: lộ trình HSK 1–6, tận dụng vốn từ Hán Việt và luyện cả bốn kỹ năng nền: thanh điệu, chữ viết, từ vựng, ngữ pháp.</p></div></div>
    <div class="grid g2" style="align-items:start">
      <div class="card"><h3>Cách học hiệu quả</h3><ul class="points mt">
        <li><span><b>Mỗi ngày một bài ngữ pháp</b>: đọc điểm cần nhớ, nghe ví dụ, làm mức Dễ rồi nâng dần lên Khó.</span></li>
        <li><span><b>Học từ bằng thẻ lật</b>: chú ý màu thanh điệu và âm Hán Việt từng chữ, rồi làm bài kiểm tra để đưa từ vào lịch ôn.</span></li>
        <li><span><b>Ôn thẻ đến hạn trước tiên</b>: hệ thống 6 hộp giãn lịch ôn từ 1 ngày tới 1 tháng.</span></li>
        <li><span><b>Luyện tai và tay</b>: 5 phút luyện thanh điệu, viết 3–5 chữ mới mỗi ngày.</span></li>
      </ul></div>
      <div class="card"><h3>Phím tắt</h3><table class="sandhi mt"><tbody>
        <tr><td><kbd>1</kbd>–<kbd>4</kbd></td><td>Chọn đáp án khi làm bài</td></tr>
        <tr><td><kbd>Enter</kbd></td><td>Kiểm tra / câu tiếp theo</td></tr>
        <tr><td><kbd>Space</kbd></td><td>Lật thẻ từ</td></tr>
        <tr><td><kbd>←</kbd> <kbd>→</kbd></td><td>Chuyển thẻ</td></tr>
        <tr><td><kbd>S</kbd></td><td>Nghe phát âm thẻ hiện tại</td></tr>
        <tr><td><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd></td><td>Quên / Khó / Nhớ khi ôn tập</td></tr>
      </tbody></table></div>
      <div class="card"><h3>Quyền riêng tư</h3><p class="muted">Mặc định, tiến độ học tập (XP, sao, lịch ôn SRS, từ đã lưu và file MP3 tự tải) được lưu cục bộ trên trình duyệt của bạn (<code>localStorage</code> &amp; <code>IndexedDB</code>). Nếu bạn tự chọn đăng nhập trong <a href="#/settings">Cài đặt</a>, tiến độ sẽ được đồng bộ qua tài khoản Firebase / Supabase của riêng bạn để học trên nhiều thiết bị.</p>
        <p class="muted">Để cải thiện trải nghiệm, HánFlash ghi nhận 5 sự kiện sử dụng ẩn danh (mở ứng dụng, chọn lộ trình khởi đầu, mở bài nghe, hoàn thành bài nghe/câu hỏi và quay lại sau 24 giờ) gắn với một mã ngẫu nhiên trên máy — không thu thập tên, email hay nội dung cá nhân. Bạn có thể xuất hoặc xóa toàn bộ dữ liệu bất cứ lúc nào trong <a href="#/settings">Cài đặt</a>.</p>
        <p class="muted">Trình duyệt tải phông chữ từ Google Fonts, dữ liệu nét chữ từ jsDelivr và phát video nhúng từ YouTube khi bạn mở bài Video.</p></div>
      <div class="card"><h3>Nguồn & ghi công</h3><ul class="points mt">
        <li><span>Hoạt ảnh và chấm nét chữ: thư viện <b>Hanzi Writer</b> (giấy phép MIT), dữ liệu nét từ dự án <b>Make Me a Hanzi</b>.</span></li>
        <li><span>Phông chữ: Be Vietnam Pro, Cormorant Garamond, Noto Serif SC (SIL Open Font License).</span></li>
        <li><span>Nội dung ngữ pháp, từ vựng và âm Hán Việt được biên soạn riêng cho HánFlash: ${GRAMMAR.length} bài, ${VOCAB.length} từ, ${RADICALS.length} bộ thủ.</span></li>
      </ul></div>
    </div>
    <div class="row mt-lg"><button class="btn" data-action="welcome">Chọn lại trình độ & mục tiêu</button><a class="btn ghost" href="#/">Về trang chủ</a><span class="spacer"></span><span class="muted" style="font-size:.85rem">Phiên bản 1.0</span></div>`);
}

/* =========================================================
   LỘ TRÌNH
   ========================================================= */
function roadmapTabs(on) {
  return `<div class="tabs" role="tablist">
    <a href="#/roadmap/grammar/1" class="${on === 'g' ? 'on' : ''}">Ngữ pháp</a>
    <a href="#/roadmap/topic" class="${on === 't' ? 'on' : ''}">Từ vựng chủ đề</a>
    <a href="#/roadmap/hsk/1" class="${on === 'h' ? 'on' : ''}">Từ vựng HSK</a></div>`;
}

function viewGrammarRoadmap(lv) {
  const L = LEVELS.find(l => l.id === lv);
  if (!L) return viewNotFound();
  const unlocked = levelUnlocked(lv);
  const lessons = lessonsOf(lv);
  const levels = LEVELS.map(l => {
    const ls = lessonsOf(l.id), done = ls.filter(g => starsOf(g.id) > 0).length, open = levelUnlocked(l.id);
    return `<a class="level-item ${l.id === lv ? 'on' : ''} ${open ? '' : 'locked'}" href="#/roadmap/grammar/${l.id}">
      <span class="level-badge">${open ? l.name.replace(' ', '') : '🔒'}</span>
      <span style="flex:1"><b>${l.name}</b><small>${l.label} · ${done}/${ls.length} bài${S.placementPasses[l.id] ? ' · đã vượt cấp' : ''}</small>
      <span class="lv-bar"><i style="width:${ls.length ? done / ls.length * 100 : 0}%"></i></span></span></a>`;
  }).join('');
  const path = lessons.map((g, i) => {
    const open = lessonUnlocked(g), s = starsOf(g.id);
    return `<a class="lesson ${s ? 'done' : ''} ${open ? '' : 'locked'}" ${open ? `href="#/lesson/${g.id}"` : 'aria-disabled="true" data-action="locked"'}>
      <span class="lesson-node">${s ? '✓' : String(i + 1).padStart(2, '0')}</span>
      <span class="lesson-body"><span><small>${esc(g.cat)}</small><h4>${hzWrap(g.title)}</h4></span>${open ? starsHTML(s) : '<span class="muted" style="font-size:.82rem">Hoàn thành bài trước để mở</span>'}</span></a>`;
  }).join('');
  render(`
    <div class="page-head"><div><span class="eyebrow">Lộ trình ngữ pháp</span><h1>${L.name} · ${L.label}</h1><p class="lead">${L.desc}</p></div>${roadmapTabs('g')}</div>
    <div class="roadmap">
      <div class="card levels rot">${levels}</div>
      <div>
        ${unlocked ? '' : `<div class="placement"><div><b>Bậc này đang khóa</b><div class="muted">Hoàn thành tất cả bài ${LEVELS[lv - 2].name} hoặc làm bài vượt cấp ${LEVELS[lv - 2].name} để mở.</div></div><a class="btn ghost" href="#/roadmap/grammar/${lv - 1}">Về ${LEVELS[lv - 2].name}</a></div>`}
        ${lv < 6 ? `<div class="placement"><div><b>Kiểm tra vượt cấp ${L.name}</b><div class="muted">Đã nắm chắc? Đạt từ 80% để mở ngay ${LEVELS[lv].name}.</div></div><a class="btn" href="#/quiz/placement/${lv}">${S.placementPasses[lv] ? 'Làm lại' : 'Làm bài vượt cấp'} →</a></div>` : ''}
        <div class="path rot">${path}</div>
      </div>
    </div>`);
}

function viewTopicRoadmap() {
  const cards = Object.entries(TOPICS).map(([k, t]) => {
    const words = VOCAB.filter(w => w.topic === k), s = S.vocabStars['topic-' + k] || 0;
    const learned = words.filter(w => S.wordMemory[w.hz]).length;
    return `<a class="card deck" href="#/deck/topic-${k}">
      <div class="deck-top"><span class="deck-ic">${t.icon}</span>${starsHTML(s)}</div>
      <h3>${esc(t.name)}</h3>
      <div class="preview">${words.slice(0, 6).map(w => w.hz).join(' · ')}</div>
      <div class="muted" style="font-size:.85rem">${words.length} từ · đã học ${learned}</div>
      <div class="lv-bar"><i style="width:${learned / words.length * 100}%"></i></div></a>`;
  }).join('');
  render(`<div class="page-head"><div><span class="eyebrow">Lộ trình từ vựng</span><h1>Từ vựng theo chủ đề</h1><p class="lead">Mỗi chủ đề là một bộ thẻ. Học thẻ trước, rồi làm bài kiểm tra để nhận sao và đưa từ vào lịch ôn tập.</p></div>${roadmapTabs('t')}</div>
    <div class="grid g3 rot deck-grid">${cards}</div>`);
}

function viewHskRoadmap(lv) {
  if (lv < 1 || lv > 6) return viewNotFound();
  const n = hskDeckCount(lv);
  const tabs = LEVELS.map(l => `<a href="#/roadmap/hsk/${l.id}" class="${l.id === lv ? 'on' : ''}">${l.name}</a>`).join('');
  const cards = Array.from({ length: n }, (_, k) => {
    const d = getDeck(`hsk${lv}-${k}`), s = S.vocabStars[d.id] || 0, learned = d.words.filter(w => S.wordMemory[w.hz]).length;
    return `<a class="card deck" href="#/deck/${d.id}"><div class="deck-top"><span class="deck-ic">${d.icon}</span>${starsHTML(s)}</div>
      <h3>Bộ ${k + 1}</h3><div class="preview">${d.words.slice(0, 6).map(w => w.hz).join(' · ')}</div>
      <div class="muted" style="font-size:.85rem">${d.words.length} từ · đã học ${learned}</div><div class="lv-bar"><i style="width:${learned / d.words.length * 100}%"></i></div></a>`;
  }).join('');
  render(`<div class="page-head"><div><span class="eyebrow">Lộ trình từ vựng</span><h1>Từ vựng HSK ${lv}</h1><p class="lead">${VOCAB.filter(w => w.hsk === lv).length} từ tiêu biểu của cấp ${lv}, chia thành ${n} bộ nhỏ để học trong 5 phút.</p></div>${roadmapTabs('h')}</div>
    <div class="tabs" style="margin-bottom:22px">${tabs}</div>
    <div class="grid g3 rot deck-grid">${cards}</div>`);
}

/* =========================================================
   BÀI HỌC NGỮ PHÁP
   ========================================================= */
const DIFFS = [
  { n: 1, name: 'Dễ', desc: 'Điền từ có pinyin và nghĩa gợi ý, chọn câu đúng nghĩa.' },
  { n: 2, name: 'Vừa', desc: 'Bỏ pinyin, thêm câu dịch và bài xếp câu.' },
  { n: 3, name: 'Khó', desc: 'Xếp lại toàn bộ câu từ các mảnh từ, không gợi ý pinyin.' },
];
function viewLesson(id) {
  const g = GRAMMAR.find(x => x.id === id);
  if (!g) return viewNotFound();
  if (!lessonUnlocked(g)) {
    return render(`<div class="empty"><span class="hz">锁</span><h2>Bài học đang khóa</h2><p>Hoàn thành bài trước trong lộ trình để mở bài này.</p><a class="btn" href="#/roadmap/grammar/${g.level}">Về lộ trình</a></div>`);
  }
  const s = starsOf(g.id);
  const list = lessonsOf(g.level), idx = list.indexOf(g);
  const exs = g.examples.map(parseEx).map(p => `
    <div class="ex"><div><div class="zh">${p.toks.map((t, i) => i === p.ki ? `<mark>${esc(t)}</mark>` : esc(t)).join('')}</div>
      ${S.settings.pinyin ? `<div class="py">${esc(p.py)}</div>` : ''}<div class="vi">${esc(p.vi)}</div></div>${speakBtn(p.text)}</div>`).join('');
  render(`
    <a href="#/roadmap/grammar/${g.level}" class="muted" style="text-decoration:none">← ${LEVELS[g.level - 1].name} · Bài ${idx + 1}/${list.length}</a>
    <div class="lesson-hero mt">
      <div><span class="eyebrow">${LEVELS[g.level - 1].name} · ${esc(g.cat)}</span><h1>${hzWrap(g.title)}</h1><span class="pattern">${esc(g.pattern)}</span></div>
      <div style="text-align:right">${starsHTML(s)}<div class="muted" style="font-size:.85rem">${s ? `Đã đạt ${s}/3 sao` : 'Chưa làm bài'}</div></div>
    </div>
    <div class="grid g2 section" style="margin-top:28px;align-items:start">
      <div class="card"><h3>Điểm cần nhớ</h3><ul class="points mt">${g.points.map(p => `<li><span>${hzWrap(p)}</span></li>`).join('')}</ul></div>
      <div><div class="row" style="margin-bottom:12px"><h3>Ví dụ</h3><span class="spacer"></span><button class="btn small ghost" data-action="toggle-pinyin">${S.settings.pinyin ? 'Ẩn' : 'Hiện'} pinyin</button></div><div class="examples">${exs}</div></div>
    </div>
    <div class="section"><div class="section-head"><h2>Luyện tập</h2><span class="muted">Đạt từ 70% để nhận sao. Mức càng khó, sao càng nhiều.</span></div>
      <div class="diff-grid rot">${DIFFS.map(d => `<a class="diff" href="#/quiz/grammar/${g.id}/${d.n}" style="text-decoration:none"><b>${d.name} ${starsHTML(d.n)}</b><span>${d.desc}</span>${s >= d.n ? '<span style="color:var(--ok)">✓ Đã hoàn thành</span>' : ''}</a>`).join('')}</div>
    </div>
    <div class="row mt-lg">${idx > 0 ? `<a class="btn ghost" href="#/lesson/${list[idx - 1].id}">← Bài trước</a>` : ''}<span class="spacer"></span>${list[idx + 1] && lessonUnlocked(list[idx + 1]) ? `<a class="btn ghost" href="#/lesson/${list[idx + 1].id}">Bài sau →</a>` : ''}</div>`);
}

/* ---------- Sinh câu hỏi ngữ pháp ---------- */
function qFill(g, p, { py, vi }) {
  const opts = shuffle([p.key, ...pick(g.distractors.filter(d => d !== p.key), 3)]);
  return {
    kind: 'Điền vào chỗ trống', type: 'mcq', hzOpts: true, options: opts, answer: p.key, speak: p.text,
    html: `<div class="q-sentence">${p.toks.map((t, i) => i === p.ki ? '<span class="blank">？</span>' : esc(t)).join('')}</div>
      ${py ? `<div class="q-sub">${esc(p.py)}</div>` : ''}${vi ? `<div class="q-sub">“${esc(p.vi)}”</div>` : ''}`,
    explain: `<span class="hz">${esc(p.text)}</span><div class="muted">${esc(p.py)} · ${esc(p.vi)}</div>`,
  };
}
function qTranslate(g, p, all) {
  let wrongs = g.distractors.filter(d => d !== p.key).map(d => p.toks.map((t, i) => i === p.ki ? d : t).join(''));
  wrongs = uniq(wrongs).filter(w => w !== p.text);
  if (wrongs.length < 3) wrongs = wrongs.concat(all.filter(x => x.text !== p.text).map(x => x.text));
  return {
    kind: 'Chọn câu đúng nghĩa', type: 'mcq', hzOpts: true, options: shuffle([p.text, ...uniq(wrongs).slice(0, 3)]), answer: p.text, speak: p.text,
    html: `<div class="q-prompt">Câu nào diễn đạt đúng ý sau?</div><div class="q-sentence" style="font-family:var(--font-display);font-style:italic">“${esc(p.vi)}”</div>`,
    explain: `<span class="hz">${esc(p.text)}</span><div class="muted">${esc(p.py)}</div>`,
  };
}
function qOrder(p) {
  const toks = p.toks.filter(t => !PUNCT.test(t));
  if (toks.length < 3) return null;
  return {
    kind: 'Sắp xếp thành câu', type: 'order', tokens: toks, answer: toks.join(''), speak: p.text,
    html: `<div class="q-prompt">Xếp các mảnh từ thành câu có nghĩa:</div><div class="q-sub" style="font-size:1.05rem">“${esc(p.vi)}”</div>`,
    explain: `<span class="hz">${esc(p.text)}</span><div class="muted">${esc(p.py)}</div>`,
  };
}
function buildGrammarQs(g, d) {
  const ps = g.examples.map(parseEx);
  const qs = [];
  if (d === 1) { ps.forEach(p => qs.push(qFill(g, p, { py: true, vi: true }))); pick(ps, 3).forEach(p => qs.push(qTranslate(g, p, ps))); }
  if (d === 2) { ps.forEach(p => qs.push(qFill(g, p, { py: false, vi: true }))); pick(ps, 3).forEach(p => qs.push(qTranslate(g, p, ps))); pick(ps, 2).forEach(p => { const q = qOrder(p); if (q) qs.push(q); }); }
  if (d === 3) { ps.forEach(p => { const q = qOrder(p); if (q) qs.push(q); }); pick(ps, 4).forEach(p => qs.push(qFill(g, p, { py: false, vi: true }))); }
  return shuffle(qs).slice(0, 10);
}
function startGrammarQuiz(id, d) {
  const g = GRAMMAR.find(x => x.id === id);
  if (!g) return viewNotFound();
  if (!lessonUnlocked(g)) return viewLesson(id);
  runQuiz({
    title: g.title, qs: buildGrammarQs(g, d), back: `#/lesson/${g.id}`, retry: `#/quiz/grammar/${g.id}/${d}`,
    onFinish: score => {
      const pass = score >= 0.7;
      if (pass && starsOf(g.id) < d) S.grammarStars[g.id] = d;
      const list = lessonsOf(g.level), nx = list[list.indexOf(g) + 1];
      return {
        stars: pass ? d : 0, total: 3,
        msg: pass ? `Bạn đã qua mức ${DIFFS[d - 1].name}!` : 'Chưa đạt 70% — xem lại ví dụ rồi thử lần nữa nhé.',
        next: pass && nx ? { href: `#/lesson/${nx.id}`, label: 'Bài tiếp theo →' } : null,
      };
    },
  });
}
function startPlacement(lv) {
  if (!LEVELS.find(l => l.id === lv)) return viewNotFound();
  const qs = [];
  lessonsOf(lv).forEach(g => {
    const ps = g.examples.map(parseEx);
    pick(ps, 2).forEach((p, i) => { const q = i ? qFill(g, p, { py: false, vi: true }) : (qOrder(p) || qFill(g, p, { py: false, vi: true })); qs.push(q); });
  });
  runQuiz({
    title: `Vượt cấp ${LEVELS[lv - 1].name}`, qs: shuffle(qs).slice(0, 12), back: `#/roadmap/grammar/${lv}`, retry: `#/quiz/placement/${lv}`,
    onFinish: score => {
      const pass = score >= 0.8;
      if (pass) for (let k = 1; k <= lv; k++) S.placementPasses[k] = true;
      return {
        stars: pass ? 3 : score >= .6 ? 1 : 0, total: 3,
        msg: pass ? `Xuất sắc! ${LEVELS[lv].name} đã được mở.` : 'Cần đạt 80% để vượt cấp. Hãy luyện thêm các bài trong bậc này.',
        next: pass ? { href: `#/roadmap/grammar/${lv + 1}`, label: `Tới ${LEVELS[lv].name} →` } : null,
      };
    },
  });
}

/* =========================================================
   BỘ MÁY LÀM BÀI
   ========================================================= */
function runQuiz(cfg) {
  QZ = { ...cfg, i: 0, correct: 0, answered: false, picked: [] };
  VIEW = 'quiz';
  renderQ();
}
function renderQ() {
  const q = QZ.qs[QZ.i];
  QZ.answered = false; QZ.picked = [];
  let body = '';
  if (q.type === 'mcq') {
    body = `<div class="options">${q.options.map((o, i) => `<button class="opt ${q.hzOpts ? 'hz-opt' : ''}" data-action="answer" data-i="${i}" data-k="${i + 1}">${q.optHTML ? q.optHTML(o) : esc(o)}</button>`).join('')}</div>`;
  } else if (q.type === 'order') {
    let order = shuffle(q.tokens.map((_, i) => i));
    for (let k = 0; k < 5 && order.every((v, i) => v === i); k++) order = shuffle(order);
    q.bank = order;
    body = `<div class="order-area" id="orderArea"></div>
      <div class="token-bank">${order.map((ti, j) => `<button class="token" data-action="tok" data-j="${j}">${esc(q.tokens[ti])}</button>`).join('')}</div>
      <div class="quiz-actions"><button class="btn ghost small" data-action="tok-clear">Xếp lại</button><button class="btn" data-action="tok-check" id="tokCheck" disabled>Kiểm tra</button></div>`;
  }
  render(`<div class="quiz-wrap">
    <div class="quiz-top"><a class="icon-btn" href="${QZ.back}" aria-label="Thoát bài">✕</a>
      <div class="meter"><i style="width:${QZ.i / QZ.qs.length * 100}%"></i></div><span class="quiz-count">${QZ.i + 1} / ${QZ.qs.length}</span></div>
    <div class="card q-card"><div class="row"><span class="q-kind">${esc(q.kind)}</span><span class="spacer"></span>${q.listen ? speakBtn(q.listen, 'Nghe lại') : ''}</div>
      ${q.html}${body}<div id="fb"></div></div>
    <p class="muted" style="text-align:center;font-size:.8rem;margin-top:14px">Phím tắt: <kbd>1</kbd>–<kbd>4</kbd> chọn đáp án · <kbd>Enter</kbd> tiếp tục</p></div>`);
  if (q.listen) setTimeout(() => speak(q.listen), 250);
}
function settle(ok, q) {
  QZ.answered = true;
  S.totalAttempts++;
  if (ok) { QZ.correct++; S.totalCorrect++; }
  if (q.word) remember(q.word, ok ? 'good' : 'again');
  save();
  const last = QZ.i === QZ.qs.length - 1;
  $('#fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}"><div><b>${ok ? '✓ Chính xác!' : '✗ Chưa đúng'}</b>${q.explain || ''}${q.after ? q.after(ok) : ''}</div>
    <div class="row">${q.speak ? speakBtn(q.speak) : ''}<button class="btn" data-action="next" id="nextBtn">${last ? 'Xem kết quả' : 'Tiếp tục →'}</button></div></div>`;
  $('#nextBtn').focus({ preventScroll: true });
  if (q.speak && ok) speak(q.speak);
}
function answerMCQ(i) {
  if (QZ.answered) return;
  const q = QZ.qs[QZ.i], v = q.options[i], ok = v === q.answer;
  $$('.opt').forEach((b, k) => {
    b.disabled = true;
    if (q.options[k] === q.answer) b.classList.add('right');
    else if (k === i) b.classList.add('wrong');
  });
  settle(ok, q);
}
function nextQ() {
  if (!QZ.answered) return;
  if (QZ.i < QZ.qs.length - 1) { QZ.i++; renderQ(); window.scrollTo(0, 0); return; }
  finishQuiz();
}
function finishQuiz() {
  const total = QZ.qs.length, score = QZ.correct / total;
  const res = QZ.onFinish(score) || {};
  const xp = QZ.correct * 10 + (score === 1 ? 20 : 0);
  study(xp);
  VIEW = 'result';
  render(`<div class="quiz-wrap"><div class="card result">
    ${res.total ? `<div class="big-stars">${Array.from({ length: res.total }, (_, i) => `<span class="${i < res.stars ? 'on' : ''}">★</span>`).join('')}</div>` : ''}
    <span class="eyebrow" style="justify-content:center">${hzWrap(QZ.title)}</span>
    <h2>${QZ.correct}/${total} câu đúng · ${Math.round(score * 100)}%</h2>
    <p class="muted">${esc(res.msg || '')}</p>
    <p><b style="color:var(--kim)">+${xp} XP</b> cho cây trúc của bạn</p>
    <div class="row"><a class="btn ghost" href="${QZ.back}">Quay lại</a><a class="btn ghost" href="${QZ.retry || QZ.back}" data-action="retry">Làm lại</a>${res.next ? `<a class="btn" href="${res.next.href}">${res.next.label}</a>` : ''}</div>
  </div></div>`);
}
/* Xếp câu */
function tokPick(j) {
  if (QZ.answered) return;
  const q = QZ.qs[QZ.i];
  if (QZ.picked.includes(j)) return;
  QZ.picked.push(j);
  $$('.token-bank .token')[j].classList.add('used');
  drawOrder(q);
}
function tokUnpick(pos) {
  if (QZ.answered) return;
  const j = QZ.picked.splice(pos, 1)[0];
  $$('.token-bank .token')[j].classList.remove('used');
  drawOrder(QZ.qs[QZ.i]);
}
function drawOrder(q) {
  $('#orderArea').innerHTML = QZ.picked.map((j, pos) => `<button class="token" data-action="untok" data-pos="${pos}">${esc(q.tokens[q.bank[j]])}</button>`).join('');
  $('#tokCheck').disabled = QZ.picked.length !== q.tokens.length;
}
function tokCheck() {
  const q = QZ.qs[QZ.i];
  if (QZ.answered || QZ.picked.length !== q.tokens.length) return;
  const built = QZ.picked.map(j => q.tokens[q.bank[j]]).join('');
  const ok = built === q.answer;
  $('#orderArea').classList.add(ok ? 'right' : 'wrong');
  $$('.token-bank .token, .quiz-actions button').forEach(b => { b.disabled = true; });
  settle(ok, q);
}

/* =========================================================
   BỘ THẺ TỪ
   ========================================================= */
function wordRow(w) {
  return `<div class="word-row"><span class="hz">${w.hz}</span>
    <span>${pyHTML(w.py)}<br><span class="hv" style="font-size:1.02rem">${esc(w.hv)}</span></span>
    <span class="vi">${esc(w.vi)}</span>
    <span class="acts">${speakBtn(w.hz)}<button class="icon-btn" data-action="word" data-hz="${esc(w.hz)}" aria-label="Chi tiết" title="Chi tiết">⋯</button>${starBtn(w.hz)}</span></div>`;
}
function viewDeck(id) {
  const d = getDeck(id);
  if (!d) return viewNotFound();
  if (!d.words.length) {
    return render(`<a href="${d.back}" class="muted" style="text-decoration:none">← Quay lại</a><div class="empty"><span class="hz">空</span><h2>${esc(d.title)}</h2><p>Chưa có từ nào ở đây. Bấm ★ trên thẻ từ để lưu vào sổ tay.</p></div>`);
  }
  const s = S.vocabStars[id] || 0, learned = d.words.filter(w => S.wordMemory[w.hz]).length;
  render(`<a href="${d.back}" class="muted" style="text-decoration:none">← Quay lại</a>
    <div class="lesson-hero mt"><div><span class="eyebrow">${esc(d.kind)} · ${d.words.length} từ</span><h1><span class="hz" style="color:var(--c1)">${d.icon}</span> ${esc(d.title)}</h1>
      <div class="row"><a class="btn" href="#/flash/${id}">Học bằng thẻ lật</a><a class="btn ghost" href="#/quiz/deck/${id}">Làm bài kiểm tra</a></div></div>
      <div style="text-align:right">${['starred', 'learned'].includes(id) ? '' : starsHTML(s)}<div class="muted" style="font-size:.85rem">Đã học ${learned}/${d.words.length} từ</div></div></div>
    <div class="section" style="margin-top:28px"><div class="word-list">${d.words.map(wordRow).join('')}</div></div>`);
}

let FL = null;
function viewFlash(id) {
  const d = getDeck(id);
  if (!d || !d.words.length) return viewDeck(id);
  FL = { d, i: 0, flipped: false, seen: new Set() };
  VIEW = 'flash';
  drawFlash();
}
function drawFlash() {
  const { d, i } = FL, w = d.words[i];
  const done = i === d.words.length - 1;
  render(`<div class="quiz-top" style="max-width:520px;margin:0 auto 22px"><a class="icon-btn" href="#/deck/${d.id}" aria-label="Thoát">✕</a>
      <div class="meter"><i style="width:${(i + 1) / d.words.length * 100}%"></i></div><span class="quiz-count">${i + 1} / ${d.words.length}</span></div>
    <div class="flash-stage"><div class="flash ${FL.flipped ? 'flipped' : ''}" id="flash" data-action="flip" role="button" tabindex="0" aria-label="Lật thẻ">
      <div class="flash-face front"><span class="corner chip">HSK ${w.hsk}</span><div class="hz-xl">${w.hz}</div>${S.settings.hanviet ? `<div class="hv-label">Âm Hán Việt</div><div class="hv">${esc(w.hv)}</div>` : ''}<span class="hint">Chạm hoặc nhấn Space để lật</span></div>
      <div class="flash-face back"><div class="hz-xl" style="font-size:3.4rem">${w.hz}</div><div style="font-size:1.6rem">${pyHTML(w.py)}</div><div style="font-size:1.2rem;font-weight:600">${esc(w.vi)}</div>${charSplitHTML(w)}</div>
    </div></div>
    <div class="flash-nav"><button class="icon-btn" data-action="fl-prev" aria-label="Thẻ trước" ${i ? '' : 'disabled'}>←</button>${speakBtn(w.hz)}${starBtn(w.hz)}
      <a class="icon-btn" href="#/tools/write/${encodeURIComponent(w.hz[0])}" title="Tập viết" aria-label="Tập viết">✍</a>
      ${done ? `<a class="btn" href="#/quiz/deck/${d.id}">Kiểm tra ngay →</a>` : `<button class="icon-btn" data-action="fl-next" aria-label="Thẻ sau">→</button>`}</div>
    <p class="muted" style="text-align:center;font-size:.8rem;margin-top:14px"><kbd>Space</kbd> lật · <kbd>←</kbd> <kbd>→</kbd> chuyển thẻ · <kbd>S</kbd> nghe</p>`);
}
function charSplitHTML(w) {
  const hv = w.hv.split(' '), py = w.py.split(' ');
  if ([...w.hz].length < 2) return '';
  return `<div class="char-split">${[...w.hz].map((c, i) => `<div><span class="hz">${c}</span><small class="pinyin t${toneOf(py[i])}">${esc(py[i] || '')}</small><small style="font-family:var(--font-display);font-style:italic;color:var(--kim)">${esc(hv[i] || '')}</small></div>`).join('')}</div>`;
}
function flFlip() {
  FL.flipped = !FL.flipped;
  $('#flash').classList.toggle('flipped', FL.flipped);
  const w = FL.d.words[FL.i];
  if (FL.flipped && !FL.seen.has(w.hz)) {
    FL.seen.add(w.hz);
    if (!S.wordMemory[w.hz]) { S.wordMemory[w.hz] = { box: 0, due: today() }; study(2); updateBadge(); }
  }
}
function flMove(dir) {
  const n = FL.i + dir;
  if (n < 0 || n >= FL.d.words.length) return;
  FL.i = n; FL.flipped = false; drawFlash();
}

/* ---------- Câu hỏi từ vựng ---------- */
function vocabQ(w, pool) {
  let others = pool.filter(x => x.hz !== w.hz);
  if (others.length < 3) others = others.concat(VOCAB.filter(x => x.hz !== w.hz && x.hsk === w.hsk && !others.includes(x)));
  const types = ['meaning', 'hanzi', 'pinyin', 'hanviet'];
  if (canSpeak()) types.push('listen', 'listen');
  const t = rand(types);
  const explain = `<span class="hz">${w.hz}</span> ${pyHTML(w.py)} <span class="hv" style="font-size:1rem">${esc(w.hv)}</span><div class="muted">${esc(w.vi)}</div>`;
  const base = { type: 'mcq', answer: null, word: w.hz, speak: w.hz, explain };
  if (t === 'meaning') {
    const opts = uniq([w.vi, ...shuffle(others).map(x => x.vi)]).slice(0, 4);
    return { ...base, kind: 'Chọn nghĩa đúng', html: `<div class="q-big">${w.hz}</div>`, options: shuffle(opts), answer: w.vi };
  }
  if (t === 'pinyin') {
    const set = new Set([w.py]);
    for (let k = 0; set.size < 4 && k < 40; k++) set.add(retone(w.py));
    return { ...base, kind: 'Chọn pinyin đúng thanh điệu', html: `<div class="q-big">${w.hz}</div><div class="q-sub" style="text-align:center">${esc(w.vi)}</div>`, options: shuffle([...set]), answer: w.py, optHTML: o => pyJoin(o) };
  }
  if (t === 'hanviet') {
    return { ...base, kind: 'Từ âm Hán Việt tìm chữ Hán', hzOpts: true, html: `<div class="q-prompt">Âm Hán Việt:</div><div class="q-big" style="font-family:var(--font-display);font-style:italic;color:var(--kim)">${esc(w.hv)}</div>`, options: shuffle([w.hz, ...pick(others, 3).map(x => x.hz)]), answer: w.hz };
  }
  if (t === 'listen') {
    return { ...base, kind: 'Nghe và chọn chữ', hzOpts: true, listen: w.hz, html: `<div class="q-big">🔊</div><div class="q-sub" style="text-align:center">Bấm nút loa để nghe lại</div>`, options: shuffle([w.hz, ...pick(others, 3).map(x => x.hz)]), answer: w.hz };
  }
  return { ...base, kind: 'Chọn chữ Hán đúng', hzOpts: true, html: `<div class="q-prompt">Từ nào có nghĩa là</div><div class="q-big" style="font-family:var(--font-display)">“${esc(w.vi)}”</div>`, options: shuffle([w.hz, ...pick(others, 3).map(x => x.hz)]), answer: w.hz };
}
function startDeckQuiz(id) {
  const d = getDeck(id);
  if (!d || !d.words.length) return viewDeck(id);
  const words = d.words.length > 12 ? pick(d.words, 12) : shuffle(d.words);
  runQuiz({
    title: d.title, qs: words.map(w => vocabQ(w, d.words)), back: `#/deck/${id}`, retry: `#/quiz/deck/${id}`,
    onFinish: score => {
      const stars = score === 1 ? 3 : score >= .8 ? 2 : score >= .6 ? 1 : 0;
      if (!['starred', 'learned'].includes(id) && stars > (S.vocabStars[id] || 0)) S.vocabStars[id] = stars;
      return { stars, total: 3, msg: stars ? 'Các từ đã được xếp lịch ôn tập tự động.' : 'Hãy lật thẻ ôn lại rồi thử lần nữa.' };
    },
  });
}

/* =========================================================
   ÔN TẬP
   ========================================================= */
function viewReview() {
  const due = dueWords(), learned = VOCAB.filter(w => S.wordMemory[w.hz]);
  const counts = [0, 0, 0, 0, 0, 0];
  learned.forEach(w => counts[S.wordMemory[w.hz].box]++);
  const max = Math.max(1, ...counts);
  const starred = VOCAB.filter(w => S.starred[w.hz]);
  const acc = S.totalAttempts ? Math.round(S.totalCorrect / S.totalAttempts * 100) : 0;
  render(`<div class="page-head"><div><span class="eyebrow">Phòng ôn tập</span><h1>Ôn đúng lúc sắp quên</h1><p class="lead">Mỗi từ nằm trong một trong sáu hộp. Nhớ thì lên hộp, giãn lịch ôn; quên thì về hộp đầu.</p></div></div>
    <div class="grid g3 rot">
      <div class="card"><span class="eyebrow">Đến hạn hôm nay</span><div class="streak-num" style="margin:10px 0"><b style="color:var(--a)">${due.length}</b><span class="muted">thẻ</span></div>
        ${due.length ? `<a class="btn" href="#/review/session">Bắt đầu ôn →</a>` : `<p class="muted" style="margin:0">Không còn thẻ đến hạn. Hãy học thêm từ mới!</p>`}</div>
      <div class="card"><span class="eyebrow">Đã học</span><div class="streak-num" style="margin:10px 0"><b style="color:var(--a)">${learned.length}</b><span class="muted">/ ${VOCAB.length} từ</span></div>
        ${learned.length ? `<a class="btn ghost" href="#/deck/learned">Xem & kiểm tra</a>` : `<a class="btn ghost" href="#/roadmap/topic">Học từ mới</a>`}</div>
      <div class="card"><span class="eyebrow">Độ chính xác</span><div class="streak-num" style="margin:10px 0"><b style="color:var(--a)">${acc}%</b><span class="muted">${S.totalCorrect}/${S.totalAttempts} câu</span></div>
        <a class="btn ghost" href="#/deck/starred">Sổ tay (${starred.length})</a></div>
    </div>
    <div class="card section"><div class="section-head"><h3>Phân bố trí nhớ</h3><span class="muted">Hộp càng xa, từ càng “bám rễ”.</span></div>
      <div class="boxes rot">${counts.map((c, i) => `<div><b>${c}</b><i style="height:${c / max * 100}%"></i><span>${BOX_NAMES[i]}</span></div>`).join('')}</div></div>`);
}
let RV = null, rvAutoTimer = null;
const RV_KINDS = ['mean', 'listen', 'dict', 'hz'];
function rvMakeItem(w, idx) {
  let kind = RV_KINDS[idx % RV_KINDS.length];
  if (kind === 'listen' && !canSpeak()) kind = 'hz';
  return { w, kind, first: true };
}
function rvMakeOpts(w, kind) {
  const pool = VOCAB.filter(x => x.hz !== w.hz && (x.hsk === w.hsk || x.h3 === w.h3 || !w.hsk));
  const fallback = pool.length >= 3 ? pool : VOCAB.filter(x => x.hz !== w.hz);
  const seen = new Set([kind === 'mean' ? w.vi : w.hz]), out = [];
  for (const x of shuffle(fallback)) {
    const key = kind === 'mean' ? x.vi : x.hz;
    if (!key || seen.has(key)) continue;
    seen.add(key); out.push(x);
    if (out.length >= 3) break;
  }
  return shuffle([w, ...out]);
}
function viewReviewSession(mode = 'active', limitArg = '') {
  if (rvAutoTimer) { clearTimeout(rvAutoTimer); rvAutoTimer = null; }
  const allDue = shuffle(dueWords());
  if (!allDue.length) return viewReview();
  const cap = limitArg === 'all' ? allDue.length : (+limitArg || +S.reviewCap || 20);
  const picked = cap > 0 ? allDue.slice(0, cap) : allDue;
  const isFlash = mode === 'flash';
  RV = {
    mode: isFlash ? 'flash' : 'active',
    cap: limitArg || String(cap),
    queue: isFlash ? picked : picked.map((w, idx) => rvMakeItem(w, idx)),
    done: 0, right: 0, wrong: 0, retried: new Set(), flipped: false,
    total: picked.length, remainingTotal: allDue.length,
    opts: null, picked: null, typed: '', checked: null,
  };
  VIEW = 'review';
  drawReview();
}
function drawReview() {
  if (!RV) return;
  if (rvAutoTimer) { clearTimeout(rvAutoTimer); rvAutoTimer = null; }
  if (!RV.queue.length) {
    VIEW = '';
    const leftDue = dueWords().length;
    const accPct = RV.done ? Math.round(RV.right / RV.done * 100) : 100;
    const moreHref = `#/review/session/${RV.mode}/${RV.cap}`;
    return render(`<div class="quiz-wrap"><div class="card result"><div class="big-stars"><span class="on">✦</span></div>
      <h2>Ôn xong ${RV.total} thẻ!</h2>
      <p class="muted">${RV.mode === 'active' ? `Đúng ${RV.right}/${RV.done} lượt (${accPct}%) · ` : ''}Lịch ôn 6 cấp đã cập nhật đồng bộ với Hành trình.${leftDue ? ` Còn <b>${leftDue}</b> thẻ đến hạn.` : ' Hết sạch thẻ đến hạn hôm nay!'}</p>
      <div class="row">${leftDue ? `<a class="btn" href="${moreHref}">Ôn tiếp →</a>` : ''}<a class="btn ${leftDue ? 'ghost' : ''}" href="#/review">Về phòng ôn tập</a><a class="btn ghost" href="#/">Về Hành trình</a></div></div></div>`);
  }
  if (RV.mode === 'active') return drawActiveReview();
  const w = RV.queue[0];
  const lv = srsLevelOf(w.hz) || 1;
  const sandhi = spokenPy(w.py, w.hz);
  render(`<div class="quiz-top" style="max-width:540px;margin:0 auto 20px"><a class="icon-btn" href="#/review" aria-label="Thoát">✕</a>
      <div class="meter"><i style="width:${RV.done / (RV.done + RV.queue.length) * 100}%"></i></div><span class="quiz-count">còn ${RV.queue.length}</span></div>
    <div class="flash-stage"><div class="flash ${RV.flipped ? 'flipped' : ''}" id="flash" data-action="rv-flip" role="button" tabindex="0" aria-label="Lật thẻ">
      <div class="flash-face front"><span class="corner chip">Cấp ${lv} · ${SRS_NAMES[lv]}</span><div class="hz-xl">${esc(w.hz)}</div><span class="hint">Tự nhớ nghĩa và cách đọc rồi bấm lật thẻ</span></div>
      <div class="flash-face back"><span class="corner chip">Cấp ${lv} · ${SRS_NAMES[lv]}</span><div class="hz-xl" style="font-size:3.2rem">${esc(w.hz)}</div>
        <div style="font-size:1.5rem">${pyHTML(w.py)}${sandhi ? ` <small class="muted">(đọc: ${esc(sandhi)})</small>` : ''}</div>
        <div class="hv">${esc(w.hv)}</div><div style="font-size:1.15rem;font-weight:600">${esc(w.vi)}</div></div>
    </div></div>
    <div class="flash-nav">${speakBtn(w.hz)}${slowBtn(w.hz)}${starBtn(w.hz)}</div>
    ${RV.flipped ? `<div class="srs-btns">
        <button class="again" data-action="rv" data-r="again"><kbd>1</kbd> Quên<small>${nextIntervalLabel(w.hz, 'again')}</small></button>
        <button class="hard" data-action="rv" data-r="hard"><kbd>2</kbd> Khó<small>${nextIntervalLabel(w.hz, 'hard')}</small></button>
        <button class="good" data-action="rv" data-r="good"><kbd>3</kbd> Nhớ<small>${nextIntervalLabel(w.hz, 'good')}</small></button>
      </div>`
    : `<div class="row" style="justify-content:center;margin-top:18px"><button class="btn" data-action="rv-flip">Lật thẻ <kbd style="margin-left:6px">Space</kbd></button></div>`}`);
}
function drawActiveReview() {
  const item = RV.queue[0], w = item.w, k = item.kind;
  const lv = srsLevelOf(w.hz) || 1;
  const answered = RV.picked != null || !!RV.checked;
  const isOk = RV.checked ? RV.checked.ok : (RV.picked != null && RV.opts && RV.opts[RV.picked].hz === w.hz);
  const mode = getDictMode();
  const dictKindLbl = mode === 'han' ? 'Nghe & gõ Chữ Hán' : mode === 'kbd' ? 'Nghe & nhập Phím Pinyin' : 'Nghe & gõ Pinyin + số';
  const kindLbl = { mean: 'Chọn nghĩa đúng', listen: 'Nghe và chọn chữ Hán', dict: dictKindLbl, hz: 'Chọn chữ Hán đúng' }[k];
  let body = '';
  if (k === 'dict') {
    body = `<div style="text-align:center">
        ${canSpeak() ? `<div class="row" style="justify-content:center;margin-bottom:10px">${speakBtn(w.hz)}${slowBtn(w.hz)}</div>` : ''}
        ${answered ? twinWordHTML(w, { full: true }) : `${!canSpeak() ? `<div class="q-big">${esc(w.hz)}</div>` : ''}<div class="q-sub" style="text-align:center;font-weight:700;font-size:1.1rem">${esc(w.vi)}</div>`}
      </div>
      ${!answered ? dictModeBarHTML('rvDictIn', answered) : ''}
      <form data-action="rv-dict" class="mt"><input class="tool-input" id="rvDictIn" name="py" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(dictModePlaceholder())}" ${answered ? 'disabled' : ''} value="${esc(RV.typed)}" style="font-size:1.15rem;text-align:center">
        ${!answered ? pinyinKbdHTML('rvDictIn', answered) : ''}
        ${answered ? '' : '<div class="row mt" style="justify-content:center"><button class="btn" type="submit">Kiểm tra</button></div>'}</form>`;
  } else {
    if (!RV.opts) RV.opts = rvMakeOpts(w, k);
    const optMode = getOptMode();
    const isWordOpt = k === 'listen' || k === 'hz';
    const prompt = k === 'mean'
      ? twinWordHTML(w)
      : k === 'listen'
        ? `<div style="text-align:center"><div class="row" style="justify-content:center">${speakBtn(w.hz)}${slowBtn(w.hz)}</div><div class="q-sub" style="text-align:center;margin-top:8px">${optMode === 'py' ? 'Nghe và chọn Pinyin đúng' : optMode === 'han' ? 'Nghe và chọn chữ Hán đúng' : 'Nghe và chọn từ đúng'}</div></div>`
        : `<div class="q-prompt">${optMode === 'py' ? 'Pinyin nào có nghĩa là:' : optMode === 'han' ? 'Chữ Hán nào có nghĩa là:' : 'Từ nào có nghĩa là:'}</div><div class="q-big" style="font-family:var(--font-display);font-size:clamp(1.6rem,4vw,2.3rem)">“${esc(w.vi)}”</div>${w.hv ? `<div class="hv" style="text-align:center">${esc(w.hv)}</div>` : ''}`;
    body = `${prompt}${isWordOpt ? optModeBarHTML(answered) : ''}<div class="options mt">${RV.opts.map((o, i) => {
      const cls = answered ? (o.hz === w.hz ? 'right' : i === RV.picked ? 'wrong' : '') : '';
      const txt = k === 'mean' ? esc(o.vi) : wordOptHTML(o);
      return `<button class="opt ${cls}" data-action="rv-pick" data-i="${i}" ${answered ? 'disabled' : ''}><kbd>${i + 1}</kbd><span>${txt}</span></button>`;
    }).join('')}</div>`;
  }
  const fb = answered ? postAnswerDictHTML(w, {
    ok: isOk,
    statusTitle: isOk ? `✓ Chính xác · hẹn ôn sau ${SRS_SHORT[lv]}` : '✗ Chưa đúng · sẽ hỏi lại ở cuối phiên',
    statusSub: RV.checked && !RV.checked.ok ? `Bạn nhập: ${esc(RV.checked.input)}` : '',
    nextHTML: `<button class="btn" style="width:100%" data-action="rv-next" id="rvNextBtn">Tiếp →</button>`,
  }) : '';
  render(`<div class="quiz-wrap"><div class="quiz-top"><a class="icon-btn" href="#/review" aria-label="Thoát">✕</a>
      <div class="meter"><i style="width:${RV.done / (RV.done + RV.queue.length) * 100}%"></i></div>
      <span class="quiz-count">còn ${RV.queue.length}</span></div>
    <div class="card q-card">
      <div class="row" style="margin-bottom:8px"><span class="q-kind" style="margin:0">${kindLbl}</span><span class="spacer"></span><span class="chip">Cấp ${lv} · ${SRS_NAMES[lv]}</span>${!item.first ? '<span class="chip" style="background:var(--son-soft);color:var(--son)">Ôn lại</span>' : ''}</div>
      ${body}${fb}
    </div></div>`);
  if (!answered) {
    if (k === 'listen' || k === 'dict') setTimeout(() => speak(w.hz, 0.8), 180);
    if (k === 'dict') { const inp = $('#rvDictIn'); inp && inp.focus(); }
  } else {
    const nb = $('#rvNextBtn'); nb && nb.focus();
  }
}
function rvFinishActiveAnswer(ok, extraChecked = null) {
  const item = RV.queue[0], w = item.w;
  if (extraChecked) RV.checked = extraChecked;
  S.totalAttempts++; if (ok) S.totalCorrect++;
  if (item.first) {
    remember(w.hz, ok ? 'good' : 'again');
  } else {
    recordWeak(w.hz, ok);
  }
  if (ok) RV.right++; else RV.wrong++;
  if (!ok && !RV.retried.has(w.hz)) {
    RV.retried.add(w.hz);
    RV.queue.push({ w, kind: item.kind, first: false });
  }
  study(ok ? 3 : 1);
  updateBadge();
  drawReview();
  speak(w.hz);
  if (ok && S.settings.autoNext !== false && item.kind !== 'dict') {
    rvAutoTimer = setTimeout(() => { rvAutoTimer = null; if (VIEW === 'review' && RV && RV.mode === 'active') rvActiveNext(); }, 1250);
  }
}
function rvActivePick(i) {
  if (!RV || RV.mode !== 'active' || RV.picked != null) return;
  RV.picked = i;
  const ok = RV.opts[i].hz === RV.queue[0].w.hz;
  rvFinishActiveAnswer(ok);
}
function rvActiveDict(input) {
  if (!RV || RV.mode !== 'active' || RV.checked) return;
  const v = String(input || '').trim();
  if (!v) return;
  RV.typed = v;
  const w = RV.queue[0].w;
  const ok = matchDictAnswer(v, w);
  rvFinishActiveAnswer(ok, { ok, input: v });
}
function rvActiveNext() {
  if (!RV || RV.mode !== 'active') return;
  if (rvAutoTimer) { clearTimeout(rvAutoTimer); rvAutoTimer = null; }
  RV.queue.shift();
  RV.done++;
  RV.opts = null; RV.picked = null; RV.typed = ''; RV.checked = null;
  drawReview();
}
function rvFlip() { if (!RV || RV.mode !== 'flash') return; RV.flipped = !RV.flipped; drawReview(); if (RV.flipped) speak(RV.queue[0].hz); }
function rvRate(r) {
  if (!RV || RV.mode !== 'flash' || !RV.flipped) return;
  const w = RV.queue.shift();
  remember(w.hz, r);
  S.totalAttempts++; if (r === 'good') S.totalCorrect++;
  if (r === 'good') RV.right++; else RV.wrong++;
  if (r === 'again' && !RV.retried.has(w.hz)) { RV.retried.add(w.hz); RV.queue.push(w); }
  RV.done++; RV.flipped = false;
  study(r === 'again' ? 1 : 3);
  updateBadge();
  drawReview();
}
window.HF_DEV_REVIEW = {
  skip() {
    if (VIEW !== 'review' || !RV || !RV.queue.length) return false;
    if (RV.mode === 'flash') { RV.flipped = true; rvRate('good'); return true; }
    const w = RV.queue[0].w;
    remember(w.hz, 'good');
    RV.right++;
    rvActiveNext();
    updateBadge();
    return true;
  },
};

/* =========================================================
   HỌC LIỆU
   ========================================================= */
function viewLibrary(tab) {
  const tabs = [['tones', 'Thanh điệu'], ['pinyin', 'Phụ âm pinyin'], ['radicals', 'Bộ thủ'], ['measure', 'Lượng từ']];
  let body = '';
  if (tab === 'tones') {
    body = `<div class="grid g3 rot">${TONE_INFO.map(t => `<div class="card tone-card"><div class="row"><span class="tone-mark">${t.mark}</span><span class="spacer"></span><span class="chip">${t.contour}</span></div>
      <h3>${t.name}</h3><svg class="tone-svg" viewBox="0 0 100 86" preserveAspectRatio="none"><path d="${t.path}"/></svg>
      <p class="muted" style="margin:0;font-size:.92rem">${esc(t.vi)}</p>
      <div class="row"><span class="hz" style="font-size:1.8rem">${t.ex[0]}</span><span class="pinyin t${t.n}">${t.ex[1]}</span><span class="muted">${t.ex[2]}</span><span class="spacer"></span>${speakBtn(t.ex[0])}</div></div>`).join('')}
      <div class="card tone-card" style="--a:var(--c1)"><h3>Mẹo cho người Việt</h3><p class="muted" style="margin:0">Tiếng Việt có 6 thanh nên bạn đã quen nghe cao độ. Lỗi hay gặp nhất là đọc thanh 4 quá nhẹ (như huyền) và thanh 3 lên quá cao (như hỏi). Hãy để thanh 4 rơi thật dứt khoát, thanh 3 thả xuống thấp.</p><a class="btn small" href="#/tools/tone">Luyện nghe thanh điệu →</a></div></div>
      <div class="card section"><h3>Quy tắc biến điệu</h3><table class="sandhi mt"><thead><tr><th>Quy tắc</th><th>Ví dụ</th><th>Giải thích</th></tr></thead><tbody>${SANDHI.map(s => `<tr><td><b>${hzWrap(s[0])}</b></td><td>${hzWrap(s[1])}</td><td class="muted">${hzWrap(s[2])}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (tab === 'pinyin') {
    body = `<p class="muted">Bấm vào từng ô để nghe chữ ví dụ. Mô tả dựa trên âm tiếng Việt gần nhất.</p><div class="grid g4 rot">${INITIALS.map(i => `<button class="initial" data-speak="${i[1]}"><b>${i[0]}</b><span class="hz">${i[1]}</span><span>${esc(i[2])}</span></button>`).join('')}</div>`;
  } else if (tab === 'radicals') {
    body = `<p class="muted">Bộ thủ là “mảnh ghép nghĩa” của chữ Hán. Nhớ bộ thủ giúp đoán nghĩa và nhớ chữ nhanh hơn. Bấm vào bộ để xem ví dụ.</p><div class="grid g4 rot" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${RADICALS.map((r, i) => `<button class="rad" data-action="radical" data-i="${i}"><span class="hz">${r[0]}${r[1] ? `<small style="font-size:1.1rem;color:var(--muted)"> ${r[1]}</small>` : ''}</span><b>${r[3]}</b><small>${esc(r[4])}</small></button>`).join('')}</div>`;
  } else if (tab === 'measure') {
    body = `<p class="muted">Trong tiếng Trung, giữa số và danh từ luôn cần lượng từ. Tiếng Việt cũng có (cái, con, quyển…) nên bạn sẽ thấy quen.</p><div class="grid g3 rot">${MEASURES.map(m => `<div class="card mw-card"><span class="hz">${m.mw}</span><div><div class="row"><b class="pinyin t${toneOf(m.py)}">${m.py}</b>${speakBtn('一' + m.mw + m.items[0][0])}</div><div class="muted" style="font-size:.9rem">${esc(m.use)}</div><div style="margin-top:6px">${m.items.map(it => `<span class="hz">一${m.mw}${it[0]}</span> <span class="muted" style="font-size:.85rem">${esc(it[1])}</span>`).join(' · ')}</div></div></div>`).join('')}</div>
      <div class="row mt-lg"><a class="btn" href="#/tools/measure">Vào đấu trường lượng từ →</a></div>`;
  } else return viewNotFound();
  render(`<div class="page-head"><div><span class="eyebrow">Học liệu</span><h1>Thư phòng</h1><p class="lead">Tài liệu tra cứu nhanh về phát âm, chữ viết và ngữ pháp nền tảng.</p></div>
    <div class="tabs">${tabs.map(t => `<a href="#/library/${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</a>`).join('')}</div></div>${body}`);
}
function radicalModal(i) {
  const r = RADICALS[i];
  openModal(`<span class="eyebrow">Bộ thủ</span><div class="row mt"><span class="hz" style="font-size:5rem;line-height:1;color:var(--c1)">${r[0]}</span>
    <div><h2>Bộ ${r[3]}</h2><div class="pinyin t${toneOf(r[2])}" style="font-size:1.2rem">${r[2]}</div><div class="muted">${esc(r[4])}${r[1] ? ` · dạng biến thể: <span class="hz">${r[1]}</span>` : ''}</div></div></div>
    <h3 class="mt">Chữ ví dụ</h3><div class="char-split">${r[5].map(e => { const [c, v] = e.split(' · '); const inf = CHAR_INFO[c]; return `<div><span class="hz">${c}</span>${inf ? `<small class="pinyin t${toneOf(inf.py)}">${inf.py}</small>` : ''}<small>${esc(v)}</small><button class="icon-btn" style="margin-top:6px;width:30px;height:30px" data-speak="${c}" aria-label="Nghe">🔊</button></div>`; }).join('')}</div>`);
}

/* =========================================================
   CÔNG CỤ
   ========================================================= */
function viewTools() {
  const tools = [
    ['tone', '声', 'Luyện nghe thanh điệu', 'Máy đọc một từ, bạn chọn thanh cho từng âm tiết. Theo dõi chuỗi đúng liên tiếp.'],
    ['write', '笔', 'Tập viết chữ Hán', 'Xem hoạt ảnh thứ tự nét, sau đó tự viết trên ô chữ điền cách và được chấm từng nét.'],
    ['hanviet', '桥', 'Cầu nối Hán Việt', 'Từ âm Hán Việt quen thuộc tìm ra chữ Hán; chỉ ra từ “bẫy nghĩa” khác tiếng Việt hiện đại.'],
    ['dict', '典', 'Tra cứu từ', 'Tìm theo chữ Hán, pinyin không dấu, nghĩa tiếng Việt hoặc âm Hán Việt. Có phân tích từng chữ.'],
    ['pinyin', '拼', 'Gõ pinyin có dấu', 'Chuyển ni3hao3 thành nǐhǎo và tra pinyin cho đoạn chữ Hán.'],
    ['measure', '量', 'Đấu trường lượng từ', '10 câu chọn đúng lượng từ cho danh từ, tính điểm như một bài kiểm tra.'],
  ];
  render(`<div class="page-head"><div><span class="eyebrow">Công cụ</span><h1>Bàn học</h1><p class="lead">Những công cụ được thiết kế riêng cho đặc thù tiếng Trung và người học Việt Nam.</p></div></div>
    <div class="grid g3 rot">${tools.map(t => `<a class="card feature" href="#/tools/${t[0]}"><span class="feature-ic">${t[1]}</span><h3>${t[2]}</h3><p>${t[3]}</p><span class="go">Mở công cụ →</span></a>`).join('')}</div>`);
}
function viewTool(name) {
  ({ tone: viewTone, hanviet: startHanViet, dict: viewDict, pinyin: viewPinyin, measure: startMeasure }[name] || viewNotFound)();
}
const toolHead = (eyebrow, title, lead) => `<a href="#/tools" class="muted" style="text-decoration:none">← Công cụ</a><div class="page-head mt"><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p class="lead">${lead}</p></div></div>`;

/* ---------- Luyện thanh điệu ---------- */
let TT = null;
function viewTone() {
  TT = TT || { lv: 2, streak: 0, best: 0, right: 0, total: 0 };
  VIEW = 'tone';
  newToneWord();
}
function newToneWord() {
  const pool = VOCAB.filter(w => w.hsk <= TT.lv && [...w.hz].length <= 3);
  let w = rand(pool);
  if (TT.word && pool.length > 1) while (w.hz === TT.word.hz) w = rand(pool);
  TT.word = w; TT.picks = w.py.split(' ').map(() => 0); TT.checked = false;
  drawTone();
  setTimeout(() => speak(w.hz, 0.75), 300);
}
function drawTone() {
  const w = TT.word, syls = w.py.split(' ');
  const voiceWarn = canSpeak() ? '' : `<div class="falsefriend" style="margin-bottom:18px">Máy chưa có giọng đọc tiếng Trung, nên bạn sẽ luyện bằng cách nhìn pinyin không dấu. Cài giọng “Chinese (zh-CN)” trong cài đặt giọng nói của hệ điều hành để nghe được.</div>`;
  render(`${toolHead('Phát âm', 'Luyện nghe thanh điệu', 'Nghe từ, chọn thanh 1–4 hoặc thanh nhẹ (·) cho từng âm tiết rồi kiểm tra.')}
    ${voiceWarn}
    <div class="row" style="margin-bottom:16px"><div class="tabs">${[1, 2, 3, 6].map(l => `<button data-action="tone-lv" data-lv="${l}" class="${TT.lv === l ? 'on' : ''}">${l === 6 ? 'Tất cả' : 'Đến HSK ' + l}</button>`).join('')}</div><span class="spacer"></span>
      <span class="chip">Chuỗi đúng: ${TT.streak}</span><span class="chip">Kỷ lục: ${TT.best}</span><span class="chip">${TT.right}/${TT.total}</span></div>
    <div class="card q-card" style="text-align:center">
      <button class="btn" data-speak="${esc(w.hz)}" style="font-size:1.1rem">🔊 Nghe lại</button>
      <div class="tone-pick">${syls.map((s, i) => {
        const tone = toneOf(s);
        return `<div class="syl"><span class="hz">${[...w.hz][i]}</span><b style="font-size:1.2rem">${TT.checked ? `<span class="pinyin t${tone}">${esc(s)}</span>` : esc(stripTone(s))}</b>
        <div class="syl-btns">${[1, 2, 3, 4, 5].map(t => {
          let cls = TT.picks[i] === t ? 'sel' : '';
          if (TT.checked) cls = t === tone ? 'right' : (TT.picks[i] === t ? 'wrong' : '');
          return `<button class="${cls}" data-action="tone-pick" data-i="${i}" data-t="${t}" ${TT.checked ? 'disabled' : ''} aria-label="Thanh ${t === 5 ? 'nhẹ' : t}">${t === 5 ? '·' : t}</button>`;
        }).join('')}</div></div>`;
      }).join('')}</div>
      ${TT.checked ? `<p style="margin-top:22px">${pyHTML(w.py)} · <span class="hv" style="font-size:1.1rem">${esc(w.hv)}</span> · ${esc(w.vi)}</p>` : ''}
      <div class="row" style="justify-content:center;margin-top:22px">
        ${TT.checked ? `<button class="btn" data-action="tone-next" id="toneNext">Từ tiếp theo →</button>` : `<button class="btn" data-action="tone-check" ${TT.picks.every(Boolean) ? '' : 'disabled'}>Kiểm tra</button><button class="btn ghost" data-action="tone-next">Bỏ qua</button>`}
      </div>
    </div>
    <div class="grid g4 rot mt-lg">${TONE_INFO.slice(0, 4).map(t => `<div class="card tone-card" style="padding:16px"><div class="row"><span class="tone-mark" style="font-size:2rem">${t.n}</span><svg class="tone-svg" style="height:46px" viewBox="0 0 100 86" preserveAspectRatio="none"><path d="${t.path}"/></svg></div><small class="muted">${t.name.split(' · ')[1]}</small></div>`).join('')}</div>`);
}
function toneCheck() {
  const syls = TT.word.py.split(' ');
  const ok = syls.every((s, i) => toneOf(s) === TT.picks[i]);
  TT.checked = true; TT.total++;
  if (ok) { TT.right++; TT.streak++; TT.best = Math.max(TT.best, TT.streak); study(5); toast('Chuẩn thanh! +5 XP'); }
  else TT.streak = 0;
  drawTone();
  speak(TT.word.hz, 0.75);
}

/* ---------- Tập viết ---------- */
let HW = null;
function loadHanziWriter() {
  if (window.HanziWriter) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'vendor/hanzi-writer.min.js';
    s.onload = res; s.onerror = () => rej(new Error('load'));
    document.head.appendChild(s);
  });
}
function viewWrite(ch) {
  const chars = uniq(VOCAB.filter(w => w.hsk <= 2).flatMap(w => [...w.hz]));
  const c = [...(ch || '')][0] || chars[dayIndex() % chars.length];
  const inf = CHAR_INFO[c];
  const words = VOCAB.filter(w => w.hz.includes(c)).slice(0, 6);
  render(`${toolHead('Chữ viết', 'Tập viết chữ Hán', 'Xem thứ tự nét trước, sau đó tự viết bằng chuột hoặc ngón tay. Viết sai quá 2 lần, nét gợi ý sẽ hiện ra.')}
    <div class="grid g2" style="align-items:start">
      <div class="card" style="text-align:center">
        <div class="writer-box" id="writer"><span class="muted" id="writerMsg">Đang tải dữ liệu nét chữ…</span></div>
        <div class="row" style="justify-content:center;margin-top:18px">
          <button class="btn ghost small" data-action="hw-animate">▶ Xem nét</button>
          <button class="btn small" data-action="hw-quiz">✍ Tự viết</button>
          <button class="btn ghost small" data-action="hw-outline">Ẩn/hiện mẫu</button>
          ${speakBtn(c)}
        </div>
        <p class="muted" id="hwStatus" style="font-size:.88rem;margin-bottom:0"></p>
      </div>
      <div class="card">
        <div class="row"><span class="hz" style="font-size:3.6rem;line-height:1;color:var(--c1)">${c}</span><div>${inf ? `<div class="pinyin t${toneOf(inf.py)}" style="font-size:1.3rem">${esc(inf.py)}</div><div class="hv">${esc(inf.hv)}</div>` : '<div class="muted">Chữ ngoài kho từ vựng</div>'}</div></div>
        <form class="row mt" data-action="hw-form"><input class="tool-input" style="flex:1;min-width:140px;font-family:var(--font-hz)" name="c" maxlength="4" placeholder="Chữ Hán, vd 爱" aria-label="Chữ cần tập"><button class="btn">Tập chữ này</button></form>
        ${words.length ? `<h3 class="mt">Từ chứa chữ <span class="hz">${c}</span></h3><div class="word-list mt">${words.map(w => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><span class="hz" style="font-size:1.3rem">${w.hz}</span>${pyHTML(w.py)}<span class="muted">${esc(w.vi)}</span></div>`).join('')}</div>` : ''}
        <h3 class="mt">Chọn nhanh (HSK 1–2)</h3><div class="pick-row mt">${chars.slice(0, 60).map(x => `<button class="${x === c ? 'on' : ''}" data-action="hw-pick" data-c="${x}">${x}</button>`).join('')}</div>
      </div>
    </div>`);
  const css = getComputedStyle(document.documentElement);
  loadHanziWriter().then(() => {
    if (!$('#writer')) return;
    $('#writer').innerHTML = '';
    HW = HanziWriter.create('writer', c, {
      width: 260, height: 260, padding: 14, showOutline: true, showCharacter: true,
      strokeColor: css.getPropertyValue('--text').trim() || '#222', radicalColor: css.getPropertyValue('--son').trim(),
      outlineColor: css.getPropertyValue('--line-2').trim(), drawingColor: css.getPropertyValue('--c1').trim(),
      highlightColor: css.getPropertyValue('--kim').trim(), strokeAnimationSpeed: 1.1, delayBetweenStrokes: 220,
      onLoadCharDataError: () => { $('#writer').innerHTML = '<span class="muted" style="padding:20px">Không có dữ liệu nét cho chữ này.</span>'; HW = null; },
    });
  }).catch(() => {
    if ($('#writer')) $('#writer').innerHTML = '<span class="muted" style="padding:20px">Cần kết nối mạng để tải dữ liệu nét chữ.</span>';
  });
}
let hwOutline = true;
function hwAction(a) {
  if (!HW) return toast('Dữ liệu nét chữ chưa sẵn sàng');
  const status = $('#hwStatus');
  if (a === 'animate') { HW.showCharacter(); HW.animateCharacter(); status.textContent = 'Quan sát thứ tự nét…'; }
  if (a === 'outline') { hwOutline = !hwOutline; hwOutline ? HW.showOutline() : HW.hideOutline(); }
  if (a === 'quiz') {
    status.textContent = 'Viết lần lượt từng nét vào ô.';
    HW.quiz({
      showHintAfterMisses: 2,
      onMistake: d => { status.textContent = `Nét ${d.strokeNum + 1} chưa đúng — thử lại.`; },
      onCorrectStroke: d => { status.textContent = `Đúng nét ${d.strokeNum + 1}/${d.strokeNum + 1 + d.strokesRemaining}`; },
      onComplete: d => { const ok = d.totalMistakes <= 2; status.textContent = ok ? `Hoàn thành! Chỉ ${d.totalMistakes} lỗi.` : `Hoàn thành với ${d.totalMistakes} lỗi — viết lại để thuần tay hơn.`; study(ok ? 8 : 4); toast(`+${ok ? 8 : 4} XP luyện viết`); },
    });
  }
}

/* ---------- Cầu nối Hán Việt ---------- */
function startHanViet() {
  const pool = VOCAB.filter(w => [...w.hz].length >= 2);
  const words = pick(pool, 10);
  runQuiz({
    title: 'Cầu nối Hán Việt', back: '#/tools', retry: '#/tools/hanviet',
    qs: words.map(w => {
      const same = norm(w.vi).includes(norm(w.hv));
      return {
        kind: 'Cầu nối Hán Việt', type: 'mcq', hzOpts: true, word: w.hz, speak: w.hz,
        html: `<div class="q-prompt">Từ Hán Việt này viết bằng chữ Hán nào?</div><div class="q-big" style="font-family:var(--font-display);font-style:italic;color:var(--kim)">${esc(w.hv)}</div>`,
        options: shuffle([w.hz, ...pick(pool.filter(x => x.hz !== w.hz && [...x.hz].length === [...w.hz].length), 3).map(x => x.hz)]), answer: w.hz,
        explain: `<span class="hz">${w.hz}</span> ${pyHTML(w.py)}`,
        after: () => `<div class="falsefriend">${same ? `<b>Từ đồng nghĩa trọn vẹn:</b> “${esc(w.hv)}” trong tiếng Việt cũng nghĩa là ${esc(w.vi)}. Bạn đã biết sẵn từ này!` : `<b>Cẩn thận bẫy nghĩa:</b> âm Hán Việt là “${esc(w.hv)}”, nhưng nghĩa thực tế là <b>${esc(w.vi)}</b>.`}</div>`,
      };
    }),
    onFinish: score => ({ stars: score === 1 ? 3 : score >= .8 ? 2 : score >= .6 ? 1 : 0, total: 3, msg: 'Âm Hán Việt là lợi thế lớn của người Việt khi học chữ Hán, khoảng 60% từ vựng tiếng Việt có gốc Hán.' }),
  });
}

/* ---------- Lượng từ ---------- */
function startMeasure() {
  const items = MEASURES.flatMap(m => m.items.map(it => ({ mw: m.mw, py: m.py, noun: it[0], vi: it[1], use: m.use })));
  const qs = pick(items, 10).map(it => ({
    kind: 'Chọn lượng từ', type: 'mcq', hzOpts: true, speak: `一${it.mw}${it.noun}`,
    html: `<div class="q-sentence" style="text-align:center">一 <span class="blank">？</span> ${it.noun}</div><div class="q-sub" style="text-align:center">một ${esc(it.vi)}</div>`,
    options: shuffle([it.mw, ...pick(MEASURES.filter(m => m.mw !== it.mw && !m.items.some(x => x[0] === it.noun)).map(m => m.mw), 3)]), answer: it.mw,
    explain: `<span class="hz">一${it.mw}${it.noun}</span> <span class="pinyin t${toneOf(it.py)}">${it.py}</span><div class="muted">${esc(it.use)}</div>`,
  }));
  runQuiz({
    title: 'Đấu trường lượng từ', qs, back: '#/tools', retry: '#/tools/measure',
    onFinish: score => ({ stars: score === 1 ? 3 : score >= .8 ? 2 : score >= .6 ? 1 : 0, total: 3, msg: score >= .8 ? 'Bạn đã dùng lượng từ rất tự nhiên!' : 'Xem lại bảng lượng từ trong Thư phòng nhé.' }),
  });
}

/* ---------- Tra cứu ---------- */
function searchVocab(q) {
  const raw = q.trim();
  if (!raw) return [];
  const n = norm(raw).replace(/[0-5\s]/g, '');
  return VOCAB.filter(w => w.hz.includes(raw) || [...raw].some(c => /[\u3400-\u9fff]/.test(c) && w.hz.includes(c))
    || (n && norm(stripTone(w.py)).replace(/\s/g, '').includes(n))
    || (n && norm(w.vi).replace(/\s/g, '').includes(n))
    || (n && norm(w.hv).replace(/\s/g, '').includes(n)))
    .sort((a, b) => (a.hz === raw ? -1 : 0) - (b.hz === raw ? -1 : 0) || a.hsk - b.hsk);
}
function viewDict() {
  render(`${toolHead('Tra cứu', 'Tra cứu từ', 'Gõ chữ Hán (学), pinyin không dấu (xuesheng), nghĩa tiếng Việt (học sinh) hoặc âm Hán Việt (học hiệu).')}
    <input class="tool-input" id="dictQ" placeholder="Tìm từ…" autocomplete="off" aria-label="Từ cần tra">
    <div id="dictRes" class="word-list mt"></div>`);
  const inp = $('#dictQ'), out = $('#dictRes');
  const run = () => {
    const res = searchVocab(inp.value);
    out.innerHTML = !inp.value.trim() ? `<div class="empty"><span class="hz">典</span>Kho có ${VOCAB.length} từ từ HSK 1 đến HSK 6.</div>`
      : res.length ? res.slice(0, 40).map(wordRow).join('') : `<div class="empty"><span class="hz">无</span>Không tìm thấy “${esc(inp.value)}”.</div>`;
  };
  inp.addEventListener('input', run);
  run(); inp.focus();
}
function wordModal(hz) {
  const w = VOCAB.find(x => x.hz === hz);
  if (!w) return;
  const related = VOCAB.filter(x => x.hz !== w.hz && [...w.hz].some(c => x.hz.includes(c))).slice(0, 8);
  const m = S.wordMemory[w.hz];
  openModal(`<span class="eyebrow">HSK ${w.hsk} · ${esc(TOPICS[w.topic].name)}</span>
    <div class="row mt"><span class="hz" style="font-size:4rem;line-height:1.1">${w.hz}</span><div><div style="font-size:1.4rem">${pyHTML(w.py)}</div><div class="hv">${esc(w.hv)}</div></div></div>
    <p style="font-size:1.15rem;font-weight:600">${esc(w.vi)}</p>
    ${charSplitHTML(w)}
    <div class="row mt">${speakBtn(w.hz)}${starBtn(w.hz)}<a class="btn small ghost" href="#/tools/write/${encodeURIComponent(w.hz[0])}">✍ Tập viết</a><span class="muted" style="font-size:.85rem">${m ? `Hộp ${m.box + 1} · ôn lại ${m.due <= today() ? 'hôm nay' : m.due.split('-').reverse().join('/')}` : 'Chưa học'}</span></div>
    ${related.length ? `<h3 class="mt">Họ chữ liên quan</h3><div class="row mt">${related.map(r => `<button class="btn small ghost" data-action="word" data-hz="${esc(r.hz)}"><span class="hz">${r.hz}</span> ${esc(r.vi)}</button>`).join('')}</div>` : ''}`);
}

/* ---------- Pinyin ---------- */
function viewPinyin() {
  render(`${toolHead('Pinyin', 'Gõ pinyin có dấu', 'Gõ số 1–4 sau âm tiết (5 hoặc 0 = thanh nhẹ). Dùng v hoặc u: cho ü. Ví dụ: wo3 xue2 xi2 han4 yu3.')}
    <div class="grid g2" style="align-items:start">
      <div class="card"><h3>Số → dấu</h3><textarea class="tool-input mt" id="pyIn" placeholder="ni3 hao3, lv4 se4">ni3 hao3, wo3 shi4 xue2 sheng</textarea>
        <div class="output mt" id="pyOut"></div><div class="row mt"><button class="btn small ghost" data-action="copy-py">Sao chép</button></div></div>
      <div class="card"><h3>Chữ Hán → pinyin & Hán Việt</h3><textarea class="tool-input mt hz" id="hzIn" placeholder="我爱学习汉语">学生喜欢学习汉语</textarea>
        <div class="char-split mt" id="hzOut"></div><p class="muted" style="font-size:.82rem">Tra theo kho từ vựng của HánFlash; chữ ngoài kho hiển thị dấu “?”.</p></div>
    </div>`);
  const pyIn = $('#pyIn'), hzIn = $('#hzIn');
  const runPy = () => {
    const out = numToMark(pyIn.value);
    $('#pyOut').innerHTML = esc(out).replace(/[^\s,.;!?，。]+/g, s => `<span class="t${toneOf(s)}">${s}</span>`) || '<span class="muted">Kết quả hiện ở đây</span>';
    $('#pyOut').dataset.plain = out;
  };
  const runHz = () => {
    $('#hzOut').innerHTML = [...hzIn.value].filter(c => /[\u3400-\u9fff]/.test(c)).map(c => {
      const inf = CHAR_INFO[c];
      return `<div><span class="hz">${c}</span><small class="pinyin ${inf ? 't' + toneOf(inf.py) : ''}">${inf ? esc(inf.py) : '?'}</small><small style="font-family:var(--font-display);font-style:italic;color:var(--kim)">${inf ? esc(inf.hv) : ''}</small></div>`;
    }).join('') || '<span class="muted">Nhập chữ Hán để xem</span>';
  };
  pyIn.addEventListener('input', runPy); hzIn.addEventListener('input', runHz);
  runPy(); runHz();
}

/* =========================================================
   CÀI ĐẶT
   ========================================================= */
function viewSettings() {
  const st = S.settings;
  const seg = (key, opts) => `<div class="tabs">${opts.map(([v, l]) => `<button data-action="set" data-k="${key}" data-v="${v}" class="${String(st[key]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  render(`<div class="page-head"><div><span class="eyebrow">Cài đặt</span><h1>Tùy chỉnh không gian học</h1><p class="lead">Mọi thiết lập và tiến độ được lưu trên trình duyệt của bạn, không cần tài khoản.</p></div></div>
    <div class="card">
      <div class="setting"><div><b>Màu chủ đạo</b><p>Ba màu Mực tàu · Son đỏ · Vàng kim luân phiên dẫn dắt giao diện. Hôm nay đến lượt: <b>${LEAD_NAMES[leadToday()]}</b>.</p></div>
        <div class="swatches"><button class="swatch auto ${st.lead === 'auto' ? 'on' : ''}" data-action="set" data-k="lead" data-v="auto" title="Tự luân phiên theo ngày" aria-label="Tự luân phiên theo ngày"></button>
        ${LEADS.map(l => `<button class="swatch ${st.lead === l ? 'on' : ''}" style="background:var(--${l})" data-action="set" data-k="lead" data-v="${l}" title="${LEAD_NAMES[l]}" aria-label="${LEAD_NAMES[l]}"></button>`).join('')}</div></div>
      <div class="setting"><div><b>Giao diện</b><p>Sáng như giấy dó, tối như mực tàu.</p></div>${seg('theme', [['light', 'Sáng'], ['dark', 'Tối'], ['system', 'Theo máy']])}</div>
      <div class="setting"><div><b>Giọng đọc tiếng Trung</b><p>${zhVoice() ? `Giọng thiết bị: <b>${esc(zhVoice().name)}</b>` : cloudTtsReady() ? 'Đang dùng: <b>Giọng Phổ thông trực tuyến dự phòng</b> (vì thiết bị chưa cài gói zh-CN)' : '<span style="color:var(--bad)">Chưa có giọng zh-CN trên thiết bị và đã tắt giọng dự phòng.</span>'}</p></div>
        <div class="row" style="flex-wrap:wrap;gap:8px">
          ${zhVoices().length > 1 ? `<select class="tool-input" id="voiceSelect" aria-label="Chọn giọng đọc" style="width:auto;max-width:240px;padding:6px 10px">${zhVoices().map(v => `<option value="${esc(v.voiceURI)}" ${zhVoice() && zhVoice().voiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>` : ''}
          <button class="btn ghost small" type="button" data-speak="你好！我们开始学习吧。">🔊 Nghe thử</button>
          <button class="btn ghost small" type="button" data-action="voice-help">Mẹo giọng AI trên máy</button>
        </div></div>
      <div class="setting"><div><b>Giọng trực tuyến dự phòng</b><p>Tự động phát giọng chuẩn qua mạng khi máy tính hoặc trình duyệt Zalo/Messenger thiếu gói tiếng Trung.</p></div>${seg('cloudTts', [[true, 'Bật'], [false, 'Tắt']])}</div>
      <div class="setting"><div><b>Tốc độ phát âm mặc định</b><p>Trong bài học luôn có thêm nút 🐢 để nghe chậm từng chữ (0.52×).</p></div>${seg('rate', [[0.68, 'Chậm'], [0.82, 'Vừa'], [1, 'Tự nhiên']])}</div>
      <div class="setting"><div><b>Tự qua câu khi trả lời đúng</b><p>Trắc nghiệm chọn đúng sẽ tự chuyển sau 0.7 giây; chọn sai luôn dừng lại để bạn xem giải thích.</p></div>${seg('autoNext', [[true, 'Bật'], [false, 'Tắt']])}</div>
      <div class="setting"><div><b>Cỡ chữ</b></div>${seg('size', [['sm', 'Nhỏ'], ['md', 'Vừa'], ['lg', 'Lớn']])}</div>
      <div class="setting"><div><b>Pinyin trong ví dụ ngữ pháp</b></div>${seg('pinyin', [[true, 'Hiện'], [false, 'Ẩn']])}</div>
      <div class="setting"><div><b>Tự ẩn Pinyin cho từ gần thuộc (Cai Pinyin)</b><p>Từ đạt cấp nhớ 3 trở lên sẽ tự ẩn Pinyin khi luyện tập (chạm để hiện) giúp nhớ mặt chữ Hán thật.</p></div>${seg('fadePinyin', [[true, 'Bật'], [false, 'Tắt']])}</div>
      <div class="setting"><div><b>Âm Hán Việt ở mặt trước thẻ</b><p>Tắt nếu muốn tự nhớ âm Hán Việt.</p></div>${seg('hanviet', [[true, 'Hiện'], [false, 'Ẩn']])}</div>
      <div class="setting"><div><b>Mục tiêu mỗi ngày</b><p>Số XP cần đạt để giữ lửa chuỗi ngày học. Một bài kiểm tra khoảng 60–120 XP.</p></div>${seg('goal', [[30, '30 XP'], [60, '60 XP'], [100, '100 XP'], [150, '150 XP']])}</div>
      <div class="setting"><div><b>Tô màu pinyin theo thanh điệu</b><p><span class="t1">ā</span> <span class="t2">á</span> <span class="t3">ǎ</span> <span class="t4">à</span> <span class="t5">a</span></p></div>${seg('toneColor', [[true, 'Bật'], [false, 'Tắt']])}</div>
    </div>
    ${window.HF_SYNC ? window.HF_SYNC.settingsHTML() : ''}
    <div class="card section"><h3>Dữ liệu học tập</h3><p class="muted">${S.xp} XP · ${Object.keys(S.wordMemory).length} từ đã học · ${Object.keys(S.charMemory || {}).length} chữ đã tập viết · ${(S.saga && S.saga.pos && S.saga.pos[S.saga.std || 'hsk3'] && S.saga.pos[S.saga.std || 'hsk3'].m) || 0} màn Hành trình · ${Object.keys(S.grammarStars).length} bài ngữ pháp</p>
      <div class="row"><button class="btn ghost" data-action="export">Xuất tiến độ (.json)</button><label class="btn ghost" style="cursor:pointer">Nhập tiến độ<input type="file" accept="application/json" id="importFile" hidden></label><span class="spacer"></span><button class="btn ghost" style="color:var(--bad);border-color:var(--bad)" data-action="reset">Xóa toàn bộ tiến độ</button></div></div>`);
  $('#importFile').addEventListener('change', e => {
    const f = e.target.files[0];
    if (!f) return;
    f.text().then(t => {
      const d = JSON.parse(t);
      if (!d || d.v !== 1) throw new Error('bad');
      S = { ...DEFAULT(), ...d, settings: { ...DEFAULT().settings, ...(d.settings || {}) } };
      save(); applySettings(); renderRailFoot(); toast('Đã nhập tiến độ'); router();
    }).catch(() => toast('File không hợp lệ'));
  });
  const vs = $('#voiceSelect');
  if (vs) vs.addEventListener('change', () => { S.settings.voiceURI = vs.value; save(); speak('你好'); viewSettings(); });
}

/* =========================================================
   SỰ KIỆN
   ========================================================= */
const ACTIONS = {
  'close-modal': closeModal,
  'voice-help': openVoiceHelp,
  'soon-lang': el => toast(`${el.dataset.lang || 'Ngôn ngữ này'} hiện chưa sẵn sàng — đang hoàn thiện lộ trình mới`),
  welcome: openWelcome,
  'pick-goal': el => {
    S.settings.goal = +el.dataset.g; save(); renderRailFoot();
    $$('#goalGrid .diff').forEach(b => b.classList.toggle('on', b === el));
  },
  onboard: el => { closeModal(); if (location.hash === el.dataset.go) router(); else location.hash = el.dataset.go; },
  locked: () => toast('Hoàn thành bài trước để mở khóa'),
  star: el => {
    const hz = el.dataset.hz;
    if (S.starred[hz]) delete S.starred[hz]; else S.starred[hz] = true;
    save();
    $$(`[data-action="star"][data-hz="${CSS.escape(hz)}"]`).forEach(b => b.classList.toggle('on', !!S.starred[hz]));
    toast(S.starred[hz] ? 'Đã lưu vào sổ tay' : 'Đã bỏ khỏi sổ tay');
  },
  word: el => wordModal(el.dataset.hz),
  'save-srs': el => {
    const hz = el.dataset.hz;
    if (!hz) return;
    if (typeof remember === 'function') remember(hz, 'again');
    if (window.JOURNEY_APP && JOURNEY_APP.learned) JOURNEY_APP.learned(hz);
    if (el.dataset.vid && window.HF_PROGRESS_METRICS) window.HF_PROGRESS_METRICS.tagVideoWord(hz, el.dataset.vid);
    else if (window.HF_PROGRESS_METRICS && typeof window.HF_ACTIVE_VIDEO_LESSON === 'function' && window.HF_ACTIVE_VIDEO_LESSON()) {
      window.HF_PROGRESS_METRICS.tagVideoWord(hz, window.HF_ACTIVE_VIDEO_LESSON());
    }
    if (typeof ensureWord === 'function') ensureWord(hz);
    if (typeof updateBadge === 'function') updateBadge();
    save();
    el.outerHTML = `<span class="chip" style="color:var(--ok);font-weight:800">✓ Đã lưu SRS</span>`;
    toast(`Đã lưu “${hz}” vào Kho Ôn tập SRS!`);
  },
  radical: el => radicalModal(+el.dataset.i),
  'toggle-pinyin': () => { S.settings.pinyin = !S.settings.pinyin; save(); router(); },
  answer: el => answerMCQ(+el.dataset.i),
  next: nextQ,
  tok: el => tokPick(+el.dataset.j),
  untok: el => tokUnpick(+el.dataset.pos),
  'tok-clear': () => { if (QZ.answered) return; QZ.picked = []; $$('.token-bank .token').forEach(b => b.classList.remove('used')); drawOrder(QZ.qs[QZ.i]); },
  'tok-check': tokCheck,
  flip: flFlip,
  'fl-prev': () => flMove(-1),
  'fl-next': () => flMove(1),
  'rv-flip': rvFlip,
  rv: el => rvRate(el.dataset.r),
  'rv-pick': el => rvActivePick(+el.dataset.i),
  'rv-next': rvActiveNext,
  'opt-mode': el => {
    setOptMode(el.dataset.m);
    if (VIEW === 'review' && RV) drawReview();
    else if (typeof window.HF_PLAY_REDRAW === 'function') window.HF_PLAY_REDRAW();
  },
  'dict-mode': el => {
    const targetId = el.dataset.target;
    const inp = targetId ? document.getElementById(targetId) : null;
    const prevVal = inp ? inp.value : '';
    setDictMode(el.dataset.m);
    if (VIEW === 'review' && RV) { RV.typed = prevVal; drawReview(); }
    else if (typeof window.HF_PLAY_REDRAW === 'function') { window.HF_PLAY_REDRAW(prevVal); }
    const nextInp = targetId ? document.getElementById(targetId) : null;
    if (nextInp) { nextInp.focus(); const len = nextInp.value.length; nextInp.setSelectionRange(len, len); }
  },
  'py-tone': el => { const inp = document.getElementById(el.dataset.target); applyToneToInput(inp, +el.dataset.t); },
  'py-char': el => { const inp = document.getElementById(el.dataset.target); insertCharToInput(inp, el.dataset.ch); },
  'py-back': el => {
    const inp = document.getElementById(el.dataset.target);
    if (!inp || inp.disabled) return;
    const s = inp.selectionStart != null ? inp.selectionStart : inp.value.length;
    const e = inp.selectionEnd != null ? inp.selectionEnd : inp.value.length;
    if (s !== e) { inp.value = inp.value.slice(0, s) + inp.value.slice(e); inp.setSelectionRange(s, s); }
    else if (s > 0) { inp.value = inp.value.slice(0, s - 1) + inp.value.slice(s); inp.setSelectionRange(s - 1, s - 1); }
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.focus();
  },
  'py-vowel': el => {
    const targetId = el.dataset.target;
    const inp = targetId ? document.getElementById(targetId) : null;
    const prevVal = inp ? inp.value : '';
    PY_KBD_VOWEL = el.dataset.v || 'a';
    if (VIEW === 'review' && RV) { RV.typed = prevVal; drawReview(); }
    else if (typeof window.HF_PLAY_REDRAW === 'function') { window.HF_PLAY_REDRAW(prevVal); }
    const nextInp = targetId ? document.getElementById(targetId) : null;
    if (nextInp) { nextInp.focus(); const len = nextInp.value.length; nextInp.setSelectionRange(len, len); }
  },
  'expand-dw': el => {
    const dw = el.closest('.hf-dw');
    if (!dw) return;
    dw.classList.remove('compact');
    const sc = dw.querySelector('.hf-dw-scroll');
    if (sc) sc.hidden = false;
    el.remove();
  },
  'reveal-py': el => {
    const py = el.dataset.py || '', sandhi = el.dataset.sandhi || '';
    const box = document.createElement('div');
    box.innerHTML = `<div class="hf-twin-py">${pyHTML(py)}</div>${sandhi ? `<div class="hf-twin-sandhi" title="Cách đọc thực tế sau biến điệu">đọc: <b>${esc(sandhi)}</b></div>` : ''}`;
    el.replaceWith(...box.childNodes);
  },
  'tone-lv': el => { TT.lv = +el.dataset.lv; newToneWord(); },
  'tone-pick': el => { TT.picks[+el.dataset.i] = +el.dataset.t; drawTone(); },
  'tone-check': toneCheck,
  'tone-next': newToneWord,
  'hw-animate': () => hwAction('animate'),
  'hw-quiz': () => hwAction('quiz'),
  'hw-outline': () => hwAction('outline'),
  'hw-pick': el => { location.hash = `#/tools/write/${encodeURIComponent(el.dataset.c)}`; },
  'copy-py': () => { navigator.clipboard?.writeText($('#pyOut').dataset.plain || '').then(() => toast('Đã sao chép'), () => toast('Không sao chép được')); },
  set: el => {
    const k = el.dataset.k; let v = el.dataset.v;
    if (v === 'true') v = true; else if (v === 'false') v = false;
    else if (k === 'goal' || k === 'rate') v = +v;
    S.settings[k] = v; save(); applySettings(); viewSettings();
  },
  export: () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `hanflash-tien-do-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  reset: () => {
    if (!confirm('Xóa toàn bộ XP, sao, lịch ôn tập và sổ tay? Thao tác này không hoàn tác được.')) return;
    const settings = S.settings; S = DEFAULT(); S.settings = settings; save(); renderRailFoot(); toast('Đã xóa tiến độ'); router();
  },
};
document.addEventListener('click', e => {
  if (rvAutoTimer && e.target.closest('.hf-dict-panel, [data-speak], [data-speak-slow]')) { clearTimeout(rvAutoTimer); rvAutoTimer = null; }
  const spSlow = e.target.closest('[data-speak-slow]');
  if (spSlow) { e.preventDefault(); e.stopPropagation(); speak(spSlow.dataset.speakSlow, 0.52); return; }
  const sp = e.target.closest('[data-speak]');
  if (sp) { e.preventDefault(); e.stopPropagation(); speak(sp.dataset.speak); return; }
  const el = e.target.closest('[data-action]');
  if (el && el.dataset.action === 'retry') { if (location.hash === el.getAttribute('href')) { e.preventDefault(); router(); } return; }
  if (!el || !ACTIONS[el.dataset.action]) return;
  if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.dataset.action === 'flip' || el.dataset.action === 'rv-flip' || el.classList.contains('modal-back')) e.preventDefault();
  ACTIONS[el.dataset.action](el, e);
});
document.addEventListener('submit', e => {
  if (e.target.dataset.action === 'hw-form') {
    e.preventDefault();
    const c = [...new FormData(e.target).get('c').trim()].find(x => /[\u3400-\u9fff]/.test(x));
    if (c) location.hash = `#/tools/write/${encodeURIComponent(c)}`; else toast('Hãy nhập một chữ Hán');
  } else if (e.target.dataset.action === 'rv-dict') {
    e.preventDefault();
    rvActiveDict(new FormData(e.target).get('py'));
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#modal').hidden) return closeModal();
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (VIEW === 'quiz' && QZ) {
    const q = QZ.qs[QZ.i];
    if (!QZ.answered && q.type === 'mcq' && /^[1-4]$/.test(e.key) && +e.key <= q.options.length) { e.preventDefault(); answerMCQ(+e.key - 1); }
    else if (e.key === 'Enter') {
      if (QZ.answered) { e.preventDefault(); nextQ(); }
      else if (q.type === 'order') { e.preventDefault(); tokCheck(); }
    }
  } else if (VIEW === 'flash' && FL) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flFlip(); }
    else if (e.key === 'ArrowRight') flMove(1);
    else if (e.key === 'ArrowLeft') flMove(-1);
    else if (e.key.toLowerCase() === 's') speak(FL.d.words[FL.i].hz);
  } else if (VIEW === 'review' && RV && RV.queue.length) {
    if (RV.mode === 'flash') {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!RV.flipped) rvFlip(); }
      else if (RV.flipped && ['1', '2', '3'].includes(e.key)) rvRate(['again', 'hard', 'good'][+e.key - 1]);
      else if (e.key.toLowerCase() === 's') speak(RV.queue[0].hz);
      else if (e.key.toLowerCase() === 't') speak(RV.queue[0].hz, 0.52);
    } else {
      const answered = RV.picked != null || !!RV.checked;
      if (!answered && RV.queue[0].kind !== 'dict' && /^[1-4]$/.test(e.key) && RV.opts && +e.key <= RV.opts.length) { e.preventDefault(); rvActivePick(+e.key - 1); }
      else if (answered && e.key === 'Enter') { e.preventDefault(); rvActiveNext(); }
      else if (e.key.toLowerCase() === 's') speak(RV.queue[0].w.hz);
      else if (e.key.toLowerCase() === 't') speak(RV.queue[0].w.hz, 0.52);
    }
  } else if (VIEW === 'tone' && TT) {
    if (e.key === 'Enter') { e.preventDefault(); TT.checked ? newToneWord() : (TT.picks.every(Boolean) && toneCheck()); }
  }
});
window.addEventListener('hashchange', router);

/* ---------- 5 sự kiện phễu ẩn danh (Hướng A) + Banner WebView di động ---------- */
(function initFunnelTracker() {
  const FUNNEL_KEY = 'hanflash_funnel_v1';
  const ALLOWED = new Set(['app_open', 'onboarding_pick', 'video_open', 'dictation_complete', 'return_24h']);
  let sessionOpened = false;

  function loadStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(FUNNEL_KEY) || 'null');
      if (raw && typeof raw === 'object' && raw.anonId) return raw;
    } catch {}
    const rnd = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    return { anonId: 'hf_' + rnd, firstSeenAt: Date.now(), lastReturnDay: '', counts: {}, recent: [] };
  }
  function saveStore(st) {
    try { localStorage.setItem(FUNNEL_KEY, JSON.stringify(st)); } catch {}
  }
  function mirrorRemote(payload) {
    try {
      const cfg = window.HF_AI_CONFIG || {};
      if (cfg.funnelEndpoint && /^https?:\/\//i.test(cfg.funnelEndpoint)) {
        const body = JSON.stringify(payload);
        if (navigator.sendBeacon) {
          navigator.sendBeacon(cfg.funnelEndpoint, new Blob([body], { type: 'application/json' }));
        } else {
          fetch(cfg.funnelEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
        }
        return;
      }
      if (cfg.funnelEnabled && cfg.supabase && cfg.supabase.url && cfg.supabase.anonKey) {
        const table = cfg.funnelTable || 'funnel_events';
        const url = String(cfg.supabase.url).replace(/\/+$/, '') + '/rest/v1/' + table;
        fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: cfg.supabase.anonKey,
            Authorization: 'Bearer ' + cfg.supabase.anonKey,
            Prefer: 'return=minimal',
          },
          body: JSON.stringify(payload),
          keepalive: true,
        }).catch(() => {});
      }
    } catch {}
  }

  window.HF_TRACK = function HF_TRACK(event, meta) {
    if (!ALLOWED.has(event)) return;
    if (event === 'app_open') {
      if (sessionOpened) return;
      sessionOpened = true;
    }
    const st = loadStore();
    const now = Date.now();
    st.counts[event] = (st.counts[event] || 0) + 1;
    const entry = { e: event, at: now, ...(meta && typeof meta === 'object' ? { m: meta } : {}) };
    st.recent = [...(Array.isArray(st.recent) ? st.recent : []).slice(-19), entry];
    saveStore(st);
    mirrorRemote({ anon_id: st.anonId, event, meta: meta || {}, ts: now });

    // Tự động ghi nhận return_24h một lần mỗi ngày khi người dùng quay lại sau >= 24h kể từ lần đầu
    if (event === 'app_open' && st.firstSeenAt && (now - st.firstSeenAt) >= 86400e3) {
      const day = today();
      if (st.lastReturnDay !== day) {
        st.lastReturnDay = day;
        st.counts.return_24h = (st.counts.return_24h || 0) + 1;
        st.recent = [...st.recent.slice(-19), { e: 'return_24h', at: now, m: { day } }];
        saveStore(st);
        mirrorRemote({ anon_id: st.anonId, event: 'return_24h', meta: { day }, ts: now });
      }
    }
  };
})();

function initWebViewBanner() {
  try {
    const ua = navigator.userAgent || '';
    const isWV = /Zalo|FBAN|FBAV|FB_IAB|Messenger|MicroMessenger|TikTok|Bytedance|musical_ly|Instagram|Line\//i.test(ua);
    if (!isWV || sessionStorage.getItem('hf_wv_dismissed')) return;
    if (document.getElementById('hfWvBanner')) return;
    const bar = document.createElement('div');
    bar.id = 'hfWvBanner';
    bar.className = 'hf-wv-banner';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Thông báo trình duyệt');
    bar.innerHTML = `<span>Bạn đang mở trong trình duyệt ứng dụng — bấm <b>⋯ → Mở bằng Safari / Chrome</b> để không mất tiến độ và bật micro.</span>
      <button type="button" class="hf-wv-close" aria-label="Đóng thông báo">✕</button>`;
    bar.querySelector('.hf-wv-close').addEventListener('click', () => {
      try { sessionStorage.setItem('hf_wv_dismissed', '1'); } catch {}
      bar.remove();
    });
    document.body.insertBefore(bar, document.body.firstChild);
  } catch {}
}

/* ---------- Khởi động (gọi từ learn.js sau khi nạp dữ liệu) ---------- */
function bootApp() {
  initWebViewBanner();
  applySettings();
  renderRailFoot();
  router();
  if (window.HF_TRACK) window.HF_TRACK('app_open');
}

/* Ứng dụng cài được & dùng ngoại tuyến (chỉ khi chạy qua http/https) */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
