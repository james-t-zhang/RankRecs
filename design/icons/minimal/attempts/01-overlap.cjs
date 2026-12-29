const path = require('path');
const pkgs = process.argv[2];
const opentype = require(path.join(path.resolve(pkgs), 'node_modules/opentype.js'));
const font = opentype.loadSync(path.join(path.resolve(pkgs), 'node_modules/@fontsource/inter/files/inter-latin-900-normal.woff'));
const size = 52, condense = 0.82, dx = Number(process.argv[3] || 13), gap = 4;
const glyph = font.getPath('R', 0, 0, size);
const bb = glyph.getBoundingBox();
const w = (bb.x2 - bb.x1) * condense, h = bb.y2 - bb.y1;
const total = w + dx;
const x0 = (64 - total) / 2, y0 = (64 - h) / 2;
const d = glyph.toPathData(2);
const t = (x) => `translate(${(x - bb.x1 * condense).toFixed(2)} ${(y0 - bb.y1).toFixed(2)}) scale(${condense} 1)`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><path id="r" d="${d}"/></defs>
  <rect width="64" height="64" rx="14" fill="#0f141b"/>
  <use href="#r" transform="${t(x0 + dx)}" fill="#66c0f4"/>
  <use href="#r" transform="${t(x0)}" fill="#0f141b" stroke="#0f141b" stroke-width="${(gap / condense).toFixed(2)}" stroke-linejoin="round"/>
  <use href="#r" transform="${t(x0)}" fill="#e6edf3"/>
</svg>
`;
process.stdout.write(svg);
console.error(`glyph ${w.toFixed(1)}x${h.toFixed(1)}, dx ${dx}`);
