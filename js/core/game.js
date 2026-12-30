// The rules. Pure functions over the save: no page, no storage, time passed in.
import { GRIPPED, NO_GRIP } from '../data/artwork.js';
import { EFFORTS, LIMITS, WEEKLY_GOALS, MONTHLY_GOALS, LEVEL_CURVE, STAT_CURVE } from '../data/config.js';
import { CATEGORIES } from '../data/activities.js';
import { CATALOG, CATALOG_BY_ID } from '../data/catalog.js';
import { ACHIEVEMENTS, TITLES, TITLE } from '../data/progression.js';
import { COSMETICS, BY_ID, SLOTS, DEFAULT_EQUIP } from '../data/cosmetics.js';
import { deedKey, sameAs, similar } from './match.js';
import { dayKey, weekKey, monthOf, duration } from './time.js';
import { spent } from './rhythm.js';
import { limitsAt, sameRule } from './custom.js';
import { addStep, creditFor, stepsFor, climbTiers, dropTiers } from './tiers.js';
import { PATH, PATHS, TIER } from '../data/paths.js';
import { GOODS } from '../data/goods.js';
import { SETS } from '../data/sets.js';
import { COVERED } from '../data/covers.js';
import { collectedPct } from './collection.js';

const climb = ({ base, step, most = Infinity, max = Infinity }) => xp => {
  const need = l => Math.min(most, base + step * (l - 1)); let level = 1;
  while (level < max && xp >= need(level)) xp -= need(level++);
  return level === max ? { level, into: need(level), need: need(level), max: true } : { level, into: xp, need: need(level) };
};
export const levelOf = climb(LEVEL_CURVE);
export const statOf = climb(STAT_CURVE);
// All the XP a stat needs to stand at a level.
export const statXpAt = level => { let sum = 0; for (let l = 1; l < level; l++) sum += Math.min(STAT_CURVE.most, STAT_CURVE.base + STAT_CURVE.step * (l - 1)); return sum; };
const fail = error => ({ ok: false, error });
export const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Everything a player can log: their own list first, then the catalog. An edited catalog activity lives in their list.
export function everyActivity(s) { const mine = new Set(s.activities.map(a => a.id)); return [...s.activities.filter(a => !a.archived), ...CATALOG.filter(a => !mine.has(a.id))]; }
export const findActivity = (s, id) => s.activities.find(a => a.id === id) ?? (Object.hasOwn(CATALOG_BY_ID, id) ? CATALOG_BY_ID[id] : undefined);

// One pass over the history, reused for every activity on screen. Deeds are filed under what they stand for,
// so the same deed logged from Home, Activities or Check In, in any words, shares one cooldown and one daily limit.
export function indexToday(s, now) {
  const day = dayKey(now), coins = {}, byActivity = new Map();
  for (const e of s.history) {
    const key = deedKey(e.aid, e.name);
    for (const k of key === e.aid ? [key] : [key, e.aid]) { if (!byActivity.has(k)) byActivity.set(k, []); byActivity.get(k).push(e); }
    if (e.day === day) coins[e.cat] = (coins[e.cat] ?? 0) + e.coins;
  }
  return { coins, byActivity };
}

