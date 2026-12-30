// Proves the wardrobe is made of independent layers, using the real artwork and the real compositor.
import { GEAR, PETS } from '../js/data/pets.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { readPng } from './png.mjs';
import { createComposer, layersOf, filesOf, rampFor, jointsOf } from '../js/core/avatar.js';
import { ART, CANVAS, FRONTS, OVER_SHOES, PIXEL_SCENES, frameWidth } from '../js/data/artwork.js';
import { TRAITS, PRESETS, DEFAULT_LOOK, PARTS, NEEDS, SECTIONS, cleanLook, reroll } from '../js/data/character.js';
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

test('every pet accessory has its picture, and every pet says where one goes', () => { for (const id in GEAR) { const f = read(`items/petgear/${id}.png`); assert.ok(f, id); assert.deepEqual([f.w, f.h], [512, H], id); } for (const c of COSMETICS) if (c.slot === 'pet') { const p = PETS[c.id]; assert.ok(p, c.id); for (const [x, y] of [p.top, p.neck]) assert.ok(x > 250 && x < 512 && y > 330 && y < H, c.id); for (const k of ['petted', 'played']) assert.ok(p.says[k].length >= 6 && new Set(p.says[k]).size === p.says[k].length, c.id); } });
test('every item has its own transparent, crisp picture file at the shared size', () => {
  for (const c of wearable) for (const path of [`items/${c.slot}/${c.id}.png`, ...(FRONTS.includes(c.id) ? [`items/back/${c.id}.front.png`] : [])]) {
    const f = read(path), fw = frameWidth(path); assert.equal(f.h, H, path); assert.equal(f.w % fw, 0, path);
    let solid = 0; for (const v of f.px) { const a = v >>> 24; assert.ok(a === 0 || a === 255, `${path} has a soft edge`); solid += a === 255; }
    assert.ok(solid > 120, path); assert.ok(solid < fw * H * f.w / fw * .5, `${path} is mostly transparent`);
  }
  for (const folder of readdirSync(new URL(ART + 'items', root))) for (const f of readdirSync(new URL(`${ART}items/${folder}`, root))) if (folder === 'petgear') assert.ok(GEAR[f.slice(0, -4)], 'stray file ' + f); else assert.equal(BY_ID[f.replace(/(\.front|\.grip|\.parts)?\.png$/, '')]?.slot, folder, 'stray file ' + f);
});
test('every creator option has artwork', () => {
  for (const [k, t] of Object.entries(TRAITS)) for (const { id } of t.choices) for (const f of filesOf(layersOf({ ...DEFAULT_LOOK, [k]: id }, DEFAULT_EQUIP))) assert.ok(existsSync(new URL(ART + f, root)), f);
});
test('every creator option changes the picture, and no two options look the same', () => {
  const COLOR_OF = { fireColor: { hair: 'hair-flame' }, makeupColor: { makeup: 'glam' }, paintColor: { paint: 'mask' }, hairColor2: { hairMix: 'split' }, hornColor: { horns: 'bull' }, markColor: { marks: 'star' }, detailColor: { detail: 'scales' }, beardColor: { beard: 'beard' } };
  for (const [k, t] of Object.entries(TRAITS)) {
    const seen = new Map();
    for (const { id } of t.choices) { const h = createHash('sha1').update(Buffer.from(draw({ ...DEFAULT_LOOK, hair: ['hairColor', 'hairColor2', 'hairMix'].includes(k) ? 'hair-crop' : 'hair-none', ...COLOR_OF[k], [k]: id }, {}, { rows: ['head', 'eyes'].includes(k) || TRAITS[k].section === 'body' || k === 'tail' ? [0, H] : [0, 420] }).buffer)).digest('hex'); assert.ok(!seen.has(h) || ['same'].includes(id) || seen.get(h) === 'same', `${k}: ${id} looks like ${seen.get(h)}`); seen.set(h, id); }
  }
});
test('the creator offers everything it promised, and every optional extra can be off', () => {
  const n = k => TRAITS[k].choices.length, on = k => TRAITS[k].choices.filter(c => c.id !== 'none' && c.id !== 'same').length;
  assert.equal(Object.keys(PRESETS).length, 16);
  for (const [k, least] of Object.entries({ frame: 3, build: 8, height: 3, skin: 32, shape: 10, eyes: 15, eyeColor: 24, eyeColor2: 24, brows: 12, nose: 10, mouth: 12, hair: 40, hairColor: 32, beard: 20, beardColor: 32, ears: 12, horns: 15, marks: 25, tail: 5, texture: 5 })) assert.ok(on(k) >= least, `${k} has ${on(k)}`);
  for (const k of ['texture', 'jaw', 'cheeks', 'brows', 'teeth', 'age', 'freckles', 'scar', 'makeup', 'paint', 'hairMix', 'beard', 'ears', 'horns', 'marks', 'detail', 'tail']) assert.ok(TRAITS[k].choices.some(c => c.id === 'none'), k);
  for (const [slot, count] of [['shirt', 12], ['pants', 10], ['shoes', 8]]) assert.equal(COSMETICS.filter(c => c.slot === slot && c.rarity === 'starter').length, count);
  for (const [k, t] of Object.entries(TRAITS)) { assert.ok(SECTIONS[t.section], k); if (PARTS[t.section]) assert.ok(PARTS[t.section][t.part], `${k} sits in no part of its tab`); }
  for (const [k, by] of Object.entries(NEEDS)) assert.ok(TRAITS[k].color && TRAITS[by], k);
});
test('a character saved before the big creator looks exactly the same', () => {
  const old = { frame: 'feminine', build: 'curvy', skin: '#7fb4ea', shape: 'heart', eyes: 'lashed', eyeColor: '#8a5cd0', brows: 'raised', nose: 'button', mouth: 'grin', hair: 'hair-waves', hairColor: '#ee7ab4', beard: 'none', ears: 'elf', horns: 'ram', marks: 'freckles' };
  const now = cleanLook(old); for (const k in old) assert.equal(now[k], old[k]); assert.deepEqual(draw(now, FULL), draw(old, FULL));
  assert.equal(layersOf(now, FULL).some(l => l.mix || l.within || ['paint', 'makeup', 'teeth', 'detail'].includes(l.slot)), false);
});
test('paint, makeup and new markings stay on the skin of every face', () => {
  for (const shape of TRAITS.shape.choices) for (const [k, ids] of Object.entries({ paint: ['half', 'mask', 'chin', 'band'], makeup: ['glam', 'rouge'], marks: ['vines', 'tribal'], detail: ['scales', 'jawplate'] })) for (const id of ids) {
    const look = { ...DEFAULT_LOOK, shape: shape.id, [k]: id }, head = draw(look, {}, only('head')), px = draw(look, {}, only(k)); let n = 0;
    for (let i = 0; i < px.length; i++) if (px[i]) { n++; if (!head[i] || head[i] === INK) assert.fail(`${id} leaves the ${shape.id} face`); } assert.ok(n > 40, `${id} on ${shape.id}`);
  }
});
test('two-tone hair uses both colors on every hairstyle that has hair', () => {
  const two = { hairColor: '#3f78d1', hairColor2: '#ee7ab4' }, tones = hex => new Set(rampFor('hair', hex).map(([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0)), a = tones(two.hairColor), b = tones(two.hairColor2);
  for (const { id } of TRAITS.hair.choices) if (!['hair-none', 'hair-flame'].includes(id)) for (const mix of ['tips', 'roots', 'highlights', 'split']) {
    const px = draw({ ...DEFAULT_LOOK, ...two, hair: id, hairMix: mix }, {}, only('hair')); let x = 0, y = 0; for (const v of px) { if (a.has(v)) x++; if (b.has(v)) y++; } assert.ok(x > 30 && y > 30, `${id} ${mix}: ${x} and ${y}`);
  }
});
test('tall horns and tall hair stay out of hats that close over the head', () => {
  for (const { id } of TRAITS.horns.choices) for (const hat of ['hat-wizard', 'hat-knight']) { const bare = draw({ ...DEFAULT_LOOK, hair: 'hair-none' }, { hat }), worn = draw({ ...DEFAULT_LOOK, hair: 'hair-none', horns: id }, { hat }); for (let y = 0; y < 40; y++) for (let x = MID - 60; x < MID + 60; x++) assert.equal(worn[y * W + x], bare[y * W + x], `${id} pokes through ${hat}`); }
  for (const { id } of TRAITS.hair.choices) { const px = draw({ ...DEFAULT_LOOK, hair: id }, { hat: 'hat-wool' }, only('hair')); for (let i = 0; i < 124 * W; i++) if (px[i]) assert.fail(`${id} grows through the hat`); }
});
test('randomize leaves locked traits alone and always gives a valid character', () => {
  for (let i = 0; i < 300; i++) { const l = reroll(DEFAULT_LOOK, { locks: { skin: true, hair: true } }); assert.deepEqual(cleanLook(l), l); assert.equal(l.skin, DEFAULT_LOOK.skin); assert.equal(l.hair, DEFAULT_LOOK.hair); const f = reroll(l, { section: 'face' }); for (const k in TRAITS) if (TRAITS[k].section !== 'face') assert.equal(f[k], l[k]); }
});
// The 2.0 art gave every material nineteen tones. The approved drawings keep their shape to the pixel and their colors within a shade. Pets are strips of moving frames now and have tests of their own.
test('every approved preview layer is in the game, with its approved shape', () => {
  const base = new URL('art-tests/hd-preview/layers/', root), list = readdirSync(base, { recursive: true }).filter(f => f.endsWith('.png') && !f.includes('pet')); assert.ok(list.length > 38);
  // The hands and gloves were redrawn on request: everywhere but around the hands the body still has its approved shape.
  for (const f of list) { if (f.includes('gloves')) continue; const a = readPng(readFileSync(new URL(f, base))), b = { ...read(f) }; b.px = b.px.slice(); if (f === 'look/body.png') for (const s of [a, b]) for (let y = 366; y < 432; y++) for (let x = 0; x < s.w; x++) if (x < 110 || x > s.w - 111) s.px[y * s.w + x] = 0; assert.equal(a.w, b.w, f); let shape = 0, off = 0, n = 0; a.px.forEach((v, i) => { const w = b.px[i]; if ((v >>> 24) !== (w >>> 24)) shape++; else if (v >>> 24) { n++; for (const k of [0, 8, 16]) off += Math.abs((v >> k & 255) - (w >> k & 255)); } }); assert.ok(shape <= a.px.length * .002, `${f}: ${shape} pixels of another shape`); assert.ok(off / n < 45, `${f}: ${off / n}`); }
});
// A hand opens or closes around what it holds.
const inPalm = (look, i) => { const [x, y] = jointsOf(look).grip; return Math.hypot(i % W - x, Math.floor(i / W) - y) < 48; };
test('changing one item never changes an unrelated layer, for every item in every slot', () => {
  let checked = 0;
  for (const look of Object.values(PEOPLE)) {
    const before = Object.fromEntries(slots.map(s => [s, draw(look, FULL, only(s))]));
    for (const slot of slots) for (const id of [null, ...wearable.filter(c => c.slot === slot).map(c => c.id)]) {
      if (id === null && SLOTS[slot].required) continue;
      const next = { ...FULL, [slot]: id };
      for (const other of slots) if (other !== slot) {
        // The hand is repeated over a staff, so a glove shows there too. Compare the item itself.
        const a = { pick: l => l.slot === other && !l.only && !l.path.includes('grip') }, x = other === 'held' ? draw(look, FULL, a) : before[other], y = draw(look, next, a);
        assert.ok(x.every((v, i) => v === y[i] || (slot === 'held' && other === 'gloves' && inPalm(look, i))), `${slot} -> ${id} changed ${other}`); checked++;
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
      const a = draw(look, FULL, { pick }), b = draw(look, next, { pick }), g = c.slot === 'gloves' || c.slot === 'held' ? draw(look, next, only('held')) : null, g0 = g && draw(look, FULL, only('held')); // a hand opens or closes around what it holds
      const bare = c.slot === 'hat' ? draw(look, { ...FULL, hat: null }, { pick }) : null;
      after.forEach((v, i) => { if (v !== before[i]) assert.ok(a[i] || b[i] || g?.[i] || g0?.[i] || bare?.[i] || (c.slot === 'held' && inPalm(look, i)), `${c.id} touched pixel ${i % W},${Math.floor(i / W)}`); });
    }
  }
});
test('an optional item comes off without a trace', () => {
  for (const c of wearable) if (!SLOTS[c.slot].required) { const base = { ...DEFAULT_EQUIP }, x = draw(alien, base); draw(alien, { ...base, [c.slot]: c.id }); assert.deepEqual(draw(alien, { ...base, [c.slot]: null }), x); }
});
test('shorts show the right skin, whatever the skin', () => {
  for (const { id: skin } of TRAITS.skin.choices) for (const build of ['slender', 'average', 'stout']) {
    const px = draw({ ...human, skin, build }, { ...DEFAULT_EQUIP, pants: 'pants-shorts', shoes: 'shoes-casual' }), leg = colors(px, (x, y) => y > 488 && y < 540 && Math.abs(x - MID) < 80), own = new Set(ramp(skin));
    assert.ok([...leg].filter(v => own.has(v)).length >= 3, skin); assert.equal([...leg].filter(v => !own.has(v)).length, 1, `${skin}: only skin and its outline below the hem`);
  }
});
test('tall boots cover the lower legs and leave the trousers on', () => {
  for (const pants of wearable.filter(c => c.slot === 'pants')) {
    const eq = { ...DEFAULT_EQUIP, pants: pants.id, shoes: 'shoes-tall' }, boots = draw(human, eq, only('shoes')), legs = draw(human, eq, only('pants')), all = draw(human, eq), body = draw(human, eq, only('body'));
    assert.ok(legs.some(v => v), pants.id + ' is still worn');
    for (let y = 500; y < 552; y++) for (let x = MID - 80; x < MID + 80; x++) { const i = y * W + x; if (boots[i]) assert.ok(all[i] === boots[i] || (OVER_SHOES.includes(pants.id) && all[i] === legs[i]), pants.id); else assert.ok(!legs[i] || legs[i] === INK || OVER_SHOES.includes(pants.id), `${pants.id} pokes out of the boot at ${x},${y}`); if (body[i] && body[i] !== INK) assert.ok(boots[i], `bare leg beside the boot at ${x},${y}`); }
  }
});
test('every closed shoe covers the bare foot', () => {
  for (const look of Object.values(PEOPLE)) for (const c of wearable.filter(c => c.slot === 'shoes' && !['shoes-sandal', 'shoes-flipflop', 'shoes-socks', 'shoes-slides'].includes(c.id))) {
    const eq = { ...DEFAULT_EQUIP, pants: 'pants-shorts', shoes: c.id }, foot = draw(look, eq, only('body')), shoe = draw(look, eq, only('shoes'));
    for (let i = 560 * W; i < W * H; i++) if (foot[i] && foot[i] !== INK) assert.ok(shoe[i], `${c.id} leaves a toe out at ${i % W},${Math.floor(i / W)}`);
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
  for (const [look, mix] of MIXES) { const eq = { ...DEFAULT_EQUIP, ...mix }, all = draw(look, eq); for (const slot in mix) { const own = draw(look, eq, only(slot)); let seen = 0; own.forEach((v, i) => { seen += v && all[i] === v; }); assert.ok(seen > 240, `${mix[slot]} is visible`); } }
});

test('existing items keep their id, slot, name, price, rarity and unlock', () => {
  const old = JSON.parse(readFileSync(new URL('fixtures/catalogue-v1.json', import.meta.url)));
  for (const c of old) { const now = { ...BY_ID[c.id] }; delete now.pieces; assert.deepEqual(now, c, c.id); }
});
const everyDay = Object.fromEntries(JOURNEYS.map(j => [j.id, j.items.map((_, i) => ({ day: `2026-01-${String(i + 1).padStart(2, '0')}`, t: 1 + i }))]));
const rich = o => ({ ...newSave(), journeys: structuredClone(everyDay), coins: 5000, xp: 1e5, catXp: Object.fromEntries(Object.keys(newSave().catXp).map(k => [k, 1e5])), ...o });
test('equipping changes exactly one slot in the save, for every item', () => {
  const s = rich({ purchased: COSMETICS.filter(c => c.price).map(c => c.id) }); s.achievements = Object.fromEntries(COSMETICS.filter(c => c.reward?.achievement).map(c => [c.reward.achievement, 1])); s.referral.claimed = [1, 3, 5, 10, 25]; s.fellowship = { wins: 8 }; Object.assign(s.equipped, FULL);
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
test('no two items share a picture, and every pixel background is 960 x 600 and opaque', () => {
  const seen = new Map();
  for (const c of COSMETICS.filter(c => !c.pieces)) {
    const path = c.slot === 'background' ? `scenes/${c.id}.png` : `items/${c.slot}/${c.id}.png`;
    const key = createHash('sha1').update(readFileSync(new URL(ART + path, root))).digest('hex'); assert.ok(!seen.has(key), `${c.id} repeats ${seen.get(key)}`); seen.set(key, c.id);
    if (c.slot === 'background') { const b = readFileSync(new URL(ART + path, root)); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20), b[25]], [960, 600, 3], c.id); }
  }
  assert.deepEqual(readdirSync(new URL(ART + 'scenes', root)).sort(), PIXEL_SCENES.map(id => id + '.png').sort());
});
