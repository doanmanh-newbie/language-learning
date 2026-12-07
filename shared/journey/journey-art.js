/* HánFlash · Thư viện "Hành trình" — tranh SVG + bộ vẽ bản đồ dùng chung.
   window.JOURNEY = { THEMES, region(themeId, opts), art: {...các hàm vẽ...} }
   - Mỗi theme = một vùng đất: token màu nằm ở journey.css ([data-region]), phần tranh/đường/cổng/đồ gấu trúc nằm ở đây.
   - region() trả về HTML một khối vùng đất (SVG phong cảnh + lớp nút bấm), không phụ thuộc framework.
   Thêm vùng mới: thêm token vào journey.css và một mục vào THEMES. */
(() => {
  const W = 400;
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const g = (x, y, s, b) => `<g transform="translate(${x} ${y}) scale(${s})">${b}</g>`;
  const txt = (x, y, t, size, fill, font = 'Ma Shan Zheng') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${font}" font-size="${size}" fill="${fill}">${t}</text>`;

  /* ================= Hàm vẽ cơ bản ================= */
  const art = {
    cloud: (x, y, s = 1, o = .9) => g(x, y, s, `<g fill="#FFFFFF" opacity="${o}"><ellipse rx="34" ry="12"/><circle cx="-12" cy="-8" r="13"/><circle cx="10" cy="-12" r="16"/></g>`),
    bush: (x, y, s = 1, c = ['#8ACB9E', '#7CC39A', '#95D2A8']) => g(x, y, s, `<circle cx="-12" r="14" fill="${c[0]}"/><circle cx="8" cy="-4" r="17" fill="${c[1]}"/><circle cx="22" cy="2" r="11" fill="${c[2]}"/>`),
    tree: (x, y, s = 1, c = '#7CC39A') => g(x, y, s, `<rect x="-4" y="-30" width="8" height="32" rx="3" fill="#8C6A5A"/><circle cy="-48" r="26" fill="${c}"/><circle cx="-16" cy="-36" r="16" fill="${c}"/><circle cx="16" cy="-38" r="17" fill="${c}"/><circle cx="-6" cy="-56" r="10" fill="#fff" opacity=".18"/>`),
    rock: (x, y, s = 1) => g(x, y, s, `<ellipse rx="16" ry="9" fill="#C9D3CF"/><ellipse cx="-4" cy="-3" rx="8" ry="4" fill="#DCE4E1"/>`),
    lantern: (x, y, s = 1) => g(x, y, s, `<circle r="22" fill="#FFD9A8" opacity=".45"/><line x1="0" y1="-26" x2="0" y2="-16" stroke="#8C6A5A" stroke-width="2"/>
      <rect x="-9" y="-16" width="18" height="24" rx="8" fill="#F2836B"/><rect x="-6" y="-18" width="12" height="3" rx="1" fill="#F6C453"/><rect x="-6" y="7" width="12" height="3" rx="1" fill="#F6C453"/><line x1="0" y1="10" x2="0" y2="18" stroke="#F6C453" stroke-width="2"/>`),
    bamboo: (x, y, s = 1) => g(x, y, s, [0, 14, 26].map((dx, i) => { const h = 120 - i * 18;
      return `<rect x="${dx}" y="${-h}" width="7" height="${h}" rx="3" fill="${i % 2 ? '#7FBF95' : '#69B184'}"/>` + [.3, .55, .8].map(t => `<rect x="${dx - 1}" y="${-h * t}" width="9" height="2.5" rx="1" fill="#4E9A6C"/>`).join('') +
        [.25, .5].map((t, k) => `<ellipse cx="${dx + (k ? 16 : -10)}" cy="${-h * t}" rx="13" ry="4" fill="#8ACB9E" transform="rotate(${k ? -25 : 25} ${dx + (k ? 16 : -10)} ${-h * t})"/>`).join(''); }).join('')),
    blossom: (x, y, s = 1) => g(x, y, s, `<path d="M0 0 C 4 -30 -6 -50 4 -70 M2 -45 C 14 -55 22 -58 30 -70" stroke="#8C6A5A" stroke-width="5" fill="none" stroke-linecap="round"/>` +
      Array.from({ length: 14 }, () => { const a = rnd() * 6.28, r = 12 + rnd() * 24; return `<circle cx="${8 + Math.cos(a) * r}" cy="${-70 + Math.sin(a) * r * .7}" r="${7 + rnd() * 5}" fill="${rnd() > .4 ? '#F8C3CB' : '#FBD9DE'}"/>`; }).join('')),
    pond: (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#BFE3DE"/><ellipse cx="${x}" cy="${y - 3}" rx="${rx - 8}" ry="${ry - 6}" fill="#CFEDE8"/>` +
      [0, 1, 2].map(i => { const px = x - rx * .5 + i * rx * .5, py = y + (i % 2 ? -ry * .3 : ry * .2);
        return `<ellipse cx="${px}" cy="${py}" rx="12" ry="6" fill="#7CC39A"/>` + (i % 2 ? '' : `<g transform="translate(${px + 3} ${py - 6})">${[-30, 0, 30].map(r => `<ellipse rx="4" ry="8" fill="#F7A8B8" transform="rotate(${r}) translate(0 -3)"/>`).join('')}<circle r="2.5" fill="#F6C453"/></g>`); }).join(''),
    hut: (x, y, s = 1) => g(x, y, s, `<rect x="-22" y="-26" width="44" height="26" fill="#EBD9B4"/><rect x="-7" y="-18" width="14" height="18" fill="#9C7A55"/><path d="M-34 -24 L0 -52 L34 -24 Z" fill="#C9A56B"/>`),
    pagoda: (x, y, s = 1, c = '#F2836B') => g(x, y, s, [0, 1, 2].map(i => { const w = 34 - i * 8, yy = -i * 22;
      return `<rect x="${-w / 2 + 4}" y="${yy - 16}" width="${w - 8}" height="16" fill="#FFF3E2"/><path d="M${-w / 2 - 8} ${yy - 14} Q ${-w / 2} ${yy - 18} ${-w / 2 + 2} ${yy - 24} L ${w / 2 - 2} ${yy - 24} Q ${w / 2} ${yy - 18} ${w / 2 + 8} ${yy - 14} Z" fill="${c}"/>`; }).join('')),
    pine: (x, y, s = 1) => g(x, y, s, `<rect x="-3" y="-14" width="6" height="16" fill="#7A6455"/>${[0, 1, 2].map(i => `<path d="M${-24 + i * 5} ${-12 - i * 18} L0 ${-40 - i * 18} L${24 - i * 5} ${-12 - i * 18} Z" fill="${['#5E8A82', '#6F9A90', '#82AAA0'][i]}"/>`).join('')}<path d="M-8 -66 L0 -76 L8 -66 Z" fill="#fff"/>`),
    peak: (x, y, w, h, c) => `<path d="M${x - w} ${y} L${x - w * .2} ${y - h} L${x} ${y - h * .82} L${x + w * .25} ${y - h * 1.05} L${x + w} ${y} Z" fill="${c}"/><path d="M${x - w * .32} ${y - h * .86} L${x - w * .2} ${y - h} L${x - w * .05} ${y - h * .88} Z" fill="#fff" opacity=".9"/>`,
    roof: (x, y, w) => `<path d="M${x - w} ${y} Q ${x - w * .7} ${y - 8} ${x - w * .6} ${y - 22} L ${x + w * .6} ${y - 22} Q ${x + w * .7} ${y - 8} ${x + w} ${y} Z" fill="#2B2236"/><rect x="${x - w * .55}" y="${y}" width="${w * 1.1}" height="40" fill="#3A2E3E"/>${[-.3, 0, .3].map(f => `<rect x="${x + w * f - 5}" y="${y + 10}" width="10" height="14" rx="2" fill="#F6C453" opacity=".85"/>`).join('')}`,

    /* ---- Trường học (Cấp 1 · Cơ bản) ---- */
    school: (x, y, s = 1) => g(x, y, s, `<rect x="-78" y="-70" width="156" height="70" fill="#FFF3DF"/><rect x="-78" y="-8" width="156" height="8" fill="#E9D5B5"/>
      ${[-58, -34, 22, 46].map(wx => `<rect x="${wx}" y="-56" width="14" height="16" rx="2" fill="#9CC8EA"/><rect x="${wx}" y="-32" width="14" height="16" rx="2" fill="#9CC8EA"/>`).join('')}
      <rect x="-12" y="-36" width="24" height="36" rx="3" fill="#C9826B"/><path d="M-92 -68 Q -80 -74 -76 -86 L76 -86 Q 80 -74 92 -68 Z" fill="#E4573D"/>
      <rect x="-26" y="-112" width="52" height="30" rx="3" fill="#FFF3DF"/><path d="M-34 -110 Q -26 -114 -24 -122 L24 -122 Q 26 -114 34 -110 Z" fill="#E4573D"/>
      <circle cy="-97" r="10" fill="#fff" stroke="#3B3F4A" stroke-width="2"/><path d="M0 -97 v-6 M0 -97 h5" stroke="#3B3F4A" stroke-width="2" stroke-linecap="round"/>
      <rect x="-30" y="-80" width="60" height="16" rx="3" fill="#B03A2E"/>${txt(0, -67, '学校', 13, '#FFE7A8', 'Noto Sans SC')}`),
    schoolGate: (x, y, s = 1) => g(x, y, s, `<rect x="-90" y="-80" width="16" height="90" rx="3" fill="#D8C3A3"/><rect x="74" y="-80" width="16" height="90" rx="3" fill="#D8C3A3"/>
      <rect x="-96" y="-96" width="192" height="22" rx="5" fill="#B03A2E"/>${txt(0, -80, '欢迎来到学校', 14, '#FFE7A8', 'Noto Sans SC')}
      <path d="M-74 -40 h148" stroke="#8A9099" stroke-width="3" stroke-dasharray="2 8"/>`),
    board: (x, y, s = 1, t = '你好') => g(x, y, s, `<path d="M-26 0 L-14 -60 M26 0 L14 -60" stroke="#9C7A55" stroke-width="5" stroke-linecap="round"/>
      <rect x="-36" y="-82" width="72" height="46" rx="4" fill="#3E6B54" stroke="#9C7A55" stroke-width="4"/>${txt(0, -52, t, 20, '#F4F1E6', 'Noto Sans SC')}<path d="M-26 -42 h18" stroke="#fff" stroke-width="2" opacity=".6"/>`),
    books: (x, y, s = 1) => g(x, y, s, `<rect x="-26" y="-12" width="52" height="12" rx="2" fill="#3D7DD8"/><rect x="-22" y="-24" width="46" height="12" rx="2" fill="#F5A623"/><rect x="-24" y="-36" width="44" height="12" rx="2" fill="#E4573D"/>
      ${[-12, -24, -36].map(yy => `<path d="M-20 ${yy + 6} h36" stroke="#fff" stroke-width="1.5" opacity=".6"/>`).join('')}<path d="M-6 -44 l10 -6 l6 10 z" fill="#5BAE7E"/>`),
    pencil: (x, y, s = 1, a = -30) => g(x, y, s, `<g transform="rotate(${a})"><rect x="-6" y="-70" width="12" height="60" fill="#F5C04A"/><rect x="-6" y="-80" width="12" height="10" rx="3" fill="#F7A8B8"/><rect x="-6" y="-72" width="12" height="4" fill="#B9C0CA"/>
      <path d="M-6 -10 L0 6 L6 -10 Z" fill="#F3D9B1"/><path d="M-2 -1 L0 6 L2 -1 Z" fill="#3B3F4A"/></g>`),
    desk: (x, y, s = 1) => g(x, y, s, `<rect x="-26" y="-30" width="52" height="7" rx="2" fill="#C9A56B"/><path d="M-22 -23 v23 M22 -23 v23" stroke="#8C6A5A" stroke-width="4"/><rect x="-14" y="-40" width="18" height="10" rx="1" fill="#fff" stroke="#3D7DD8" stroke-width="1.5"/>`),
    bag: (x, y, s = 1) => g(x, y, s, `<rect x="-16" y="-34" width="32" height="34" rx="8" fill="#3D7DD8"/><rect x="-11" y="-20" width="22" height="14" rx="4" fill="#5C93E3"/><path d="M-8 -34 q8 -12 16 0" stroke="#2A5CA8" stroke-width="3" fill="none"/>`),
    bus: (x, y, s = 1) => g(x, y, s, `<rect x="-44" y="-36" width="88" height="32" rx="8" fill="#F5C04A"/>${[-34, -16, 2, 20].map(wx => `<rect x="${wx}" y="-30" width="14" height="11" rx="2" fill="#CFE6F7"/>`).join('')}<circle cx="-24" cy="-4" r="7" fill="#3B3F4A"/><circle cx="26" cy="-4" r="7" fill="#3B3F4A"/>${txt(0, -10, '校车', 9, '#B03A2E', 'Noto Sans SC')}`),
    crossing: (x, y, w = 70) => Array.from({ length: 5 }, (_, i) => `<rect x="${x - w / 2}" y="${y - 22 + i * 10}" width="${w}" height="6" rx="2" fill="#FFFFFF" opacity=".85"/>`).join(''),

    /* ---- Đại học (Cấp 2 · Sơ cấp) ---- */
    library: (x, y, s = 1) => g(x, y, s, `<rect x="-88" y="-8" width="176" height="10" fill="#D8C3A3"/><rect x="-80" y="-74" width="160" height="66" fill="#F3E4D0"/>
      ${[-64, -36, -8, 20, 48].map(cx => `<rect x="${cx}" y="-70" width="12" height="62" fill="#FFFFFF" opacity=".9"/>`).join('')}
      <path d="M-96 -72 L0 -112 L96 -72 Z" fill="#C0583F"/><rect x="-40" y="-100" width="80" height="16" rx="3" fill="#8E3D2B"/>${txt(0, -88, '图书馆', 12, '#FFE7A8', 'Noto Sans SC')}`),
    ginkgo: (x, y, s = 1) => g(x, y, s, `<rect x="-4" y="-40" width="8" height="42" rx="3" fill="#8C6A5A"/>` +
      Array.from({ length: 11 }, () => { const a = rnd() * 6.28, r = 6 + rnd() * 22; return `<path d="M${Math.cos(a) * r} ${-62 + Math.sin(a) * r * .8} q -9 -12 0 -16 q 9 4 0 16" fill="${rnd() > .4 ? '#E9B83A' : '#F4D77A'}"/>`; }).join('') +
      `<circle cy="-62" r="24" fill="#F0C74E" opacity=".55"/>`),
    bench: (x, y, s = 1) => g(x, y, s, `<rect x="-26" y="-18" width="52" height="6" rx="2" fill="#B9886B"/><rect x="-26" y="-30" width="52" height="5" rx="2" fill="#B9886B"/><path d="M-20 -12 v12 M20 -12 v12" stroke="#5C4A3E" stroke-width="3"/>`),
    lamp: (x, y, s = 1) => g(x, y, s, `<rect x="-2" y="-70" width="4" height="70" fill="#4A4A4A"/><rect x="-9" y="-84" width="18" height="16" rx="4" fill="#F6E7B8" stroke="#4A4A4A" stroke-width="2"/><circle cy="-76" r="16" fill="#FFF1C9" opacity=".4"/>`),
    gradCap: (x, y, s = 1) => g(x, y, s, `<path d="M-30 -10 L0 -24 L30 -10 L0 4 Z" fill="#2E3440"/><rect x="-14" y="-8" width="28" height="12" rx="3" fill="#2E3440"/><path d="M26 -10 v14" stroke="#F5C04A" stroke-width="2"/><circle cx="26" cy="5" r="3" fill="#F5C04A"/>`),

    /* ---- Văn phòng (Cấp 3 · Trung cấp) — mặt cắt toà nhà, mỗi bài một tầng ---- */
    officeDesk: (x, y, s = 1) => g(x, y, s, `<rect x="-8" y="-30" width="16" height="22" rx="4" fill="#5C6B7A"/><rect x="-30" y="-26" width="60" height="6" rx="2" fill="#B9886B"/><path d="M-24 -20 v20 M24 -20 v20" stroke="#8C6A5A" stroke-width="4"/>
      <rect x="-14" y="-52" width="28" height="20" rx="2" fill="#2B2F36"/><rect x="-12" y="-50" width="24" height="15" fill="#9CC8EA"/><rect x="-3" y="-32" width="6" height="6" fill="#2B2F36"/>`),
    meetingRoom: (x, y, s = 1) => g(x, y, s, `<rect x="-30" y="-78" width="60" height="38" rx="3" fill="#fff" stroke="#9FB0C2" stroke-width="2"/>${[8, 14, 11, 22].map((h, i) => `<rect x="${-22 + i * 12}" y="${-46 - h}" width="8" height="${h}" fill="${i === 3 ? '#F2A93B' : '#3F6E9E'}"/>`).join('')}
      <ellipse cy="-14" rx="32" ry="8" fill="#8C6A5A"/><path d="M-20 -8 v8 M20 -8 v8" stroke="#5C4A3E" stroke-width="3"/>${txt(0, -82, '会议室', 9, '#284C72', 'Noto Sans SC')}`),
    waterCooler: (x, y, s = 1) => g(x, y, s, `<rect x="-10" y="-60" width="20" height="22" rx="8" fill="#9CD3F0" opacity=".85"/><rect x="-13" y="-40" width="26" height="40" rx="3" fill="#EEF2F6" stroke="#9FB0C2" stroke-width="2"/><rect x="-5" y="-30" width="4" height="5" fill="#E4573D"/><rect x="2" y="-30" width="4" height="5" fill="#3D7DD8"/>`),
    printer: (x, y, s = 1) => g(x, y, s, `<rect x="-14" y="-46" width="28" height="12" fill="#fff" stroke="#C9CED6"/><rect x="-24" y="-36" width="48" height="24" rx="4" fill="#8796A6"/><rect x="-18" y="-16" width="36" height="6" fill="#fff"/><rect x="-26" y="-12" width="52" height="12" rx="2" fill="#5C6B7A"/><circle cx="16" cy="-28" r="2.5" fill="#5BAE7E"/>`),
    wallClock: (x, y, s = 1) => g(x, y, s, `<circle cy="-60" r="14" fill="#fff" stroke="#3F6E9E" stroke-width="3"/><path d="M0 -60 v-8 M0 -60 h6" stroke="#1F2A37" stroke-width="2" stroke-linecap="round"/><rect x="-22" y="-26" width="44" height="26" rx="3" fill="#C9D3DC"/><rect x="-18" y="-22" width="16" height="18" fill="#fff"/><rect x="2" y="-22" width="16" height="18" fill="#fff"/>`),
    coffeeMachine: (x, y, s = 1) => g(x, y, s, `<rect x="-18" y="-28" width="36" height="6" fill="#B9886B"/><rect x="-14" y="-58" width="26" height="30" rx="3" fill="#3B4048"/><rect x="-10" y="-52" width="18" height="8" rx="1" fill="#F2A93B"/><rect x="-4" y="-40" width="8" height="8" rx="1" fill="#fff"/>${txt(0, -62, '咖啡', 8, '#5C6B7A', 'Noto Sans SC')}<path d="M-14 -22 v22 M14 -22 v22" stroke="#8C6A5A" stroke-width="3"/>`),
    floorSlab: y => `<rect x="40" y="${y}" width="320" height="9" fill="#B8C3CE"/><rect x="40" y="${y + 9}" width="320" height="3" fill="#9FB0C2"/>`,
    officeRoof: y => `<rect x="40" y="${y - 8}" width="320" height="12" fill="#5C6B7A"/><path d="M200 ${y - 70} v-30" stroke="#5C6B7A" stroke-width="3"/><circle cx="200" cy="${y - 102}" r="4" fill="#E4573D"/>` +
      g(200, y - 14, 1, `<rect x="-90" y="-60" width="180" height="46" rx="6" fill="#1F2A37"/><rect x="-84" y="-54" width="168" height="34" rx="4" fill="#284C72"/>${txt(-48, -29, '欢迎', 18, '#FFE7A8', 'Noto Sans SC')}${txt(48, -29, '公司', 18, '#FFE7A8', 'Noto Sans SC')}<path d="M-70 -14 v14 M70 -14 v14" stroke="#1F2A37" stroke-width="5"/>`),
  };

  /* ================= Đường đi ================= */
  function pathD(style, P) {
    let d = `M${P[0][0]} ${P[0][1]}`;
    for (let i = 1; i < P.length; i++) {
      const [x0, y0] = P[i - 1], [x1, y1] = P[i], dy = y0 - y1;
      if (style === 'grid' && Math.abs(x1 - x0) > 2) { const r = Math.min(26, dy / 3), ym = (y0 + y1) / 2, sg = Math.sign(x1 - x0);
        d += ` L${x0} ${ym + r} Q ${x0} ${ym} ${x0 + sg * r} ${ym} L${x1 - sg * r} ${ym} Q ${x1} ${ym} ${x1} ${ym - r} L${x1} ${y1}`; }
      else { const k = style === 'switch' ? dy * .22 : Math.min(80, dy * .5); d += ` C ${x0} ${y0 - k} ${x1} ${y1 + k} ${x1} ${y1}`; }
    }
    return d;
  }
  const road = (d, c, w = 1) => `<path d="${d}" fill="none" stroke="${c[0]}" stroke-width="${34 * w}" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="${c[1]}" stroke-width="${26 * w}" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="${c[2]}" stroke-width="${6 * w}" stroke-linecap="round" stroke-dasharray="3 14"/>`;

  /* ================= Gấu trúc + đồ theo vùng ================= */
  const PANDA = `<ellipse cx="30" cy="66" rx="18" ry="4" fill="rgba(0,0,0,.18)"/><ellipse cx="30" cy="48" rx="17" ry="16" fill="#fff"/><ellipse cx="30" cy="50" rx="10" ry="9" fill="#F3EEE6"/>
    <ellipse cx="15" cy="58" rx="6" ry="8" fill="#3A3642"/><ellipse cx="45" cy="58" rx="6" ry="8" fill="#3A3642"/><circle cx="16" cy="12" r="7" fill="#3A3642"/><circle cx="44" cy="12" r="7" fill="#3A3642"/><circle cx="30" cy="25" r="17" fill="#fff"/>
    <ellipse cx="23" cy="25" rx="5" ry="6" fill="#3A3642" transform="rotate(-20 23 25)"/><ellipse cx="37" cy="25" rx="5" ry="6" fill="#3A3642" transform="rotate(20 37 25)"/>
    <circle cx="24" cy="24" r="1.8" fill="#fff"/><circle cx="38" cy="24" r="1.8" fill="#fff"/><ellipse cx="30" cy="31" rx="2.6" ry="2" fill="#3A3642"/><circle cx="19" cy="32" r="3" fill="#F8C3CB"/><circle cx="41" cy="32" r="3" fill="#F8C3CB"/>
    <path d="M20 44 q-8 -2 -10 -10" stroke="#3A3642" stroke-width="6" stroke-linecap="round" fill="none"/>`;
  const panda = (gear, style) => `<svg class="jr-panda" style="${style}" viewBox="0 -12 64 82" aria-hidden="true">${gear && gear.back || ''}${PANDA}${gear && gear.front || ''}</svg>`;

  /* ================= Các vùng đất ================= */
  const THEMES = {
    truong: {
      name: 'Trường học', seal: '学', style: 'curve', xs: [118, 282], bg: ['#FFF4DE', '#E3F1FB'], road: ['#C9CED6', '#EEF1F5', '#F5C04A'], particle: 'plane',
      gear: { back: `<rect x="40" y="30" width="20" height="26" rx="6" fill="#3D7DD8"/>`,
        front: `<path d="M13 10 Q30 -6 47 10 Z" fill="#F5C04A"/><rect x="10" y="8" width="40" height="5" rx="2.5" fill="#E8A92A"/><path d="M22 40 l-2 14 M38 40 l2 14" stroke="#2A5CA8" stroke-width="3"/>` },
      scenery(RH, nodes) {
        let s = art.cloud(80, 120, 1.1) + art.cloud(320, 190, .9) + `<ellipse cx="200" cy="${RH - 30}" rx="260" ry="70" fill="#F7E7C5"/>`;
        s += art.school(nodes[0].x < 200 ? 300 : 100, RH - 60, .9);
        nodes.forEach((nd, i) => { const left = nd.x < 200, x = left ? 335 + rnd() * 30 : 35 + rnd() * 30;
          if (i === 0) return;
          const k = i % 8, y = nd.y + 36;
          s += k === 1 ? art.board(x, y, .9, ['你好', '谢谢', '名字', '老师'][(i / 8 | 0) % 4]) : k === 3 ? art.pencil(x, y, .9, left ? -25 : 25)
            : [art.tree, null, art.books, null, art.bag, art.desk, art.tree, art.bus][k](x, y, .9);
          if (i % 3 === 2) s += art.crossing(nd.x + (left ? 90 : -90), nd.y - 40, 46); });
        return s;
      },
      gate: y => art.schoolGate(200, y, 1),
    },
    daihoc: {
      name: 'Đại học', seal: '大', style: 'curve', xs: [112, 288], bg: ['#E3F1FB', '#F4E9D6'], road: ['#B9886B', '#E9D3BE', '#FFFFFF'], particle: 'ginkgo',
      gear: { front: `<circle cx="23" cy="25" r="7" fill="none" stroke="#3B2F2A" stroke-width="2"/><circle cx="37" cy="25" r="7" fill="none" stroke="#3B2F2A" stroke-width="2"/><path d="M30 25 h0" stroke="#3B2F2A"/>
        <rect x="2" y="38" width="16" height="20" rx="2" fill="#C0583F"/><rect x="4" y="40" width="3" height="16" fill="#8E3D2B"/>` },
      scenery(RH, nodes) {
        let s = `<rect y="${RH * .2}" width="${W}" height="${RH * .8}" fill="#E7F0DA" opacity=".6"/>` + art.library(200, RH * .55, 1.1);
        for (let i = 0; i < 6; i++) s += art.ginkgo(30 + i * 68, RH * .62 + (i % 2) * 30, .9);
        s += art.lamp(70, RH * .9, 1) + art.bench(330, RH * .92, 1) + art.gradCap(320, RH * .35, 1) + art.cloud(90, RH * .18, 1);
        return s;
      },
      gate: y => art.library(200, y + 10, .8),
    },
    vanphong: {
      name: 'Văn phòng', seal: '职', style: 'grid', xs: [110, 290], bg: ['#F4F7FA', '#B9D3EA'], road: ['#8796A6', '#E6EBF0', '#F2A93B'], particle: 'glint',
      gear: { front: `<path d="M22 38 L30 50 L38 38" stroke="#3F6E9E" stroke-width="2" fill="none"/><rect x="25" y="49" width="10" height="13" rx="1.5" fill="#fff" stroke="#3F6E9E" stroke-width="1.5"/><rect x="27" y="51" width="6" height="4" fill="#F2A93B"/>
        <rect x="0" y="40" width="14" height="18" rx="2" fill="#3F6E9E"/><rect x="3" y="43" width="8" height="2" fill="#fff"/>` },          /* thẻ nhân viên + bìa hồ sơ */
      scenery(RH, nodes) {
        const gap = nodes.length > 1 ? nodes[0].y - nodes[1].y : 110;
        let s = art.cloud(70, 60, 1) + art.cloud(330, 110, .8) + `<rect x="40" y="150" width="320" height="${RH - 150}" fill="#F4F7FA"/>`;
        for (let y = 160; y < RH - 40; y += 26) s += `<rect x="44" y="${y}" width="22" height="16" rx="2" fill="#BFD6EA"/><rect x="334" y="${y}" width="22" height="16" rx="2" fill="#BFD6EA"/>`;
        s += `<path d="M40 150 V${RH} M360 150 V${RH}" stroke="#8796A6" stroke-width="6"/><rect y="${RH - 24}" width="${W}" height="24" fill="#C9D3DC"/>` +
          g(200, RH - 24, 1, `<rect x="-36" y="-60" width="72" height="60" fill="#DCE8F2" stroke="#8796A6" stroke-width="3"/><path d="M0 -60 v60" stroke="#8796A6" stroke-width="2"/>${txt(0, -66, '大厅', 10, '#284C72', 'Noto Sans SC')}`);
        const deco = [art.officeDesk, art.waterCooler, art.meetingRoom, art.printer, art.coffeeMachine, art.officeDesk, art.wallClock];
        nodes.forEach((nd, i) => { if (i) s += art.floorSlab(nd.y + gap / 2 - 6);
          s += `<text x="${nd.x < 200 ? 330 : 70}" y="${nd.y - gap / 2 + 24}" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="13" fill="#7F92A6">${i + 1}F</text>`;
          s += deco[i % deco.length](nd.x < 200 ? 290 : 110, nd.y + gap / 2 - 8, .85); });
        if (nodes.length) s += art.floorSlab(nodes[nodes.length - 1].y - gap / 2 - 6);
        return s;
      },
      gate: y => art.officeRoof(y),
    },
    /* ---- Phong cảnh dự trữ — dùng lại cho chủ đề/cấp khác ---- */
    tre: { name: 'Làng Tre', seal: '竹', style: 'curve', xs: [125, 275], bg: ['#F7EFD9', '#E6F2DE'], road: ['#D9C29A', '#F3E3C3', '#FFF6E0'], particle: 'leaf',
      gear: { front: `<ellipse cx="30" cy="9" rx="24" ry="5" fill="#D9B877"/><path d="M14 9 L30 -6 L46 9 Z" fill="#E8CB8C"/>` },
      scenery: (RH, nodes) => nodes.map((nd, i) => [art.bamboo, art.hut, art.bush, art.rock][i % 4](nd.x < 200 ? 340 : 40, nd.y + 40, 1)).join(''),
      gate: y => g(200, y, 1, `<rect x="-62" y="-90" width="12" height="100" rx="5" fill="#69B184"/><rect x="50" y="-90" width="12" height="100" rx="5" fill="#69B184"/><rect x="-80" y="-98" width="160" height="12" rx="6" fill="#7FBF95"/>`) },
    sen: { name: 'Vườn Sen', seal: '荷', style: 'curve', xs: [110, 290], bg: ['#E6F2DE', '#E2EEF0'], road: ['#E8D6B5', '#FFF8EA', '#FFE3B0'], particle: 'petal',
      gear: { front: `<g transform="translate(8 30)">${[-30, 0, 30].map(r => `<ellipse rx="4" ry="9" fill="#F7A8B8" transform="rotate(${r}) translate(0 -4)"/>`).join('')}<circle r="2.6" fill="#F6C453"/></g>` },
      scenery: (RH, nodes) => nodes.map((nd, i) => i % 3 === 0 ? art.pond(nd.x < 200 ? 330 : 70, nd.y + 30, 56, 26) : [art.blossom, art.lantern, art.bush][i % 3](nd.x < 200 ? 340 : 40, nd.y + 40, 1)).join(''),
      gate: y => g(200, y, 1, `<rect x="-90" y="-82" width="180" height="92" rx="6" fill="#F3E6D3"/><path d="M-90 -82 h180 l-12 -16 h-156 z" fill="#5C7C94"/><circle cy="-30" r="42" fill="#DCE8EE"/><circle cy="-30" r="42" fill="none" stroke="#E2C99C" stroke-width="5"/>`) },
    may: { name: 'Núi Mây', seal: '山', style: 'switch', xs: [95, 305], bg: ['#E2EEF0', '#F6DCC8'], road: ['#AFC0CE', '#E9EEF2', '#FFFFFF'], particle: 'mist',
      gear: { front: `<path d="M16 38 Q30 46 44 38 L44 43 Q30 51 16 43 Z" fill="#E4573D"/>` },
      scenery: (RH, nodes) => { let s = ''; for (let y = RH - 80; y > 120; y -= 430) s += art.peak(70, y, 150, 220, '#C7D6E0') + art.peak(340, y - 140, 140, 260, '#B7CAD7');
        return s + nodes.map((nd, i) => [art.pine, art.cloud, art.rock][i % 3](nd.x < 200 ? 340 : 40, nd.y + 40, 1)).join(''); },
      gate: y => g(200, y, 1, `<rect x="-70" y="-96" width="12" height="106" fill="#8A6F5F"/><rect x="58" y="-96" width="12" height="106" fill="#8A6F5F"/><path d="M-92 -96 Q -80 -104 -76 -116 L76 -116 Q 80 -104 92 -96 Z" fill="#2E9C93"/>`) },
    thanh: { name: 'Kinh Thành Đèn Lồng', seal: '城', style: 'grid', xs: [105, 295], bg: ['#F6DCC8', '#1D2438'], road: ['#3A2D24', '#5A4636', '#F6C453'], particle: 'lamp',
      gear: { front: `<rect x="2" y="34" width="14" height="17" rx="6" fill="#FF7A59"/><rect x="4" y="32" width="10" height="3" fill="#F6C453"/>` },
      scenery: (RH, nodes) => { let s = ''; for (let i = 0; i < 40; i++) s += `<circle cx="${rnd() * W}" cy="${rnd() * RH * .55}" r="${.8 + rnd() * 1.4}" fill="#FFF3D6" opacity="${.4 + rnd() * .6}"/>`;
        return s + nodes.map(nd => art.roof(nd.x >= 200 ? 55 : 345, nd.y + 30, 60)).join(''); },
      gate: y => g(200, y, 1, `<rect x="-110" y="-40" width="220" height="50" fill="#3A2E3E"/>${art.pagoda(0, -40, 1.6, '#E4573D')}`) },
  };

  /* ================= Vẽ một khối vùng đất =================
     opts = { idx, lessons:[{code,hz,title,meta,state:'done'|'now'|'todo'|'lock',stars}], gap, top, bot,
              far:false (vùng phía xa, chỉ xem trước), dest:{title,sub,note} (thẻ điểm đến cho vùng phía xa),
              gateHtml (HTML phủ ở cổng đỉnh), heading:{title,sub} (biển đầu vùng), selected:code } */
  function region(id, o) {
    const T = THEMES[id], gap = o.gap || 115, top = o.top || 300, bot = o.bot || 170, L = o.lessons || [];
    const RH = o.far ? (o.height || 520) : bot + (L.length - 1) * gap + top;
    const nodes = L.map((l, i) => ({ ...l, x: T.xs[i % 2], y: RH - bot - i * gap }));
    seed = id.length * 31 + RH % 97;
    const P = (x, y) => `left:${x / W * 100}%;top:${y / RH * 100}%`;
    let svg = `<defs><linearGradient id="jr-bg-${id}" x1="0" y1="${RH}" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${T.bg[0]}"/><stop offset="1" stop-color="${T.bg[1]}"/></linearGradient></defs>
      <rect width="${W}" height="${RH}" fill="url(#jr-bg-${id})"/>`;
    svg += T.scenery(RH, nodes.length ? nodes : [{ x: 118, y: RH * .8 }, { x: 282, y: RH * .5 }]);
    const pts = [[200, RH + 4], ...nodes.map(n => [n.x, n.y]), [200, o.far ? RH * .3 : 150], [200, -4]];
    if (!o.far) svg += T.gate(150);
    svg += road(pathD(T.style, pts), T.road);
    let ov = '';
    seed = (o.idx || 0) * 13 + 3;
    for (let i = 0; i < 6; i++) ov += `<span class="jr-pt ${T.particle}" style="left:${rnd() * 85}%;top:${10 + rnd() * 75}%;--dl:-${(rnd() * 9).toFixed(1)}s"></span>`;
    if (o.far) {
      ov += `<div class="jr-dest" style="top:46%"><span class="brush">${T.seal}</span><b>${o.dest.title}</b><small>${o.dest.sub}</small>${o.dest.note ? `<div style="margin-top:6px;font-weight:800;font-size:.8rem">${o.dest.note}</div>` : ''}</div>`;
    } else {
      ov += `<div class="jr-land" style="${P(nodes[0].x < 200 ? 300 : 100, RH - 70)}"><span class="brush">${T.seal}</span><b>${T.name}</b></div>`;
      if (o.heading) ov += `<div class="jr-sign" style="${P(nodes[0].x < 200 ? 300 : 100, RH - 175)}"><span class="brush">${T.seal}</span><b>${o.heading.title}</b><small>${o.heading.sub}</small></div>`;
      if (o.gateHtml) ov += `<div class="jr-gate" style="${P(200, 70)}">${o.gateHtml}</div>`;
      nodes.forEach(n => {
        const side = n.x < 200 ? 'r' : 'l', sel = o.selected === n.code;
        ov += `<button class="jr-node ${n.state} ${sel ? 'sel' : ''}" style="${P(n.x, n.y)}" data-code="${n.code}" aria-pressed="${sel}"
          aria-label="Bài ${n.code}: ${n.title}, ${n.state === 'done' ? `đã xong, ${n.stars} sao` : n.state === 'now' ? 'đang học' : n.state === 'todo' ? 'tiếp theo' : 'chưa mở'}">
          ${n.state === 'done' ? `<span class="jr-stars" aria-hidden="true">${[1, 2, 3].map(k => `<i class="${k <= n.stars ? '' : 'off'}">★</i>`).join('')}</span>` : ''}
          <span class="jr-pad">${n.state === 'lock' ? '🔒' : n.code}</span>
          <span class="jr-label ${side}"><span class="hz">${n.hz}</span><span class="t"><b>${n.title}</b><small>${n.meta || ''}</small></span></span></button>`;
        if (n.state === 'now') ov += panda(T.gear, P(n.x + (n.x < 200 ? -50 : 50), n.y + 24));
      });
    }
    return `<section class="jr-blk ${o.far ? 'far' : ''}" data-region="${id}" data-idx="${o.idx || 0}" style="aspect-ratio:${W}/${RH};contain-intrinsic-size:auto ${Math.round(RH * 1.1)}px" aria-label="${T.name}">
      <svg viewBox="0 0 ${W} ${RH}" preserveAspectRatio="none" aria-hidden="true">${svg}</svg><div class="jr-ov">${ov}</div></section>`;
  }

  window.JOURNEY = { THEMES, region, art, pathD, road, panda };
})();
