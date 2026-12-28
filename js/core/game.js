// The rules. Pure functions over the save: no page, no storage, time passed in.
import { EFFORTS, LIMITS, WEEKLY_GOALS, xpForLevel, xpForStat } from '../data/config.js';
import { CATEGORIES } from '../data/activities.js';
import { ACHIEVEMENTS, CLASSES, RANKS } from '../data/progression.js';
import { BY_ID, SLOTS, DEFAULT_EQUIP } from '../data/cosmetics.js';
import { dayKey, weekKey } from './time.js';

const climb = need => xp => { let level = 1; while (xp >= need(level)) xp -= need(level++); return { level, into: xp, need: need(level) }; };
export const levelOf = climb(xpForLevel);
export const statOf = climb(xpForStat);
const fail = error => ({ ok: false, error });
export const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const todayCoins = (s, now) => { const d = dayKey(now); return s.history.reduce((n, e) => n + (e.day === d ? e.coins : 0), 0); };

// ready | unpaid (records only) | cooldown | done
export function status(s, a, now) {
  const mine = s.history.filter(e => e.aid === a.id), day = dayKey(now), last = mine.at(-1);
  const today = mine.filter(e => e.day === day).length;
  if (a.schedule === 'once' && last) return { state: 'done', last, today };
  if (a.schedule === 'daily' && today) return { state: 'done', last, today };
  if (a.schedule === 'weekly' && mine.some(e => e.week === weekKey(now))) return { state: 'done', last, today };
  if (a.schedule === 'repeat' && last) {
    const wait = last.t + a.cooldown * 60000 - now;
    if (wait > 0 && now >= last.t) return { state: 'cooldown', wait, last, today };
    if (today >= a.max) return { state: 'unpaid', why: 'limit', last, today };
  }
  if (todayCoins(s, now) >= LIMITS.dailyCoins) return { state: 'unpaid', why: 'cap', last, today };
  return { state: 'ready', last, today };
}

export function summarize(s) {
  const byCat = Object.fromEntries(Object.keys(CATEGORIES).map(c => [c, 0])), days = new Map(), weeks = new Map();
  let grand = 0;
  for (const e of s.history) {
    byCat[e.cat]++; if (e.effort === 'grand') grand++;
    const d = days.get(e.day) ?? { deeds: 0, coins: 0 }; d.deeds++; d.coins += e.coins + e.bonus; days.set(e.day, d);
    const w = weeks.get(e.week) ?? { deeds: 0, coins: 0, days: new Set(), cats: new Set() };
    w.deeds++; w.coins += e.coins + e.bonus; w.days.add(e.day); w.cats.add(e.cat); weeks.set(e.week, w);
  }
  const best = (m, f) => Math.max(0, ...[...m.values()].map(f));
  return {
    deeds: s.history.length, byCat, days, weeks, grand, bought: s.purchased.length, activeDays: days.size,
    bestDay: best(days, d => d.deeds), bestDayCoins: best(days, d => d.coins),
    bestWeek: best(weeks, w => w.deeds), bestWeekDays: best(weeks, w => w.days.size), bestWeekCats: best(weeks, w => w.cats.size),
  };
}

export function weeklyGoals(s, now, sum = summarize(s)) {
  const key = weekKey(now), w = sum.weeks.get(key);
  const v = { deeds: w?.deeds ?? 0, days: w?.days.size ?? 0, cats: w?.cats.size ?? 0 };
  return WEEKLY_GOALS.map(g => ({ ...g, value: v[g.id], done: !!s.goals[key]?.includes(g.id) }));
}

export function classOf(catXp) {
  const [[a, x], [b, y]] = Object.entries(catXp).sort((p, q) => q[1] - p[1]);
  if (statOf(x).level < 2) return 'wanderer';
  return y * 2 <= x ? a : [a, b].sort().join('+');
}
export const rankOf = level => RANKS.find(([l]) => level >= l)[1];
export const titleOf = s => `${rankOf(levelOf(s.xp).level)} ${CLASSES[s.title ?? s.titles.at(-1)]}`;

function award(s, now) {
  const sum = summarize(s), ach = ACHIEVEMENTS.filter(a => !s.achievements[a.id] && a.value(sum) >= a.target);
  for (const a of ach) { s.achievements[a.id] = now; s.coins += a.coins; }
  return ach;
}

