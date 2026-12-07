'use strict';
/* =========================================================
   Flash core — bộ máy dùng chung cho NhậtFlash & HànFlash
   Mỗi ngôn ngữ khai báo window.LANG (dữ liệu + cấu hình) trước file này,
   rồi nạp features.js (học liệu, công cụ riêng) và gọi boot().
   ========================================================= */
const L = window.LANG;

/* ---------- Tiện ích ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const uniq = a => [...new Set(a)];
const rand = a => a[Math.floor(Math.random() * a.length)];
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
const isHan = c => /[㐀-鿿]/.test(c);

const pad = n => String(n).padStart(2, '0');
const fmtDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => fmtDate(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return fmtDate(d); };
const dayIndex = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };

/* ---------- Dữ liệu chuẩn hóa ---------- */
const VOCAB = L.vocab.map((w, i) => ({ id: i, ...w }));
const GRAMMAR = L.grammar;
const LEVELS = L.levels;
const TOPICS = L.topics;
const lvName = id => (LEVELS.find(l => l.id === id) || {}).name || '';

/* ---------- Trạng thái ---------- */
const DEFAULT = () => ({
  v: 1, xp: 0, streak: 0, lastPlayed: '', studyDays: [], grammarStars: {}, vocabStars: {}, placementPasses: {},
  wordMemory: {}, starred: {}, totalCorrect: 0, totalAttempts: 0, dailyXp: 0, dailyDate: '', onboarded: false,
  settings: { theme: 'system', lead: 'auto', size: 'md', reading: true, hanviet: true, goal: 60 },
});
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(L.key));
    if (s && s.v === 1) return { ...DEFAULT(), ...s, settings: { ...DEFAULT().settings, ...(s.settings || {}) } };
  } catch (e) { /* dữ liệu hỏng → mặc định */ }
  return DEFAULT();
}
let S = load();
const save = () => { try { localStorage.setItem(L.key, JSON.stringify(S)); } catch (e) { toast('Không lưu được tiến độ trên trình duyệt này'); } };

const LEADS = ['muc', 'son', 'kim'];
const leadToday = () => LEADS[dayIndex() % 3];
function applySettings() {
  const r = document.documentElement, st = S.settings;
  const dark = st.theme === 'dark' || (st.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  r.dataset.theme = dark ? 'dark' : 'light';
  r.dataset.lead = st.lead === 'auto' ? leadToday() : st.lead;
  r.dataset.size = st.size;
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applySettings);

/* ---------- XP, chuỗi ngày, cây ---------- */
const dailyGoal = () => +S.settings.goal || 60;
const STAGE_XP = [0, 150, 400, 800, 1400, 2200];
const STAGES = L.tree.stages.map((n, i) => [STAGE_XP[i], n]);
const stageOf = xp => STAGES.reduce((acc, s, i) => (xp >= s[0] ? i : acc), 0);
function currentStreak() {
  if (!S.lastPlayed) return 0;
  const t = today();
  return (S.lastPlayed === t || S.lastPlayed === addDays(t, -1)) ? S.streak : 0;
}
const dailyXp = () => (S.dailyDate === today() ? S.dailyXp : 0);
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
  if (stageOf(S.xp) > before) setTimeout(() => toast(`🌸 ${L.tree.name} đã lên chặng “${STAGES[stageOf(S.xp)][1]}”!`), 600);
}

/* Cây ra hoa: thân mọc cao theo XP, cành và hoa nở theo chặng */
function treeSVG(xp) {
  const st = stageOf(xp), bloom = L.tree.bloom;
  let g = `<ellipse cx="75" cy="178" rx="52" ry="7" fill="var(--line)"/>`;
  if (xp === 0) {
    g += `<path d="M75 176 q-2 -14 0 -20" stroke="var(--c3)" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M75 160 q12 -10 22 -4 q-12 8 -22 4z" fill="var(--c3)"/><ellipse cx="75" cy="176" rx="9" ry="5" fill="var(--kim)"/>`;
    return `<svg class="bamboo-svg" viewBox="0 0 150 190" aria-hidden="true">${g}</svg>`;
  }
  const h = Math.min(120, 30 + xp / 12);
  const top = 176 - h;
  g += `<path d="M75 176 C73 ${176 - h * .4} 79 ${176 - h * .7} 75 ${top}" stroke="var(--text)" stroke-opacity=".75" stroke-width="${6 + st}" fill="none" stroke-linecap="round"/>`;
  const branches = [[75, top + h * .55, 40, top + h * .25], [75, top + h * .45, 112, top + h * .18], [75, top + h * .25, 50, top - 4], [75, top + h * .2, 104, top - 6], [75, top + 6, 75, top - 18], [75, top + h * .7, 30, top + h * .5], [75, top + h * .68, 122, top + h * .48]];
  const nb = Math.min(branches.length, st >= 1 ? 1 + st : 0);
  const ends = [];
  branches.slice(0, nb).forEach(([x1, y1, x2, y2]) => {
    g += `<path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 6} ${x2} ${y2}" stroke="var(--text)" stroke-opacity=".7" stroke-width="${2 + st * .5}" fill="none" stroke-linecap="round"/>`;
    ends.push([x2, y2], [(x1 + x2) / 2, (y1 + y2) / 2 - 4]);
  });
  if (st >= 2) {
    const n = Math.min(ends.length, (st - 1) * 3);
    ends.slice(0, n).forEach(([x, y], i) => {
      const r = 5 + (i % 3);
      g += `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<circle r="${r * .55}" cx="${Math.cos(a * Math.PI / 180) * r * .6}" cy="${Math.sin(a * Math.PI / 180) * r * .6}" fill="${bloom}" opacity=".9"/>`).join('')}<circle r="${r * .3}" fill="var(--kim)"/></g>`;
    });
  } else if (st === 1) {
    ends.forEach(([x, y]) => { g += `<path d="M${x} ${y} q8 -8 16 -3 q-8 6 -16 3z" fill="var(--c3)"/>`; });
  }
  return `<svg class="bamboo-svg" viewBox="0 0 150 190" aria-hidden="true">${g}</svg>`;
}

/* ---------- Phát âm ---------- */
let VOICES = [];
const loadVoices = () => { VOICES = speechSynthesis.getVoices(); };
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
const langVoice = () => VOICES.find(v => v.lang && v.lang.replace('_', '-').toLowerCase() === L.speech.toLowerCase()) || VOICES.find(v => L.voiceRe.test(v.lang));
const canSpeak = () => 'speechSynthesis' in window && !!langVoice();
function speak(text, rate = 0.85) {
  if (!('speechSynthesis' in window)) return toast('Trình duyệt không hỗ trợ phát âm');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = L.speech; u.rate = rate;
  const v = langVoice();
  if (v) u.voice = v;
  else if (!speak.warned) { speak.warned = true; toast(`Máy chưa có giọng đọc ${L.langName} — hãy cài thêm giọng ${L.speech} trong hệ điều hành`); }
  speechSynthesis.speak(u);
}
const speakBtn = (text, label = 'Nghe phát âm') => `<button class="icon-btn" data-speak="${esc(text)}" aria-label="${label}" title="${label}">🔊</button>`;
const starBtn = w => `<button class="icon-btn ${S.starred[w] ? 'on' : ''}" data-action="star" data-w="${esc(w)}" aria-label="Lưu vào sổ tay" title="Lưu vào sổ tay">★</button>`;

/* ---------- Toast & modal ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
function openModal(html) {
  $('#modalCard').innerHTML = `<button class="icon-btn modal-close" data-action="close-modal" aria-label="Đóng">✕</button>${html}`;
  $('#modal').hidden = false;
}
const closeModal = () => { $('#modal').hidden = true; };

/* ---------- Câu ví dụ: tách token ----------
   Token cách nhau bằng dấu cách; "+" ở đầu token = dính liền token trước (trợ từ tiếng Hàn);
   token trọng tâm đặt trong [ ]. Tiếng Nhật nối không cách (joiner ''), tiếng Hàn nối bằng dấu cách. */
const PUNCT = /^[。？！，、；：…．.?!,]$/;
function parseEx(ex) {
  const toks = [], att = [];
  let ki = -1;
  ex[0].split(' ').filter(Boolean).forEach((t, i) => {
    let a = false;
    if (t.startsWith('+')) { a = true; t = t.slice(1); }
    if (/^\[.+\]$/.test(t)) { ki = i; t = t.slice(1, -1); }
    toks.push(t); att.push(a || PUNCT.test(t));
  });
  const p = { toks, att, ki, key: toks[ki], rd: ex[1], vi: ex[2] };
  p.text = joinToks(p, toks);
  if (!p.rd && L.autoReading) p.rd = L.autoReading(p.text);
  return p;
}
const joinToks = (p, toks) => toks.map((t, i) => ((i === 0 || p.att[i] || L.joiner === '') ? t : ' ' + t)).join('');
function phrasesOf(p) {
  if (L.joiner === '') return p.toks.filter(t => !PUNCT.test(t));
  const out = [];
  p.toks.forEach((t, i) => {
    if (PUNCT.test(t)) return;
    if (i > 0 && p.att[i] && out.length) out[out.length - 1] += t; else out.push(t);
  });
  return out;
}
const exHTML = p => joinToks(p, p.toks.map((t, i) => (i === p.ki ? `<mark>${esc(t)}</mark>` : esc(t))));
const hzWrap = s => esc(s).replace(/([぀-ヿ㐀-鿿가-힯ᄀ-ᇿ㄰-㆏]+)/g, '<span class="hz">$1</span>');

/* ---------- Ngữ pháp ---------- */
const lessonsOf = lv => GRAMMAR.filter(g => g.level === lv);
const starsOf = id => S.grammarStars[id] || 0;
const levelIdx = lv => LEVELS.findIndex(l => l.id === lv);
const levelUnlocked = lv => {
  const i = levelIdx(lv);
  if (i <= 0) return true;
  const prev = LEVELS[i - 1].id;
  return !!S.placementPasses[prev] || lessonsOf(prev).every(g => starsOf(g.id) > 0);
};
function lessonUnlocked(g) {
  if (!levelUnlocked(g.level)) return false;
  if (S.placementPasses[g.level]) return true;
  const list = lessonsOf(g.level), i = list.indexOf(g);
  return i === 0 || starsOf(list[i - 1].id) > 0;
}
const starsHTML = (n, total = 3) => `<span class="stars" aria-label="${n}/${total} sao">${Array.from({ length: total }, (_, i) => `<span class="${i < n ? 'on' : ''}">★</span>`).join('')}</span>`;
const nextLesson = () => GRAMMAR.find(g => lessonUnlocked(g) && starsOf(g.id) === 0) || GRAMMAR.find(g => lessonUnlocked(g) && starsOf(g.id) < 3) || GRAMMAR[0];

/* ---------- Từ vựng ---------- */
const findWord = w => VOCAB.find(x => x.w === w);
const readingHTML = w => L.reading(w);
function charSplitHTML(w) {
  const chars = L.splitChars ? L.splitChars(w) : [];
  if (!chars.length) return '';
  return `<div class="char-split">${chars.map(c => `<div><span class="hz">${esc(c.c)}</span>${c.r ? `<small class="pinyin">${esc(c.r)}</small>` : ''}${c.hv ? `<small style="font-family:var(--font-display);font-style:italic;color:var(--kim)">${esc(c.hv)}</small>` : ''}</div>`).join('')}</div>`;
}
function getDeck(id) {
  let m;
  if ((m = id.match(/^topic-(\w+)$/)) && TOPICS[m[1]]) {
    return { id, title: TOPICS[m[1]].name, icon: TOPICS[m[1]].icon, words: VOCAB.filter(w => w.topic === m[1]), back: '#/roadmap/topic', kind: 'Chủ đề' };
  }
  if ((m = id.match(/^lv(\d)-(\d+)$/))) {
    const lv = +m[1], k = +m[2], words = VOCAB.filter(w => w.lvl === lv).slice(k * 10, k * 10 + 10);
    if (words.length) return { id, title: `${lvName(lv)} · Bộ ${k + 1}`, icon: [...words[0].w][0], words, back: `#/roadmap/level/${lv}`, kind: `${L.levelWord} ${lvName(lv)}` };
  }
  if (id === 'starred') return { id, title: 'Sổ tay từ đã lưu', icon: '★', words: VOCAB.filter(w => S.starred[w.w]), back: '#/review', kind: 'Sổ tay' };
  if (id === 'learned') return { id, title: 'Từ đã học', icon: '✓', words: VOCAB.filter(w => S.wordMemory[w.w]), back: '#/review', kind: 'Ôn tập' };
  return null;
}
const lvDeckCount = lv => Math.ceil(VOCAB.filter(w => w.lvl === lv).length / 10);

