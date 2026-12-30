// The Quest Journal: due dates, today's focus, and one list per day, week or month drawn from what already exists.
// It never pays anything. A task is completed by the same rules wherever it is shown, so seeing it twice cannot pay twice.
import { LIMITS } from '../data/config.js';
import { deedsOf, findActivity, indexToday, status } from './game.js';
import { deedKey } from './match.js';
import { planOf, planned, questBoard } from './quests.js';
import { okDay } from './more.js';
import { dayKey, monthOf, weekKey } from './time.js';

export const SPANS = ['day', 'week', 'month'];
export const at = day => new Date(day + 'T12:00').getTime(); // noon, so no change of the clocks can move it to another day
export const shift = (day, n) => { const d = new Date(at(day)); d.setDate(d.getDate() + n); return dayKey(d); };
export function step(span, day, n) {
  if (span !== 'month') return shift(day, span === 'week' ? 7 * n : n);
  const d = new Date(at(day)), first = new Date(d.getFullYear(), d.getMonth() + n, 1, 12), last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return dayKey(first.setDate(Math.min(d.getDate(), last)));
}
const inSpan = { day: (d, day) => d === day, week: (d, day) => weekKey(at(d)) === weekKey(at(day)), month: (d, day) => monthOf(d) === monthOf(day) };
export const within = (span, d, day) => inSpan[span](d, day);

export function setDue(s, id, day, now) {
  const a = findActivity(s, id); if (!a || a.archived) return { ok: false, error: 'That activity no longer exists.' };
  if (!day) { delete s.journal.due[id]; return { ok: true }; }
  if (!okDay(day)) return { ok: false, error: 'That is not a date.' };
  if (day < dayKey(now)) return { ok: false, error: 'Pick today or a later day.' };
  if (!s.journal.due[id] && Object.keys(s.journal.due).length >= LIMITS.due) { const old = Object.keys(s.journal.due).find(k => met(s, k, indexToday(s, now))); if (!old) return { ok: false, error: `You can keep ${LIMITS.due} due dates at a time.` }; delete s.journal.due[old]; }
  // The same day again changes nothing while it waits. Once it was met, asking for that day again is a new date.
  s.journal.due[id] = { day, set: dueOf(s, id, now) === day ? s.journal.due[id].set : now }; return { ok: true };
}
// The deed that met a due date: the first one logged after it was set. Undo that deed and the date is open again.
export const met = (s, id, idx) => { const d = s.journal.due[id], a = d && findActivity(s, id); return a ? deedsOf(idx, a).find(e => e.t >= d.set) : undefined; };
// The due date a task still waits for, or nothing. A date that was met is history.
export const dueOf = (s, id, now, idx = indexToday(s, now)) => s.journal.due[id] && !met(s, id, idx) ? s.journal.due[id].day : '';
// Every due date that still waits, soonest first. A day that went by is not a failure: the task simply keeps waiting.
export const dueList = (s, now, idx = indexToday(s, now)) => Object.entries(s.journal.due).map(([id, d]) => ({ id, day: d.day, a: findActivity(s, id) })).filter(x => x.a && !x.a.archived && !met(s, x.id, idx)).sort((x, y) => x.day < y.day ? -1 : 1);

const RESTING = ['done', 'cooldown'];
// What asks for attention today: overdue or due today, and possible right now. Only this counts on the badge. A date in the future can wait until it comes.
export const urgent = (s, now, idx = indexToday(s, now)) => dueList(s, now, idx).filter(x => x.day <= dayKey(now) && !RESTING.includes(status(s, x.a, now, idx).state));

// Today's priorities: up to three tasks of the player's choice, shown on Home until midnight. They are the same tasks as everywhere else and pay what they always pay.
export const focusIds = (s, now) => s.journal.focus.day === dayKey(now) ? s.journal.focus.ids.filter(id => findActivity(s, id)) : [];
export function toggleFocus(s, id, now) {
  const ids = focusIds(s, now), on = !ids.includes(id); if (on && !findActivity(s, id)) return { ok: false, error: 'That activity no longer exists.' };
  if (on && ids.length >= LIMITS.focus) return { ok: false, error: `Three is plenty for one day. Take one out first.` };
  s.journal.focus = { day: dayKey(now), ids: on ? [...ids, id] : ids.filter(x => x !== id) }; return { ok: true, on };
}
// Puts another task in the place of one, without losing the order.
export function replaceFocus(s, from, to, now) {
  const ids = focusIds(s, now), i = ids.indexOf(from); if (i < 0) return toggleFocus(s, to, now);
  if (!findActivity(s, to)) return { ok: false, error: 'That activity no longer exists.' }; if (ids.includes(to)) return { ok: false, error: 'That one is already on your list.' };
  s.journal.focus = { day: dayKey(now), ids: ids.map(x => x === from ? to : x) }; return { ok: true };
}
// What was chosen on an earlier day and not done since, to bring back with one tap.
export function leftFocus(s, now, idx = indexToday(s, now)) {
  const f = s.journal.focus; if (!f.day || f.day >= dayKey(now)) return [];
  return f.ids.filter(id => { const a = findActivity(s, id); return a && !a.archived && !deedsOf(idx, a).some(e => e.day >= f.day) && status(s, a, now, idx).state === 'ready'; });
}
export const bringBack = (s, now) => { const ids = leftFocus(s, now); if (!ids.length) return { ok: false, error: 'There is nothing left from before.' }; s.journal.focus = { day: dayKey(now), ids }; return { ok: true }; };
export function focus(s, now, idx = indexToday(s, now)) {
  const today = dayKey(now); return focusIds(s, now).map(id => { const a = findActivity(s, id); return { a, st: status(s, a, now, idx), done: deedsOf(idx, a).some(e => e.day === today) }; });
}

