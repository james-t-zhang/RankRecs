// Three stacked R's: A (white, top) at x, C (tile color) at x + 0.3*D, B (blue, bottom) at x + D.
const path = require('path'), fs = require('fs');
const [pkgs, out, spreadArg] = process.argv.slice(2);
const opentype = require(path.join(path.resolve(pkgs), 'node_modules/opentype.js'));
const font = opentype.loadSync(path.join(path.resolve(pkgs), 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff'));
const H = Number(process.env.H || 46), SPREAD = Number(spreadArg), BG = '#0f141b';
const g = font.getPath('R', 0, 0, 100), bb = g.getBoundingBox(), s = H / (bb.y2 - bb.y1);
const w = (bb.x2 - bb.x1) * s, D = w * SPREAD;
const x0 = (64 - w - D) / 2, y0 = (64 - H) / 2, d = g.toPathData(1);
const at = (x, fill) => `<path transform="translate(${(x - bb.x1 * s).toFixed(2)} ${(y0 - bb.y1 * s).toFixed(2)}) scale(${s.toFixed(4)})" d="${d}" fill="${fill}"/>`;
fs.writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${BG}"/>
  ${at(x0 + D, '#66c0f4')}
  ${at(x0 + 0.3 * D, BG)}
  ${at(x0, '#e6edf3')}
</svg>
`);
