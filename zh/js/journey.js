/* =========================================================
   HánFlash — Hành trình dạng Saga map + trang "Thêm"
   Bản đồ: đường đi các màn trên nền màu riêng của từng cấp (không dùng tranh), CSS .hj-* trong journey-play.css.
   Dữ liệu: data/saga.json (dựng bằng tools/build_saga.cjs) — hai lộ trình HSK 3.0 và HSK 2.0,
   mỗi lộ trình 3 cấp I, II, III (= HSK 1, 2, 3), mỗi cấp chia thành nhiều màn 10–15 từ.
   Mỗi màn có 3 bước: N.1 Từ vựng · N.2 Nghe chép & dịch · N.3 Đặt câu (trình học: journey-play.js).
   Tiến độ: S.saga = { std:'hsk3'|'hsk2', pos:{ hsk3:{m,sub,b} }, mem:{ hz:{ l:1..6, d:ms } }, sect }
     m = số thứ tự màn trong lộ trình (đếm từ 0), sub = bước 1..3, b = nhóm 5 từ đang học ở bước 1.
   Trí nhớ 6 cấp: 1 Mới học (ôn sau 20 phút) · 2 Biết (10 giờ) · 3 Gần thuộc (1 ngày) · 4 Đã thuộc (3 ngày)
     · 5 Nhớ dai (7 ngày) · 6 Không quên (21 ngày). Sao của màn = cấp nhớ thấp nhất trong màn (tối đa 6).
   Có từ 4 màn đến hạn ôn trở lên thì không mở màn mới.
   ========================================================= */
