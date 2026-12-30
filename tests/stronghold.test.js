import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ROOMS, ROOM, HOLD, DECOR, STARTING, fits, slotsAt, sizeOf, stageId } from '../js/data/stronghold.js';
import { DECOR_BOX, FIXED_BOX, FX_BOX } from '../js/data/stronghold-art.js';
import { standing, furnish, holdings } from '../js/core/stronghold.js';
import { newSave, parseSave } from '../js/core/save.js';
import { readPng } from './png.mjs';
const art = id => new URL(`../assets/pixel/hold/${id}.png`, import.meta.url), hero = (more = {}) => Object.assign(newSave(), { onboarded: true, coins: 5000, xp: 60000 }, more);
const wide = x => !['rug', 'window', 'wall', 'hang', 'petbed', 'toy'].includes(x.kind);
test('no room picture has a window opening of its own: it is a separate piece that leaves when a window arrives', () => {
  const slot = ROOM.study.slots.find(x => x.id === 'window'); assert.equal(slot.bare, 'arch'); for (const n of [1, 2, 3]) { assert.ok(FIXED_BOX[`bare-arch-${n}`], n); assert.ok(existsSync(art(`bare-arch-${n}`)));
    const { w, h, px } = readPng(readFileSync(art(`room-study-${n}`))), k = w / 480; assert.ok(h); let sky = 0, all = 0; for (let y = 60; y < 130; y += 2) for (let x = 215; x < 265; x += 2) { const v = px[Math.round(y * k) * w + Math.round(x * k)], r = v & 255, b = v >> 16 & 255; all++; if (n === 1 && b > r + 30) sky++; } assert.ok(sky < all * .05, 'the attic wall is wood behind the window'); }
});
test('furniture stands on the floor, fits the room, and nothing is tiny', () => {
  for (const r of ROOMS) for (const x of r.slots) for (const c of DECOR.filter(c => fits(x, c))) {
    const b = DECOR_BOX[c.id], k = sizeOf(x, c), [l, t, w, h] = b.map(v => v * k); assert.ok(w <= 478 && h <= 298, c.id);
    if (wide(x) && !x.stand) assert.ok(x.y >= 180 && x.y + t + h <= 304 && x.y + t + h >= x.y - 8, `${c.id} in ${r.id}/${x.id} ends at ${x.y + t + h}`);
    if (c.kind === 'bed' && r.id !== 'garden' && l !== undefined) assert.ok(w >= 40, c.id);
  }
});
test('rooms gain places as they grow, and never lose one', () => {
  for (const r of ROOMS) { const n = [1, 2, 3].map(i => slotsAt(r.id, i)); assert.ok(n[0].length < n[2].length, r.id); for (const i of [1, 2]) for (const x of n[i - 1]) assert.ok(n[i].includes(x)); assert.equal(new Set(r.stages.map(x => x[3])).size, 3, `${r.id} says something new each time`); for (const f of r.fx?.flat() ?? []) assert.ok(f[0] === 'lamp' || FX_BOX[f[0]], f[0]); }
});
test('what was placed before an upgrade stands there after it, and after a reload', () => {
  const s = hero(); furnish(s, 'hearth', { ...standing(s, 'hearth'), rug: null }); const was = standing(s, 'hearth'); s.purchased.push(stageId('hearth', 2)); let now = standing(s, 'hearth'); for (const k in was) assert.equal(now[k], was[k], k);
  const back = parseSave(JSON.stringify(s)); now = standing(back.state ?? back, 'hearth'); for (const k in was) assert.equal(now[k], was[k], k);
});
test('the pieces a home comes with are not a collection', () => {
  const h = holdings(hero({ xp: 0 })); assert.equal(h.have, 0); assert.ok(h.starters > 0); assert.equal(h.all + h.starters, DECOR.length); for (const first of Object.values(STARTING)) for (const id of Object.values(first)) assert.ok(HOLD[id].price === 0 && !HOLD[id].reward);
});
test('the steps of a room add up, and looking at them changes nothing', async () => {
  const { roomSteps } = await import('../js/core/stronghold.js'), { ROOMS, slotsAt } = await import('../js/data/stronghold.js'), { newSave } = await import('../js/core/save.js');
  const s = newSave(0), was = JSON.stringify(s);
  for (const r of ROOMS) {
    const x = roomSteps(s, r.id), due = x.filter(y => !y.own).reduce((n, y) => n + y.c.price, 0); assert.equal(x.length, r.stages.length); assert.equal(x.at(-1).sum, due, r.id); assert.ok(x.at(-1).last);
    assert.equal(x.reduce((n, y) => n + y.places.length, 0), slotsAt(r.id, r.stages.length).length); for (const y of x) assert.equal(y.kinds.reduce((n, [, k]) => n + k, 0), y.places.length);
  }
  assert.equal(JSON.stringify(s), was);
});
