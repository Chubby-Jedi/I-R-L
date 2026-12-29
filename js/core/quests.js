// Picks each day's, week's and month's suggested quests, and the paths on Home. Nothing is stored: the same player and the same day always
// give the same list, so a refresh or a second tab cannot reroll it. Suggestions pay what the activity always pays.
import { EFFORTS, LIMITS, PINNED_QUESTS } from '../data/config.js';
import { CATEGORIES, STARTER_ACTIVITIES } from '../data/activities.js';
import { CATALOG_BY_ID, MERGED } from '../data/catalog.js';
import { PATHS, PATH, PATHS_OF } from '../data/paths.js';
import { deedsOf, everyActivity, findActivity, status, indexToday, weeklyGoals } from './game.js';
import { indexSteps, pathState, currentTier } from './tiers.js';
import { deedKey } from './match.js';
import { dayKey, weekKey, monthOf, daysBetween } from './time.js';

const chance = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return ((h >>> 0) + 1) / 4294967297; };
// Every period has a number, one higher than the period before.
const dayNumber = day => Math.round(Date.parse(day + 'T12:00Z') / 864e5);
const PERIODS = {
  daily: now => ({ key: 'd' + dayKey(now), start: dayKey(now), n: dayNumber(dayKey(now)) }),
  weekly: now => ({ key: 'w' + weekKey(now), start: weekKey(now), n: Math.floor((dayNumber(weekKey(now)) + 3) / 7) }),
  monthly: now => { const m = monthOf(dayKey(now)); return { key: `m${m}-01`, start: m + '-01', n: Number(m.slice(0, -3)) * 12 + Number(m.slice(-2)) }; },
};
export const periodKey = (kind, now) => PERIODS[kind](now).key;

// The catalog's own notes about an activity. A copy in the player's list does not carry them.
const NOTES = { ...CATALOG_BY_ID, ...Object.fromEntries(STARTER_ACTIVITIES.map(a => [a.id, a])) };
// Which lists an activity belongs on. Something done once a month never turns up as a daily quest.
const fits = {
  daily: a => a.schedule === 'daily' || a.schedule === 'repeat' || (a.schedule === 'few' && a.max > 2),
  weekly: a => a.schedule === 'weekly' || (a.schedule === 'few' && a.max <= 3),
  monthly: a => a.schedule === 'monthly' || a.schedule === 'seasonal' || !!NOTES[a.id]?.month,
};
// Each activity takes turns: it may come up in one period out of so many, so two lists in a row are never alike.
const TURNS = { daily: a => a.schedule === 'weekly' ? 8 : a.schedule === 'few' ? Math.max(3, Math.ceil(7 / a.max) + 1) : 3, weekly: a => a.schedule === 'few' ? 3 : 4, monthly: a => a.schedule === 'seasonal' ? 4 : 3 };
const RENEWS = { weekly: 5, monthly: 25, seasonal: 80, yearly: 330 }; // days before something is worth suggesting again