/* ---------- Lặp lại ngắt quãng ---------- */
const INTERVALS = [0, 1, 3, 7, 14, 30];
const BOX_NAMES = ['Mới', '1 ngày', '3 ngày', '1 tuần', '2 tuần', '1 tháng'];
function remember(w, result) {
  const m = S.wordMemory[w] || { box: 0, due: today() };
  if (result === 'good') { m.box = Math.min(5, m.box + 1); m.due = addDays(today(), INTERVALS[m.box]); }
  else if (result === 'hard') { m.due = addDays(today(), 1); }
  else { m.box = 0; m.due = today(); }
  S.wordMemory[w] = m;
}
const dueWords = () => VOCAB.filter(w => S.wordMemory[w.w] && S.wordMemory[w.w].due <= today());
function updateBadge() {
  const n = dueWords().length, b = $('#dueBadge');
  b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
}

/* ---------- Router ---------- */
let QZ = null, VIEW = '', FL = null, RV = null;
const routes = [
  [/^$/, viewHome],
  [/^roadmap\/grammar\/(\d)$/, m => viewGrammarRoadmap(+m[1])],
  [/^roadmap\/topic$/, viewTopicRoadmap],
  [/^roadmap\/level\/(\d)$/, m => viewLevelRoadmap(+m[1])],
  [/^lesson\/([\w-]+)$/, m => viewLesson(m[1])],
  [/^quiz\/grammar\/([\w-]+)\/([123])$/, m => startGrammarQuiz(m[1], +m[2])],
  [/^quiz\/placement\/(\d)$/, m => startPlacement(+m[1])],
  [/^deck\/([\w-]+)$/, m => viewDeck(m[1])],
  [/^flash\/([\w-]+)$/, m => viewFlash(m[1])],
  [/^quiz\/deck\/([\w-]+)$/, m => startDeckQuiz(m[1])],
  [/^review$/, viewReview],
  [/^review\/session$/, viewReviewSession],
  [/^library(?:\/(\w+))?$/, m => viewLibrary(m[1] || L.library.tabs[0][0])],
  [/^tools$/, viewTools],
  [/^tools\/(\w+)(?:\/(.+))?$/, m => viewTool(m[1], m[2] ? decodeURIComponent(m[2]) : '')],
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
  QZ = null; VIEW = ''; FL = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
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
  render(`<div class="empty"><span class="hz">${esc(L.seal)}</span><h2>Lạc đường rồi</h2><p>Trang này không tồn tại.</p><a class="btn" href="#/">Về trang chủ</a></div>`);
}
function renderRailFoot() {
  const st = stageOf(S.xp), next = STAGES[st + 1];
  const pct = Math.min(100, Math.round(dailyXp() / dailyGoal() * 100));
  $('#railFoot').innerHTML = `<div class="row"><span class="hz" style="font-size:1.3rem;color:var(--c3)">${esc(L.tree.icon)}</span><b>${STAGES[st][1]}</b><span class="spacer"></span><span>${S.xp} XP</span></div>
    <div style="margin-top:10px">Mục tiêu hôm nay: <b>${dailyXp()}/${dailyGoal()}</b> XP</div>
    <div class="meter"><i style="width:${pct}%"></i></div>
    ${next ? `<div style="margin-top:8px;font-size:.76rem">Còn ${next[0] - S.xp} XP tới “${next[1]}”</div>` : ''}
    <a href="#/about" style="display:block;margin-top:10px;font-size:.76rem;color:var(--c1)">Giới thiệu & hướng dẫn →</a>`;
}

/* =========================================================
   TRANG CHỦ
   ========================================================= */
