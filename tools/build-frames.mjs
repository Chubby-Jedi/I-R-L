// Writes js/data/frames.js: where each item's own picture sits on the hero's canvas, so a card can show the item itself, always the same size.
// Run it after adding or repainting items: node tools/build-frames.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { readPng } from '../tests/png.mjs';
import { COSMETICS } from '../js/data/cosmetics.js';
import { CANVAS, frameWidth } from '../js/data/artwork.js';

const PIX = new URL('../assets/pixel/', import.meta.url), out = [];
for (const c of COSMETICS) {
  if (c.pieces || ['background', 'aura'].includes(c.slot)) continue;
  let l = 1e9, t = 1e9, r = 0, b = 0; const used = new Set();
  for (const front of ['', '.front']) {
    const path = `items/${c.slot}/${c.id}${front}.png`; let f; try { f = readPng(readFileSync(new URL(path, PIX))); } catch { continue; }
    const w = frameWidth(path), left = CANVAS.center - w / 2;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < w; x++) if (f.px[y * f.w + x]) { used.add(x + left); l = Math.min(l, x + left); r = Math.max(r, x + left + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
  }
  // Gloves hang at the sides of the body. Their picture alone may close the space between them, all but a finger's width.
  let a = CANVAS.center, z = CANVAS.center; while (a > l && !used.has(a - 1)) a--; while (z < r && !used.has(z)) z++;
  const gap = c.slot === 'gloves' ? Math.max(0, Math.floor((Math.min(CANVAS.center - a, z - CANVAS.center) - 9) / 2) * 2) : 0;
  if (r) out.push(`  '${c.id}': [${[l, t, r - l, b - t, ...(gap ? [gap] : [])]}],`);
}
writeFileSync(new URL('../js/data/frames.js', import.meta.url), `// Made by tools/build-frames.mjs from the artwork. Do not edit by hand.\n// Where each item is on the hero's canvas: left, top, width, height, and for gloves how far each hand may move in toward the other.\nexport const ITEM_BOX = {\n${out.join('\n')}\n};\n`);
console.log(out.length, 'items framed');
