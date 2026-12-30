// Paints the pixel backgrounds from code, so any of them can be changed and painted again.
//   node tools/paint-backgrounds.mjs                 all of them
//   node tools/paint-backgrounds.mjs bg-pines ...    only these
// Live backgrounds go to assets/pixel/scenes. New ones not yet listed in PIXEL_SCENES go to art-tests/backgrounds.
// OUT=folder writes everything somewhere else.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { painter } from './backgrounds/kit.mjs';
import { PAINTINGS } from './backgrounds/scenes.mjs';
import { PIXEL_SCENES } from '../js/data/artwork.js';
const folder = id => process.env.OUT ?? new URL(id === 'welcome' ? '../assets/pixel/ui' : PIXEL_SCENES.includes(id) ? '../assets/pixel/scenes' : '../art-tests/backgrounds', import.meta.url).pathname;
const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([n, b, c]); };
function png({ index, palette }, W, H) {
  const head = Buffer.alloc(13); head.writeUInt32BE(W); head.writeUInt32BE(H, 4); head.set([8, 3, 0, 0, 0], 8);
  const rows = Buffer.alloc((W + 1) * H); for (let y = 0; y < H; y++) rows.set(index.subarray(y * W, y * W + W), y * (W + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from(palette.flat())), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const names = process.argv.slice(2);
for (const [id, [seed, paint, colors]] of Object.entries(PAINTINGS)) if (!names.length || names.includes(id)) {
  const p = painter(seed), out = folder(id); mkdirSync(out, { recursive: true }); paint(p); const file = png(p.finish(colors), p.WW, p.HH); writeFileSync(`${out}/${id}.png`, file); console.log(id, Math.round(file.length / 1024) + ' KB');
}