const feature = (href, ic, title, desc, go, tag) => `<a class="card feature" href="${href}">${tag ? `<span class="tag-new">${tag}</span>` : ''}<span class="feature-ic">${ic}</span><h3>${title}</h3><p>${desc}</p><span class="go">${go} →</span></a>`;
function viewHome() {
  const st = stageOf(S.xp), next = STAGES[st + 1];
  const pct = next ? Math.round((S.xp - STAGES[st][0]) / (next[0] - STAGES[st][0]) * 100) : 100;
  const due = dueWords().length, nl = nextLesson();
  const pool = VOCAB.filter(w => w.lvl <= 2);
  const word = pool[(dayIndex() * 7) % pool.length];
  const streak = currentStreak(), t = today();
  const weekStart = addDays(t, -((new Date().getDay() + 6) % 7));
  const week = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d, i) => {
    const ds = addDays(weekStart, i), on = S.studyDays.includes(ds);
    return `<div>${d}<i class="${on ? 'on' : ''} ${ds === t ? 'today' : ''}">${on ? '✓' : ''}</i></div>`;
  }).join('');
  const n = [...word.w].length;
  const glyphSize = n > 3 ? 'font-size:56px;padding:38px 0' : n > 2 ? 'font-size:72px;padding:32px 0' : n === 2 ? 'font-size:92px' : '';
  render(`
  <section class="hero">
    <div class="hero-main">
      <span class="eyebrow">${esc(L.hero.eyebrow)}</span>
      <h1>${L.hero.title}</h1>
      <p>${esc(L.hero.text)}</p>
      <div class="hero-stats">
        <div><b>${GRAMMAR.length}</b><span>chủ điểm ngữ pháp</span></div>
        <div><b>${VOCAB.length}</b><span>từ vựng</span></div>
        <div><b>${esc(L.hero.stat[0])}</b><span>${esc(L.hero.stat[1])}</span></div>
      </div>
      <div class="hero-actions">
        <a class="btn" href="#/lesson/${nl.id}">Tiếp tục: ${hzWrap(nl.title.split(' – ')[0])} →</a>
        <a class="btn ghost" href="#/review">${due ? `Ôn ${due} thẻ đến hạn` : 'Mở phòng ôn tập'}</a>
      </div>
      <span class="hero-glyph" aria-hidden="true">${esc(L.hero.glyph)}</span>
    </div>
    <div class="card daily">
      <div class="row"><span class="eyebrow">Từ của ngày</span><span class="spacer"></span><span class="chip">${esc(lvName(word.lvl))}</span></div>
      <div class="daily-glyph" style="${glyphSize}">${esc(word.w)}</div>
      <div class="daily-meta">
        <div><div class="py">${readingHTML(word)}</div>${word.hv ? `<div class="hv">${esc(word.hv)}</div>` : ''}</div>
        <div class="row">${speakBtn(word.w)}${starBtn(word.w)}</div>
      </div>
      <div class="muted">${esc(word.vi)}</div>
    </div>
  </section>
  <section class="progress-row">
    <div class="card bamboo-card">
      ${treeSVG(S.xp)}
      <div>
        <span class="eyebrow">${esc(L.tree.name)}</span>
        <h2 style="margin-top:8px">${STAGES[st][1]}</h2>
        <p class="muted" style="margin:6px 0 0">${esc(L.tree.desc)}</p>
        <div class="meter" style="margin-top:14px"><i style="width:${pct}%"></i></div>
        <div class="goal" style="margin-top:6px">${next ? `${S.xp} XP · còn ${next[0] - S.xp} XP để tới “${next[1]}”` : `${S.xp} XP · đã đạt chặng cuối`}</div>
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
    <div class="section-head"><div><span class="num">01</span><h2>Chọn con đường</h2></div><p class="muted" style="margin:0">Ba lộ trình bổ trợ nhau, học song song được.</p></div>
    <div class="grid g3 rot">
      ${feature(`#/roadmap/grammar/${LEVELS[0].id}`, '文', `Ngữ pháp ${esc(L.levelWord)}`, `${GRAMMAR.length} chủ điểm từ ${esc(LEVELS[0].name)} đến ${esc(LEVELS[LEVELS.length - 1].name)}. Lý thuyết ngắn gọn, ví dụ có phát âm, bài tập ba mức Dễ · Vừa · Khó.`, 'Vào lộ trình')}
      ${feature('#/roadmap/topic', esc(L.icons.topic), 'Từ vựng theo chủ đề', `${Object.keys(TOPICS).length} chủ đề đời sống. Thẻ lật hai mặt kèm cách đọc${L.hasHanViet ? ' và âm Hán Việt' : ''}.`, 'Chọn chủ đề')}
      ${feature(`#/roadmap/level/${LEVELS[0].id}`, esc(L.icons.level), `Từ vựng theo cấp ${esc(L.levelWord)}`, 'Chia bộ 10 từ cho từng cấp, hợp để luyện thi. Mỗi bộ có thẻ học và bài kiểm tra chấm sao.', 'Học theo cấp')}
    </div>
  </section>
  ${L.homeSections()}
  <footer class="site-foot">
    <div class="row"><span class="seal" style="width:34px;height:34px;font-size:19px">${esc(L.seal)}</span><b style="font-family:var(--font-display);font-size:1.3rem">${esc(L.brand)}</b><span class="muted">· ${esc(L.tagline)}</span></div>
    <div class="row"><a href="../">Bộ ba Flash</a><a href="#/about">Giới thiệu</a><a href="#/settings">Cài đặt</a><a href="#/" data-action="welcome">Chọn lại trình độ</a></div>
  </footer>`);
}

/* =========================================================
   LỘ TRÌNH
   ========================================================= */
function roadmapTabs(on) {
  return `<div class="tabs" role="tablist">
    <a href="#/roadmap/grammar/${LEVELS[0].id}" class="${on === 'g' ? 'on' : ''}">Ngữ pháp</a>
    <a href="#/roadmap/topic" class="${on === 't' ? 'on' : ''}">Từ vựng chủ đề</a>
    <a href="#/roadmap/level/${LEVELS[0].id}" class="${on === 'h' ? 'on' : ''}">Từ vựng ${esc(L.levelWord)}</a></div>`;
}
function viewGrammarRoadmap(lv) {
  const L0 = LEVELS.find(l => l.id === lv);
  if (!L0) return viewNotFound();
  const i0 = levelIdx(lv), unlocked = levelUnlocked(lv), lessons = lessonsOf(lv);
  const levels = LEVELS.map(l => {
    const ls = lessonsOf(l.id), done = ls.filter(g => starsOf(g.id) > 0).length, open = levelUnlocked(l.id);
    return `<a class="level-item ${l.id === lv ? 'on' : ''} ${open ? '' : 'locked'}" href="#/roadmap/grammar/${l.id}">
      <span class="level-badge">${open ? esc(l.short || l.name) : '🔒'}</span>
      <span style="flex:1"><b>${esc(l.name)}</b><small>${esc(l.label)} · ${done}/${ls.length} bài${S.placementPasses[l.id] ? ' · đã vượt cấp' : ''}</small>
      <span class="lv-bar"><i style="width:${ls.length ? done / ls.length * 100 : 0}%"></i></span></span></a>`;
  }).join('');
  const path = lessons.map((g, i) => {
    const open = lessonUnlocked(g), s = starsOf(g.id);
    return `<a class="lesson ${s ? 'done' : ''} ${open ? '' : 'locked'}" ${open ? `href="#/lesson/${g.id}"` : 'aria-disabled="true" data-action="locked"'}>
      <span class="lesson-node">${s ? '✓' : String(i + 1).padStart(2, '0')}</span>
      <span class="lesson-body"><span><small>${esc(g.cat)}</small><h4>${hzWrap(g.title)}</h4></span>${open ? starsHTML(s) : '<span class="muted" style="font-size:.82rem">Hoàn thành bài trước để mở</span>'}</span></a>`;
  }).join('');
  const prev = LEVELS[i0 - 1], nextL = LEVELS[i0 + 1];
  render(`
    <div class="page-head"><div><span class="eyebrow">Lộ trình ngữ pháp</span><h1>${esc(L0.name)} · ${esc(L0.label)}</h1><p class="lead">${esc(L0.desc)}</p></div>${roadmapTabs('g')}</div>
    <div class="roadmap">
      <div class="card levels rot">${levels}</div>
      <div>
        ${unlocked ? '' : `<div class="placement"><div><b>Bậc này đang khóa</b><div class="muted">Hoàn thành tất cả bài ${esc(prev.name)} hoặc làm bài vượt cấp để mở.</div></div><a class="btn ghost" href="#/roadmap/grammar/${prev.id}">Về ${esc(prev.name)}</a></div>`}
        ${nextL ? `<div class="placement"><div><b>Kiểm tra vượt cấp ${esc(L0.name)}</b><div class="muted">Đã nắm chắc? Đạt từ 80% để mở ngay ${esc(nextL.name)}.</div></div><a class="btn" href="#/quiz/placement/${lv}">${S.placementPasses[lv] ? 'Làm lại' : 'Làm bài vượt cấp'} →</a></div>` : ''}
        <div class="path rot">${path}</div>
      </div>
    </div>`);
}
function deckCard(d, title) {
  const s = S.vocabStars[d.id] || 0, learned = d.words.filter(w => S.wordMemory[w.w]).length;
  return `<a class="card deck" href="#/deck/${d.id}"><div class="deck-top"><span class="deck-ic">${esc(d.icon)}</span>${starsHTML(s)}</div>
    <h3>${esc(title)}</h3><div class="preview">${d.words.slice(0, 5).map(w => esc(w.w)).join(' · ')}</div>
    <div class="muted" style="font-size:.85rem">${d.words.length} từ · đã học ${learned}</div><div class="lv-bar"><i style="width:${learned / d.words.length * 100}%"></i></div></a>`;
}
function viewTopicRoadmap() {
  const cards = Object.keys(TOPICS).map(k => deckCard(getDeck('topic-' + k), TOPICS[k].name)).join('');
  render(`<div class="page-head"><div><span class="eyebrow">Lộ trình từ vựng</span><h1>Từ vựng theo chủ đề</h1><p class="lead">Mỗi chủ đề là một bộ thẻ. Học thẻ trước, rồi làm bài kiểm tra để nhận sao và đưa từ vào lịch ôn tập.</p></div>${roadmapTabs('t')}</div>
    <div class="grid g3 rot deck-grid">${cards}</div>`);
}
function viewLevelRoadmap(lv) {
  if (!LEVELS.find(l => l.id === lv)) return viewNotFound();
  const n = lvDeckCount(lv);
  const tabs = LEVELS.map(l => `<a href="#/roadmap/level/${l.id}" class="${l.id === lv ? 'on' : ''}">${esc(l.name)}</a>`).join('');
  const cards = Array.from({ length: n }, (_, k) => deckCard(getDeck(`lv${lv}-${k}`), `Bộ ${k + 1}`)).join('');
  render(`<div class="page-head"><div><span class="eyebrow">Lộ trình từ vựng</span><h1>Từ vựng ${esc(lvName(lv))}</h1><p class="lead">${VOCAB.filter(w => w.lvl === lv).length} từ tiêu biểu, chia thành ${n} bộ nhỏ để học trong 5 phút.</p></div>${roadmapTabs('h')}</div>
    <div class="tabs" style="margin-bottom:22px">${tabs}</div>
    <div class="grid g3 rot deck-grid">${cards || '<p class="muted">Chưa có từ ở cấp này.</p>'}</div>`);
}

/* =========================================================
   BÀI HỌC NGỮ PHÁP
   ========================================================= */
const DIFFS = [
  { n: 1, name: 'Dễ', desc: 'Điền từ có cách đọc và nghĩa gợi ý, chọn câu đúng nghĩa.' },
  { n: 2, name: 'Vừa', desc: 'Bỏ cách đọc, thêm câu dịch và bài xếp câu.' },
  { n: 3, name: 'Khó', desc: 'Xếp lại toàn bộ câu từ các mảnh từ.' },
];
function viewLesson(id) {
  const g = GRAMMAR.find(x => x.id === id);
  if (!g) return viewNotFound();
  if (!lessonUnlocked(g)) return render(`<div class="empty"><span class="hz">🔒</span><h2>Bài học đang khóa</h2><p>Hoàn thành bài trước trong lộ trình để mở bài này.</p><a class="btn" href="#/roadmap/grammar/${g.level}">Về lộ trình</a></div>`);
  const s = starsOf(g.id), list = lessonsOf(g.level), idx = list.indexOf(g);
  const exs = g.examples.map(parseEx).map(p => `
    <div class="ex"><div><div class="zh">${exHTML(p)}</div>${S.settings.reading ? `<div class="py">${esc(p.rd)}</div>` : ''}<div class="vi">${esc(p.vi)}</div></div>${speakBtn(p.text)}</div>`).join('');
  render(`
    <a href="#/roadmap/grammar/${g.level}" class="muted" style="text-decoration:none">← ${esc(lvName(g.level))} · Bài ${idx + 1}/${list.length}</a>
    <div class="lesson-hero mt">
      <div><span class="eyebrow">${esc(lvName(g.level))} · ${esc(g.cat)}</span><h1>${hzWrap(g.title)}</h1><span class="pattern">${esc(g.pattern)}</span></div>
      <div style="text-align:right">${starsHTML(s)}<div class="muted" style="font-size:.85rem">${s ? `Đã đạt ${s}/3 sao` : 'Chưa làm bài'}</div></div>
    </div>
    <div class="grid g2 section" style="margin-top:28px;align-items:start">
      <div class="card"><h3>Điểm cần nhớ</h3><ul class="points mt">${g.points.map(p => `<li><span>${hzWrap(p)}</span></li>`).join('')}</ul></div>
      <div><div class="row" style="margin-bottom:12px"><h3>Ví dụ</h3><span class="spacer"></span><button class="btn small ghost" data-action="toggle-reading">${S.settings.reading ? 'Ẩn' : 'Hiện'} ${esc(L.readingName)}</button></div><div class="examples">${exs}</div></div>
    </div>
    <div class="section"><div class="section-head"><h2>Luyện tập</h2><span class="muted">Đạt từ 70% để nhận sao. Mức càng khó, sao càng nhiều.</span></div>
      <div class="diff-grid rot">${DIFFS.map(d => `<a class="diff" href="#/quiz/grammar/${g.id}/${d.n}" style="text-decoration:none"><b>${d.name} ${starsHTML(d.n)}</b><span>${d.desc}</span>${s >= d.n ? '<span style="color:var(--ok)">✓ Đã hoàn thành</span>' : ''}</a>`).join('')}</div>
    </div>
    <div class="row mt-lg">${idx > 0 ? `<a class="btn ghost" href="#/lesson/${list[idx - 1].id}">← Bài trước</a>` : ''}<span class="spacer"></span>${list[idx + 1] && lessonUnlocked(list[idx + 1]) ? `<a class="btn ghost" href="#/lesson/${list[idx + 1].id}">Bài sau →</a>` : ''}</div>`);
}

function qFill(g, p, { rd, vi }) {
  const opts = shuffle([p.key, ...pick(g.distractors.filter(d => d !== p.key), 3)]);
  return {
    kind: 'Điền vào chỗ trống', type: 'mcq', hzOpts: true, options: opts, answer: p.key, speak: p.text,
    html: `<div class="q-sentence">${joinToks(p, p.toks.map((t, i) => (i === p.ki ? '<span class="blank">？</span>' : esc(t))))}</div>
      ${rd ? `<div class="q-sub">${esc(p.rd)}</div>` : ''}${vi ? `<div class="q-sub">“${esc(p.vi)}”</div>` : ''}`,
    explain: `<span class="hz">${esc(p.text)}</span><div class="muted">${esc(p.rd)} · ${esc(p.vi)}</div>`,
  };
}
function qTranslate(g, p, all) {
  let wrongs = g.distractors.filter(d => d !== p.key).map(d => joinToks(p, p.toks.map((t, i) => (i === p.ki ? d : t))));
  wrongs = uniq(wrongs).filter(w => w !== p.text);
  if (wrongs.length < 3) wrongs = wrongs.concat(all.filter(x => x.text !== p.text).map(x => x.text));
  return {
    kind: 'Chọn câu đúng nghĩa', type: 'mcq', hzOpts: true, options: shuffle([p.text, ...uniq(wrongs).slice(0, 3)]), answer: p.text, speak: p.text,
    html: `<div class="q-prompt">Câu nào diễn đạt đúng ý sau?</div><div class="q-sentence" style="font-family:var(--font-display);font-style:italic">“${esc(p.vi)}”</div>`,
    explain: `<span class="hz">${esc(p.text)}</span><div class="muted">${esc(p.rd)}</div>`,
  };
}
function qOrder(p) {
  const toks = phrasesOf(p);
  if (toks.length < 3) return null;
  return {
    kind: 'Sắp xếp thành câu', type: 'order', tokens: toks, answer: toks.join(L.joiner), speak: p.text,
    html: `<div class="q-prompt">Xếp các mảnh thành câu có nghĩa:</div><div class="q-sub" style="font-size:1.05rem">“${esc(p.vi)}”</div>`,
    explain: `<span class="hz">${esc(p.text)}</span><div class="muted">${esc(p.rd)}</div>`,
  };
}
function buildGrammarQs(g, d) {
  const ps = g.examples.map(parseEx), qs = [];
  if (d === 1) { ps.forEach(p => qs.push(qFill(g, p, { rd: true, vi: true }))); pick(ps, 3).forEach(p => qs.push(qTranslate(g, p, ps))); }
  if (d === 2) { ps.forEach(p => qs.push(qFill(g, p, { rd: false, vi: true }))); pick(ps, 3).forEach(p => qs.push(qTranslate(g, p, ps))); pick(ps, 2).forEach(p => { const q = qOrder(p); if (q) qs.push(q); }); }
  if (d === 3) { ps.forEach(p => { const q = qOrder(p); if (q) qs.push(q); }); pick(ps, 4).forEach(p => qs.push(qFill(g, p, { rd: false, vi: true }))); }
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
      return { stars: pass ? d : 0, total: 3, msg: pass ? `Bạn đã qua mức ${DIFFS[d - 1].name}!` : 'Chưa đạt 70% — xem lại ví dụ rồi thử lần nữa nhé.', next: pass && nx ? { href: `#/lesson/${nx.id}`, label: 'Bài tiếp theo →' } : null };
    },
  });
}
function startPlacement(lv) {
  const i0 = levelIdx(lv);
  if (i0 < 0) return viewNotFound();
  const qs = [];
  lessonsOf(lv).forEach(g => {
    const ps = g.examples.map(parseEx);
    pick(ps, 2).forEach((p, i) => qs.push(i ? qFill(g, p, { rd: false, vi: true }) : (qOrder(p) || qFill(g, p, { rd: false, vi: true }))));
  });
  const nextL = LEVELS[i0 + 1];
  runQuiz({
    title: `Vượt cấp ${lvName(lv)}`, qs: shuffle(qs).slice(0, 12), back: `#/roadmap/grammar/${lv}`, retry: `#/quiz/placement/${lv}`,
    onFinish: score => {
      const pass = score >= 0.8;
      if (pass) LEVELS.slice(0, i0 + 1).forEach(l => { S.placementPasses[l.id] = true; });
      return { stars: pass ? 3 : score >= .6 ? 1 : 0, total: 3, msg: pass ? `Xuất sắc! ${nextL ? nextL.name + ' đã được mở.' : 'Bạn đã vượt cấp cao nhất.'}` : 'Cần đạt 80% để vượt cấp. Hãy luyện thêm các bài trong bậc này.', next: pass && nextL ? { href: `#/roadmap/grammar/${nextL.id}`, label: `Tới ${nextL.name} →` } : null };
    },
  });
}