// Deeds so alike that one list should hold only one of them. Activities on one path count as alike too: see data/paths.js.
const FAMILIES = `
walk explore-scenic-walk health-steps health-walk-lunch social-walk-friend new-route community-walk-instead explore-no-map explore-architecture explore-mural
exercise strength cardio stairs health-yoga health-bike health-swim health-run health-sport health-core health-pushups health-squats health-plank health-jump-rope health-seated-workout health-dance health-mobility stretch health-foam-roll health-wheel hike
water health-no-soda finance-coffee-home
veggies breakfast health-fruit health-protein health-snack health-new-veg health-slow-meal new-food
cook home-lunches packed-lunch finance-leftovers home-meal-prep home-menu recipe creative-bake self-bake-treat creative-plate-art shared-meal growth-cook-technique
room counters home-surface home-sweep home-mop vacuum home-stovetop workspace home-shelves bathroom home-toilet home-tub home-mirrors home-microwave
laundry home-fold home-sheets home-iron
read pages growth-chapter growth-article growth-poem fun-comics fun-audiobook social-bedtime-story growth-history growth-science
podcast fun-listen fun-new-podcast fun-audio-drama fun-radio fun-audiobook
video-game game-level fun-boss fun-co-op fun-side-quest fun-sandbox fun-new-game fun-retro-game social-online-game fun-good-stop
movie show comedy fun-rewatch fun-classic-film fun-foreign-film fun-animation fun-finish-series fun-highlights growth-documentary social-movie-night fun-cinema match fun-watch-party explore-travel-doc
album new-artist fun-new-genre fun-playlist fun-lyrics fun-old-record fun-live-set explore-world-music
puzzle fun-crossword fun-jigsaw fun-riddle fun-solo-cards fun-trivia growth-chess
board-game game-night fun-host-game-night fun-learn-game social-family-game fun-rpg-session
hobby fun-hobby-hour fun-new-hobby-try new-hobby fun-collection fun-juggling fun-magic-trick
sleep wake self-full-sleep self-wind-down self-phone-bed screens self-screen-break break self-nap
meditate self-quiet self-body-scan self-fresh-air sunlight explore-sit-outside nature
journal self-gratitude self-mood self-worry-list self-vision
call message social-call-family social-video-call social-voice-note social-group-chat social-encourage social-reconnect social-ask-how listen compliment thanks kindness social-hug social-small-talk community-thank-worker
today work-priorities plan work-calendar work-reminders growth-study-plan work-month-plan
focus hardest work-start work-no-phone work-two-minute work-project-step delayed assignment
inbox work-email-reply work-tabs work-unsubscribe files work-desktop work-photos
spending accounts finance-week-money finance-expenses budget finance-statement finance-categories
stars explore-moon explore-stargaze explore-sunrise-spot self-sunrise
draw doodle creative-sketchbook creative-practice-drill craft creative-color-study
write creative-short-story creative-poem-write ideas fun-story-night
skill study lesson language growth-vocab growth-typing growth-teach-back growth-summary notes
donate community-clothes-drive community-books-donate community-toys community-little-library
museum explore-gallery-visit explore-historic explore-virtual-tour explore-local-tour creative-gallery`;
const KIN = {}; for (const [i, row] of FAMILIES.trim().split('\n').entries()) for (const id of row.split(' ')) (KIN[id] ??= []).push('f' + i);
export const kinOf = a => { const id = deedKey(a.id, a.name); return [id, ...(KIN[id] ?? []), ...(PATHS_OF[id] ?? []).map(p => 'p' + p.id)]; };

// The paths on Home: the ones the player follows, then the ones under way, then new ones that suit them.
export function homePaths(s, now, steps = indexSteps(s)) {
  const n = s.quests.paths; if (!n) return [];
  const at = { day: dayKey(now), week: weekKey(now) }, month = periodKey('monthly', now), out = [], open = PATHS.filter(p => !s.paths.hidden.includes(p.id) && (currentTier(s, p) || steps.get(p.id)?.at(-1)?.e.day === at.day));
  const add = (list, spread) => { for (const p of list) if (out.length < n && !out.includes(p) && (!spread || !out.some(x => x.cat === p.cat))) out.push(p); };
  add(s.paths.follow.map(id => PATH[id]).filter(p => open.includes(p)), false);
  // Judged by the steps from before today, so the cards hold still while someone is playing.
  const lately = p => steps.get(p.id)?.filter(x => x.e.day < at.day).at(-1)?.e.t ?? 0, luck = p => chance(`${s.createdAt}|${month}|${p.id}`) + (s.interests.includes(p.cat) ? 1 : 0);
  add(open.filter(lately).sort((a, b) => lately(b) - lately(a)), true);
  const fresh = open.filter(p => !lately(p)).sort((a, b) => luck(b) - luck(a)), liked = fresh.filter(p => s.interests.includes(p.cat));
  add(liked, true); add(liked, false); add(fresh, true); add(fresh, false);
  return out.map(p => pathState(s, p, at, steps));
}

