// The Dream Room: a plan costs nothing, gives nothing, and says what it would take. Run: node --test tests/dream.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, validate } from '../js/core/save.js';
import { owns, buy } from '../js/core/game.js';
import { dreamCost, dreamOf, dropDream, hasDream, readyPieces, saveDream, stageOf, standing, topStage } from '../js/core/stronghold.js';
import { merge } from '../js/cloud/merge.js';
import { DECOR, HOLD, ROOMS, fits, slotsAt, stageId } from '../js/data/stronghold.js';
import { HANDLING } from '../js/data/handling.js';
import { COSMETICS } from '../js/data/cosmetics.js';
const NOW = new Date(2027, 2, 10, 15).getTime(), hero = (coins = 0, xp = 0) => Object.assign(newSave(NOW), { onboarded: true, coins, xp }), full = room => Object.fromEntries(slotsAt(room, topStage(room)).map(x => [x.id, DECOR.filter(c => fits(x, c)).sort((a, b) => b.price - a.price)[0].id]));

test('every room can be dreamed up at its last tier, locked or not, and nothing is given or spent', () => {
  for (const r of ROOMS) { const s = hero(50, 0), was = structuredClone(s), plan = full(r.id); assert.equal(saveDream(s, r.id, plan).ok, true, r.id);
    for (const k of Object.keys(was)) if (k !== 'stronghold') assert.deepEqual(s[k], was[k], k); assert.deepEqual(s.stronghold.rooms, was.stronghold.rooms); assert.equal(stageOf(s, r.id), stageOf(was, r.id));
    for (const id of Object.values(plan)) assert.equal(owns(s, id), owns(was, id), id); assert.deepEqual(standing(s, r.id), standing(was, r.id), 'the real room is as it was'); assert.deepEqual(dreamOf(s, r.id), plan); assert.deepEqual(dreamOf(validate(structuredClone(s)), r.id), plan, 'it survives a reload'); }
});
test('the bill counts what is missing once, and nothing that is owned', () => {
  const s = hero(100, 90000), plan = { ...dreamOf(s, 'hearth') }, rug = DECOR.find(c => c.kind === 'rug' && c.price > 0 && !c.reward), wall = DECOR.find(c => c.kind === 'wall' && c.price > 0 && !c.reward), won = DECOR.find(c => c.kind === 'wall' && c.reward && !owns(s, c.id));
  let x = dreamCost(s, 'hearth', plan); const rooms = HOLD[stageId('hearth', 2)].price + HOLD[stageId('hearth', 3)].price; assert.deepEqual([x.rooms, x.decor, x.total, x.left], [rooms, 0, rooms, rooms - 100]);
  Object.assign(plan, { rug: rug.id, wall: wall.id, mantel: wall.id }); x = dreamCost(s, 'hearth', plan); assert.equal(x.decor, rug.price + wall.price, 'one design in two places is paid once');
  plan.mantel = won.id; x = dreamCost(s, 'hearth', plan); assert.deepEqual(x.earn.map(c => c.id), [won.id]); assert.equal(x.decor, rug.price + wall.price, 'earned pieces have no price');
  s.coins = 5000; assert.equal(buy(s, rug.id, NOW).ok, true); x = dreamCost(s, 'hearth', plan); assert.equal(x.decor, wall.price); assert.equal(x.left, 0, 'never below nothing');
});
test('what does not fit or does not exist is refused, and a damaged plan is cleaned', () => {
  const s = hero(); for (const bad of [{ rug: 'constructor' }, { rug: 'nope' }, { rug: stageId('hearth', 2) }, { rug: 'dec-win-shutter' }]) assert.equal(saveDream(s, 'hearth', bad).ok, false); assert.equal(saveDream(s, 'cellar', {}).ok, false); assert.equal(hasDream(s, 'hearth'), false);
  s.stronghold.dream = { hearth: { rug: 'toString', window: 'dec-win-shutter' }, moon: { a: 1 }, garden: 7 }; assert.deepEqual(validate(structuredClone(s)).stronghold.dream, { hearth: { window: 'dec-win-shutter' } }); s.stronghold.dream = 'x'; assert.equal('dream' in validate(structuredClone(s)).stronghold, false);
});
test('owned pieces of a plan can be set out, the rest waits, and clearing leaves no trace', () => {
  const s = hero(5000, 90000), rug = DECOR.find(c => c.kind === 'rug' && c.price > 0 && !c.reward).id; saveDream(s, 'hearth', { ...dreamOf(s, 'hearth'), rug, wall: DECOR.find(c => c.kind === 'wall' && c.price > 0).id });
  assert.equal(readyPieces(s, 'hearth').rug, undefined); buy(s, rug, NOW); assert.equal(readyPieces(s, 'hearth').rug, rug); assert.equal(readyPieces(s, 'hearth').wall, undefined); dropDream(s, 'hearth'); assert.equal('dream' in s.stronghold, false);
});
test('a plan made on one device reaches the other', () => {
  const base = hero(100, 500), mine = structuredClone(base), theirs = structuredClone(base); saveDream(mine, 'garden', full('garden')); theirs.name = 'Elsewhere'; const s = merge(base, mine, theirs); assert.deepEqual(s.stronghold.dream, mine.stronghold.dream); assert.equal(s.name, 'Elsewhere');
});
test('everything that can be held is used in a way of its own', () => { for (const c of COSMETICS.filter(c => c.slot === 'held')) assert.ok(HANDLING[c.id], c.id); });
