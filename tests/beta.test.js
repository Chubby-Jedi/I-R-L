// Item colors, Exceptional Effort, pinned weekly quests, collections, friend rewards and the preview rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { readPng } from './png.mjs';
import { newSave, validate } from '../js/core/save.js';
import * as game from '../js/core/game.js';
import { boost, boostState, boostable, boostableActivity, BOOST_WORDS } from '../js/core/boost.js';
import { cleanColors, setColors, partsOf, wornColors } from '../js/core/colors.js';
import { collection, collectedPct } from '../js/core/collection.js';
import { pinnedWeekly, toggleWeeklyPin, weeklyQuest } from '../js/core/quests.js';
import { merge } from '../js/cloud/merge.js';
import { unpack } from '../js/core/png.js';
import { createComposer, dyeRamp } from '../js/core/avatar.js';
import { publicProfile } from '../js/social/privacy.js';
import { cleanPerson } from '../js/social/live.js';
import { PRESETS } from '../js/data/character.js';
import { COSMETICS, BY_ID, DEFAULT_EQUIP, AISLES } from '../js/data/cosmetics.js';
import { CATEGORIES, STARTER_ACTIVITIES } from '../js/data/activities.js';
import { CATALOG, CATALOG_BY_ID } from '../js/data/catalog.js';
import { MATERIALS, PARTS } from '../js/data/dyes.js';
import { SWATCHES } from '../js/data/swatches.js';
import { TOGETHER } from '../js/data/challenges.js';
import { REFERRALS } from '../js/data/referrals.js';
import { TITLES } from '../js/data/progression.js';
import { DYE_SLOTS, BOOST, REFERRAL } from '../js/data/config.js';
import { frameWidth } from '../js/data/artwork.js';

const T = new Date(2026, 5, 10, 12).getTime(), DAY = 864e5, HOUR = 36e5, ACT = { ...CATALOG_BY_ID, ...Object.fromEntries(STARTER_ACTIVITIES.map(a => [a.id, a])) };
const fresh = () => { const s = newSave(T - DAY); s.onboarded = true; return s; };
const PIX = new URL('../assets/pixel/', import.meta.url), files = new Map(), read = p => { if (!files.has(p)) files.set(p, readPng(readFileSync(new URL(p, PIX)))); return files.get(p); };

test('Leisure keeps the category id, the Spirit stat and every title of the old name', () => {
  assert.equal(CATEGORIES.fun.name, 'Leisure'); assert.equal(CATEGORIES.fun.stat, 'Spirit'); assert.equal(Object.values(CATEGORIES).filter(c => c.stat === 'Spirit').length, 1);
  const s = fresh(); s.catXp.fun = 5000; s.titles.push('fun-lv10'); const v = validate(JSON.parse(JSON.stringify(s))); assert.equal(v.catXp.fun, 5000); assert.ok(v.titles.includes('fun-lv10'));
});