/* =========================================================
   BỘ MÁY LÀM BÀI
   ========================================================= */
function runQuiz(cfg) { QZ = { ...cfg, i: 0, correct: 0, answered: false, picked: [] }; VIEW = 'quiz'; renderQ(); }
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
    <p class="muted kbd-hint" style="text-align:center;font-size:.8rem;margin-top:14px">Phím tắt: <kbd>1</kbd>–<kbd>4</kbd> chọn đáp án · <kbd>Enter</kbd> tiếp tục</p></div>`);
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
  const q = QZ.qs[QZ.i], ok = q.options[i] === q.answer;
  $$('.opt').forEach((b, k) => { b.disabled = true; if (q.options[k] === q.answer) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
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
    <p><b style="color:var(--kim)">+${xp} XP</b> cho ${esc(L.tree.name.toLowerCase())} của bạn</p>
    <div class="row"><a class="btn ghost" href="${QZ.back}">Quay lại</a><a class="btn ghost" href="${QZ.retry || QZ.back}" data-action="retry">Làm lại</a>${res.next ? `<a class="btn" href="${res.next.href}">${res.next.label}</a>` : ''}</div>
  </div></div>`);
}
function tokPick(j) {
  if (QZ.answered || QZ.picked.includes(j)) return;
  QZ.picked.push(j);
  $$('.token-bank .token')[j].classList.add('used');
  drawOrder(QZ.qs[QZ.i]);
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
  const ok = QZ.picked.map(j => q.tokens[q.bank[j]]).join(L.joiner) === q.answer;
  $('#orderArea').classList.add(ok ? 'right' : 'wrong');
  $$('.token-bank .token, .quiz-actions button').forEach(b => { b.disabled = true; });
  settle(ok, q);
}

