// Tiny PNG reader: prints color runs along given rows of a screenshot (8-bit RGB/RGBA, no interlace).
const fs = require('fs'), zlib = require('zlib');
const [file, ...rows] = process.argv.slice(2);
const b = fs.readFileSync(file); let o = 8, w, h, ct, idat = [];
while (o < b.length) { const len = b.readUInt32BE(o), type = b.toString('ascii', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
  if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } if (type === 'IDAT') idat.push(d); o += 12 + len; }
const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
  for (let x = 0; x < stride; x++) { const a = x >= bpp ? px[y * stride + x - bpp] : 0, up = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
    let v = line[x]; if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1; else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
    px[y * stride + x] = v & 255; } }
const cls = (r, g, bl) => (r > 200 && g > 200 ? 'W' : bl > 200 && r < 150 ? 'B' : Math.abs(r - 107) < 25 && bl > 100 ? 'G' : r < 40 ? '.' : '?');
for (const y of rows.map(Number)) { let s = '', runs = [], prev = null, start = 0;
  for (let x = 0; x <= w; x++) { const k = x < w ? cls(px[y * stride + x * bpp], px[y * stride + x * bpp + 1], px[y * stride + x * bpp + 2]) : null;
    if (k !== prev) { if (prev) runs.push(`${prev}${start}-${x - 1}`); prev = k; start = x; } }
  console.log('row', y, runs.join(' ')); }
