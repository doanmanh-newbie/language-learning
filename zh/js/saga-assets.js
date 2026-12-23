/* =========================================================
   HánFlash — Saga Map Asset Manifest, Multi-Layer Scenery & Mascot (Full 11 Biomes)
   Tất cả asset dùng phong cách vector phẳng 2D thống nhất (xem ASSETS_LICENSES.md):
   - Thư viện cảnh vật & linh vật Gấu trúc từ shared/journey/journey-art.js (window.JOURNEY)
   - Các công trình chuyên đề mở rộng (sân bay, tàu cao tốc, phố trà sữa/ẩm thực, cảng & kho BCT, trạm y tế/đô thị)
     vẽ cùng hệ vector phẳng 2D với journey-art.js
   - 30 icon Phosphor Duotone MIT từ zh/js/journey-icons.js (window.SAGA_ICONS)
   - 4 tranh minh họa thế giới WebP (zh/img/worlds/w1..w4.webp) tải lazy kèm fallback SVG
   ========================================================= */
window.SAGA_ASSETS = (() => {
  /* 11 chủ đề địa hình & khí quyển cho toàn bộ 34 chặng (cả Chế độ Sáng & Tối) */
  const THEMES = {
    sunrise: {
      img: 'img/worlds/w1.webp', fb: 'sun', gear: 'truong',
      light: { sky1: '#fff4dc', sky2: '#fde5be', mtn1: '#f0cfa0', mtn2: '#e2bb86', hill: '#d6e5b3', mound: '#c9dc9d', acc: '#d97706' },
      dark:  { sky1: '#1b2640', sky2: '#242942', mtn1: '#233252', mtn2: '#1d2b45', hill: '#1c3338', mound: '#27454a', acc: '#f59e0b' },
    },
    school: {
      img: 'img/worlds/w1.webp', fb: 'book-open', gear: 'truong',
      light: { sky1: '#e6f5dc', sky2: '#d5ecc7', mtn1: '#b8dca8', mtn2: '#9fcd8e', hill: '#c5e4a8', mound: '#aed68c', acc: '#3f8f54' },
      dark:  { sky1: '#162738', sky2: '#19323c', mtn1: '#1d3b46', mtn2: '#17303b', hill: '#183b36', mound: '#214f47', acc: '#4ade80' },
    },
    market: {
      img: 'img/worlds/w1.webp', fb: 'lamp', gear: 'truong',
      light: { sky1: '#fdf0dc', sky2: '#f8e0c2', mtn1: '#e8c49c', mtn2: '#dbb083', hill: '#edd3ad', mound: '#e2be8f', acc: '#c85a32' },
      dark:  { sky1: '#22223b', sky2: '#2c253d', mtn1: '#352a45', mtn2: '#282038', hill: '#33283d', mound: '#47344d', acc: '#fb923c' },
    },
    park: {
      img: 'img/worlds/w2.webp', fb: 'tree', gear: 'truong',
      light: { sky1: '#e2f4ee', sky2: '#d1ebe2', mtn1: '#a8d5c7', mtn2: '#8ec4b4', hill: '#bce2d2', mound: '#a1d3be', acc: '#2b8a6e' },
      dark:  { sky1: '#132836', sky2: '#15343d', mtn1: '#1a414a', mtn2: '#14333b', hill: '#163d3f', mound: '#1f5355', acc: '#2dd4bf' },
    },
    airport: {
      img: 'img/worlds/w3.webp', fb: 'globe-hemisphere-east', gear: 'daihoc',
      light: { sky1: '#e2effb', sky2: '#cfe3f7', mtn1: '#adcce9', mtn2: '#92b9de', hill: '#c5ddf4', mound: '#aacbea', acc: '#2f74b8' },
      dark:  { sky1: '#132238', sky2: '#172b47', mtn1: '#1d3659', mtn2: '#162a47', hill: '#1a3250', mound: '#244269', acc: '#60a5fa' },
    },
    campus: {
      img: 'img/worlds/w2.webp', fb: 'graduation-cap', gear: 'daihoc',
      light: { sky1: '#f9ecd9', sky2: '#f2dec2', mtn1: '#dfb995', mtn2: '#d0a37b', hill: '#ebd0ae', mound: '#debc92', acc: '#b84f3a' },
      dark:  { sky1: '#1e2238', sky2: '#27263d', mtn1: '#322d4a', mtn2: '#26233b', hill: '#2c2942', mound: '#3c3657', acc: '#f472b6' },
    },
    city: {
      img: 'img/worlds/w3.webp', fb: 'buildings', gear: 'daihoc',
      light: { sky1: '#e8effa', sky2: '#d7e3f5', mtn1: '#b8cae6', mtn2: '#9db4d8', hill: '#cad8ee', mound: '#b3c6e4', acc: '#3b66a8' },
      dark:  { sky1: '#141e33', sky2: '#1a2742', mtn1: '#223254', mtn2: '#192742', hill: '#1d2d4a', mound: '#273d63', acc: '#60a5fa' },
    },
    office: {
      img: 'img/worlds/w3.webp', fb: 'briefcase', gear: 'vanphong',
      light: { sky1: '#e4eef8', sky2: '#d4e4f4', mtn1: '#b2cbe3', mtn2: '#97b7d6', hill: '#c8dced', mound: '#aec9e0', acc: '#2d6399' },
      dark:  { sky1: '#131f33', sky2: '#182840', mtn1: '#1e3352', mtn2: '#172942', hill: '#1b2f4a', mound: '#253f61', acc: '#38bdf8' },
    },
    harbor: {
      img: 'img/worlds/w3.webp', fb: 'briefcase', gear: 'vanphong',
      light: { sky1: '#dff0f5', sky2: '#cbe5ee', mtn1: '#9ec8d8', mtn2: '#82b5c8', hill: '#b8dce8', mound: '#9bcad9', acc: '#1f6f8b' },
      dark:  { sky1: '#112330', sky2: '#152e3d', mtn1: '#1b3b4d', mtn2: '#142f3e', hill: '#173747', mound: '#214c61', acc: '#22d3ee' },
    },
    bamboo: {
      img: 'img/worlds/w4.webp', fb: 'plant', gear: 'vanphong',
      light: { sky1: '#dff2ea', sky2: '#cde8dd', mtn1: '#9ecfb9', mtn2: '#82bca3', hill: '#b8dfd0', mound: '#9bceb9', acc: '#24755f' },
      dark:  { sky1: '#112628', sky2: '#153233', mtn1: '#1b4040', mtn2: '#143333', hill: '#173b39', mound: '#20514e', acc: '#34d399' },
    },
    peak: {
      img: 'img/worlds/w4.webp', fb: 'cloud', gear: 'vanphong',
      light: { sky1: '#e4e9f7', sky2: '#d5ddf1', mtn1: '#b3c0e0', mtn2: '#96a7d1', hill: '#c9d3ec', mound: '#b1bfdf', acc: '#4f5f96' },
      dark:  { sky1: '#151b30', sky2: '#1b223d', mtn1: '#232c4f', mtn2: '#1b2340', hill: '#202847', mound: '#2b365e', acc: '#818cf8' },
    },
  };

  /* Các công trình chuyên đề mở rộng vẽ đồng bộ phong cách vector phẳng 2D của journey-art.js */
  const EXTRA = {
    stall: () => `<rect x="-32" y="-32" width="64" height="32" rx="3" fill="#FFF3DF" stroke="#C9826B" stroke-width="2"/>
      <rect x="-34" y="-14" width="68" height="14" rx="2" fill="#C9826B"/>
      ${[-30, -18, -6, 6, 18].map((x, i) => `<rect x="${x}" y="-44" width="12" height="13" rx="2" fill="${i % 2 ? '#FFFDF8' : '#E4573D'}"/>`).join('')}
      <circle cx="-12" cy="-21" r="6" fill="#F5C04A"/><rect x="4" y="-26" width="16" height="11" rx="2" fill="#B03A2E"/>
      <text x="12" y="-18" text-anchor="middle" font-family="Noto Sans SC" font-size="7.5" fill="#FFE7A8">美食</text>`,
    boba: () => `<path d="M-14 -42 L14 -42 L10 0 L-10 0 Z" fill="#F8D8A8" stroke="#8C6A5A" stroke-width="2"/>
      <rect x="-17" y="-47" width="34" height="6" rx="3" fill="#E4573D"/>
      <rect x="-3" y="-62" width="6" height="18" rx="2" fill="#3B3F4A"/>
      ${[-6, 0, 6, -3, 4].map((x, i) => `<circle cx="${x}" cy="${-5 - (i % 2) * 5}" r="2.6" fill="#4A3525"/>`).join('')}`,
    plane: () => `<g transform="translate(0 -32) rotate(-12)">
      <ellipse cx="0" cy="0" rx="34" ry="8" fill="#FFFFFF" stroke="#5B86B5" stroke-width="2"/>
      <path d="M-8 -4 L-22 -22 L-10 -22 L4 -4 Z" fill="#3D7DD8"/><path d="M-26 -4 L-34 -16 L-24 -16 L-18 -4 Z" fill="#E4573D"/>
      <path d="M-4 4 L-16 18 L-6 18 L6 4 Z" fill="#7BA8D9"/>
      ${[-12, -4, 4, 12].map(x => `<circle cx="${x}" cy="-1" r="2" fill="#9CC8EA"/>`).join('')}</g>`,
    train: () => `<rect x="-42" y="-24" width="84" height="22" rx="10" fill="#FFFFFF" stroke="#5B86B5" stroke-width="2"/>
      <rect x="-38" y="-13" width="76" height="4" fill="#3D7DD8"/>
      ${[-26, -10, 6, 22].map(x => `<rect x="${x}" y="-20" width="11" height="6" rx="2" fill="#9CC8EA"/>`).join('')}
      <text x="0" y="-4" text-anchor="middle" font-family="Noto Sans SC" font-size="7" font-weight="700" fill="#284C72">高铁</text>`,
    terminal: () => `<rect x="-44" y="-34" width="88" height="34" rx="4" fill="#EEF4FA" stroke="#7F9BB8" stroke-width="2"/>
      <path d="M-52 -34 Q0 -52 52 -34 Z" fill="#3D7DD8"/>
      ${[-32, -12, 8, 28].map(x => `<rect x="${x}" y="-26" width="12" height="20" rx="2" fill="#9CC8EA"/>`).join('')}
      <rect x="-20" y="-46" width="40" height="12" rx="3" fill="#1F2A37"/>
      <text x="0" y="-37" text-anchor="middle" font-family="Noto Sans SC" font-size="8" fill="#FFE7A8">机场</text>`,
    signpost: () => `<rect x="-2.5" y="-56" width="5" height="56" rx="2" fill="#7A6455"/>
      <path d="M-28 -48 L22 -48 L28 -41 L22 -34 L-28 -34 Z" fill="#3D7DD8"/>
      <text x="-2" y="-38.5" text-anchor="middle" font-family="Noto Sans SC" font-size="8" fill="#FFF">北京 · 东</text>
      <path d="M26 -30 L-22 -30 L-28 -23 L-22 -16 L26 -16 Z" fill="#5BAE7E"/>
      <text x="2" y="-20.5" text-anchor="middle" font-family="Noto Sans SC" font-size="8" fill="#FFF">上海 · 南</text>`,
    ship: () => `<ellipse cx="0" cy="2" rx="44" ry="8" fill="#82C4D8" opacity=".65"/>
      <path d="M-38 -12 L38 -12 L28 2 L-28 2 Z" fill="#284C72"/>
      <rect x="-26" y="-26" width="16" height="14" rx="1.5" fill="#E4573D"/><rect x="-8" y="-26" width="16" height="14" rx="1.5" fill="#F5A623"/>
      <rect x="10" y="-32" width="16" height="20" rx="2" fill="#EEF4FA" stroke="#5C6B7A" stroke-width="1.5"/>`,
    warehouse: () => `<rect x="-40" y="-36" width="80" height="36" rx="3" fill="#E6EEF4" stroke="#7E93A8" stroke-width="2"/>
      <path d="M-44 -36 L0 -54 L44 -36 Z" fill="#3F6E9E"/>
      <rect x="-18" y="-24" width="36" height="24" rx="2" fill="#B8C7D6"/>
      <rect x="-22" y="-45" width="44" height="11" rx="2" fill="#1F2A37"/>
      <text x="0" y="-37" text-anchor="middle" font-family="Noto Sans SC" font-size="7.5" fill="#FFE7A8">仓库</text>`,
    contract: () => `<rect x="-20" y="-48" width="40" height="48" rx="4" fill="#FFFDF8" stroke="#9FB0C2" stroke-width="2"/>
      ${[-34, -26, -18].map(y => `<rect x="-12" y="${y}" width="24" height="3" rx="1.5" fill="#9FB0C2"/>`).join('')}
      <text x="0" y="-38" text-anchor="middle" font-family="Noto Sans SC" font-size="7.5" font-weight="700" fill="#1F2A37">合同</text>
      <circle cx="9" cy="-9" r="6" fill="#E4573D" opacity=".88"/>`,
    clinic: () => `<rect x="-34" y="-44" width="68" height="44" rx="4" fill="#FFFFFF" stroke="#9FB0C2" stroke-width="2"/>
      <rect x="-38" y="-48" width="76" height="7" rx="3" fill="#5BAE7E"/>
      <rect x="-3" y="-38" width="6" height="16" rx="1" fill="#E4573D"/><rect x="-8" y="-33" width="16" height="6" rx="1" fill="#E4573D"/>
      <rect x="-9" y="-16" width="18" height="16" rx="2" fill="#9CC8EA"/>`,
    skyline: () => `<rect x="-28" y="-58" width="24" height="58" rx="2" fill="#7E9BB8"/>
      <rect x="-2" y="-74" width="28" height="74" rx="2" fill="#4E7399"/>
      ${[-64, -52, -40, -28, -16].map(y => `<rect x="3" y="${y}" width="7" height="6" rx="1" fill="#FFE7A8" opacity=".85"/><rect x="14" y="${y}" width="7" height="6" rx="1" fill="#CFE6F7" opacity=".85"/>`).join('')}`,
    bridge: () => `<ellipse cx="0" cy="2" rx="44" ry="10" fill="#9AD5CA" opacity=".7"/>
      <path d="M-38 0 Q0 -34 38 0 L28 0 Q0 -18 -28 0 Z" fill="#D8C9B2" stroke="#8C7A65" stroke-width="2"/>
      ${[-22, -11, 0, 11, 22].map(x => `<rect x="${x - 1.5}" y="${-16 - (1 - Math.abs(x) / 28) * 10}" width="3" height="8" rx="1" fill="#EFE6D5"/>`).join('')}`,
  };

  /* Cụm landmark minh họa màu cho toàn bộ 11 chủ đề chặng */
  const LANDMARKS = {
    sunrise: [
      { draw: a => a.board(0, 0, .86, '你好'), vb: '-46 -92 92 104', mound: true, fb: 'chalkboard' },
      { draw: a => a.lantern(0, -28, .92) + a.tree(-22, 2, .65, '#6fbb7c'), vb: '-52 -80 96 90', mound: true, fb: 'sun' },
      { draw: a => a.books(-8, 0, .9) + a.pencil(24, -2, .66, 22), vb: '-44 -58 88 68', mound: true, fb: 'books' },
      { draw: a => a.hut(0, 0, .82) + a.bush(24, 4, .58), vb: '-44 -60 94 70', mound: true, fb: 'tree' },
    ],
    school: [
      { draw: a => a.school(0, 0, .58), vb: '-58 -76 116 84', mound: true, fb: 'chalkboard' },
      { draw: a => a.tree(-14, 0, .86, '#65b874') + a.bush(18, 4, .66), vb: '-48 -80 98 90', mound: true, fb: 'tree' },
      { draw: a => a.board(0, 0, .82, '你好'), vb: '-44 -88 88 96', mound: true, fb: 'pencil-simple' },
      { draw: a => a.bus(0, 0, .86), vb: '-46 -44 92 52', mound: true, fb: 'bus' },
      { draw: a => a.books(-10, 0, .88) + a.bag(24, 0, .78), vb: '-44 -50 90 60', mound: true, fb: 'backpack' },
      { draw: a => a.desk(0, 0, .95) + a.pencil(26, -6, .58, -22), vb: '-42 -62 88 70', mound: true, fb: 'book-open' },
    ],
    market: [
      { draw: () => EXTRA.stall(), vb: '-44 -52 88 60', mound: true, fb: 'lamp' },
      { draw: a => EXTRA.boba() + a.lantern(24, -28, .66), vb: '-36 -68 80 76', mound: true, fb: 'coffee' },
      { draw: a => a.hut(0, 0, .84) + a.lantern(26, -30, .7), vb: '-44 -62 94 72', mound: true, fb: 'sun' },
      { draw: a => a.tree(-12, 0, .78, '#7cc080') + a.bench(18, 4, .6), vb: '-46 -76 96 86', mound: true, fb: 'tree' },
    ],
    park: [
      { draw: () => EXTRA.bridge(), vb: '-48 -38 96 52', mound: false, fb: 'tree' },
      { draw: a => a.pond(0, -6, 38, 17) + a.bush(-24, -10, .55), vb: '-48 -42 96 60', mound: false, fb: 'plant' },
      { draw: a => a.blossom(0, 0, .85), vb: '-36 -98 84 106', mound: true, fb: 'plant' },
      { draw: a => a.bench(0, 0, .84) + a.lamp(26, 2, .68), vb: '-42 -70 92 78', mound: true, fb: 'lamp' },
      { draw: a => a.tree(-10, 0, .86, '#5eb482') + a.rock(22, 4, .75), vb: '-46 -80 96 90', mound: true, fb: 'tree' },
    ],
    airport: [
      { draw: () => EXTRA.terminal(), vb: '-56 -56 112 64', mound: true, fb: 'buildings' },
      { draw: a => EXTRA.plane() + a.cloud(18, -14, .46, .9), vb: '-46 -64 96 72', mound: false, fb: 'globe-hemisphere-east' },
      { draw: () => EXTRA.train(), vb: '-48 -34 96 44', mound: true, fb: 'bus' },
      { draw: () => EXTRA.signpost(), vb: '-38 -62 76 70', mound: true, fb: 'flag-pennant' },
      { draw: a => a.bag(-12, 0, .88) + a.wallClock(18, 2, .72), vb: '-42 -68 88 76', mound: true, fb: 'backpack' },
    ],
    campus: [
      { draw: a => a.library(0, 0, .54), vb: '-58 -68 116 76', mound: true, fb: 'books' },
      { draw: a => a.ginkgo(-8, 0, .86) + a.bench(22, 4, .54), vb: '-46 -86 98 96', mound: true, fb: 'tree' },
      { draw: a => a.gradCap(0, -18, .96) + a.books(0, 4, .76), vb: '-42 -56 84 68', mound: true, fb: 'graduation-cap' },
      { draw: a => a.blossom(-4, 0, .82) + a.lamp(26, 2, .65), vb: '-40 -96 92 104', mound: true, fb: 'plant' },
    ],
    city: [
      { draw: () => EXTRA.skyline(), vb: '-38 -80 76 88', mound: true, fb: 'buildings' },
      { draw: () => EXTRA.clinic(), vb: '-44 -54 88 62', mound: true, fb: 'star' },
      { draw: () => EXTRA.train(), vb: '-48 -34 96 44', mound: true, fb: 'bus' },
      { draw: a => a.tree(-12, 0, .82, '#5fb086') + a.lamp(20, 2, .68), vb: '-46 -78 92 86', mound: true, fb: 'lamp' },
    ],
    office: [
      { draw: a => a.meetingRoom(0, 0, .86), vb: '-42 -86 84 94', mound: true, fb: 'buildings' },
      { draw: a => a.officeDesk(0, 0, .9), vb: '-40 -58 80 68', mound: true, fb: 'laptop' },
      { draw: a => a.coffeeMachine(0, 0, .9), vb: '-36 -74 72 82', mound: true, fb: 'coffee' },
      { draw: a => a.waterCooler(-14, 0, .84) + a.printer(16, 0, .64), vb: '-42 -62 88 70', mound: true, fb: 'briefcase' },
    ],
    harbor: [
      { draw: () => EXTRA.ship(), vb: '-48 -40 96 52', mound: false, fb: 'globe-hemisphere-east' },
      { draw: () => EXTRA.warehouse(), vb: '-48 -58 96 66', mound: true, fb: 'buildings' },
      { draw: () => EXTRA.contract(), vb: '-36 -56 72 64', mound: true, fb: 'notebook' },
      { draw: a => a.meetingRoom(0, 0, .84), vb: '-42 -86 84 94', mound: true, fb: 'briefcase' },
    ],
    bamboo: [
      { draw: a => a.pagoda(0, 0, .92, '#d96b52'), vb: '-42 -84 84 92', mound: true, fb: 'globe-hemisphere-east' },
      { draw: a => a.bamboo(-14, 0, .66) + a.rock(22, 2, .74), vb: '-36 -86 84 96', mound: true, fb: 'plant' },
      { draw: a => a.pond(0, -6, 36, 16) + a.lantern(24, -26, .68), vb: '-44 -54 88 68', mound: false, fb: 'trophy' },
      { draw: a => a.hut(0, 0, .84) + a.pine(26, 2, .56), vb: '-44 -60 94 68', mound: true, fb: 'notebook' },
    ],
    peak: [
      { draw: a => a.pagoda(0, 0, .9, '#5d6a96') + a.cloud(-22, -62, .48, .88), vb: '-52 -84 96 92', mound: true, fb: 'cloud' },
      { draw: a => a.pine(-10, 0, .84) + a.cloud(18, -46, .48, .85), vb: '-44 -78 92 86', mound: true, fb: 'trophy' },
      { draw: a => a.lantern(0, -24, .88) + a.bamboo(14, 4, .5), vb: '-36 -74 84 82', mound: true, fb: 'star' },
    ],
  };

  const isDark = () => document.documentElement.dataset.theme === 'dark';
  const palOf = key => {
    const t = THEMES[key] || THEMES.school;
    return isDark() ? t.dark : t.light;
  };

  function iconSvg(name) {
    const map = window.SAGA_ICONS || {};
    const body = map[name];
    return body ? `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${body}</svg>` : '';
  }

  /* Lớp 1: Cảnh nền nhiều lớp trải rộng 100% hai bên màn hình (núi xa · đồi gần · mây/sao trời) */
  function chapterBackdropSVG(themeKey, seedIdx = 0) {
    const p = palOf(themeKey), dark = isDark();
    const flip = seedIdx % 2 === 0 ? 1 : -1;
    const stars = dark
      ? [[12, 14, 1.8], [24, 9, 1.4], [78, 12, 1.8], [89, 20, 1.3], [64, 8, 1.5], [35, 18, 1.2], [93, 9, 1.6]]
          .map(([x, y, r]) => `<circle cx="${x * 10}" cy="${y * 4}" r="${r}" fill="#fef3c7" opacity=".55"/>`).join('')
      : `<circle cx="${flip > 0 ? 860 : 140}" cy="64" r="34" fill="#fff7d6" opacity=".68"/>`;
    const clouds = `<g fill="${dark ? '#93c5fd' : '#ffffff'}" opacity="${dark ? '.1' : '.52'}">
        <ellipse cx="${flip > 0 ? 160 : 820}" cy="76" rx="74" ry="20"/>
        <ellipse cx="${flip > 0 ? 190 : 790}" cy="66" rx="46" ry="18"/>
        <ellipse cx="${flip > 0 ? 810 : 190}" cy="130" rx="64" ry="17"/>
        <ellipse cx="${flip > 0 ? 785 : 215}" cy="121" rx="38" ry="14"/>
      </g>`;
    return `<svg class="hj-scene-svg" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="hjs-${themeKey}-${seedIdx}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p.sky1}" stop-opacity=".95"/>
          <stop offset="100%" stop-color="${p.sky2}" stop-opacity=".95"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="400" fill="url(#hjs-${themeKey}-${seedIdx})"/>
      ${stars}${clouds}
      <path d="M-20 265 Q140 165 310 230 T660 215 T1020 250 L1020 405 L-20 405 Z" fill="${p.mtn1}" opacity=".55"/>
      <path d="M-20 310 Q180 225 380 285 T760 270 T1020 305 L1020 405 L-20 405 Z" fill="${p.mtn2}" opacity=".45"/>
      <path d="M-20 355 Q230 305 500 345 T1020 340 L1020 405 L-20 405 Z" fill="${p.hill}" opacity=".62"/>
    </svg>`;
  }

  /* Lớp 2: Cụm landmark minh họa màu xen kẽ hai bên đường cong (pointer-events: none + fallback Phosphor) */
  function propHTML(themeKey, idx, xPct, yPct, sizePx = 88) {
    const list = LANDMARKS[themeKey] || LANDMARKS.school;
    const item = list[idx % list.length];
    const art = window.JOURNEY && window.JOURNEY.art;
    const p = palOf(themeKey);
    if (art && item && typeof item.draw === 'function') {
      const hill = item.mound
        ? `<ellipse cx="0" cy="4" rx="42" ry="12" fill="${p.mound}" opacity=".85"/><ellipse cx="0" cy="7" rx="34" ry="8" fill="#000" opacity=".08"/>`
        : '';
      return `<span class="hj-landmark" style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;--lw:${sizePx}px" aria-hidden="true">
        <svg viewBox="${item.vb}" width="${sizePx}" height="${Math.round(sizePx * .94)}" aria-hidden="true">${hill}${item.draw(art)}</svg>
      </span>`;
    }
    const fb = iconSvg((item && item.fb) || 'tree');
    return fb ? `<span class="hj-prop" style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;--s:34px;--ic:${p.acc}" aria-hidden="true">${fb}</span>` : '';
  }

  /* Linh vật Gấu trúc HánFlash đứng tại màn hiện tại (dùng JOURNEY.panda + phụ kiện theo chặng) */
  function mascotHTML(themeKey, side = 'r') {
    const JArt = window.JOURNEY;
    const spec = THEMES[themeKey] || THEMES.school;
    const gear = JArt && JArt.THEMES && JArt.THEMES[spec.gear] ? JArt.THEMES[spec.gear].gear : null;
    if (JArt && typeof JArt.panda === 'function') {
      return `<span class="hj-mascot ${side}" aria-hidden="true">${JArt.panda(gear, '')}</span>`;
    }
    return `<span class="hj-mascot ${side} fb" aria-hidden="true">🐼</span>`;
  }

  /* Ảnh thu nhỏ vignette trong thẻ chặng (tải lazy, có fallback SVG nếu ảnh lỗi/thiếu) */
  function worldThumbHTML(themeKey) {
    const spec = THEMES[themeKey] || THEMES.school;
    const fb = iconSvg(spec.fb);
    return `<span class="hj-thumb" aria-hidden="true">
      <img src="${spec.img}" alt="" loading="lazy" decoding="async" onerror="this.hidden=true;if(this.nextElementSibling)this.nextElementSibling.hidden=false;">
      <span class="hj-thumb-fb" hidden>${fb}</span>
    </span>`;
  }

  return { THEMES, EXTRA, LANDMARKS, palOf, iconSvg, chapterBackdropSVG, propHTML, mascotHTML, worldThumbHTML };
})();
