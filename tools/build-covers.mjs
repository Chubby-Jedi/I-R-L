// Writes js/data/covers.js: how much of each item another worn item really hides, measured on the finished hero.
// Run it after adding or repainting items: node tools/build-covers.mjs     (it uses every processor core and takes a few minutes)
import { readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readPng } from '../tests/png.mjs';
import { createComposer } from '../js/core/avatar.js';
import { PRESETS } from '../js/data/character.js';
import { COSMETICS, DEFAULT_EQUIP } from '../js/data/cosmetics.js';
import { CANVAS, frameWidth } from '../js/data/artwork.js';

const PIX = new URL('../assets/pixel/', import.meta.url), { w: W, h: H, center: MID } = CANVAS;
const worn = COSMETICS.filter(c => !c.pieces && !['background', 'aura'].includes(c.slot)), LEAST = .3; // less than this is not worth a word
function measure(turn, of) {
  const files = new Map(), read = p => { if (!files.has(p)) { try { files.set(p, readPng(readFileSync(new URL(p, PIX)))); } catch { files.set(p, null); } } return files.get(p); };
  const compose = createComposer(400), look = PRESETS.human.look, out = {}, solid = new Map();
  // Where an item's own picture has pixels, on the hero's canvas.
  const mask = c => { if (solid.has(c.id)) return solid.get(c.id); const m = new Uint8Array(W * H), set = []; for (const front of ['', '.front']) { const path = `items/${c.slot}/${c.id}${front}.png`, f = read(path); if (!f) continue; const w = frameWidth(path), left = MID - w / 2;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < w; x++) if (f.px[y * f.w + x] && x + left >= 0 && x + left < W && !m[y * W + x + left]) { m[y * W + x + left] = 1; if (!front) set.push(y * W + x + left); } } const r = { m, set, top: Math.floor(set.reduce((a, b) => Math.min(a, b), W * H) / W), end: Math.floor(set.reduce((a, b) => Math.max(a, b), 0) / W) + 1 }; solid.set(c.id, r); return r; };
  const A = new Uint32Array(W * H), B = new Uint32Array(W * H);
  const seen = (c, eq) => { const { set, top, end } = mask(c), rows = [top, end]; compose(look, eq, read, { into: A, rows }); compose(look, { ...eq, [c.slot]: null }, read, { into: B, rows }); let n = 0; for (const i of set) if (A[i] !== B[i]) n++; return n; };
  worn.forEach((c, i) => { if (i % of !== turn) return;
    const me = mask(c), alone = seen(c, { ...DEFAULT_EQUIP, [c.slot]: c.id });
    for (const d of worn) { if (d.slot === c.slot) continue; const other = mask(d).m; let over = 0; for (const p of me.set) over += other[p]; if (over < me.set.length * LEAST * .8) continue;
      const base = { ...DEFAULT_EQUIP, [c.slot]: c.id }, gone = 1 - seen(c, { ...base, [d.slot]: d.id }) / Math.max(1, alone); if (gone >= LEAST) (out[c.id] ??= {})[d.id] = Math.floor(gone * 10); } });
  return out;
}
if (!isMainThread) parentPort.postMessage(measure(workerData.turn, workerData.of));
else {
  const of = availableParallelism(), parts = await Promise.all(Array.from({ length: of }, (_, turn) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { turn, of } }).on('message', ok).on('error', no))));
  const all = Object.assign({}, ...parts), lines = worn.filter(c => all[c.id]).map(c => { const by = {}; for (const d of worn) if (all[c.id][d.id]) (by[all[c.id][d.id]] ??= []).push(d.id); return `  '${c.id}': { ${Object.entries(by).map(([n, ids]) => `${n}: '${ids.join(' ')}'`).join(', ')} },`; });
  writeFileSync(new URL('../js/data/covers.js', import.meta.url), `// Made by tools/build-covers.mjs from the artwork. Do not edit by hand.
// What hides what. Under each item: the items that cover it when worn together, by how many tenths of it they cover (10: all of it).
const ROWS = {\n${lines.join('\n')}\n};\nexport const COVERED = Object.fromEntries(Object.entries(ROWS).map(([id, by]) => [id, Object.fromEntries(Object.entries(by).flatMap(([n, ids]) => ids.split(' ').map(x => [x, Number(n)])))]));\n`);
  console.log(lines.length, 'items can be covered');
}
