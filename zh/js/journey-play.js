/* =========================================================
   HánFlash — Trình học một màn trong Saga map (route #/hoc/<cấp>-<màn>) và ôn màn (#/on/<cấp>-<màn>).
   Một màn = 3 bước:
     N.1 Từ vựng: học theo nhóm 5 từ — xem thẻ, rồi 4 dạng bài (chọn nghĩa → chọn chữ → điền từ vào câu → nghe chọn chữ).
         Mỗi dạng phải đúng cả nhóm mới sang dạng sau; sai ở dạng N thì luyện lại các từ sai ở dạng N-1 rồi kiểm tra lại cả nhóm.
         Xong một nhóm: chen 4 câu ôn nhanh từ cũ (không tính lịch ôn). Từ học xong lên cấp nhớ 1 (ôn sau 20 phút).
     N.2 Nghe chép & dịch: nghe từ rồi gõ pinyin kèm số thanh; nghe câu ví dụ rồi chọn bản dịch tiếng Việt. Sai thì làm lại cuối lượt.
     N.3 Đặt câu: xếp các ô chữ thành câu tiếng Trung theo nghĩa tiếng Việt. Sai thì làm lại cuối lượt.
   Ôn màn: từ đến hạn — đúng ngay lần đầu thì lên 1 cấp nhớ; sai thì học lại tới khi đúng, không tự tụt cấp.
   Cuối buổi ôn hiện cảnh báo các từ sai, người học tự chọn tụt 1 cấp hoặc bỏ qua.
   ========================================================= */