// ---- previews
test('trying on an item always shows that item, whatever is worn over it', () => {
  const mask = c => { const f = read(`items/${c.slot}/${c.id}.png`), w = frameWidth(`items/${c.slot}/${c.id}.png`), set = []; for (let y = 0; y < f.h; y++) for (let x = 0; x < w; x++) if (f.px[y * f.w + x]) set.push((y * 512) + x + (512 - w) / 2); return set; };
  const compose = createComposer(), look = PRESETS.human.look, wearable = COSMETICS.filter(c => !c.pieces && c.slot !== 'background' && c.slot !== 'aura');
  // The same test everywhere: how much changes when the piece itself is taken off the finished picture.
  const share = (c, eq) => { const on = compose(look, eq, read), own = mask(c), off = compose(look, { ...eq, [c.slot]: null }, read); const W = on.length / 608; let n = 0; for (const i of own) { const y = Math.floor(i / 512), x = i % 512 + (W - 512) / 2; if (on[y * W + x] !== off[y * W + x]) n++; } return n / own.length; };
  const covers = [{ jacket: 'jacket-titan' }, { jacket: 'jacket-tux' }, { shirt: 'shirt-gown' }, { pants: 'pants-skirt' }, { hat: 'hat-knight' }, { jacket: 'jacket-parka', hat: 'hat-kraken' }].map(o => Object.fromEntries(Object.entries(o).filter(([, id]) => BY_ID[id])));
  const bad = []; for (const c of wearable) { const alone = share(c, { ...DEFAULT_EQUIP, ...(['shirt', 'pants', 'shoes'].includes(c.slot) ? {} : {}), [c.slot]: c.id });
    for (const o of covers) { const { equipped } = game.showOff({ ...DEFAULT_EQUIP, ...o }, c); assert.equal(equipped[c.slot], c.id); const got = share(c, equipped); if (got < alone * .5 && !(c.slot === 'gloves' && (o.shirt || o.jacket))) bad.push(`${c.id} under ${Object.values(o)}: ${got.toFixed(2)} of ${alone.toFixed(2)}`); } }
  assert.deepEqual(bad, []);
});
test('trying on gloves never changes the top in the picture, and trying on a top never takes the gloves off', () => {
  const gloves = COSMETICS.filter(c => c.slot === 'gloves'), tops = COSMETICS.filter(c => ['shirt', 'jacket'].includes(c.slot) && !c.pieces); let n = 0;
  for (const g of gloves) for (const t of tops) {
    const worn = { ...DEFAULT_EQUIP, [t.slot]: t.id, back: 'back-cape', held: 'acc-sword' }, a = game.showOff(worn, g); assert.deepEqual(a.equipped, { ...worn, gloves: g.id }, `${g.id} with ${t.id}`); assert.deepEqual(a.off, []);
    assert.equal(game.showOff({ ...DEFAULT_EQUIP, gloves: g.id }, t).equipped.gloves, g.id, `${t.id} with ${g.id}`); n++;
  }
  assert.ok(n > 900, `${n}`);
});
test('a preview changes nothing: not the outfit, not the coins, not what is owned', () => {
  const s = fresh(); s.coins = 9999; s.purchased = ['jacket-titan']; s.equipped.jacket = 'jacket-titan'; const was = JSON.stringify(s);
  for (const c of COSMETICS) game.showOff(s.equipped, c); assert.equal(JSON.stringify(s), was);
  assert.deepEqual(game.showOff(s.equipped, BY_ID['shirt-stripe']).off, ['jacket-titan']); assert.deepEqual(game.showOff(s.equipped, BY_ID['hat-wizard']).off, []);
});