// Every deed that counts as this activity, whatever it was called at the time.
export function deedsOf(idx, a) {
  const id = deedKey(a.id, a.name), under = idx.byActivity.get(id) ?? [], own = id === a.id ? [] : idx.byActivity.get(a.id) ?? [];
  return own.length ? [...new Set([...under, ...own])].sort((x, y) => x.t - y.t) : under;
}
// ready | unpaid (records only) | cooldown | done.   by: set when a limit from before an edit is what decides
// coins, xp: what the deed pays if it is logged right now. Every screen shows these two and nothing else. `short` says that is less than usual, because its
// category is nearly full for today. XP is whole for as long as a deed pays any coins, and gone once it pays none.
const HOLDS = ['repeat', 'daily', 'few', 'weekly', 'monthly', 'seasonal', 'yearly', 'once'];
export function status(s, a, now, idx = indexToday(s, now)) {
  const id = deedKey(a.id, a.name), twin = id !== a.id && findActivity(s, id);
  if (twin) { const st = status(s, twin, now, idx); if (st.state !== 'ready') return st; } // the player's own version of a catalog deed obeys both sets of limits
  const mine = deedsOf(idx, a); let st, rank = -1; // when several limits hold it back, the one that lasts longest is the one to tell about
  for (const r of limitsAt(s, a, { t: now, day: dayKey(now), week: weekKey(now) })) {
    const by = { ...a, ...r }, was = standing(by, mine, now, idx), long = was.state === 'ready' ? -1 : r.schedule === 'few' && was.week < r.max ? 1 : HOLDS.indexOf(r.schedule);
    if (!st || long > rank) { st = sameRule(r, a) ? was : { ...was, by }; rank = long; }
  }
  const e = EFFORTS[a.effort]; st.coins = st.xp = 0;
  if (st.state === 'ready') { st.room = roomFor(idx, a.cat); st.coins = Math.min(e.coins, st.room); st.xp = st.coins ? e.xp : 0; st.short = st.coins < e.coins; }
  return st;
}
// Base coins a category can still pay today. Achievements, goals, tiers and Exceptional Effort are not part of this limit.
export const roomFor = (idx, cat) => Math.max(0, CATEGORIES[cat].dailyCoins - (idx.coins[cat] ?? 0));
function standing(a, mine, now, idx) {
  const day = dayKey(now), last = mine.at(-1);
  const today = mine.filter(e => e.day === day).length, week = a.schedule === 'few' ? mine.filter(e => e.week === weekKey(now) && e.coins + e.xp > 0).length : 0;
  if (a.schedule === 'once' && last) return { state: 'done', last, today };
  if (a.schedule !== 'repeat' && today) return { state: 'done', last, today, week };
  // Weekly goes by any deed this week. Rarer deeds go by the ones that paid, so a full day never costs someone their month.
  if (a.schedule === 'weekly' && mine.some(e => e.week === weekKey(now))) return { state: 'done', last, today };
  if (a.schedule !== 'repeat' && a.schedule !== 'daily' && spent(a, mine.filter(e => e.coins + e.xp > 0), { day, week: weekKey(now) })) return { state: 'done', last, today, week };
  if (a.schedule === 'repeat' && last) {
    const wait = last.t + a.cooldown * 60000 - now;
    if (wait > 0 && now >= last.t) return { state: 'cooldown', wait, last, today };
    if (today >= a.max) return { state: 'unpaid', why: 'limit', last, today };
  }
  if (!roomFor(idx, a.cat)) return { state: 'unpaid', why: 'cap', last, today };
  return { state: 'ready', last, today, week };
}

// Everything a deed brought: its own pay, the goals and medals it finished, and an Exceptional Effort bonus.
export const coinsOf = e => e.coins + e.bonus + (e.boost?.coins ?? 0);
const xpOf = e => e.xp + (e.boost?.xp ?? 0);

