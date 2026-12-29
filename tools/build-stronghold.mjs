// Paints the Stronghold: rooms and decorations, and notes how large each decoration is and where it stands.
//   node tools/build-stronghold.mjs              everything
//   node tools/build-stronghold.mjs dec-well     only names that match
import { deflateSync, crc32 } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { painter, W, H } from './backgrounds/kit.mjs';
import { TRAIL_ART } from './stronghold/trails.mjs';
import { ROOM_ART } from './stronghold/rooms.mjs';
const { DECOR_ART } = existsSync(new URL('stronghold/decor.mjs', import.meta.url)) ? await import('./stronghold/decor.mjs') : { DECOR_ART: {} };
import { DECOR } from '../js/data/stronghold.js';
const out = new URL('../assets/pixel/hold/', import.meta.url).pathname, want = new RegExp(process.argv[2] ?? '.'); mkdirSync(out, { recursive: true });
const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([n, b, c]); };
function png({ index, palette }, [x, y, w, h], mask) { // with a mask, the last color is clear
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8); const clear = palette.length, rows = Buffer.alloc((w + 1) * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (y + j) * W + x + i; rows[j * (w + 1) + 1 + i] = mask && !mask[o] ? clear : index[o]; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from([...palette, ...(mask ? [[0, 0, 0]] : [])].flat())), ...(mask ? [chunk('tRNS', Buffer.from([...palette.map(() => 255), 0]))] : []), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
for (const [id, [seed, paint]] of Object.entries(ROOM_ART)) if (want.test('room-' + id)) { const p = painter(seed); paint(p); const f = png(p.finish(96), [0, 0, W, H]); writeFileSync(`${out}room-${id}.png`, f); console.log(id, Math.round(f.length / 1024) + ' KB'); }
for (const [id, [seed, paint]] of Object.entries(TRAIL_ART)) if (want.test('trail-' + id)) { const p = painter(seed); paint(p); const f = png(p.finish(96), [0, 0, W, H]), dir = out.replace(/hold\/$/, 'trails/'); mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}${id}.png`, f); console.log('trail', id, Math.round(f.length / 1024) + ' KB'); }
// Decorations are painted around one point and cut out. The table says where their picture's corner lies from that point.
const SPOT = { wall: [240, 150], window: [240, 150], hang: [240, 20] }, table = new URL('../js/data/stronghold-art.js', import.meta.url), old = existsSync(table) ? (await import(table)).DECOR_BOX : {}, boxes = {};
let n = 0; for (const c of DECOR) {
  const art = DECOR_ART[c.id.slice(4)]; if (!art) { console.log('NO ART', c.id); process.exitCode = 1; continue; } if (!want.test(c.id) && old[c.id]) { boxes[c.id] = old[c.id]; continue; }
  const [ax, ay] = SPOT[c.kind] ?? [240, 250], p = painter(500 + ++n); art(p, ax, ay); let l = W, t = H, r = 0, b = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (p.mask[y * W + x]) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
  // A dark rim, one pixel wide, sets every piece off from any wall it may hang on.
  const rim = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!p.mask[y * W + x] && [1, -1, W, -W].some(q => p.mask[y * W + x + q])) rim.push([x, y]); for (const [x, y] of rim) p.dot(x, y, '#1a1024'); l = Math.max(0, l - 1); t = Math.max(0, t - 1); r = Math.min(W, r + 1); b = Math.min(H, b + 1);
  for (let i = 0; i < W * H; i++) if (!p.mask[i]) p.buf.set([26, 16, 36], i * 3); boxes[c.id] = [l - ax, t - ay, r - l, b - t]; writeFileSync(`${out}${c.id}.png`, png(p.finish(40), [l, t, r - l, b - t], p.mask));
}
writeFileSync(table, `// Made by tools/build-stronghold.mjs. Do not edit by hand. Left, top, width and height of each decoration, measured from the point it stands on.\nexport const DECOR_BOX = {\n${Object.entries(boxes).map(([k, v]) => `  '${k}': [${v}],`).join('\n')}\n};\n`);
console.log(n, 'decorations painted');
