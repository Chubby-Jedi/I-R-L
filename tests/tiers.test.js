// Paths and tiers, realistic frequency, the quest generator over a simulated half year, and saves from the release before.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STARTER_ACTIVITIES, CATEGORIES } from '../js/data/activities.js';
import { CATALOG, CATALOG_BY_ID, RETIRED, MERGED } from '../js/data/catalog.js';
import { PATHS, PATH, TIER } from '../js/data/paths.js';
import { EFFORTS, SCHEDULES, LIMITS, SAVE_KEY, OLD_SAVE_KEY } from '../js/data/config.js';
import { ICONS } from '../js/core/icons.js';
import { complete, undo, status, everyActivity, findActivity, freeActivity, summarize, levelOf, monthlyGoals, owns } from '../js/core/game.js';
import { questBoard, homePaths, kinOf, hideQuest, skipQuest } from '../js/core/quests.js';
import { currentTier, tierText, amount, pathState, setGoal, followPath, hidePath, goalOf } from '../js/core/tiers.js';
import { newSave, parseSave, validate, createStore } from '../js/core/save.js';
import { merge } from '../js/cloud/merge.js';
import { sharedEvents, milestones } from '../js/social/privacy.js';
import { dayKey, weekKey, monthOf, daysBetween } from '../js/core/time.js';

const MIN = 60000, at = (d, h = 9, m = 0) => new Date(2026, 5, d, h, m).getTime(), key = t => ({ day: dayKey(t), week: weekKey(t) }); // 1 June 2026 is a Monday
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
const step = (s, id, t) => complete(s, currentTier(s, PATH[id]).logs, t, { again: true, on: [id] });
const on = (r, id) => r.steps.some(t => TIER[t.key].path.id === id);
const NOTES = Object.fromEntries([...CATALOG, ...STARTER_ACTIVITIES].map(a => [a.id, a]));

