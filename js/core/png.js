// Unpacks our own artwork without a canvas. Some private browsing modes add noise when a canvas is read back, and one shade off is
// enough to lose track of which pixel is skin and which is cloth. Handles what tools/hero-art writes: one palette of 8 bits or fewer, no interlace.
export async function unpack(url) {
  const file = new Uint8Array(await (await fetch(url)).arrayBuffer()), at = new DataView(file.buffer), parts = []; let w = 0, h = 0, bits = 8, pal, clear = [], end = false;
  for (let p = 8; !end && p < file.length;) {
    const size = at.getUint32(p), type = String.fromCharCode(...file.subarray(p + 4, p + 8)), body = file.subarray(p + 8, p + 8 + size); p += size + 12;
    if (type === 'IHDR') { w = at.getUint32(16); h = at.getUint32(20); bits = body[8]; if (bits > 8 || body[9] !== 3 || body[12]) throw new Error('Unexpected artwork format'); }
    if (type === 'PLTE') pal = body; if (type === 'tRNS') clear = body; if (type === 'IDAT') parts.push(body); end = type === 'IEND';
  }
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const color = Uint32Array.from({ length: 256 }, (_, i) => i * 3 + 2 < pal.length && (clear[i] ?? 255) > 127 ? (255 << 24 | pal[i * 3 + 2] << 16 | pal[i * 3 + 1] << 8 | pal[i * 3]) >>> 0 : 0);
  const px = new Uint32Array(w * h), wide = Math.ceil(w * bits / 8), mask = (1 << bits) - 1; let up = new Uint8Array(wide), row = new Uint8Array(wide);
  for (let y = 0, i = 0; y < h; y++) {
    const how = raw[i++]; let a = 0, c = 0;
    for (let x = 0; x < wide; x++, i++) {
      const b = up[x]; let add = 0;
      if (how === 1) add = a; else if (how === 2) add = b; else if (how === 3) add = a + b >> 1;
      else if (how === 4) { const t = a + b - c, da = Math.abs(t - a), db = Math.abs(t - b), dc = Math.abs(t - c); add = da <= db && da <= dc ? a : db <= dc ? b : c; }
      a = row[x] = raw[i] + add & 255; c = b;
    }
    for (let x = 0; x < w; x++) { const n = x * bits; px[y * w + x] = color[row[n >> 3] >> 8 - bits - (n & 7) & mask]; }
    [up, row] = [row, up];
  }
  return { w, h, px };
}
