/* =========================================================
   HánFlash — Kiểm tra nhảy cóc: làm bài ~15 câu để mở thẳng cấp sau.
   Route #/nhay/<levelId> (levelId = cấp muốn vào, phải là cấp ngay sau cấp đang học).
   Dùng JOURNEY_APP, JOURNEY_DATA và lớp .jp-* của journey-play.css.
   ========================================================= */
(function () {
  const J = window.JOURNEY_APP, D = window.JOURNEY_DATA || { levels: [] };
  if (!J) return;
  const N = 15, PASS = 0.8;
  let T = null; // { target, from, qs, i, picked, wrong:[], right }

  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const btn = (label, act, cls = 'jp-btn') => `<button class="${cls}" data-jt="${act}">${label}</button>`;

  /* Từ vựng + câu nghe chép của mọi bài trong cấp, bỏ trùng chữ Hán / nghĩa */
  function poolOf(lv) {
    const seenHz = new Set(), seenVi = new Set(), out = [];
    lv.lessons.forEach(l => [...(l.words || []), ...(l.dictation || [])].forEach(w => {
      if (!w || !w.hz || !w.vi || seenHz.has(w.hz) || seenVi.has(w.vi)) return;
      seenHz.add(w.hz); seenVi.add(w.vi); out.push(w);
    }));
    return out;
  }

  function build(pool) {
    const voice = canSpeak(), kinds = voice ? ['vi', 'hz', 'listen'] : ['vi', 'hz'];
    return shuffle(pool).slice(0, N).map((w, i) => {
      const kind = kinds[i % kinds.length];
      const others = shuffle(pool.filter(x => x.hz !== w.hz)).slice(0, 2);
      return { w, kind, opts: shuffle([w, ...others]) };
    });
  }

  function start(levelId) {
    const cur = J.levelOf(J.progress().cur), idx = D.levels.indexOf(cur), target = D.levels[idx + 1];
    if (!target || target.id !== levelId) { toast(target ? `Bạn đang ở Cấp ${cur.code} — kiểm tra để vào Cấp ${target.code}` : 'Bạn đang ở cấp cuối rồi'); location.hash = '#/'; return; }
    const pool = poolOf(cur);
    if (pool.length < 3) { toast('Chưa đủ từ để ra đề'); location.hash = '#/'; return; }
    T = { target, from: cur, qs: build(pool), i: 0, picked: null, wrong: [], right: 0 };
    draw();
  }

  function frame(body, pct, label) {
    const lv = T.from;
    render(`<div class="jp" data-region="${lv.theme}">
      <header class="jp-top"><a class="jp-x" href="#/" aria-label="Thoát về Hành trình">✕</a>
        <div class="jp-tt"><small>Kiểm tra vào Cấp ${T.target.code} · ${esc(T.target.name)}</small>
        <div class="jt-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div></div></header>
      <div class="jp-step"><span class="jp-n">${label}</span><h1>Nhảy cóc</h1></div>
      <div class="jp-body">${body}</div></div>`);
  }

  function draw() {
    const q = T.qs[T.i], w = q.w, n = T.qs.length, answered = T.picked != null;
    const label = `Câu ${T.i + 1}/${n}`;
    const prompt = q.kind === 'vi' ? `<p class="jp-hint">Chọn nghĩa đúng</p><div class="jp-card"><div class="jp-hz hz">${esc(w.hz)}</div><div class="jp-py">${esc(w.py)}</div></div>`
      : q.kind === 'hz' ? `<p class="jp-hint">Chọn chữ Hán đúng với nghĩa</p><div class="jp-card"><div class="jp-vi">${esc(w.vi)}</div></div>`
      : `<p class="jp-hint">Nghe rồi chọn chữ Hán đúng</p><div class="jp-card"><button class="jp-big" data-speak="${esc(w.hz)}" aria-label="Nghe lại">🔊</button></div>`;
    const text = o => q.kind === 'vi' ? esc(o.vi) : `<span class="hz jt-hz">${esc(o.hz)}</span>`;
    frame(`${prompt}<div class="jp-opts">${q.opts.map((o, k) => `<button class="jp-opt ${answered ? (o.hz === w.hz ? 'ok' : k === T.picked ? 'bad' : '') : ''}" data-jt="pick" data-k="${k}" ${answered ? 'disabled' : ''}>${text(o)}</button>`).join('')}</div>
      ${answered ? btn(T.i < n - 1 ? 'Tiếp →' : 'Xem kết quả', 'next') : ''}`, Math.round(T.i / n * 100), label);
    if (q.kind === 'listen' && !answered) speak(w.hz);
  }

  function result() {
    const n = T.qs.length, need = Math.ceil(n * PASS);
    if (T.right >= need) return pass(n);
    const seen = new Set(), miss = T.wrong.filter(w => !seen.has(w.hz) && seen.add(w.hz)).slice(0, 8);
    const cur = J.progress().cur;
    render(`<div class="jp jp-done" data-region="${T.from.theme}"><div class="jp-cele">
      <h1>Chưa đạt — ${T.right}/${n} câu đúng</h1>
      <p>Cần ít nhất ${need}/${n} câu để mở Cấp ${T.target.code}. Hãy học thêm rồi thử lại nhé.</p>
      ${miss.length ? `<p class="jt-missh">Những từ cần ôn</p><ul class="jt-miss">${miss.map(w => `<li><span class="hz">${esc(w.hz)}</span><span>${esc(w.py)}<small>${esc(w.vi)}</small></span></li>`).join('')}</ul>` : ''}
      <div class="jp-row"><a class="jp-btn" href="#/hoc/${cur}">Học tiếp từ bài hiện tại</a><button class="jp-btn ghost" data-jt="retry" data-lv="${T.target.id}">Làm lại</button></div></div></div>`);
    T = null;
  }

  function pass(n) {
    const p = J.progress(), first = T.target.lessons[0], from = T.from, target = T.target, right = T.right;
    from.lessons.forEach(l => { if (!p.stars[l.id]) p.stars[l.id] = 1; });
    p.cur = first.id; p.step = 1;
    study(30);
    save();
    if (window.HF_SYNC && HF_SYNC.afterLesson) HF_SYNC.afterLesson();
    render(`<div class="jp jp-done" data-region="${target.theme}"><div class="jp-cele">
      <div class="jp-stars"><i class="on">★</i><i class="on">★</i><i class="on">★</i></div>
      <h1>Chào mừng tới Cấp ${target.code}!</h1>
      <p>${right}/${n} câu đúng — bạn đã nhảy cóc sang ${esc(target.place)} · ${esc(target.name)}. ${esc(target.desc || '')}</p>
      <div class="jp-row"><a class="jp-btn" href="#/hoc/${first.id}">Vào bài ${first.id} →</a><a class="jp-btn ghost" href="#/">Về Hành trình</a></div></div></div>`);
    T = null;
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('.jp [data-jt]');
    if (el && el.dataset.jt === 'retry') return start(el.dataset.lv);
    if (!el || !T) return;
    const a = el.dataset.jt, q = T.qs[T.i];
    if (a === 'pick') {
      T.picked = +el.dataset.k;
      if (q.opts[T.picked].hz === q.w.hz) T.right++; else T.wrong.push(q.w);
      return draw();
    }
    if (a === 'next') { T.picked = null; if (++T.i >= T.qs.length) return result(); draw(); window.scrollTo(0, 0); }
  });

  routes.unshift([/^nhay\/(\w+)$/, m => start(m[1])]);
})();
