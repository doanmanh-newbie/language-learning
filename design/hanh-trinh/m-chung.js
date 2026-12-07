/* Bản mẫu thiết kế lại bản đồ "Hành trình" — dữ liệu giả + dựng DOM chung cho 3 phương án (m-a/m-b/m-c).
   Lộ trình theo docs/bao-cao-lo-trinh-chi-tiet.docx: thân chung 14 tháng (Trường học → Đại học → Văn phòng),
   cổng Sơn Môn (cuối tháng 14, chọn tông môn), rồi 6 cảnh giới Tu Tiên tính bằng năm (đến tháng 66). */
(function () {
  const W = (name, sub, seal, c, img, months, list) => ({ kind: 'world', name, sub, seal, c, img, months, lessons: list });
  const R = (name, hz, seal, c, tint, hsk, bct) => ({ kind: 'realm', name, hz, seal, c, tint, hsk, bct });
  const LV = [
    W('Trường học', 'HSK1', '学', '#5bae5e', 'img/w1.webp', [1, 3], ['你好|Chào hỏi thầy cô', '名字|Giới thiệu tên mình', '数字|Đếm số trong lớp', '家人|Giới thiệu gia đình', '教室|Đồ vật trong lớp', '时间|Giờ học trong tuần', '食堂|Ăn ở căn tin', '哪儿|Hỏi đường trong trường']),
    W('Đại học', 'HSK2', '大', '#c94f3d', 'img/w2.webp', [4, 7], ['宿舍|Ký túc xá', '课程|Các môn học', '图书馆|Ở thư viện', '课表|Thời khóa biểu', '买东西|Mua sắm', '天气|Thời tiết', '交通|Đi lại', '爱好|Sở thích', '约定|Hẹn cuối tuần', '考试|Chuẩn bị thi']),
    W('Văn phòng', 'HSK3', '职', '#2f7fc1', 'img/w3.webp', [8, 14], ['面试|Phỏng vấn', '同事|Đồng nghiệp', '开会|Họp', '邮件|Email công việc', '安排|Hẹn lịch', '出差|Công tác', '午饭|Ăn trưa', '报告|Báo cáo', '请假|Xin nghỉ', '加班|Tăng ca']),
    { kind: 'gate', name: 'Sơn Môn', hz: '山门', sub: 'Cổng rẽ nhánh · chọn tông môn', seal: '门', c: '#b8452e', tint: '#7d8f86', months: [14, 14] },
    R('Luyện Khí', '练气', '气', '#4f8f7f', '#6f9a8c', { sub: 'HSK4', m: [15, 19] }, { sub: 'BCT(A)', m: [15, 17] }),
    R('Trúc Cơ', '筑基', '基', '#3f7f9f', '#5f8fa8', { sub: 'HSK5', m: [20, 27] }, { sub: 'BCT(B) phần 1', m: [18, 24] }),
    R('Kim Đan', '金丹', '丹', '#c08a2a', '#b8935a', { sub: 'HSK6', m: [28, 36] }, { sub: 'BCT(B) phần 2 + Nói', m: [25, 32] }),
    R('Nguyên Anh', '元婴', '婴', '#9a5a9a', '#9a7fa6', { sub: 'HSK7–9 · phần 1', m: [37, 46] }, null),
    R('Hóa Thần', '化神', '神', '#4a5a9a', '#5d6a96', { sub: 'HSK7–9 · phần 2', m: [47, 56] }, null),
    R('Đại Thừa', '大乘', '乘', '#d4a017', '#c9a64a', { sub: 'HSK7–9 · phần 3 · Độ Kiếp phi thăng', m: [57, 66] }, null),
  ];
  let sect = 'hsk'; // Văn Uyên (HSK) | Thương Minh (BCT)
  const P = { cur: '1.2', step: 2, stars: { '1.1': 3 }, streak: 3, month: 1 };
  LV.forEach((l, i) => { l.i = i; l.code = i < 3 ? String(i + 1) : l.seal;
    if (l.kind === 'world') l.lessons = l.lessons.map((s, k) => { const [hz, title] = s.split('|'); return { id: `${i + 1}.${k + 1}`, hz, title }; }); });
  /* Nhánh: thông tin cảnh giới theo tông môn đang chọn (BCT hết ở Kim Đan thì chuyển sang Văn Uyên) */
  const info = l => l.kind !== 'realm' ? { sub: l.sub, m: l.months } : (sect === 'bct' && l.bct) ? l.bct : { ...l.hsk, sub: l.hsk.sub + (sect === 'bct' ? ' · chuyển sang Văn Uyên' : '') };
  const lessonsOf = l => l.kind === 'world' ? l.lessons : Array.from({ length: l.kind === 'gate' ? 3 : 6 }, (_, k) => ({ id: `${l.seal}${k + 1}`, hz: l.hz || '门', title: l.kind === 'gate' ? ['Kiểm tra tổng thân chung', 'Chọn tông môn', 'Nhập môn'][k] : `${l.name} · công pháp ${k + 1}` }));
  const FLAT = LV.filter(l => l.kind === 'world').flatMap(l => l.lessons);
  const ci = FLAT.findIndex(x => x.id === P.cur);
  const st = id => { const i = FLAT.findIndex(x => x.id === id); return i < 0 ? 'lock' : i < ci ? 'done' : i === ci ? 'now' : i === ci + 1 ? 'todo' : 'lock'; };
  const curI = +P.cur.split('.')[0] - 1;
  const lvStars = l => lessonsOf(l).reduce((s, x) => s + (P.stars[x.id] || 0), 0);
  const totalStars = FLAT.length * 3, got = Object.values(P.stars).reduce((a, b) => a + b, 0);
  const STEPS = ['Ôn nhanh', 'Từ mới 1', 'Từ mới 2', 'Hội thoại', 'Nghe chép', 'Nhại & nói'];
  /* Tháng → "1 năm 7 tháng" */
  const ym = m => { const y = Math.floor(m / 12), r = m % 12; return [y && `${y} năm`, r && `${r} tháng`].filter(Boolean).join(' '); };
  const when = ([a, b]) => a === b ? `Cuối tháng ${a}` : `Tháng ${a}–${b}`;
  let open = null;

  /* Đường đi lượn sóng: t 0..1 (dưới → trên), trả % */
  const pt = (t, ph) => ({ x: 50 + 24 * Math.sin(t * Math.PI * 2.2 + ph), y: 92 - t * 84 });
  const trail = ph => { let d = ''; for (let k = 0; k <= 40; k++) { const p = pt(k / 40, ph); d += (k ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); } return d; };

  /* Tranh thủy mặc SVG cho cảnh giới: 3 lớp núi mực + sương + mặt trời đỏ son; cổng Sơn Môn có thêm cổng đá */
  function rnd(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  /* Một dãy núi: các đỉnh nhọn kiểu thủy mặc, tô dải mực đậm ở đỉnh nhạt dần xuống chân (hoà vào sương) */
  function peaks(r, base, h, n, fill, op, id) {
    let d = `M-5 ${base}`, x = -5;
    for (let k = 0; k < n; k++) { const w = 110 / n * (.7 + .6 * r()), ph = h * (.45 + .55 * r()), px = x + w * (.35 + .3 * r());
      d += ` C${(x + w * .2).toFixed(1)} ${base - ph * .2} ${(px - w * .12).toFixed(1)} ${(base - ph).toFixed(1)} ${px.toFixed(1)} ${(base - ph).toFixed(1)}`;
      d += ` C${(px + w * .1).toFixed(1)} ${(base - ph * .9).toFixed(1)} ${(x + w * .8).toFixed(1)} ${base - ph * .15} ${(x + w).toFixed(1)} ${base}`; x += w; }
    return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fill}" stop-opacity="${op}"/><stop offset=".55" stop-color="${fill}" stop-opacity="${op * .45}"/><stop offset="1" stop-color="${fill}" stop-opacity="0"/></linearGradient>
      <path d="${d} L105 ${base + 30} L-5 ${base + 30}Z" fill="url(#${id})"/>`;
  }
  function inkArt(l) {
    const r = rnd(l.i * 97 + 13), id = 'k' + l.i;
    const gate = l.kind === 'gate' ? `<g transform="translate(50 47) scale(.42)" fill="#2b2622"><rect x="-17" y="-13" width="2.2" height="17"/><rect x="14.8" y="-13" width="2.2" height="17"/><rect x="-7" y="-10" width="1.6" height="14"/><rect x="5.4" y="-10" width="1.6" height="14"/><path d="M-22 -14 Q0 -19 22 -14 L20 -12 Q0 -16 -20 -12Z"/><rect x="-15" y="-10" width="30" height="1.6"/><rect x="-4" y="-9" width="8" height="4" fill="#b8452e"/></g>` : '';
    const pines = Array.from({ length: 6 }, () => { const x = 4 + 92 * r(), y = 50 + 5 * r(), s = .6 + .6 * r();
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})"><path d="M0 0 V-6" stroke="#2b2622" stroke-width=".35"/><path d="M-2.4 -2 L0 -4 L2.4 -2Z M-1.9 -3.6 L0 -5.6 L1.9 -3.6Z M-1.2 -5 L0 -6.8 L1.2 -5Z"/></g>`; }).join('');
    return `<svg class="mp-ink" viewBox="0 0 100 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4eedf"/><stop offset="1" stop-color="#e7ddc7"/></linearGradient></defs>
      <rect width="100" height="56" fill="url(#${id}s)"/>
      <circle cx="${(68 + 18 * r()).toFixed(1)}" cy="${(9 + 4 * r()).toFixed(1)}" r="3.2" fill="#c4452c" opacity=".8"/>
      ${peaks(r, 26, 18, 4, l.tint, .55, id + 'a')}
      ${peaks(r, 38, 20, 5, l.tint, .8, id + 'b')}
      ${peaks(r, 52, 16, 6, '#2e2c2a', .85, id + 'c')}
      ${gate}<g fill="#2b2622" opacity=".85">${pines}</g>
    </svg>`;
  }

  const lvState = l => l.i < curI ? 'done' : l.i === curI ? 'now' : 'lock';
  function tier(l) {
    const isOpen = open === l.i, ph = l.i * 1.3, s = lvState(l), L = lessonsOf(l), inf = info(l), real = l.kind === 'world';
    const n = isOpen ? L.length : 5;
    const stones = Array.from({ length: n }, (_, k) => {
      const p = pt((k + .5) / n, ph);
      if (!isOpen) return `<i class="mp-pebble" style="left:${p.x}%;top:${p.y}%"></i>`;
      const x = L[k], ss = real ? st(x.id) : 'lock';
      return `<button class="mp-stone ${ss}" data-id="${x.id}" style="left:${p.x}%;top:${p.y}%" aria-label="Bài ${x.id} ${x.title}">
        <span class="mp-num">${ss === 'done' ? '✓' : ss === 'lock' && real ? '🔒' : x.id}</span>
        ${ss === 'done' ? `<span class="mp-st">${'★'.repeat(P.stars[x.id] || 0)}</span>` : ''}
        ${ss === 'now' ? `<span class="mp-you">Bạn ở đây</span>` : ''}</button>`;
    }).join('');
    const range = real ? ` · ${L[0].id}–${L[L.length - 1].id}` : '';
    const title = l.kind === 'world' ? `Cấp ${l.code} · ${l.name}` : `${l.name} ${l.hz}`;
    const sectBar = isOpen && l.kind === 'gate' ? `<div class="mp-sect" role="group" aria-label="Chọn tông môn">
        <button data-sect="hsk" aria-pressed="${sect === 'hsk'}"><b>文 Văn Uyên</b><small>HSK4→9 · đến tháng 66 (5 năm 6 tháng)</small></button>
        <button data-sect="bct" aria-pressed="${sect === 'bct'}"><b>商 Thương Minh</b><small>BCT · đến tháng 32 (2 năm 8 tháng)</small></button></div>` : '';
    return `<section class="mp-tier ${isOpen ? 'open' : ''} ${s} ${l.kind}" data-tier="${l.i}" style="--c:${l.c}">
      <div class="mp-art"${l.img ? ` style="background-image:url(${l.img})"` : ''}>${l.img ? '' : inkArt(l)}</div>
      <div class="mp-trail"><svg class="mp-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${trail(ph)}"/></svg>${stones}</div>
      <div class="mp-label"><span class="mp-seal">${l.seal}</span><span><b>${title}</b>
        <small>${inf.sub} · ${when(inf.m)}${range}</small>
        <small class="mp-when">⏳ xong sau ${ym(inf.m[1])} · <button class="mp-open" data-lv="${l.i}">${isOpen ? 'Thu map ▴' : 'Mở map ▾'}</button></small></span></div>
      <button class="mp-badge ${s}" data-lv="${l.i}" aria-label="${title}" style="--p:${real ? Math.round(lvStars(l) / (L.length * 3) * 100) : 0}"><b>${s === 'lock' ? '🔒' : l.code}</b><small>${real ? `★ ${lvStars(l)}/${L.length * 3}` : when(inf.m).replace('Tháng ', 'T')}</small></button>
      ${sectBar}
      ${isOpen && l.i === curI ? `<button class="mp-gate">⛩ Thi nhảy cóc sang Cấp ${l.i + 2}</button>` : ''}
    </section>`;
  }

  function render() {
    const cur = FLAT[ci], sl = LV[open ?? curI], SL = lessonsOf(sl);
    const steps = STEPS.map((_, i) => `<i class="${i < P.step - 1 ? 'on' : i === P.step - 1 ? 'cur' : ''}"></i>`).join('');
    document.getElementById('app').innerHTML = `<div class="mp">
      <header class="mp-top"><div class="mp-brand"><span class="mp-seal">汉</span><span><b>Hành trình học</b><small>Tháng ${P.month}/14 thân chung · ${sect === 'hsk' ? 'đích: HSK9' : 'đích: BCT'}</small></span></div>
        <div class="mp-stats"><span class="mp-pill" title="Chuỗi ngày">🔥 ${P.streak}</span><span class="mp-pill" title="Tổng sao">⭐ ${got}/${totalStars}</span></div></header>
      <nav class="mp-rail" aria-label="Chọn chặng">${LV.slice().reverse().map(l => `<button data-lv="${l.i}" class="${l.i === open ? 'on' : ''} ${lvState(l)} ${l.kind}" title="${l.name}">${l.code}</button>`).join('')}</nav>
      <main class="mp-world">${LV.slice().reverse().map(tier).join('')}</main>
      <aside class="mp-side"><h2><span class="mp-seal">${sl.seal}</span>${sl.kind === 'world' ? `Cấp ${sl.code} · ` : ''}${sl.name}</h2><p>${info(sl).sub} · ${when(info(sl).m)} · xong sau ${ym(info(sl).m[1])}</p><ol>${SL.map(x => `<li class="${sl.kind === 'world' ? st(x.id) : 'lock'}"><span>${x.id}</span>${x.title}</li>`).join('')}</ol></aside>
      <div class="mp-go"><span class="mp-ic">${cur.hz.slice(0, 1)}</span><div class="mp-got"><b>${cur.id} · ${cur.title}</b><small>Cấp ${curI + 1} · Chặng ${P.step}/6 · ${STEPS[P.step - 1]}</small><div class="mp-steps">${steps}</div></div>
        <button class="mp-btn ghost" data-lv="${curI}">${open === curI ? 'Thu map' : `Mở map ${curI + 1}`}</button><button class="mp-btn go">Học tiếp</button></div>
    </div><div class="mp-toast" role="status"></div>`;
    const t = open != null && (document.querySelector(`.mp-tier[data-tier="${open}"] .mp-stone.now`) || document.querySelector(`.mp-tier[data-tier="${open}"]`));
    if (t) t.scrollIntoView({ block: 'center' });
  }
  function toast(m) { const t = document.querySelector('.mp-toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 1900); }
  function swap(fn) { if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(fn); else fn(); }
  document.addEventListener('click', e => {
    const sb = e.target.closest('[data-sect]');
    if (sb) return swap(() => { sect = sb.dataset.sect; render(); });
    const b = e.target.closest('[data-lv]');
    if (b) { const i = +b.dataset.lv, L = LV[i];
      if (L.kind === 'world' && i > curI + 1) return toast(`🔒 Cấp ${i + 1} mở sau Cấp ${i}`);
      if (L.kind === 'world' && i === curI + 1) return toast(`→ #/nhay/c${i + 1} (thi nhảy cóc)`);
      return swap(() => { open = open === i ? null : i; render(); }); }
    const s = e.target.closest('.mp-stone');
    if (s) { const k = s.classList; return toast(k.contains('lock') ? `🔒 ${s.dataset.id} mở khi bạn học tới đó` : k.contains('todo') ? `Học xong bài ${P.cur} trước` : `→ #/hoc/${s.dataset.id}`); }
    if (e.target.closest('.mp-gate')) return toast('→ #/nhay/c2 (thi nhảy cóc)');
    if (e.target.closest('.mp-btn.go')) return toast(`→ #/hoc/${P.cur}`);
  });
  render();
})();