test('the canvas-free decoder reads every picture exactly like the canvas would', async () => {
  const real = globalThis.fetch; globalThis.fetch = async u => { const b = readFileSync(u); return { arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
  try { const all = readdirSync(PIX, { recursive: true }).filter(f => f.endsWith('.png') && !/(^|[/\\])hold[/\\]/.test(f)); assert.ok(all.length > 600); // furniture is shown by the browser itself, never repainted
    for (const f of all) { const u = new URL(f, PIX), a = await unpack(u), b = readPng(readFileSync(u)); assert.deepEqual([a.w, a.h], [b.w, b.h], f); for (let i = 0; i < b.px.length; i++) if ((b.px[i] >>> 24 < 128 ? 0 : b.px[i]) !== a.px[i]) assert.fail(f); }
  } finally { globalThis.fetch = real; }
});

// ---- colors
test('every hat, shirt, jacket, pants, shoes, gloves, cape, wings and pair of horns can be recolored', () => {
  for (const c of COSMETICS) if (!c.pieces && DYE_SLOTS.includes(c.slot)) assert.ok(partsOf(c.id)?.length, c.id);
  for (const c of COSMETICS) if (!DYE_SLOTS.includes(c.slot)) assert.equal(partsOf(c.id), null, c.id);
  assert.ok(Object.keys(PARTS).filter(k => k.startsWith('horns-')).length >= 15); assert.ok(SWATCHES.length >= 32); assert.equal(new Set(SWATCHES.map(c => c.hex)).size, SWATCHES.length);
  assert.ok(Object.values(PARTS).filter(p => p.length === 3).length > 100, 'many pieces have a third color');
});
test('new colors keep every shade: nineteen steps, each one lighter than the last', () => {
  const lum = v => (v & 255) * .3 + (v >> 8 & 255) * .59 + (v >> 16 & 255) * .11;
  for (const hex of [...SWATCHES.map(c => c.hex), '#000000', '#ffffff', '#ff0000', '#0000ff', '#00ff00']) { const r = dyeRamp(hex); assert.equal(r.length, 19); for (let i = 1; i < r.length; i++) assert.ok(lum(r[i]) >= lum(r[i - 1]), `${hex} step ${i}`); assert.ok(lum(r.at(-1)) - lum(r[0]) > 45, `${hex} still has light and shadow`); }
});
test('a color only touches its own material, on every race and build', () => {
  const compose = createComposer(), pack = h => (255 << 24 | parseInt(h.slice(5), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0;
  for (const [race, p] of Object.entries(PRESETS)) for (const more of [{}, { build: 'muscular', height: 'tall' }, { build: 'slender', height: 'short' }]) {
    const eq = { ...DEFAULT_EQUIP, jacket: 'jacket-titan', back: 'back-cape' }, look = { ...p.look, ...more }, plain = compose(look, eq, read), dyed = compose({ ...look, dye: { 'jacket-titan': ['#1b1a22', null] } }, eq, read), steel = new Set(MATERIALS[PARTS['jacket-titan'][0]].map(pack)); let n = 0;
    for (let i = 0; i < plain.length; i++) if (plain[i] !== dyed[i]) { n++; if (!steel.has(plain[i])) assert.fail(`${race}: something else changed color`); }
    assert.ok(n > 5000, race);
  }
});
test('colors belong to one item, need ownership, reset cleanly and survive a reload', () => {
  const s = fresh(); assert.equal(setColors(s, 'jacket-titan', ['#1b1a22']).ok, false); assert.equal(setColors(s, 'acc-sword', ['#1b1a22']).ok, false);
  assert.equal(setColors(s, 'shirt-linen', ['#d83a40', null]).ok, true); assert.equal(setColors(s, 'horns-ram', ['#d83a40']).ok, true);
  const v = validate(JSON.parse(JSON.stringify(s))); assert.deepEqual(v.colors, s.colors); assert.equal(v.equipped.shirt, 'shirt-linen'); assert.equal(v.coins, s.coins);
  setColors(s, 'shirt-linen', []); assert.equal(s.colors['shirt-linen'], undefined);
  assert.deepEqual(cleanColors({ 'shirt-linen': ['red', '#12345', 'url(x)'], __proto__: ['#111111'], nope: ['#111111'], 'back-towel': ['#112233', '#445566'] }), { 'back-towel': ['#112233'] });
});
test('two devices painting different items both keep their paint, and a reset wins too', () => {
  const base = validate(fresh()); setColors(base, 'pants-brown', ['#1b1a22']); const a = validate(structuredClone(base)), b = validate(structuredClone(base));
  setColors(a, 'shirt-linen', ['#d83a40']); setColors(a, 'pants-brown', []); setColors(b, 'shoes-worn', ['#1c7c56']);
  const m = merge(base, a, b); assert.deepEqual(Object.keys(m.colors).sort(), ['shirt-linen', 'shoes-worn']);
});
test('friends see the colors of what is worn and nothing else', () => {
  const s = fresh(); setColors(s, 'shirt-linen', ['#d83a40']); setColors(s, 'horns-ram', ['#d83a40']); s.look.horns = 'none';
  assert.deepEqual(Object.keys(wornColors(s)), ['shirt-linen']); assert.deepEqual(Object.keys(publicProfile(s).colors), ['shirt-linen']);
  assert.deepEqual(cleanPerson({ id: 1, colors: { 'shirt-linen': ['javascript:alert(1)'] } }).colors, {});
});

// ---- exceptional effort
const log = (s, id, now) => { const r = game.complete(s, ACT[id], now); assert.ok(r.ok, id); return r.entry; };
test('an exceptional deed pays a quarter more, once', () => {
  const s = fresh(), e = log(s, 'room', T), coins = s.coins, xp = s.xp, home = s.catXp.home, r = boost(s, e.id, '  the   whole kitchen ', T);
  assert.ok(r.ok); assert.equal(r.coins, Math.max(1, Math.round(e.coins * BOOST.bonus))); assert.equal(s.coins, coins + r.coins); assert.equal(s.xp, xp + r.xp); assert.equal(s.catXp.home, home + r.xp); assert.equal(e.boost.note, 'the whole kitchen');
  assert.equal(boost(s, e.id, '', T).ok, false); assert.equal(s.coins, coins + r.coins); const v = validate(JSON.parse(JSON.stringify(s))); assert.deepEqual(v.history.at(-1).boost, e.boost);
});
test('three boosts a day, one per activity, and none for older or unpaid deeds', () => {
  const s = fresh(), ids = ['room', 'bathroom', 'write', 'craft'], list = ids.map((id, i) => log(s, id, T + i * 6e4)); let ok = 0; for (const e of list) ok += boost(s, e.id, '', T + HOUR).ok; assert.equal(ok, BOOST.perDay); assert.equal(boostState(s, list[3], T + HOUR), 'full');
  const old = fresh(), e = log(old, 'room', T); assert.equal(boost(old, e.id, '', T + DAY).ok, false);
  const two = fresh(), a = game.complete(two, { ...ACT.write, schedule: 'repeat', cooldown: 1, max: 5 }, T).entry; assert.ok(boost(two, a.id, '', T).ok);
  const b = { ...structuredClone(a), id: 'copy', boost: undefined }; two.history.push(b); assert.equal(boostState(two, b, T), 'twin');
});
test('a boost never opens a cooldown and an undo takes it back', () => {
  const s = fresh(), start = [s.coins, s.xp, s.catXp.home], e = log(s, 'room', T); boost(s, e.id, '', T); assert.notEqual(game.status(s, game.findActivity(s, 'room'), T + 6e4).state, 'ready');
  assert.ok(game.undo(s, e.id, T + 6e4).ok); assert.deepEqual([s.coins, s.xp, s.catXp.home], start);
});
test('exercise, food, sleep, spending and screen time never offer a boost', () => {
  const all = [...STARTER_ACTIVITIES, ...CATALOG]; for (const a of all) if (['health', 'self', 'finance'].includes(a.cat)) assert.equal(boostableActivity(a), false, a.id);
  for (const id of ['video-game', 'movie', 'show', 'fun-finish-series', 'fun-boss', 'hike', 'social-online-game', 'social-workout-friend', 'home-groceries', 'fun-theme-park', 'work-shift', 'blood']) if (ACT[id]) assert.equal(boostableActivity(ACT[id]), false, id);
  for (const id of ['room', 'home-closet', 'finish-piece', 'fun-jigsaw']) assert.equal(boostableActivity(ACT[id]), true, id);
  const e = (name, cat = 'home') => ({ aid: 'free-x', name, cat, coins: 10, xp: 10, effort: 'moderate' });
  for (const n of ['Ran a marathon', 'Went running for two hours', 'Skipped dinner', 'Bought new shelves', 'Fasted all day', 'Binge watched a show', 'Stayed up all night working', 'Worked out twice']) assert.equal(boostable(e(n)), false, n);
  for (const n of ['Reorganized the whole garage', 'Deep cleaned behind every appliance', 'Built a bookshelf']) assert.equal(boostable(e(n)), true, n);
  assert.equal(boostable({ ...e('Anything'), coins: 0 }), false); assert.equal(boostable({ ...e('Anything'), effort: 'quick' }), false);
  for (const n of ['Ran errands for my neighbor', 'Spent the afternoon fixing the fence', 'Finished every step of the plan']) assert.equal(boostable(e(n)), true, n);
  assert.ok(new RegExp(BOOST_WORDS, 'i').test('Played video games'));
});
test('two devices cannot mark more than the day allows', () => {
  const base = validate(fresh()); ['room', 'bathroom', 'write', 'craft', 'repair'].forEach((id, i) => log(base, id, T + i * 6e4)); const a = validate(structuredClone(base)), b = validate(structuredClone(base));
  for (const i of [0, 1, 2]) boost(a, a.history[i].id, '', T + HOUR); for (const i of [2, 3, 4]) boost(b, b.history[i].id, '', T + HOUR);
  const m = merge(base, a, b); assert.equal(m.history.filter(e => e.boost).length, 3); assert.equal(m.coins, b.coins); assert.equal(m.xp, b.xp);
});

// ---- weekly pins
test('weekly pins show progress, leave when finished, come back on undo and end with the week', () => {
  const s = fresh(), few = [...STARTER_ACTIVITIES, ...CATALOG].find(a => a.schedule === 'few' && a.max === 2), one = [...STARTER_ACTIVITIES, ...CATALOG].find(a => a.schedule === 'weekly');
  for (const id of [few.id, one.id, 'goal-deeds']) assert.ok(toggleWeeklyPin(s, id, T).ok, id); assert.deepEqual(pinnedWeekly(s, T).map(q => q.id), [few.id, one.id, 'goal-deeds']);
  log(s, few.id, T); assert.equal(weeklyQuest(s, few.id, T).value, 1); assert.ok(pinnedWeekly(s, T).some(q => q.id === few.id));
  log(s, few.id, T + DAY); assert.ok(!pinnedWeekly(s, T + DAY).some(q => q.id === few.id)); const e = log(s, one.id, T + DAY); assert.ok(!pinnedWeekly(s, T + DAY).some(q => q.id === one.id));
  game.undo(s, e.id, T + DAY + 1000); assert.ok(pinnedWeekly(s, T + DAY).some(q => q.id === one.id));
  assert.equal(validate(JSON.parse(JSON.stringify(s))).quests.pins.ids.length, 3); assert.deepEqual(pinnedWeekly(s, T + 7 * DAY), []);
  assert.ok(toggleWeeklyPin(s, one.id, T + 7 * DAY).on); assert.equal(s.quests.pins.ids.length, 1); assert.equal(toggleWeeklyPin(s, 'dishes', T).ok, false); assert.equal(toggleWeeklyPin(s, 'goal-nope', T).ok, false);
});

// ---- collections and friend rewards
test('collection numbers come from the catalog and count each item once', () => {
  const s = fresh(), c = collection(s), pieces = COSMETICS.filter(x => !x.pieces && x.rarity !== 'starter' && !x.retired); assert.equal(c.have, 0); assert.equal(c.groups.reduce((n, g) => n + g.all, 0), pieces.length); assert.equal(c.all, pieces.length - REFERRALS.length - TOGETHER.length); assert.equal(c.rarities.reduce((n, r) => n + r.all, 0), c.all);
  assert.deepEqual(c.groups.filter(g => !g.extra).map(g => g.id), AISLES.filter(a => a.id !== 'costume').map(a => a.id)); const ids = c.groups.flatMap(g => g.items.map(x => x.c.id)); assert.equal(new Set(ids).size, ids.length);
  const hat = pieces.find(x => x.slot === 'hat' && x.price); s.purchased.push(hat.id); s.colors[hat.id] = ['#1b1a22']; assert.equal(collection(s).have, 1);
  const suit = COSMETICS.find(x => x.pieces); s.purchased.push(suit.id); assert.equal(collection(s).have, new Set([hat.id, ...suit.pieces]).size, 'a set counts as its pieces');
});
test('retired and limited items are kept apart and never hold back the percentage', () => {
  const s = fresh(), items = [...COSMETICS, { id: 'old-hat', slot: 'hat', name: 'Old hat', rarity: 'rare', price: 10, level: 1, retired: true }, { id: 'snow-hat', slot: 'hat', name: 'Snow hat', rarity: 'rare', price: 10, level: 1, limited: true }], c = collection(s, items), past = c.groups.find(g => g.id === 'past');
  assert.deepEqual(past.items.map(x => x.c.id), ['snow-hat'], 'a retired item nobody can get any more is not dangled in front of anyone');  assert.equal(c.all, collection(s).all);
});
test('collection titles arrive at 25, 50, 75 and 100 percent', () => {
  const s = fresh(), main = collection(s).groups.filter(g => !g.extra).flatMap(g => g.items.map(x => x.c.id)), buy = main.filter(id => BY_ID[id].price); assert.deepEqual(TITLES.filter(t => t.collect).map(t => t.collect), [25, 50, 75, 100]);
  s.purchased = buy.slice(0, Math.ceil(main.length * .24)); game.grantTitles(s); assert.ok(!s.titles.includes('collect-25')); s.purchased = buy.slice(0, Math.ceil(main.length * .25)); assert.equal(collectedPct(s), 25); assert.ok(game.grantTitles(s).some(t => t.id === 'collect-25'));
  assert.ok(validate(JSON.parse(JSON.stringify(s))).titles.includes('collect-25'));
});
test('friend rewards cannot be bought, and are owned only once claimed', () => {
  assert.deepEqual(REFERRALS.map(r => r.n), [1, 3, 5, 10, 25]); assert.deepEqual([REFERRAL.deeds, REFERRAL.days, REFERRAL.welcome], [5, 3, 100]);
  const s = fresh(); s.coins = 1e6; s.xp = 1e6; for (const r of REFERRALS) { assert.ok(existsSync(new URL(`items/${r.slot}/${r.id}.png`, PIX))); assert.equal(game.buy(s, r.id, T).ok, false); assert.equal(game.owns(s, r.id), false); }
  s.referral.claimed = [1, 25]; assert.ok(game.owns(s, 'friend-dragon')); assert.ok(!game.owns(s, 'friend-cape')); assert.ok(game.grantTitles(s).some(t => t.id === 'referral-25'));
  assert.deepEqual(validate({ ...JSON.parse(JSON.stringify(s)), referral: { claimed: [1, 1, 2, 'x'], welcome: 'yes' } }).referral, { claimed: [1], welcome: false });
});