// Before this period began: when each deed was last done, and how often it paid this week.
function before(s, start, week) {
  const last = new Map(), paidThisWeek = new Map();
  for (const e of s.history) if (e.day < start) { const id = deedKey(e.aid, e.name); if (!(last.get(id) >= e.day)) last.set(id, e.day); if (e.week === week && e.coins + e.xp > 0) paidThisWeek.set(id, (paidThisWeek.get(id) ?? 0) + 1); }
  return { last, paidThisWeek };
}
function pick(s, kind, now, idx, taken) {
  const n = s.quests[kind]; if (!n) return [];
  const { key, start, n: turn } = PERIODS[kind](now), skip = new Set([...s.quests.hidden, ...(s.quests.skip[key] ?? [])]), { last, paidThisWeek } = before(s, start, weekKey(now));
  const roll = id => chance(`${s.createdAt}|${key}|${id}`), likes = a => s.interests.includes(a.cat);
  const due = a => {
    const id = deedKey(a.id, a.name), done = last.get(id); if (!done) return true;
    if (a.schedule === 'few' && kind === 'daily') return (paidThisWeek.get(id) ?? 0) < a.max && daysBetween(done, start) >= Math.floor(7 / a.max);
    return daysBetween(done, start) >= (RENEWS[a.schedule] ?? 1);
  };
  const turnOf = a => { const t = TURNS[kind](a); return (Math.floor(chance(`${s.createdAt}|turn|${a.id}`) * t) + turn) % t === 0; };
  // Suggestions the player finished stay on the list, whatever they change about their quests afterwards.
  const kept = (s.quests.keep[key] ?? []).map(id => findActivity(s, id)).filter(a => a && !a.archived && didIt(s, a, kind, now, idx)).slice(0, n);
  const planned = new Set(plannedIds(s, now)), able = everyActivity(s).filter(a => {
    const note = NOTES[a.id] ?? a;
    return (fits[kind](a) || (kind === 'daily' && s.interests.length && s.interests.length < 5 && a.schedule === 'weekly')) && !planned.has(a.id) && !a.private && !note.private && !note.needed && (!note.some || last.has(deedKey(a.id, a.name))) && a.effort !== 'grand' && a.schedule !== 'once' && !Object.hasOwn(MERGED, a.id) && !skip.has(a.id) && due(a);
  }).map(a => ({ a, luck: roll(a.id) })).sort((x, y) => y.luck - x.luck).map(x => x.a);
  // With interests chosen, everything comes from them. Spread them out: with several, or none, no category takes the whole list.
  const most = s.interests.length === 1 ? n : Math.max(1, Math.ceil(n / Math.max(2, Math.min(s.interests.length || 3, 3)))), used = {}, out = [...kept], kin = new Set(); for (const a of kept) { used[a.cat] = (used[a.cat] ?? 0) + 1; for (const k of kinOf(a)) kin.add(k); }
  let hard = 0; const heavy = a => a.effort === 'heroic' || a.effort === 'demanding', hardMost = kind === 'daily' ? 1 : Math.ceil(n / 2);
  const take = (list, near = false) => { for (const a of list) {
    if (out.length >= n) break;
    const mine = kinOf(a); if (out.includes(a) || (used[a.cat] ?? 0) >= most || (heavy(a) && hard >= hardMost) || mine.some(k => kin.has(k)) || (near ? taken.has(mine[0]) : mine.some(k => taken.has(k)))) continue;
    used[a.cat] = (used[a.cat] ?? 0) + 1; if (heavy(a)) hard++; for (const k of mine) kin.add(k); out.push(a);
  } };
  // Whose turn it is comes first, then whatever else fits. A few interests hold fewer everyday deeds than eleven do, so a day may
  // also borrow something the player does once a week. A list the interests cannot fill stays short and honest.
  const mine = s.interests.length ? able.filter(likes) : able;
  // One narrow interest can run dry next to its own paths. Then a neighbor of something on another list is better than yesterday's list again.
  const turn1 = mine.filter(turnOf); take(turn1); if (s.interests.length) take(turn1, true); take(mine); if (s.interests.length) take(mine, true);
  for (const a of out) for (const k of kinOf(a)) taken.add(k);
  return out.map(a => ({ a, st: status(s, a, now, idx), quest: kind }));
}
// Every suggested list, made together so that no two of them ask for the same thing. The longest view is chosen first,
// because it has to hold still the longest: the month, then the week, then today around both of them and the paths on Home.
export function questBoard(s, now, idx = indexToday(s, now), steps = indexSteps(s)) {
  const paths = homePaths(s, now, steps), month = new Set(), monthly = pick(s, 'monthly', now, idx, month), week = new Set(month), weekly = pick(s, 'weekly', now, idx, week);
  const day = new Set(week); for (const p of paths) { day.add('p' + p.p.id); for (const id of p.p.any) for (const k of kinOf({ id, name: '' })) day.add(k); }
  for (const id of plannedIds(s, now)) for (const k of kinOf(findActivity(s, id) ?? { id, name: '' })) day.add(k);
  return { paths, daily: pick(s, 'daily', now, idx, day), weekly, monthly };
}
export const suggested = (s, kind, now, idx = indexToday(s, now)) => questBoard(s, now, idx)[kind];
// Swap one out for the rest of the day, week or month.
export function skipQuest(s, kind, id, now) {
  const key = periodKey(kind, now), old = s.quests.skip, keep = Object.keys(PERIODS).map(k => periodKey(k, now));
  s.quests.pins.ids = s.quests.pins.ids.filter(x => x !== id);
  s.quests.skip = Object.fromEntries(keep.map(k => [k, old[k] ?? []]).filter(([k, v]) => k === key || v.length));
  if (!s.quests.skip[key].includes(id)) s.quests.skip[key].push(id);
  return { ok: true };
}
// Did the player do this suggestion in its own day, week or month?
const didIt = (s, a, kind, now, idx) => deedsOf(idx, a).some(within(kind, now));
// Remembers the finished suggestions on screen, so a change of interests or a fresh draw leaves them where they are.
export function keepDone(s, now) {
  const idx = indexToday(s, now), board = questBoard(s, now, idx);
  s.quests.keep = Object.fromEntries(Object.keys(PERIODS).map(kind => { const key = periodKey(kind, now); return [key, [...new Set([...(s.quests.keep[key] ?? []), ...board[kind].map(x => x.a.id)])].filter(id => { const a = findActivity(s, id); return a && didIt(s, a, kind, now, idx); })]; }).filter(([, v]) => v.length));
}
export function setInterests(s, list, now) { keepDone(s, now); s.interests = [...new Set(list)].filter(c => Object.hasOwn(CATEGORIES, c)); return { ok: true }; }
// Draws new suggestions in place of the ones not done yet. Finished ones and pins stay, and every activity keeps its own limits, so there is nothing to farm.
export function redraw(s, kind, now) {
  keepDone(s, now); const key = periodKey(kind, now), idx = indexToday(s, now), shown = questBoard(s, now, idx)[kind].filter(x => !didIt(s, x.a, kind, now, idx)).map(x => x.a.id);
  if (!shown.length) return { ok: false, error: 'There is nothing left to swap here.' };
  const old = s.quests.skip[key] ?? [], put = ids => { const keep = Object.keys(PERIODS).map(k => periodKey(k, now)); s.quests.skip = Object.fromEntries(keep.map(k => [k, k === key ? ids : s.quests.skip[k] ?? []]).filter(([, v]) => v.length)); };
  put([...new Set([...old, ...shown])]);
  // Everything that fits has had its turn: start again, without the ones just sent away.
  if (questBoard(s, now, idx)[kind].filter(x => !shown.includes(x.a.id) && !didIt(s, x.a, kind, now, idx)).length < shown.length) put(shown);
  return { ok: true };
}
export const hideQuest = (s, id, hide = true) => { s.quests.hidden = s.quests.hidden.filter(x => x !== id); if (hide) s.quests.hidden.push(id); return { ok: true }; };
// ---- pins. A pin puts an activity on the Daily, Weekly or Monthly tab of Home until it is taken off. It never changes what the activity pays.
//   daily: `pinned` on the activity itself (a catalog activity is copied into the player's own list)    weekly, monthly: quests.plan
export const PLANS = ['daily', 'weekly', 'monthly'];
// Something that pays once a month has no place among today's tasks.
export const plansFor = a => ({ weekly: ['weekly', 'monthly'], monthly: ['monthly'], seasonal: ['monthly'], yearly: ['monthly'] })[a.schedule] ?? PLANS;
export function planOf(s, a, now) {
  if (s.quests.plan[a.id]) return plansFor(a).includes(s.quests.plan[a.id]) ? s.quests.plan[a.id] : plansFor(a)[0];
  return s.activities.some(x => x.id === a.id && x.pinned) ? plansFor(a)[0] : pinsNow(s, now).includes(a.id) ? plansFor(a).at(-2) ?? 'weekly' : null;
}
const plannedIds = (s, now) => [...new Set([...s.activities.filter(a => a.pinned && !a.archived).map(a => a.id), ...pinsNow(s, now).filter(id => !id.startsWith('goal-')), ...Object.keys(s.quests.plan)])];
export function pinQuest(s, id, pinned) {
  const own = s.activities.find(a => a.id === id); if (own) { own.pinned = pinned; return { ok: true }; }
  const a = everyActivity(s).find(x => x.id === id); if (!a) return { ok: false, error: 'That activity no longer exists.' };
  const { some, needed, month, ...copy } = a; s.activities.push({ ...copy, pinned }); return { ok: true };
}
// kind: daily, weekly, monthly, or null to take the pin off.
export function setPlan(s, id, kind) {
  const a = findActivity(s, id); if (!a || a.archived) return { ok: false, error: 'That activity no longer exists.' };
  if (kind && !plansFor(a).includes(kind)) return { ok: false, error: 'That activity pays less often than that.' };
  if (kind && kind !== 'daily' && !s.quests.plan[id] && Object.keys(s.quests.plan).length >= LIMITS.plan) return { ok: false, error: `You can pin ${LIMITS.plan} activities for the week or the month.` };
  delete s.quests.plan[id]; s.quests.pins.ids = s.quests.pins.ids.filter(x => x !== id);
  const own = s.activities.find(x => x.id === id); if (own) own.pinned = false;
  if (kind === 'daily') return pinQuest(s, id, true);
  if (kind) s.quests.plan[id] = kind;
  return { ok: true };
}
const within = (kind, now) => { const day = dayKey(now), week = weekKey(now), month = monthOf(day); return kind === 'daily' ? e => e.day === day : kind === 'weekly' ? e => e.week === week : e => monthOf(e.day) === month; };
// What is pinned for a day, week or month, with how far along it is. A finished one-time task stays until that day, week or month ends, and never comes back.
export function planned(s, kind, now, idx = indexToday(s, now)) {
  const now_ = within(kind, now), out = [];
  for (const id of plannedIds(s, now)) {
    const a = findActivity(s, id); if (!a || a.archived || planOf(s, a, now) !== kind) continue;
    const all = deedsOf(idx, a), deeds = all.filter(now_); if (a.schedule === 'once' && all.length && !deeds.length) continue;
    const target = kind === 'weekly' && a.schedule === 'few' ? a.max : 1, value = Math.min(target, new Set(deeds.map(e => e.day)).size), e = EFFORTS[a.effort];
    out.push({ id, a, st: status(s, a, now, idx), kind, name: a.name, value, target, coins: e.coins, xp: e.xp, done: value >= target });
  }
  return out;
}

