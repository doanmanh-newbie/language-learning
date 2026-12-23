/* =========================================================
   HánFlash — Saga Map Asset Manifest & Safe Fallback
   Chỉ dùng asset thực sự tồn tại trong repo:
   - Thư viện landmark/prop minh họa màu từ shared/journey/journey-art.js (window.JOURNEY.art)
   - 4 tranh thế giới WebP (zh/img/worlds/w1..w4.webp)
   - 30 icon Phosphor Duotone SVG (zh/js/journey-icons.js) làm fallback an toàn
   Mọi prop lớp 2 đều bỏ qua pointer-events / hit-test để không chặn bấm.
   ========================================================= */
window.SAGA_ASSETS = (() => {
  const WORLDS = {
    intro:    { img: 'img/worlds/w1.webp', alt: 'Khởi đầu Pinyin', fallbackIcon: 'sun',                   mound: '#e5d4a6' },
    truong:   { img: 'img/worlds/w1.webp', alt: 'Trường học',      fallbackIcon: 'book-open',             mound: '#b6d98c' },
    daihoc:   { img: 'img/worlds/w2.webp', alt: 'Đại học',         fallbackIcon: 'graduation-cap',        mound: '#e4c89b' },
    vanphong: { img: 'img/worlds/w3.webp', alt: 'Văn phòng',       fallbackIcon: 'briefcase',             mound: '#b5d2ea' },
    tre:      { img: 'img/worlds/w4.webp', alt: 'Chuyên sâu',      fallbackIcon: 'globe-hemisphere-east', mound: '#a6d6c3' },
    later:    { img: 'img/worlds/w4.webp', alt: 'Đỉnh cao',        fallbackIcon: 'cloud',                 mound: '#bcc8e4' },
  };

  /* Danh sách landmark minh họa màu (từ window.JOURNEY.art) cho từng chặng + fallback Phosphor */
  const LANDMARKS = {
    intro: [
      { draw: a => a.board(0, 0, .82, '你好'), vb: '-46 -92 92 104', mound: true, fb: 'chalkboard' },
      { draw: a => a.tree(0, 0, .85, '#76be82') + a.bush(22, 2, .55), vb: '-42 -82 92 94', mound: true, fb: 'tree' },
      { draw: a => a.books(0, 0, .95) + a.pencil(26, -2, .62, 24), vb: '-40 -58 84 68', mound: true, fb: 'books' },
      { draw: a => a.lantern(0, -28, .92) + a.cloud(-18, -56, .48, .85), vb: '-48 -78 88 86', mound: false, fb: 'sun' },
    ],
    truong: [
      { draw: a => a.school(0, 0, .54), vb: '-56 -72 112 80', mound: true, fb: 'chalkboard' },
      { draw: a => a.tree(-12, 0, .82, '#6dbb7c') + a.bush(16, 4, .62), vb: '-48 -78 96 88', mound: true, fb: 'tree' },
      { draw: a => a.bus(0, 0, .82), vb: '-44 -42 88 50', mound: true, fb: 'bus' },
      { draw: a => a.board(0, 0, .78, '谢谢'), vb: '-44 -88 88 96', mound: true, fb: 'pencil-simple' },
      { draw: a => a.books(-10, 0, .85) + a.bag(24, 0, .75), vb: '-42 -48 88 58', mound: true, fb: 'backpack' },
      { draw: a => a.desk(0, 0, .95) + a.cloud(-16, -54, .45, .85), vb: '-42 -72 84 80', mound: true, fb: 'book-open' },
    ],
    daihoc: [
      { draw: a => a.library(0, 0, .5), vb: '-56 -64 112 72', mound: true, fb: 'books' },
      { draw: a => a.ginkgo(-8, 0, .82) + a.bench(20, 4, .52), vb: '-46 -84 96 94', mound: true, fb: 'tree' },
      { draw: a => a.blossom(0, 0, .82), vb: '-36 -96 84 104', mound: true, fb: 'plant' },
      { draw: a => a.gradCap(0, -18, .95) + a.books(0, 4, .75), vb: '-42 -56 84 68', mound: true, fb: 'graduation-cap' },
      { draw: a => a.lamp(-14, 0, .78) + a.bench(14, 2, .68), vb: '-44 -76 88 84', mound: true, fb: 'lamp' },
    ],
    vanphong: [
      { draw: a => a.meetingRoom(0, 0, .82), vb: '-42 -84 84 92', mound: true, fb: 'buildings' },
      { draw: a => a.officeDesk(0, 0, .88), vb: '-40 -58 80 68', mound: true, fb: 'laptop' },
      { draw: a => a.coffeeMachine(0, 0, .88) + a.cloud(18, -58, .42, .85), vb: '-42 -78 88 86', mound: true, fb: 'coffee' },
      { draw: a => a.wallClock(0, 0, .9) + a.bush(22, 4, .48, ['#7fb3d5', '#689fc7', '#94c3e0']), vb: '-38 -82 86 90', mound: true, fb: 'calendar-blank' },
      { draw: a => a.waterCooler(-14, 0, .82) + a.printer(16, 0, .62), vb: '-42 -62 88 70', mound: true, fb: 'briefcase' },
    ],
    tre: [
      { draw: a => a.pagoda(0, 0, .92, '#d96b52'), vb: '-42 -82 84 90', mound: true, fb: 'globe-hemisphere-east' },
      { draw: a => a.bamboo(-14, 0, .62) + a.rock(22, 2, .72), vb: '-36 -84 82 94', mound: true, fb: 'plant' },
      { draw: a => a.pond(0, -6, 36, 16) + a.lantern(24, -26, .68), vb: '-44 -54 88 68', mound: false, fb: 'trophy' },
      { draw: a => a.hut(0, 0, .84) + a.pine(26, 2, .56), vb: '-44 -60 94 68', mound: true, fb: 'notebook' },
      { draw: a => a.blossom(-6, 0, .78) + a.lantern(22, -32, .65), vb: '-36 -92 84 100', mound: true, fb: 'star' },
    ],
    later: [
      { draw: a => a.pagoda(0, 0, .88, '#5d6a96') + a.cloud(-22, -62, .46, .88), vb: '-52 -82 96 90', mound: true, fb: 'cloud' },
      { draw: a => a.pine(-10, 0, .82) + a.cloud(18, -46, .48, .85), vb: '-44 -76 92 84', mound: true, fb: 'trophy' },
      { draw: a => a.lantern(0, -24, .88) + a.bamboo(14, 4, .5), vb: '-36 -74 84 82', mound: true, fb: 'globe-hemisphere-east' },
    ],
  };

  function iconSvg(name) {
    const map = window.SAGA_ICONS || {};
    const body = map[name];
    return body ? `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${body}</svg>` : '';
  }

  /* Render cụm landmark minh họa màu ở Lớp 2 (xen kẽ 2 bên đường cong, pointer-events: none, có fallback Phosphor) */
  function propHTML(regionKey, idx, xPct, yPct, sizePx = 88) {
    const list = LANDMARKS[regionKey] || LANDMARKS.truong;
    const item = list[idx % list.length];
    const art = window.JOURNEY && window.JOURNEY.art;
    const moundColor = (WORLDS[regionKey] && WORLDS[regionKey].mound) || '#b6d98c';
    if (art && item && typeof item.draw === 'function') {
      const hill = item.mound ? `<ellipse cx="0" cy="4" rx="40" ry="12" fill="${moundColor}" opacity=".72"/><ellipse cx="0" cy="7" rx="34" ry="8" fill="#000" opacity=".06"/>` : '';
      return `<span class="hj-landmark" style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;--lw:${sizePx}px" aria-hidden="true">
        <svg viewBox="${item.vb}" width="${sizePx}" height="${Math.round(sizePx * .95)}" aria-hidden="true">${hill}${item.draw(art)}</svg>
      </span>`;
    }
    // Fallback an toàn nếu journey-art.js chưa nạp
    const fb = iconSvg(item && item.fb || 'tree');
    return fb ? `<span class="hj-prop" style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;--s:34px;--ic:${moundColor}" aria-hidden="true">${fb}</span>` : '';
  }

  /* Render tranh minh họa vùng dạng vignette mềm đặt trong thẻ chặng (có fallback an toàn nếu ảnh thiếu/lỗi) */
  function worldThumbHTML(regionKey) {
    const spec = WORLDS[regionKey];
    if (!spec) return '';
    const fb = iconSvg(spec.fallbackIcon);
    return `<span class="hj-thumb" aria-hidden="true">
      <img src="${spec.img}" alt="" loading="lazy" decoding="async" onerror="this.hidden=true;if(this.nextElementSibling)this.nextElementSibling.hidden=false;">
      <span class="hj-thumb-fb" hidden>${fb}</span>
    </span>`;
  }

  return { WORLDS, LANDMARKS, iconSvg, propHTML, worldThumbHTML };
})();
