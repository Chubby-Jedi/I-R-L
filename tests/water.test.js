import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AMBIENCE } from '../js/data/ambience.js'; import { WATER } from '../js/data/water.js';
import { painter } from '../tools/backgrounds/kit.mjs'; import { PAINTINGS } from '../tools/backgrounds/scenes.mjs';
const areas = id => AMBIENCE[id].find(([name]) => name === 'water')?.[1].areas;
const wet = Object.keys(AMBIENCE).filter(areas);
test('every scene with moving water knows where its water is open, and the note fits the painting', () => {
  assert.deepEqual(Object.keys(WATER).sort(), wet.sort());
  for (const id of wet) { const [seed, paint] = PAINTINGS[id], p = painter(seed); paint(p); assert.deepEqual(WATER[id], areas(id).map(a => p.open(a)), `${id}: run node tools/paint-backgrounds.mjs ${id}`); }
});
test('a stretch of water stays inside its area, and is wide enough to move without touching its ends', () => {
  for (const id of wet) areas(id).forEach(([x, , w, h, power = 1], n) => {
    assert.equal(WATER[id][n].length, h); assert.ok(2.2 * power < 3, 'the furthest a line moves is less than the 3 it keeps clear');
    for (const row of WATER[id][n]) { let end = x; for (let i = 0; i < row.length; i += 2) { assert.ok(row[i] >= end && row[i + 1] >= 9, id); end = row[i] + row[i + 1]; } assert.ok(end <= x + w, id); }
  });
});
test('the ripples ask for the open stretches only', () => { assert.match(readFileSync(new URL('../js/ui/ambience.js', import.meta.url), 'utf8'), /WATER\[id\]/); });
test('what stands in front of the sea is left out: palms, the sail boat, the ship and its island', () => {
  const at = (id, x, y) => { const [, top] = areas(id)[0], row = WATER[id][0][y - top]; for (let i = 0; i < row.length; i += 2) if (x >= row[i] && x < row[i] + row[i + 1]) return true; return false; };
  for (const [id, x, y] of [['bg-beach', 29, 200], ['bg-beach', 419, 190], ['bg-beach', 230, 184], ['bg-sea', 40, 190], ['bg-sea', 126, 205], ['bg-sea', 400, 195], ['bg-cavern', 240, 266]]) assert.equal(at(id, x, y), false, `${id} ${x},${y}`);
  for (const [id, x, y] of [['bg-beach', 150, 190], ['bg-beach', 300, 175], ['bg-sea', 240, 200], ['bg-cavern', 150, 266]]) assert.equal(at(id, x, y), true, `${id} ${x},${y}`);
});