const LIVE = new Set('concert fun-cinema fun-open-mic fun-busker fun-theater fun-stand-up fun-variety fun-dance-show fun-story-night fun-local-stage fun-sporting-event fun-local-team'.split(' '));
export function summarize(s) {
  const byCat = Object.fromEntries(Object.keys(CATEGORIES).map(c => [c, 0])), days = new Map(), weeks = new Map();
  const kinds = new Set(), months = new Map(); let grand = 0, live = 0;
  for (const e of s.history) {
    byCat[e.cat]++; if (e.effort === 'grand') grand++;
    if (e.cat === 'fun') { const id = deedKey(e.aid, e.name); kinds.add(id); if (LIVE.has(id)) live++; }
    const month = monthOf(e.day), m = months.get(month) ?? { days: new Set(), cats: new Set(), tiers: 0 }; m.days.add(e.day); m.cats.add(e.cat); m.tiers += e.tiers.length; months.set(month, m);
    const d = days.get(e.day) ?? { deeds: 0, coins: 0 }; d.deeds++; d.coins += coinsOf(e); days.set(e.day, d);
    const w = weeks.get(e.week) ?? { deeds: 0, coins: 0, days: new Set(), cats: new Set() };
    w.deeds++; w.coins += coinsOf(e); w.days.add(e.day); w.cats.add(e.cat); weeks.set(e.week, w);
  }
  const best = (m, f) => Math.max(0, ...[...m.values()].map(f));
  return {
    deeds: s.history.length, byCat, days, weeks, months, grand, funKinds: kinds.size, live, tiers: Object.keys(s.tiers).length, paths: PATHS.filter(p => p.tiers.every(t => s.tiers[t.key])).length, bought: s.purchased.filter(id => BY_ID[id]).length, activeDays: days.size,
    bestDay: best(days, d => d.deeds), bestDayCoins: best(days, d => d.coins),
    bestWeek: best(weeks, w => w.deeds), bestWeekDays: best(weeks, w => w.days.size), bestWeekCats: best(weeks, w => w.cats.size),
  };
}

export function weeklyGoals(s, now, sum = summarize(s)) {
  const key = weekKey(now), w = sum.weeks.get(key);
  const v = { deeds: w?.deeds ?? 0, days: w?.days.size ?? 0, cats: w?.cats.size ?? 0 };
  return WEEKLY_GOALS.map(g => ({ ...g, value: v[g.id], done: !!s.goals[key]?.includes(g.id) }));
}

// The month's goals. They are kept beside the weekly ones, under the first day of the month.
export const monthKey = now => monthOf(dayKey(now)) + '-01';
export function monthlyGoals(s, now, sum = summarize(s)) {
  const key = monthKey(now), m = sum.months.get(monthOf(key)), v = { 'm-days': m?.days.size ?? 0, 'm-cats': m?.cats.size ?? 0, 'm-tiers': m?.tiers ?? 0 };
  return MONTHLY_GOALS.map(g => ({ ...g, value: v[g.id], done: !!s.goals[key]?.includes(g.id) }));
}

export const statLevel = (s, cat) => statOf(s.catXp[cat]).level;
// One rule for every unlock, used by titles and by cosmetic rewards.
export const unlocked = (s, need) => need.own ? owns(s, need.own) : need.tiers ? Object.keys(s.tiers).length >= need.tiers : need.set ? !!SETS[need.set]?.pieces.every(id => owns(s, id)) : need.referral ? s.referral.claimed.includes(need.referral) : need.together ? s.fellowship.wins >= need.together : need.collect ? collectedPct(s) >= need.collect : need.journey ? (s.journeys[need.journey]?.length ?? 0) >= need.day && !(need.before && s.journeys[need.journey][need.day - 1].t >= need.before) : need.achievement ? !!s.achievements[need.achievement] : need.stat ? statLevel(s, need.stat) >= need.level : levelOf(s.xp).level >= need.level;
export function grantTitles(s) {
  const got = TITLES.filter(t => !t.retired && !s.titles.includes(t.id) && unlocked(s, t));
  s.titles.push(...got.map(t => t.id));
  return got;
}
export const titleOf = s => TITLE[s.title ?? s.titles.at(-1)].name;

export function award(s, now) {
  const sum = summarize(s), ach = ACHIEVEMENTS.filter(a => !s.achievements[a.id] && a.value(sum) >= a.target);
  for (const a of ach) { s.achievements[a.id] = now; s.coins += a.coins; }
  return ach;
}

