/* Dựng đồ họa cho Saga map từ kho tham khảo local (C:\Users\Admin\design-resources), không tải gì từ mạng.
   Chạy:  node tools/build_saga_art.cjs [thư mục design-resources]
   - Icon: Phosphor Icons (duotone) — MIT, https://github.com/phosphor-icons/core → zh/js/journey-icons.js
   - Họa tiết nền: Pattern Monster (svelte-svg-patterns) — MIT, https://github.com/catchspider2002/svelte-svg-patterns
     → khối "@pattern-start … @pattern-end" trong zh/journey-play.css (biến CSS --pat-*) */
const fs = require('fs'), path = require('path');
const RES = process.argv[2] || 'C:/Users/Admin/design-resources';
const ZH = path.join(__dirname, '..', 'zh');

/* Icon theo cấp: I = tiểu học, II = đại học, III = văn phòng */
const ICONS = ['pencil-simple', 'book-open', 'backpack', 'chalkboard', 'ruler', 'star', 'flag-pennant', 'soccer-ball', 'tree', 'bell-simple',
  'bus', 'math-operations', 'palette', 'scissors', 'exam', 'student', 'graduation-cap', 'laptop', 'coffee', 'lamp', 'books', 'globe-hemisphere-east',
  'briefcase', 'buildings', 'calendar-blank', 'notebook', 'trophy', 'plant', 'cloud', 'sun'];
const out = {};
for (const n of ICONS) {
  const svg = fs.readFileSync(path.join(RES, 'core/assets/duotone', `${n}-duotone.svg`), 'utf8');
  out[n] = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
}
fs.writeFileSync(path.join(ZH, 'js', 'journey-icons.js'),
  `/* Icon Phosphor (duotone) cho Saga map — MIT License, Copyright (c) 2023 Phosphor Icons, https://github.com/phosphor-icons/core
   Sinh tự động bởi tools/build_saga_art.cjs, đừng sửa tay. viewBox 0 0 256 256, màu theo currentColor. */
window.SAGA_ICONS = ${JSON.stringify(out)};\n`);

/* Họa tiết nền: lấy đường vẽ từ Pattern Monster, tô một màu, làm ô lặp dạng data URI */
const src = fs.readFileSync(path.join(RES, 'svelte-svg-patterns/src/routes/_index.js'), 'utf8');
const PATS = JSON.parse(src.slice(src.indexOf('['), src.lastIndexOf(']') + 1));
function tile(slug, color, op, scale = 1, stroke = 1.2) {
  const p = PATS.find(x => x.slug === slug);
  if (!p) throw new Error('không có họa tiết ' + slug);
  const w = p.width * scale, h = p.height * scale;
  const style = p.mode === 'fill' ? `fill='${color}' stroke='none'` : `fill='none' stroke='${color}' stroke-width='${stroke}' stroke-linecap='round' stroke-linejoin='round'`;
  const body = p.path.split('~').join('');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><g transform='scale(${scale})' ${style} opacity='${op}'>${body}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}") 0 0/${w}px ${h}px`;
}
const css = `/* @pattern-start — sinh bởi tools/build_saga_art.cjs từ Pattern Monster (MIT, Copyright (c) 2020-2023 pattern.monster) */
.hj{--pat-a:${tile('memphis-1', '#ffffff', 0.13, 1.1)};--pat-c:${tile('doodle-1', '#ffffff', 0.07, 1.3)};--pat-b:${tile('stars-1', '#3b5ba5', 0.08, 1.4)}}
/* @pattern-end */`;
const cssFile = path.join(ZH, 'journey-play.css');
let c = fs.readFileSync(cssFile, 'utf8');
const re = /\/\* @pattern-start[\s\S]*?@pattern-end \*\//;
c = re.test(c) ? c.replace(re, css) : c.trimEnd() + '\n\n' + css + '\n';
fs.writeFileSync(cssFile, c);
console.log('icons', Object.keys(out).length, 'KB', Math.round(JSON.stringify(out).length / 1024), '| patterns ok');
