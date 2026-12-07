/* Bản mẫu thiết kế lại bản đồ "Hành trình" — dữ liệu giả + dựng DOM chung cho 3 phương án (m-a/m-b/m-c).
   Mỗi trang đặt <body data-opt="a|b|c">, CSS riêng lo phần nhìn. */
(function () {
  const LV = [
    { code: 1, name: 'Trường học', sub: 'Cơ bản · HSK1', seal: '学', img: 'img/w1.webp', lessons: ['你好|Chào hỏi thầy cô', '名字|Giới thiệu tên mình', '数字|Đếm số trong lớp', '家人|Giới thiệu gia đình', '教室|Đồ vật trong lớp', '时间|Giờ học trong tuần', '食堂|Ăn ở căn tin', '哪儿|Hỏi đường trong trường'] },
    { code: 2, name: 'Đại học', sub: 'Sơ cấp · HSK2', seal: '大', img: 'img/w2.webp', lessons: ['宿舍|Ký túc xá', '课程|Các môn học', '图书馆|Ở thư viện', '课表|Thời khóa biểu', '买东西|Mua sắm', '天气|Thời tiết', '交通|Đi lại', '爱好|Sở thích', '约定|Hẹn cuối tuần', '考试|Chuẩn bị thi'] },
    { code: 3, name: 'Văn phòng', sub: 'Trung cấp · HSK3', seal: '职', img: 'img/w3.webp', lessons: ['面试|Phỏng vấn', '同事|Đồng nghiệp', '开会|Họp', '邮件|Email công việc', '安排|Hẹn lịch', '出差|Công tác', '午饭|Ăn trưa', '报告|Báo cáo', '请假|Xin nghỉ', '加班|Tăng ca'] },
    { code: 4, name: 'Thành phố', sub: 'HSK4 · sắp có', seal: '城', img: 'img/w4.webp', soon: true, lessons: Array(8).fill('城|Sắp có') },
    { code: 5, name: 'Du học & Nghiên cứu', sub: 'HSK5–9 · sắp có', seal: '研', img: '', soon: true, lessons: Array(6).fill('研|Sắp có') },
  ];
  LV.forEach(l => l.lessons = l.lessons.map((s, i) => { const [hz, title] = s.split('|'); return { id: `${l.code}.${i + 1}`, hz, title }; }));
  const P = { cur: '1.2', step: 2, stars: { '1.1': 3 }, streak: 3 };
  const FLAT = LV.flatMap(l => l.soon ? [] : l.lessons);
  const ci = FLAT.findIndex(x => x.id === P.cur);
  const st = id => { const i = FLAT.findIndex(x => x.id === id); return i < 0 ? 'lock' : i < ci ? 'done' : i === ci ? 'now' : i === ci + 1 ? 'todo' : 'lock'; };
  const curLv = +P.cur.split('.')[0];
  const lvStars = l => l.lessons.reduce((s, x) => s + (P.stars[x.id] || 0), 0);
  const totalStars = FLAT.length * 3, got = Object.values(P.stars).reduce((a, b) => a + b, 0);
  const STEPS = ['Ôn nhanh', 'Từ mới 1', 'Từ mới 2', 'Hội thoại', 'Nghe chép', 'Nhại & nói'];
  let open = null;

  /* Đường đi lượn sóng: t 0..1 (dưới → trên), trả % */
  const pt = (t, ph) => ({ x: 50 + 24 * Math.sin(t * Math.PI * 2.2 + ph), y: 92 - t * 84 });
  function trail(ph) {
    let d = ''; for (let k = 0; k <= 40; k++) { const p = pt(k / 40, ph); d += (k ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }
    return d;
  }
  const lvState = l => l.code < curLv ? 'done' : l.code === curLv ? 'now' : 'lock';

  function tier(l) {
    const isOpen = open === l.code, ph = l.code * 1.3, s = lvState(l);
    const n = isOpen ? l.lessons.length : 5;
    const stones = Array.from({ length: n }, (_, i) => {
      const p = pt((i + .5) / n, ph);
      if (!isOpen) return `<i class="mp-pebble" style="left:${p.x}%;top:${p.y}%"></i>`;
      const x = l.lessons[i], ss = l.soon ? 'lock' : st(x.id);
      return `<button class="mp-stone ${ss}" data-id="${x.id}" style="left:${p.x}%;top:${p.y}%" aria-label="Bài ${x.id} ${x.title}">
        <span class="mp-num">${ss === 'done' ? '✓' : ss === 'lock' ? '🔒' : x.id}</span>
        ${ss === 'done' ? `<span class="mp-st">${'★'.repeat(P.stars[x.id] || 0)}</span>` : ''}
        ${ss === 'now' ? `<span class="mp-you">Bạn ở đây</span>` : ''}
        <span class="mp-tip"><b>${x.id} · ${x.title}</b><small>${x.hz}</small></span></button>`;
    }).join('');
    const first = l.lessons[0].id, last = l.lessons[l.lessons.length - 1].id;
    return `<section class="mp-tier ${isOpen ? 'open' : ''} ${s}${l.soon ? ' soon' : ''}" data-tier="${l.code}">
      <div class="mp-art"${l.img ? ` style="background-image:url(${l.img})"` : ''}>${l.img ? '' : '<i class="mp-moon"></i><i class="mp-mtn"></i>'}</div>
      <div class="mp-trail"><svg class="mp-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${trail(ph)}"/></svg>
      ${stones}</div>
      <div class="mp-label"><span class="mp-seal">${l.seal}</span><span><b>Cấp ${l.code} · ${l.name}</b>
        <small>${l.sub} · ${first}–${last} · <button class="mp-open" data-lv="${l.code}">${isOpen ? 'Thu map ▴' : 'Mở map ▾'}</button></small></span></div>
      <button class="mp-badge ${s}" data-lv="${l.code}" style="--p:${Math.round(lvStars(l) / (l.lessons.length * 3) * 100)}" aria-label="Cấp ${l.code}"><b>${s === 'lock' ? '🔒' : l.code}</b><small>★ ${lvStars(l)}/${l.lessons.length * 3}</small></button>
      ${isOpen && l.code < 5 ? `<button class="mp-gate">⛩ Thi nhảy cóc sang Cấp ${l.code + 1}</button>` : ''}
    </section>`;
  }

  function render() {
    const cur = FLAT[ci], sl = LV[(open || curLv) - 1];
    const steps = STEPS.map((_, i) => `<i class="${i < P.step - 1 ? 'on' : i === P.step - 1 ? 'cur' : ''}"></i>`).join('');
    document.getElementById('app').innerHTML = `<div class="mp">
      <header class="mp-top"><div class="mp-brand"><span class="mp-seal">汉</span><span><b>Hành trình học</b><small>${open ? `Đang mở Cấp ${open}` : 'Chọn 1 cấp để mở map'}</small></span></div>
        <div class="mp-stats"><span class="mp-pill" title="Chuỗi ngày">🔥 ${P.streak}</span><span class="mp-pill" title="Tổng sao">⭐ ${got}/${totalStars}</span></div></header>
      <nav class="mp-rail" aria-label="Chọn cấp">${LV.slice().reverse().map(l => `<button data-lv="${l.code}" class="${l.code === open ? 'on' : ''} ${lvState(l)}">${l.code}</button>`).join('')}</nav>
      <main class="mp-world">${LV.slice().reverse().map(tier).join('')}</main>
      <aside class="mp-side"><h2><span class="mp-seal">${sl.seal}</span>Cấp ${sl.code} · ${sl.name}</h2><p>${sl.sub}</p><ol>${sl.lessons.map(x => `<li class="${sl.soon ? 'lock' : st(x.id)}"><span>${x.id}</span>${x.title}</li>`).join('')}</ol></aside>
      <div class="mp-go"><span class="mp-ic">${cur.hz.slice(0, 1)}</span><div class="mp-got"><b>${cur.id} · ${cur.title}</b><small>Cấp ${curLv} · Chặng ${P.step}/6 · ${STEPS[P.step - 1]}</small><div class="mp-steps">${steps}</div></div>
        <button class="mp-btn ghost" data-lv="${curLv}">${open === curLv ? 'Thu map' : `Mở map ${curLv}`}</button><button class="mp-btn go">Học tiếp</button></div>
    </div><div class="mp-toast" role="status"></div>`;
    const t = open && (document.querySelector(`.mp-tier[data-tier="${open}"] .mp-stone.now`) || document.querySelector(`.mp-tier[data-tier="${open}"]`));
    if (t) t.scrollIntoView({ block: 'center' });
  }
  function toast(m) { const t = document.querySelector('.mp-toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 1800); }
  function toggle(code) {
    const go = () => { open = open === code ? null : code; render(); };
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go); else go();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-lv]');
    if (b) { const c = +b.dataset.lv, L = LV[c - 1];
      if (L.soon) return toast(`🔒 Cấp ${c} · ${L.name} đang được soạn`);
      if (c > curLv + 1) return toast(`🔒 Cấp ${c} mở sau Cấp ${c - 1}`);
      if (c === curLv + 1) return toast(`→ #/nhay/c${c} (thi nhảy cóc)`);
      return toggle(c); }
    const s = e.target.closest('.mp-stone');
    if (s) { const k = s.classList; return toast(k.contains('lock') ? `🔒 Bài ${s.dataset.id} mở khi bạn học tới đó` : k.contains('todo') ? `Học xong bài ${P.cur} trước` : `→ #/hoc/${s.dataset.id}`); }
    if (e.target.closest('.mp-gate')) return toast('→ #/nhay/... (thi nhảy cóc)');
    if (e.target.closest('.mp-btn.go')) return toast(`→ #/hoc/${P.cur}`);
  });
  render();
})();