(function () {
  const J = window.JOURNEY_APP;
  if (!J) return;
  let P = null;

  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const btn = (label, act, cls = 'jp-btn', extra = '') => `<button class="${cls}" data-jp="${act}" ${extra}>${label}</button>`;
  const spk = t => `<button class="jp-spk" data-speak="${esc(t)}" aria-label="Nghe">🔊</button>`;
  const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
  const uniq = a => { const s = new Set(); return a.filter(w => !s.has(w.hz) && s.add(w.hz)); };
  const voice = () => canSpeak();
  const region = m => ['truong', 'daihoc', 'vanphong'][m.lv.code - 1] || 'truong';

  /* So pinyin: cùng chữ cái và cùng chuỗi thanh (bỏ thanh nhẹ). Nhận cả "ni3 hao3" lẫn "nǐ hǎo" */
  const pyKey = s => {
    s = String(s).toLowerCase().replace(/u:/g, 'ü').replace(/v/g, 'ü');
    const tones = /[0-9]/.test(s) ? (s.match(/[1-4]/g) || []).join('') : [...s].map(c => TONE_CH[c]).filter(t => t && t < 5).join('');
    return stripTone(s).replace(/[^a-zü]/g, '') + '|' + tones;
  };

  /* ---------- Vào màn ---------- */
  function startLearn(code, no) {
    if (!J.ready()) return J.load().then(() => startLearn(code, no)).catch(() => toast('Chưa tải được dữ liệu'));
    const m = J.manOf(code, no);
    if (!m) { location.hash = '#/'; return; }
    const s = J.manState(m);
    if (s === 'done') { location.hash = `#/on/${J.href(m)}`; return; }
    if (s === 'todo' && J.PREVIEW) { P = { mode: 'learn', preview: true, m, sub: 1, batches: chunk(m.words, 5), b: 0, mistakes: 0 }; return enterSub(); }
    if (s !== 'now') { toast(`🔒 Màn ${no} chưa mở`); location.hash = '#/'; return; }
    if (J.blocked()) { toast(`🔒 Có ${J.dueMans().length} màn đến hạn ôn — ôn trước rồi học màn mới`); location.hash = '#/'; return; }
    const p = J.pos();
    P = { mode: 'learn', m, sub: p.sub, batches: chunk(m.words, 5), b: p.b || 0, mistakes: 0 };
    enterSub();
  }
  function enterSub() {
    window.scrollTo(0, 0);
    if (P.sub === 1) return startBatch();
    if (P.sub === 2) {
      const ws = shuffle(P.m.words);
      P.q = [...ws.map(w => ({ kind: 'dict', w })), ...shuffle(ws.filter(w => w.s && w.s.vi)).map(w => ({ kind: 'tr', w }))];
    } else {
      P.q = shuffle(P.m.words.filter(w => w.s && w.s.vi && w.s.tiles.length >= 2)).map(w => ({ kind: 'order', w }));
    }
    P.i = 0; P.total = P.q.length; P.okCount = 0;
    if (!P.q.length) return nextSub();
    resetQ(); draw(); autoplay();
  }
  function nextSub() {
    if (P.sub < 3) { P.sub++; if (!P.preview) J.savePos({ sub: P.sub, b: 0 }); study(10); return enterSub(); }
    complete();
  }

  /* ---------- N.1 Từ vựng: một nhóm 5 từ ---------- */
  const DT = ['mean', 'hz', 'cloze', 'listen'];
  const typeFor = (t, w) => t === 'cloze' && !(w.s && w.s.zh.includes(w.hz)) ? 'mean' : t === 'listen' && !voice() ? 'hz' : t;
  function startBatch() {
    if (P.b >= P.batches.length) return nextSub();
    const batch = P.batches[P.b];
    Object.assign(P, { phase: 'browse', batch, active: batch.slice(), i: 0 });
    draw(); speak(batch[0].hz);
  }
  function startDrills() {
    if (!P.active.length) return batchDone();
    Object.assign(P, { phase: 'drill', t: 0, round: 'test', q: shuffle(P.active).map(w => ({ kind: typeFor(DT[0], w), w })), i: 0, wrong: [] });
    resetQ(); draw(); autoplay();
  }
  function endRound() {
    if (P.round === 'test') {
      if (P.wrong.length) {
        const fix = uniq(P.wrong);
        P.round = 'fix'; P.wrong = [];
        P.q = shuffle(fix).map(w => ({ kind: P.t === 0 ? 'card' : typeFor(DT[P.t - 1], w), w }));
      } else if (++P.t >= DT.length) return batchDone();
      else P.q = shuffle(P.active).map(w => ({ kind: typeFor(DT[P.t], w), w }));
    } else {
      P.round = 'test';
      P.q = shuffle(P.active).map(w => ({ kind: typeFor(DT[P.t], w), w }));
    }
    P.i = 0; resetQ(); draw(); autoplay();
  }
  function batchDone() {
    P.active.forEach(w => J.learned(w.hz));
    P.b++; if (!P.preview) J.savePos({ b: P.b }); study(10);
    // Ôn nhanh 4 từ cũ (không tính lịch ôn) nếu đã có từ 4 từ học trước đó
    const before = J.track().flat.slice(0, P.m.g + 1).flatMap(m => m.words).filter(w => J.mem(w.hz) && !P.batch.includes(w));
    if (before.length >= 4 && P.b < P.batches.length) {
      Object.assign(P, { phase: 'quick', q: shuffle(before).slice(0, 4).map(w => ({ kind: 'mean', w })), i: 0 });
      resetQ(); return draw();
    }
    startBatch();
  }

  /* ---------- Câu hỏi chung ---------- */
  function resetQ() { Object.assign(P, { picked: null, opts: null, typed: '', msg: '', done: false, shown: false, built: [], pool: null }); }
  const levelWords = () => uniq([...P.m.words, ...P.m.lv.mans.flatMap(m => m.words)]);
  function makeOpts(q) {
    const w = q.w;
    if (q.kind === 'tr') {
      const seen = new Set([w.s.vi]), out = [];
      for (const x of shuffle(levelWords())) { if (out.length >= 2) break; if (x.s && x.s.vi && !seen.has(x.s.vi)) { seen.add(x.s.vi); out.push(x); } }
      return shuffle([w, ...out]);
    }
    const key = q.kind === 'mean' ? 'vs' : 'hz', seen = new Set([w[key]]), out = [];
    const near = shuffle(P.m.words.filter(x => x.hz !== w.hz)), far = shuffle(levelWords().filter(x => x.hz !== w.hz));
    for (const x of [...near, ...far]) { if (out.length >= 2) break; if (!seen.has(x[key])) { seen.add(x[key]); out.push(x); } }
    return shuffle([w, ...out]);
  }

  function header(title, sub, pct) {
    const m = P.m, all = P.mode === 'learn' ? ((P.sub - 1) * 100 + pct) / 3 : pct; // một thanh liền cho cả 3 bước
    return `<header class="jp-top"><a class="jp-x" href="#/" aria-label="Thoát về Hành trình">✕</a>
      <div class="jp-tt"><small>${J.label(m)} · HSK ${m.lv.code} · ${m.words.length} từ${P.mode === 'learn' ? ` · bước ${P.sub}/3` : ''}</small>
      <div class="jt-bar jt-long" role="progressbar" aria-label="Tiến độ màn" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(all)}"><i style="width:${all}%"></i></div></div></header>
      <div class="jp-step"><span class="jp-n">${sub}</span><h1>${title}</h1></div>`;
  }
  function frame(body, title, sub, pct) {
    render(`<div class="jp sg" data-region="${region(P.m)}">${header(title, sub, pct)}<div class="jp-body">${body}</div></div>`);
  }
  const wordCard = w => `<div class="jp-card sg-card"><div class="jp-hz hz">${esc(w.hz)}</div>
    <div class="jp-py">${esc(w.py)} ${spk(w.hz)}</div>${w.hv ? `<div class="sg-hv">Hán Việt: ${esc(w.hv)}</div>` : ''}
    <div class="jp-vi">${esc(w.vi)}</div>
    ${w.s ? `<div class="sg-ex"><div class="hz">${esc(w.s.zh)} ${spk(w.s.zh)}</div><small>${esc(w.s.py)}</small><small>${esc(w.s.vi || w.s.en)}</small></div>` : ''}</div>`;

  function draw() {
    if (P.mode === 'review') return drawReview();
    const q = P.q && P.q[P.i], subT = `${P.m.no}.${P.sub} ${J.SUB_NAMES[P.sub - 1]}`;
    if (P.sub === 1) {
      const nb = P.batches.length, bi = `Nhóm ${P.b + 1}/${nb}`, base = P.b / nb * 100;
      if (P.phase === 'browse') {
        const x = P.batch[P.i];
        return frame(`<p class="jp-hint">Từ mới ${P.i + 1}/${P.batch.length} — nghe, đọc theo rồi ghi nhớ</p>${wordCard(x)}
          <div class="jp-row">${btn('Đã biết từ này', 'known', 'jp-btn ghost')}${btn(P.i < P.batch.length - 1 ? 'Từ tiếp →' : 'Bắt đầu luyện →', 'browse-next')}</div>`,
          subT, bi, base + 100 / nb * .25 * (P.i / P.batch.length));
      }
      if (P.phase === 'quick') return frame(question(q, 'Ôn nhanh từ cũ — chọn nghĩa đúng'), subT, `${bi} · ôn nhanh ${P.i + 1}/${P.q.length}`, base + 100 / nb * .95);
      const lbl = P.round === 'fix' ? `Luyện lại từ sai · ${P.i + 1}/${P.q.length}` : `Dạng ${P.t + 1}/4 · ${P.i + 1}/${P.q.length}`;
      return frame(question(q), subT, `${bi} · ${lbl}`, base + 100 / nb * (.25 + .7 * (P.t / 4)));
    }
    const pct = Math.round(P.okCount / Math.max(1, P.total) * 100);
    return frame(question(q), subT, `${Math.min(P.okCount + 1, P.total)}/${P.total}${P.q.length - P.i > P.total - P.okCount ? ' · có câu làm lại' : ''}`, pct);
  }

  function question(q, hint) {
    const w = q.w, k = q.kind, answered = P.picked != null;
    const next = answered || P.done ? btn('Tiếp →', 'next') : '';
    const msg = P.msg ? `<p class="jp-msg ${P.msgOk ? 'ok' : 'bad'}">${P.msg}</p>` : '';
    if (k === 'card') return `<p class="jp-hint">Xem lại từ bạn vừa sai</p>${wordCard(w)}${btn('Đã nhớ →', 'next')}`;
    if (k === 'dict') {
      const show = !voice() || P.done;
      return `<p class="jp-hint">Nghe rồi gõ pinyin kèm số thanh, ví dụ <b>ni3 hao3</b></p>
        <div class="jp-card">${voice() ? `<button class="jp-big" data-speak="${esc(w.hz)}" aria-label="Nghe lại">🔊</button>` : ''}
          ${show ? `<div class="jp-hz hz">${esc(w.hz)}</div>` : ''}<div class="jp-vi">${esc(w.vs)}</div></div>
        <form class="jp-form" data-jp-form="dict"><input id="jpIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="pinyin + số thanh" aria-label="Pinyin" ${P.done ? 'disabled' : ''} value="${esc(P.typed)}">
          ${P.done ? '' : '<button class="jp-btn" type="submit">Kiểm tra</button>'}</form>${msg}${next}`;
    }
    if (k === 'order') {
      if (!P.pool) { const base = w.s.tiles.map((t, i) => ({ t, i })); let s = shuffle(base); for (let n = 0; n < 5 && s.every((x, i) => x.i === i); n++) s = shuffle(base); P.pool = s; }
      const left = P.pool.filter(x => !P.built.includes(x));
      return `<p class="jp-hint">Xếp các ô thành câu tiếng Trung có nghĩa:</p><div class="jp-card"><div class="jp-vi">${esc(w.s.vi)}</div></div>
        <div class="sg-line" aria-label="Câu của bạn">${P.built.map(x => `<button class="sg-tile on" data-jp="unpick" data-i="${x.i}" ${P.done ? 'disabled' : ''}>${esc(x.t)}</button>`).join('') || '<span class="sg-ph">Bấm các ô bên dưới theo đúng thứ tự</span>'}</div>
        <div class="sg-pool">${left.map(x => `<button class="sg-tile" data-jp="tile" data-i="${x.i}" ${P.done ? 'disabled' : ''}>${esc(x.t)}</button>`).join('')}</div>
        ${P.done ? `<div class="sg-ans"><div class="hz">${esc(w.s.zh)} ${spk(w.s.zh)}</div><small>${esc(w.s.py)}</small></div>` : ''}
        ${msg}${P.done ? next : btn('Kiểm tra', 'check-order', 'jp-btn', left.length ? 'disabled' : '')}`;
    }
    if (!P.opts) P.opts = makeOpts(q);
    let prompt = '';
    if (k === 'mean') prompt = `<p class="jp-hint">${hint || 'Chọn nghĩa đúng'}</p><div class="jp-card"><div class="jp-hz hz">${esc(w.hz)}</div><div class="jp-py">${esc(w.py)} ${spk(w.hz)}</div></div>`;
    if (k === 'hz') prompt = `<p class="jp-hint">Chọn chữ Hán đúng với nghĩa</p><div class="jp-card"><div class="jp-vi">${esc(w.vs)}</div></div>`;
    if (k === 'cloze') prompt = `<p class="jp-hint">Chọn từ điền vào chỗ trống</p><div class="jp-card"><div class="sg-cloze hz">${w.s.zh.split(w.hz).map(esc).join('<b class="sg-gap">＿＿</b>')}</div>${w.s.vi ? `<div class="jp-vi sg-sm">${esc(w.s.vi)}</div>` : ''}</div>`;
    if (k === 'listen') prompt = `<p class="jp-hint">Nghe rồi chọn chữ Hán đúng</p><div class="jp-card"><button class="jp-big" data-speak="${esc(w.hz)}" aria-label="Nghe lại">🔊</button></div>`;
    if (k === 'tr') prompt = `<p class="jp-hint">Nghe câu rồi chọn bản dịch đúng</p><div class="jp-card">${voice() ? `<button class="jp-big" data-speak="${esc(w.s.zh)}" aria-label="Nghe lại">🔊</button>` : ''}
      ${P.shown || answered || !voice() ? `<div class="sg-cloze hz">${esc(w.s.zh)}</div><small class="sg-py">${esc(w.s.py)}</small>` : btn('Hiện chữ', 'show', 'jp-btn ghost sg-show')}</div>`;
    const text = o => k === 'mean' ? esc(o.vs) : k === 'tr' ? esc(o.s.vi) : `<span class="hz jt-hz">${esc(o.hz)}</span>`;
    return `${prompt}<div class="jp-opts">${P.opts.map((o, i) => `<button class="jp-opt ${answered ? (o === w ? 'ok' : i === P.picked ? 'bad' : '') : ''}" data-jp="pick" data-k="${i}" ${answered ? 'disabled' : ''}>${text(o)}</button>`).join('')}</div>${msg}${next}`;
  }

  /* Ghi nhận đúng/sai cho câu hiện tại */
  function grade(ok) {
    const q = P.q[P.i];
    if (P.mode === 'review') return reviewGrade(q, ok);
    if (!ok) P.mistakes++;
    if (P.sub === 1) {
      if (P.phase === 'drill' && !ok) { if (P.round === 'test') P.wrong.push(q.w); else P.q.push({ ...q }); }
      return;
    }
    if (ok) P.okCount++; else P.q.push({ ...q });
  }
  function next() {
    if (P.mode === 'review') return reviewNext();
    if (++P.i < P.q.length) { resetQ(); draw(); autoplay(); return; }
    if (P.sub === 1) { if (P.phase === 'quick') return startBatch(); return endRound(); }
    nextSub();
  }
  function autoplay() {
    const q = P && P.q && P.q[P.i];
    if (!q) return;
    if (q.kind === 'listen' || q.kind === 'dict') speak(q.w.hz);
    if (q.kind === 'tr') speak(q.w.s.zh);
    if (q.kind === 'dict') { const i = $('#jpIn'); i && i.focus(); }
  }
  const starRow = m => `<div class="jp-stars sg-stars" aria-label="${J.manStars(m)}/6 sao">${[1, 2, 3, 4, 5, 6].map(k => `<i class="${k <= J.manStars(m) ? 'on' : ''}">★</i>`).join('')}</div>`;

  function complete() {
    const m = P.m, mistakes = P.mistakes;
    J.finishMan(m); study(10);
    const nx = J.track().flat[m.g + 1], newLv = nx && nx.lv !== m.lv;
    render(`<div class="jp jp-done" data-region="${region(m)}">
      <div class="jp-cele">${starRow(m)}
        <h1>Xong ${J.label(m)}!</h1>
        <p>${m.words.length} từ · ${mistakes} lần sai. Các từ mới đang ở cấp nhớ "${J.MEM_NAMES[1]}" — ôn lần đầu sau 20 phút.
          Sao của màn bằng cấp nhớ thấp nhất trong màn và tăng mỗi lần bạn ôn đúng hạn (6 sao = "Không quên").</p>
        ${newLv ? `<p><b>Bạn đã mở cấp ${nx.lv.roman} · HSK ${nx.lv.code}!</b></p>` : ''}
        <div class="jp-row">${nx ? `<a class="jp-btn" href="#/hoc/${J.href(nx)}">Màn tiếp theo →</a>` : ''}<a class="jp-btn ghost" href="#/">Về bản đồ</a></div></div></div>`);
    P = null;
  }

  /* ---------- Ôn màn ---------- */
  const RT = ['mean', 'listen', 'dict', 'hz'];
  function startReview(code, no) {
    if (!J.ready()) return J.load().then(() => startReview(code, no)).catch(() => toast('Chưa tải được dữ liệu'));
    const m = J.manOf(code, no);
    if (!m || !J.manStarted(m)) { toast('Màn này chưa học'); location.hash = '#/'; return; }
    let ws = J.dueWordsOf(m), practice = false;
    if (!ws.length) { ws = m.words.filter(w => J.mem(w.hz)); practice = true; }
    const q = shuffle(ws).map((w, i) => { let kind = RT[i % RT.length]; if (kind === 'listen' && !voice()) kind = 'hz'; return { kind, w, first: true }; });
    P = { mode: 'review', m, practice, q, i: 0, total: q.length, okCount: 0, good: [], bad: [] };
    resetQ(); draw(); autoplay();
  }
  function drawReview() {
    const q = P.q[P.i], pct = Math.round(P.okCount / Math.max(1, P.total) * 100);
    const title = P.practice ? 'Luyện thêm' : 'Ôn đến hạn';
    const sub = `${Math.min(P.okCount + 1, P.total)}/${P.total}${P.practice ? ' · chưa đến hạn, không tính lịch ôn' : ''}${q.first ? '' : ' · học lại'}`;
    if (q.kind === 'relearn') return frame(`<p class="jp-hint">Bạn vừa trả lời sai — xem lại, câu này sẽ hỏi lại ở cuối lượt</p>${wordCard(q.w)}${btn('Đã nhớ →', 'next')}`, title, sub, pct);
    frame(question(q), title, sub, pct);
  }
  function reviewGrade(q, ok) {
    if (ok) { P.okCount++; if (q.first && !P.practice) P.good.push(q.w); return; }
    if (q.first && !P.bad.includes(q.w)) P.bad.push(q.w);
    // Học lại: xem thẻ rồi hỏi lại ở cuối lượt (không tự tụt cấp)
    P.q.push({ kind: 'relearn', w: q.w }, { kind: q.kind, w: q.w, first: false });
  }
  function reviewNext() {
    if (++P.i < P.q.length) { resetQ(); draw(); autoplay(); return; }
    reviewDone();
  }
  function reviewDone() {
    const m = P.m;
    if (!P.practice) { P.good.filter(w => !P.bad.includes(w)).forEach(w => J.promote(w.hz)); P.bad.forEach(w => J.keep(w.hz)); }
    study(Math.max(2, P.total));
    save();
    const bad = P.practice ? [] : P.bad;
    P = { mode: 'warn', m, bad };
    render(`<div class="jp jp-done" data-region="${region(m)}"><div class="jp-cele">${starRow(m)}
      <h1>${bad.length ? `⚠️ Sai ${bad.length} từ khi ôn` : 'Ôn xong!'}</h1>
      ${bad.length ? `<p>Các từ này đã được học lại và giữ nguyên cấp nhớ. Nếu thấy mình chưa thật sự nhớ, hãy chọn tụt 1 cấp để được ôn sớm hơn.</p>
        <ul class="jt-miss sg-warn">${bad.map((w, i) => { const l = (J.mem(w.hz) || { l: 1 }).l; return `<li><label><input type="checkbox" data-drop="${i}" ${l > 1 ? '' : 'disabled'}><span class="hz">${esc(w.hz)}</span>
          <span>${esc(w.py)}<small>${esc(w.vs)} · ${J.MEM_NAMES[l]}${l > 1 ? ` → tụt về ${J.MEM_NAMES[l - 1]}` : ' (đã ở cấp thấp nhất)'}</small></span></label></li>`; }).join('')}</ul>
        <div class="jp-row">${btn('Tụt cấp các từ đã chọn', 'warn-drop')}${btn('Bỏ qua, giữ cấp', 'warn-skip', 'jp-btn ghost')}</div>`
        : `<p>${J.label(m)} đang có ${J.manStars(m)}/6 sao. Lần ôn tới sẽ hiện trên bản đồ khi đến hạn.</p><div class="jp-row"><a class="jp-btn" href="#/">Về bản đồ</a></div>`}
      </div></div>`);
  }

  /* ---------- Sự kiện ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('.jp [data-jp]');
    if (!el || !P) return;
    const a = el.dataset.jp, q = P.q && P.q[P.i];
    if (a === 'warn-drop' || a === 'warn-skip') {
      if (a === 'warn-drop') document.querySelectorAll('[data-drop]').forEach(c => { if (c.checked) J.drop(P.bad[+c.dataset.drop].hz); });
      save(); toast(a === 'warn-drop' ? 'Đã cập nhật cấp nhớ' : 'Giữ nguyên cấp nhớ'); P = null; location.hash = '#/'; return;
    }
    if (a === 'known') { const w = P.batch[P.i]; J.known(w.hz); P.active = P.active.filter(x => x !== w); save(); toast(`Đã đánh dấu biết ${w.hz}`); }
    if (a === 'known' || a === 'browse-next') {
      if (++P.i >= P.batch.length) return startDrills();
      draw(); return speak(P.batch[P.i].hz);
    }
    if (a === 'show') { P.shown = true; return draw(); }
    if (a === 'pick') {
      if (P.picked != null) return;
      P.picked = +el.dataset.k; const ok = P.opts[P.picked] === q.w;
      grade(ok);
      if (ok) speak(q.kind === 'tr' ? q.w.s.zh : q.w.hz);
      return draw();
    }
    if (a === 'tile' || a === 'unpick') {
      const x = P.pool.find(t => t.i === +el.dataset.i);
      if (a === 'tile') P.built.push(x); else P.built = P.built.filter(t => t !== x);
      return draw();
    }
    if (a === 'check-order') {
      const ok = P.built.map(x => x.t).join('') === q.w.s.tiles.join('');
      P.done = true; P.msgOk = ok; P.msg = ok ? '✓ Chính xác!' : 'Chưa đúng — câu đúng ở trên. Câu này sẽ hỏi lại ở cuối lượt.';
      grade(ok); speak(q.w.s.zh); return draw();
    }
    if (a === 'next') return next();
  });
  document.addEventListener('submit', e => {
    if (!e.target.matches('[data-jp-form="dict"]')) return;
    e.preventDefault();
    if (!P || P.done) return;
    const q = P.q[P.i], v = ($('#jpIn') || {}).value || '';
    P.typed = v;
    if (!v.trim()) return;
    const ok = pyKey(v) === pyKey(q.w.py);
    P.done = true; P.msgOk = ok;
    P.msg = ok ? '✓ Chính xác!' : `Đáp án: <b>${esc(q.w.py)}</b> (${esc(q.w.hz)}) — câu này sẽ hỏi lại ở cuối lượt`;
    grade(ok); speak(q.w.hz); draw();
    const b = $('.jp [data-jp="next"]'); b && b.focus();
  });

  routes.unshift([/^hoc\/(\d+)-(\d+)$/, m => startLearn(+m[1], +m[2])], [/^on\/(\d+)-(\d+)$/, m => startReview(+m[1], +m[2])]);
})();
