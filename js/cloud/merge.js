// Joins two versions of one player's save that both grew from `base`: `mine` on this device, `theirs` in the cloud.
// The cloud copy is the starting point. New deeds from this device are played onto it by the normal rules, so a daily
// done on two devices pays once. Choices, such as the outfit, come from this device only if they were changed here.
import { complete, coinsOf, creditPath, findActivity, takeBack } from '../core/game.js';
import { boost } from '../core/boost.js';
import { samePeriod, paid } from '../core/rhythm.js';
import { deedKey } from '../core/match.js';
import { validate } from '../core/save.js';

// Text with keys in one fixed order. The database returns object keys in its own order, which means nothing.
export const text = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);
const same = (a, b) => text(a) === text(b);
const CHOICES = ['name', 'onboarded', 'look', 'equipped', 'outfits', 'title', 'interests', 'favorites', 'quests', 'paths', 'settings', 'privacy', 'activities', 'seeded', 'wishes', 'stronghold', 'journal', 'pets', 'plans'];

export function merge(base, mine, theirs) {
  const s = structuredClone(theirs), old = new Set(base.history.map(e => e.id)), have = new Set(s.history.map(e => e.id));
  for (const k of CHOICES) if (!same(mine[k], base[k])) {
    // Lists of things with ids join up, so two new outfits from two devices both survive.
    if (k === 'activities' || k === 'outfits' || k === 'plans') {
      const was = new Map(base[k].map(x => [x.id, x])), now = new Map(mine[k].map(x => [x.id, x]));
      s[k] = s[k].filter(x => !was.has(x.id) || now.has(x.id)).map(x => now.has(x.id) && !same(now.get(x.id), was.get(x.id)) ? now.get(x.id) : x);
      for (const x of mine[k]) if (!was.has(x.id) && !s[k].some(y => y.id === x.id)) s[k].push(x);
    } else s[k] = structuredClone(mine[k]);
  }
  // Colors join up item by item, so a hat painted here and boots painted there both keep their paint.
  for (const id of new Set([...Object.keys(mine.colors), ...Object.keys(base.colors)])) if (!same(mine.colors[id], base.colors[id])) { if (mine.colors[id]) s.colors[id] = structuredClone(mine.colors[id]); else delete s.colors[id]; }
  s.bought = { ...mine.bought, ...s.bought };
  // Limits from before an edit on either device both stay in force.
  for (const [id, list] of Object.entries(mine.oldRules)) for (const r of list) if (!s.oldRules[id]?.some(x => same(x, r))) (s.oldRules[id] ??= []).push(r);
  // A deed undone here is undone there too.
  const left = new Set(mine.history.map(e => e.id));
  for (const e of [...s.history].reverse()) if (old.has(e.id) && !left.has(e.id)) {
    s.history = s.history.filter(x => x.id !== e.id); s.coins = Math.max(0, s.coins - coinsOf(e)); takeBack(s, e);
  }
  const fresh = mine.history.filter(e => !old.has(e.id) && !have.has(e.id)).sort((a, b) => a.t - b.t);
  for (const e of fresh) {
    const a = findActivity(s, e.aid) ?? findActivity(mine, e.aid) ?? { id: e.aid, cat: e.cat, name: e.name, effort: e.effort, schedule: e.effort === 'grand' ? 'once' : 'repeat', cooldown: 60, max: 3 };
    const later = s.history.filter(x => x.t > e.t); s.history = s.history.filter(x => x.t <= e.t); // judged by what had happened by then
    const key = deedKey(e.aid, e.name), rule = findActivity(s, key) ?? a, twins = later.filter(x => deedKey(x.aid, x.name) === key && x.coins + x.xp > 0), repeat = rule.schedule === 'repeat';
    // Deeds from later on that already paid in the same day, week or month.
    const near = twins.filter(x => samePeriod(rule.schedule, x, e)), clash = !repeat && (rule.schedule === 'few' ? near.some(x => x.day === e.day) || near.length + s.history.filter(x => deedKey(x.aid, x.name) === key && paid(x) && x.week === e.week).length >= rule.max : near.length > 0);
    const spent = repeat && (twins.some(x => x.t - e.t < rule.cooldown * 60000) || [...s.history.filter(x => deedKey(x.aid, x.name) === key && x.coins + x.xp > 0), ...twins].filter(x => x.day === e.day).length >= rule.max);
    // A repeat of what another device already did is dropped, unless it was logged as an extra or was a step on a path.
    const extra = !paid(e) || e.steps.length > 0, on = [...new Set(e.steps.map(k => k.slice(0, k.lastIndexOf('.'))))].filter(id => !later.some(x => x.day === e.day && x.steps.some(k => k.startsWith(id + '.'))));
    const r = clash && !extra ? { ok: false } : play(s, { ...a, effort: e.effort }, e, on, repeat || extra, later.reduce((n, x) => n + (x.cat === a.cat && x.day === e.day ? x.coins : 0), 0));
    if (r.ok) Object.assign(r.entry, { id: e.id, name: e.name, day: e.day, week: e.week, ...(paid(e) && !spent && !clash ? {} : strip(s, r.entry)) });
    s.history.push(...later);
  }
  for (const e of s.history) { const m = mine.history.find(x => x.id === e.id), b = base.history.find(x => x.id === e.id); if (m && b && m.shared !== b.shared) e.shared = m.shared; }
  // Exceptional Effort marked here. The rules decide again, so two devices cannot mark more than the day allows.
  // A step added here to a deed both devices know. The rules refuse it when the other device already took that day's step.
  for (const m of mine.history) { const b = base.history.find(x => x.id === m.id); if (b) for (const k of m.steps) if (!b.steps.includes(k)) creditPath(s, m.id, k.slice(0, k.lastIndexOf('.')), m.t); }
  for (const m of mine.history) if (m.boost && !base.history.find(x => x.id === m.id)?.boost) boost(s, m.id, m.boost.note, m.t);
  return validate(s);
}
// The step on a path may already have been taken elsewhere that day. The deed still counts.
function play(s, a, e, on, again, used) { const o = { shared: e.shared, again, used }; const r = on.length ? complete(s, a, e.t, { ...o, on }) : { ok: false }; return r.ok ? r : complete(s, a, e.t, o); }
// Recorded without a reward: this device never paid it, or another device already did.
function strip(s, e) { s.coins -= e.coins; s.xp -= e.xp; s.catXp[e.cat] -= e.xp; return { coins: 0, xp: 0 }; }