export function complete(s, id, now) {
  const a = s.activities.find(x => x.id === id);
  if (!a) return fail('That activity no longer exists.');
  const st = status(s, a, now);
  if (st.state === 'done') return fail('Already completed.');
  if (st.state === 'cooldown') return fail('Still on cooldown.');
  const paid = st.state === 'ready', { coins, xp } = paid ? EFFORTS[a.effort] : { coins: 0, xp: 0 };
  const before = levelOf(s.xp).level, statBefore = statOf(s.catXp[a.cat]).level;
  const entry = { id: newId(), aid: a.id, name: a.name, cat: a.cat, effort: a.effort, t: now, day: dayKey(now), week: weekKey(now), coins, xp, bonus: 0, ach: [], goals: [], titles: [] };
  s.history.push(entry);
  s.coins += coins; s.xp += xp; s.catXp[a.cat] += xp;
  const goals = weeklyGoals(s, now).filter(g => !g.done && g.value >= g.target);
  for (const g of goals) { (s.goals[entry.week] ??= []).push(g.id); s.coins += g.coins; }
  const ach = award(s, now), cls = classOf(s.catXp), title = !s.titles.includes(cls) ? cls : null;
  if (title) { s.titles.push(title); entry.titles.push(title); }
  entry.goals = goals.map(g => g.id); entry.ach = ach.map(x => x.id);
  entry.bonus = [...goals, ...ach].reduce((n, x) => n + x.coins, 0);
  const level = levelOf(s.xp).level, stat = statOf(s.catXp[a.cat]).level;
  return { ok: true, entry, paid, goals, ach, title, levelUp: level > before ? level : 0, statUp: stat > statBefore ? stat : 0 };
}

export const undoable = (s, now) => { const e = s.history.at(-1); return e && now - e.t >= 0 && now - e.t < LIMITS.undoMs ? e : null; };
export function undo(s, entryId, now) {
  const e = undoable(s, now);
  if (!e || e.id !== entryId) return fail('Only your latest activity can be undone, within 10 minutes.');
  if (s.coins < e.coins + e.bonus) return fail('You have already spent those coins.');
  s.history.pop();
  s.coins -= e.coins + e.bonus; s.xp = Math.max(0, s.xp - e.xp); s.catXp[e.cat] = Math.max(0, s.catXp[e.cat] - e.xp);
  for (const id of e.ach) delete s.achievements[id];
  if (s.goals[e.week]) s.goals[e.week] = s.goals[e.week].filter(g => !e.goals.includes(g));
  s.titles = s.titles.filter(t => !e.titles.includes(t));
  if (!s.titles.includes(s.title)) s.title = null;
  for (const slot in SLOTS) if (s.equipped[slot] && !owns(s, s.equipped[slot])) s.equipped[slot] = DEFAULT_EQUIP[slot];
  return { ok: true, entry: e };
}

export function owns(s, id) {
  const c = BY_ID[id];
  if (!c) return false;
  if (c.reward) return c.reward.level ? levelOf(s.xp).level >= c.reward.level : !!s.achievements[c.reward.achievement];
  return c.price === 0 || s.purchased.includes(id);
}
export function buy(s, id, now) {
  const c = BY_ID[id];
  if (!c) return fail('That item does not exist.');
  if (owns(s, id)) return fail('You already own this.');
  if (c.reward) return fail('This item is earned, not sold.');
  if (levelOf(s.xp).level < c.level) return fail(`Reach level ${c.level} to buy this.`);
  if (s.coins < c.price) return fail(`You need ${c.price - s.coins} more coins.`);
  s.coins -= c.price; s.spent += c.price; s.purchased.push(id);
  return { ok: true, item: c, ach: award(s, now) };
}
export function equip(s, slot, id) {
  if (!SLOTS[slot]) return fail('Unknown slot.');
  if (id === null) { if (SLOTS[slot].required) return fail('Something has to go there.'); }
  else if (BY_ID[id]?.slot !== slot || !owns(s, id)) return fail('You do not own that yet.');
  s.equipped[slot] = id;
  return { ok: true };
}
