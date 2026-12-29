import test from 'node:test';
import assert from 'node:assert/strict';
import { complete, undo, buy, equip, status, levelOf, owns, summarize, freeActivity, weeklyGoals, lookalikes, statOf, statXpAt, everyActivity } from '../js/core/game.js';
import { newSave, parseSave, validate, createStore, cleanActivity } from '../js/core/save.js';
import { EFFORTS, LIMITS, SAVE_KEY } from '../js/data/config.js';
import { STARTER_ACTIVITIES, CATEGORIES } from '../js/data/activities.js';
import { COSMETICS, RARITIES, SLOTS, AISLES } from '../js/data/cosmetics.js';
import { MILESTONES } from '../js/data/config.js';
import { ACHIEVEMENTS, TITLES } from '../js/data/progression.js';
import { shares, publicEvent, publicProfile, sharedEvents } from '../js/social/privacy.js';
import { scene } from '../js/core/art.js';
import { ICONS } from '../js/core/icons.js';

const MIN = 60000, at = (d, h = 9, m = 0) => new Date(2026, 5, d, h, m).getTime(); // 1 June 2026 is a Monday
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
const add = (s, o) => { const a = cleanActivity({ id: 'x' + s.activities.length, cat: 'home', name: 'Test ' + s.activities.length, effort: 'heroic', schedule: 'once', ...o }); s.activities.push(a); return a.id; };
const find = f => STARTER_ACTIVITIES.find(f).id;

