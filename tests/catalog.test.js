// The cosmetic collection, the activity catalog, quests and the login journey.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COLLECTION } from '../js/data/collection.js';
import { COSMETICS, BY_ID, RARITIES } from '../js/data/cosmetics.js';
import { CATALOG, CATALOG_BY_ID, RETIRED } from '../js/data/catalog.js';
import { STARTER_ACTIVITIES, CATEGORIES } from '../js/data/activities.js';
import { JOURNEYS } from '../js/data/journeys.js';
import { EFFORTS, LIMITS, SCHEDULES } from '../js/data/config.js';
import { ICONS } from '../js/core/icons.js';
import { complete, undo, wordsOf, freeActivity, everyActivity, findActivity, owns, buy, equip, status, unlocked } from '../js/core/game.js';
import { suggested, skipQuest, hideQuest, pinQuest, search, recentlyDone, toggleFavorite } from '../js/core/quests.js';
import { claim, journeyStatus } from '../js/core/journey.js';
import { newSave, parseSave, validate, createStore } from '../js/core/save.js';
import { publicEvent } from '../js/social/privacy.js';

const at = (d, h = 9, m = 0) => new Date(2026, 5, d, h, m).getTime(), MIN = 60000;
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const tally = (list, f) => list.reduce((n, x) => (n[f(x)] = (n[f(x)] ?? 0) + 1, n), {});
const J = JOURNEYS[0];

test('200 new cosmetics, with the exact category and rarity counts', () => {
  assert.equal(COLLECTION.length, 200);
  assert.deepEqual(tally(COLLECTION, c => c.slot), { hat: 24, face: 16, neck: 12, shirt: 22, jacket: 24, pants: 24, shoes: 20, gloves: 10, back: 16, held: 12, pet: 8, background: 6, aura: 6 });
  assert.deepEqual(tally(COLLECTION, c => c.rarity), { common: 60, uncommon: 50, rare: 40, epic: 25, legendary: 15, mythic: 10 });
  const names = COSMETICS.map(c => c.name.toLowerCase()), twice = names.filter((n, i) => names.indexOf(n) !== i); assert.deepEqual(twice, ['slate trousers']); // the starter pair, and the Journey reward by the same name
  for (const c of COLLECTION) { assert.ok(c.desc.length > 8, c.id); assert.equal(!!c.reward, c.rarity === 'mythic', c.id); if (!c.reward) assert.ok(c.price >= RARITIES[c.rarity].range[0] && c.price <= RARITIES[c.rarity].range[1], c.id); }
});
test('every new item can be bought or earned, then worn', () => {
  for (const c of COLLECTION) {
    const s = { ...newSave(), coins: 2000, xp: 1e6 };
    if (c.reward) { assert.equal(buy(s, c.id, 1).ok, false, c.id); assert.equal(owns(s, c.id), false); if (c.reward.achievement) s.achievements[c.reward.achievement] = 1; else s.catXp[c.reward.stat] = 1e6; }
    else { assert.ok(buy(s, c.id, 1).ok, c.id); const left = s.coins; assert.equal(s.spent, c.price); assert.equal(buy(s, c.id, 1).ok, false, 'not twice'); assert.deepEqual([s.coins, s.spent], [left, c.price]); }
    assert.ok(equip(s, c.slot, c.id).ok, c.id); assert.equal(validate(structuredClone(s)).equipped[c.slot], c.id);
  }
});

