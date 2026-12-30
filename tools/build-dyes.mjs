// Works out which materials each recolorable piece is painted with, and writes js/data/dyes.js.
// Run it after drawing or changing hats, clothes, shoes, gloves, capes, wings or horns:  node tools/build-dyes.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { RGB } from './hero-art/kit.mjs';
import { readPng } from '../tests/png.mjs';
import { COSMETICS } from '../js/data/cosmetics.js';
import { DYE_SLOTS } from '../js/data/config.js';
const PIX = new URL('../assets/pixel/', import.meta.url), hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const SKIP = ['ink', 'white'], names = Object.keys(RGB).filter(n => !SKIP.includes(n)), of = new Map();
for (const n of names) for (const [r, g, b] of RGB[n]) of.set((255 << 24 | b << 16 | g << 8 | r) >>> 0, n);
const RANK = Object.fromEntries(COSMETICS.map(c => [c.id, c.rarity]));
function parts(files, most) {
  const n = {}; let all = 0;
  for (const f of files) for (const v of readPng(readFileSync(new URL(f, PIX))).px) if (v >>> 24) { all++; const m = of.get(v); if (m) n[m] = (n[m] ?? 0) + 1; }
  return Object.entries(n).filter(([, c]) => c > Math.max(60, all * .012)).sort((a, b) => b[1] - a[1]).slice(0, most).map(x => x[0]);
}
const out = {};
for (const slot of DYE_SLOTS) for (const f of readdirSync(new URL(`items/${slot}/`, PIX)).sort()) {
  if (f.endsWith('.front.png') || f.endsWith('.grip.png')) continue; const id = f.slice(0, -4), front = readdirSync(new URL(`items/${slot}/`, PIX)).includes(id + '.front.png');
  // The rarest pieces keep their gems, glow and flames: only their two main materials can change.
  out[id] = parts([`items/${slot}/${f}`, ...(front ? [`items/${slot}/${id}.front.png`] : [])], ['legendary', 'mythic'].includes(RANK[id]) ? 2 : 3);
}
for (const f of readdirSync(new URL('look/', PIX)).sort()) if (/^horns-/.test(f)) out[f.slice(0, -4)] = parts([`look/${f}`], 3);
const used = [...new Set(Object.values(out).flat())].sort();
writeFileSync(new URL('../js/data/dyes.js', import.meta.url), `// Made by tools/build-dyes.mjs from the artwork. Do not edit by hand.
// Every material is a ramp of ten tones, dark to light. A new color replaces the ramp tone for tone, so folds, shine and stitching stay.
export const MATERIALS = ${JSON.stringify(Object.fromEntries(used.map(n => [n, RGB[n].map(hex)])), null, 1).replace(/\n\s{2}/g, ' ').replace(/\n \]/g, ' ]')};
// The materials of each piece, largest first: primary, secondary, accent.
export const PARTS = {\n${Object.entries(out).filter(([, p]) => p.length).map(([id, p]) => `  '${id}': ${JSON.stringify(p).replaceAll('"', "'")},`).join('\n')}\n};\n`);
console.log(Object.keys(out).length, 'pieces,', Object.values(out).filter(p => p.length === 3).length, 'with three parts,', Object.entries(out).filter(([, p]) => !p.length).map(x => x[0]).join(' ') || 'none', 'without any');