// What is open and what was done in one day, week or month. Each task is listed once, whichever reasons it has to be there,
// and one that was done in that time and cannot be done again yet is only among what was done.
export function agenda(s, span, day, now, { favorites = false } = {}) {
  const idx = indexToday(s, now), today = dayKey(now), current = within(span, today, day), done = s.history.filter(e => within(span, e.day, day)).reverse(), seen = new Set(), open = [];
  const add = (a, why, due) => { const k = deedKey(a.id, a.name); if (seen.has(k)) return; seen.add(k); const st = status(s, a, now, idx); if (!(RESTING.includes(st.state) && did(a))) open.push({ a, why, due, st, when: why !== 'due' ? '' : due < today ? 'over' : due === today ? 'today' : 'soon' }); }, did = a => deedsOf(idx, a).some(e => within(span, e.day, day));
  const due = dueList(s, now, idx); for (const d of due) if (within(span, d.day, day) || (current && d.day < today)) add(d.a, 'due', d.day);
  if (current) {
    const kind = { day: 'daily', week: 'weekly', month: 'monthly' }[span], dates = Object.fromEntries(due.map(d => [d.id, d.day]));
    for (const q of planned(s, kind, now, idx)) if (!q.done) add(q.a, 'pin', dates[q.a.id]);
    for (const q of questBoard(s, now, idx)[kind]) if (!did(q.a)) add(q.a, 'idea', dates[q.a.id]);
    if (span === 'day' && favorites) for (const id of s.favorites) { const a = findActivity(s, id); if (a && !a.archived && !did(a)) add(a, 'fav', dates[id]); }
  }
  return { open, done, current, past: !current && day < today, idx };
}
export const FILTERS = { cat: '', state: 'all', due: 'any', pinned: false, fav: false };
export function filtered(s, list, f, now) {
  const today = dayKey(now), week = weekKey(now), pin = a => !!a && !!planOf(s, a, now), fav = id => s.favorites.includes(id), when = { any: () => true, dated: d => !!d, today: d => !!d && d <= today, week: d => !!d && (d <= today || weekKey(at(d)) === week), none: d => !d }[f.due] ?? (() => true);
  return {
    open: f.state === 'done' ? [] : list.open.filter(x => (!f.cat || x.a.cat === f.cat) && when(x.due) && (!f.pinned || pin(x.a)) && (!f.fav || fav(x.a.id))),
    done: f.state === 'open' ? [] : list.done.filter(e => (!f.cat || e.cat === f.cat) && when(s.journal.due[e.aid]?.set <= e.t ? s.journal.due[e.aid].day : '') && (!f.pinned || pin(findActivity(s, e.aid))) && (!f.fav || fav(e.aid))),
  };
}
// Days of a month in whole weeks, Monday first, with what happened and what is due on each.
export function calendar(s, span, day, now) {
  const d = new Date(at(day)), first = span === 'month' ? weekKey(new Date(d.getFullYear(), d.getMonth(), 1, 12)) : weekKey(at(day)), out = [], count = {}, due = {};
  for (const e of s.history) count[e.day] = (count[e.day] ?? 0) + 1; for (const x of dueList(s, now)) due[x.day] = (due[x.day] ?? 0) + 1;
  for (let k = first; out.length < 7 || (span === 'month' && monthOf(k) <= monthOf(day)); k = shift(k, 7)) for (let i = 0; i < 7; i++) { const x = shift(k, i); out.push({ day: x, deeds: count[x] ?? 0, due: due[x] ?? 0, out: span === 'month' && monthOf(x) !== monthOf(day) }); }
  return out;
}
// Tasks worth offering as today's focus: what is due, then pinned, then suggested, then favorites.
export const focusChoices = (s, now) => agenda(s, 'day', dayKey(now), now, { favorites: true }).open.concat(agenda(s, 'week', dayKey(now), now).open, agenda(s, 'month', dayKey(now), now).open).filter((x, i, all) => x.st.state !== 'done' && all.findIndex(y => y.a.id === x.a.id) === i);