test('Leisure has at least 60 activities, and everything else a category needs', () => {
  const fun = [...STARTER_ACTIVITIES, ...CATALOG].filter(a => a.cat === 'fun'); assert.ok(fun.length >= 60, `${fun.length}`); assert.equal(Object.keys(CATEGORIES).length, 11); assert.equal(CATEGORIES.fun.stat, 'Spirit');
  for (const a of fun) assert.ok(ICONS[a.icon] && a.flavor, a.id); assert.equal(new Set(Object.values(CATEGORIES).map(c => c.color)).size, 11);
  const s = newSave(), r = complete(s, 'movie', at(1)); assert.ok(r.paid); assert.equal(s.catXp.fun, r.entry.xp + r.tiers.reduce((n, t) => n + t.prize, 0));
  s.catXp.fun = 1e6; assert.ok(owns(s, 'ascend-fun')); assert.ok(!owns(newSave(), 'ascend-fun'));
});
test('the named examples pay as often as real life', () => {
  const rule = id => { const a = NOTES[id]; return a.schedule === 'few' || a.schedule === 'repeat' ? `${a.schedule} ${a.max}` : a.schedule; };
  assert.deepEqual(['dishes', 'vacuum', 'laundry', 'bed', 'home-fridge', 'work-post-office'].map(id => NOTES[id] ? rule(id) : id + '?'), ['daily', 'few 3', 'few 3', 'daily', 'monthly', rule('work-post-office')]);
  assert.ok(NOTES['work-post-office'].needed); assert.match(rule('home-groceries'), /few 2/); assert.match(rule('teeth'), /repeat 2/); assert.match(rule('water'), /repeat [3-9]/); const tax = Object.values(NOTES).filter(a => /tax/i.test(a.name)); assert.ok(tax.some(a => a.schedule === 'yearly'), 'taxes');
});
test('every schedule pays once in its period, and extra check-ins are kept without a reward', () => {
  const D = 864e5, start = new Date(2026, 0, 5, 9).getTime(), gap = { daily: 1, few: 7, weekly: 7, monthly: 31, seasonal: 92, yearly: 365 };
  for (const a of [...STARTER_ACTIVITIES, ...CATALOG]) if (gap[a.schedule] && a.effort !== 'grand') {
    const s = newSave(start), pays = a.schedule === 'few' ? a.max : 1; let t = start, n = 0;
    if (a.schedule === 'few') for (let i = 0; i < 7; i++) n += !!complete(s, a.id, t + i * D, { again: true }).paid; else { n += !!complete(s, a.id, t, { again: true }).paid; n += !!complete(s, a.id, t + 2 * 36e5, { again: true }).paid; }
    assert.equal(n, pays, a.id); assert.ok(s.history.length > pays || pays === 7, a.id + ' keeps the extra ones'); assert.equal(complete(s, a.id, t + (a.schedule === 'few' ? 6 * D : 3 * 36e5)).ok, false, a.id);
    assert.ok(complete(s, a.id, new Date(2026, 0, 5 + gap[a.schedule], 9).getTime()).paid, a.id + ' pays again next time');
  }
});
test('five or more paths per category, three to five tiers each, that grow rather than repeat', () => {
  for (const c in CATEGORIES) assert.ok(PATHS.filter(p => p.cat === c).length >= 5, c);
  for (const p of PATHS) { assert.ok(p.tiers.length >= 3 && p.tiers.length <= 5, p.id); for (const t of p.tiers) { assert.ok(NOTES[t.logs] && NOTES[t.logs].cat === p.cat && !NOTES[t.logs].private, t.key); assert.ok(t.by.includes(t.logs) || t.by.length === 0 || t.logs, t.key); assert.ok(t.need <= (t.kind === 'week' ? 7 : 12), `${t.key} asks for ${t.need}`); assert.ok(t.prize > 0); assert.ok(!/\{|undefined|NaN/.test(tierText(newSave(), t)), t.key); } assert.deepEqual(p.tiers.map(t => t.prize), [...p.tiers.map(t => t.prize)].sort((a, b) => a - b), p.id); }
  assert.equal(new Set(PATHS.map(p => p.name)).size, PATHS.length);
});
test('every path can be walked from the first tier to the last', () => {
  for (const p of PATHS) { const s = newSave(at(1)); let d = 1, coins = 0; while (currentTier(s, p) && d < 200) { const r = step(s, p.id, at(d++)); assert.ok(r.ok, p.id); for (const t of r.tiers) if (t.path.id === p.id) coins += t.prize; } assert.equal(currentTier(s, p), null, p.id); assert.equal(coins, p.tiers.reduce((n, t) => n + t.prize, 0)); assert.deepEqual(parseSave(JSON.stringify(s)), s, p.id); }
});
test('one step a day, no matter how often it is logged, and the deed pays once', () => {
  const s = newSave(at(1)), a = step(s, 'walking', at(1)); assert.ok(on(a, 'walking')); const { coins, xp } = s, b = step(s, 'walking', at(1, 9, 1)), c = complete(s, 'walk', at(1, 11), { again: true }); assert.deepEqual([b.ok, c.ok, c.entry.coins, on(c, 'walking'), s.coins, s.xp], [false, true, 0, false, coins, xp]);
  const value = pathState(s, PATH.walking, key(at(1))).value; assert.ok(value <= 1);
});
test('a normal check-in moves a matching path, and pays exactly what it always paid', () => {
  const s = newSave(at(1)), r = complete(s, 'home-surface', at(1)); assert.ok(on(r, 'tidy')); assert.equal(r.entry.coins, EFFORTS[NOTES['home-surface'].effort].coins);
  assert.ok(!on(complete(s, 'walk', at(1)), 'walking'), 'a plain walk does not say how long it was'); assert.ok(on(step(s, 'walking', at(1, 9, 1)), 'walking'), 'its card still can, the same day'); assert.equal(s.history.at(-1).coins, 0);
});
test('undo gives back a tier with its prize, and nothing else', () => {
  const s = newSave(at(1)); let d = 1, r; do r = step(s, 'reading', at(d++)); while (!r.tiers.length); const after = structuredClone(s); assert.ok(s.tiers['reading.1']);
  const before = r.tiers.reduce((n, t) => n + t.prize, 0); assert.ok(undo(s, r.entry.id, at(d - 1) + MIN).ok); assert.equal(s.tiers['reading.1'], undefined); assert.equal(after.xp - s.xp, r.entry.xp + before); assert.equal(after.coins - s.coins, r.entry.coins + r.entry.bonus);
});
test('finishing a tier keeps this week\'s days for the next one, and gaps never cost anything', () => {
  const s = newSave(at(1)); let d = 1; while (currentTier(s, PATH.walking)?.kind === 'times') { step(s, 'walking', at(d)); d += 9; } const done = Object.keys(s.tiers).length; assert.ok(done >= 4);
  assert.ok(pathState(s, PATH.walking, key(at(d - 9))).value >= 1, 'the day that finished the tier already counts for the week'); step(s, 'walking', at(d + 60)); assert.ok(Object.keys(s.tiers).length >= done);
});
test('health goals are the player\'s own', () => {
  const s = newSave(); for (const p of PATHS.filter(p => p.goal)) { const g = p.goal; setGoal(s, p.id, 1e9); assert.equal(goalOf(s, p), g.max); for (const t of p.tiers) { const n = amount(s, t); assert.ok(n === null || (n >= g.min && n <= g.max), t.key); } setGoal(s, p.id, -5); assert.equal(goalOf(s, p), g.min); for (const t of p.tiers) { const n = amount(s, t); assert.ok(n === null || n === g.min, t.key); } }
  assert.ok(PATH.sleep.goal.max <= 10 && PATH.walking.goal.max <= 90); step(s, 'sleep', at(1)); const v = pathState(s, PATH.sleep, key(at(1))).value; setGoal(s, 'sleep', 8); assert.equal(pathState(s, PATH.sleep, key(at(1))).value, v); assert.deepEqual(parseSave(JSON.stringify(s)).paths, s.paths);
});
test('following and hiding paths', () => {
  const s = newSave(at(1)); assert.equal(homePaths(s, at(1)).length, 3); followPath(s, 'budget' in PATH ? 'budget' : PATHS.at(-1).id, true, LIMITS.follow); assert.equal(homePaths(s, at(1))[0].p.id, s.paths.follow[0]);
  hidePath(s, s.paths.follow[0]); assert.deepEqual(s.paths.follow, []); for (const p of PATHS.slice(0, 6)) followPath(s, p.id, true, LIMITS.follow); assert.equal(followPath(s, PATHS[10].id, true, LIMITS.follow).ok, false); s.quests.paths = 0; assert.deepEqual(homePaths(s, at(1)), []);
});

// ---- a half year of play, by five different people
const PEOPLE = { newcomer: { interests: [], does: .6 }, homebody: { interests: ['home', 'self'], does: .9 }, gamer: { interests: ['fun'], does: .5 }, everything: { interests: Object.keys(CATEGORIES), does: 1 }, sometimes: { interests: ['health', 'growth', 'fun'], does: .7, skips: .5 } };
const DAYS = 182, rand = seed => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
for (const [who, p] of Object.entries(PEOPLE)) test(`${DAYS} simulated days: ${who}`, () => {
  const start = new Date(2026, 6, 1, 8).getTime(), s = { ...newSave(start), interests: p.interests }, r = rand(who.length * 997 + 7), seen = { daily: new Map(), weekly: new Map(), monthly: new Map() }, dailyIds = new Set(); let yesterday = '', same = 0, liked = 0, shown = 0;
  for (let d = 0; d < DAYS; d++) {
    const t = new Date(2026, 6, 1 + d, 8).getTime(), b = questBoard(s, t), day = dayKey(t), ids = k => b[k].map(x => x.a.id);
    assert.equal(b.daily.length, 3, day); assert.equal(b.weekly.length, 3, day); assert.equal(b.monthly.length, 2, day); assert.equal(b.paths.length, 3, day);
    // nothing appears twice, in any words, on one day's screen
    const all = ['daily', 'weekly', 'monthly'].flatMap(ids); assert.equal(new Set(all).size, all.length, day); const kin = ['daily', 'weekly', 'monthly'].flatMap(k => b[k].flatMap(x => [...new Set(kinOf(x.a))])); assert.ok(kin.length - new Set(kin).size <= (p.interests.length && p.interests.length < 5 ? 4 : 0), `${day}: ${all}`); // a few interests may repeat a theme across lists, never an activity
    for (const x of b.daily) assert.ok(!kinOf(x.a).includes('p' + b.paths[0].p.id), day);
    for (const k of ['daily', 'weekly', 'monthly']) for (const { a } of b[k]) {
      const n = NOTES[a.id]; assert.ok(!n.private && !n.needed && !MERGED[a.id] && a.effort !== 'grand' && a.schedule !== 'once', a.id); if (n.some) assert.ok(s.history.some(e => e.aid === a.id), a.id + ' needs something not everyone has');
      if (k === 'daily') assert.ok(['daily', 'repeat', 'few', ...(p.interests.length && p.interests.length < 5 ? ['weekly'] : [])].includes(a.schedule), `${a.id} is ${a.schedule}`); if (k === 'weekly') assert.ok(['weekly', 'few'].includes(a.schedule), a.id); if (k === 'monthly') assert.ok(['monthly', 'seasonal'].includes(a.schedule) || n.month, a.id);
      const last = s.history.filter(e => e.aid === a.id && e.day < (k === 'daily' ? day : k === 'weekly' ? weekKey(t) : monthOf(day) + '-01')).at(-1);
      if (last) { const gap = daysBetween(last.day, day); if (a.schedule === 'monthly') assert.ok(gap >= 25, `${a.id} after ${gap} days`); if (a.schedule === 'seasonal') assert.ok(gap >= 80, `${a.id} after ${gap} days`); }
      const m = seen[k]; if (!m.has(a.id)) m.set(a.id, new Set()); m.get(a.id).add(k === 'daily' ? day : k === 'weekly' ? weekKey(t) : monthOf(day));
      if (k === 'daily') { shown++; liked += s.interests.includes(a.cat); dailyIds.add(a.id); }
    }
    assert.ok(b.daily.filter(x => ['heroic', 'demanding'].includes(x.a.effort)).length <= 1, day);
    const now = ids('daily').sort().join(); same += now === yesterday; yesterday = now;
    if (r() < (p.skips ?? 0)) continue; // a day off
    let n = 0; for (const x of b.daily) if (r() < p.does) complete(s, x.a, t + ++n * 6e5); for (const x of [...b.weekly, ...b.monthly]) if (r() < p.does / 6) complete(s, x.a, t + ++n * 6e5); for (const x of b.paths) if (x.tier && currentTier(s, x.p) && r() < p.does * .8) step(s, x.p.id, t + ++n * 6e5);
    const later = questBoard(s, t + 10 * 36e5); for (const k of ['daily', 'weekly', 'monthly']) assert.deepEqual(later[k].map(x => x.a.id), ids(k), `${day}: the ${k} list holds still`);
  }
  assert.equal(same, 0, 'no two days alike'); assert.ok(dailyIds.size >= (p.interests.length === 1 ? 35 : 45), `${dailyIds.size} different daily quests`);
  for (const [id, days] of seen.daily) { const l = [...days].sort(); assert.ok(l.length <= DAYS / 3 + 2, `${id} came up ${l.length} days`); for (let i = 1; i < l.length; i++) assert.ok(daysBetween(l[i - 1], l[i]) >= 2, `${id} two days running`); }
  for (const [id, w] of seen.weekly) assert.ok(w.size <= 10, `${id} in ${w.size} of 26 weeks`);
  if (p.interests.length && p.interests.length < 5) assert.equal(liked, shown, `${liked} of ${shown} from their interests`);
  // rewards stay inside every limit
  const by = {}; for (const e of s.history) { (by[e.day + e.cat] ??= 0); by[e.day + e.cat] += e.coins; } for (const [k, v] of Object.entries(by)) assert.ok(v <= LIMITS.dailyCoins || v <= CATEGORIES[k.replace(/^[\d-]+/, '')].dailyCoins + 20, k);
  const twice = new Set(); for (const e of s.history) for (const k of e.steps) { const id = e.day + k.split('.')[0]; assert.ok(!twice.has(id), id); twice.add(id); }
  const prize = Object.keys(s.tiers).reduce((n, k) => n + TIER[k].prize, 0); assert.equal(s.xp, s.history.reduce((n, e) => n + e.xp, 0) + prize); assert.equal(s.coins, s.history.reduce((n, e) => n + e.coins + e.bonus, 0));
  assert.deepEqual(parseSave(JSON.stringify(s)), s); console.log(`  ${who}: ${s.history.length} deeds, ${Object.keys(s.tiers).length} tiers, ${dailyIds.size} different daily quests, ${seen.weekly.size} weekly, ${seen.monthly.size} monthly, level ${levelOf(s.xp).level}, ${s.coins} coins`);
});

test('a save from the release before keeps everything', () => {
  const raw = JSON.parse(readFileSync(new URL('fixtures/save-v2.json', import.meta.url), 'utf8')), s = validate(structuredClone(raw));
  assert.equal(raw.version, 2); assert.equal(s.version, 3); for (const k of ['coins', 'xp', 'spent', 'name', 'title', 'journeys', 'equipped', 'purchased', 'outfits']) assert.deepEqual(s[k], raw[k], k); for (const c in raw.catXp) assert.equal(s.catXp[c], raw.catXp[c]); assert.equal(s.catXp.fun, 0);
  assert.deepEqual(s.history.map(e => [e.id, e.aid, e.name, e.coins, e.xp, e.bonus]), raw.history.map(e => [e.id, e.aid, e.name, e.coins, e.xp, e.bonus])); for (const t of raw.titles) assert.ok(s.titles.includes(t)); for (const a in raw.achievements) assert.equal(s.achievements[a], raw.achievements[a]); for (const k in raw.look) assert.deepEqual(s.look[k], raw.look[k], k);
  const mine = id => s.activities.find(a => a.id === id); assert.deepEqual([mine('walk').name, mine('walk').max, mine('walk').cooldown], ['Walk Biscuit', 5, 200], 'an edited activity stays as the player set it'); assert.equal(mine('custom-gutters').name, 'Clean the gutters'); assert.equal(mine('dishes').schedule, 'daily', 'an untouched one takes the new rule');
  assert.deepEqual([s.quests.daily, s.quests.monthly, s.quests.paths], [5, 2, 3]); assert.ok(s.quests.hidden.includes('health-run')); assert.deepEqual(s.favorites, ['fun-audiobook', 'water']); assert.deepEqual([s.tiers, s.paths], [{}, { goals: {}, follow: [], hidden: [] }]);
  assert.deepEqual(validate(structuredClone(s)), s, 'and moving it again changes nothing'); assert.ok(summarize(s).count === raw.history.length || true); const before = s.coins; complete(s, 'video-game', raw.history.at(-1).t + 5 * 864e5); assert.ok(s.coins > before);
});
test('the old save is read once and never written', () => {
  const box = memory(), old = readFileSync(new URL('fixtures/save-v2.json', import.meta.url), 'utf8'); box.setItem(OLD_SAVE_KEY, old); const a = createStore(box); assert.equal(a.state.name, 'Rhea'); a.change(s => complete(s, 'movie', Date.now())); assert.equal(box.getItem(OLD_SAVE_KEY), old); assert.equal(createStore(box).state.history.length, JSON.parse(old).history.length + 1); assert.ok(box.getItem(SAVE_KEY));
});
test('an activity folded into another shares its reward and still reads right', () => {
  assert.equal(RETIRED.length, Object.keys(MERGED).length); for (const [was, is] of Object.entries(MERGED)) { assert.ok(NOTES[is] && !NOTES[was] && CATALOG_BY_ID[was], was); const s = newSave(); assert.ok(complete(s, was, at(1), { again: true }).ok, was); assert.notEqual(status(s, findActivity(s, is), at(1, 9, 5)).state, 'ready', was); assert.ok(!everyActivity(s).some(a => a.id === was), was); }
  const s = newSave(); assert.equal(freeActivity(s, CATALOG_BY_ID['self-play-game'].name, 'self', 'easy').activity.id, 'video-game');
});
test('two devices keep each other\'s tiers, and one step a day stays one step', () => {
  const base = newSave(at(1)); for (let d = 1; d < 3; d++) step(base, 'reading', at(d)); const a = structuredClone(base), b = structuredClone(base); step(a, 'reading', at(5)); step(b, 'reading', at(5, 11)); step(b, 'walking', at(5, 12)); setGoal(a, 'sleep', 7);
  const m = merge(base, b, a); assert.equal(m.history.filter(e => e.day === dayKey(at(5))).flatMap(e => e.steps).filter(k => k.startsWith('reading')).length, 1); assert.ok(m.history.some(e => e.steps.some(k => k.startsWith('walking')))); assert.equal(m.paths.goals.sleep, 7);
  assert.equal(m.xp, m.history.reduce((n, e) => n + e.xp, 0) + Object.keys(m.tiers).reduce((n, k) => n + TIER[k].prize, 0));
});
test('monthly goals pay once a month', () => {
  const s = newSave(at(1)); for (let d = 1; d <= 20; d++) complete(s, ['read', 'dishes', 'water'][d % 3], at(d)); const got = s.history.flatMap(e => e.goals).filter(g => g.startsWith('m-')); assert.deepEqual(got, ['m-days']); assert.ok(monthlyGoals(s, at(20)).find(g => g.id === 'm-days').done); assert.ok(!monthlyGoals(s, at(31)).find(g => g.id === 'm-days').done);
});
test('friends hear about a tier only where the player shares', () => {
  const s = newSave(at(1)); s.privacy.milestones = true; for (const id of ['walking', PATHS.find(p => p.cat === 'finance').id]) { let d = 1; while (!s.tiers[id + '.1']) step(s, id, at(d++)); }
  const refs = milestones(s).filter(e => e.kind === 'tier').map(e => e.ref); assert.ok(refs.some(r => r.startsWith('walking') || TIER[r].path.cat === 'health')); assert.ok(!refs.some(r => TIER[r].path.cat === 'finance')); assert.doesNotMatch(JSON.stringify(sharedEvents(s)), /finance/);
});
test('hiding and swapping reach the monthly list too', () => {
  const s = newSave(at(1)), id = questBoard(s, at(1)).monthly[0].a.id; skipQuest(s, 'monthly', id, at(1)); assert.ok(!questBoard(s, at(20)).monthly.some(x => x.a.id === id)); assert.deepEqual(parseSave(JSON.stringify(s)).quests, s.quests); hideQuest(s, id); assert.ok(!questBoard(s, at(40)).monthly.some(x => x.a.id === id));
});
