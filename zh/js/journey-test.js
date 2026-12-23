/* =========================================================
   HánFlash — Kiểm tra nhảy cóc: làm bài 20 câu để mở thẳng cấp sau trong Saga map.
   Route #/nhay/<cấp> (cấp = 2 hoặc 3, phải là cấp ngay sau cấp đang học). Đạt 80% thì nhảy tới màn 1 của cấp đó.
   Từ của cấp bị bỏ qua không được tính là đã học (không vào lịch ôn).
   Dùng JOURNEY_APP và lớp .jp-* của journey-play.css.
   ========================================================= */
(function () {
  const J = window.JOURNEY_APP;
  if (!J) return;
  const N = 20, PASS = 0.8;
  let T = null; // { target, from, qs, i, picked, wrong:[], right }

  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const btn = (label, act, cls = 'jp-btn') => `<button class="${cls}" data-jt="${act}">${label}</button>`;
  const region = lv => lv.isBct ? 'vanphong' : (['truong', 'daihoc', 'vanphong', 'tre'][lv.code - 1] || 'truong');

  function build(pool) {
    const kinds = canSpeak() ? ['vi', 'hz', 'listen'] : ['vi', 'hz'];
    return shuffle(pool).slice(0, N).map((w, i) => {
      const kind = kinds[i % kinds.length], key = kind === 'vi' ? 'vs' : 'hz', seen = new Set([w[key]]), others = [];
      for (const x of shuffle(pool)) { if (others.length >= 2) break; if (!seen.has(x[key])) { seen.add(x[key]); others.push(x); } }
      return { w, kind, opts: shuffle([w, ...others]) };
    });
  }

  function start(code) {
    if (!J.ready()) return J.load().then(() => start(code)).catch(() => toast('Chưa tải được dữ liệu'));
    const tr = J.track(), p = J.pos(), cur = (tr.flat[p.m] || tr.flat[tr.flat.length - 1]).lv, target = tr.levels[cur.code];
    if (!target || target.code !== +code) { toast(target ? `Bạn đang ở cấp ${cur.roman} — kiểm tra để vào cấp ${target.roman}` : 'Bạn đang ở cấp cuối rồi'); location.hash = '#/'; return; }
    const pool = cur.mans.flatMap(m => m.words);
    T = { target, from: cur, qs: build(pool), i: 0, picked: null, wrong: [], right: 0 };
    draw();
  }

  function frame(body, pct, label) {
    render(`<div class="jp" data-region="${region(T.from)}">
      <header class="jp-top"><a class="jp-x" href="#/" aria-label="Thoát về Hành trình">✕</a>
        <div class="jp-tt"><small>Kiểm tra vào cấp ${T.target.roman} · ${T.target.tag || ('HSK ' + T.target.code)}</small>
        <div class="jt-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div></div></header>
      <div class="jp-step"><span class="jp-n">${label}</span><h1>Nhảy cóc</h1></div>
      <div class="jp-body">${body}</div></div>`);
  }

  function draw() {
    const q = T.qs[T.i], w = q.w, n = T.qs.length, answered = T.picked != null;
    const prompt = q.kind === 'vi' ? `<p class="jp-hint">Chọn nghĩa đúng</p><div class="jp-card"><div class="jp-hz hz">${esc(w.hz)}</div><div class="jp-py">${esc(w.py)}</div></div>`
      : q.kind === 'hz' ? `<p class="jp-hint">Chọn chữ Hán đúng với nghĩa</p><div class="jp-card"><div class="jp-vi">${esc(w.vs)}</div></div>`
      : `<p class="jp-hint">Nghe rồi chọn chữ Hán đúng</p><div class="jp-card"><button class="jp-big" data-speak="${esc(w.hz)}" aria-label="Nghe lại">🔊</button></div>`;
    const text = o => q.kind === 'vi' ? esc(o.vs) : `<span class="hz jt-hz">${esc(o.hz)}</span>`;
    frame(`${prompt}<div class="jp-opts">${q.opts.map((o, k) => `<button class="jp-opt ${answered ? (o === w ? 'ok' : k === T.picked ? 'bad' : '') : ''}" data-jt="pick" data-k="${k}" ${answered ? 'disabled' : ''}>${text(o)}</button>`).join('')}</div>
      ${answered ? btn(T.i < n - 1 ? 'Tiếp →' : 'Xem kết quả', 'next') : ''}`, Math.round(T.i / n * 100), `Câu ${T.i + 1}/${n}`);
    if (q.kind === 'listen' && !answered) speak(w.hz);
  }

  function result() {
    const n = T.qs.length, need = Math.ceil(n * PASS);
    if (T.right >= need) return pass(n);
    const seen = new Set(), miss = T.wrong.filter(w => !seen.has(w.hz) && seen.add(w.hz)).slice(0, 8);
    render(`<div class="jp jp-done" data-region="${region(T.from)}"><div class="jp-cele">
      <h1>Chưa đạt — ${T.right}/${n} câu đúng</h1>
      <p>Cần ít nhất ${need}/${n} câu để mở cấp ${T.target.roman}. Hãy học thêm rồi thử lại nhé.</p>
      ${miss.length ? `<p class="jt-missh">Những từ cần ôn</p><ul class="jt-miss">${miss.map(w => `<li><span class="hz">${esc(w.hz)}</span><span>${esc(w.py)}<small>${esc(w.vs)}</small></span></li>`).join('')}</ul>` : ''}
      <div class="jp-row"><a class="jp-btn" href="#/">Về bản đồ</a><button class="jp-btn ghost" data-jt="retry" data-lv="${T.target.code}">Làm lại</button></div></div></div>`);
    T = null;
  }

  function pass(n) {
    const target = T.target, right = T.right;
    J.skipTo(target.code); study(30);
    if (window.HF_SYNC && HF_SYNC.afterLesson) HF_SYNC.afterLesson();
    render(`<div class="jp jp-done" data-region="${region(target)}"><div class="jp-cele">
      <h1>Chào mừng tới cấp ${target.roman}!</h1>
      <p>${right}/${n} câu đúng — bạn đã nhảy cóc sang ${target.tag || ('HSK ' + target.code)}. Từ của cấp trước không được tính là đã học.</p>
      <div class="jp-row"><a class="jp-btn" href="#/hoc/${J.href(target.mans[0])}">Vào màn 1 →</a><a class="jp-btn ghost" href="#/">Về bản đồ</a></div></div></div>`);
    T = null;
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('.jp [data-jt]');
    if (el && el.dataset.jt === 'retry') return start(el.dataset.lv);
    if (!el || !T) return;
    const a = el.dataset.jt, q = T.qs[T.i];
    if (a === 'pick') {
      if (T.picked != null) return;
      T.picked = +el.dataset.k;
      if (q.opts[T.picked] === q.w) T.right++; else T.wrong.push(q.w);
      return draw();
    }
    if (a === 'next') { T.picked = null; if (++T.i >= T.qs.length) return result(); draw(); window.scrollTo(0, 0); }
  });

  routes.unshift([/^nhay\/(\d+)$/, m => start(m[1])]);
})();
