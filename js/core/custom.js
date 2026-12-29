// Changing, archiving and deleting activities. History is never touched, and no change makes a deed pay sooner:
// the limits an activity had stay in force until the day, week or month they were earned in is over.
import { paid, samePeriod } from './rhythm.js';

export const ruleOf = ({ schedule, cooldown, max }) => ({ schedule, cooldown, max });
export const sameRule = (x, y) => x.schedule === y.schedule && (x.schedule !== 'repeat' || x.cooldown === y.cooldown) && (!['repeat', 'few'].includes(x.schedule) || x.max === y.max);
// A former limit, with the last deed it paid for. A finished one-time task that starts to repeat pays again from the next day.
// supabase/1-schema.sql decides the same in irl.judge().
const inForce = (r, at) => r.schedule === 'repeat' ? r.day === at.day || Math.abs(at.t - r.t) < r.cooldown * 60000 : r.schedule === 'once' ? r.day === at.day : samePeriod(r.schedule, r, at);
const asLimit = r => ({ ...ruleOf(r), schedule: r.schedule === 'once' ? 'daily' : r.schedule });
// Every limit that decides over a deed at `at` ({ t, day, week }): the one the activity had then, and earlier ones still in force.
// A deed that reaches us late, from another device, is judged by the limit of its own time and not by a later edit.
export function limitsAt(s, a, at) {
  const old = (s.oldRules[a.id] ?? []).toSorted((x, y) => x.t - y.t), then = old.find(r => r.t >= at.t);
  return [then ? ruleOf(then) : ruleOf(a), ...old.filter(r => r.t < at.t && inForce(r, at)).map(asLimit)];
}

const OLD_LIMITS = 6; // remembered for one activity
function remember(s, a) {
  const e = s.history.findLast(e => e.aid === a.id && paid(e)); if (!e) return;
  s.oldRules[a.id] = [...(s.oldRules[a.id] ?? []).filter(r => !sameRule(r, a)), { ...ruleOf(a), t: e.t, day: e.day, week: e.week }].slice(-OLD_LIMITS);
}
// Stores an activity, new or edited.
export function saveActivity(s, next) {
  const i = s.activities.findIndex(a => a.id === next.id); if (i < 0) { s.activities.push(next); return { ok: true }; }
  if (!sameRule(s.activities[i], next)) remember(s, s.activities[i]);
  s.activities[i] = next; return { ok: true };
}
const unlist = (s, id) => { s.favorites = s.favorites.filter(x => x !== id); delete s.quests.plan[id]; s.quests.pins.ids = s.quests.pins.ids.filter(x => x !== id); };
export function archiveActivity(s, id, on = true) {
  const a = s.activities.find(x => x.id === id); if (!a) return { ok: false, error: 'That activity no longer exists.' };
  if (on) { a.archived = true; a.pinned = false; unlist(s, id); } else delete a.archived;
  return { ok: true };
}
export function deleteActivity(s, id, keepsLists = false) {
  const a = s.activities.find(x => x.id === id); if (!a) return { ok: false, error: 'That activity no longer exists.' };
  remember(s, a); s.activities = s.activities.filter(x => x !== a); if (!keepsLists) unlist(s, id);
  return { ok: true };
}
