/* =========================================================
   HánFlash — Saga Map Asset Manifest & Safe Fallback
   Chỉ tham chiếu asset thực sự tồn tại trong repo:
   - 4 tranh thế giới WebP (zh/img/worlds/w1..w4.webp, sao từ design/hanh-trinh/img/)
   - 30 icon Phosphor Duotone SVG (MIT, window.SAGA_ICONS trong zh/js/journey-icons.js)
   Mọi ảnh đều có xử lý onerror ẩn mượt / chuyển về huy hiệu vector để không bao giờ hiện ảnh vỡ.
   ========================================================= */
window.SAGA_ASSETS = (() => {
  const WORLDS = {
    intro:    { img: 'img/worlds/w1.webp', alt: 'Khởi đầu Pinyin', fallbackIcon: 'sun',            tint: '#d47a2a' },
    truong:   { img: 'img/worlds/w1.webp', alt: 'Trường học',      fallbackIcon: 'book-open',      tint: '#4f9a63' },
    daihoc:   { img: 'img/worlds/w2.webp', alt: 'Đại học',         fallbackIcon: 'graduation-cap', tint: '#c0614a' },
    vanphong: { img: 'img/worlds/w3.webp', alt: 'Văn phòng',       fallbackIcon: 'briefcase',      tint: '#3a7cb8' },
    tre:      { img: 'img/worlds/w4.webp', alt: 'Chuyên sâu',      fallbackIcon: 'globe-hemisphere-east', tint: '#3f7f75' },
  };

  /* Bộ prop Phosphor Duotone theo vùng — chỉ lấy key thực có trong window.SAGA_ICONS */
  const PROPS = {
    intro:    [['sun', '#d47a2a'], ['pencil-simple', '#c97a16'], ['book-open', '#2f7fc1'], ['star', '#d99b12']],
    truong:   [['pencil-simple', '#d97706'], ['book-open', '#2f7fc1'], ['backpack', '#c94f3d'], ['chalkboard', '#2f7d4f'], ['tree', '#2f8f4e'], ['bell-simple', '#c98a12'], ['ruler', '#4f7a5a']],
    daihoc:   [['graduation-cap', '#8e3b2d'], ['books', '#b84a39'], ['laptop', '#3d6fa8'], ['coffee', '#8b5a2b'], ['lamp', '#c48a14'], ['student', '#9c422f'], ['tree', '#2f8f4e']],
    vanphong: [['briefcase', '#2f6ca3'], ['buildings', '#3b5ba5'], ['laptop', '#3d6fa8'], ['calendar-blank', '#b8452e'], ['coffee', '#8b5a2b'], ['notebook', '#2f7d6e'], ['trophy', '#c48a14']],
    tre:      [['globe-hemisphere-east', '#285750'], ['plant', '#2f7d6e'], ['trophy', '#c48a14'], ['notebook', '#3f7f75'], ['cloud', '#5d6a96'], ['star', '#c08a2a']],
    later:    [['cloud', '#5d6a96'], ['trophy', '#c08a2a'], ['globe-hemisphere-east', '#3f7f9f'], ['plant', '#3f7f75']],
  };

  function iconSvg(name) {
    const map = window.SAGA_ICONS || {};
    const body = map[name];
    return body ? `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${body}</svg>` : '';
  }

  /* Render prop đặt ở Lớp 2 (nền trang trí lề, pointer-events: none) */
  function propHTML(regionKey, idx, xPct, yPct, sizePx, tiltDeg) {
    const list = PROPS[regionKey] || PROPS.truong;
    const [name, color] = list[idx % list.length];
    const svg = iconSvg(name);
    if (!svg) return '';
    return `<span class="hj-prop" style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;--s:${sizePx}px;--ic:${color};transform:translate(-50%,-50%) rotate(${tiltDeg}deg)" aria-hidden="true">${svg}</span>`;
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

  return { WORLDS, PROPS, iconSvg, propHTML, worldThumbHTML };
})();
