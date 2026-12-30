// Progressive quests: where a player stands on each path, and what one check-in does for them.
// Nothing counts down. Finished tiers live in s.tiers, steps are read from the history, so days away cost nothing.
import { PATHS, PATH, TIER } from '../data/paths.js';
import { deedKey } from './match.js';

export const goalOf = (s, p) => p.goal && (s.paths.goals[p.id] ?? p.goal.value);
// The number a tier asks for, worked out from the player's own goal.
export function amount(s, t) {
  const p = t.path ?? TIER[t.key].path, g = goalOf(s, p); if (g === null) return null;
  if (t.less !== undefined) return Math.max(p.goal.min, g - t.less);
  return t.of === undefined ? null : Math.min(g, Math.max(p.goal.min, Math.round(g * t.of / p.goal.step) * p.goal.step));
}
export const tierText = (s, t) => t.text.replace('{n}', amount(s, t)).replace('{d}', t.need);
export const currentTier = (s, p) => p.tiers.find(t => !s.tiers[t.key]) ?? null;

const pathOfStep = key => key.slice(0, key.lastIndexOf('.'));
// Steps by path, read once from the history and shared by everything on screen.
export function indexSteps(s) {
  const map = new Map();
  for (const e of s.history) for (const key of e.steps) { const id = pathOfStep(key); if (!map.has(id)) map.set(id, []); map.get(id).push({ key, e }); }
  return map;
}
// How far along a tier is. Days earlier this week that already meet a weekly tier carry over into it.
export function progressOf(s, t, at, steps = indexSteps(s)) {
  const p = t.path ?? TIER[t.key].path, mine = steps.get(p.id) ?? [], here = mine.filter(x => x.key === t.key);
  if (t.kind === 'times') return new Set(here.map(x => x.e.day)).size;
  const carried = t.strict ? [] : mine.filter(x => x.key !== t.key && x.e.week === at.week && t.by.includes(deedKey(x.e.aid, x.e.name)));
  if (t.kind === 'week') return new Set([...here, ...carried].filter(x => x.e.week === at.week).map(x => x.e.day)).size;
  return new Set([...here, ...carried].map(x => x.e.week)).size;
}
// Everything a card needs. `at` is { day, week }.
export function pathState(s, p, at, steps = indexSteps(s)) {
  const tier = currentTier(s, p), done = p.tiers.filter(t => s.tiers[t.key]).length, last = steps.get(p.id)?.at(-1)?.e;
  if (!tier) return { p, tier: null, done, value: 0, today: last?.day === at.day, last };
  return { p, tier, done, next: p.tiers[tier.n] ?? null, value: Math.min(progressOf(s, tier, at, steps), tier.need - 1), today: last?.day === at.day, last };
}
// The paths this check-in moves. `on` names paths whose own card was pressed. Others move when the deed itself proves their tier.
// One step a day on each path, however often the deed is logged.
export function stepsFor(s, a, at, on = []) {
  const id = deedKey(a.id, a.name), steps = indexSteps(s);
  return PATHS.filter(p => {
    const t = currentTier(s, p); if (!t || !(on.includes(p.id) || t.by.includes(id))) return false;
    return !(steps.get(p.id) ?? []).some(x => x.e.day === at.day);
  }).map(p => currentTier(s, p));
}
// Puts the steps on an entry that is already in the history and returns the tiers it finished.
export function climbTiers(s, entry, tiers, now) {
  entry.steps = tiers.map(t => t.key);
  const steps = indexSteps(s), done = tiers.filter(t => progressOf(s, t, entry, steps) >= t.need).map(t => TIER[t.key]);
  for (const t of done) { s.tiers[t.key] = now; s.coins += t.prize; s.xp += t.prize; s.catXp[t.path.cat] += t.prize; }
  entry.tiers = done.map(t => t.key);
  return done;
}
// Deeds from today that could be a step on a path they have not moved yet. `sure`: the deed is exactly what the tier asks for.
// Otherwise the tier asks for something the deed alone does not say, such as how long the walk was, and only the player can tell.
export function creditFor(s, p, day, steps = indexSteps(s)) {
  const t = currentTier(s, p); if (!t || s.paths.hidden.includes(p.id) || (steps.get(p.id) ?? []).some(x => x.e.day === day)) return null;
  const list = s.history.filter(e => e.day === day && p.any.includes(deedKey(e.aid, e.name))), is = (e, ids) => ids.includes(deedKey(e.aid, e.name));
  const e = list.findLast(e => is(e, t.by)) ?? list.findLast(e => is(e, [t.logs])) ?? (amount(s, t) === null ? null : list.at(-1)); // another kind of walk is still a walk of so many minutes, but it is not a baked cake
  return e ? { p, tier: t, e, sure: is(e, t.by) } : null;
}
// Only for paths the player is really on: pinned to Home, or with a step or a finished tier already.
export function creditOffers(s, day, only = null) {
  const steps = indexSteps(s); return PATHS.filter(p => s.paths.follow.includes(p.id) || steps.has(p.id) || p.tiers.some(t => s.tiers[t.key])).map(p => creditFor(s, p, day, steps)).filter(o => o && (!only || o.e.id === only));
}
// Puts one more step on a deed that is already in the history, and returns the tier it finished.
export function addStep(s, entry, t, now) {
  entry.steps.push(t.key); if (progressOf(s, t, entry) < t.need) return []; const x = TIER[t.key];
  s.tiers[t.key] = now; s.coins += x.prize; s.xp += x.prize; s.catXp[x.path.cat] += x.prize; entry.tiers.push(t.key); return [x];
}
// Gives back what an undone deed had finished.
export function dropTiers(s, entry) {
  for (const key of entry.tiers) if (s.tiers[key]) { const { prize, path } = TIER[key]; delete s.tiers[key]; s.xp = Math.max(0, s.xp - prize); s.catXp[path.cat] = Math.max(0, s.catXp[path.cat] - prize); }
}
export function setGoal(s, id, value) {
  const g = PATH[id]?.goal; if (!g) return { ok: false, error: 'This path has no goal to set.' };
  s.paths.goals[id] = Math.min(g.max, Math.max(g.min, Math.round(value / g.step) * g.step)); return { ok: true };
}
const flip = (list, id, on) => [...list.filter(x => x !== id), ...(on ? [id] : [])];
export function followPath(s, id, on, most) {
  if (!PATH[id]) return { ok: false, error: 'That path does not exist.' };
  if (on && !s.paths.follow.includes(id) && s.paths.follow.length >= most) return { ok: false, error: `You can follow ${most} paths at a time.` };
  s.paths.follow = flip(s.paths.follow, id, on); if (on) s.paths.hidden = flip(s.paths.hidden, id, false); return { ok: true };
}
export function hidePath(s, id, on = true) { if (!PATH[id]) return { ok: false, error: 'That path does not exist.' }; s.paths.hidden = flip(s.paths.hidden, id, on); if (on) s.paths.follow = flip(s.paths.follow, id, false); return { ok: true }; }