const EARNED = COSMETICS.filter(c => c.reward), EARNED_GOODS = Object.values(GOODS).filter(c => c.reward);
// Reduces "Washed the dishes" and "Wash dishes" to the same words, so one deed is one deed.
const FILLER = new Set('a an the my our some of for to with at in on and i did do does done go goes going went take takes took taking had have get got make made'.split(' '));
const words = name => [...new Set(name.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N} ]/gu, '').split(/ +/).filter(w => w && !FILLER.has(w)).map(w => w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w.replace(/s$/, '')))].sort();
export const hash = str => { let a = 5381, b = 52711; for (const ch of str) { a = Math.imul(a, 33) ^ ch.codePointAt(0); b = Math.imul(b, 31) ^ ch.codePointAt(0); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const wordCache = new Map(); // the catalog is long, and this runs on every key press
export const wordsOf = name => { let w = wordCache.get(name); if (!w) { if (wordCache.size > 3000) wordCache.clear(); wordCache.set(name, w = words(name)); } return w; };
// A free check-in. If it describes an activity the game already knows, it becomes that activity,
// so a quest and a check-in can never both pay for the same deed.
export function freeActivity(s, typed, cat, effort) {
  const name = typed.trim().replace(/\s+/g, ' ').slice(0, LIMITS.nameLength), key = wordsOf(name).join(' ') || name.toLowerCase(), all = everyActivity(s);
  const known = all.find(a => wordsOf(a.name).join(' ') === key) ?? findActivity(s, sameAs(name))
    ?? s.activities.find(a => a.id === 'free-' + hash(key) || (a.archived && wordsOf(a.name).join(' ') === key)); // a task that was renamed or archived is still that task
  if (known) return { activity: known, known: true };
  return { known: false, activity: { id: 'free-' + hash(key), cat, name, flavor: '', icon: CATEGORIES[cat].icon, effort, schedule: effort === 'grand' ? 'once' : 'repeat', cooldown: LIMITS.freeCooldown, max: LIMITS.freePerDay, pinned: false, private: false, loose: true } }; // loose: not in the player's own list
}
// Activities a typed deed might be: close, but not certain. The player decides.
export const lookalikes = (s, typed, max = 3) => similar(typed, [...everyActivity(s).filter(a => a.schedule !== 'once' || !s.history.some(e => e.aid === a.id)), ...recentFree(s, 20)], max);

// The category whose known activities share the most words with what was typed.
export function guessCategory(s, name) {
  const said = new Set(wordsOf(name)), score = {};
  for (const a of everyActivity(s)) for (const w of wordsOf(a.name)) if (said.has(w)) score[a.cat] = (score[a.cat] ?? 0) + 1;
  for (const c in CATEGORIES) if (said.has(CATEGORIES[c].name.toLowerCase()) || said.has(CATEGORIES[c].stat.toLowerCase())) score[c] = (score[c] ?? 0) + 2;
  return Object.keys(score).sort((a, b) => score[b] - score[a])[0] ?? null;
}
// Custom check-ins the player made lately, ready to log again.
export function recentFree(s, max = 4) {
  const seen = new Map();
  for (let i = s.history.length - 1; i >= 0 && seen.size < max; i--) { const e = s.history[i]; if (e.aid.startsWith('free-') && !seen.has(e.aid)) { const { activity, known } = freeActivity(s, e.name, e.cat, e.effort); if (!known && e.effort !== 'grand') seen.set(e.aid, activity); } }
  return [...seen.values()];
}

// A deed logged seconds ago is taken for a slip of the finger. Used by the rule below and by the screens, so no button offers what the rule refuses.
export const justLogged = (st, now) => !!st.last && now - st.last.t >= 0 && now - st.last.t < LIMITS.againMs;

// `what` is an activity id, or an activity from freeActivity().
// again: record it even though it has already paid, without a reward.
// used: base coins this category is known to have paid today outside this history. Only a merge of two devices needs it.
// on: paths whose own card was pressed, so this deed is a step on them. It still pays its base reward only when it is due.
export function complete(s, what, now, { shared = false, again = false, on = [], used = 0 } = {}) {
  const a = typeof what === 'string' ? findActivity(s, what) : what;
  if (!a) return fail('That activity no longer exists.');
  const st = status(s, a, now), day = dayKey(now), week = weekKey(now), steps = stepsFor(s, a, { day, week }, on), pressed = steps.some(t => on.includes(TIER[t.key].path.id));
  if (on.length && !pressed) return fail('You already took a step on this path today.');
  if (a.schedule === 'once' && st.state === 'done') return fail('You have already completed this goal.');
  if (again && !pressed && justLogged(st, now)) return fail('You logged that a moment ago.');
  if (!again && !pressed && st.state === 'done') return fail('Already completed.');
  if (!again && !pressed && st.state === 'cooldown') return fail(`Rewards for this return in ${duration(st.wait)}.`);
  // The last deed before a category is full pays only the coins that are left. Its XP stays whole: the limit is about coins.
  const coins = st.state !== 'ready' ? 0 : used ? Math.max(0, Math.min(st.coins, st.room - used)) : st.coins, paid = coins > 0, xp = paid ? st.xp : 0;
  const before = levelOf(s.xp).level, statBefore = statOf(s.catXp[a.cat]).level;
  const entry = { id: newId(), aid: a.id, name: a.name, cat: a.cat, effort: a.effort, t: now, day, week, coins, xp, bonus: 0, ach: [], goals: [], titles: [], steps: [], tiers: [], shared };
  const locked = EARNED.filter(c => !owns(s, c.id)), kept = EARNED_GOODS.filter(c => !owns(s, c.id));
  s.history.push(entry);
  s.coins += coins; s.xp += xp; s.catXp[a.cat] += xp;
  const tiers = climbTiers(s, entry, steps, now), sum = summarize(s), month = monthKey(now);
  const goals = weeklyGoals(s, now, sum).filter(g => !g.done && g.value >= g.target), months = monthlyGoals(s, now, sum).filter(g => !g.done && g.value >= g.target);
  for (const g of goals) { (s.goals[week] ??= []).push(g.id); s.coins += g.coins; }
  for (const g of months) { (s.goals[month] ??= []).push(g.id); s.coins += g.coins; }
  goals.push(...months);
  const ach = award(s, now), titles = grantTitles(s), items = locked.filter(c => owns(s, c.id)), goods = kept.filter(c => owns(s, c.id));
  entry.titles = titles.map(t => t.id);
  entry.goals = goals.map(g => g.id); entry.ach = ach.map(x => x.id);
  entry.bonus = [...goals, ...ach].reduce((n, x) => n + x.coins, 0) + tiers.reduce((n, t) => n + t.prize, 0);
  const level = levelOf(s.xp).level, stat = statOf(s.catXp[a.cat]).level;
  return { ok: true, entry, paid, goals, ach, titles, items, goods, tiers, steps, levelUp: level > before ? level : 0, statUp: stat > statBefore ? stat : 0, short: paid && st.short };
}

// Counts a deed that was already logged today as today's step on a path. The deed is not logged again and does not pay again.
// Only a tier that this step finishes brings its own prize, once, like it always does.
export function creditPath(s, entryId, pathId, now) {
  const p = PATH[pathId], e = s.history.find(x => x.id === entryId), day = dayKey(now), o = p && creditFor(s, p, day);
  if (!o || !e || e.day !== day || !p.any.includes(deedKey(e.aid, e.name))) return fail('That step is already counted.');
  const before = levelOf(s.xp).level, was = statOf(s.catXp[p.cat]).level, locked = EARNED.filter(c => !owns(s, c.id)), kept = EARNED_GOODS.filter(c => !owns(s, c.id));
  const tiers = addStep(s, e, o.tier, now), ach = award(s, now), titles = grantTitles(s), extra = [...ach.map(x => x.coins), ...tiers.map(t => t.prize)].reduce((n, x) => n + x, 0);
  e.ach.push(...ach.map(x => x.id)); e.titles.push(...titles.map(t => t.id)); e.bonus += extra;
  const level = levelOf(s.xp).level, stat = statOf(s.catXp[p.cat]).level;
  return { ok: true, entry: e, path: p, paid: false, coins: extra, goals: [], ach, titles, items: locked.filter(c => owns(s, c.id)), goods: kept.filter(c => owns(s, c.id)), tiers, steps: [o.tier], levelUp: level > before ? level : 0, statUp: stat > was ? stat : 0 };
}

// Everything an entry brought except its coins, which undo() and a merge handle in their own way.
export function takeBack(s, e) {
  s.xp = Math.max(0, s.xp - xpOf(e)); s.catXp[e.cat] = Math.max(0, s.catXp[e.cat] - xpOf(e)); dropTiers(s, e);
  for (const id of e.ach) delete s.achievements[id];
  for (const key of [e.week, monthOf(e.day) + '-01']) if (s.goals[key]) s.goals[key] = s.goals[key].filter(g => !e.goals.includes(g));
  s.titles = s.titles.filter(t => !e.titles.includes(t));
}
export const undoable = (s, now) => { const e = s.history.at(-1); return e && now - e.t >= 0 && now - e.t < LIMITS.undoMs ? e : null; };
export function undo(s, entryId, now) {
  const e = undoable(s, now);
  if (!e || e.id !== entryId) return fail('Only your latest activity can be undone, within 10 minutes.');
  if (s.coins < coinsOf(e)) return fail('You have already spent those coins.');
  s.history.pop();
  s.coins -= coinsOf(e); takeBack(s, e);
  if (!s.titles.includes(s.title)) s.title = null;
  s.privacy.picks = s.privacy.picks.filter(id => s.achievements[id]);
  for (const slot in SLOTS) if (s.equipped[slot] && !owns(s, s.equipped[slot])) s.equipped[slot] = DEFAULT_EQUIP[slot];
  return { ok: true, entry: e };
}

// A set and its pieces share ownership: the set brings every piece, and every piece together makes the set.
const SET_OF = Object.fromEntries(COSMETICS.flatMap(c => (c.pieces ?? []).map(id => [id, c.id])));
export function owns(s, id) {
  const c = BY_ID[id] ?? (Object.hasOwn(GOODS, id) ? GOODS[id] : null);
  if (!c) return false;
  if (c.reward) return unlocked(s, c.reward);
  return c.price === 0 || s.purchased.includes(id) || s.purchased.includes(SET_OF[id]) || !!c.pieces?.every(p => s.purchased.includes(p));
}
// Pieces already owned come off the price of a set.
export const priceOf = (s, c) => Math.max(0, c.price - (c.pieces ?? []).reduce((n, id) => n + (owns(s, id) ? BY_ID[id].price : 0), 0));
// A scene is not on show while the hero stands in a Stronghold room on Home, so it can be chosen again.
export const wearing = (s, c) => c.slot === 'background' && s.stronghold?.home ? false : c.pieces ? c.pieces.every(id => s.equipped[BY_ID[id].slot] === id) : s.equipped[c.slot] === c.id;
export function buy(s, id, now) {
  const c = BY_ID[id] ?? (Object.hasOwn(GOODS, id) ? GOODS[id] : null);
  if (!c) return fail('That item does not exist.');
  if (owns(s, id)) return fail('You already own this.');
  if (c.reward) return fail('This item is earned, not sold.');
  if (c.needs && !owns(s, c.needs)) return fail(`${GOODS[c.needs].name} comes first.`);
  if (levelOf(s.xp).level < c.level) return fail(`Reach level ${c.level} to buy this.`);
  const price = priceOf(s, c);
  if (s.coins < price) return fail(`You need ${price - s.coins} more coins.`);
  s.coins -= price; s.spent += price; s.purchased.push(id); s.bought[id] = now;
  const ach = award(s, now); return { ok: true, item: c, ach, titles: grantTitles(s) };
}
// Changes one slot. Nothing else the player wears is touched.
export function equip(s, slot, id) {
  if (!SLOTS[slot]) return fail('Unknown slot.');
  if (id === null) { if (SLOTS[slot].required) return fail('Something has to go there.'); }
  else if (BY_ID[id]?.slot !== slot || !owns(s, id)) return fail('You do not own that yet.');
  s.equipped[slot] = id;
  return { ok: true };
}
// Puts on an item, or every piece of a set.
export function wear(s, id) {
  const c = BY_ID[id]; if (!c || !owns(s, id)) return fail('You do not own that yet.');
  for (const x of c.pieces ?? [id]) equip(s, BY_ID[x].slot, x);
  return { ok: true };
}
// What a hero would look like with this on.
export const tryOn = (eq, c) => ({ ...eq, ...(c.pieces ? Object.fromEntries(c.pieces.map(id => [BY_ID[id].slot, id])) : { [c.slot]: c.id }) });

// How much of an item the rest of an outfit covers, piece by piece, the biggest cover first. Measured on the artwork: see data/covers.js.
const coversOf = (eq, id) => Object.entries(eq).filter(([slot, x]) => x && x !== DEFAULT_EQUIP[slot] && COVERED[id]?.[x]).map(([slot, x]) => ({ slot, id: x, tenths: COVERED[id][x] })).sort((a, b) => b.tenths - a.tenths);
// What to show when the point is to see this one item: worn, with whatever would cover much of it put aside. Only the picture changes.
const MUCH = 4; // tenths
// Gloves are the exception, both ways: a long sleeve over a glove is how they are worn, so trying on gloves never takes off a top, and the other way around.
const TOPS = ['shirt', 'jacket'], together = (a, b) => a === 'gloves' || (TOPS.includes(a) && b === 'gloves');
export function showOff(eq, c) {
  const worn = tryOn(eq, c), ids = c.pieces ?? [c.id], mine = new Set(ids.map(id => BY_ID[id].slot)), off = [];
  for (const id of ids) for (const over = coversOf(worn, id).filter(x => !mine.has(x.slot) && !together(BY_ID[id].slot, x.slot)); over.reduce((n, x) => n + x.tenths, 0) >= MUCH;) { const x = over.shift(); off.push(x.id); worn[x.slot] = DEFAULT_EQUIP[x.slot]; }
  return { equipped: worn, off, under: c.slot === 'gloves' ? coversOf(worn, c.id).filter(x => TOPS.includes(x.slot) && x.tenths >= MUCH).map(x => x.id) : [] };
}
// What really covers an item that is being worn right now. `all`: nothing of it is left to see. Anything less than most of it is not worth a word.
export function coveredBy(s, c) {
  const grips = c.slot === 'gloves' && GRIPPED.includes(s.equipped.held) && !NO_GRIP.includes(c.id); // the hand that holds something comes in front of the sleeve
  const over = c.pieces || grips ? [] : coversOf(s.equipped, c.id).filter(x => x.tenths >= 7);
  return { by: over.map(x => x.id), all: over.some(x => x.tenths >= 9) };
}

export function saveOutfit(s, name, id = null) {
  const n = name.trim().slice(0, LIMITS.outfitNameLength), old = s.outfits.find(o => o.id === id);
  if (!n) return fail('Give the outfit a name.');
  if (!old && s.outfits.length >= LIMITS.outfits) return fail(`You can keep ${LIMITS.outfits} outfits.`);
  if (old) Object.assign(old, { name: n, equipped: { ...s.equipped } }); else s.outfits.push({ id: newId(), name: n, equipped: { ...s.equipped } });
  return { ok: true };
}
export function wearOutfit(s, id) {
  const o = s.outfits.find(x => x.id === id);
  if (!o) return fail('That outfit is gone.');
  for (const slot in SLOTS) s.equipped[slot] = o.equipped[slot] && owns(s, o.equipped[slot]) ? o.equipped[slot] : DEFAULT_EQUIP[slot];
  return { ok: true, name: o.name };
}
