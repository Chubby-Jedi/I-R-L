// Every color choice reaches the picture: hair, beards, two-tone, horns and clothes, with their shading, on every race.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readPng } from './png.mjs';
import { createComposer, rampFor } from '../js/core/avatar.js';
import { ART, HORNS_TINTED } from '../js/data/artwork.js';
import { TRAITS, PRESETS, DEFAULT_LOOK, FIXED_MARKS, FLAME, cleanLook, noColor, reroll } from '../js/data/character.js';
import { COSMETICS } from '../js/data/cosmetics.js';
import { PARTS } from '../js/data/dyes.js';
import { cleanColors, hornColor, setHornColor, lookOf, wornColors } from '../js/core/colors.js';
import { newSave, validate } from '../js/core/save.js';

const root = new URL('../', import.meta.url), files = new Map();
const read = path => { if (!files.has(path)) files.set(path, readPng(readFileSync(new URL(ART + path, root)))); return files.get(path); };
const compose = createComposer(400), draw = (look, eq = {}, slots) => compose(look, eq, read, slots ? { pick: l => slots.includes(l.slot) } : {}).slice();
const RED = '#cf2f3f', BLUE = '#3f78d1', WHITE = '#f7f7fb', GREEN = '#5fae4c', FOUR = { RED, BLUE, WHITE, GREEN };
const rgb = v => [v & 255, v >> 8 & 255, v >> 16 & 255], lum = v => { const [r, g, b] = rgb(v); return r * .3 + g * .59 + b * .11; };
const IS = { RED: ([r, g, b]) => r > g + 25 && r > b + 25, BLUE: ([r, , b]) => b > r + 25, GREEN: ([r, g, b]) => g > r + 15 && g > b + 15, WHITE: c => Math.max(...c) - Math.min(...c) < 60 };
const styles = TRAITS.hair.choices.map(c => c.id).filter(id => id !== 'hair-none');
const paintFor = (look, hex) => look.hair === FLAME ? { fireColor: hex } : { hairColor: hex };
// From one color to another: the same pixels change, tone for tone, in the same order from dark to light.
function sameShading(a, b, name, least = 60) {
  const to = new Map(); let n = 0;
  for (let i = 0; i < a.length; i++) { if (!a[i] !== !b[i]) assert.fail(name + ' changed the shape'); if (a[i] === b[i]) continue; n++; const t = to.get(a[i]); if (t === undefined) to.set(a[i], b[i]); else if (t !== b[i]) assert.fail(name + ' painted one tone two ways'); }
  assert.ok(n >= least, `${name}: only ${n} pixels took the color`); return n;
}
// Outlines are the darkest tone of their own piece, nearly black on any color, so they do not count.
const mostly = (before, px, color, name, share = .7) => { let n = 0, hit = 0; for (let i = 0; i < px.length; i++) if (px[i] !== before[i] && lum(px[i]) > 60) { n++; if (IS[color](rgb(px[i]))) hit++; } assert.ok(hit / n > share, `${name} looks ${color} in ${Math.round(hit / n * 100)}%`); };

