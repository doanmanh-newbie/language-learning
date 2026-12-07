/* =========================================================
   HánFlash — Trình học một bài trong Hành trình: 6 chặng ngắn, lưu sau từng chặng.
   Route #/hoc/<id>. Dùng JOURNEY_APP (journey.js) và các hàm chung của app.js/learn.js.
   ========================================================= */
(function () {
  const J = window.JOURNEY_APP;
  let P = null; // { id, l, step, mistakes, i, phase, ... }

  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const btn = (label, act, cls = 'jp-btn', extra = '') => `<button class="${cls}" data-jp="${act}" ${extra}>${label}</button>`;
  const spk = t => `<button class="jp-spk" data-speak="${esc(t)}" aria-label="Nghe">🔊</button>`;

  function start(id) {
    const l = J.lesson(id), s = J.stateOf(id);
    if (!l) return render(`<div class="empty"><span class="hz">迷</span><h2>Không có bài ${esc(id)}</h2><a class="btn" href="#/">Về Hành trình</a></div>`);
    if (s === 'todo' || s === 'lock') { toast(`🔒 Bài ${id} chưa mở`); location.hash = '#/'; return; }
    P = { id, l, step: J.isCurrent(id) ? J.progress().step : 1, mistakes: 0 };
    enter();
  }
  function enter() {
    Object.assign(P, { i: 0, phase: 'learn', shown: false, tries: 0, done: false, heard: false });
    if (P.step === 1) P.items = J.previousWords(P.id).slice(0, 5);
    if (P.step === 2 || P.step === 3) { P.items = P.l.words.slice((P.step - 2) * 3, (P.step - 1) * 3); }
    if (P.step === 5) P.items = P.l.dictation;
    if (P.step === 6) P.items = P.l.speak;
    Object.assign(P, { opts: null, picked: null, msg: '', typed: '', listening: false });
    draw();
    if ([2, 3, 5].includes(P.step) && P.items.length) speak(P.items[0].hz);
  }
  function nextStep() {
    if (P.step < 6) { P.step++; J.saveStep(P.id, P.step); enter(); window.scrollTo(0, 0); }
    else complete();
  }

  function frame(body) {
    const lv = P.l.lv;
    const dots = J.STEP_NAMES.map((n, k) => `<i class="${k < P.step - 1 ? 'on' : k === P.step - 1 ? 'cur' : ''}" title="${n}"></i>`).join('');
    render(`<div class="jp" data-region="${lv.theme}">
      <header class="jp-top"><a class="jp-x" href="#/" aria-label="Về Hành trình">✕</a>
        <div class="jp-tt"><small>Bài ${P.l.id} · ${esc(P.l.title)}</small><div class="jp-dots" aria-label="Chặng ${P.step}/6">${dots}</div></div></header>
      <div class="jp-step"><span class="jp-n">Chặng ${P.step}/6</span><h1>${J.STEP_NAMES[P.step - 1]}</h1></div>
      <div class="jp-body">${body}</div></div>`);
  }
  const wordCard = (w, showVi) => `<div class="jp-card"><div class="jp-hz hz">${esc(w.hz)}</div><div class="jp-py">${esc(w.py)} ${spk(w.hz)}</div>
    ${showVi ? `<div class="jp-vi">${esc(w.vi)}</div>` : ''}</div>`;

  function draw() {
    const s = P.step, it = P.items;
    if (s === 1) {
      if (!it.length) return frame(`<div class="jp-card"><div class="jp-hz hz">开始</div><p class="jp-vi">Bài đầu tiên — chưa có từ cũ để ôn.<br>Mục tiêu: ${esc(P.l.goal || '')}</p></div>${btn('Bắt đầu học →', 'next')}`);
      const w = it[P.i];
      return frame(`<p class="jp-hint">Bạn còn nhớ nghĩa từ này? (${P.i + 1}/${it.length})</p>${wordCard(w, P.shown)}
        ${P.shown ? `<div class="jp-row">${btn('Chưa nhớ', 'rv-again', 'jp-btn ghost')}${btn('Nhớ rồi ✓', 'rv-good')}</div>` : btn('Xem nghĩa', 'reveal')}`);
    }
    if (s === 2 || s === 3) {
      if (P.phase === 'learn') {
        const w = it[P.i];
        return frame(`<p class="jp-hint">Từ mới ${P.i + 1}/${it.length} — nghe và đọc theo</p>${wordCard(w, true)}${btn(P.i < it.length - 1 ? 'Từ tiếp →' : 'Kiểm tra nhanh →', 'learn-next')}`);
      }
      const w = it[P.i];
      if (!P.opts) { const others = shuffle(P.l.words.filter(x => x.hz !== w.hz)).slice(0, 2); P.opts = shuffle([w, ...others]); }
      return frame(`<p class="jp-hint">Chọn nghĩa đúng (${P.i + 1}/${it.length})</p>
        <div class="jp-card"><div class="jp-hz hz">${esc(w.hz)}</div><div class="jp-py">${esc(w.py)} ${spk(w.hz)}</div></div>
        <div class="jp-opts">${P.opts.map((o, k) => `<button class="jp-opt ${P.picked != null ? (o.hz === w.hz ? 'ok' : k === P.picked ? 'bad' : '') : ''}" data-jp="pick" data-k="${k}" ${P.picked != null ? 'disabled' : ''}>${esc(o.vi)}</button>`).join('')}</div>
        ${P.picked != null ? btn('Tiếp →', 'quiz-next') : ''}`);
    }
    if (s === 4) {
      const d = P.l.dialogue;
      return frame(`<p class="jp-hint">Bấm 🔊 để nghe từng câu</p><div class="jp-dlg">${d.map(x => `<div class="jp-bub ${x.who === 'B' ? 'b' : 'a'}">
        <span class="jp-who">${esc(x.who)}</span><div><div class="hz jp-bhz">${esc(x.hz)} ${spk(x.hz)}</div><small class="jp-bpy">${esc(x.py)}</small><small class="jp-bvi">${esc(x.vi)}</small></div></div>`).join('')}</div>
        <div class="jp-row">${btn('▶ Nghe cả đoạn', 'play-all', 'jp-btn ghost')}${btn('Tiếp →', 'next')}</div>`);
    }
    if (s === 5) {
      const w = it[P.i], voice = canSpeak();
      return frame(`<p class="jp-hint">Nghe rồi gõ pinyin kèm số thanh, ví dụ <b>ni3 hao3</b> (${P.i + 1}/${it.length})</p>
        <div class="jp-card"><button class="jp-big" data-speak="${esc(w.hz)}" aria-label="Nghe lại">🔊</button>
          ${!voice || P.done ? `<div class="jp-hz hz">${esc(w.hz)}</div>` : ''}<div class="jp-vi">${esc(w.vi)}</div></div>
        <form class="jp-form" data-jp-form="dict"><input id="jpIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="pinyin + số thanh" aria-label="Pinyin" ${P.done ? 'disabled' : ''} value="${esc(P.typed || '')}">
          ${P.done ? '' : '<button class="jp-btn" type="submit">Kiểm tra</button>'}</form>
        ${P.msg ? `<p class="jp-msg ${P.msgOk ? 'ok' : 'bad'}">${P.msg}</p>` : ''}${P.done ? btn('Tiếp →', 'dict-next') : ''}`);
    }
    if (s === 6) {
      const w = it[P.i], sr = window.SpeechRecognition || window.webkitSpeechRecognition;
      return frame(`<p class="jp-hint">Nghe mẫu rồi nói theo (${P.i + 1}/${it.length})</p>${wordCard(w, true)}
        ${P.msg ? `<p class="jp-msg ${P.msgOk ? 'ok' : 'bad'}">${P.msg}</p>` : ''}
        ${P.done ? btn(P.i < it.length - 1 ? 'Câu tiếp →' : 'Hoàn thành bài 🎉', 'speak-next')
          : sr ? `<div class="jp-row">${btn('🎤 Bấm rồi nói', 'mic', 'jp-btn', P.listening ? 'disabled' : '')}${btn('Bỏ qua', 'self-ok', 'jp-btn ghost')}</div>`
          : `<p class="jp-hint">Trình duyệt không nghe được giọng nói — hãy tự nói to rồi tự chấm.</p><div class="jp-row">${btn('Chưa ổn', 'self-bad', 'jp-btn ghost')}${btn('Mình nói được ✓', 'self-ok')}</div>`}`);
    }
  }

  const norm = s => String(s).toLowerCase().replace(/ü|u:/g, 'v').replace(/[^a-z0-9]/g, '').replace(/5/g, '');
  function checkDict() {
    const w = P.items[P.i], v = ($('#jpIn') || {}).value || '';
    P.typed = v;
    if (!v.trim()) return;
    if (norm(v) === norm(w.py)) { P.done = true; P.msgOk = true; P.msg = '✓ Chính xác!'; remember(w.hz, 'good'); }
    else if (!P.tries) { P.tries = 1; P.mistakes++; P.msgOk = false; P.msg = 'Chưa đúng — nghe lại và thử thêm lần nữa.'; speak(w.hz); }
    else { P.done = true; P.msgOk = false; P.msg = `Đáp án: <b>${esc(w.py)}</b> (${esc(w.hz)})`; remember(w.hz, 'again'); }
    draw();
    if (!P.done) { const i = $('#jpIn'); i && i.focus(); }
  }
  function listen() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, w = P.items[P.i], here = location.hash;
    const r = new SR(); r.lang = 'zh-CN'; r.interimResults = false; r.maxAlternatives = 3;
    P.listening = true; P.msg = '🎤 Đang nghe…'; P.msgOk = true; draw();
    const target = w.hz.replace(/[^\u4e00-\u9fff]/g, '');
    r.onresult = e => {
      if (location.hash !== here || !P) return;
      const alts = [...e.results[0]].map(a => a.transcript.replace(/[^\u4e00-\u9fff]/g, ''));
      const best = Math.max(...alts.map(a => lcs(a, target) / Math.max(1, target.length)));
      if (best >= 0.6) { P.done = true; P.msgOk = true; P.msg = `✓ Tốt lắm! Máy nghe được: ${esc(alts[0])}`; }
      else { P.msgOk = false; P.msg = `Máy nghe được “${esc(alts[0] || '…')}” — thử lại nhé.`; }
    };
    r.onerror = () => { P.msgOk = false; P.msg = 'Không nghe rõ (hoặc chưa cho phép micro) — thử lại hoặc bấm Bỏ qua.'; };
    r.onend = () => { if (location.hash !== here || !P) return; P.listening = false; draw(); };
    try { r.start(); } catch (e) { P.listening = false; P.msg = 'Không bật được micro.'; draw(); }
  }

  function complete() {
    const before = P.l.lv, stars = P.mistakes <= 1 ? 3 : P.mistakes <= 3 ? 2 : 1, wasCur = J.isCurrent(P.id);
    J.finish(P.id, stars);
    const nid = J.nextId(P.id), nl = nid && J.lesson(nid), newLevel = wasCur && nl && nl.lv !== before;
    render(`<div class="jp jp-done" data-region="${(newLevel ? nl.lv : before).theme}">
      <div class="jp-cele"><div class="jp-stars">${[1, 2, 3].map(k => `<i class="${k <= stars ? 'on' : ''}">★</i>`).join('')}</div>
        <h1>${newLevel ? `Chào mừng tới Cấp ${nl.lv.code}!` : 'Xong bài rồi!'}</h1>
        <p>${newLevel ? `Bạn đã sang ${esc(nl.lv.place)} · ${esc(nl.lv.name)}. ${esc(nl.lv.desc || '')}` : `Bài ${P.l.id} · ${esc(P.l.title)} — ${P.mistakes} lỗi · +30 XP`}</p>
        <div class="jp-row">${nl && J.stateOf(nid) !== 'lock' && J.stateOf(nid) !== 'todo' ? `<a class="jp-btn" href="#/hoc/${nid}">Bài tiếp theo →</a>` : ''}<a class="jp-btn ghost" href="#/">Về Hành trình</a></div></div></div>`);
    P = null;
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('.jp [data-jp]');
    if (!el || !P) return;
    const a = el.dataset.jp, w = P.items && P.items[P.i];
    if (a === 'next') return nextStep();
    if (a === 'reveal') { P.shown = true; speak(w.hz); return draw(); }
    if (a === 'rv-good' || a === 'rv-again') { remember(w.hz, a === 'rv-good' ? 'good' : 'again'); save(); P.shown = false;
      if (++P.i >= P.items.length) return nextStep(); return draw(); }
    if (a === 'learn-next') { if (++P.i >= P.items.length) { P.phase = 'quiz'; P.i = 0; } else speak(P.items[P.i].hz); return draw(); }
    if (a === 'pick') { const ok = P.opts[+el.dataset.k].hz === w.hz; P.picked = +el.dataset.k; if (!ok) P.mistakes++;
      remember(w.hz, ok ? 'good' : 'again'); return draw(); }
    if (a === 'quiz-next') { P.opts = null; P.picked = null; if (++P.i >= P.items.length) { save(); return nextStep(); } return draw(); }
    if (a === 'play-all') { const d = P.l.dialogue, here = location.hash; let i = 0; const nx = () => { if (i < d.length && location.hash === here) speakThen(d[i++].hz, () => setTimeout(nx, 400)); }; return nx(); }
    if (a === 'dict-next') { Object.assign(P, { done: false, tries: 0, msg: '', typed: '' }); if (++P.i >= P.items.length) { save(); return nextStep(); }
      draw(); speak(P.items[P.i].hz); const i = $('#jpIn'); return i && i.focus(); }
    if (a === 'mic') return listen();
    if (a === 'self-ok') { P.done = true; P.msg = ''; return draw(); }
    if (a === 'self-bad') { P.msgOk = false; P.msg = 'Nghe lại mẫu 🔊 rồi thử nói chậm hơn.'; speak(w.hz); return draw(); }
    if (a === 'speak-next') { Object.assign(P, { done: false, msg: '' }); if (++P.i >= P.items.length) return complete(); return draw(); }
  });
  document.addEventListener('submit', e => {
    if (!e.target.matches('[data-jp-form="dict"]')) return;
    e.preventDefault(); if (P && !P.done) checkDict();
  });

  routes.unshift([/^hoc\/(\d+\.\d+)$/, m => start(m[1])]);
})();