test('at least 45 catalog activities per category, all complete and none a repeat', () => {
  assert.equal(CATALOG.length + RETIRED.length, 566); assert.ok(Object.values(tally(CATALOG, a => a.cat)).every(n => n >= 45)); assert.equal(Object.keys(tally(CATALOG, a => a.cat)).length, Object.keys(CATEGORIES).length);
  const all = [...STARTER_ACTIVITIES, ...CATALOG]; assert.equal(new Set(all.map(a => a.id)).size, all.length); assert.equal(new Set(all.map(a => wordsOf(a.name).join(' '))).size, all.length);
  for (const a of CATALOG) { assert.ok(ICONS[a.icon] && EFFORTS[a.effort] && SCHEDULES[a.schedule] && a.flavor, a.id); assert.ok(a.name.length <= LIMITS.nameLength, a.id); assert.ok(a.effort !== 'grand' || a.schedule === 'once', a.id); }
  for (const k in CATEGORIES) assert.ok(Object.keys(tally(CATALOG.filter(a => a.cat === k), a => a.effort)).length >= 5, k + ' mixes small and large');
});
test('every catalog activity can be logged at once and pays exactly its effort', () => {
  for (const a of CATALOG) { const s = newSave(), r = complete(s, a.id, at(1)); assert.ok(r.ok, a.id); const e = { xp: EFFORTS[a.effort].xp, coins: Math.min(EFFORTS[a.effort].coins, CATEGORIES[a.cat].dailyCoins) }; const up = r.tiers.reduce((n, t) => n + t.prize, 0); assert.deepEqual([r.entry.coins, r.entry.xp, s.xp, s.catXp[a.cat], s.coins], [e.coins, e.xp, e.xp + up, e.xp + up, e.coins + r.entry.bonus], a.id); assert.equal(findActivity(parseSave(JSON.stringify(s)), a.id).name, a.name); }
});
test('catalog cooldowns hold, and typing the same deed does not pay twice', () => {
  const s = newSave(), id = 'health-bike'; complete(s, id, at(1)); const coins = s.coins; assert.equal(complete(s, id, at(1, 10)).ok, false); assert.equal(status(s, CATALOG_BY_ID[id], at(1, 10)).state, 'done');
  const typed = freeActivity(s, 'go for a BIKE ride!', 'home', 'heroic'); assert.ok(typed.known); assert.equal(typed.activity.id, id); assert.equal(complete(s, typed.activity, at(1, 11)).ok, false); assert.equal(s.coins, coins); assert.ok(complete(s, id, at(2)).ok);
  const r = newSave(), rep = 'health-hands'; assert.ok(complete(r, rep, at(1)).ok); assert.equal(complete(r, rep, at(1, 9, 5)).ok, false); assert.ok(complete(r, rep, at(1, 12)).ok); for (let i = 2; i < CATALOG_BY_ID[rep].max; i++) assert.ok(complete(r, rep, at(1, 10 + i * 2, 30)).paid); const paid = r.coins; complete(r, rep, at(1, 23)); assert.equal(r.coins, paid, 'a few times a day and no more');
  const w = newSave(); complete(w, 'home-sheets', at(1)); assert.equal(complete(w, 'home-sheets', at(5)).ok, false); assert.ok(complete(w, 'home-sheets', at(8)).ok);
});
test('undo works on a catalog activity', () => { const s = newSave(); const r = complete(s, 'growth-vocab', at(1)); assert.ok(undo(s, r.entry?.id ?? s.history.at(-1).id, at(1, 9, 1)).ok); assert.deepEqual([s.coins, s.xp, s.history.length], [0, 0, 0]); });