/* =========================================================
   BỘ THẺ TỪ
   ========================================================= */
function wordRow(w) {
  return `<div class="word-row"><span class="hz">${esc(w.w)}</span>
    <span>${readingHTML(w)}${w.hv ? `<br><span class="hv" style="font-size:1.02rem">${esc(w.hv)}</span>` : ''}</span>
    <span class="vi">${esc(w.vi)}</span>
    <span class="acts">${speakBtn(w.w)}<button class="icon-btn" data-action="word" data-w="${esc(w.w)}" aria-label="Chi tiết" title="Chi tiết">⋯</button>${starBtn(w.w)}</span></div>`;
}
function viewDeck(id) {
  const d = getDeck(id);
  if (!d) return viewNotFound();
  if (!d.words.length) return render(`<a href="${d.back}" class="muted" style="text-decoration:none">← Quay lại</a><div class="empty"><span class="hz">★</span><h2>${esc(d.title)}</h2><p>Chưa có từ nào ở đây. Bấm ★ trên thẻ từ để lưu vào sổ tay.</p></div>`);
  const s = S.vocabStars[id] || 0, learned = d.words.filter(w => S.wordMemory[w.w]).length;
  render(`<a href="${d.back}" class="muted" style="text-decoration:none">← Quay lại</a>
    <div class="lesson-hero mt"><div><span class="eyebrow">${esc(d.kind)} · ${d.words.length} từ</span><h1><span class="hz" style="color:var(--c1)">${esc(d.icon)}</span> ${esc(d.title)}</h1>
      <div class="row"><a class="btn" href="#/flash/${id}">Học bằng thẻ lật</a><a class="btn ghost" href="#/quiz/deck/${id}">Làm bài kiểm tra</a></div></div>
      <div style="text-align:right">${['starred', 'learned'].includes(id) ? '' : starsHTML(s)}<div class="muted" style="font-size:.85rem">Đã học ${learned}/${d.words.length} từ</div></div></div>
    <div class="section" style="margin-top:28px"><div class="word-list">${d.words.map(wordRow).join('')}</div></div>`);
}
function viewFlash(id) {
  const d = getDeck(id);
  if (!d || !d.words.length) return viewDeck(id);
  FL = { d, i: 0, flipped: false, seen: new Set() }; VIEW = 'flash'; drawFlash();
}
function drawFlash() {
  const { d, i } = FL, w = d.words[i], done = i === d.words.length - 1;
  const len = [...w.w].length, big = len > 4 ? 'font-size:3rem' : len > 2 ? 'font-size:4rem' : '';
  render(`<div class="quiz-top" style="max-width:520px;margin:0 auto 22px"><a class="icon-btn" href="#/deck/${d.id}" aria-label="Thoát">✕</a>
      <div class="meter"><i style="width:${(i + 1) / d.words.length * 100}%"></i></div><span class="quiz-count">${i + 1} / ${d.words.length}</span></div>
    <div class="flash-stage"><div class="flash ${FL.flipped ? 'flipped' : ''}" id="flash" data-action="flip" role="button" tabindex="0" aria-label="Lật thẻ">
      <div class="flash-face front"><span class="corner chip">${esc(lvName(w.lvl))}</span><div class="hz-xl" style="${big}">${esc(w.w)}</div>${S.settings.hanviet && w.hv ? `<div class="hv-label">Âm Hán Việt</div><div class="hv">${esc(w.hv)}</div>` : ''}<span class="hint">Chạm hoặc nhấn Space để lật</span></div>
      <div class="flash-face back"><div class="hz-xl" style="font-size:2.8rem">${esc(w.w)}</div><div style="font-size:1.35rem">${readingHTML(w)}</div><div style="font-size:1.2rem;font-weight:600">${esc(w.vi)}</div>${charSplitHTML(w)}</div>
    </div></div>
    <div class="flash-nav"><button class="icon-btn" data-action="fl-prev" aria-label="Thẻ trước" ${i ? '' : 'disabled'}>←</button>${speakBtn(w.w)}${starBtn(w.w)}
      ${done ? `<a class="btn" href="#/quiz/deck/${d.id}">Kiểm tra ngay →</a>` : `<button class="icon-btn" data-action="fl-next" aria-label="Thẻ sau">→</button>`}</div>
    <p class="muted kbd-hint" style="text-align:center;font-size:.8rem;margin-top:14px"><kbd>Space</kbd> lật · <kbd>←</kbd> <kbd>→</kbd> chuyển thẻ · <kbd>S</kbd> nghe</p>`);
}
function flFlip() {
  FL.flipped = !FL.flipped;
  $('#flash').classList.toggle('flipped', FL.flipped);
  const w = FL.d.words[FL.i];
  if (FL.flipped && !FL.seen.has(w.w)) {
    FL.seen.add(w.w);
    if (!S.wordMemory[w.w]) { S.wordMemory[w.w] = { box: 0, due: today() }; study(2); updateBadge(); }
  }
}
function flMove(dir) { const n = FL.i + dir; if (n < 0 || n >= FL.d.words.length) return; FL.i = n; FL.flipped = false; drawFlash(); }