(function () {
  const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
  const IV = [0, 20 * MIN, 10 * HOUR, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
  const MEM_NAMES = ['Chưa học', 'Mới học', 'Biết', 'Gần thuộc', 'Đã thuộc', 'Nhớ dai', 'Không quên'];
  const SUB_NAMES = ['Từ vựng', 'Nghe chép & dịch', 'Đặt câu'];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  const BLOCK_AT = 4;
  const STDS = { hsk3: 'HSK 3.0', hsk2: 'HSK 2.0' };

  let DATA = null, loading = null;
  const TR = {}; // lộ trình đã dựng: { levels:[{code, n, mans:[...]}], flat:[màn] }

  function prepare(d) {
    const words = d.words.map(([hz, py, hv, vs, vi, si]) => {
      const s = si >= 0 && d.sents[si];
      return { hz, py, hv, vs, vi: vi || vs, s: s ? { zh: s[0], py: s[1], vi: s[2], tiles: s[3].split('|'), en: s[4] || '' } : null };
    });
    for (const [key, t] of Object.entries(d.tracks)) {
      const flat = [];
      const levels = t.levels.map((lv, li) => {
        const L = { code: li + 1, roman: ROMAN[li], n: lv.n, mans: [] };
        lv.man.forEach((ids, k) => { const m = { g: flat.length, lv: L, k, no: k + 1, words: ids.map(i => words[i]) }; L.mans.push(m); flat.push(m); });
        return L;
      });
      TR[key] = { name: t.name, levels, flat };
    }
    DATA = d;
  }
  function load() {
    if (DATA) return Promise.resolve(DATA);
    return loading || (loading = fetch('data/saga.json?v=s2').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { prepare(d); return d; }).catch(e => { loading = null; throw e; }));
  }

  /* ---------- Tiến độ & trí nhớ ---------- */
  function st() {
    if (!S.saga) S.saga = { std: 'hsk3', pos: {}, mem: {}, sect: (S.journey && S.journey.sect) || 'hsk' };
    const g = S.saga; g.pos = g.pos || {}; g.mem = g.mem || {};
    if (!STDS[g.std]) g.std = 'hsk3';
    return g;
  }
  const track = () => TR[st().std];
  function pos() {
    const g = st(), t = track();
    let p = g.pos[g.std];
    if (!p || !t || p.m < 0 || p.m > t.flat.length) p = g.pos[g.std] = { m: 0, sub: 1, b: 0 };
    return p;
  }
  const mem = hz => st().mem[hz] || null;
  const now = () => Date.now();
  function setMem(hz, l, at = now()) {
    l = Math.max(1, Math.min(6, l));
    const m = st().mem[hz] = { l, d: at + IV[l] };
    // Giữ "Từ đã học"/Ôn tập cũ của app nhận ra từ này
    S.wordMemory[hz] = { box: Math.min(7, l - 1), due: fmtDate(new Date(m.d)) };
    return m;
  }
  /* Học xong một từ ở bước 1 → cấp 1 (ôn sau 20 phút). Từ đã nhớ cao hơn thì giữ nguyên */
  function learned(hz) { const m = mem(hz); if (!m || m.l < 1) setMem(hz, 1); }
  /* Bấm "Đã biết" khi xem thẻ → cấp 3 (ôn sau 1 ngày) */
  function known(hz) { const m = mem(hz); if (!m || m.l < 3) setMem(hz, 3); }
  /* Ôn đúng ngay lần đầu → lên 1 cấp */
  function promote(hz) { const m = mem(hz); setMem(hz, (m ? m.l : 0) + 1); }
  /* Ôn sai: mặc định giữ cấp, hẹn lại theo cấp hiện tại; người học có thể tự chọn tụt 1 cấp */
  function keep(hz) { const m = mem(hz); setMem(hz, m ? m.l : 1); }
  function drop(hz) { const m = mem(hz); setMem(hz, (m ? m.l : 2) - 1); }

  const isDue = hz => { const m = mem(hz); return !!m && m.d <= now(); };
  const manStarted = m => m.words.some(w => mem(w.hz));
  function manState(m) {
    const p = pos();
    if (m.g < p.m) return 'done';
    if (m.g === p.m) return 'now';
    return m.g === p.m + 1 ? 'todo' : 'lock';
  }
  /* Sao của màn: cấp nhớ thấp nhất trong màn (0 nếu còn từ chưa học) */
  const manStars = m => m.words.reduce((s, w) => Math.min(s, (mem(w.hz) || { l: 0 }).l), 6);
  const dueWordsOf = m => m.words.filter(w => isDue(w.hz));
  const dueMans = () => (track() ? track().flat.filter(m => m.g <= pos().m && dueWordsOf(m).length) : []);
  const nextDueAt = () => { let t = Infinity; for (const m of track().flat) for (const w of m.words) { const x = mem(w.hz); if (x && x.d < t) t = x.d; } return t; };
  /* Màn mới (chưa học từ nào) bị khoá khi có từ 4 màn đến hạn ôn trở lên */
  function blocked() {
    const p = pos(), cur = track().flat[p.m];
    if (!cur || p.sub > 1 || p.b > 0 || manStarted(cur)) return false;
    return dueMans().length >= BLOCK_AT;
  }
  const manOf = (code, no) => { const L = track() && track().levels[code - 1]; return L ? L.mans[no - 1] || null : null; };
  const label = m => `${m.lv.roman} · Màn ${m.no}`;
  const href = m => `${m.lv.code}-${m.no}`;
  function savePos(o) { Object.assign(pos(), o); save(); }
  function finishMan(m) {
    const p = pos();
    if (m.g === p.m) { p.m = Math.min(track().flat.length, p.m + 1); p.sub = 1; p.b = 0; }
    save();
    if (window.HF_SYNC && HF_SYNC.afterLesson) HF_SYNC.afterLesson();
  }
  function skipTo(code) { const L = track().levels[code - 1]; if (L) { savePos({ m: L.mans[0].g, sub: 1, b: 0 }); } }

  window.JOURNEY_APP = {
    load, ready: () => !!DATA, track, pos, st, mem, isDue, manState, manStars, manStarted, dueWordsOf, dueMans, blocked, manOf, label, href,
    learned, known, promote, keep, drop, savePos, finishMan, skipTo, IV, MEM_NAMES, SUB_NAMES, ROMAN, BLOCK_AT, nextDueAt,
  };

  /* ---------- Trang chủ: bản đồ dạng các dải thế giới xếp chồng ----------
     Thời gian tính bằng tháng/năm: 3 cấp thân chung (14 tháng) → cổng Sơn Môn chọn tông môn
     → 6 cảnh giới Tu Tiên (đến tháng 66). Các chặng sau cấp III chưa có bài nên chỉ xem trước. */
  const WORLDS = [
    { place: 'Trường học', m: [1, 3], c: '#5bae5e', bg: ['#4f9a63', '#2f6f47'], region: 'truong' },
    { place: 'Đại học', m: [4, 7], c: '#c94f3d', bg: ['#c0614a', '#8e3b2d'], region: 'daihoc' },
    { place: 'Văn phòng', m: [8, 14], c: '#2f7fc1', bg: ['#3a7cb8', '#23527e'], region: 'vanphong' },
  ];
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
  const sectOf = () => st().sect === 'bct' ? 'bct' : 'hsk';
  const laterInfo = t => sectOf() === 'bct' && t.bct ? t.bct : { ...t.hsk, sub: t.hsk.sub + (sectOf() === 'bct' && t.kind === 'realm' ? ' · chuyển sang Văn Uyên' : '') };
  /* Đường đi lượn sóng trong một dải: t 0..1 (dưới → trên), trả %; nhiều màn thì nhiều khúc lượn hơn */
  const pt = (t, ph, waves) => ({ x: 50 + 24 * Math.sin(t * Math.PI * waves + ph), y: 96 - t * 90 });
  const trail = (ph, waves) => { let d = ''; const n = Math.max(40, Math.round(waves * 16)); for (let k = 0; k <= n; k++) { const q = pt(k / n, ph, waves); d += (k ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(2); } return d; };
  const wavesOf = n => Math.max(2.2, n / 4);
  /* Đồ vật trang trí dọc đường đi (SVG 40×40, không dùng ảnh): cấp I = trường tiểu học, II = đại học, III = văn phòng.
     Ba mẫu giao diện (S.saga.ui): a "Sân trường" (đồ vật màu), b "Vở ô li" (nét mực xanh), c "Bảng đen" (nét phấn). */
  const PROPS = {
    tree: '<rect x="18" y="25" width="4" height="13" fill="#8b5a2b"/><circle cx="20" cy="16" r="12" fill="#5cb85c"/><circle cx="15" cy="13" r="4" fill="#7fd07f"/>',
    pencil: '<g transform="rotate(-35 20 20)"><rect x="8" y="16" width="22" height="8" fill="#ffc83d"/><polygon points="30,16 38,20 30,24" fill="#f5d7a1"/><polygon points="35.5,18.6 38,20 35.5,21.4" fill="#333"/><rect x="4" y="16" width="4" height="8" fill="#f28b9b"/></g>',
    book: '<rect x="5" y="10" width="30" height="21" rx="2" fill="#4a90d9"/><rect x="7.5" y="12" width="11.5" height="17" fill="#fff"/><rect x="21" y="12" width="11.5" height="17" fill="#fff"/><path d="M10 16h7M10 20h7M23 16h7M23 20h7" stroke="#9ab" stroke-width="1.2"/>',
    bag: '<path d="M14 12V8h12v4" fill="none" stroke="#b03a33" stroke-width="2.5"/><rect x="8" y="12" width="24" height="24" rx="5" fill="#e8584f"/><rect x="12" y="22" width="16" height="8" rx="2" fill="#f7a39d"/>',
    apple: '<path d="M20 13q1-6 6-7" stroke="#6b4226" stroke-width="2" fill="none"/><ellipse cx="25" cy="9" rx="4" ry="2" fill="#5cb85c"/><circle cx="20" cy="24" r="11" fill="#e74c3c"/>',
    ball: '<circle cx="20" cy="20" r="13" fill="#fff" stroke="#333" stroke-width="1.5"/><polygon points="20,14 25.5,18 23.5,24.5 16.5,24.5 14.5,18" fill="#333"/>',
    board: '<rect x="4" y="8" width="32" height="22" rx="2" fill="#2f5d3a" stroke="#a0703a" stroke-width="2.5"/><text x="20" y="24" font-size="12" text-anchor="middle" fill="#fff" font-family="Noto Sans SC,sans-serif">学</text><path d="M12 30l-3 8M28 30l3 8" stroke="#a0703a" stroke-width="2"/>',
    ruler: '<g transform="rotate(20 20 20)"><rect x="3" y="15" width="34" height="9" fill="#f5c542"/><path d="M7 15v4M11 15v3M15 15v4M19 15v3M23 15v4M27 15v3M31 15v4" stroke="#7a5b00" stroke-width="1"/></g>',
    star: '<polygon points="20,4 24.5,15 36,15 26.5,22 30,34 20,27 10,34 13.5,22 4,15 15.5,15" fill="#ffd75e"/>',
    flag: '<rect x="9" y="4" width="2.5" height="34" fill="#888"/><path d="M11.5 5h20l-5 7 5 7h-20z" fill="#e74c3c"/><polygon points="17,9 18,11.5 20.6,11.5 18.5,13 19.3,15.5 17,14 14.7,15.5 15.5,13 13.4,11.5 16,11.5" fill="#ffd75e"/>',
    laptop: '<rect x="9" y="10" width="22" height="15" rx="1.5" fill="#34495e"/><rect x="11" y="12" width="18" height="11" fill="#8fd3fe"/><rect x="5" y="26" width="30" height="3.5" rx="1.5" fill="#95a5a6"/>',
    cup: '<path d="M14 10q2-3 0-6M20 10q2-3 0-6" stroke="#bbb" stroke-width="1.5" fill="none"/><path d="M26 18h4a4 4 0 0 1 0 8h-4" fill="none" stroke="#8b5a2b" stroke-width="2"/><rect x="10" y="13" width="16" height="20" rx="3" fill="#fff" stroke="#8b5a2b" stroke-width="2"/>',
    lamp: '<rect x="19" y="10" width="2.5" height="28" fill="#555"/><path d="M12 12h16l-4-7h-8z" fill="#f5c542"/>',
    building: '<rect x="10" y="5" width="20" height="33" fill="#5d7ea8"/><path d="M13 9h4v4h-4zM23 9h4v4h-4zM13 16h4v4h-4zM23 16h4v4h-4zM13 23h4v4h-4zM23 23h4v4h-4z" fill="#cfe8ff"/><rect x="17.5" y="31" width="5" height="7" fill="#33475f"/>',
    briefcase: '<path d="M15 14v-4h10v4" fill="none" stroke="#5e3b19" stroke-width="2.5"/><rect x="6" y="14" width="28" height="19" rx="3" fill="#8b5a2b"/><rect x="18" y="21" width="4" height="4" fill="#f5c542"/>',
    calendar: '<rect x="7" y="9" width="26" height="25" rx="3" fill="#fff" stroke="#c0392b" stroke-width="2"/><rect x="7" y="9" width="26" height="7" fill="#c0392b"/><text x="20" y="30" font-size="11" text-anchor="middle" fill="#333" font-family="Nunito,sans-serif" font-weight="900">15</text>',
  };
  const PROP_SETS = [
    ['tree', 'pencil', 'book', 'bag', 'apple', 'ball', 'board', 'ruler', 'star', 'flag'],
    ['tree', 'book', 'laptop', 'cup', 'lamp', 'star', 'ball'],
    ['building', 'briefcase', 'laptop', 'cup', 'calendar', 'tree', 'lamp'],
  ];
  const UIS = { a: 'Sân trường', b: 'Vở ô li', c: 'Bảng đen' };
  const prop = (name, x, y, size, tilt) => `<svg class="hj-prop" viewBox="0 0 40 40" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${size}px;height:${size}px;transform:translate(-50%,-50%) rotate(${tilt}deg)" aria-hidden="true">${PROPS[name]}</svg>`;
  /* Trang trí ở phía đối diện đường đi tại mỗi màn + chữ Hán mờ (mẫu b, c) */
  function decoFor(li, k, q, m, ui) {
    const r = rnd(li * 1000 + k * 37 + 11), set = PROP_SETS[li] || PROP_SETS[0];
    const side = q.x > 50 ? -1 : 1, x = Math.max(7, Math.min(93, 100 - q.x + side * (4 + 8 * r()))), y = q.y + (r() - .5) * 1.2;
    let h = prop(set[Math.floor(r() * set.length)], x, y, 34 + Math.round(r() * 14), Math.round((r() - .5) * 24));
    if (r() < .45) h += prop(set[Math.floor(r() * set.length)], Math.max(6, Math.min(94, x + side * 10)), y + 1.1, 24, Math.round((r() - .5) * 30));
    if (ui !== 'a' && m.words[1]) h += `<span class="hj-ghost hz" style="left:${side > 0 ? 70 : 12}%;top:${(y + 1.2).toFixed(1)}%" aria-hidden="true">${esc(m.words[1].hz.slice(0, 1))}</span>`;
    return h;
  }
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
  const dueIn = ms => { const d = ms - now(); if (d <= 0) return 'bây giờ'; if (d < HOUR) return `${Math.ceil(d / MIN)} phút nữa`; if (d < DAY) return `${Math.round(d / HOUR)} giờ nữa`; return `${Math.round(d / DAY)} ngày nữa`; };

  let open = null, lastLv = null, lastStd = null; // open: chỉ số dải đang mở (0..2 = cấp có bài, sau đó là các chặng xem trước)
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
    if (!DATA) {
      render(`<div class="empty"><span class="hz">路</span><h2>Đang mở bản đồ…</h2></div>`);
      const here = location.hash;
      return load().then(() => { if (location.hash === here) viewJourney(); })
        .catch(() => render(`<div class="empty"><span class="hz">路</span><h2>Chưa tải được hành trình</h2><p>Kiểm tra mạng rồi tải lại trang.</p></div>`));
    }
    const g = st(), T = track(), p = pos(), done = p.m >= T.flat.length;
    const cur = T.flat[Math.min(p.m, T.flat.length - 1)], lv = cur.lv, curI = lv.code - 1, nL = T.levels.length;
    if (lastStd !== g.std) { open = null; lastStd = g.std; lastLv = null; }
    if (lastLv !== lv.code) { if (lastLv != null && open != null) open = curI; lastLv = lv.code; }
    const W0 = WORLDS[curI];
    const got = T.flat.reduce((s, m) => s + (m.g < p.m || manStarted(m) ? manStars(m) : 0), 0);
    const lvStars = L => L.mans.reduce((s, m) => s + (m.g < p.m || manStarted(m) ? manStars(m) : 0), 0);
    const lvState = i => i < curI ? 'done' : i === curI ? 'now' : 'lock';
    const dues = dueMans(), block = blocked(), ui = UIS[g.ui] ? g.ui : 'a';
    const tiers = [...T.levels.map((l, i) => ({ kind: 'world', l, i })), ...LATER.map((t, k) => ({ ...t, i: nL + k }))];

    const tier = X => {
      const i = X.i, isOpen = open === i, ph = i * 1.3, s = lvState(i), real = X.kind === 'world';
      const L = real ? X.l.mans : Array.from({ length: X.kind === 'gate' ? 3 : 6 }, (_, k) => ({ no: `${X.seal}${k + 1}`, title: X.kind === 'gate' ? GATE_STEPS[k] : `${X.name} · công pháp ${k + 1}` }));
      const W = real ? WORLDS[i] || WORLDS[2] : {};
      const inf = real ? { sub: `HSK ${X.l.code} · ${X.l.n} từ · ${L.length} màn`, m: W.m } : laterInfo(X);
      const n = isOpen ? L.length : 5, waves = isOpen ? wavesOf(n) : 2.2;
      let deco = '';
      const stones = Array.from({ length: n }, (_, k) => {
        const q = pt((k + .5) / n, ph, waves), ps = `left:${q.x}%;top:${q.y}%`;
        if (!isOpen) return `<i class="hj-pebble" style="${ps}"></i>`;
        const m = L[k];
        if (!real) return `<button class="hj-stone lock later" data-code="${m.no}" style="${ps}" aria-label="${esc(m.title)}, sắp có"><span class="hj-num">${m.no}</span></button>`;
        const ss = manState(m), stars = manStars(m), due = (ss === 'done' || ss === 'now') && dueWordsOf(m).length;
        const words = `<span class="hj-words ${q.x > 50 ? 'l' : 'r'}" aria-hidden="true">${m.words.slice(0, 3).map(w => esc(w.hz)).join(' ')}</span>`;
        deco += decoFor(i, k, q, m, ui);
        const said = ss === 'done' ? `đã xong, ${stars}/6 sao${due ? ', cần ôn' : ''}` : ss === 'now' ? `đang học, bước ${p.sub}/3` : ss === 'todo' ? 'màn tiếp theo' : 'chưa mở';
        return `<button class="hj-stone ${ss}${due ? ' due' : ''}" data-man="${href(m)}" style="${ps}" aria-label="Màn ${m.no}, ${said}">
          <span class="hj-num">${ss === 'done' && !due ? '✓' : ss === 'lock' ? '🔒' : m.no}</span>
          ${ss === 'done' ? `<span class="hj-st" aria-hidden="true">★${stars}</span>` : ''}
          ${due ? '<span class="hj-due" aria-hidden="true">Ôn</span>' : ''}
          ${ss === 'now' ? '<span class="hj-you">Bạn ở đây</span>' : ''}${words}</button>`;
      }).join('');
      const title = real ? `${X.l.roman} · ${W.place}` : `${X.name} ${X.hz}`;
      const seal = real ? X.l.roman : X.seal;
      const nx = real && T.levels[i + 1];
      const badge = real ? (i <= curI + 1 ? X.l.roman : '🔒') : '🔒';
      const sect = isOpen && X.kind === 'gate' ? `<div class="hj-sect" role="group" aria-label="Chọn tông môn">
          <button data-sect="hsk" aria-pressed="${sectOf() === 'hsk'}"><b>文 Văn Uyên</b><small>HSK4→9 · đến tháng 66 (5 năm 6 tháng)</small></button>
          <button data-sect="bct" aria-pressed="${sectOf() === 'bct'}"><b>商 Thương Minh</b><small>BCT · đến tháng 32 (2 năm 8 tháng)</small></button></div>` : '';
      return `<section class="hj-tier ${isOpen ? 'open' : ''} ${s} ${X.kind}" data-tier="${i}" style="--c:${real ? W.c : X.c};--n:${n}">
        <div class="hj-art"${real ? ` style="--bg1:${W.bg[0]};--bg2:${W.bg[1]}"` : ''}>${real ? '' : inkArt(X, i)}</div>
        <div class="hj-trail"><svg class="hj-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${trail(ph, waves)}"/></svg>${deco}${stones}</div>
        <div class="hj-label"><span class="hj-seal brush" aria-hidden="true">${seal}</span><span><b>${title}</b>
          <small>${inf.sub} · ${when(inf.m)}</small>
          <small>⏳ xong sau ${ym(inf.m[1])} · <button class="hj-open" data-lv="${i}">${isOpen ? 'Thu map ▴' : 'Mở map ▾'}</button></small></span></div>
        <button class="hj-badge ${s}" data-lv="${i}" aria-label="${title}"><b>${badge}</b><small>${real ? `★ ${lvStars(X.l)}/${L.length * 6}` : when(inf.m).replace('Tháng ', 'T')}</small></button>
        ${sect}${isOpen && nx && i === curI ? `<button class="hj-gate" data-jh="gate">⛩ Thi nhảy cóc sang ${nx.roman} · HSK ${nx.code}</button>` : ''}
      </section>`;
    };
    const steps = SUB_NAMES.map((_, k) => `<i class="${k < p.sub - 1 ? 'on' : k === p.sub - 1 ? 'cur' : ''}"></i>`).join('');
    const firstDue = dues[0];
    const goText = done ? `Đã xong ${T.name} cấp III` : `${label(cur)} · ${cur.words.length} từ`;
    const goSub = done ? 'Ôn lại các màn để giữ sao' : block ? `🔒 ${dues.length} màn đến hạn ôn — ôn trước để mở màn mới`
      : `Bước ${p.sub}/3 · ${cur.no}.${p.sub} ${SUB_NAMES[p.sub - 1]}${p.sub === 1 && p.b ? ` · nhóm ${p.b + 1}/${Math.ceil(cur.words.length / 5)}` : ''}`;
    const cta = block || done ? (firstDue ? `<a class="hj-btn go" href="#/on/${href(firstDue)}">Ôn ${label(firstDue)}</a>` : '')
      : `<a class="hj-btn go" href="#/hoc/${href(cur)}">${p.sub > 1 || p.b > 0 ? 'Học tiếp' : 'Bắt đầu'}</a>`;
    const nd = !dues.length && T.flat.some(m => manStarted(m)) ? nextDueAt() : Infinity;
    render(`<div class="hj" data-region="${W0.region}" data-ui="${ui}">
      <header class="hj-top"><div class="hj-brand"><span class="hj-seal brush" aria-hidden="true">${lv.roman}</span><span><b>${lv.roman} · HSK ${lv.code}</b><small>${done ? 'Hoàn thành' : `Màn ${cur.no}/${lv.mans.length}`} · ${T.name}</small></span></div>
        <div class="hj-stats"><span class="hj-pill" title="Chuỗi ngày học">🔥 ${S.streak || 0}</span><span class="hj-pill" title="Tổng sao (mỗi màn tối đa 6)">⭐ ${got}</span></div></header>
      <h1 class="sr-only">Hành trình ${T.name}: cấp ${lv.roman} (HSK ${lv.code})</h1>
      <div class="hj-std hj-uisel" role="group" aria-label="Chọn mẫu giao diện (thử)">${Object.entries(UIS).map(([k, n]) => `<button data-ui="${k}" aria-pressed="${ui === k}">${k.toUpperCase()} · ${n}</button>`).join('')}</div>
      <div class="hj-std" role="group" aria-label="Chọn chuẩn HSK">${Object.entries(STDS).map(([k, n]) => `<button data-std="${k}" aria-pressed="${g.std === k}">${n}</button>`).join('')}</div>
      ${dues.length ? `<a class="hj-duebar ${block ? 'block' : ''}" href="#/on/${href(firstDue)}">⏰ ${dues.length} màn đến hạn ôn${block ? ' · phải ôn trước khi học màn mới' : ` · ôn ${label(firstDue)}`} →</a>`
        : nd < Infinity ? `<p class="hj-duebar calm">Lần ôn tới: ${dueIn(nd)}</p>` : ''}
      <nav class="hj-rail" aria-label="Chọn chặng">${tiers.slice().reverse().map(X => `<button data-lv="${X.i}" class="${X.i === open ? 'on' : ''} ${lvState(X.i)} ${X.kind}" title="${X.kind === 'world' ? `${X.l.roman} · HSK ${X.l.code}` : X.name}">${X.kind === 'world' ? X.l.roman : X.seal}</button>`).join('')}</nav>
      <div class="hj-world">${tiers.slice().reverse().map(tier).join('')}</div>
      <div class="hj-go">
        <span class="hj-ic hz" aria-hidden="true">${esc(cur.words[0].hz.slice(0, 1))}</span>
        <div class="hj-got"><b>${goText}</b><small>${goSub}</small><div class="hj-steps" aria-hidden="true">${steps}</div></div>
        <button class="hj-btn ghost" data-jh="fold" aria-pressed="${open === curI}">${open === curI ? 'Thu map' : `Mở map ${lv.roman}`}</button>
        ${cta}
      </div>
    </div>`);
    // Đưa màn đang học (hoặc dải đang mở) vào giữa màn hình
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
    if (!e.target.closest('.hj') || !DATA) return;
    const T = track(), p = pos(), curI = T.flat[Math.min(p.m, T.flat.length - 1)].lv.code - 1;
    if (e.target.closest('[data-jh="fold"]')) return setOpen(open === curI ? null : curI);
    const us = e.target.closest('button[data-ui]');
    if (us) { st().ui = us.dataset.ui; save(); return viewJourney(); }
    const sd = e.target.closest('[data-std]');
    if (sd) { st().std = sd.dataset.std; save(); return viewJourney(); }
    const cta = e.target.closest('.hj-btn.go');
    if (cta && open !== curI) { e.preventDefault(); const h = cta.getAttribute('href');
      return setOpen(curI).then(() => { location.hash = h; }); }
    if (e.target.closest('[data-jh="gate"]')) { const nx = T.levels[curI + 1]; if (nx) location.hash = `#/nhay/${nx.code}`; return; }
    const sb = e.target.closest('[data-sect]');
    if (sb) { st().sect = sb.dataset.sect; save(); return setOpen(open); }
    const b = e.target.closest('[data-lv]');
    if (b) {
      const i = +b.dataset.lv, L = T.levels[i];
      if (!L || i <= curI) return setOpen(open === i ? null : i); // cấp đã/đang học, hoặc chặng sau thân chung (xem trước)
      if (i === curI + 1) { location.hash = `#/nhay/${L.code}`; return; }
      return toast(`🔒 Cấp ${L.roman} mở sau cấp ${T.levels[i - 1].roman}`);
    }
    const nd = e.target.closest('.hj-stone');
    if (!nd) return;
    if (nd.classList.contains('later')) return toast(`🔒 ${nd.dataset.code} đang được soạn, mở sau khi xong thân chung`);
    const [c, no] = nd.dataset.man.split('-').map(Number), m = manOf(c, no), s = manState(m);
    if (s === 'done') location.hash = `#/on/${href(m)}`;
    else if (s === 'now') { if (blocked()) toast(`🔒 Có ${dueMans().length} màn đến hạn ôn — ôn trước rồi học màn mới`); else location.hash = `#/hoc/${href(m)}`; }
    else if (s === 'todo') toast(`Học xong ${label(T.flat[p.m])} trước để mở màn ${m.no}`);
    else toast(`🔒 Màn ${m.no} mở khi bạn học tới đó`);
  });

  load().catch(() => {}); // nạp sớm để bản đồ mở nhanh
  routes.unshift([/^$/, viewJourney], [/^them$/, viewMore], [/^homnay$/, () => viewHome()],
    [/^hoc\/\d+\.\d+$/, () => { location.hash = '#/'; }]); // đường dẫn bài cũ (1.1, 1.2…) → về bản đồ
  /* Đánh dấu mục menu đang chọn cho các đường dẫn mới */
  const baseNavKey = navKey;
  navKey = h => !h || /^(hoc|on|nhay)\//.test(h) ? 'home' : h === 'tools/dict' ? 'dict' : h === 'practice/dictation' ? 'dictation' : h === 'them' ? 'them' : h === 'homnay' ? 'them' : baseNavKey(h);
})();
