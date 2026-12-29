const path = require('path'), fs = require('fs');
const [pkgs, outDir] = process.argv.slice(2);
const opentype = require(path.join(path.resolve(pkgs), 'node_modules/opentype.js'));
const fonts = [
  ['Inter Black', '@fontsource/inter/files/inter-latin-900-normal.woff'],
  ['Anton', '@fontsource/anton/files/anton-latin-400-normal.woff'],
  ['Bebas Neue', '@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff'],
  ['Oswald Bold', '@fontsource/oswald/files/oswald-latin-700-normal.woff'],
  ['Barlow Condensed Black', '@fontsource/barlow-condensed/files/barlow-condensed-latin-900-normal.woff'],
  ['Saira Condensed Black', '@fontsource/saira-condensed/files/saira-condensed-latin-900-normal.woff'],
  ['Archivo Black', '@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff'],
  ['Montserrat Black', '@fontsource/montserrat/files/montserrat-latin-900-normal.woff'],
  ['Exo 2 Black', '@fontsource/exo-2/files/exo-2-latin-900-normal.woff'],
  ['Russo One', '@fontsource/russo-one/files/russo-one-latin-400-normal.woff'],
  ['Chakra Petch Bold', '@fontsource/chakra-petch/files/chakra-petch-latin-700-normal.woff'],
];
function hull(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.slice().reverse()) { while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const H = Number(process.env.H || 36), MAXW = Number(process.env.MAXW || 27), SHIFT = Number(process.env.SHIFT || 0.425), GAP = 4;
const cards = [];
for (const [name, file] of fonts) {
  const font = opentype.loadSync(path.join(path.resolve(pkgs), 'node_modules', file));
  let g = font.getPath('R', 0, 0, 100), bb = g.getBoundingBox();
  const s = H / (bb.y2 - bb.y1), sx = Math.min(s, MAXW / (bb.x2 - bb.x1));
  const w = (bb.x2 - bb.x1) * sx, dx = w * SHIFT;
  const x0 = (64 - w - dx) / 2, y0 = (64 - H) / 2;
  const pts = [];
  for (const c of g.commands) for (const k of ['', '1', '2']) if (c['x' + k] !== undefined) pts.push([c['x' + k], c['y' + k]]);
  const tf = (x) => `translate(${(x - bb.x1 * sx).toFixed(2)} ${(y0 - bb.y1 * s).toFixed(2)}) scale(${sx.toFixed(4)} ${s.toFixed(4)})`;
  // Backing = the R's outer outline (fills the hole) plus the hull of its lower part (fills the gap
  // between the legs). The open area right of the bowl stays clear, so the blue R shows there.
  const subs = g.toPathData(1).split(/(?=M)/);
  const area = (d) => { const p = new opentype.Path(); const n = d.match(/-?[\d.]+/g).map(Number); let a=Infinity,b=-Infinity,c=Infinity,e=-Infinity; for (let i=0;i+1<n.length;i+=2){a=Math.min(a,n[i]);b=Math.max(b,n[i]);c=Math.min(c,n[i+1]);e=Math.max(e,n[i+1]);} return (b-a)*(e-c); };
  const outer = subs.slice().sort((p, q) => area(q) - area(p))[0];
  const lower = pts.filter((p) => p[1] > bb.y1 + (bb.y2 - bb.y1) * 0.62);
  const upper = pts.filter((p) => p[1] < bb.y1 + (bb.y2 - bb.y1) * 0.56);
  const hullD = 'M' + hull(upper).map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z' + 'M' + hull(lower).map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#0f141b"/>
  <path transform="${tf(x0 + dx)}" d="${g.toPathData(1)}" fill="#66c0f4"/>
  <g transform="${tf(x0)}" fill="#0f141b" stroke="#0f141b" stroke-width="${(GAP / sx).toFixed(1)}" stroke-linejoin="round">${subs.map((d) => `<path d="${d}"/>`).join("")}<path d="${hullD}"/></g>
  <path transform="${tf(x0)}" d="${g.toPathData(1)}" fill="#e6edf3"/>
</svg>
`;
  const fname = name.toLowerCase().replace(/\s+/g, '-') + '.svg';
  fs.writeFileSync(path.join(outDir, fname), svg);
  cards.push(`<div class="c"><img src="${fname}" width="120"><div><img src="${fname}" width="32"> <img src="${fname}" width="16"></div><b>${cards.length + 1}. ${name}</b></div>`);
}
fs.writeFileSync(path.join(outDir, 'fonts.html'), `<html><body style="margin:0;background:#888;font:13px sans-serif;color:#fff;padding:12px;display:grid;grid-template-columns:repeat(4,150px);gap:14px"><style>.c{display:flex;flex-direction:column;gap:4px;align-items:flex-start}</style>${cards.join('')}</body></html>`);
