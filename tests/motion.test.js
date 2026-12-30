// Movement is arithmetic, so it can be proven: nothing jumps, feet stay on the ground, and the weapon stays in the hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { readPng } from './png.mjs';
import { ACTS, STILL, blink, breath, curve, heroPose, track } from '../js/ui/motion.js';
import { answerTime, petLids, petLimbs, petPose, EMOTES } from '../js/ui/petmoves.js';
import { PETRIG } from '../js/data/petrig.js';
import { PETS } from '../js/data/pets.js';
import { ART, CANVAS } from '../js/data/artwork.js';
import { PRESETS } from '../js/data/character.js';
import { COSMETICS } from '../js/data/cosmetics.js';
import { createComposer, jointsOf, PUPPET } from '../js/core/avatar.js';
const FRAME = 1000 / 60, files = new Map(), read = p => { if (!files.has(p)) { const at = new URL(`../${ART}${p}`, import.meta.url); files.set(p, existsSync(at) ? readPng(readFileSync(at)) : null); } return files.get(p); };

test('a hero never jumps: between two frames nothing moves further than a hand can go', () => {
  // the most each number may change in one frame at rest, and in the middle of a swing or a cheer
  const calm = { chest: .3, sway: .1, lean: .1, crouch: .01, tilt: .003, hx: .3, hy: .2, L: .002, R: .002, W: .002, EL: .002, ER: .002 }, busy = { chest: .3, sway: .4, lean: 2, crouch: 2.2, tilt: .02, hx: .4, hy: 1.4, L: .24, R: .26, W: .3, EL: .12, ER: .12 };
  for (const seed of [0, 13, 71]) for (const what of [null, ...Object.keys(ACTS)]) for (const held of [false, true]) {
    const at = t => heroPose(5000 + t, { seed, held, what: what && { kind: what, since: t } }), most = what ? busy : calm; let was = at(-FRAME);
    for (let t = 0; t < (what ? ACTS[what] + 400 : 40000); t += FRAME) { const now = at(t); for (const k in most) assert.ok(Math.abs(now[k] - was[k]) <= most[k], `${what} ${k} at ${Math.round(t)}: ${Math.abs(now[k] - was[k]).toFixed(3)}`); was = now; }
  }
});
test('breathing, blinking and curves behave', () => {
  const b = Array.from({ length: 400 }, (_, i) => breath(i * 10)); assert.ok(Math.min(...b) === 0 && Math.max(...b) === 1 && new Set(b.map(v => v.toFixed(3))).size > 150, 'many places between in and out');
  const lids = Array.from({ length: 17000 / 10 }, (_, i) => blink(i * 10)); assert.ok(lids.filter(v => v > 0).length < 100 && Math.max(...lids) === 1);
  assert.equal(track(-5, [[0, 2], [10, 4]]), 2); assert.equal(track(50, [[0, 2], [10, 4]]), 4); assert.equal(curve([0, 3, 0], 1), 3); assert.ok(Object.values(STILL).every(v => v === 0));
});
test('a pet never jumps, not even when it is interrupted at any moment', () => {
  const most = [2.4, 2.6, 1.4, 2.8, 2.4, .35, 12];
  for (const id in PETS) {
    const check = (at, long, name) => { let was = at(-FRAME); for (let t = 0; t < long; t += FRAME) { const now = at(t); now.forEach((v, i) => assert.ok(Number.isFinite(v) && Math.abs(v - was[i]) <= most[i], `${id} ${name} [${i}] at ${Math.round(t)}: ${was[i].toFixed(2)} to ${v.toFixed(2)}`)); was = now; } };
    check(t => petPose(id, 1000 + t, null), 60000, 'idle');
    for (const kind of Object.keys(EMOTES)) for (const cut of [90, 333, 700]) {
      const first = { kind, at: 3000, from: petPose(id, 3000, null) }, next = { kind: kind === 'petted' ? 'played' : 'petted', at: 3000 + cut, from: petPose(id, 3000 + cut, first) };
      check(t => petPose(id, 3000 + t, t < 0 ? null : t < cut ? first : next), cut + answerTime(id, next.kind) + 1200, `${kind}, then ${next.kind} after ${cut}`);
    }
    for (let t = 0; t < 12000; t += 50) { const l = petLimbs(id, t, petPose(id, t, null), false), x = petLids(id, t, null); assert.ok(Math.abs(l.tail) <= 1.01 && Math.abs(l.tip) <= 1.6 && Math.abs(l.wing) <= 1.13 && x >= 0 && x <= 1, id); }
  }
});
test('every pet has joints, and the ones with parts have a picture of them', () => {
  assert.deepEqual(Object.keys(PETRIG).sort(), Object.keys(PETS).sort());
  for (const [id, r] of Object.entries(PETRIG)) { for (const l of r.limbs) assert.ok(l.at[0] > 330 && l.at[0] < 512 && l.at[1] > 380 && l.at[1] < 600, id); if (r.parts) { const f = read(`items/pet/${id}.parts.png`); assert.ok(f && f.w === 2048 && f.h === 608, id); } }
});
const W = CANVAS.w, room = 40, compose = createComposer(300), bufs = Object.fromEntries(PUPPET.map(k => [k, new Uint32Array(W * (CANVAS.h + room))]));
const wear = { shirt: 'shirt-linen', pants: 'pants-brown', shoes: 'shoes-worn' }, skip = ['aura', 'pet', 'held'];
// at rest the parts lie exactly where they were cut out, apart from a thin line where an arm meets the body, and hands over a wide skirt
const compare = (who, eq) => { const whole = compose(who, eq, read, { room, pick: l => !skip.includes(l.slot) }); for (const k of PUPPET) bufs[k].fill(0); compose.split(who, eq, read, room, bufs); let off = 0, all = 0, holes = 0; for (let i = 0; i < whole.length; i++) { let v = 0; for (const k of PUPPET) v = bufs[k][i] || v; if (whole[i]) all++; if (v !== whole[i]) off++; if (whole[i] && !v) holes++; } return { part: off / all, holes }; };
test('the parts of a hero add up to the hero, for every race and every top', () => {
  for (const [k, p] of Object.entries(PRESETS)) if (p.look) { const r = compare(p.look, wear); assert.ok(r.part < .012 && !r.holes, `${k} ${JSON.stringify(r)}`); }
  for (const c of COSMETICS) if (['shirt', 'jacket'].includes(c.slot)) { const r = compare({}, { ...wear, [c.slot]: c.id }); assert.ok(r.part < .022 && !r.holes, `${c.id} ${JSON.stringify(r)}`); }
});
test('arms are whole on every body, and joints lie in them', () => {
  for (const build of ['slender', 'average', 'athletic', 'muscular', 'sturdy', 'curvy', 'stocky', 'stout']) for (const height of ['short', 'average', 'tall']) for (const frame of ['feminine', 'neutral', 'masculine']) {
    for (const k of PUPPET) bufs[k].fill(0); compose.split({ build, height, frame }, {}, read, room, bufs); const j = jointsOf({ build, height, frame }), on = (part, [x, y]) => bufs[part][(Math.round(y) + room) * W + Math.round(x)], l = bufs.armL.filter(Boolean).length, r = bufs.armR.filter(Boolean).length;
    assert.ok(l > 5000 && Math.abs(l - r) < 400, `${build} ${height} ${frame}: ${l} and ${r}`); assert.ok(on('armL', j.armL) && on('armL', j.elbow) && on('armL', j.hand) && on('armR', j.grip), `${build} ${height} ${frame} joints`);
    let low = 0; for (let y = Math.round(j.hand[1]) + 34; y < CANVAS.h; y++) for (let x = 0; x < W; x++) if (bufs.armL[(y + room) * W + x] || bufs.armR[(y + room) * W + x]) low++; assert.ok(low < 20, `${build} ${height} ${frame}: ${low} pixels of a leg in an arm`);
  }
});