test('red, blue, white and green recolor every hairstyle and keep its shading', () => {
  for (const hair of styles) {
    const look = { ...DEFAULT_LOOK, brows: 'none', hair }, start = draw({ ...look, ...paintFor(look, '#8a5cd0') }, {}, ['hair']), solid = start.filter(Boolean).length, tones = new Set(start.filter(Boolean)).size;
    for (const [c, hex] of Object.entries(FOUR)) {
      const px = draw({ ...look, ...paintFor(look, hex) }, {}, ['hair']), n = sameShading(start, px, `${hair} ${c}`); assert.ok(n / solid > .7, `${hair} ${c}: ${Math.round(n / solid * 100)}% of the hair`); mostly(start, px, c, `${hair} ${c}`);
      const now = new Set(px.filter(Boolean)); assert.ok(now.size >= tones - 2, `${hair} ${c} lost tones: ${now.size} of ${tones}`);
      const l = [...px.filter(Boolean)].map(lum); assert.ok(Math.max(...l) - Math.min(...l) > 60, `${hair} ${c} is flat`);
    }
  }
});
for (const half of [0, 1]) test(`every hairstyle takes a color on every race (${half + 1} of 2)`, () => {
  Object.entries(PRESETS).filter((_, i) => i % 2 === half).forEach(([race, p]) => { for (const hair of styles) {
    const look = { ...p.look, hair }, a = draw({ ...look, ...paintFor(look, RED) }), b = draw({ ...look, ...paintFor(look, BLUE) }); let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; assert.ok(n > 500, `${race} ${hair}: ${n}`);
  } });
});
test('two-tone puts all twelve pairs of contrasting colors on every hairstyle', () => {
  for (const hair of styles) for (const mix of TRAITS.hairMix.choices.map(c => c.id).filter(x => x !== 'none')) for (const [a, first] of Object.entries(FOUR)) for (const [b, second] of Object.entries(FOUR)) if (a !== b) {
    const look = { ...DEFAULT_LOOK, brows: 'none', hair, ...paintFor({ hair }, first) }, plain = draw(look, {}, ['hair']), px = draw({ ...look, hairMix: mix, hairColor2: second }, {}, ['hair']); let n = 0, left = 0;
    for (let i = 0; i < px.length; i++) if (px[i] !== plain[i]) n++; else if (px[i]) left++;
    assert.ok(n > 60 && left > 60, `${hair} ${mix} ${a}/${b}: ${n} changed, ${left} kept`); mostly(plain, px, b, `${hair} ${mix} ${a}/${b}`);
  }
});
test('every beard and eyebrow takes a color, and follows the hair unless told otherwise', () => {
  for (const [k, slot] of [['beard', 'beard'], ['brows', 'brows']]) for (const { id } of TRAITS[k].choices) if (id !== 'none') for (const hair of ['hair-crop', FLAME, 'hair-none']) {
    const look = { ...DEFAULT_LOOK, hair, [k]: id }, start = draw({ ...look, ...paintFor(look, '#8a5cd0') }, {}, [slot]);
    for (const [c, hex] of Object.entries(FOUR)) { const px = draw({ ...look, ...paintFor(look, hex) }, {}, [slot]); sameShading(start, px, `${id} ${c}`, 30); mostly(start, px, c, `${id} ${c}`);
      if (k === 'beard') assert.deepEqual(draw({ ...look, beardColor: hex }, {}, ['beard']), px, 'its own color looks the same'); }
  }
});
test('the original flame, and everything saved before, stays as it was', () => {
  assert.equal(DEFAULT_LOOK.fireColor, 'original'); const flame = { ...DEFAULT_LOOK, hair: FLAME }; delete flame.fireColor;
  for (const hex of [RED, BLUE]) assert.deepEqual(draw(cleanLook({ ...flame, hairColor: hex }), {}, ['hair']), draw(flame, {}, ['hair']));
  for (const horns of ['ram', 'demon', 'halo', 'bolt', 'antennae', 'nubs']) assert.deepEqual(draw({ ...DEFAULT_LOOK, horns, hornColor: '#a03038' }), draw({ ...DEFAULT_LOOK, horns }), horns + ' keeps its own colors until one is picked');
});
test('every pair of horns takes every horn color in the creator, and can go back', () => {
  for (const { id } of TRAITS.horns.choices) if (id !== 'none') {
    const m = { look: { ...DEFAULT_LOOK, hair: 'hair-none', horns: id }, colors: {} }, start = draw(lookOf(m), {}, ['horns']), keeps = !HORNS_TINTED.includes(id); assert.equal(hornColor(m), keeps ? '' : '#ecdfc4');
    for (const hex of [RED, BLUE, WHITE, GREEN, ...TRAITS.hornColor.choices.map(c => c.id)]) { setHornColor(m, hex); assert.equal(hornColor(m), hex, id); if (!keeps && hex === '#ecdfc4') continue; const px = draw(lookOf(m), {}, ['horns']); if (hex !== WHITE && hex !== '#ecdfc4') sameShading(start, px, `${id} ${hex}`, 150); for (const c of ['RED', 'BLUE', 'GREEN']) if (FOUR[c] === hex) mostly(start, px, c, id); }
    if (keeps) { setHornColor(m, ''); assert.deepEqual(m.colors, {}); assert.deepEqual(draw(lookOf(m), {}, ['horns']), start, id); }
  }
  // An older wardrobe color gives way on the horns themselves and keeps the trim.
  const m = { look: { ...DEFAULT_LOOK, horns: 'bull' }, colors: { 'horns-bull': [BLUE, GREEN] } }; assert.equal(hornColor(m), BLUE); setHornColor(m, '#a03038'); assert.deepEqual(m.colors, { 'horns-bull': [null, GREEN] }); assert.equal(hornColor(m), '#a03038');
});
test('red, blue, white and green recolor every piece of clothing and keep its shading', () => {
  const by = Object.fromEntries(COSMETICS.map(c => [c.id, c])), wide = { ...DEFAULT_LOOK, build: 'muscular', frame: 'masculine' };
  for (const [id, parts] of Object.entries(PARTS)) if (by[id]) { const eq = { [by[id].slot]: id }, slots = [by[id].slot], start = draw(wide, eq, slots);
    parts.forEach((_, i) => { for (const [c, hex] of Object.entries(FOUR)) { const px = draw({ ...wide, dye: { [id]: parts.map((_, j) => j === i ? hex : null) } }, eq, slots); sameShading(start, px, `${id} part ${i + 1} ${c}`, 40); if (c !== 'WHITE') mostly(start, px, c, `${id} part ${i + 1} ${c}`, .6); } });
  }
});
test('a color with nothing to color is switched off, and every other one works', () => {
  for (const [race, p] of Object.entries(PRESETS)) { const bald = p.look.hair === 'hair-none'; assert.equal(!!noColor('hairMix', p.look), bald, race); assert.equal(!!noColor('hairColor', p.look), bald && p.look.brows === 'none', race); }
  assert.equal(noColor('hairColor', { ...PRESETS.alien.look, beard: 'beard' }), ''); assert.ok(noColor('hairColor', { ...PRESETS.alien.look, beard: 'beard', beardColor: RED }));
  const bald = { ...DEFAULT_LOOK, hair: 'hair-none', ears: 'none', brows: 'none' }, moves = (k, by, id) => { const [a, b] = [TRAITS[k].choices.at(-1), TRAITS[k].choices.at(-3)].map(c => draw({ ...bald, [by]: id, [k]: c.id })); return a.some((v, i) => v !== b[i]); };
  for (const [k, by] of [['markColor', 'marks'], ['makeupColor', 'makeup'], ['paintColor', 'paint'], ['detailColor', 'detail'], ['eyeColor', 'eyes'], ['hairColor', 'hair']]) for (const { id } of TRAITS[by].choices) if (id !== 'none' && id !== FLAME) assert.equal(moves(k, by, id), !noColor(k, { ...bald, [by]: id }), `${k} on ${id}`);
  for (const id of FIXED_MARKS) assert.ok(TRAITS.marks.choices.some(c => c.id === id));
});
test('colors survive saving, loading, a friend\'s screen and random rolls', () => {
  const s = newSave(); Object.assign(s.look, { hair: FLAME, fireColor: BLUE, hairColor: BLUE, hairMix: 'tips', hairColor2: GREEN, beard: 'beard', beardColor: WHITE, horns: 'ram' }); setHornColor(s, '#a9d8ee'); const v = validate(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(v.look, s.look); assert.deepEqual(v.colors, { 'horns-ram': ['#a9d8ee'] }); assert.deepEqual(cleanColors(wornColors(v)), v.colors); assert.deepEqual(draw(lookOf(v)), draw(lookOf(s)));
  assert.equal(cleanLook({ ...s.look, fireColor: 'url(x)' }).fireColor, 'original'); for (let i = 0; i < 50; i++) { const l = reroll(s.look, { locks: { fireColor: true } }); assert.equal(l.fireColor, BLUE); }
  assert.equal(new Set(rampFor('hair', WHITE).map(String)).size, 19);
});
