// Three stacked R's (A white top, C tile-colored, B blue bottom), stretched sideways, plus a
// tile-colored fill right under A covering its hole and the gap between its legs, so no blue
// shows through the white R.
const path = require('path'), fs = require('fs');
const [pkgs, out, spreadArg, hArg] = process.argv.slice(2);
const opentype = require(path.join(path.resolve(pkgs), 'node_modules/opentype.js'));
const font = opentype.loadSync(path.join(path.resolve(pkgs), 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff'));
const H = Number(hArg), SPREAD = Number(spreadArg), BG = '#0f141b', NUDGE = Number(process.env.NUDGE || 0);
const g = font.getPath('R', 0, 0, 100), bb = g.getBoundingBox(), s = H / (bb.y2 - bb.y1);
const sx = H / ((bb.x2 - bb.x1) * (1 + SPREAD));
const w = (bb.x2 - bb.x1) * sx, D = w * SPREAD;
const x0 = (64 - w - D) / 2 + NUDGE, y0 = (64 - H) / 2, d = g.toPathData(1);
const tf = (x) => `translate(${(x - bb.x1 * sx).toFixed(2)} ${(y0 - bb.y1 * s).toFixed(2)}) scale(${sx.toFixed(4)} ${s.toFixed(4)})`;
const at = (x, fill) => `<path transform="${tf(x)}" d="${d}" fill="${fill}"/>`;

function hull(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length > 1 && cross(lo.at(-2), lo.at(-1), p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.slice().reverse()) { while (up.length > 1 && cross(up.at(-2), up.at(-1), p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const pts = [];
for (const c of g.commands) if (c.x !== undefined) pts.push([c.x, c.y]);
// Each contour filled on its own fills the hole; the hull of the bottom part fills between the legs.
const contours = d.split(/(?=M)/).map((p) => `<path d="${p}"/>`).join('');
const lower = pts.filter((p) => p[1] > bb.y1 + (bb.y2 - bb.y1) * 0.62);
const legGap = 'M' + hull(lower).map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z';

fs.writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${BG}"/>
  ${at(x0 + D, '#66c0f4')}
  ${at(x0 + 0.3 * D, BG)}
  <g transform="${tf(x0)}" fill="${BG}">${contours}<path d="${legGap}"/></g>
  ${at(x0, '#e6edf3')}
</svg>
`);
