// Lights finished pixels for the place they stand in: depth from the drawing itself (normals), shine by material (roughness),
// light through thin things (scattering) and a rim from whatever glows behind. The cosmetics' own colors stay what they are.
import { MATERIALS } from '../data/dyes.js';
const kinds = new Map(), SHINY = { steel: 1, gold: .95, violet: .16, blue: .2, teal: .3, leather: .22, night: .2 };
for (const [n, ramp] of Object.entries(MATERIALS)) for (const c of ramp) { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); kinds.set((255 << 24 | b << 16 | g << 8 | r) >>> 0, SHINY[n] ?? .05); }
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const norm = ([x, y, z]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
// px: Uint32 pixels, w x h. env: { key: { dir, color, power }, rim: { dir, color, power }, amb: [r, g, b] }. through: how much light a thin thing lets by.
export function relight(px, w, h, env, { through = 0, shine = 1, rim = 1, far = 14 } = {}) {
  const n = w * h, D = new Float32Array(n), L = new Float32Array(n);
  for (let i = 0; i < n; i++) if (px[i] >>> 24) { const v = px[i]; L[i] = ((v & 255) * .3 + (v >> 8 & 255) * .59 + (v >> 16 & 255) * .11) / 255; D[i] = far; }
  const near = (i, j, d) => { if (D[j] + d < D[i]) D[i] = D[j] + d; };
  for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (D[i]) { near(i, i - 1, 1); near(i, i - w, 1); near(i, i - w - 1, 1.4); near(i, i - w + 1, 1.4); } }
  for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; if (D[i]) { near(i, i + 1, 1); near(i, i + w, 1); near(i, i + w + 1, 1.4); near(i, i + w - 1, 1.4); } }
  // height: round at the silhouette, and raised or cut wherever the drawing itself is lighter or darker than its surroundings
  const Z = new Float32Array(n); for (let i = 0; i < n; i++) if (D[i]) { const e = far - D[i]; Z[i] = Math.sqrt(far * far - e * e) * .55 + L[i] * 3.4; }
  const out = new Uint32Array(n), K = norm(env.key.dir), R = norm(env.rim.dir), H = norm([K[0], K[1], K[2] + 1]), [ar, ag, ab] = env.amb, kc = env.key.color, rc = env.rim.color;
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x, v = px[i]; if (!(v >>> 24)) continue;
    const gx = (Z[i + 1] - Z[i - 1]) * .5, gy = (Z[i + w] - Z[i - w]) * .5, l = Math.hypot(gx, gy, 1.5), nx = -gx / l, ny = -gy / l, nz = 1.5 / l, q = (B4[(y & 3) * 4 + (x & 3)] / 16 - .47) * .09, step = k => Math.round((k + q) * 14) / 14;
    const dif = step(Math.max(0, nx * K[0] + ny * K[1] + nz * K[2])), rough = kinds.get(v) ?? .05, sp = rough * shine > .1 ? step(Math.max(0, nx * H[0] + ny * H[1] + nz * H[2]) ** (8 + rough * 46) * rough) : 0;
    const edge = Math.max(0, nx * R[0] + ny * R[1]) , lit = step(Math.min(1, edge * 1.5) * Math.max(0, 1 - (D[i] - 1) / (far / 2))) * env.rim.power * rim;
    const thin = through ? step(through * (.35 + L[i] * .9) * (.45 + .55 * Math.max(0, (x / w - .5) * R[0] * 2 + .5))) : 0, k = env.key.power;
    let r = v & 255, g = v >> 8 & 255, b = v >> 16 & 255; const m = dif * k;
    const dark = D[i] <= 1.05 ? .35 : 1; // the outline keeps its line
    r = r * (ar + m * kc[0]) + dark * (sp * 190 * kc[0] + lit * rc[0] * 150 + thin * rc[0] * 95); g = g * (ag + m * kc[1]) + dark * (sp * 180 * kc[1] + lit * rc[1] * 150 + thin * rc[1] * 70); b = b * (ab + m * kc[2]) + dark * (sp * 170 * kc[2] + lit * rc[2] * 150 + thin * rc[2] * 60);
    out[i] = (v & 0xff000000 | Math.min(255, b) << 16 | Math.min(255, g) << 8 | Math.min(255, r)) >>> 0;
  }
  return out;
}