test('search finds by name, category and stem, and favorites and recents are kept', () => {
  const s = newSave(), ids = q => search(s, q).map(a => a.id);
  assert.ok(ids('museum').length && ids('laundry').length); assert.ok(ids('yog').includes('health-yoga')); assert.ok(ids('creativity draw').includes('draw')); assert.deepEqual(ids('zzzz'), []); assert.deepEqual(ids('  '), []);
  for (const a of everyActivity(s)) assert.ok(ids(a.name).includes(a.id), `"${a.name}" is findable by its own name`);
  assert.ok(toggleFavorite(s, 'explore-geocache', LIMITS.favorites).on); complete(s, 'explore-geocache', at(1)); complete(s, 'health-swim', at(1, 10)); complete(s, 'explore-geocache', at(2));
  const back = parseSave(JSON.stringify(s)); assert.deepEqual(back.favorites, ['explore-geocache']); assert.deepEqual(recentlyDone(back, 5, id => findActivity(back, id)).map(a => a.id), ['explore-geocache', 'health-swim']); assert.equal(toggleFavorite(s, 'explore-geocache', 60).on, false);
});
test('quests stay put through the day, change with the calendar, and lean toward interests', () => {
  const s = { ...newSave(at(1)), interests: ['creative', 'explore'] }, ids = (k, t) => suggested(s, k, t).map(x => x.a.id);
  assert.equal(ids('daily', at(1)).length, 3); assert.deepEqual(ids('daily', at(1)), ids('daily', at(1, 23))); assert.notDeepEqual(ids('daily', at(1)), ids('daily', at(2)));
  assert.deepEqual(ids('weekly', at(1)), ids('weekly', at(7))); assert.notDeepEqual(ids('weekly', at(1)), ids('weekly', at(8)));
  let liked = 0, all = 0; const seen = new Set(); for (let d = 1; d <= 60; d++) for (const { a } of suggested(s, 'daily', at(d))) { all++; liked += s.interests.includes(a.cat); seen.add(a.id); assert.ok(!a.private && !a.some && !a.pinned && a.effort !== 'grand', a.id); }
  assert.equal(liked, all, 'only chosen interests'); assert.ok(seen.size > 35, `${seen.size} different quests in 60 days`);
});
test('quests can be swapped, hidden, pinned and turned off', () => {
  const s = newSave(at(1)), ids = (k = 'daily', t = at(1)) => suggested(s, k, t).map(x => x.a.id); const first = ids()[0];
  skipQuest(s, 'daily', first, at(1)); assert.ok(!ids().includes(first)); assert.equal(ids().length, 3); const second = ids()[0]; hideQuest(s, second); for (let d = 1; d < 40; d++) assert.ok(!ids('daily', at(d)).includes(second));
  assert.deepEqual(validate(structuredClone(s)).quests, s.quests); hideQuest(s, second, false); assert.deepEqual(s.quests.hidden, []);
  assert.ok(pinQuest(s, 'health-yoga', true).ok); const back = parseSave(JSON.stringify(s)); assert.ok(back.activities.find(a => a.id === 'health-yoga').pinned); assert.equal(everyActivity(back).filter(a => a.id === 'health-yoga').length, 1, 'pinned, not doubled');
  s.quests.daily = 0; assert.deepEqual(ids(), []);
});
test('sensitive catalog activities never leave the device, even if shared by mistake', () => {
  for (const id of ['health-prescription', 'self-therapy', 'finance-pay-debt']) { const s = newSave(); complete(s, id, at(1), { shared: true }); const e = publicEvent({ ...s.history[0], shared: true }, s); assert.ok(!e || !JSON.stringify(e).includes(CATALOG_BY_ID[id].name) || !CATALOG_BY_ID[id].private, id); }
  for (const a of CATALOG) if (/medication|prescription|therapy|vaccine|dentist/i.test(a.name + a.id)) assert.ok(a.private, a.id);
});