/* Câu hỏi từ vựng: nghĩa, chữ viết, cách đọc, Hán Việt, nghe */
function vocabQ(w, pool) {
  let others = pool.filter(x => x.w !== w.w);
  if (others.length < 3) others = others.concat(VOCAB.filter(x => x.w !== w.w && x.lvl === w.lvl && !others.includes(x)));
  const types = ['meaning', 'written', 'meaning'];
  if (L.readingQuiz && L.readingQuiz(w)) types.push('reading', 'reading');
  if (w.hv) types.push('hanviet');
  if (canSpeak()) types.push('listen', 'listen');
  const t = rand(types);
  const explain = `<span class="hz">${esc(w.w)}</span> ${readingHTML(w)} ${w.hv ? `<span class="hv" style="font-size:1rem">${esc(w.hv)}</span>` : ''}<div class="muted">${esc(w.vi)}</div>`;
  const base = { type: 'mcq', word: w.w, speak: w.w, explain };
  const wordOpts = () => shuffle([w.w, ...pick(others, 3).map(x => x.w)]);
  if (t === 'meaning') return { ...base, kind: 'Chọn nghĩa đúng', html: `<div class="q-big">${esc(w.w)}</div>`, options: shuffle(uniq([w.vi, ...shuffle(others).map(x => x.vi)]).slice(0, 4)), answer: w.vi };
  if (t === 'reading') {
    const opts = uniq([L.readingOf(w), ...(L.fakeReadings ? L.fakeReadings(w) : []), ...shuffle(others).filter(x => L.readingQuiz(x)).map(x => L.readingOf(x))]).slice(0, 4);
    return { ...base, kind: `Chọn ${L.readingName} đúng`, hzOpts: true, html: `<div class="q-big">${esc(w.w)}</div><div class="q-sub" style="text-align:center">${esc(w.vi)}</div>`, options: shuffle(opts), answer: L.readingOf(w) };
  }
  if (t === 'hanviet') return { ...base, kind: 'Từ âm Hán Việt tìm từ', hzOpts: true, html: `<div class="q-prompt">Âm Hán Việt:</div><div class="q-big" style="font-family:var(--font-display);font-style:italic;color:var(--kim)">${esc(w.hv)}</div><div class="q-sub" style="text-align:center">${esc(w.vi)}</div>`, options: wordOpts(), answer: w.w };
  if (t === 'listen') return { ...base, kind: 'Nghe và chọn từ', hzOpts: true, listen: w.w, html: `<div class="q-big">🔊</div><div class="q-sub" style="text-align:center">Bấm nút loa để nghe lại</div>`, options: wordOpts(), answer: w.w };
  return { ...base, kind: 'Chọn từ đúng', hzOpts: true, html: `<div class="q-prompt">Từ nào có nghĩa là</div><div class="q-big" style="font-family:var(--font-display)">“${esc(w.vi)}”</div>`, options: wordOpts(), answer: w.w };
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
  const due = dueWords(), learned = VOCAB.filter(w => S.wordMemory[w.w]);
  const counts = [0, 0, 0, 0, 0, 0];
  learned.forEach(w => counts[S.wordMemory[w.w].box]++);
  const max = Math.max(1, ...counts), starred = VOCAB.filter(w => S.starred[w.w]);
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
function viewReviewSession() {
  const due = shuffle(dueWords());
  if (!due.length) return viewReview();
  RV = { queue: due, done: 0, retried: new Set(), flipped: false, total: due.length }; VIEW = 'review'; drawReview();
}
function drawReview() {
  if (!RV.queue.length) {
    VIEW = '';
    return render(`<div class="quiz-wrap"><div class="card result"><div class="big-stars"><span class="on">✦</span></div><h2>Ôn xong ${RV.total} thẻ!</h2><p class="muted">Lịch ôn đã được cập nhật. Hẹn bạn ở lượt ôn sau.</p><div class="row"><a class="btn" href="#/review">Về phòng ôn tập</a><a class="btn ghost" href="#/">Trang chủ</a></div></div></div>`);
  }
  const w = RV.queue[0], box = S.wordMemory[w.w].box;
  render(`<div class="quiz-top" style="max-width:520px;margin:0 auto 22px"><a class="icon-btn" href="#/review" aria-label="Thoát">✕</a>
      <div class="meter"><i style="width:${RV.done / (RV.done + RV.queue.length) * 100}%"></i></div><span class="quiz-count">còn ${RV.queue.length}</span></div>
    <div class="flash-stage"><div class="flash ${RV.flipped ? 'flipped' : ''}" id="flash" data-action="rv-flip" role="button" tabindex="0" aria-label="Lật thẻ">
      <div class="flash-face front"><span class="corner chip">Hộp ${box + 1}</span><div class="hz-xl">${esc(w.w)}</div><span class="hint">Nhớ nghĩa và cách đọc rồi lật thẻ</span></div>
      <div class="flash-face back"><div class="hz-xl" style="font-size:2.8rem">${esc(w.w)}</div><div style="font-size:1.35rem">${readingHTML(w)}</div>${w.hv ? `<div class="hv">${esc(w.hv)}</div>` : ''}<div style="font-size:1.2rem;font-weight:600">${esc(w.vi)}</div></div>
    </div></div>
    <div class="flash-nav">${speakBtn(w.w)}${starBtn(w.w)}</div>
    ${RV.flipped ? `<div class="srs-btns"><button class="again" data-action="rv" data-r="again"><kbd>1</kbd> Quên<small>ôn lại ngay</small></button><button class="hard" data-action="rv" data-r="hard"><kbd>2</kbd> Khó<small>ngày mai</small></button><button class="good" data-action="rv" data-r="good"><kbd>3</kbd> Nhớ<small>${BOX_NAMES[Math.min(5, box + 1)]}</small></button></div>`
    : `<p class="muted" style="text-align:center;margin-top:18px"><kbd>Space</kbd> để lật thẻ</p>`}`);
}
function rvFlip() { RV.flipped = !RV.flipped; drawReview(); if (RV.flipped) speak(RV.queue[0].w); }
function rvRate(r) {
  if (!RV.flipped) return;
  const w = RV.queue.shift();
  remember(w.w, r);
  if (r === 'again' && !RV.retried.has(w.w)) { RV.retried.add(w.w); RV.queue.push(w); }
  RV.done++; RV.flipped = false;
  study(r === 'again' ? 1 : 3); updateBadge(); drawReview();
}

/* =========================================================
   HỌC LIỆU & CÔNG CỤ (nội dung do từng ngôn ngữ cung cấp)
   ========================================================= */
function viewLibrary(tab) {
  if (!L.library.tabs.some(t => t[0] === tab)) return viewNotFound();
  render(`<div class="page-head"><div><span class="eyebrow">Học liệu</span><h1>${esc(L.library.title)}</h1><p class="lead">${esc(L.library.lead)}</p></div>
    <div class="tabs">${L.library.tabs.map(t => `<a href="#/library/${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</a>`).join('')}</div></div>${L.library.render(tab)}`);
  if (L.library.after) L.library.after(tab);
}
function viewTools() {
  render(`<div class="page-head"><div><span class="eyebrow">Công cụ</span><h1>Bàn học</h1><p class="lead">Những công cụ được thiết kế riêng cho đặc thù ${esc(L.langName)} và người học Việt Nam.</p></div></div>
    <div class="grid g3 rot">${L.tools.map(t => feature(`#/tools/${t.id}`, t.ic, t.name, t.desc, 'Mở công cụ')).join('')}</div>`);
}
function viewTool(id, arg) {
  const t = L.tools.find(x => x.id === id);
  if (!t) return viewNotFound();
  t.view(arg);
}
const toolHead = (eyebrow, title, lead) => `<a href="#/tools" class="muted" style="text-decoration:none">← Công cụ</a><div class="page-head mt"><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p class="lead">${lead}</p></div></div>`;

function searchVocab(q) {
  const raw = q.trim();
  if (!raw) return [];
  const n = norm(raw).replace(/\s/g, '');
  return VOCAB.filter(w => w.w.includes(raw) || (w.rd && w.rd.includes(raw)) || (w.hanja && w.hanja.includes(raw))
    || (n && L.romanOf && norm(L.romanOf(w)).replace(/[\s-]/g, '').includes(n))
    || (n && norm(w.vi).replace(/\s/g, '').includes(n))
    || (n && w.hv && norm(w.hv).replace(/\s/g, '').includes(n)))
    .sort((a, b) => (a.w === raw ? -1 : 0) - (b.w === raw ? -1 : 0) || a.lvl - b.lvl);
}
function viewDict() {
  render(`${toolHead('Tra cứu', 'Tra cứu từ', esc(L.dictHint))}
    <input class="tool-input" id="dictQ" placeholder="Tìm từ…" autocomplete="off" aria-label="Từ cần tra">
    <div id="dictRes" class="word-list mt"></div>`);
  const inp = $('#dictQ'), out = $('#dictRes');
  const run = () => {
    const res = searchVocab(inp.value);
    out.innerHTML = !inp.value.trim() ? `<div class="empty"><span class="hz">${esc(L.seal)}</span>Kho có ${VOCAB.length} từ từ ${esc(LEVELS[0].name)} đến ${esc(LEVELS[LEVELS.length - 1].name)}.</div>`
      : res.length ? res.slice(0, 40).map(wordRow).join('') : `<div class="empty"><span class="hz">?</span>Không tìm thấy “${esc(inp.value)}”.</div>`;
  };
  inp.addEventListener('input', run); run(); inp.focus();
}
function wordModal(wkey) {
  const w = findWord(wkey);
  if (!w) return;
  const m = S.wordMemory[w.w];
  const related = L.related ? L.related(w).slice(0, 8) : [];
  openModal(`<span class="eyebrow">${esc(lvName(w.lvl))} · ${esc(TOPICS[w.topic].name)}</span>
    <div class="row mt"><span class="hz" style="font-size:3.4rem;line-height:1.15">${esc(w.w)}</span><div><div style="font-size:1.3rem">${readingHTML(w)}</div>${w.hv ? `<div class="hv">${esc(w.hv)}</div>` : ''}${w.hanja ? `<div class="muted hz">${esc(w.hanja)}</div>` : ''}</div></div>
    <p style="font-size:1.15rem;font-weight:600">${esc(w.vi)}</p>
    ${charSplitHTML(w)}
    <div class="row mt">${speakBtn(w.w)}${starBtn(w.w)}<span class="muted" style="font-size:.85rem">${m ? `Hộp ${m.box + 1} · ôn lại ${m.due <= today() ? 'hôm nay' : m.due.split('-').reverse().join('/')}` : 'Chưa học'}</span></div>
    ${related.length ? `<h3 class="mt">Từ liên quan</h3><div class="row mt">${related.map(r => `<button class="btn small ghost" data-action="word" data-w="${esc(r.w)}"><span class="hz">${esc(r.w)}</span> ${esc(r.vi)}</button>`).join('')}</div>` : ''}`);
}

/* Cầu nối Hán Việt — dùng cho từ có âm Hán Việt */
function startHanVietBridge() {
  const pool = VOCAB.filter(w => w.hv && w.hv.includes(' '));
  runQuiz({
    title: 'Cầu nối Hán Việt', back: '#/tools', retry: '#/tools/hanviet',
    qs: pick(pool, 10).map(w => {
      const same = norm(w.vi).includes(norm(w.hv));
      return {
        kind: 'Cầu nối Hán Việt', type: 'mcq', hzOpts: true, word: w.w, speak: w.w,
        html: `<div class="q-prompt">Từ Hán Việt này là từ nào trong ${esc(L.langName)}?</div><div class="q-big" style="font-family:var(--font-display);font-style:italic;color:var(--kim)">${esc(w.hv)}</div>`,
        options: shuffle([w.w, ...pick(pool.filter(x => x.w !== w.w), 3).map(x => x.w)]), answer: w.w,
        explain: `<span class="hz">${esc(w.w)}</span> ${readingHTML(w)}`,
        after: () => `<div class="falsefriend">${same ? `<b>Đồng nghĩa trọn vẹn:</b> “${esc(w.hv)}” trong tiếng Việt cũng nghĩa là ${esc(w.vi)}.` : `<b>Cẩn thận bẫy nghĩa:</b> âm Hán Việt là “${esc(w.hv)}”, nhưng nghĩa thực tế là <b>${esc(w.vi)}</b>.`}</div>`,
      };
    }),
    onFinish: score => ({ stars: score === 1 ? 3 : score >= .8 ? 2 : score >= .6 ? 1 : 0, total: 3, msg: L.hanVietNote }),
  });
}

/* =========================================================
   CÀI ĐẶT · CHÀO MỪNG · GIỚI THIỆU
   ========================================================= */
function viewSettings() {
  const st = S.settings;
  const seg = (key, opts) => `<div class="tabs">${opts.map(([v, l]) => `<button data-action="set" data-k="${key}" data-v="${v}" class="${String(st[key]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const rn = L.readingName[0].toUpperCase() + L.readingName.slice(1);
  render(`<div class="page-head"><div><span class="eyebrow">Cài đặt</span><h1>Tùy chỉnh không gian học</h1><p class="lead">Mọi thiết lập và tiến độ được lưu trên trình duyệt của bạn, không cần tài khoản.</p></div></div>
    <div class="card">
      <div class="setting"><div><b>Màu chủ đạo</b><p>Ba màu ${esc(Object.values(L.palette).join(' · '))} luân phiên dẫn dắt giao diện. Hôm nay đến lượt: <b>${esc(L.palette[leadToday()])}</b>.</p></div>
        <div class="swatches"><button class="swatch auto ${st.lead === 'auto' ? 'on' : ''}" data-action="set" data-k="lead" data-v="auto" title="Tự luân phiên theo ngày" aria-label="Tự luân phiên theo ngày"></button>
        ${LEADS.map(l => `<button class="swatch ${st.lead === l ? 'on' : ''}" style="background:var(--${l})" data-action="set" data-k="lead" data-v="${l}" title="${esc(L.palette[l])}" aria-label="${esc(L.palette[l])}"></button>`).join('')}</div></div>
      <div class="setting"><div><b>Giao diện</b></div>${seg('theme', [['light', 'Sáng'], ['dark', 'Tối'], ['system', 'Theo máy']])}</div>
      <div class="setting"><div><b>Cỡ chữ</b></div>${seg('size', [['sm', 'Nhỏ'], ['md', 'Vừa'], ['lg', 'Lớn']])}</div>
      <div class="setting"><div><b>Mục tiêu mỗi ngày</b><p>Số XP cần đạt để giữ lửa chuỗi ngày học.</p></div>${seg('goal', [[30, '30 XP'], [60, '60 XP'], [100, '100 XP'], [150, '150 XP']])}</div>
      <div class="setting"><div><b>${esc(rn)} trong ví dụ ngữ pháp</b></div>${seg('reading', [[true, 'Hiện'], [false, 'Ẩn']])}</div>
      ${L.hasHanViet ? `<div class="setting"><div><b>Âm Hán Việt ở mặt trước thẻ</b><p>Tắt nếu muốn tự nhớ âm Hán Việt.</p></div>${seg('hanviet', [[true, 'Hiện'], [false, 'Ẩn']])}</div>` : ''}
    </div>
    <div class="card section"><h3>Dữ liệu học tập</h3><p class="muted">${S.xp} XP · ${Object.keys(S.wordMemory).length} từ đã học · ${Object.keys(S.grammarStars).length} bài ngữ pháp có sao</p>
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
}
function openWelcome() {
  S.onboarded = true; save();
  const goalBtns = [[30, 'Nhẹ nhàng', '~5 phút'], [60, 'Đều đặn', '~10 phút'], [100, 'Chăm chỉ', '~20 phút']]
    .map(([g, n, t]) => `<button class="diff ${+S.settings.goal === g ? 'on' : ''}" data-action="pick-goal" data-g="${g}"><b style="font-size:1.1rem">${n}</b><span>${g} XP · ${t}</span></button>`).join('');
  openModal(`<div style="text-align:center"><span class="seal" style="width:64px;height:64px;font-size:34px;margin:0 auto">${esc(L.seal)}</span>
    <h2 style="margin-top:16px">Chào mừng đến ${esc(L.brand)}</h2><p class="muted">Hai câu hỏi nhỏ để lộ trình vừa sức với bạn.</p></div>
    <h3 class="mt" style="font-size:1.15rem">1. Mục tiêu mỗi ngày</h3><div class="diff-grid rot mt" id="goalGrid">${goalBtns}</div>
    <h3 class="mt-lg" style="font-size:1.15rem">2. Bạn đang ở trình độ nào?</h3>
    <div class="grid mt rot">${L.welcome.map(o => `<button class="initial" data-action="onboard" data-go="${o.go}"><b>${esc(o.glyph)}</b><span><strong style="color:var(--text)">${esc(o.title)}</strong><br>${esc(o.desc)}</span></button>`).join('')}</div>
    <p class="muted" style="text-align:center;font-size:.82rem;margin:18px 0 0">Tiến độ chỉ lưu trên trình duyệt này, không cần tài khoản.</p>`);
}
function viewAbout() {
  render(`<div class="page-head"><div><span class="eyebrow">Giới thiệu</span><h1>Về ${esc(L.brand)}</h1><p class="lead">${esc(L.aboutLead)}</p></div></div>
    <div class="grid g2" style="align-items:start">
      <div class="card"><h3>Cách học hiệu quả</h3><ul class="points mt">${L.method.map(m => `<li><span>${m}</span></li>`).join('')}</ul></div>
      <div class="card"><h3>Phím tắt</h3><table class="sandhi mt"><tbody>
        <tr><td><kbd>1</kbd>–<kbd>4</kbd></td><td>Chọn đáp án khi làm bài</td></tr>
        <tr><td><kbd>Enter</kbd></td><td>Kiểm tra / câu tiếp theo</td></tr>
        <tr><td><kbd>Space</kbd></td><td>Lật thẻ từ</td></tr>
        <tr><td><kbd>←</kbd> <kbd>→</kbd></td><td>Chuyển thẻ</td></tr>
        <tr><td><kbd>S</kbd></td><td>Nghe phát âm thẻ hiện tại</td></tr>
        <tr><td><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd></td><td>Quên / Khó / Nhớ khi ôn tập</td></tr>
      </tbody></table></div>
      <div class="card"><h3>Quyền riêng tư</h3><p class="muted">${esc(L.brand)} không có tài khoản và không gửi dữ liệu học tập đi đâu. XP, sao, lịch ôn và sổ tay nằm trong bộ nhớ trình duyệt (localStorage). Bạn có thể xuất hoặc xóa chúng trong <a href="#/settings">Cài đặt</a>.</p>
        <p class="muted">Trình duyệt sẽ tải phông chữ từ Google Fonts. Phát âm dùng giọng đọc có sẵn trên thiết bị.</p></div>
      <div class="card"><h3>Nguồn & ghi công</h3><ul class="points mt">${L.credits.map(c => `<li><span>${c}</span></li>`).join('')}
        <li><span>Nội dung được biên soạn riêng: ${GRAMMAR.length} bài ngữ pháp, ${VOCAB.length} từ vựng.</span></li></ul></div>
    </div>
    <div class="row mt-lg"><button class="btn" data-action="welcome">Chọn lại trình độ & mục tiêu</button><a class="btn ghost" href="../">Bộ ba Flash</a><span class="spacer"></span><span class="muted" style="font-size:.85rem">Phiên bản 1.0</span></div>`);
}

/* =========================================================
   SỰ KIỆN
   ========================================================= */
const ACTIONS = {
  'close-modal': closeModal,
  welcome: openWelcome,
  'pick-goal': el => { S.settings.goal = +el.dataset.g; save(); renderRailFoot(); $$('#goalGrid .diff').forEach(b => b.classList.toggle('on', b === el)); },
  onboard: el => { closeModal(); if (location.hash === el.dataset.go) router(); else location.hash = el.dataset.go; },
  locked: () => toast('Hoàn thành bài trước để mở khóa'),
  star: el => {
    const w = el.dataset.w;
    if (S.starred[w]) delete S.starred[w]; else S.starred[w] = true;
    save();
    $$('[data-action="star"]').filter(b => b.dataset.w === w).forEach(b => b.classList.toggle('on', !!S.starred[w]));
    toast(S.starred[w] ? 'Đã lưu vào sổ tay' : 'Đã bỏ khỏi sổ tay');
  },
  word: el => wordModal(el.dataset.w),
  'toggle-reading': () => { S.settings.reading = !S.settings.reading; save(); router(); },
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
  set: el => {
    const k = el.dataset.k; let v = el.dataset.v;
    if (v === 'true') v = true; else if (v === 'false') v = false;
    S.settings[k] = v; save(); applySettings(); renderRailFoot(); viewSettings();
  },
  export: () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `${L.id}-flash-tien-do-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  reset: () => {
    if (!confirm('Xóa toàn bộ XP, sao, lịch ôn tập và sổ tay? Thao tác này không hoàn tác được.')) return;
    const settings = S.settings; S = DEFAULT(); S.settings = settings; S.onboarded = true; save(); renderRailFoot(); toast('Đã xóa tiến độ'); router();
  },
};
/* Phím tắt riêng của công cụ: features.js gán KEYS[VIEW] = fn(e) */
const KEYS = {};
document.addEventListener('click', e => {
  const sp = e.target.closest('[data-speak]');
  if (sp) { e.preventDefault(); e.stopPropagation(); speak(sp.dataset.speak); return; }
  const el = e.target.closest('[data-action]');
  if (el && el.dataset.action === 'retry') { if (location.hash === el.getAttribute('href')) { e.preventDefault(); router(); } return; }
  if (!el || !ACTIONS[el.dataset.action]) return;
  if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.dataset.action === 'flip' || el.dataset.action === 'rv-flip') e.preventDefault();
  ACTIONS[el.dataset.action](el, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#modal').hidden) return closeModal();
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (VIEW === 'quiz' && QZ) {
    const q = QZ.qs[QZ.i];
    if (!QZ.answered && q.type === 'mcq' && /^[1-4]$/.test(e.key) && +e.key <= q.options.length) { e.preventDefault(); answerMCQ(+e.key - 1); }
    else if (e.key === 'Enter') { if (QZ.answered) { e.preventDefault(); nextQ(); } else if (q.type === 'order') { e.preventDefault(); tokCheck(); } }
  } else if (VIEW === 'flash' && FL) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flFlip(); }
    else if (e.key === 'ArrowRight') flMove(1);
    else if (e.key === 'ArrowLeft') flMove(-1);
    else if (e.key.toLowerCase() === 's') speak(FL.d.words[FL.i].w);
  } else if (VIEW === 'review' && RV) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!RV.flipped) rvFlip(); }
    else if (RV.flipped && ['1', '2', '3'].includes(e.key)) rvRate(['again', 'hard', 'good'][+e.key - 1]);
  } else if (KEYS[VIEW]) KEYS[VIEW](e);
});
window.addEventListener('hashchange', router);

function boot() {
  applySettings();
  renderRailFoot();
  router();
  if (!S.onboarded && !S.xp) setTimeout(openWelcome, 400);
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
}
