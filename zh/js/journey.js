/* =========================================================
   HánFlash — Hành trình (trang chủ dạng bản đồ) + trang "Thêm"
   Dùng thư viện tranh shared/journey (JOURNEY.region) và dữ liệu js/journey-data.js.
   Tiến độ: S.journey = { cur:'1.3', step:1..6, stars:{'1.1':3,...} }
   ========================================================= */
(function () {
  const D = window.JOURNEY_DATA || { levels: [] };
  const FLAT = D.levels.flatMap(lv => lv.lessons.map(l => ({ ...l, lv })));
  const IDX = Object.fromEntries(FLAT.map((l, i) => [l.id, i]));
  const STEP_NAMES = ['Ôn nhanh', 'Từ mới · phần 1', 'Từ mới · phần 2', 'Hội thoại', 'Nghe chép', 'Nhại & nói'];

  const lesson = id => FLAT[IDX[id]] || null;
  const levelOf = id => (lesson(id) || {}).lv || null;
  function progress() {
    if (!S.journey || !lesson(S.journey.cur)) S.journey = { cur: FLAT[0] && FLAT[0].id, step: 1, stars: {} };
    S.journey.stars = S.journey.stars || {};
    return S.journey;
  }
  const isCurrent = id => progress().cur === id;
  const nextId = id => { const i = IDX[id]; return i != null && FLAT[i + 1] ? FLAT[i + 1].id : null; };
  function stateOf(id) {
    const p = progress(), i = IDX[id], c = IDX[p.cur];
    if (i == null) return 'lock';
    if (i < c) return 'done';
    if (i === c) return 'now';
    return i === c + 1 ? 'todo' : 'lock';
  }
  function saveStep(id, step) {
    const p = progress();
    if (p.cur === id) { p.step = Math.max(1, Math.min(6, step)); save(); }
  }
  function finish(id, stars) {
    const p = progress();
    p.stars[id] = Math.max(p.stars[id] || 0, stars);
    if (p.cur === id) { const n = nextId(id); if (n) p.cur = n; p.step = 1; }
    study(30);
    save();
    if (window.HF_SYNC) HF_SYNC.afterLesson();
  }
  /* Từ của các bài trước, ưu tiên từ đến hạn ôn rồi tới bài gần nhất — cho chặng "Ôn nhanh" */
  function previousWords(id) {
    const i = IDX[id] || 0, out = [];
    for (let k = i - 1; k >= 0; k--) out.push(...FLAT[k].words.slice().reverse());
    const due = out.filter(w => S.wordMemory[w.hz] && S.wordMemory[w.hz].due <= today());
    const seen = new Set();
    return [...due, ...out].filter(w => !seen.has(w.hz) && seen.add(w.hz));
  }

  window.JOURNEY_APP = { lesson, levelOf, progress, isCurrent, stateOf, saveStep, finish, nextId, previousWords, STEP_NAMES, FLAT };

  /* ---------- Trang chủ: bản đồ ---------- */
  let io = null, openLv = null, lastLv = null;
  /* Gấp/trải bản đồ: View Transitions nếu có và người dùng không tắt chuyển động */
  function setOpen(code) {
    openLv = code;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || calm) { viewJourney(); return Promise.resolve(); }
    document.documentElement.classList.add('jh-vt');
    const t = document.startViewTransition(viewJourney);
    t.ready.catch(() => {}); // bị huỷ (vd. đổi cỡ màn hình) thì bỏ qua, DOM vẫn đã cập nhật
    return t.finished.finally(() => document.documentElement.classList.remove('jh-vt'));
  }
  function viewJourney() {
    if (!FLAT.length || !window.JOURNEY) return render(`<div class="empty"><span class="hz">路</span><h2>Chưa tải được hành trình</h2><p>Hãy tải lại trang.</p></div>`);
    const p = progress(), cur = lesson(p.cur), lv = cur.lv;
    // Lên cấp mới thì cấp đang mở chuyển theo cấp hiện tại (không giữ cấp cũ đã trải ra)
    if (lastLv !== lv.code) { if (lastLv != null && openLv != null) openLv = lv.code; lastLv = lv.code; }
    const doneIn = lv.lessons.filter(l => stateOf(l.id) === 'done').length;
    const meta = l => { const s = stateOf(l.id);
      return s === 'done' ? `✓ ${p.stars[l.id] || 3}★` : s === 'now' ? `Chặng ${p.step}/6 · ${STEP_NAMES[p.step - 1]}` : s === 'todo' ? 'Tiếp theo' : '~15′'; };
    /* Gấp gọn: mỗi cấp chỉ là một nút số (1, 2, 3…); cấp đang mở (openLv) mới trải ra từng bài */
    const lvState = l => { const i = D.levels.indexOf(l), c = D.levels.indexOf(lv); return i < c ? 'done' : i === c ? 'now' : 'todo'; };
    const block = (l, i) => {
      const nx = D.levels[i + 1], doneL = l.lessons.filter(x => stateOf(x.id) === 'done').length;
      if (openLv === l.code) return JOURNEY.region(l.theme, { idx: i, gap: 108, selected: p.cur,
        lessons: l.lessons.map(x => ({ code: x.id, hz: esc(x.hz.slice(0, 1)), title: esc(x.title), state: stateOf(x.id), stars: p.stars[x.id] || 3, meta: meta(x) })),
        heading: { title: `Cấp ${l.code} · ${esc(l.name)}`, sub: `${l.lessons.length} bài · mỗi bài 6 chặng` },
        gateHtml: nx ? `<button class="jr-tag" data-jh="gate"><span class="brush">${esc(nx.seal)}</span>Cổng sang Cấp ${nx.code} · ${esc(nx.place)} · thi nhảy cóc</button>` : '' });
      const s = lvState(l);
      return JOURNEY.region(l.theme, { idx: i, top: 230, bot: 130, selected: '', lessons: [{ code: String(l.code), hz: esc(l.seal), title: `Cấp ${l.code} · ${esc(l.name)}`, state: s, stars: 3,
        meta: s === 'todo' ? `${esc(l.place)} · 🔒 sau Cấp ${l.code - 1}` : `${esc(l.place)} · ${doneL}/${l.lessons.length} bài` }] });
    };
    const worldHtml = D.levels.map(block).reverse().join('');
    const steps = STEP_NAMES.map((_, i) => `<i class="${i < p.step - 1 ? 'on' : i === p.step - 1 ? 'cur' : ''}"></i>`).join('');
    render(`<div class="jh" data-region="${lv.theme}">
      <header class="jh-top">
        <div class="jh-reg"><span class="jh-seal brush" aria-hidden="true">${esc(lv.seal)}</span>
          <div class="jh-regt"><b>Cấp ${lv.code} · ${esc(lv.name)}</b><small>${esc(lv.place)} · ${doneIn}/${lv.lessons.length} bài</small>
          <div class="jh-bar"><i style="width:${Math.round(doneIn / lv.lessons.length * 100)}%"></i></div></div></div>
        <button class="jh-pill jh-fold" data-jh="fold" aria-pressed="${openLv != null}">${openLv != null ? '⤡ Thu gọn' : '⤢ Mở rộng'}</button>
        <span class="jh-pill" title="Chuỗi ngày học">🔥 ${S.streak || 0}</span>
      </header>
      <h1 class="sr-only">Hành trình: Cấp ${lv.code} ${esc(lv.name)} (${esc(lv.place)})</h1>
      <div class="jh-world${openLv != null ? '' : ' folded'}">${worldHtml}</div>
      <div class="jh-go">
        <span class="jh-ic hz" aria-hidden="true">${esc(cur.hz.slice(0, 1))}</span>
        <div class="jh-got"><b>${cur.id} · ${esc(cur.title)}</b><small>Chặng ${p.step}/6 · ${STEP_NAMES[p.step - 1]}</small><div class="jh-steps" aria-hidden="true">${steps}</div></div>
        <a class="jh-cta" href="#/hoc/${cur.id}">${p.step > 1 ? 'Học tiếp' : 'Bắt đầu'}</a>
      </div>
    </div>`);
    const world = $('.jh-world');
    if (io) io.disconnect();
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('inview', e.isIntersecting)));
      world.querySelectorAll('.jr-blk').forEach(b => io.observe(b));
    }
    // Đặt tên chuyển cảnh để nút/khối "bay" tới chỗ mới khi gấp/trải
    world.querySelectorAll('.jr-blk').forEach(b => b.style.viewTransitionName = 'jb-' + b.dataset.region);
    world.querySelectorAll('.jr-node').forEach(n => n.style.viewTransitionName = 'jn-' + n.dataset.code.replace('.', '-'));
    const pd = world.querySelector('.jr-panda'); if (pd) pd.style.viewTransitionName = 'jpanda';
    // Đưa bài đang học (hoặc cấp đang mở) vào giữa màn hình
    const focus = () => { const ob = openLv != null && world.querySelector(`.jr-blk[data-region="${(D.levels.find(l => l.code === openLv) || {}).theme}"]`);
      const n = ob ? ob.querySelector('.jr-node.now') || ob.querySelector('.jr-node') : world.querySelector('.jr-node.now');
      if (n) n.scrollIntoView({ block: 'center', behavior: 'instant' }); };
    focus(); requestAnimationFrame(focus);
  }

  function viewMore() {
    const items = [
      ['#/path', '路', 'Lộ trình cũ', 'Bài theo ngày, pinyin, HSK'], ['#/practice', '练', 'Luyện tập', 'Thanh điệu, nhại, nghe chép…'],
      ['#/review', '温', 'Ôn tập', 'Thẻ từ đến hạn ôn'], ['#/folders', '夹', 'Thư mục từ', 'Từ bạn đã lưu'],
      ['#/alphabet', '拼', 'Bảng chữ cái', 'Thanh mẫu, vận mẫu, thanh điệu'], ['#/guide', '法', 'Cách học', 'Mẹo học hiệu quả'],
      ['#/homnay', '今', 'Hôm nay (bảng cũ)', 'Bảng ôn tập và từ mới trong ngày'], ['#/settings', '设', 'Cài đặt', 'Tài khoản, đồng bộ, giọng đọc'], ['#/about', '信', 'Giới thiệu', 'Về HánFlash'],
    ];
    render(`<div class="jm"><h1>Thêm</h1><p class="muted">Các công cụ khác của HánFlash.</p>
      <div class="jm-grid">${items.map(([h, hz, t, s]) => `<a class="card jm-item" href="${h}"><span class="hz">${hz}</span><span><b>${t}</b><small>${s}</small></span></a>`).join('')}</div></div>`);
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-jh="fold"]')) return setOpen(openLv != null ? null : levelOf(progress().cur).code);
    const cta = e.target.closest('.jh .jh-cta');
    if (cta && openLv !== levelOf(progress().cur).code) { e.preventDefault(); const href = cta.getAttribute('href');
      return setOpen(levelOf(progress().cur).code).then(() => { location.hash = href; }); }
    if (e.target.closest('[data-jh="gate"]')) { const nx = D.levels[D.levels.indexOf(levelOf(progress().cur)) + 1]; if (nx) location.hash = `#/nhay/${nx.id}`; return; }
    const nd = e.target.closest('.jh .jr-node');
    if (!nd) return;
    const id = nd.dataset.code;
    if (!id.includes('.')) { const curCode = levelOf(progress().cur).code, code = +id;
      if (code <= curCode) return setOpen(code);
      const L = D.levels.find(l => l.code === code);
      if (code === curCode + 1 && L) { location.hash = `#/nhay/${L.id}`; return; }
      return toast(`🔒 Cấp ${code} mở sau Cấp ${code - 1}`); }
    const s = stateOf(id);
    if (s === 'done' || s === 'now') location.hash = `#/hoc/${id}`;
    else if (s === 'todo') toast(`Học xong bài ${progress().cur} trước để mở bài ${id}`);
    else toast(`🔒 Bài ${id} mở khi bạn học tới đó`);
  });

  routes.unshift([/^$/, viewJourney], [/^them$/, viewMore], [/^homnay$/, () => viewHome()]);
  /* Đánh dấu mục menu đang chọn cho các đường dẫn mới */
  const baseNavKey = navKey;
  navKey = h => !h || /^hoc\//.test(h) ? 'home' : h === 'tools/dict' ? 'dict' : h === 'practice/dictation' ? 'dictation' : h === 'them' ? 'them' : h === 'homnay' ? 'them' : baseNavKey(h);
})();
