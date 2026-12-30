// Turns part of a painted hero into the pixels of a finished picture. Plain arithmetic, so every browser gives the same result.
//   px: colors as 0xAABBGGRR, `stride` to a row    x, y, w, h: the part to show    dw, dh: the size it gets
// Enlarging copies whole pixels, so art stays crisp. Making it smaller averages by area, clear pixels included.
export function resize(px, stride, x, y, w, h, dw, dh, out = new Uint32Array(dw * dh)) {
  if (dw >= w && dh >= h) {
    for (let r = 0; r < dh; r++) { const from = (y + Math.floor(r * h / dh)) * stride + x; for (let c = 0; c < dw; c++) { const k = Math.floor(c * w / dw), at = x + k; out[r * dw + c] = at < 0 || at >= stride ? 0 : px[from + k]; } }
    return out;
  }
  const sum = new Float32Array(dw * dh * 4), kx = dw / w, ky = dh / h, line = new Float32Array(dw * 4);
  const cols = Array.from({ length: w }, (_, c) => { const a = c * kx, b = a + kx, n = Math.min(dw - 1, Math.floor(a + 1e-6)), cut = Math.min(b, n + 1); return [n, cut - a, n + 1 < dw ? Math.max(0, b - cut) : 0]; });
  for (let r = 0; r < h; r++) {
    const from = (y + r) * stride + x; let any = false; line.fill(0);
    for (let c = Math.max(0, -x), end = Math.min(w, stride - x); c < end; c++) { // past the edge there is nothing, not the next row
      const v = px[from + c]; if (!v) continue; any = true;
      const [n, one, two] = cols[c], R = v & 255, G = v >> 8 & 255, B = v >> 16 & 255; let i = n * 4;
      line[i] += R * one; line[i + 1] += G * one; line[i + 2] += B * one; line[i + 3] += one;
      if (two) { i += 4; line[i] += R * two; line[i + 1] += G * two; line[i + 2] += B * two; line[i + 3] += two; }
    }
    if (!any) continue;
    const a = r * ky, b = a + ky, n = Math.min(dh - 1, Math.floor(a + 1e-6)), cut = Math.min(b, n + 1), one = cut - a, two = n + 1 < dh ? Math.max(0, b - cut) : 0;
    for (let i = 0, o = n * dw * 4; i < line.length; i++, o++) if (line[i]) { sum[o] += line[i] * one; if (two) sum[o + dw * 4] += line[i] * two; }
  }
  for (let o = 0, i = 0; o < out.length; o++, i += 4) { const a = sum[i + 3]; if (a < .002) { out[o] = 0; continue; } out[o] = (Math.min(255, Math.round(a * 255)) << 24 | Math.round(sum[i + 2] / a) << 16 | Math.round(sum[i + 1] / a) << 8 | Math.round(sum[i] / a)) >>> 0; }
  return out;
}
