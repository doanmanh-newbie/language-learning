/* Khung chung cho 3 phương án "bản đồ gọn → mở rộng" (g-a/g-b/g-c).
   Mỗi trang đặt window.PA = { name, note, render(expanded), animate?(on, code), tapExpands, ctaExpands } rồi gọi PROTO.start(). */
(() => {
  document.body.insertAdjacentHTML('afterbegin', `
<div class="app">
  <aside class="side" aria-label="Thanh bên"><div class="brand"><span class="hz">汉</span>HánFlash</div>
    <a href="#" aria-current="page"><span class="hz">路</span>Hành trình</a><a href="#"><span class="hz">听</span>Nghe chép</a><a href="#"><span class="hz">典</span>Từ điển</a></aside>
  <div>
    <header class="top">
      <div class="reg"><span class="seal brush" id="seal" aria-hidden="true">学</span>
        <div style="flex:1;min-width:0"><b id="regName">Cấp 1 · Cơ bản</b><small id="regSub">Trường học · 2/8 bài</small><div class="bar"><i id="regBar" style="width:25%"></i></div></div></div>
      <button class="pill btn" id="modeBtn" aria-pressed="false">⤢ Mở rộng</button>
    </header>
    <div class="pa-note" id="paNote"></div>
    <main class="world" id="world"></main>
    <div style="height:190px"></div>
  </div>
  <aside class="info" aria-label="Các cấp"><h3>Các cấp</h3>
    <div class="lv"><span class="brush">学</span><span>Cấp 1 · Cơ bản<small>Trường học · đang học · 2/8</small></span></div>
    <div class="lv"><span class="brush">大</span><span>Cấp 2 · Sơ cấp<small>Đại học · 🔒 sau Cấp 1</small></span></div></aside>
</div>
<div class="dock">
  <div class="go"><span class="ic hz" aria-hidden="true">名</span><div><b></b><small></small><div class="steps" aria-hidden="true"></div></div><button class="cta">Học tiếp</button></div>
  <nav class="tabs" aria-label="Điều hướng chính"><a href="#" aria-current="page"><span class="hz">路</span>Hành trình</a><a href="#"><span class="hz">听</span>Nghe chép</a><a href="#"><span class="hz">聊</span>Nói AI</a><a href="#"><span class="hz">典</span>Từ điển</a><a href="#"><span class="hz">⋯</span>Thêm</a></nav>
</div>
<div class="toast" id="toast" role="status"></div>`);

  const LESSONS = [['好', 'Xin chào'], ['谢', 'Cảm ơn · xin lỗi'], ['名', 'Hỏi tên'], ['国', 'Quốc tịch'], ['家', 'Gia đình'], ['一', 'Số đếm'], ['点', 'Mấy giờ'], ['校', 'Ở trường']];
  const CUR = 3, STEP = 3, STEPS = ['Ôn nhanh', 'Từ mới · phần 1', 'Từ mới · phần 2', 'Hội thoại', 'Nghe chép', 'Nhại & nói'];
  const state = n => n < CUR ? 'done' : n === CUR ? 'now' : n === CUR + 1 ? 'todo' : 'lock';
  const lessons = () => LESSONS.map(([hz, title], i) => { const n = i + 1, s = state(n);
    return { code: `1.${n}`, hz, title, state: s, stars: n === 2 ? 2 : 3, meta: s === 'done' ? '✓ 6/6 chặng' : s === 'now' ? `Chặng ${STEP}/6 · ${STEPS[STEP - 1]}` : s === 'todo' ? 'Tiếp theo' : '~15′' }; });
  const DEST = { title: 'Cấp 2 · Sơ cấp — Đại học', sub: 'Sinh viên · 10 bài · thư viện, ký túc xá', note: '🔒 Mở khi xong Cấp 1 · hoặc nhảy cóc' };
  const GATE = `<button class="jr-tag" data-gate><span class="brush">大</span>Cổng sang Cấp 2 · Đại học</button>`;
  const HEAD = { title: 'Cấp 1 · Cơ bản', sub: '8 bài · mỗi bài 6 chặng' };

  const $ = s => document.querySelector(s), world = $('#world');
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); };
  /* Chuyển cảnh: View Transitions nếu có (mỗi nút bài có tên riêng nên "bay" tới chỗ mới), không thì đổi ngay */
  function vt(fn) {
    if (!document.startViewTransition || reduce()) { fn(); return Promise.resolve(); }
    return document.startViewTransition(fn).finished;
  }
  function names() { world.querySelectorAll('.jr-node').forEach(n => n.style.viewTransitionName = 'n' + n.dataset.code.replace('.', '-'));
    world.querySelectorAll('.jr-blk').forEach(b => { const w = b.closest('[data-vt]'); (w || b).style.viewTransitionName = 'b-' + b.dataset.region; });
    const p = world.querySelector('.jr-panda'); if (p) p.style.viewTransitionName = 'panda'; }

  function dock(code) {
    const n = +code.split('.')[1], s = state(n), [hz, title] = LESSONS[n - 1];
    $('.go .ic').textContent = hz; $('.go b').textContent = `${code} · ${title}`;
    $('.go small').textContent = s === 'now' ? `Chặng ${STEP}/6 · ${STEPS[STEP - 1]} · ~3′` : s === 'done' ? 'Đã xong · học lại để lấy thêm sao' : s === 'todo' ? `Học xong 1.${CUR} trước` : '🔒 Chưa mở';
    $('.go .steps').innerHTML = STEPS.map((_, i) => `<i class="${s === 'done' || (s === 'now' && i < STEP - 1) ? 'on' : s === 'now' && i === STEP - 1 ? 'cur' : ''}"></i>`).join('');
    const b = $('.go .cta'); b.textContent = s === 'done' ? 'Học lại' : s === 'now' ? 'Học tiếp' : 'Chưa mở'; b.disabled = s === 'todo' || s === 'lock';
  }
  let io; function observe() { io && io.disconnect(); io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('inview', e.isIntersecting))); world.querySelectorAll('.jr-blk').forEach(b => io.observe(b)); }
  let last = null, tick = false;
  function sync() { tick = false; const mid = innerHeight * .45, b = [...world.querySelectorAll('.jr-blk')].find(x => { const r = x.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid; });
    if (!b || b.dataset.region === last) return; last = b.dataset.region; document.body.dataset.region = last;
    const c1 = last === 'truong'; $('#seal').textContent = JOURNEY.THEMES[last].seal; $('#regName').textContent = c1 ? 'Cấp 1 · Cơ bản' : 'Cấp 2 · Sơ cấp';
    $('#regSub').textContent = c1 ? 'Trường học · 2/8 bài' : 'Đại học · 🔒 mở khi xong Cấp 1'; $('#regBar').style.width = c1 ? '25%' : '0%'; }
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(sync); } }, { passive: true });

  /* Đưa một bài vào giữa phần nhìn thấy (giữa thanh trên và thẻ Học tiếp) */
  function center(code, smooth) { const p = world.querySelector(`.jr-node[data-code="${code}"] .jr-pad`) || world.querySelector('.jr-node.now .jr-pad'); if (!p) return;
    const r = p.getBoundingClientRect(), d = $('.dock').offsetHeight, top = 74;
    scrollTo({ top: scrollY + r.top + r.height / 2 - (top + (innerHeight - d - top) / 2), behavior: smooth && !reduce() ? 'smooth' : 'instant' }); sync(); }

  const P = { sel: '1.3', expanded: false };
  function paint() { PA.render(P.expanded); names(); observe();
    const b = $('#modeBtn'); b.textContent = P.expanded ? '⤡ Thu gọn' : '⤢ Mở rộng'; b.setAttribute('aria-pressed', P.expanded);
    document.body.classList.toggle('expanded', P.expanded); }
  function setExpanded(on, code) {
    if (on === P.expanded) return Promise.resolve();
    P.expanded = on; if (code) P.sel = code;
    return (PA.animate ? PA.animate(on, P.sel) : vt(() => { paint(); center(P.sel); })).then(() => !on && PA.home ? PA.home() : center(P.sel, true));
  }

  document.addEventListener('click', e => {
    if (e.target.closest('#modeBtn')) return setExpanded(!P.expanded);
    const go = e.target.closest('.go .cta');
    if (go) { if (go.disabled) return; if (!P.expanded && PA.ctaExpands) return setExpanded(true, P.sel).then(() => toast(`▶ Mở bài ${P.sel}`)); return toast(`▶ Mở bài ${P.sel}`); }
    if (e.target.closest('[data-gate]')) return toast('Cổng Đại học mở khi xong bài 1.8 · hoặc kiểm tra nhảy cóc');
    const ex = e.target.closest('[data-expand]'); if (ex) return setExpanded(true, ex.dataset.expand || P.sel);
    const nd = e.target.closest('[data-code]');
    if (!nd) { if (!P.expanded && PA.tapExpands && e.target.closest('#world')) setExpanded(true, P.sel); return; }
    const code = nd.dataset.code, s = state(+code.split('.')[1]);
    if (!P.expanded && PA.tapExpands) { P.sel = code; dock(code); return setExpanded(true, code); }
    if (s === 'lock') return toast(`🔒 Bài ${code} mở khi bạn học tới đó`);
    if (P.sel === code && s !== 'todo') return toast(`▶ Mở bài ${code}`);
    P.sel = code; world.querySelectorAll('.jr-node').forEach(b => { const on = b === nd; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
    dock(code); if (s === 'todo') toast(`Học xong 1.${CUR} trước để mở ${code}`);
  });

  window.PROTO = { LESSONS, CUR, lessons, state, DEST, GATE, HEAD, world, $, toast, vt, reduce, center, P, paint, dock, sync,
    start() { $('#paNote').textContent = PA.note; document.title = PA.name + ' — HánFlash'; paint(); dock(P.sel); history.scrollRestoration = 'manual';
      const go = () => PA.home ? PA.home() : center(P.sel); addEventListener('load', go); document.fonts && document.fonts.ready.then(go); } };
})();
