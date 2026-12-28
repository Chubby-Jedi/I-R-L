// Proves the wardrobe is made of independent layers, using the real artwork and the real compositor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { readPng } from './png.mjs';
import { createComposer, layersOf, rampFor } from '../js/core/avatar.js';
import { ART, CANVAS, FRONTS, OVER_SHOES, PIXEL_SCENES, frameWidth } from '../js/data/artwork.js';
import { TRAITS, PRESETS, DEFAULT_LOOK } from '../js/data/character.js';
import { COSMETICS, BY_ID, SLOTS, DEFAULT_EQUIP, splitSets } from '../js/data/cosmetics.js';
import { buy, equip, wear, owns, priceOf, wearing, saveOutfit, wearOutfit } from '../js/core/game.js';
import { newSave, validate, parseSave } from '../js/core/save.js';
import { JOURNEYS } from '../js/data/journeys.js';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url), files = new Map();
const read = path => { if (!files.has(path)) files.set(path, readPng(readFileSync(new URL(ART + path, root)))); return files.get(path); };
const compose = createComposer(600), draw = (look, eq, o) => compose(look, eq, read, o), only = slot => ({ pick: l => l.slot === slot });
const { w: W, h: H, center: MID } = CANVAS;
const human = PRESETS.human.look, alien = PRESETS.alien.look, stout = { ...human, build: 'stout', frame: 'feminine', hair: 'hair-long' };
const PEOPLE = { human, alien, stout, orc: PRESETS.orc.look };
const wearable = COSMETICS.filter(c => c.slot !== 'background' && !c.pieces), slots = Object.keys(SLOTS).filter(s => s !== 'background');
// One mixed outfit with every slot filled, so a change in any of them has neighbours to disturb.
const FULL = { hat: 'hat-wizard', face: 'acc-specs', neck: 'acc-scarf', shirt: 'shirt-stripe', jacket: 'jacket-vest', pants: 'pants-shorts', shoes: 'shoes-gold', gloves: 'gloves-wool', back: 'back-hope', held: 'acc-staff', pet: 'pet-cat', aura: 'aura-dreams' };
const colors = (px, test) => { const s = new Set(); px.forEach((v, i) => { if (v && test(i % W, Math.floor(i / W))) s.add(v); }); return s; };
const INK = 0xff38162a; // the shared outline color: #2a1638
const ramp = hex => rampFor('skin', hex).map(([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0);

test('every item has its own transparent, crisp picture file at the shared size', () => {
  for (const c of wearable) for (const path of [`items/${c.slot}/${c.id}.png`, ...(FRONTS.includes(c.id) ? [`items/back/${c.id}.front.png`] : [])]) {
    const f = read(path), fw = frameWidth(path); assert.equal(f.h, H, path); assert.equal(f.w % fw, 0, path);
    let solid = 0; for (const v of f.px) { const a = v >>> 24; assert.ok(a === 0 || a === 255, `${path} has a soft edge`); solid += a === 255; }
    assert.ok(solid > 40, path); assert.ok(solid < fw * H * f.w / fw * .5, `${path} is mostly transparent`);
  }
  for (const folder of readdirSync(new URL(ART + 'items', root))) for (const f of readdirSync(new URL(`${ART}items/${folder}`, root))) assert.equal(BY_ID[f.replace(/(\.front)?\.png$/, '')]?.slot, folder, 'stray file ' + f);
});
test('every creator option has artwork', () => {
  for (const [k, t] of Object.entries(TRAITS)) for (const { id } of t.choices) for (const l of layersOf({ ...DEFAULT_LOOK, [k]: id }, DEFAULT_EQUIP)) if (l.slot !== 'background') assert.ok(existsSync(new URL(ART + l.path, root)), l.path);
});
test('the human and alien presets are the approved avatars, pixel for pixel', () => {
  for (const [who, parts] of [['human', ['body', 'head', 'face', 'hair']], ['alien', ['body', 'head', 'face']]]) {
    const want = new Uint32Array(W * H);
    for (const p of parts) { const f = readPng(readFileSync(new URL(`art-tests/template-v2/base/${who}/${p}.png`, root))); f.px.forEach((v, i) => { if (v) want[Math.floor(i / f.w) * W + i % f.w + MID - 80] = v; }); }
    const got = draw(PRESETS[who].look, {}); let off = 0; got.forEach((v, i) => { off += v !== want[i]; });
    assert.equal(off, 0, `${who}: ${off} pixels differ`);
  }
});
test('changing one item never changes an unrelated layer, for every item in every slot', () => {
  let checked = 0;
  for (const look of Object.values(PEOPLE)) {
    const before = Object.fromEntries(slots.map(s => [s, draw(look, FULL, only(s))]));
    for (const slot of slots) for (const id of [null, ...wearable.filter(c => c.slot === slot).map(c => c.id)]) {
      if (id === null && SLOTS[slot].required) continue;
      const next = { ...FULL, [slot]: id };
      for (const other of slots) if (other !== slot) {
        // The hand is repeated over a staff, so a glove shows there too. Compare the item itself.
        const a = { pick: l => l.slot === other && !l.only }, x = other === 'held' ? draw(look, FULL, a) : before[other], y = draw(look, next, a);
        assert.ok(x.every((v, i) => v === y[i]), `${slot} -> ${id} changed ${other}`); checked++;
      }
    }
  }
  assert.ok(checked > 3000);
});
test('on the finished hero, a switch only touches pixels the old or new item covers', () => {
  for (const look of Object.values(PEOPLE)) {
    const before = draw(look, FULL);
    for (const c of wearable) {
      const next = { ...FULL, [c.slot]: c.id }, after = draw(look, next), pick = l => l.slot === c.slot || (c.slot === 'hat' && ['hair', 'horns'].includes(l.slot)); // hats tuck hair in
      const a = draw(look, FULL, { pick }), b = draw(look, next, { pick }), g = c.slot === 'gloves' ? draw(look, next, only('held')) : null, g0 = g && draw(look, FULL, only('held'));
      const bare = c.slot === 'hat' ? draw(look, { ...FULL, hat: null }, { pick }) : null;
      after.forEach((v, i) => { if (v !== before[i]) assert.ok(a[i] || b[i] || g?.[i] || g0?.[i] || bare?.[i], `${c.id} touched pixel ${i % W},${Math.floor(i / W)}`); });
    }
  }
});
test('an optional item comes off without a trace', () => {
  for (const c of wearable) if (!SLOTS[c.slot].required) { const base = { ...DEFAULT_EQUIP }, x = draw(alien, base); draw(alien, { ...base, [c.slot]: c.id }); assert.deepEqual(draw(alien, { ...base, [c.slot]: null }), x); }
});
test('shorts show the right skin, whatever the skin', () => {
  for (const { id: skin } of TRAITS.skin.choices) for (const build of ['slender', 'average', 'stout']) {
    const px = draw({ ...human, skin, build }, { ...DEFAULT_EQUIP, pants: 'pants-shorts', shoes: 'shoes-casual' }), leg = colors(px, (x, y) => y > 244 && y < 270 && Math.abs(x - MID) < 40), own = new Set(ramp(skin));
    assert.ok([...leg].filter(v => own.has(v)).length >= 3, skin); assert.equal([...leg].filter(v => !own.has(v)).length, 1, `${skin}: only skin and its outline below the hem`);
  }
});
test('tall boots cover the lower legs and leave the trousers on', () => {
  for (const pants of wearable.filter(c => c.slot === 'pants')) {
    const eq = { ...DEFAULT_EQUIP, pants: pants.id, shoes: 'shoes-tall' }, boots = draw(human, eq, only('shoes')), legs = draw(human, eq, only('pants')), all = draw(human, eq), body = draw(human, eq, only('body'));
    assert.ok(legs.some(v => v), pants.id + ' is still worn');
    for (let y = 250; y < 276; y++) for (let x = MID - 40; x < MID + 40; x++) { const i = y * W + x; if (boots[i]) assert.ok(all[i] === boots[i] || (OVER_SHOES.includes(pants.id) && all[i] === legs[i]), pants.id); else assert.ok(!legs[i] || legs[i] === INK || OVER_SHOES.includes(pants.id), `${pants.id} pokes out of the boot at ${x},${y}`); if (body[i] && body[i] !== INK) assert.ok(boots[i], `bare leg beside the boot at ${x},${y}`); }
  }
});
test('every closed shoe covers the bare foot', () => {
  for (const look of Object.values(PEOPLE)) for (const c of wearable.filter(c => c.slot === 'shoes' && !['shoes-sandal', 'shoes-flipflop', 'shoes-socks'].includes(c.id))) {
    const eq = { ...DEFAULT_EQUIP, pants: 'pants-shorts', shoes: c.id }, foot = draw(look, eq, only('body')), shoe = draw(look, eq, only('shoes'));
    for (let i = 280 * W; i < W * H; i++) if (foot[i] && foot[i] !== INK) assert.ok(shoe[i], `${c.id} leaves a toe out at ${i % W},${Math.floor(i / W)}`);
  }
});
test('mixed outfits from different sets show every piece', () => {
  const MIXES = [
    [alien, { jacket: 'jacket-tux', hat: 'hat-wizard', pants: 'pants-shorts', shoes: 'shoes-gold', back: 'back-hope' }],
    [human, { shirt: 'shirt-scale', pants: 'pants-skirt', shoes: 'shoes-tall', hat: 'hat-straw', held: 'acc-sword', pet: 'pet-cat' }],
    [alien, { shirt: 'shirt-apron', pants: 'pants-tux', shoes: 'shoes-wing', hat: 'hat-dragon', held: 'acc-tankard', gloves: 'gloves-silk' }],
    [stout, { jacket: 'jacket-oracle', pants: 'pants-squire', shoes: 'shoes-casual', hat: 'hat-horned', back: 'back-pack', gloves: 'gloves-wool' }],
    [PRESETS.orc.look, { shirt: 'shirt-stripe', pants: 'pants-shorts', shoes: 'shoes-sandal', hat: 'hat-flowers', back: 'back-phoenix', face: 'face-monocle' }],
    [human, { jacket: 'jacket-titan', pants: 'pants-moss', shoes: 'shoes-felt', hat: 'hat-wool', held: 'acc-broom', aura: 'aura-embers', gloves: 'gloves-gauntlet' }],
    [alien, { jacket: 'jacket-royal', pants: 'pants-shorts', shoes: 'shoes-tall', hat: 'hat-scholar', neck: 'acc-scarf', held: 'acc-shield', pet: 'acc-drake' }],
    [PRESETS.elf.look, { jacket: 'jacket-vest', pants: 'pants-moon', shoes: 'shoes-red', hat: 'hat-laurel', back: 'back-raven', neck: 'neck-moon', held: 'acc-lantern' }],
  ];
  for (const [look, mix] of MIXES) { const eq = { ...DEFAULT_EQUIP, ...mix }, all = draw(look, eq); for (const slot in mix) { const own = draw(look, eq, only(slot)); let seen = 0; own.forEach((v, i) => { seen += v && all[i] === v; }); assert.ok(seen > 60, `${mix[slot]} is visible`); } }
});

test('existing items keep their id, slot, name, price, rarity and unlock', () => {
  const old = JSON.parse(readFileSync(new URL('fixtures/catalogue-v1.json', import.meta.url)));
  for (const c of old) { const now = { ...BY_ID[c.id] }; delete now.pieces; assert.deepEqual(now, c, c.id); }
});
const everyDay = Object.fromEntries(JOURNEYS.map(j => [j.id, j.items.map((_, i) => ({ day: `2026-01-${String(i + 1).padStart(2, '0')}`, t: 1 + i }))]));
const rich = o => ({ ...newSave(), journeys: structuredClone(everyDay), coins: 5000, xp: 1e5, catXp: Object.fromEntries(Object.keys(newSave().catXp).map(k => [k, 1e5])), ...o });
test('equipping changes exactly one slot in the save, for every item', () => {
  const s = rich({ purchased: COSMETICS.filter(c => c.price).map(c => c.id) }); s.achievements = Object.fromEntries(COSMETICS.filter(c => c.reward?.achievement).map(c => [c.reward.achievement, 1])); Object.assign(s.equipped, FULL);
  for (const c of COSMETICS.filter(c => !c.pieces)) { const was = { ...s.equipped }; assert.ok(equip(s, c.slot, c.id).ok, c.id); assert.deepEqual(s.equipped, { ...was, [c.slot]: c.id }); s.equipped = was; }
});
test('the tuxedo is a set of two separate pieces', () => {
  const s = rich(); Object.assign(s.equipped, { hat: 'hat-straw', shoes: 'shoes-sandal' }); const was = { ...s.equipped };
  assert.ok(buy(s, 'jacket-tux', 1).ok); assert.equal(s.spent, 100); assert.equal(owns(s, 'pants-tux'), false); assert.equal(owns(s, 'costume-tux'), false);
  assert.equal(priceOf(s, BY_ID['costume-tux']), 50); assert.ok(buy(s, 'costume-tux', 1).ok); assert.equal(s.spent, 150); assert.ok(owns(s, 'pants-tux'));
  assert.ok(wear(s, 'costume-tux').ok); assert.deepEqual(s.equipped, { ...was, jacket: 'jacket-tux', pants: 'pants-tux' }); assert.ok(wearing(s, BY_ID['costume-tux']));
  assert.ok(equip(s, 'pants', 'pants-slate').ok); assert.equal(s.equipped.jacket, 'jacket-tux');
});
test('saves from before the split keep the tuxedo, its look and every saved outfit', () => {
  const old = newSave(1); delete old.equipped.gloves; Object.assign(old, { coins: 7, spent: 180, purchased: ['costume-tux', 'hat-wool'], xp: 900 }); Object.assign(old.equipped, { costume: 'costume-tux', hat: 'hat-wool' });
  old.outfits = [{ id: 'o1', name: 'Gala', equipped: { ...old.equipped } }, { id: 'o2', name: 'Plain', equipped: { ...old.equipped, costume: null } }];
  const s = validate(structuredClone(old));
  assert.deepEqual([s.coins, s.spent, s.xp, s.purchased], [7, 180, 900, ['costume-tux', 'hat-wool']]);
  for (const eq of [s.equipped, s.outfits[0].equipped]) assert.deepEqual([eq.jacket, eq.pants, eq.hat, eq.shoes, 'costume' in eq], ['jacket-tux', 'pants-tux', 'hat-wool', 'shoes-worn', false]);
  assert.deepEqual([s.outfits[1].equipped.jacket, s.outfits[1].equipped.pants], [null, 'pants-brown']);
  assert.ok(owns(s, 'jacket-tux') && owns(s, 'pants-tux')); assert.deepEqual(parseSave(JSON.stringify(s)), s);
  assert.deepEqual(splitSets({ hat: 'x' }), { hat: 'x' });
});
test('saved outfits remember gloves and switch cleanly', () => {
  const s = rich(); for (const id of ['gloves-wool', 'hat-wool']) buy(s, id, 1); equip(s, 'gloves', 'gloves-wool'); saveOutfit(s, 'Cold'); equip(s, 'gloves', null); equip(s, 'hat', 'hat-wool'); saveOutfit(s, 'Hat');
  wearOutfit(s, s.outfits[0].id); assert.deepEqual([s.equipped.gloves, s.equipped.hat], ['gloves-wool', null]); wearOutfit(s, s.outfits[1].id); assert.deepEqual([s.equipped.gloves, s.equipped.hat], [null, 'hat-wool']);
});
test('no two items share a picture, and every pixel background is 480 x 300 and opaque', () => {
  const seen = new Map();
  for (const c of COSMETICS.filter(c => !c.pieces)) {
    const path = c.slot === 'background' ? (PIXEL_SCENES.includes(c.id) ? `scenes/${c.id}.png` : null) : `items/${c.slot}/${c.id}.png`; if (!path) continue;
    const key = createHash('sha1').update(readFileSync(new URL(ART + path, root))).digest('hex'); assert.ok(!seen.has(key), `${c.id} repeats ${seen.get(key)}`); seen.set(key, c.id);
    if (c.slot === 'background') { const b = readFileSync(new URL(ART + path, root)); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20), b[25]], [480, 300, 3], c.id); }
  }
  assert.deepEqual(readdirSync(new URL(ART + 'scenes', root)).sort(), PIXEL_SCENES.map(id => id + '.png').sort());
});
