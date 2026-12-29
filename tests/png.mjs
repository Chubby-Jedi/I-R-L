// Just enough PNG to test artwork without a browser: 8-bit gray, RGB, palette and RGBA files.
import { inflateSync, deflateSync, crc32 } from 'node:zlib';
export function readPng(buf) {
  let at = 8, w, h, depth, type, plte, trns; const idat = [];
  while (at < buf.length) {
    const n = buf.readUInt32BE(at), kind = buf.toString('latin1', at + 4, at + 8), d = buf.subarray(at + 8, at + 8 + n); at += n + 12;
    if (kind === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; type = d[9]; if (d[12]) throw new Error('interlaced'); }
    else if (kind === 'PLTE') plte = d; else if (kind === 'tRNS') trns = d; else if (kind === 'IDAT') idat.push(d);
  }
  const ch = { 0: 1, 2: 3, 3: 1, 6: 4 }[type]; if (!ch || (depth !== 8 && type !== 3)) throw new Error(`PNG type ${type}/${depth}`);
  const raw = inflateSync(Buffer.concat(idat)), row = Math.ceil(w * ch * depth / 8), bpp = Math.max(1, ch * depth >> 3), px = new Uint32Array(w * h);
  let prev = new Uint8Array(row);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], line = Uint8Array.from(raw.subarray(y * (row + 1) + 1, (y + 1) * (row + 1)));
    for (let i = 0; i < row; i++) { const a = i >= bpp ? line[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); line[i] += [0, a, b, a + b >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]; }
    for (let x = 0; x < w; x++) {
      let r, g, b, a = 255;
      if (type === 3) { const bit = x * depth, v = line[bit >> 3] >> (8 - depth - bit % 8) & (1 << depth) - 1; [r, g, b] = plte.subarray(v * 3, v * 3 + 3); a = trns?.[v] ?? 255; }
      else if (type === 0) r = g = b = line[x]; else { [r, g, b] = line.subarray(x * ch, x * ch + 3); if (ch === 4) a = line[x * 4 + 3]; }
      px[y * w + x] = a ? (a << 24 | b << 16 | g << 8 | r) >>> 0 : 0;
    }
    prev = line;
  }
  return { w, h, px };
}
export function writePng(w, h, px) {
  const raw = Buffer.alloc(h * (w * 4 + 1)), chunk = (k, d) => { const b = Buffer.concat([Buffer.from(k), d]), o = Buffer.alloc(8); o.writeUInt32BE(d.length); o.writeUInt32BE(crc32(b), 4); return Buffer.concat([o.subarray(0, 4), b, o.subarray(4)]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.writeUInt32LE(px[y * w + x], y * (w * 4 + 1) + 1 + x * 4);
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
// The same picture with a palette, a quarter of the size. Color 0 is clear. Nothing is lost, so more than 255 colors is an error.
export function packPng(w, h, px) {
  const seen = new Map(), pal = [0, 0, 0], raw = Buffer.alloc(h * (w + 1)), chunk = (k, d) => { const b = Buffer.concat([Buffer.from(k), d]), o = Buffer.alloc(8); o.writeUInt32BE(d.length); o.writeUInt32BE(crc32(b), 4); return Buffer.concat([o.subarray(0, 4), b, o.subarray(4)]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = px[y * w + x]; if (!v) continue; let n = seen.get(v); if (!n) { n = seen.size + 1; seen.set(v, n); pal.push(v & 255, v >> 8 & 255, v >> 16 & 255); } raw[y * (w + 1) + 1 + x] = n; }
  if (seen.size > 255) throw new Error(`${seen.size} colors`);
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from(pal)), chunk('tRNS', Buffer.from([0])), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
