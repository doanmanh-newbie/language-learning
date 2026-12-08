/* Dựng đồ họa cho Saga map từ kho tham khảo local (C:\Users\Admin\design-resources), không tải gì từ mạng.
   Chạy:  node tools/build_saga_art.cjs [thư mục design-resources]
   - Icon: Phosphor Icons (duotone) — MIT, https://github.com/phosphor-icons/core → zh/js/journey-icons.js
   (Mẫu nền giấy ô li vẽ bằng CSS trong zh/journey-play.css.) */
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

console.log('icons', Object.keys(out).length, 'KB', Math.round(JSON.stringify(out).length / 1024));