// ---- pins that last one week: "goal-<id>" for one of the week's goals, and activities pinned before there were schedules.
// Finished ones leave by themselves, and come back if the deed that finished them is undone.
export function weeklyQuest(s, id, now, idx = indexToday(s, now), goals = weeklyGoals(s, now)) {
  if (id.startsWith('goal-')) { const g = goals.find(x => 'goal-' + x.id === id); return g ? { id, goal: g, name: g.name, value: Math.min(g.value, g.target), target: g.target, coins: g.coins, xp: 0, done: g.done || g.value >= g.target } : null; }
  const a = findActivity(s, id); if (!a || !['weekly', 'few'].includes(a.schedule)) return null;
  const st = status(s, a, now, idx), target = a.schedule === 'few' ? a.max : 1, value = Math.min(target, a.schedule === 'few' ? st.week ?? 0 : st.state === 'done' ? 1 : 0), e = EFFORTS[a.effort];
  return { id, a, st, name: a.name, value, target, coins: e.coins, xp: e.xp, done: value >= target };
}
function pinsNow(s, now) { return s.quests.pins.week === weekKey(now) ? s.quests.pins.ids : []; }
export const weekPins = (s, now, idx) => pinsNow(s, now).map(id => weeklyQuest(s, id, now, idx)).filter(Boolean);
export const pinnedWeekly = (s, now, idx) => weekPins(s, now, idx).filter(q => !q.done);
export function toggleWeeklyPin(s, id, now) {
  const open = pinnedWeekly(s, now).map(q => q.id), on = !open.includes(id), q = weeklyQuest(s, id, now);
  if (on && (!q || q.done)) return { ok: false, error: 'That one is finished for this week.' };
  if (on && open.length >= PINNED_QUESTS) return { ok: false, error: `You can pin ${PINNED_QUESTS} weekly quests at a time.` };
  s.quests.pins = { week: weekKey(now), ids: on ? [...open, id] : open.filter(x => x !== id) }; return { ok: true, on };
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