test('the journey holds the 30 rewards, in order and never for sale', () => {
  assert.equal(J.items.length, 30); const want = "Adventurer's Cap|Copper Aviator Glasses|Traveler's Scarf|Emerald Tunic|Wayfarer's Boots|Leather Satchel|Lantern Sprite|Crimson Shorts|Silver Signet Ring|Moonlit Cloak|Scholar's Robe|Starry Top Hat|Moonweave Trousers|Clockwork Owl|Golden Feather Wings|Frostweave Gloves|Black Velvet Jacket|Crystal Wand|Silver Crown|Twilight Garden|Phantom Fox|Sunburst Sunglasses|Royal Cavalier Boots|Celestial Armor|Enchanted Book|Dragonfire Cape|Diamond Circlet|Moonfall Dragon|Inferno's Edge|Eternal Adventurer Crown".split('|');
  assert.deepEqual(J.items.map(c => c.name), want); assert.deepEqual([J.items[28].rarity, J.items[29].rarity], ['legendary', 'mythic']);
  for (const [i, c] of J.items.entries()) { assert.deepEqual(c.reward, { journey: 'adventurer', day: i + 1 }); const s = { ...newSave(), coins: 9999, xp: 1e6 }; assert.equal(buy(s, c.id, 1).ok, false); assert.equal(equip(s, c.slot, c.id).ok, false, 'not before it is claimed'); }
});
test('one claim per day, in order, whether or not the days are consecutive', () => {
  const s = newSave(), days = [1, 2, 3, 9, 30, 31, 400]; // gaps and all
  days.forEach((d, i) => { assert.ok(journeyStatus(s, at(d)).ready); const r = claim(s, at(d)); assert.equal(r.item.id, J.items[i].id); for (const h of [9, 12, 23]) assert.equal(claim(s, at(d, h)).ok, false); assert.equal(journeyStatus(s, at(d, 23)).claimed, i + 1); });
  assert.equal(owns(s, J.items[6].id), true); assert.equal(owns(s, J.items[7].id), false, 'nothing for days away'); assert.equal(claim(s, at(5)).ok, false, 'turning the clock back does not help'); assert.equal(s.coins, 0);
});
test('claiming day 30 completes the collection and nothing repeats', () => {
  const s = newSave(); let last; for (let d = 1; d <= 30; d++) last = claim(s, at(d)); assert.ok(last.complete && last.item.name === 'Eternal Adventurer Crown'); const done = journeyStatus(s, at(31)); assert.deepEqual([done.complete, done.ready, done.claimed, done.next], [true, false, 30, null]); assert.equal(claim(s, at(31)).ok, false); assert.equal(s.journeys.adventurer.length, 30);
  for (const c of J.items) assert.ok(equip(s, c.slot, c.id).ok, c.id); assert.deepEqual(parseSave(JSON.stringify(s)), s);
});
test('two tabs, double clicks and a refresh cannot claim twice', () => {
  const box = memory(), a = createStore(box), b = createStore(box); a.load(); b.load(); a.change(() => ({ ok: true })); b.load();
  assert.ok(a.change(s => claim(s, at(1))).ok); assert.equal(b.change(s => claim(s, at(1))).ok, false); assert.equal(a.change(s => claim(s, at(1))).ok, false); const c = createStore(box); c.load(); assert.equal(c.state.journeys.adventurer.length, 1); assert.equal(c.change(s => claim(s, at(1, 20))).ok, false); assert.ok(b.change(s => claim(s, at(2))).ok); assert.equal(b.state.journeys.adventurer.length, 2);
});
test('older saves gain the new features and lose nothing; forged claims are dropped', () => {
  const old = newSave(1); complete(old, 'water', at(1)); for (const k of ['journeys', 'interests', 'favorites', 'quests']) delete old[k]; Object.assign(old, { coins: 321, xp: 777, purchased: ['hat-wizard'] }); old.equipped.hat = 'hat-wizard';
  const s = validate(structuredClone(old)); assert.deepEqual([s.coins, s.xp, s.purchased, s.equipped.hat, s.history.length], [old.coins, old.xp, ['hat-wizard'], 'hat-wizard', 1]); assert.deepEqual([s.journeys, s.favorites, s.interests, s.quests.daily], [{}, [], [], 3]);
  const bad = newSave(); bad.journeys = { adventurer: [{ day: '2026-06-02', t: 5 }, { day: '2026-06-02', t: 6 }, { day: '2026-06-01', t: 7 }, { day: 'x', t: 1 }, null, { day: '2026-06-03', t: 8 }], nope: [{ day: '2026-06-01', t: 1 }] }; assert.deepEqual(validate(bad).journeys, { adventurer: [{ day: '2026-06-02', t: 5 }, { day: '2026-06-03', t: 8 }] });
  assert.equal(unlocked(newSave(), { journey: 'unknown', day: 1 }), false); assert.ok(BY_ID['journey-inferno']);
});