test('rewards follow effort, and pay the hero and the stat alike', () => {
  for (const effort in EFFORTS) { const s = newSave(), id = add(s, { effort }), r = complete(s, id, at(1)); assert.equal(r.entry.coins, EFFORTS[effort].coins); assert.equal(s.xp, EFFORTS[effort].xp); assert.equal(s.catXp.home, EFFORTS[effort].xp); assert.equal(s.coins, r.entry.coins + r.entry.bonus); }
});
test('daily pays once and resets at local midnight; weekly resets on Monday', () => {
  const s = newSave(), daily = find(a => a.schedule === 'daily' && a.cat === 'home'), weekly = find(a => a.schedule === 'weekly');
  assert.ok(complete(s, daily, at(1, 23, 59)).ok); const c = s.coins; assert.equal(complete(s, daily, at(1, 23, 59)).ok, false); assert.equal(s.coins, c); assert.ok(complete(s, daily, at(2, 0, 1)).ok);
  assert.ok(complete(s, weekly, at(3)).ok); assert.equal(complete(s, weekly, at(7, 23)).ok, false); assert.ok(complete(s, weekly, at(8, 0, 1)).ok);
});
test('repeatable has a cooldown, then a paid limit that still records', () => {
  const s = newSave(); let t = at(1, 7);
  const { cooldown, max } = s.activities.find(a => a.id === 'water');
  assert.ok(complete(s, 'water', t).paid); assert.equal(complete(s, 'water', t + (cooldown - 1) * MIN).ok, false);
  for (let i = 1; i < max; i++) assert.ok(complete(s, 'water', t += cooldown * MIN).paid);
  const extra = complete(s, 'water', t += cooldown * MIN); assert.equal(extra.ok, true); assert.equal(extra.entry.coins + extra.entry.xp, 0); assert.equal(s.history.length, max + 1);
});
test('each category stops paying at its daily limit, other categories do not', () => {
  const s = newSave(); let last; for (let i = 0; i < 20; i++) last = complete(s, add(s, {}), at(1));
  assert.equal(last.paid, false); assert.equal(s.history.length, 20); assert.ok(s.catXp.home <= CATEGORIES.home.dailyCoins + 20);
  assert.ok(complete(s, add(s, { cat: 'health' }), at(1)).paid); assert.ok(complete(s, add(s, {}), at(2)).paid);
});
test('a free check-in pays at once, and never twice with the quest it matches', () => {
  const s = newSave(), known = freeActivity(s, 'washed the dishes', 'home', 'easy'); assert.equal(known.activity.id, 'dishes');
  assert.ok(complete(s, known.activity, at(1), { again: true }).paid); assert.equal(status(s, s.activities.find(a => a.id === 'dishes'), at(1, 9, 5)).state, 'done');
  assert.equal(complete(s, known.activity, at(1, 9, 5), { again: true }).entry.coins, 0);
  const own = freeActivity(s, 'Untangled the fairy lights', 'home', 'moderate'); assert.equal(own.known, false); const r = complete(s, own.activity, at(1), { again: true }); assert.equal(r.entry.coins, 10); assert.equal(s.history.at(-1).name, 'Untangled the fairy lights');
});
test('undo puts everything back, but not once the coins are spent', () => {
  const s = newSave(), before = structuredClone(s), id = add(s, { effort: 'grand' }); before.activities = structuredClone(s.activities);
  const r = complete(s, id, at(1)); assert.equal(undo(s, r.entry.id, at(1) + LIMITS.undoMs).ok, false); assert.ok(undo(s, r.entry.id, at(1) + MIN).ok); s.goals = {}; assert.deepEqual(s, before);
  s.coins = 0; const q = complete(s, add(s, {}), at(1)); s.coins = 0; assert.equal(undo(s, q.entry.id, at(1)).ok, false);
});
test('shop: balance, level, ownership and earned items', () => {
  const s = newSave(); assert.match(buy(s, 'hat-wool', 1).error, /30 more/); s.coins = 5000; assert.ok(buy(s, 'hat-wool', 1).ok); assert.equal(s.spent, 30); assert.equal(buy(s, 'hat-wool', 1).ok, false);
  assert.match(buy(s, 'hat-dragon', 1).error, /level 10/); assert.equal(buy(s, 'acc-sword', 1).ok, false);
  assert.equal(equip(s, 'hat', 'hat-dragon').ok, false); assert.equal(equip(s, 'shirt', 'hat-wool').ok, false); assert.ok(equip(s, 'hat', 'hat-wool').ok); assert.ok(equip(s, 'hat', null).ok); assert.equal(equip(s, 'shirt', null).ok, false);
});
test('stat levels unlock titles and exclusive items', () => {
  const s = newSave(); s.catXp.home = 1e4; const c = COSMETICS.find(c => c.reward?.stat === 'home'); assert.ok(owns(s, c.id)); complete(s, 'dishes', at(1)); assert.ok(s.titles.length > 1);
});
test('the same deed typed another way shares the cooldown, the limit and the history', () => {
  for (const said of ['post office', 'Post-Office!', 'mailed a package']) {
    const s = newSave(); assert.ok(complete(s, 'work-post-office', at(1)).entry.coins > 0); const { coins, xp } = s, f = freeActivity(s, said, 'home', 'heroic');
    assert.equal(complete(s, f.activity, at(1, 9, 5), { again: true }).entry.coins, 0, said); assert.deepEqual([s.coins, s.xp], [coins, xp], said);
    const t = newSave(); assert.ok(complete(t, freeActivity(t, said, 'home', 'heroic').activity, at(1), { again: true }).paid); assert.notEqual(status(t, everyActivity(t).find(a => a.id === 'work-post-office'), at(1, 9, 5)).state, 'ready', said);
  }
});
test('near misses are suggested, and different deeds are left alone', () => {
  const s = newSave(); assert.ok(lookalikes(s, 'post ofice').some(a => a.id === 'work-post-office'));
  for (const said of ['Untangled the fairy lights', 'Painted a tiny goblin', 'Taught the parrot to swear']) { assert.equal(freeActivity(s, said, 'creative', 'easy').known, false, said); assert.deepEqual(lookalikes(s, said), [], said); }
});
test('every stat has ten titles up to level 100, all different, rarer as they go', () => {
  const order = Object.keys(RARITIES), names = TITLES.filter(t => !t.retired).map(t => t.name); assert.equal(new Set(names).size, names.length);
  for (const stat in CATEGORIES) { const l = TITLES.filter(t => t.stat === stat && !t.retired); assert.deepEqual(l.map(t => t.level), [5, 10, 20, 30, 40, 50, 60, 75, 90, 100]); assert.deepEqual(l.map(t => t.rarity), MILESTONES.map(m => m[1])); assert.ok(l.every((t, i) => !i || order.indexOf(t.rarity) >= order.indexOf(l[i - 1].rarity)));
    const top = COSMETICS.filter(c => c.reward?.stat === stat && c.reward.level === 100); assert.deepEqual(top.map(c => [c.rarity, c.price]), [['mythic', 0]], stat); }
});
test('mastery takes a very long time, and earlier levels cost what they did before', () => {
  let was = 0; for (let l = 1; l < 14; l++) { was += 20 + 10 * (l - 1); assert.equal(statXpAt(l + 1), was, 'level ' + (l + 1)); }
  const most = CATEGORIES.home.dailyCoins; assert.ok(statXpAt(100) / most > 365, `${Math.round(statXpAt(100) / most)} full days`); assert.equal(statOf(statXpAt(100)).level, 100); assert.equal(statOf(9e6).level, 100);
});
test('titles from the short ladder are kept and still wearable', () => {
  const s = validate({ ...newSave(), catXp: { ...newSave().catXp, home: 1100 }, titles: ['newcomer', 'home-1', 'home-4'], title: 'home-4' }); assert.equal(s.title, 'home-4'); for (const t of ['home-1', 'home-4']) assert.ok(s.titles.includes(t)); assert.equal(s.catXp.home, 1100);
});
test('days off take nothing away', () => {
  const s = newSave(); complete(s, 'dishes', at(1)); const { coins, xp } = s; complete(s, 'dishes', at(29)); assert.ok(s.coins > coins && s.xp > xp); assert.equal(summarize(s).activeDays, 2); assert.equal(weeklyGoals(s, at(29)).length, 3);
});
test('private things stay private', () => {
  const s = newSave(), a = s.activities.find(a => a.id === 'dishes'), money = s.activities.find(a => a.cat === 'finance'), self = s.activities.find(a => a.cat === 'self');
  assert.deepEqual([shares(s, a), shares(s, money), shares(s, self)], [true, false, false]); s.settings.private = true; assert.equal(shares(s, a), false); s.settings.private = false;
  const own = freeActivity(s, 'Paid 940 to jo@example.com at 5 Elm Street', 'home', 'easy'); const r = complete(s, own.activity, at(1), { shared: true, again: true }); assert.ok(r.paid);
  assert.equal(publicEvent(r.entry).name, null); assert.doesNotMatch(JSON.stringify([publicProfile(s), sharedEvents(s)]), /940|Elm|example/); assert.equal(publicProfile(s).coins, undefined);
});
test('save survives a round trip, and bad saves are refused or cleaned', () => {
  const s = newSave(); s.coins = 100; complete(s, 'dishes', at(1)); buy(s, 'hat-straw', at(1)); equip(s, 'hat', 'hat-straw'); assert.deepEqual(parseSave(JSON.stringify(s)), s);
  assert.throws(() => parseSave('{nope')); assert.throws(() => validate([])); assert.throws(() => validate({ app: 'other' })); assert.throws(() => validate({ ...newSave(), version: 99 }), /newer/); assert.throws(() => validate({ ...newSave(), coins: -5 }), /coins/);
  const c = validate({ ...newSave(), purchased: ['hat-wool', 'fake', 'acc-sword'], equipped: { hat: 'hat-dragon', shirt: 'constructor', costume: '__proto__' }, activities: [{ id: '"><img>', cat: 'home', name: 'x', effort: 'easy' }, { id: 'ok', cat: '__proto__', name: 'x', effort: 'easy' }] });
  assert.deepEqual(c.purchased, ['hat-wool']); assert.equal(c.equipped.hat, null); assert.equal(c.equipped.shirt, 'shirt-linen'); assert.equal(c.activities.length, 0);
});
test('a first-release save keeps its levels, items and hair', () => {
  const v1 = { app: 'i-r-l', version: 1, createdAt: 1, name: 'Mo', onboarded: true, coins: 10, spent: 100, xp: 600, catXp: { home: 200 }, activities: [], history: [], purchased: ['hair-mane', 'hat-wool'], titles: [], look: { frame: 'feminine', skin: '#f6c7a0' }, equipped: { hair: 'hair-mane', hat: 'hat-wool', shirt: 'shirt-fern', accessory: null, background: 'bg-meadow' } };
  const s = validate(v1); assert.deepEqual([s.coins, s.xp, s.catXp.home, s.look.hair, s.equipped.hat, s.purchased], [130, 300, 100, 'hair-mane', 'hat-wool', ['hat-wool']]); assert.ok(levelOf(300).level > 1);
});
test('two tabs cannot both collect the same daily, and blocked storage still plays', () => {
  const id = find(a => a.schedule === 'daily'), disk = memory(), a = createStore(disk), b = createStore(disk);
  assert.ok(a.change(s => complete(s, id, at(1))).ok); assert.equal(b.change(s => complete(s, id, at(1))).ok, false); assert.equal(b.state.history.length, 1);
  const bad = memory(); bad.setItem(SAVE_KEY, '{broken'); assert.equal(createStore(bad).state.coins, 0); assert.equal(bad.getItem(SAVE_KEY + '.damaged'), '{broken');
  const no = () => { throw new Error(); }, st = createStore({ getItem: no, setItem: no }); st.change(s => complete(s, 'dishes', at(1))); assert.equal(st.state.history.length, 1); assert.equal(st.saved, false);
});
test('catalogue and starter activities are complete and fairly priced', () => {
  assert.equal(new Set(COSMETICS.map(c => c.id)).size, COSMETICS.length); const titles = new Set(TITLES.map(t => t.id)); assert.ok(titles.size >= 40);
  for (const c of COSMETICS) {
    const r = RARITIES[c.rarity].range; assert.ok(c.pieces || SLOTS[c.slot], c.id); assert.ok(AISLES.some(a => a.test(c)), c.id); if (r && !c.reward) assert.ok(c.price >= r[0] && c.price <= r[1], c.id); if (c.reward) assert.equal(c.price, 0);
    if (c.reward?.achievement) assert.ok(ACHIEVEMENTS.some(a => a.id === c.reward.achievement), c.id); if (c.slot === 'background') assert.doesNotMatch(scene(c.id), /undefined|NaN|\[object/, c.id);
  }
  for (const k in CATEGORIES) assert.ok(STARTER_ACTIVITIES.filter(a => a.cat === k).length >= 10, k);
  for (const a of STARTER_ACTIVITIES) { assert.ok(ICONS[a.icon], a.icon); assert.ok(EFFORTS[a.effort]); }
});
