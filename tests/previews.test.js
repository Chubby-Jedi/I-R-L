// A picture of an item shows that item and nothing else, whatever was drawn just before it on the same memory.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readPng } from './png.mjs';
import { createComposer } from '../js/core/avatar.js';
import { resize } from '../js/core/shrink.js';
import { itemView, hero } from '../js/core/art.js';
import { ART, CANVAS, HEADROOM } from '../js/data/artwork.js';
import { PRESETS } from '../js/data/character.js';
import { COSMETICS } from '../js/data/cosmetics.js';
const files = new Map(), read = path => { if (!files.has(path)) { if (files.size > 60) files.delete(files.keys().next().value); files.set(path, readPng(readFileSync(new URL('../' + ART + path, import.meta.url)))); } return files.get(path); };
const { w: W, h: H } = CANVAS, compose = createComposer(60), shared = new Uint32Array(W * (H + HEADROOM));
const paint = (who, eq, v, pick, into) => { const px = compose(who, eq, read, { pick, room: HEADROOM, rows: [v[1] + HEADROOM, v[1] + v[3] + HEADROOM], into }); return Buffer.from(resize(px, W, v[0], v[1] + HEADROOM, v[2], v[3], 60, Math.round(60 * v[3] / v[2])).buffer); };
test('every item preview is the item alone, even right after a fully dressed hero with a balloon', () => {
  const things = COSMETICS.filter(c => c.slot !== 'background' && c.slot !== 'aura' && !c.pieces), busy = { hat: 'hat-wizard', jacket: 'jacket-vest', held: 'acc-balloon', back: 'back-hope', pet: 'pet-cat' }, looks = ['human', 'orc', 'alien'].map(k => PRESETS[k].look);
  things.forEach((c, i) => {
    const v = itemView(c), who = looks[i % 3], mine = l => l.slot === c.slot && !l.tint, eq = { [c.slot]: c.id };
    shared.fill(0xff0000ff); compose(who, busy, read, { room: HEADROOM, into: shared }); // the whole hero, balloon and all
    const after = paint(who, eq, v, mine, shared), clean = paint(who, eq, v, mine); assert.ok(clean.some(Boolean) || c.slot === 'gloves', `${c.id} is empty`); assert.ok(after.equals(clean), `${c.id} shows something else`);
    const spec = JSON.parse(hero(who, eq, { view: v, solo: c.slot }).match(/data-hero="([^"]+)"/)[1].replaceAll('&quot;', '"').replaceAll('&#34;', '"')); assert.equal(spec.solo, c.slot); assert.equal(spec.eq[c.slot], c.id); assert.deepEqual(Object.values(spec.eq).filter(Boolean), [c.id], 'nothing else travels with it');
  });
});
