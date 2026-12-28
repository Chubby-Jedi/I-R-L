// Picks each day's and each week's suggested quests. Nothing is stored: the same player and the same day always
// give the same list, so a refresh or a second tab cannot reroll it. Suggestions pay what the activity always pays.
import { EFFORTS } from '../data/config.js';
import { CATEGORIES } from '../data/activities.js';
import { everyActivity, status, indexToday } from './game.js';
import { dayKey, weekKey } from './time.js';

const chance = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return ((h >>> 0) + 1) / 4294967297; };
const LIKED = .75; // this much of every list comes from the player's interests, and the rest from anywhere else
export const periodKey = (kind, now) => kind === 'daily' ? 'd' + dayKey(now) : 'w' + weekKey(now);
const fits = { daily: a => a.schedule === 'daily' || a.schedule === 'repeat', weekly: a => a.schedule === 'weekly' };

export function suggested(s, kind, now, idx = indexToday(s, now)) {
  const n = s.quests[kind]; if (!n) return [];
  const key = periodKey(kind, now), skip = new Set([...s.quests.hidden, ...(s.quests.skip[key] ?? [])]);
  const roll = id => chance(`${s.createdAt}|${key}|${id}`), likes = a => s.interests.includes(a.cat);
  const pool = everyActivity(s).filter(a => fits[kind](a) && !a.pinned && !a.private && !a.some && !skip.has(a.id) && a.effort !== 'grand')
    .map(a => ({ a, luck: roll(a.id) })).sort((x, y) => y.luck - x.luck).map(x => x.a);
  // Spread them out: with several interests, or none, no category takes the whole list.
  const most = s.interests.length === 1 ? Math.max(1, n - 1) : Math.max(1, Math.ceil(n / Math.max(2, Math.min(s.interests.length || 3, 3)))), used = {}, out = [];
  const effort = kind === 'daily' ? { heroic: 1 } : {}, tally = {};
  const take = (list, upTo) => { for (const a of list) {
    if (out.length >= upTo) break;
    if (out.includes(a) || (used[a.cat] ?? 0) >= most || (tally[a.effort] ?? 0) >= (effort[a.effort] ?? n)) continue;
    used[a.cat] = (used[a.cat] ?? 0) + 1; tally[a.effort] = (tally[a.effort] ?? 0) + 1; out.push(a);
  } };
  // Interests get their places first, so a run of bad luck cannot crowd them out. A part place, such as the
  // quarter in 2.25, is a full place on that share of days. Then something different, then whatever still fits.
  if (s.interests.length) { take(pool.filter(likes), Math.floor(n * LIKED + roll('places'))); take(pool.filter(a => !likes(a)), n); }
  take(pool, n);
  return out.map(a => ({ a, st: status(s, a, now, idx) }));
}
// Swap one out for the rest of the day or week.
export function skipQuest(s, kind, id, now) {
  const key = periodKey(kind, now), old = s.quests.skip, keep = [periodKey('daily', now), periodKey('weekly', now)];
  s.quests.skip = Object.fromEntries(keep.map(k => [k, old[k] ?? []]).filter(([k, v]) => k === key || v.length));
  if (!s.quests.skip[key].includes(id)) s.quests.skip[key].push(id);
  return { ok: true };
}
export const hideQuest = (s, id, hide = true) => { s.quests.hidden = s.quests.hidden.filter(x => x !== id); if (hide) s.quests.hidden.push(id); return { ok: true }; };
// A pinned activity is on the board every day. Pinning one from the catalog copies it into the player's own list.
export function pinQuest(s, id, pinned) {
  const own = s.activities.find(a => a.id === id); if (own) { own.pinned = pinned; return { ok: true }; }
  const a = everyActivity(s).find(x => x.id === id); if (!a) return { ok: false, error: 'That activity no longer exists.' };
  const { some, ...copy } = a; s.activities.push({ ...copy, pinned }); return { ok: true };
}

// ---- finding things. Every word typed has to match the name, the category or the stat.
export function search(s, text) {
  const words = text.toLowerCase().normalize('NFKD').split(/[^\p{L}\p{N}]+/u).filter(Boolean); if (!words.length) return [];
  const found = [];
  for (const a of everyActivity(s)) {
    const name = a.name.toLowerCase(), parts = name.split(/[^\p{L}\p{N}]+/u), more = `${CATEGORIES[a.cat].name} ${CATEGORIES[a.cat].stat} ${EFFORTS[a.effort].name}`.toLowerCase();
    let score = 0;
    for (const w of words) {
      const stem = w.length > 5 ? w.replace(/(ing|ed|es|s)$/, '') : w;
      const v = parts.includes(w) ? 4 : parts.some(p => p.startsWith(stem)) ? 3 : name.includes(stem) ? 1.5 : more.split(' ').some(p => p.startsWith(w)) ? 1 : 0;
      if (!v) { score = 0; break; } score += v;
    }
    if (score) found.push([score + (s.favorites.includes(a.id) ? 2 : 0) - parts.length * .05, a]);
  }
  return found.sort((x, y) => y[0] - x[0]).map(x => x[1]);
}
// What was done lately, newest first, one of each.
export function recentlyDone(s, max = 12, find = id => undefined) {
  const seen = new Set(), out = [];
  for (let i = s.history.length - 1; i >= 0 && out.length < max; i--) { const id = s.history[i].aid; if (!seen.has(id)) { seen.add(id); const a = find(id); if (a) out.push(a); } }
  return out;
}
export function toggleFavorite(s, id, most) {
  if (s.favorites.includes(id)) { s.favorites = s.favorites.filter(x => x !== id); return { ok: true, on: false }; }
  if (s.favorites.length >= most) return { ok: false, error: `You can keep ${most} favorites.` };
  s.favorites.push(id); return { ok: true, on: true };
}
