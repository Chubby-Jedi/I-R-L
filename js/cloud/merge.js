// Joins two versions of one player's save that both grew from `base`: `mine` on this device, `theirs` in the cloud.
// The cloud copy is the starting point. New deeds from this device are played onto it by the normal rules, so a daily
// done on two devices pays once. Choices, such as the outfit, come from this device only if they were changed here.
import { complete, findActivity } from '../core/game.js';
import { deedKey } from '../core/match.js';
import { validate } from '../core/save.js';

// Text with keys in one fixed order. The database returns object keys in its own order, which means nothing.
export const text = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);
const same = (a, b) => text(a) === text(b);
const CHOICES = ['name', 'onboarded', 'look', 'equipped', 'outfits', 'title', 'interests', 'favorites', 'quests', 'settings', 'privacy', 'activities', 'seeded'];

export function merge(base, mine, theirs) {
  const s = structuredClone(theirs), old = new Set(base.history.map(e => e.id)), have = new Set(s.history.map(e => e.id));
  for (const k of CHOICES) if (!same(mine[k], base[k])) {
    // Lists of things with ids join up, so two new outfits from two devices both survive.
    if (k === 'activities' || k === 'outfits') {
      const was = new Map(base[k].map(x => [x.id, x])), now = new Map(mine[k].map(x => [x.id, x]));
      s[k] = s[k].filter(x => !was.has(x.id) || now.has(x.id)).map(x => now.has(x.id) && !same(now.get(x.id), was.get(x.id)) ? now.get(x.id) : x);
      for (const x of mine[k]) if (!was.has(x.id) && !s[k].some(y => y.id === x.id)) s[k].push(x);
    } else s[k] = structuredClone(mine[k]);
  }
  // A deed undone here is undone there too.
  const left = new Set(mine.history.map(e => e.id));
  for (const e of [...s.history].reverse()) if (old.has(e.id) && !left.has(e.id)) {
    s.history = s.history.filter(x => x.id !== e.id); s.coins = Math.max(0, s.coins - e.coins - e.bonus); s.xp = Math.max(0, s.xp - e.xp); s.catXp[e.cat] = Math.max(0, s.catXp[e.cat] - e.xp);
    for (const id of e.ach) delete s.achievements[id]; if (s.goals[e.week]) s.goals[e.week] = s.goals[e.week].filter(g => !e.goals.includes(g)); s.titles = s.titles.filter(t => !e.titles.includes(t));
  }
  const fresh = mine.history.filter(e => !old.has(e.id) && !have.has(e.id)).sort((a, b) => a.t - b.t);
  for (const e of fresh) {
    const a = findActivity(s, e.aid) ?? findActivity(mine, e.aid) ?? { id: e.aid, cat: e.cat, name: e.name, effort: e.effort, schedule: e.effort === 'grand' ? 'once' : 'repeat', cooldown: 60, max: 3 };
    const later = s.history.filter(x => x.t > e.t); s.history = s.history.filter(x => x.t <= e.t); // judged by what had happened by then
    const key = deedKey(e.aid, e.name), rule = findActivity(s, key) ?? a, twins = later.filter(x => deedKey(x.aid, x.name) === key && x.coins + x.xp > 0), repeat = rule.schedule === 'repeat';
    const clash = !repeat && twins.some(x => rule.schedule === 'once' || (rule.schedule === 'weekly' ? x.week === e.week : x.day === e.day));
    const spent = repeat && (twins.some(x => x.t - e.t < rule.cooldown * 60000) || [...s.history.filter(x => deedKey(x.aid, x.name) === key && x.coins + x.xp > 0), ...twins].filter(x => x.day === e.day).length >= rule.max);
    const r = clash ? { ok: false } : complete(s, { ...a, effort: e.effort }, e.t, { shared: e.shared, again: a.schedule === 'repeat' });
    if (r.ok) Object.assign(r.entry, { id: e.id, name: e.name, day: e.day, week: e.week, ...(e.coins + e.xp && !spent ? {} : strip(s, r.entry)) });
    s.history.push(...later);
  }
  for (const e of s.history) { const m = mine.history.find(x => x.id === e.id), b = base.history.find(x => x.id === e.id); if (m && b && m.shared !== b.shared) e.shared = m.shared; }
  return validate(s);
}
// Recorded without a reward: this device never paid it, or another device already did.
function strip(s, e) { s.coins -= e.coins; s.xp -= e.xp; s.catXp[e.cat] -= e.xp; return { coins: 0, xp: 0 }; }
