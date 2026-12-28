import test from 'node:test';
import assert from 'node:assert/strict';
import { complete, undo, buy, equip, status, levelOf, owns, classOf, todayCoins, summarize } from '../js/core/game.js';
import { newSave, parseSave, validate, createStore, cleanActivity } from '../js/core/save.js';
import { EFFORTS, LIMITS, SAVE_KEY } from '../js/data/config.js';
import { STARTER_ACTIVITIES } from '../js/data/activities.js';
import { COSMETICS, RARITIES, SLOTS, LOOKS, DEFAULT_LOOK, DEFAULT_EQUIP } from '../js/data/cosmetics.js';
import { ACHIEVEMENTS } from '../js/data/progression.js';
import { weekKey, dayKey } from '../js/core/time.js';
import { hero, scene } from '../js/core/art.js';
import { ICONS } from '../js/core/icons.js';

const MIN = 60000, at = (d, h = 9, m = 0) => new Date(2026, 5, d, h, m).getTime(); // 1 June 2026 is a Monday
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
const add = (s, o) => { const a = cleanActivity({ id: 'x' + s.activities.length, cat: 'home', name: 'Test', effort: 'heroic', schedule: 'once', ...o }); s.activities.push(a); return a.id; };

test('rewards match the brief', () => {
  for (const [id, coins] of [['water', 2], ['dishes', 5], ['vacuum', 10], ['read', 15], ['exercise', 20], ['goal', 50]]) {
    const s = newSave(), r = complete(s, id, at(1));
    assert.equal(r.entry.coins, coins); assert.equal(s.coins, coins + r.entry.bonus); assert.equal(s.xp, r.entry.xp);
  }
});
test('daily pays once and resets at local midnight', () => {
  const s = newSave(); assert.ok(complete(s, 'read', at(1, 23, 59)).ok);
  const c = s.coins; assert.equal(complete(s, 'read', at(1, 23, 59)).ok, false); assert.equal(s.coins, c);
  assert.ok(complete(s, 'read', at(2, 0, 1)).ok);
});
test('weekly resets on Monday', () => {
  const s = newSave(); assert.ok(complete(s, 'plan', at(3)).ok);
  assert.equal(complete(s, 'plan', at(7, 23)).ok, false); assert.ok(complete(s, 'plan', at(8, 0, 1)).ok);
  assert.equal(weekKey(at(7)), dayKey(at(1)));
});
test('repeatable has a cooldown, then a paid limit that still records', () => {
  const s = newSave(); let t = at(1, 7);
  assert.ok(complete(s, 'dishes', t).paid); assert.equal(complete(s, 'dishes', t + 119 * MIN).ok, false);
  for (let i = 0; i < 2; i++) assert.ok(complete(s, 'dishes', t += 120 * MIN).paid);
  const extra = complete(s, 'dishes', t += 120 * MIN);
  assert.equal(extra.ok, true); assert.equal(extra.entry.coins, 0); assert.equal(extra.entry.xp, 0); assert.equal(s.history.length, 4);
});
test('one-time goals finish forever and grand effort is always one-time', () => {
  const s = newSave(); assert.ok(complete(s, 'goal', at(1)).ok); assert.equal(status(s, s.activities.find(a => a.id === 'goal'), at(30)).state, 'done');
  assert.equal(cleanActivity({ id: 'a', cat: 'home', name: 'n', effort: 'grand', schedule: 'repeat' }).schedule, 'once');
});
test('daily coin limit stops farming with many custom activities', () => {
  const s = newSave(); let last;
  for (let i = 0; i < 30; i++) last = complete(s, add(s, {}), at(1));
  assert.equal(last.paid, false); assert.ok(todayCoins(s, at(1)) < LIMITS.dailyCoins + 50); assert.equal(s.history.length, 30);
  assert.ok(complete(s, add(s, {}), at(2)).paid);
});
test('undo restores coins, XP, achievements and equipment', () => {
  const s = newSave(), before = structuredClone(s), r = complete(s, 'goal', at(1));
  assert.ok(owns(s, 'acc-sword')); equip(s, 'accessory', 'acc-sword');
  assert.equal(undo(s, r.entry.id, at(1) + LIMITS.undoMs).ok, false);
  assert.ok(undo(s, r.entry.id, at(1) + MIN).ok);
  s.goals = {}; assert.deepEqual(s, before);
});
test('undo is refused once the coins are spent, or for older deeds', () => {
  const s = newSave(); s.coins = 15; const r = complete(s, 'read', at(1)); assert.ok(buy(s, 'hat-wool', at(1)).ok);
  assert.equal(undo(s, r.entry.id, at(1)).ok, false); assert.ok(s.coins >= 0);
  complete(s, 'walk', at(1)); assert.equal(undo(s, r.entry.id, at(1)).ok, false);
});
test('level-ups follow the curve', () => {
  assert.deepEqual(levelOf(59), { level: 1, into: 59, need: 60 }); assert.equal(levelOf(60).level, 2); assert.equal(levelOf(150).level, 3);
  const s = newSave(); s.xp = 59; assert.equal(complete(s, 'water', at(1)).levelUp, 2);
});
test('shop: balance, level, ownership and earned items', () => {
  const s = newSave(); assert.match(buy(s, 'hat-wool', 1).error, /30 more/); assert.equal(s.coins, 0);
  s.coins = 5000; assert.ok(buy(s, 'hat-wool', 1).ok); assert.equal(s.coins, 4970 + 10); assert.equal(buy(s, 'hat-wool', 1).ok, false);
  assert.match(buy(s, 'hat-dragon', 1).error, /level 10/); assert.equal(buy(s, 'acc-sword', 1).ok, false);
  assert.equal(equip(s, 'hat', 'hat-dragon').ok, false); assert.equal(equip(s, 'shirt', 'hat-wool').ok, false);
  assert.ok(equip(s, 'hat', 'hat-wool').ok); assert.ok(equip(s, 'hat', null).ok); assert.equal(equip(s, 'shirt', null).ok, false);
});
test('days off take nothing away', () => {
  const s = newSave(); complete(s, 'read', at(1)); const { coins, xp } = s; complete(s, 'read', at(29));
  assert.ok(s.coins > coins && s.xp > xp); assert.equal(summarize(s).activeDays, 2);
});
test('titles come from the strongest stats', () => {
  const z = { home: 0, health: 0, growth: 0, work: 0, self: 0, social: 0 };
  assert.equal(classOf(z), 'wanderer'); assert.equal(classOf({ ...z, home: 100 }), 'home'); assert.equal(classOf({ ...z, home: 100, growth: 80 }), 'growth+home');
});
test('save survives a round trip', () => {
  const s = newSave(); complete(s, 'goal', at(1)); s.coins += 100; buy(s, 'hat-straw', at(1)); equip(s, 'hat', 'hat-straw');
  assert.deepEqual(parseSave(JSON.stringify(s)), s);
});
test('bad saves are refused or cleaned', () => {
  assert.throws(() => parseSave('{nope')); assert.throws(() => validate([])); assert.throws(() => validate({ app: 'other' }));
  assert.throws(() => validate({ ...newSave(), version: 99 }), /newer/); assert.throws(() => validate({ ...newSave(), coins: -5 }), /coins/); assert.throws(() => validate({ ...newSave(), coins: '9' }));
  const s = validate({ ...newSave(), purchased: ['hat-wool', 'fake', 'acc-sword'], equipped: { hat: 'hat-dragon', shirt: 'constructor' }, activities: [{ id: '"><img>', cat: 'home', name: 'x', effort: 'easy' }, { id: 'ok', cat: '__proto__', name: 'x', effort: 'easy' }], seeded: STARTER_ACTIVITIES.map(a => a.id) });
  assert.deepEqual(s.purchased, ['hat-wool']); assert.equal(s.equipped.hat, null); assert.equal(s.equipped.shirt, 'shirt-linen'); assert.equal(s.activities.length, 0);
});
test('two tabs cannot both collect the same daily', () => {
  const disk = memory(), a = createStore(disk), b = createStore(disk);
  assert.ok(a.change(s => complete(s, 'read', at(1))).ok); assert.equal(b.change(s => complete(s, 'read', at(1))).ok, false); assert.equal(b.state.history.length, 1);
});
test('damaged storage is set aside, and blocked storage still plays', () => {
  const disk = memory(); disk.setItem(SAVE_KEY, '{broken'); assert.equal(createStore(disk).state.coins, 0); assert.equal(disk.getItem(SAVE_KEY + '.damaged'), '{broken');
  const no = () => { throw new Error(); }, st = createStore({ getItem: no, setItem: no }); st.change(s => complete(s, 'read', at(1))); st.change(s => complete(s, 'walk', at(1)));
  assert.equal(st.state.history.length, 2); assert.equal(st.saved, false);
});
test('catalogue is consistent, fairly priced and fully drawn', () => {
  assert.ok(COSMETICS.filter(c => c.price > 0).length >= 25); assert.equal(new Set(COSMETICS.map(c => c.id)).size, COSMETICS.length);
  for (const c of COSMETICS) {
    assert.ok(SLOTS[c.slot]); const r = RARITIES[c.rarity].range;
    if (r) assert.ok(c.price >= r[0] && c.price <= r[1], c.id);
    if (c.reward?.achievement) assert.ok(ACHIEVEMENTS.some(a => a.id === c.reward.achievement), c.id);
    const svg = c.slot === 'background' ? scene(c.id) : hero(DEFAULT_LOOK, { ...DEFAULT_EQUIP, [c.slot]: c.id });
    assert.doesNotMatch(svg, /undefined|NaN|\[object/, c.id);
  }
  for (const face of LOOKS.face) for (const feature of LOOKS.feature) assert.doesNotMatch(hero({ ...DEFAULT_LOOK, face, feature }, DEFAULT_EQUIP), /undefined/);
  for (const a of STARTER_ACTIVITIES) { assert.ok(ICONS[a.icon], a.icon); assert.ok(EFFORTS[a.effort]); }
});
