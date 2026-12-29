// Trophy icon: Anton R's with rounded corners (polygon opening + closing), three layers,
// a ColorX halo around the letters that cuts the trophy handles and stem off evenly.
const path = require('path'), fs = require('fs');
const [pkgs, outFile, spreadArg, hArg, topArg] = process.argv.slice(2);
const opentype = require(path.join(path.resolve(pkgs), 'node_modules/opentype.js'));
const C = require(path.join(path.resolve(pkgs), 'node_modules/clipper-lib'));
const font = opentype.loadSync(path.join(path.resolve(pkgs), 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff'));
const env = (k, v) => Number(process.env[k] ?? v);
const H = Number(hArg), SPREAD = Number(spreadArg), y0 = Number(topArg), CX = 32;
const R_OUT = env('R_OUT', 0.9), R_IN = env('R_IN', 0), HALO = env('HALO', 1.0);
const BG = '#0f141b', GRAY = '#6b7385', K = 1000;
const g = font.getPath('R', 0, 0, 100), bb = g.getBoundingBox();
const s = H / (bb.y2 - bb.y1), sx = H / ((bb.x2 - bb.x1) * (1 + SPREAD));
const w = (bb.x2 - bb.x1) * sx, D = w * SPREAD, x0 = CX - (w + D) / 2;

// Glyph -> flattened polygons in icon units * K.
function glyph(x) {
  const tx = x - bb.x1 * sx, ty = y0 - bb.y1 * s, P = (px, py) => ({ X: Math.round((tx + px * sx) * K), Y: Math.round((ty + py * s) * K) });
  const polys = []; let cur = [], lx = 0, ly = 0;
  for (const c of g.commands) {
    if (c.type === 'M') { if (cur.length) polys.push(cur); cur = [P(c.x, c.y)]; }
    else if (c.type === 'L') cur.push(P(c.x, c.y));
    else if (c.type === 'Q') for (let t = 0.1; t <= 1.001; t += 0.1) { const u = 1 - t; cur.push(P(u*u*lx + 2*u*t*c.x1 + t*t*c.x, u*u*ly + 2*u*t*c.y1 + t*t*c.y)); }
    else if (c.type === 'C') for (let t = 0.1; t <= 1.001; t += 0.1) { const u = 1 - t; cur.push(P(u*u*u*lx + 3*u*u*t*c.x1 + 3*u*t*t*c.x2 + t*t*t*c.x, u*u*u*ly + 3*u*u*t*c.y1 + 3*u*t*t*c.y2 + t*t*t*c.y)); }
    if (c.x !== undefined) { lx = c.x; ly = c.y; }
  }
  if (cur.length) polys.push(cur);
  return union(polys);
}
function union(paths) {
  const c = new C.Clipper(), out = new C.Paths();
  c.AddPaths(paths, C.PolyType.ptSubject, true);
  c.Execute(C.ClipType.ctUnion, out, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
  return out;
}
function offset(paths, d, join = C.JoinType.jtRound) {
  const co = new C.ClipperOffset(4, 0.015 * K), out = new C.Paths();
  co.AddPaths(paths, join, C.EndType.etClosedPolygon);
  co.Execute(out, d * K);
  return out;
}
// Opening rounds outer corners, closing rounds inner ones.
const round = (p) => offset(offset(offset(offset(p, -R_OUT), R_OUT), R_IN), -R_IN);
function hull(pts) {
  pts = pts.slice().sort((a, b) => a.X - b.X || a.Y - b.Y);
  const cross = (o, a, b) => (a.X - o.X) * (b.Y - o.Y) - (a.Y - o.Y) * (b.X - o.X);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length > 1 && cross(lo.at(-2), lo.at(-1), p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.slice().reverse()) { while (up.length > 1 && cross(up.at(-2), up.at(-1), p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const svg = (paths) => paths.map((p) => 'M' + C.JS.Lighten([p], 0.01 * K)[0].map((q) => `${+(q.X / K).toFixed(2)} ${+(q.Y / K).toFixed(2)}`).join('L') + 'Z').join('');

function inter(a, b) {
  const c = new C.Clipper(), out = new C.Paths();
  c.AddPaths(a, C.PolyType.ptSubject, true); c.AddPaths(b, C.PolyType.ptClip, true);
  c.Execute(C.ClipType.ctIntersection, out, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
  return out;
}
const pt = (X, Y) => ({ X: Math.round(X * K), Y: Math.round(Y * K) });
// The letters together form the cup: small radius on top, a big sweep at the bottom.
const CUP_TOP = env('CUP_TOP', 1.6), CUP_BOT = env('CUP_BOT', 7.5);
function roundedRect(l, tp, rt, bt, rTop, rBot) {
  const p = [], arc = (cx, cy, r, a0) => { for (let i = 0; i <= 16; i++) { const a = a0 + (i / 16) * Math.PI / 2; p.push(pt(cx + r * Math.cos(a), cy + r * Math.sin(a))); } };
  arc(rt - rBot, bt - rBot, rBot, 0); arc(l + rBot, bt - rBot, rBot, Math.PI / 2);
  arc(l + rTop, tp + rTop, rTop, Math.PI); arc(rt - rTop, tp + rTop, rTop, 1.5 * Math.PI);
  return p;
}
// The cup's right side sits where the blue R's leg is as the bottom sweep starts, so the sweep
// flows out of the leg instead of meeting it at an angle.
const legX = crossings(glyph(x0 + D), y0 + H - CUP_BOT).at(-1);
console.log('leg x', legX.toFixed(2), 'was', (x0 + w + D).toFixed(2));
const cup = [roundedRect(x0, y0, legX, y0 + H, CUP_TOP, CUP_BOT)];
// Square off the blue R's bowl at the top right so the cup's rim is straight.
const bowl = round(glyph(x0 + D)).flat().filter((p) => p.Y < (y0 + 0.5 * H) * K).reduce((m, p) => (p.X > m.X ? p : m));
const rim = [[pt(x0 + D + 0.5 * w, y0), { X: bowl.X, Y: Math.round(y0 * K) }, bowl, { X: Math.round((x0 + D + 0.5 * w) * K), Y: bowl.Y }]];
// A letter with its hole and the gap between its legs filled in.
const outersOf = (P) => { const big = P.reduce((m, q) => (Math.abs(C.Clipper.Area(q)) > Math.abs(C.Clipper.Area(m)) ? q : m)); return P.filter((p) => C.Clipper.Orientation(p) === C.Clipper.Orientation(big)); };
const legGap = (x) => [[pt(x + 0.3 * w, y0 + 0.5 * H), pt(x + 0.75 * w, y0 + 0.5 * H), pt(x + 0.75 * w, y0 + H), pt(x + 0.3 * w, y0 + H)]];
const solid = (P, x) => union([...outersOf(P), ...legGap(x)]);
// The white R's bottom corners stay square: put the unrounded glyph back along the bottom.
const foot = [[pt(x0 - 1, y0 + H - R_OUT - 0.5), pt(x0 + w + 1, y0 + H - R_OUT - 0.5), pt(x0 + w + 1, y0 + H + 1), pt(x0 - 1, y0 + H + 1)]];
const A = inter(union([...round(glyph(x0)), ...inter(glyph(x0), foot)]), cup), Cc = inter(round(glyph(x0 + 0.3 * D)), cup);
const B = inter(union([...solid(round(glyph(x0 + D)), x0 + D), ...rim]), cup);
const outers = outersOf(A);
// Tile-colored block behind the gap between A's legs (hidden under A everywhere else).
const gx1 = Math.round((x0 + 0.3 * w) * K), gx2 = Math.round((x0 + 0.75 * w) * K), gy1 = Math.round((y0 + 0.5 * H) * K), gy2 = Math.round((y0 + H) * K);
const gap = [{ X: gx1, Y: gy1 }, { X: gx2, Y: gy1 }, { X: gx2, Y: gy2 }, { X: gx1, Y: gy2 }];
// An even, tile-colored gap around the white R separates it from the blue one (no hidden C layer).
// The gap between the R's matches the gap between the white R's legs, measured near the bottom.
function crossings(P, y) {
  const yc = y * K;
  return P.flatMap((p) => p.map((a, i) => [a, p[(i + 1) % p.length]])).filter(([a, b]) => (a.Y - yc) * (b.Y - yc) <= 0 && a.Y !== b.Y)
    .map(([a, b]) => (a.X + ((yc - a.Y) / (b.Y - a.Y)) * (b.X - a.X)) / K).sort((m, n) => m - n);
}
const xs = crossings(A, y0 + 0.8 * H), GAP = env('GAP', xs[2] - xs[1]);
console.log('leg gap', GAP.toFixed(2));
const backing = offset(union([...outers, gap]), GAP, C.JoinType.jtMiter);
function diff(a, b) {
  const c = new C.Clipper(), out = new C.Paths();
  c.AddPaths(a, C.PolyType.ptSubject, true); c.AddPaths(b, C.PolyType.ptClip, true);
  c.Execute(C.ClipType.ctDifference, out, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
  return out;
}
// The visible part of B, with its corners rounded so no slivers poke out from behind C.
const R_VIS = env('R_VIS', R_OUT);
const blue = offset(offset(diff(B, backing), -R_VIS), R_VIS);
// Outline the visible letters only, so it is the same width all around.
// Cut the handles along straight lines, HALO outside the cup's sides, above the bottom sweep;
// the notch is tile-colored anyway, so filling it changes nothing but the handle ends.
const lx = Math.min(...[...A, ...blue].flat().map((p) => p.X)) / K, rx = Math.max(...[...A, ...blue].flat().map((p) => p.X)) / K;
const sides = [[pt(lx, y0 + 0.5), pt(rx, y0 + 0.5), pt(rx, y0 + H - CUP_BOT), pt(lx, y0 + H - CUP_BOT)]];
const halo = offset(union([...outers, gap, ...blue, ...sides, ...inter(backing, B)]), HALO);
// Center what is actually drawn (white's left edge to blue's right edge), so both handle gaps match.
const allX = [...A, ...blue].flat().map((p) => p.X / K), SHIFT = +(CX - (Math.min(...allX) + Math.max(...allX)) / 2).toFixed(2);
console.log('shift', SHIFT);

// Trophy: handles and stem run in under the letters; the halo cuts them.
const top = y0 + 3.2, bot = y0 + 20.5, out = x0 - 7.8, inner = x0 + 4;
const handle = `M${inner} ${top}H${out + 3}Q${out} ${top} ${out} ${top + 3}C${out} ${top + 9} ${out + 3.5} ${bot - 2.5} ${x0 - 0.5} ${bot}L${inner} ${bot + 1.6}`;
const b = y0 + H + 1, f = b + 6.8;
const base = `M28.3 ${y0 + H - 3}H35.7V${b + 0.6}C35.7 ${b + 2.6} 37 ${b + 3.7} 39.6 ${b + 3.9}C41.7 ${b + 4.1} 42.8 ${b + 5.3} 42.8 ${f}H21.2C21.2 ${b + 5.3} 22.3 ${b + 4.1} 24.4 ${b + 3.9}C27 ${b + 3.7} 28.3 ${b + 2.6} 28.3 ${b + 0.6}Z`;
const r = (v) => v.replace(/-?\d+\.\d{3,}/g, (n) => Number(n).toFixed(2));

fs.writeFileSync(outFile, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${BG}"/>
  <g transform="translate(0 ${env('DY', 2.25)})">
  <g fill="none" stroke="${GRAY}" stroke-width="${env('HANDLE', 3.2)}">
    <path d="${r(handle)}"/>
    <path d="${r(handle)}" transform="matrix(-1 0 0 1 ${2 * CX} 0)"/>
  </g>
  <path d="${r(base)}" fill="${GRAY}"/>
  <g transform="translate(${SHIFT} 0)">
  <path d="${svg(halo)}" fill="${BG}"/>
  <path d="${svg(blue)}" fill="#66c0f4"/>
  <path d="${svg(A)}" fill="#e6edf3" fill-rule="evenodd"/>
  </g>
  </g>
</svg>
`);
