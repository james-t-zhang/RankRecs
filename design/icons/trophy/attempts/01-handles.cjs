// build9's three R's, smaller, inside a trophy (handles + base) like the ChatGPT mockup.
const path = require('path'), fs = require('fs');
const [pkgs, , spreadArg, hArg, topArg] = process.argv.slice(2);
const opentype = require(path.join(path.resolve(pkgs), 'node_modules/opentype.js'));
const font = opentype.loadSync(path.join(path.resolve(pkgs), 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff'));
const H = Number(hArg), SPREAD = Number(spreadArg), BG = '#0f141b', GRAY = '#6b7385', CX = 32;
const g = font.getPath('R', 0, 0, 100), bb = g.getBoundingBox(), s = H / (bb.y2 - bb.y1);
const sx = H / ((bb.x2 - bb.x1) * (1 + SPREAD));
const w = (bb.x2 - bb.x1) * sx, D = w * SPREAD;
const x0 = CX - (w + D) / 2, y0 = Number(topArg), d = g.toPathData(1);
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
const contours = d.split(/(?=M)/).map((p) => `<path d="${p}"/>`).join('');
const lower = pts.filter((p) => p[1] > bb.y1 + (bb.y2 - bb.y1) * 0.62);
const legGap = 'M' + hull(lower).map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z';

// Trophy, in mockup proportions: handle from the letters' edge out and down, mirrored about CX.
const left = x0 - 1, top = y0 + 3.4, bot = y0 + 19.8, out = left - 7.4;
const handle = `M${left} ${top}H${out + 3}Q${out} ${top} ${out} ${top + 3}C${out} ${top + 9} ${out + 3.5} ${bot - 2.5} ${left} ${bot}`;
const b = y0 + H + 1, f = b + 6.8;
const base = `M28.3 ${b}H35.7V${b + 0.6}C35.7 ${b + 2.6} 37 ${b + 3.7} 39.6 ${b + 3.9}C41.7 ${b + 4.1} 42.8 ${b + 5.3} 42.8 ${f}H21.2C21.2 ${b + 5.3} 22.3 ${b + 4.1} 24.4 ${b + 3.9}C27 ${b + 3.7} 28.3 ${b + 2.6} 28.3 ${b + 0.6}Z`;
const r = (v) => v.replace(/-?\d+\.\d{3,}/g, (n) => Number(n).toFixed(2));

fs.writeFileSync(process.argv[3], `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${BG}"/>
  <g fill="none" stroke="${GRAY}" stroke-width="2.8">
    <path d="${r(handle)}"/>
    <path d="${r(handle)}" transform="matrix(-1 0 0 1 ${2 * CX} 0)"/>
  </g>
  <path d="${r(base)}" fill="${GRAY}"/>
  ${at(x0 + D, '#66c0f4')}
  ${at(x0 + 0.3 * D, BG)}
  <g transform="${tf(x0)}" fill="${BG}">${contours}<path d="${legGap}"/></g>
  ${at(x0, '#e6edf3')}
</svg>
`);
