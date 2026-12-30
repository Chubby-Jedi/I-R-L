// Paints the Stronghold: rooms and decorations, and notes how large each decoration is and where it stands.
//   node tools/build-stronghold.mjs              everything
//   node tools/build-stronghold.mjs dec-well     only names that match
import { deflateSync, crc32 } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { painter, W, H } from './backgrounds/kit.mjs';
import { TRAIL_ART } from './stronghold/trails.mjs';
import { ROOM_ART, FIXED_ART, FX_ART } from './stronghold/rooms.mjs';
import { MORE_ART } from './stronghold/more.mjs';
const { DECOR_ART: OLD_ART } = existsSync(new URL('stronghold/decor.mjs', import.meta.url)) ? await import('./stronghold/decor.mjs') : { DECOR_ART: {} }, DECOR_ART = { ...OLD_ART, ...MORE_ART, ...FURNITURE };
import { FURNITURE, SHADOWS } from './stronghold/furniture.mjs';
import { DECOR } from '../js/data/stronghold.js';
const out = new URL('../assets/pixel/hold/', import.meta.url).pathname, want = new RegExp(process.argv[2] ?? '.'); mkdirSync(out, { recursive: true });
const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([n, b, c]); };
const SHADE = [18, 9, 32, 135]; // red, green, blue and how solid a shadow on the floor is
function png({ index, palette }, [x, y, w, h], mask) { // with a mask, the last color is clear and the one before it is shadow
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8); const shade = palette.length, clear = shade + 1, rows = Buffer.alloc((w + 1) * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (y + j) * W + x + i; rows[j * (w + 1) + 1 + i] = mask && !mask[o] ? clear : mask?.[o] === 2 ? shade : index[o]; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from([...palette, ...(mask ? [SHADE.slice(0, 3), [0, 0, 0]] : [])].flat())), ...(mask ? [chunk('tRNS', Buffer.from([...palette.map(() => 255), SHADE[3], 0]))] : []), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
for (const [id, [seed, paint]] of Object.entries(ROOM_ART)) if (want.test('room-' + id)) { const p = painter(seed); paint(p); const f = png(p.finish(96), [0, 0, W, H]); writeFileSync(`${out}room-${id}.png`, f); console.log(id, Math.round(f.length / 1024) + ' KB'); }
for (const [id, [seed, paint]] of Object.entries(TRAIL_ART)) if (want.test('trail-' + id)) { const p = painter(seed); paint(p); const f = png(p.finish(96), [0, 0, W, H]), dir = out.replace(/hold\/$/, 'trails/'); mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}${id}.png`, f); console.log('trail', id, Math.round(f.length / 1024) + ' KB'); }
// Decorations are painted around one point and cut out. The table says where their picture's corner lies from that point.
const SPOT = { wall: [240, 150], window: [240, 150], hang: [240, 20] }, table = new URL('../js/data/stronghold-art.js', import.meta.url), old = existsSync(table) ? (await import(table)).DECOR_BOX : {}, boxes = {};
const was = existsSync(table) ? await import(table) : {}, fixed = {}, fx = {}; let n = 0;
function cut(name, art, seed, [ax, ay], { shadow, colors = 40, thick = 1 } = {}) {
  const p = painter(seed); art(p, ax, ay); let l = W, t = H, r = 0, b = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (p.mask[y * W + x]) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
  // A dark rim, one pixel wide, sets every piece off from any wall it may hang on.
  for (let n = 0; n < thick; n++) { const rim = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!p.mask[y * W + x] && [1, -1, W, -W].some(q => p.mask[y * W + x + q])) rim.push([x, y]); for (const [x, y] of rim) p.dot(x, y, '#1a1024'); l = Math.max(0, l - 1); t = Math.max(0, t - 1); r = Math.min(W, r + 1); b = Math.min(H, b + 1); }
  if (shadow) { const [rx, ry] = shadow; for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const o = (ay + y) * W + ax + x, d = (x / rx) ** 2 + (y / ry) ** 2; if (ay + y < H && ax + x >= 0 && ax + x < W && !p.mask[o] && (d < .8 || d <= 1 && (x + y) % 2 === 0)) { p.mask[o] = 2; l = Math.min(l, ax + x); r = Math.max(r, ax + x + 1); b = Math.max(b, ay + y + 1); } } }
  for (let i = 0; i < W * H; i++) if (p.mask[i] !== 1) p.buf.set([26, 16, 36], i * 3); writeFileSync(`${out}${name}.png`, png(p.finish(colors), [l, t, r - l, b - t], p.mask)); return [l - ax, t - ay, r - l, b - t];
}
for (const c of DECOR) {
  n++; const art = DECOR_ART[c.id.slice(4)]; if (!art) { console.log('NO ART', c.id); process.exitCode = 1; continue; } if (!want.test(c.id) && old[c.id]) { boxes[c.id] = old[c.id]; continue; }
  const key = c.id.slice(4), fine = FURNITURE[key]; boxes[c.id] = cut(c.id, art, 500 + n, fine ? [240, 288] : SPOT[c.kind] ?? [240, 250], fine ? { shadow: SHADOWS[key], colors: 72, thick: 2 } : {});
}
for (const [id, art] of Object.entries(FIXED_ART)) fixed[id] = !want.test(id) && was.FIXED_BOX?.[id] ? was.FIXED_BOX[id] : cut(id, art, 77, [240, 150]);
for (const [id, [k, box, art]] of Object.entries(FX_ART)) {
  fx[id] = [...box, k]; if (!want.test('fx-' + id) && existsSync(`${out}fx-${id}.png`)) continue; const p = painter(903), [l, t, w, h] = box;
  for (let f = 0; f < k; f++) art(p, f * w - l, -t, f);
  for (let i = 0; i < W * H; i++) if (!p.mask[i]) p.buf.set([26, 16, 36], i * 3); writeFileSync(`${out}fx-${id}.png`, png(p.finish(24), [0, 0, w * k, h], p.mask));
}
const lines = o => Object.entries(o).map(([k, v]) => `  '${k}': [${v}],`).join('\n');
writeFileSync(table, `// Made by tools/build-stronghold.mjs. Do not edit by hand. Left, top, width and height of each decoration, measured from the point it stands on.\nexport const DECOR_BOX = {\n${lines(boxes)}\n};\n// The room's own shelves, plinths and empty windows, and what moves: the same four numbers, then how many pictures lie side by side.\nexport const FIXED_BOX = {\n${lines(fixed)}\n};\nexport const FX_BOX = {\n${lines(fx)}\n};\n`);
console.log(n, 'decorations painted');
