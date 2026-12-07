/* =========================================================
   HánFlash — Hành trình (trang chủ dạng bản đồ) + trang "Thêm"
   Bản đồ: phương án A "Tầng thế giới" (bản mẫu design/hanh-trinh/m-a.html), CSS .hj-* trong journey-play.css.
   Dữ liệu bài: js/journey-data.js (+ journey-data-3.js). Lộ trình dài hạn theo docs/bao-cao-lo-trinh-chi-tiet.docx.
   Tiến độ: S.journey = { cur:'1.3', step:1..6, stars:{'1.1':3,...}, sect:'hsk'|'bct' }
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

  /* ---------- Trang chủ: bản đồ dạng các dải thế giới xếp chồng ----------
     Thời gian tính bằng tháng/năm: 3 thế giới thân chung (14 tháng) → cổng Sơn Môn chọn tông môn
     → 6 cảnh giới Tu Tiên (đến tháng 66). Các chặng sau Cấp 3 chưa có bài nên chỉ xem trước. */
  const WORLD = {
    truong: { m: [1, 3], c: '#5bae5e', img: 'img/journey/w1.webp' },
    daihoc: { m: [4, 7], c: '#c94f3d', img: 'img/journey/w2.webp' },
    vanphong: { m: [8, 14], c: '#2f7fc1', img: 'img/journey/w3.webp' },
  };
  const Rl = (name, hz, seal, c, tint, hsk, bct) => ({ kind: 'realm', name, hz, seal, c, tint, hsk, bct });
  const LATER = [
    { kind: 'gate', name: 'Sơn Môn', hz: '山门', seal: '门', c: '#b8452e', tint: '#7d8f86', hsk: { sub: 'Cổng rẽ nhánh · chọn tông môn', m: [14, 14] } },
    Rl('Luyện Khí', '练气', '气', '#4f8f7f', '#6f9a8c', { sub: 'HSK4', m: [15, 19] }, { sub: 'BCT(A)', m: [15, 17] }),
    Rl('Trúc Cơ', '筑基', '基', '#3f7f9f', '#5f8fa8', { sub: 'HSK5', m: [20, 27] }, { sub: 'BCT(B) phần 1', m: [18, 24] }),
    Rl('Kim Đan', '金丹', '丹', '#c08a2a', '#b8935a', { sub: 'HSK6', m: [28, 36] }, { sub: 'BCT(B) phần 2 + Nói', m: [25, 32] }),
    Rl('Nguyên Anh', '元婴', '婴', '#9a5a9a', '#9a7fa6', { sub: 'HSK7–9 · phần 1', m: [37, 46] }),
    Rl('Hóa Thần', '化神', '神', '#4a5a9a', '#5d6a96', { sub: 'HSK7–9 · phần 2', m: [47, 56] }),
    Rl('Đại Thừa', '大乘', '乘', '#d4a017', '#c9a64a', { sub: 'HSK7–9 · phần 3 · Độ Kiếp phi thăng', m: [57, 66] }),
  ];
  const GATE_STEPS = ['Kiểm tra tổng thân chung', 'Chọn tông môn', 'Nhập môn'];
  const ym = m => { const y = Math.floor(m / 12), r = m % 12; return [y && `${y} năm`, r && `${r} tháng`].filter(Boolean).join(' '); };
  const when = ([a, b]) => a === b ? `Cuối tháng ${a}` : `Tháng ${a}–${b}`;
  const sectOf = () => progress().sect === 'bct' ? 'bct' : 'hsk';
  const laterInfo = t => sectOf() === 'bct' && t.bct ? t.bct : { ...t.hsk, sub: t.hsk.sub + (sectOf() === 'bct' && t.kind === 'realm' ? ' · chuyển sang Văn Uyên' : '') };
  /* Đường đi lượn sóng trong một dải: t 0..1 (dưới → trên), trả % */
  const pt = (t, ph) => ({ x: 50 + 24 * Math.sin(t * Math.PI * 2.2 + ph), y: 92 - t * 84 });
  const trail = ph => { let d = ''; for (let k = 0; k <= 40; k++) { const q = pt(k / 40, ph); d += (k ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1); } return d; };
  /* Tranh thủy mặc SVG cho cổng/cảnh giới: 3 dãy núi mực nhạt dần vào sương, mặt trời đỏ son, rừng thông */
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function peaks(r, base, h, n, fill, op, id) {
    let d = `M-5 ${base}`, x = -5;
    for (let k = 0; k < n; k++) {
      const w = 110 / n * (.7 + .6 * r()), ph = h * (.45 + .55 * r()), px = x + w * (.35 + .3 * r());
      d += ` C${(x + w * .2).toFixed(1)} ${(base - ph * .2).toFixed(1)} ${(px - w * .12).toFixed(1)} ${(base - ph).toFixed(1)} ${px.toFixed(1)} ${(base - ph).toFixed(1)}`;
      d += ` C${(px + w * .1).toFixed(1)} ${(base - ph * .9).toFixed(1)} ${(x + w * .8).toFixed(1)} ${(base - ph * .15).toFixed(1)} ${(x + w).toFixed(1)} ${base}`;
      x += w;
    }
    return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fill}" stop-opacity="${op}"/><stop offset=".55" stop-color="${fill}" stop-opacity="${op * .45}"/><stop offset="1" stop-color="${fill}" stop-opacity="0"/></linearGradient><path d="${d} L105 ${base + 30} L-5 ${base + 30}Z" fill="url(#${id})"/>`;
  }
  function inkArt(t, i) {
    const r = rnd(i * 97 + 13), id = 'hjk' + i;
    const gate = t.kind === 'gate' ? `<g transform="translate(50 47) scale(.42)" fill="#2b2622"><rect x="-17" y="-13" width="2.2" height="17"/><rect x="14.8" y="-13" width="2.2" height="17"/><rect x="-7" y="-10" width="1.6" height="14"/><rect x="5.4" y="-10" width="1.6" height="14"/><path d="M-22 -14 Q0 -19 22 -14 L20 -12 Q0 -16 -20 -12Z"/><rect x="-15" y="-10" width="30" height="1.6"/><rect x="-4" y="-9" width="8" height="4" fill="#b8452e"/></g>` : '';
    const pines = Array.from({ length: 6 }, () => {
      const x = 4 + 92 * r(), y = 50 + 5 * r(), s = .6 + .6 * r();
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})"><path d="M0 0V-6" stroke="#2b2622" stroke-width=".35"/><path d="M-2.4 -2 0 -4 2.4 -2ZM-1.9 -3.6 0 -5.6 1.9 -3.6ZM-1.2 -5 0 -6.8 1.2 -5Z"/></g>`;
    }).join('');
    return `<svg class="hj-ink" viewBox="0 0 100 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="56" fill="#efe7d4"/>
      <circle cx="${(68 + 18 * r()).toFixed(1)}" cy="${(9 + 4 * r()).toFixed(1)}" r="3.2" fill="#c4452c" opacity=".8"/>
      ${peaks(r, 26, 18, 4, t.tint, .55, id + 'a')}${peaks(r, 38, 20, 5, t.tint, .8, id + 'b')}${peaks(r, 52, 16, 6, '#2e2c2a', .85, id + 'c')}
      ${gate}<g fill="#2b2622" opacity=".85">${pines}</g></svg>`;
  }

  let open = null, lastLv = null; // open: chỉ số dải đang mở (0..n-1 = cấp có bài, sau đó là các chặng xem trước)
  /* Gấp/trải bản đồ: View Transitions nếu có và người dùng không tắt chuyển động */
  function setOpen(i) {
    open = i;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || calm) { viewJourney(); return Promise.resolve(); }
    document.documentElement.classList.add('jh-vt');
    const t = document.startViewTransition(viewJourney);
    t.ready.catch(() => {}); // bị huỷ (vd. đổi cỡ màn hình) thì bỏ qua, DOM vẫn đã cập nhật
    return t.finished.finally(() => document.documentElement.classList.remove('jh-vt'));
  }
  function viewJourney() {
    if (!FLAT.length) return render(`<div class="empty"><span class="hz">路</span><h2>Chưa tải được hành trình</h2><p>Hãy tải lại trang.</p></div>`);
    const p = progress(), cur = lesson(p.cur), lv = cur.lv, curI = D.levels.indexOf(lv), nL = D.levels.length;
    // Lên cấp mới thì dải đang mở chuyển theo cấp hiện tại (không giữ cấp cũ đã trải ra)
    if (lastLv !== lv.code) { if (lastLv != null && open != null) open = curI; lastLv = lv.code; }
    const doneIn = lv.lessons.filter(l => stateOf(l.id) === 'done').length;
    const got = Object.values(p.stars).reduce((a, b) => a + b, 0);
    const lvStars = l => l.lessons.reduce((s, x) => s + (stateOf(x.id) === 'done' ? p.stars[x.id] || 3 : 0), 0);
    const lvState = i => i < curI ? 'done' : i === curI ? 'now' : 'lock';
    const tiers = [...D.levels.map((l, i) => ({ kind: 'world', l, i })), ...LATER.map((t, k) => ({ ...t, i: nL + k }))];

    const tier = T => {
      const i = T.i, isOpen = open === i, ph = i * 1.3, s = lvState(i), real = T.kind === 'world';
      const L = real ? T.l.lessons : Array.from({ length: T.kind === 'gate' ? 3 : 6 }, (_, k) => ({ id: `${T.seal}${k + 1}`, title: T.kind === 'gate' ? GATE_STEPS[k] : `${T.name} · công pháp ${k + 1}` }));
      const W = real ? WORLD[T.l.theme] || {} : {};
      const inf = real ? { sub: `${esc(T.l.name)} · HSK${T.l.code}`, m: W.m || [1, 1] } : laterInfo(T);
      const n = isOpen ? L.length : 5;
      const stones = Array.from({ length: n }, (_, k) => {
        const q = pt((k + .5) / n, ph), pos = `left:${q.x}%;top:${q.y}%`;
        if (!isOpen) return `<i class="hj-pebble" style="${pos}"></i>`;
        const x = L[k], ss = real ? stateOf(x.id) : 'lock';
        const said = real ? (ss === 'done' ? `đã xong, ${p.stars[x.id] || 3} sao` : ss === 'now' ? `đang học, chặng ${p.step}/6` : ss === 'todo' ? 'bài tiếp theo' : 'chưa mở') : 'sắp có';
        return `<button class="hj-stone ${ss}${real ? '' : ' later'}" data-code="${x.id}" style="${pos}" aria-label="Bài ${x.id} ${esc(x.title)}, ${said}">
          <span class="hj-num">${ss === 'done' ? '✓' : ss === 'lock' && real ? '🔒' : x.id}</span>
          ${ss === 'done' ? `<span class="hj-st" aria-hidden="true">${'★'.repeat(p.stars[x.id] || 3)}</span>` : ''}
          ${ss === 'now' ? '<span class="hj-you">Bạn ở đây</span>' : ''}</button>`;
      }).join('');
      const title = real ? `Cấp ${T.l.code} · ${esc(T.l.place)}` : `${T.name} ${T.hz}`;
      const seal = real ? esc(T.l.seal) : T.seal;
      const range = real ? ` · ${L[0].id}–${L[L.length - 1].id}` : '';
      const nx = real && D.levels[i + 1];
      const badge = real ? (i <= curI + 1 ? T.l.code : '🔒') : '🔒';
      const sect = isOpen && T.kind === 'gate' ? `<div class="hj-sect" role="group" aria-label="Chọn tông môn">
          <button data-sect="hsk" aria-pressed="${sectOf() === 'hsk'}"><b>文 Văn Uyên</b><small>HSK4→9 · đến tháng 66 (5 năm 6 tháng)</small></button>
          <button data-sect="bct" aria-pressed="${sectOf() === 'bct'}"><b>商 Thương Minh</b><small>BCT · đến tháng 32 (2 năm 8 tháng)</small></button></div>` : '';
      return `<section class="hj-tier ${isOpen ? 'open' : ''} ${s} ${T.kind}" data-tier="${i}" style="--c:${real ? W.c || '#e8892f' : T.c}">
        <div class="hj-art"${real && W.img ? ` style="background-image:url(${W.img})"` : ''}>${real ? '' : inkArt(T, i)}</div>
        <div class="hj-trail"><svg class="hj-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${trail(ph)}"/></svg>${stones}</div>
        <div class="hj-label"><span class="hj-seal brush" aria-hidden="true">${seal}</span><span><b>${title}</b>
          <small>${inf.sub} · ${when(inf.m)}${range}</small>
          <small>⏳ xong sau ${ym(inf.m[1])} · <button class="hj-open" data-lv="${i}">${isOpen ? 'Thu map ▴' : 'Mở map ▾'}</button></small></span></div>
        <button class="hj-badge ${s}" data-lv="${i}" aria-label="${title}"><b>${badge}</b><small>${real ? `★ ${lvStars(T.l)}/${L.length * 3}` : when(inf.m).replace('Tháng ', 'T')}</small></button>
        ${sect}${isOpen && nx && i === curI ? `<button class="hj-gate" data-jh="gate">⛩ Thi nhảy cóc sang Cấp ${nx.code} · ${esc(nx.place)}</button>` : ''}
      </section>`;
    };
    const steps = STEP_NAMES.map((_, i) => `<i class="${i < p.step - 1 ? 'on' : i === p.step - 1 ? 'cur' : ''}"></i>`).join('');
    render(`<div class="hj" data-region="${lv.theme}">
      <header class="hj-top"><div class="hj-brand"><span class="hj-seal brush" aria-hidden="true">${esc(lv.seal)}</span><span><b>Cấp ${lv.code} · ${esc(lv.place)}</b><small>${doneIn}/${lv.lessons.length} bài · đích ${sectOf() === 'bct' ? 'BCT' : 'HSK9'}</small></span></div>
        <div class="hj-stats"><span class="hj-pill" title="Chuỗi ngày học">🔥 ${S.streak || 0}</span><span class="hj-pill" title="Tổng sao">⭐ ${got}/${FLAT.length * 3}</span></div></header>
      <h1 class="sr-only">Hành trình: Cấp ${lv.code} ${esc(lv.name)} (${esc(lv.place)})</h1>
      <nav class="hj-rail" aria-label="Chọn chặng">${tiers.slice().reverse().map(T => `<button data-lv="${T.i}" class="${T.i === open ? 'on' : ''} ${lvState(T.i)} ${T.kind}" title="${T.kind === 'world' ? `Cấp ${T.l.code} · ${esc(T.l.place)}` : T.name}">${T.kind === 'world' ? T.l.code : T.seal}</button>`).join('')}</nav>
      <div class="hj-world">${tiers.slice().reverse().map(tier).join('')}</div>
      <div class="hj-go">
        <span class="hj-ic hz" aria-hidden="true">${esc(cur.hz.slice(0, 1))}</span>
        <div class="hj-got"><b>${cur.id} · ${esc(cur.title)}</b><small>Cấp ${lv.code} · Chặng ${p.step}/6 · ${STEP_NAMES[p.step - 1]}</small><div class="hj-steps" aria-hidden="true">${steps}</div></div>
        <button class="hj-btn ghost" data-jh="fold" aria-pressed="${open === curI}">${open === curI ? 'Thu map' : `Mở map ${lv.code}`}</button>
        <a class="hj-btn go" href="#/hoc/${cur.id}">${p.step > 1 ? 'Học tiếp' : 'Bắt đầu'}</a>
      </div>
    </div>`);
    // Đưa bài đang học (hoặc dải đang mở) vào giữa màn hình
    const world = $('.hj-world');
    const focus = () => {
      const ob = open != null && world.querySelector(`.hj-tier[data-tier="${open}"]`);
      const n = ob ? ob.querySelector('.hj-stone.now') || ob : world.querySelector(`.hj-tier[data-tier="${curI}"]`);
      if (n) n.scrollIntoView({ block: 'center', behavior: 'instant' });
    };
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
    if (!e.target.closest('.hj')) return;
    const curI = D.levels.indexOf(levelOf(progress().cur));
    if (e.target.closest('[data-jh="fold"]')) return setOpen(open === curI ? null : curI);
    const cta = e.target.closest('.hj-btn.go');
    if (cta && open !== curI) { e.preventDefault(); const href = cta.getAttribute('href');
      return setOpen(curI).then(() => { location.hash = href; }); }
    if (e.target.closest('[data-jh="gate"]')) { const nx = D.levels[curI + 1]; if (nx) location.hash = `#/nhay/${nx.id}`; return; }
    const sb = e.target.closest('[data-sect]');
    if (sb) { progress().sect = sb.dataset.sect; save(); return setOpen(open); }
    const b = e.target.closest('[data-lv]');
    if (b) {
      const i = +b.dataset.lv, L = D.levels[i];
      if (!L || i <= curI) return setOpen(open === i ? null : i); // cấp đã/đang học, hoặc chặng sau thân chung (xem trước)
      if (i === curI + 1) { location.hash = `#/nhay/${L.id}`; return; }
      return toast(`🔒 Cấp ${L.code} mở sau Cấp ${L.code - 1}`);
    }
    const nd = e.target.closest('.hj-stone');
    if (!nd) return;
    const id = nd.dataset.code;
    if (nd.classList.contains('later')) return toast(`🔒 ${id} đang được soạn, mở sau khi xong thân chung`);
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
