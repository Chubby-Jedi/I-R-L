// Each screen turns the save into HTML. No screen changes the save.
// Bigger screens have their own files: shop.js, wardrobe.js, path.js (stats and medals), journey.js, fellowship.js.
import { EFFORTS, SCHEDULES, LIMITS } from '../data/config.js';
import { CATEGORIES, STARTER_ACTIVITIES } from '../data/activities.js';
import { CATALOG_BY_ID } from '../data/catalog.js';
import { ACHIEVEMENTS, TITLES } from '../data/progression.js';
import { COSMETICS, DEFAULT_EQUIP, SLOTS, RARITIES, BY_ID } from '../data/cosmetics.js';
import { FLAME, TRAITS, SECTIONS, PARTS, NEEDS, PRESETS, hairOn, noColor } from '../data/character.js';
import { status, indexToday, roomFor, summarize, weeklyGoals, monthlyGoals, levelOf, titleOf, owns, undoable, recentFree, coinsOf, deedsOf, freeActivity, justLogged, lookalikes, everyActivity, findActivity } from '../core/game.js';
import { PLANS, planned, planOf, plansFor, pinnedWeekly, questBoard, search, recentlyDone, weeklyQuest } from '../core/quests.js';
import { hornColor, hornsKeep, lookOf } from '../core/colors.js';
import { boostMark } from './boost.js';
import { PLAN, dayLeft, homeTabs, monthLeft, pinButton, pinnedSection, weekCard, weeklyGoalList, weekLeft } from './weekly.js';
import { currentTier, indexSteps, progressOf } from '../core/tiers.js';
import { PATHS_OF } from '../data/paths.js';
import { deedKey } from '../core/match.js';
import { dayKey, weekKey, weekDays, clock, duration } from '../core/time.js';
import { hero, CROPS } from '../core/art.js';
import { artUrl } from '../data/artwork.js';
import { icon, coin } from '../core/icons.js';
import { esc, plural, sheetHead } from './dom.js';
import { bar, coinSources, emblem, figure, more, need, pressed, preview, rarityTag, without } from './parts.js';
import { badge } from './badges.js';
import { steady } from './steady.js';
import { GRAPHICS, graphics } from './graphics.js';
import { pathsOnHome } from './climb.js';
import { wishOnHome } from './wishes.js';
import { roomView } from './room.js';
import { journeyNotice } from './journey.js';
import { journeyStatus } from '../core/journey.js';
import { petButton } from './pets.js';
import { focusOnHome } from './journal.js';
import { focus, focusIds, urgent } from '../core/journal.js';
import { homeRoom, openRooms, stageOf, standing } from '../core/stronghold.js';
import { ROOM, STAGES } from '../data/stronghold.js';
import { SETS } from '../data/sets.js';
import { setState } from '../core/dressing.js';
import { wardrobe } from './wardrobe.js';
export * from './journey.js';
export * from './shop.js';
export { progress } from './progress.js';
export { dressing, sets } from './dressing.js';
export { journal, dateParts } from './journal.js';
export { stronghold } from './stronghold.js';
export { pinSheet } from './weekly.js';
export { creditSheet, declined, paths, pathSheet, tierUp } from './climb.js';
export { wishSheet } from './wishes.js';
// The hero on Home: in front of the chosen scene, or at home in one of their own rooms with everything that stands there.
function homeStage(s) {
  const id = homeRoom(s); if (!id) return `<section class="stage" aria-label="Your hero">${figure(s, undefined, { roomy: true })}${petButton(s)}</section>`;
  const n = stageOf(s, id), r = ROOM[id];
  return `<section class="stage inroom" aria-label="Your hero, at home"><div class="homeroom" style="--hx:${r.hero[0] / 480}">${roomView(id, n, standing(s, id), { who: s, label: `Your ${r.name}`, tall: true })}</div>${petButton(s)}<p class="roomline"><span><b>${r.stages[n - 1][0]}</b><small>Behind you on Home</small></span><a class="btn" href="#stronghold">Stronghold</a><button class="btn" data-act="holdlive" data-id="">Use my scene</button></p></section>`;
}
export { outfitSheet } from './wardrobe.js';
export { collections } from './collection.js';
export { confirmSheet } from './parts.js';

const LIVE = { ready: 0, unpaid: 1, cooldown: 2, done: 3 };
const available = (x, y) => LIVE[x.st.state] - LIVE[y.st.state];
const STARTERS = new Set(STARTER_ACTIVITIES.map(a => a.id)), PAGE = 20; // rows shown before "Show more"
const withStatus = (s, list, now, idx = indexToday(s, now)) => list.map(a => ({ a, st: status(s, a, now, idx) }));
const finished = (s, a) => a.schedule === 'once' && s.history.some(e => e.aid === a.id);

const often = a => a.schedule === 'few' ? `Up to ${a.max} days a week` : SCHEDULES[a.schedule].name;
const nextSeason = t => new Date(new Date(t).getFullYear(), Math.floor(new Date(t).getMonth() / 3) * 3 + 3, 1).toLocaleDateString([], { month: 'long' });
// Done, and when it pays again.
function doneNote(a, st) {
  const now = Date.now(), when = dayKey(st.last.t) === dayKey(now) ? `Done at ${clock(st.last.t)}` : 'Done';
  if (a.schedule === 'once') return 'Completed';
  if (a.schedule === 'weekly') return 'Done this week, back on Monday';
  if (a.schedule === 'few') return st.week >= a.max ? `Done ${st.week} times this week, rewards return on Monday` : `${when}, pays again tomorrow · ${st.week} of ${a.max} this week`;
  if (a.schedule === 'monthly') return `${when} this month, pays again on the 1st`.replace(/(at .*) this month/, '$1');
  if (a.schedule === 'seasonal') return `${when}, pays again in ${nextSeason(now)}`;
  if (a.schedule === 'yearly') return `${when}, pays again next year`;
  return `${when}, back tomorrow`;
}

// Said before the button is pressed, so nobody is surprised by a smaller payout.
const shortNote = (a, st) => st.short ? `<span class="less">Last ${st.coins} of today's ${CATEGORIES[a.cat].dailyCoins} ${CATEGORIES[a.cat].stat} coins, instead of ${EFFORTS[a.effort].coins}.</span> ` : '';
// Every list draws a deed's state with this one function, from the same status() the rules use, so a button is only there when pressing it works.
export function row({ a, st }, { edit = false, swap = '', fav = null, extra = false, climb = '', plans = null, marks = '', focusDone = false, prio = false, undo = '' } = {}) {
  const rule = st.by ?? a, pay = st.coins, plan = plans?.(a), own = edit && !a.loose && !STARTERS.has(a.id) && !CATALOG_BY_ID[a.id], full = st.state === 'cooldown' ? Math.round((1 - st.wait / (rule.cooldown * 60000)) * 100) : 0, off = st.state === 'done' || st.state === 'cooldown', count = rule.schedule === 'repeat' ? `${st.today} of ${rule.max} today` : rule.schedule === 'few' && st.week ? `${st.week} of ${rule.max} this week` : '', oneOff = !!a.loose;
  // A focus that was met keeps its check mark, even while the same task rests before its next reward.
  const met = focusDone && st.state !== 'done', rest = st.state === 'cooldown' && st.today < rule.max ? `Ready again in ${duration(st.wait)}` : st.state === 'ready' ? 'You can do it again' : 'Rewards return tomorrow';
  const note = met ? `Done. ${rest}${count ? ` · ${count}` : ''}` : st.state === 'done' ? doneNote(rule, st)
    : st.state === 'cooldown' && st.today >= rule.max ? `${count}. Rewards return tomorrow`
    : st.state === 'cooldown' ? `Ready again in ${duration(st.wait)}${count ? ` · ${count}` : ''}`
    : st.state === 'unpaid' ? (st.why === 'limit' ? `No reward until tomorrow, ${st.today} of ${rule.max} paid today. You can still record it.` : `No reward until tomorrow, ${CATEGORIES[a.cat].stat} is full for today. You can still record it.`)
    : edit ? [plan && PLAN[plan].on, often(a), count].filter(Boolean).join(' · ') : [a.flavor || often(a), count].filter(Boolean).join(' · ');
  // Doing it again is always welcome in the history. It just does not pay twice.
  const again = extra && (st.state === 'done' || st.state === 'cooldown') && a.schedule !== 'once' && !justLogged(st, Date.now()) ? `<button class="iconbtn" data-act="again" data-id="${a.id}" aria-label="Record ${esc(a.name)} again, without a reward" title="Record it again, without a reward">${icon('plus')}</button>` : '';
  const btn = st.state === 'done' || (met && st.state !== 'ready') ? `<span class="do done" role="img" aria-label="Completed">${icon('check')}</span>`
    : st.state === 'cooldown' ? `<span class="do wait" style="--p:${full}%" role="img" aria-label="${st.today >= rule.max ? 'Rewards return tomorrow' : `On cooldown, ready in ${duration(st.wait)}`}">${icon('clock')}</span>`
    : st.state === 'unpaid' ? `<button class="opt record" data-act="complete" data-id="${a.id}" aria-label="Record ${esc(a.name)} without a reward">Record</button>`
    : `<button class="do" data-act="complete" data-id="${a.id}" aria-label="Complete ${esc(a.name)}">${icon('check')}</button>`;
  const tools = `${undo ? `<button class="opt" data-act="undo" data-id="${undo}">Undo</button>` : ''}${prio ? `<button class="iconbtn" data-act="focusswap" data-id="${esc(a.id)}" aria-label="Replace ${esc(a.name)} with another priority" title="Replace">${icon('dice')}</button><button class="iconbtn" data-act="focuson" data-id="${esc(a.id)}" data-key="home" aria-label="Take ${esc(a.name)} off today's priorities" title="Unpin">${icon('x')}</button>` : ''}${swap && !off ? `<button class="iconbtn" data-act="questmenu" data-id="${a.id}" data-key="${swap}" aria-label="Swap or pin ${esc(a.name)}">${icon('dice')}</button>` : ''}${fav ? `<button class="iconbtn star" data-act="fav" data-id="${a.id}" ${pressed(fav.includes(a.id))} aria-label="Favorite: ${esc(a.name)}">${icon('star')}</button>` : ''}${plans && !(a.schedule === 'once' && st.state === 'done') ? pinButton(a, plan) : ''}${edit ? `<button class="iconbtn" data-act="${oneOff ? 'reuse' : 'edit'}" data-id="${a.id}" aria-label="${oneOff ? 'Make a reusable activity from' : 'Edit'} ${esc(a.name)}">${icon('edit')}</button>` : ''}${again}`, many = tools.split('<button').length - 1;
  return `<li class="row is-${met && st.state !== 'ready' ? 'done' : st.state} ${met ? 'met' : ''} ${off ? 'off' : ''} ${many > 1 ? 'tooled' : ''}" data-row="${esc(a.id)}" style="--c:${CATEGORIES[a.cat].color}">${emblem(a.cat, a.icon)}<div class="txt"><b>${esc(a.name)}</b><small class="note">${st.state === 'done' || met ? icon('check') : st.state === 'cooldown' ? icon('clock') : ''}${st.state === 'ready' ? `<span class="inpay ${fav ? '' : 'slim'} ${st.short ? 'less' : ''}">${pay} ${coin}<span class="sr"> coins</span> ${st.xp} XP · </span>` : ''}${shortNote(a, st)}${oneOff ? '<span class="oneoff">One-off</span> ' : ''}${esc(note)}</small>${climb && st.state === 'ready' ? `<small class="onpath">${icon('peak')}${climb}</small>` : ''}${marks ? `<small class="marks">${marks}</small>` : ''}${own && a.flavor ? `<small class="about">${esc(a.flavor)}</small>` : ''}</div>${st.state === 'ready' && !fav ? `<div class="pay ${st.short ? 'less' : ''}"><span>${pay} ${coin}<span class="sr"> coins</span></span><small>${st.xp} XP</small></div>` : ''}${many ? `<div class="tools">${tools}</div>` : ''}${btn}</li>`;
}

export function topbar(s, cloud) {
  const sky = cloud && `<span class="cloud ${cloud}" title="${CLOUD_SAYS[cloud]}">${icon(cloud === 'offline' ? 'cloudoff' : 'cloud')}<span class="sr">${CLOUD_SAYS[cloud]}</span></span>`;
  const l = levelOf(s.xp);
  return `<div class="badge"><svg viewBox="0 0 66 58" aria-hidden="true"><path d="M8 22C2 32 6 44 18 50M58 22C64 32 60 44 48 50M7 30L1 27M9 39L2 40M14 46L8 50M59 30L65 27M57 39L64 40M52 46L58 50" fill="none" stroke="url(#gold)" stroke-width="3.500" stroke-linecap="round"/><path d="M33 2L54 9V28C54 42 45 50 33 54C21 50 12 42 12 28V9Z" fill="#2c49b8"/><path d="M33 2L54 9V28C54 42 45 50 33 54C21 50 12 42 12 28V9Z" fill="url(#sheen)" stroke="url(#gold)" stroke-width="4"/></svg><span class="sr">Level </span><span id="lv">${l.level}</span></div>
  <div class="who"><b>${esc(s.name)}</b><small><button class="titlebtn" data-act="titles" aria-label="Title: ${esc(titleOf(s))}. Change title">${esc(titleOf(s))}</button><span class="num" id="xpt">${l.into}/${l.need}<span class="xpw"> XP</span></span></small>${bar(l.into, l.need, '#4f9dff', 'Experience to next level')}</div>
  <span class="gap"></span>${sky || ''}<div class="purse num">${coin}<span id="coins">${s.coins.toLocaleString()}</span><span class="sr"> coins</span></div>
  <button class="iconbtn" data-act="settings" aria-label="Settings and save data">${icon('gear')}</button>`;
}
// How many tasks are overdue or due today. Later dates do not count here.
export const dueCount = (s, now) => urgent(s, now).length;
export const sideArt = `<svg class="sideart" viewBox="0 0 214 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a94" stop-opacity="0"/><stop offset=".6" stop-color="#5b46a0"/><stop offset="1" stop-color="#2a1f58"/></linearGradient><radialGradient id="sg"><stop offset="0" stop-color="#ffb648" stop-opacity=".8"/><stop offset="1" stop-color="#ffb648" stop-opacity="0"/></radialGradient></defs><path d="M0 0H214V300H0Z" fill="url(#sa)"/><path d="M0 190V120H14V108H24V120H36V108H46V120H58V88H66V78H76V88H86V78H96V88H104V190Z" fill="#2b2160"/><path d="M0 200C60 170 150 170 214 200V300H0Z" fill="#241a4c"/><path d="M76 106H84V120H76ZM24 142H31V154H24Z" fill="#ffc45c"/><path d="M156 96V262M150 104H196" stroke="#8a5a34" stroke-width="5" stroke-linecap="round"/><path d="M162 108H192V190L177 176L162 190Z" fill="#5a35a0" stroke="#d79a35" stroke-width="2.500"/><path d="M177 122L181 136L190 140L181 144L177 160L173 144L164 140L173 136Z" fill="#ffd873"/><circle cx="84" cy="196" r="70" fill="url(#sg)"/><path d="M66 178L74 160H94L102 178Z" fill="#33243c"/><path d="M69 180H99L95 224H73Z" fill="#ffcf66"/><path d="M69 180L73 224M99 180L95 224M84 180V224M64 226H104M84 160V150" stroke="#33243c" stroke-width="4.500" stroke-linecap="round"/><path d="M34 232H132V300H34Z" fill="#574b74"/><path d="M28 226H138V242H28Z" fill="#7a6c98"/><path d="M40 252H78V270H40ZM86 252H126V270H86ZM54 276H104V294H54Z" fill="#6a5d88"/><path d="M0 300C4 270 24 262 40 276C44 262 62 270 60 300ZM140 300C146 276 170 268 182 284C192 270 212 280 214 300Z" fill="#2f5c48"/>${[[18, 276], [40, 286], [160, 284], [192, 288], [176, 294]].map(([x, y]) => [0, 72, 144, 216, 288].map(a => `<circle cx="${(x + 5 * Math.sin(a / 57.3)).toFixed(1)}" cy="${(y - 5 * Math.cos(a / 57.3)).toFixed(1)}" r="4.200" fill="#a56be0"/>`).join('') + `<circle cx="${x}" cy="${y}" r="2.500" fill="#ffe08a"/>`).join('')}</svg>`;

function weekPanel(s, now, sum) {
  const today = dayKey(now), days = weekDays(now).map(d => ({ d, k: dayKey(d), n: sum.days.get(dayKey(d))?.deeds ?? 0 })), max = Math.max(4, ...days.map(x => x.n)), w = sum.weeks.get(weekKey(now));
  return `<section class="panel"><h2>This week</h2><div class="week">${days.map(x => `<div class="day ${x.n ? '' : 'zero'} ${x.k === today ? 'now' : ''}"><span>${x.n || ''}</span><i style="height:${x.n / max * 70}%"></i><span aria-label="${x.d.toLocaleDateString([], { weekday: 'long' })}, ${plural(x.n, 'activity', 'activities')}">${x.d.toLocaleDateString([], { weekday: 'narrow' })}</span></div>`).join('')}</div>
  <div class="facts"><div><b>${w?.deeds ?? 0}</b>activities</div><div><b>${w?.days.size ?? 0}</b>active days</div><div><b>${w?.coins ?? 0}</b>coins earned</div></div></section>`;
}
const goalRows = list => list.map(g => `<div class="goal"><p><span>${g.name}</span><span>${g.done ? 'Earned' : `+${g.coins} ${coin}`}</span></p>${bar(g.value, g.target, g.done ? 'var(--good)' : 'var(--gold)', g.name)}</div>`).join('');
export const goalsPanel = (s, now, sum, monthOnly) => `<section class="panel">${monthOnly ? '' : `<h2>Weekly goals</h2>${goalRows(weeklyGoals(s, now, sum))}`}<h2>${new Date(now).toLocaleDateString([], { month: 'long' })} goals</h2>${goalRows(monthlyGoals(s, now, sum))}<p class="soft">Goals are optional and pay out on their own. They start again each Monday and on the 1st.</p></section>`;

export function deeds(s, list, now) {
  const u = undoable(s, now);
  return `<ul class="hist">${list.map(e => `<li data-deed="${esc(e.aid)}"><span><b>${esc(e.name)}</b><small>${e.day === dayKey(now) ? clock(e.t) : new Date(e.t).toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + clock(e.t)}${e.bonus ? `. ${coinSources(e)}` : ''}</small>${boostMark(s, e, now)}</span><span class="end">${u?.id === e.id ? `<button class="opt" data-act="undo" data-id="${e.id}">Undo</button>` : ''}<span>${coinsOf(e) ? `+${coinsOf(e)} ${coin}` : 'Recorded'}</span><button class="iconbtn" data-act="share" data-id="${e.id}" ${pressed(e.shared)} aria-label="Share with friends">${icon(e.shared ? 'eye' : 'lock')}</button></span></li>`).join('')}</ul>`;
}
// A guest's Fellowship is a demo on this device, so the label says where a shared deed really goes.
const privateToggle = (s, live) => `<button class="chip small" data-act="private" data-id="" ${pressed(s.settings.private)}>${icon(s.settings.private ? 'lock' : 'eye')}${s.settings.private ? 'Private check-ins' : live ? 'Sharing on' : 'Shared to demo profile'}</button>`;

// "Tier 2 of The Long Table, 1 of 3" under a deed that would be a step on a path today.
const onPath = (s, now, steps) => a => {
  const id = deedKey(a.id, a.name), at = { day: dayKey(now), week: weekKey(now) }, p = (PATHS_OF[id] ?? []).find(p => currentTier(s, p)?.by.includes(id) && !s.paths.hidden.includes(p.id) && !(steps.get(p.id) ?? []).some(x => x.e.day === at.day)); if (!p) return '';
  const t = currentTier(s, p); return `Tier ${t.n} of ${esc(p.name)}, ${Math.min(progressOf(s, t, at, steps), t.need - 1)} of ${t.need}`;
};
export function home(s, now, live, ui = {}) {
  const sum = summarize(s), today = dayKey(now), done = s.history.filter(e => e.day === today).reverse(), idx = indexToday(s, now);
  const mine = Object.fromEntries(PLANS.map(k => [k, planned(s, k, now, idx)])), board = mine.daily, goalPins = pinnedWeekly(s, now, idx).filter(q => q.goal);
  const gift = journeyStatus(s, now), steps = indexSteps(s), { paths, daily, weekly, monthly } = questBoard(s, now, idx, steps), climb = onPath(s, now, steps);
  // What can be done now comes first, in its own sections. Everything else gathers below them.
  const tab = PLANS.includes(ui.homeTab) ? ui.homeTab : 'daily', week = tab === 'weekly', month = tab === 'monthly', today_ = tab === 'daily', fresh = { daily, weekly, monthly }[tab], everything = today_ ? [...board, ...daily] : fresh;
  // Every task has one place: open, on cooldown, or completed. What was done and pays again later today rests; what is done for this day, week or month is only under Completed.
  const inSpan = today_ ? e => e.day === today : week ? e => e.week === weekKey(now) : e => e.day.startsWith(today.slice(0, -3)), mineIn = a => deedsOf(idx, a).filter(inSpan), did = a => mineIn(a).length > 0;
  const rests = x => x.st.state === 'cooldown' ? x.st.today < (x.st.by ?? x.a).max || !did(x.a) : x.st.state === 'unpaid' && !did(x.a);
  const pins = week ? [...goalPins, ...mine.weekly] : mine[tab], open = x => x.st.state === 'ready', G = Object.fromEntries(steady('home', tab, [
    { key: 'pins', rows: today_ ? [] : pins.filter(x => !x.done).map(q => ({ a: { id: 'pin-' + q.id }, q })) },
    { key: 'board', rows: board.filter(open) }, { key: 'fresh', rows: fresh.filter(open) },
    { key: 'resting', rows: everything.filter(rests).sort((x, y) => (x.st.wait ?? Infinity) - (y.st.wait ?? Infinity) || 0) },
    { key: 'done', rows: everything.filter(x => x.st.state === 'done' && !did(x.a)) },
    { key: 'gone', rows: [...everything.filter(x => !open(x) && !rests(x) && did(x.a)), ...(today_ ? [] : pins.filter(x => x.done).map(q => ({ a: { id: 'pin-' + q.id }, q })))] }] /* shown under Completed only, but known here, so a row stays under the finger until the taps stop */).map(g => [g.key, g.rows])), plans = a => planOf(s, a, now), inFocus = today_ ? focusIds(s, now) : [];
  // A task chosen as today's focus has its own place at the top, so it leaves the lists below.
  if (inFocus.length) for (const k of ['board', 'fresh', 'resting', 'done']) G[k] = G[k].filter(x => !inFocus.includes(x.a.id));
  const list = (rows, o) => `<ul class="list">${rows.map(x => row(x, { ...o, climb: climb(x.a), plans })).join('')}</ul>`;
  // Finished things fold away. Opening the fold shows the quests that are done and the history of this day, week or month, with Undo on the latest deed.
  const span = today_ ? done : s.history.filter(inSpan).reverse(), most = 30, above = new Set([...[...G.board, ...G.fresh].filter(x => x.st.state !== 'ready').map(x => x.a), ...G.resting.map(x => x.a), ...(inFocus.length ? focus(s, now, idx).filter(x => x.done).map(x => x.a) : [])].flatMap(mineIn).map(e => e.id)), below = span.filter(e => !above.has(e.id)), last = undoable(s, now), undoOf = a => last && above.has(last.id) && mineIn(a).includes(last) ? last.id : '', name = today_ ? 'Completed today' : week ? 'Completed this week' : 'Completed this month';
  const accomplished = `<details class="panel fold" data-fold="done" ${ui.doneOpen ? 'open' : ''}><summary>${icon('check')}<span class="grow"><b>${name}</b><small>${span.length ? `${plural(span.length, 'deed')}, ${span.reduce((n, e) => n + coinsOf(e), 0).toLocaleString()} coins` : today_ ? 'Nothing yet. A glass of water is a fine first deed.' : 'Nothing yet, and no hurry.'}</small></span>${icon('chevron')}</summary><div class="list">${below.length ? deeds(s, below.slice(0, most), now) : ''}${above.size ? `<p class="soft">${above.size === 1 ? 'One more is' : `${above.size} more are`} shown above.</p>` : ''}${G.done.length ? `<h3>Done before today</h3>${list(G.done)}` : ''}${below.length > most ? '<a class="btn" href="#progress">See everything in Progress</a>' : ''}${span.length && !live ? '<p class="soft">You are playing as a guest. A deed with an open eye appears in Fellowship, under My profile, on this device only.</p>' : ''}</div></details>`;
  const again = kind => `<button class="chip small" data-act="redraw" data-id="${kind}">${icon('dice')}New suggestions</button>`, thin = kind => s.interests.length && s.quests[kind] && !fresh.length ? `<p class="soft">Nothing in ${s.interests.map(c => CATEGORIES[c].name).join(' or ')} fits a ${kind === 'daily' ? 'day' : kind.slice(0, -2)} right now. Add another interest under Choose my quests to see more here.</p>` : '';
  const tune = `<button class="chip small" data-act="quests">${icon('gear')}Choose my quests</button>`;
  return `<div class="homegrid">${homeStage(s)}
  <div class="page">${gift.ready ? journeyNotice(s, now) : ''}${homeTabs(tab, { daily: [...board, ...daily].filter(open).length, weekly: [...goalPins, ...mine.weekly].filter(q => !q.done).length + weekly.filter(open).length, monthly: mine.monthly.filter(q => !q.done).length + monthly.filter(open).length })}
  ${today_ ? focusOnHome(s, now, undoOf) : ''}${today_ ? `<section class="list today"><div class="head"><h1>Today</h1><span class="soft">${done.length ? `${plural(done.length, 'deed')} done · ` : ''}${dayLeft(now)}</span></div>
  ${G.board.length ? `<h2 class="sub">${icon('pin')}Pinned</h2>${list(G.board)}` : board.length ? (board.some(x => open(x)) ? '' : '<p class="soft">Everything you pinned is done for now.</p>') : daily.length ? '' : `<div class="panel empty"><p>Your quest board is empty. Pin activities or turn on suggestions.</p><button class="btn" data-act="quests">Choose my quests</button></div>`}</section>
  ${G.fresh.length ? `<section class="list fresh"><div class="head"><div><h2>Suggested today</h2><small class="soft">${s.interests.length ? 'Picked for your interests' : 'New ones tomorrow'}</small></div>${again('daily')}</div>${list(G.fresh, { swap: 'daily' })}</section>` : thin('daily')}<div class="opts">${privateToggle(s, live)}${tune}</div>${pathsOnHome(s, paths, now, idx)}`
  : `<section class="list"><div class="head"><h1>${week ? "This week's quests" : "This month's quests"}</h1><span class="soft">${week ? weekLeft(now) : monthLeft(now)}</span></div><div class="opts">${tune}</div></section>${pinnedSection(s, now, G.pins.map(x => x.q), tab, pins.length)}
  ${week ? `<section class="list"><div class="head"><div><h2>Suggested this week</h2><small class="soft">${s.interests.length ? 'Picked for your interests' : 'New ones on Monday'}</small></div>${G.fresh.length ? again('weekly') : ''}</div>${G.fresh.length ? `<ul class="list">${G.fresh.map(x => weekCard(s, weeklyQuest(s, x.a.id, now, idx), now, { swap: true })).join('')}</ul>` : thin('weekly') || '<p class="soft">No weekly quests are open. New ones arrive on Monday.</p>'}</section>${weeklyGoalList(s, now, sum, idx)}`
    : G.fresh.length ? `<section class="list"><div class="head"><div><h2>Suggested this month</h2><small class="soft">No rush at all</small></div>${again('monthly')}</div>${list(G.fresh, { swap: 'monthly' })}</section>` : thin('monthly')}`}
  ${G.resting.length ? `<section class="list group resting"><div class="head"><h2>${icon('clock')}On cooldown</h2><span class="soft">Done, and it pays again later</span></div><ul class="list">${G.resting.map(x => row(x, { climb: climb(x.a), plans, undo: undoOf(x.a) })).join('')}</ul></section>` : ''}
  ${wishOnHome(s, sum)}${accomplished}${gift.ready ? '' : journeyNotice(s, now)}
  ${today_ ? '' : week ? weekPanel(s, now, sum) : goalsPanel(s, now, sum, true)}</div></div>`;
}
export function questSheet(s) {
  const count = (kind, label) => `<fieldset><legend>${label}</legend><div class="opts">${[...Array(LIMITS.quests + 1)].map((_, n) => `<button type="button" class="opt" data-act="questcount" data-key="${kind}" data-id="${n}" ${pressed(s.quests[kind] === n)}>${n || 'None'}</button>`).join('')}</div></fieldset>`;
  const now = Date.now(), pins = PLANS.flatMap(k => planned(s, k, now)).filter(q => !finished(s, q.a)).map(q => ({ ...q.a, plan: q.kind })), hidden = s.quests.hidden.map(id => findActivity(s, id)).filter(Boolean);
  const list = (rows, act, label) => `<ul class="hist">${rows.map(a => `<li><span class="grow"><b>${esc(a.name)}</b><small>${a.plan ? PLAN[a.plan].name : CATEGORIES[a.cat].name}</small></span><button class="opt" data-act="${act}" data-id="${a.id}" data-key="" aria-label="${label} ${esc(a.name)}">${label}</button></li>`).join('')}</ul>`;
  return `${sheetHead('Choose my quests')}<fieldset><legend>What matters to you right now?</legend><div class="opts">${Object.entries(CATEGORIES).map(([k, c]) => `<button type="button" class="opt" data-act="interest" data-id="${k}" ${pressed(s.interests.includes(k))}>${c.name}</button>`).join('')}</div><p class="soft">Suggested quests come only from these. Pick none and they come from everywhere. What you finished and what you pinned stays put.</p></fieldset>
  <fieldset><legend>Draw new suggestions</legend><div class="opts">${PLANS.map(k => `<button type="button" class="opt" data-act="redraw" data-id="${k}" data-key="sheet">${icon('dice')}${{ daily: 'Today', weekly: 'This week', monthly: 'This month' }[k]}</button>`).join('')}</div><p class="soft">Swaps the ones you have not done. Rewards and limits stay the same.</p></fieldset>
  ${count('daily', 'Suggestions each day')}${count('weekly', 'Suggestions each week')}${count('monthly', 'Suggestions each month')}${count('paths', 'Paths on Home')}<a class="btn" href="#paths" data-act="close">Choose which paths</a>
  <div class="list"><h3>Pinned</h3>${pins.length ? list(pins, 'unpin', 'Unpin') : '<p class="soft">Nothing pinned.</p>'}<button class="btn" data-act="tocat" data-id="home">Find something to pin</button></div>
  ${hidden.length ? `<div class="list"><h3>Never suggested</h3>${list(hidden, 'unhide', 'Allow')}</div>` : ''}`;
}
export function questMenu(s, id, kind) {
  const a = findActivity(s, id);
  return `${sheetHead(esc(a.name))}<p class="soft">${esc(a.flavor)}</p><button class="btn gold wide" data-act="swapquest" data-id="${a.id}" data-key="${kind}">${icon('dice')}Swap it for another</button><button class="btn wide" data-act="pinsheet" data-id="${a.id}">${icon('pin')}Pin it</button><button class="btn wide" data-act="hidequest" data-id="${a.id}">${icon('x')}Never suggest this</button>`;
}

const catGrid = (act, cur, extra = '') => `<div class="cats" role="group" aria-label="Category">${Object.entries(CATEGORIES).map(([k, c]) => `<button data-act="${act}" data-id="${k}" ${pressed(cur === k)}>${emblem(k)}<span>${c.name}</span></button>`).join('')}${extra}</div>`;
const VIEWS = { fav: 'Favorites', recent: 'Recent', mine: 'My own', finished: 'Finished' };
const usesOf = s => { const m = new Map(); for (const e of s.history.slice(-300)) m.set(e.aid, (m.get(e.aid) ?? 0) + 1); return a => (m.get(a.id) ?? 0) + (a.pinned || s.quests.plan[a.id] ? 1.5 : 0) + (s.favorites.includes(a.id) ? 2 : 0); };
const ownTasks = s => s.activities.filter(a => !s.seeded.includes(a.id) && !CATALOG_BY_ID[a.id]);
const recents = s => recentlyDone(s, 20, id => findActivity(s, id) ?? recentFree(s, 20).find(a => a.id === id)).filter(a => !finished(s, a) && !a.archived);
const pool = (s, view) => view === 'fav' ? s.favorites.map(id => findActivity(s, id)).filter(Boolean) : view === 'recent' ? recents(s)
  : view === 'mine' ? ownTasks(s).filter(a => !a.archived) : view === 'finished' ? everyActivity(s).filter(a => finished(s, a))
  : everyActivity(s).filter(a => a.cat === view && !finished(s, a));
const EMPTY = { fav: 'No favorites yet. Tap the star on anything you do often.', recent: 'Nothing logged yet.', mine: 'You have not made a reusable activity yet. One-off deeds you typed in Check In are kept under Recent.', finished: 'Finished goals will be kept here.' };
export function actList(s, ui, now) {
  const q = ui.actQ.trim(), idx = indexToday(s, now), c = CATEGORIES[ui.cat]; let found = q ? search(s, q) : pool(s, ui.cat);
  if (!q && c) { const uses = usesOf(s); found = found.map(a => [uses(a), a]).sort((x, y) => y[0] - x[0]).map(x => x[1]); }
  const [{ rows: list }] = steady('acts', `${ui.cat}|${q}`, [{ key: 'all', rows: withStatus(s, found, now, idx) }], ui.actMax);
  return `<div class="head"><h2>${q ? 'Matches' : c ? c.name : VIEWS[ui.cat]}</h2><span class="soft">${q || !c ? plural(found.length, 'activity', 'activities') : `Trains ${c.stat}. ${Math.min(idx.coins[ui.cat] ?? 0, c.dailyCoins)} of ${c.dailyCoins} coins today`}</span></div>
  ${list.length ? `<ul class="list rows">${list.map(x => row(x, { edit: true, fav: s.favorites, plans: a => planOf(s, a, now) })).join('')}</ul>` : `<div class="panel empty"><p>${q ? 'Nothing in the catalog matches. Make it your own.' : EMPTY[ui.cat] ?? 'Nothing here yet.'}</p>${q ? '<button class="btn gold" data-act="edit" data-id="">New activity</button>' : ''}</div>`}${more('actmore', found.length - list.length)}${!q && ui.cat === 'mine' ? archive(s) : ''}`;
}
function archive(s) {
  const list = s.activities.filter(a => a.archived); if (!list.length) return '';
  return `<div class="list archived"><h3>Archived</h3><p class="soft">Out of every list. Their history, rewards and limits are kept.</p><ul class="hist">${list.map(a => `<li><span class="grow"><b>${esc(a.name)}</b><small>${CATEGORIES[a.cat].name} · ${often(a)}</small></span><button class="opt" data-act="restoretask" data-id="${esc(a.id)}" aria-label="Restore ${esc(a.name)}">Restore</button><button class="opt" data-act="delete" data-id="${esc(a.id)}" aria-label="Delete ${esc(a.name)}">Delete</button></li>`).join('')}</ul></div>`;
}
export function activities(s, ui, now) {
  return `<div class="page"><div class="head"><h1>Activities</h1><button class="btn gold" data-act="edit" data-id="">${icon('plus')}New activity</button></div>
  <input type="search" id="act-q" aria-label="Search every activity" placeholder="Search ${everyActivity(s).length} activities" value="${esc(ui.actQ)}" maxlength="${LIMITS.nameLength}" autocomplete="off">${catGrid('cat', ui.cat)}
  <div class="chips" role="group" aria-label="Lists">${Object.entries(VIEWS).map(([k, n]) => `<button class="chip" data-act="cat" data-id="${k}" ${pressed(ui.cat === k)}>${n}</button>`).join('')}</div>
  <p class="legend" aria-hidden="true"><span><i class="k1"></i>Available</span><span><i class="k2"></i>Cooling down</span><span><i class="k3"></i>Completed</span></p>
  <section id="act-list">${actList(s, ui, now)}</section></div>`;
}

// ---- character creation. `m` is the draft: { look, colors, wear, section, bare, locks, pets }. bare: only plain clothes are shown. pets: what the pets have on, to look at only.
const STARTER = { shirt: 'shirt-linen', pants: 'pants-brown', shoes: 'shoes-worn' };
const starters = slot => COSMETICS.filter(c => c.slot === slot && c.rarity === 'starter');
// Plain clothes only: earned gear, pets, held items and effects are out of the way. Nothing is taken off for real.
const plain = m => Object.fromEntries(Object.entries(STARTER).map(([slot, id]) => [slot, starters(slot).some(c => c.id === m.wear[slot]) ? m.wear[slot] : id]));
const VIEW = { frame: 'figure', height: 'figure', build: 'figure', texture: 'hide', shape: 'skull', hair: 'hairdo', beard: 'hairdo', ears: 'crest', horns: 'crest', marks: 'mug', tail: 'hips',
  jaw: 'mug', cheeks: 'features', mouth: 'chops', teeth: 'chops', age: 'mug', freckles: 'features', scar: 'mug', makeup: 'features', paint: 'mug', hairMix: 'hairdo', detail: 'mug' };
const BALD = { hair: 'hair-none', horns: 'none' }; // hair would hide the very thing being chosen
const lockButton = (key, name, m) => `<button type="button" class="lock" data-act="lock" data-id="${key}" ${pressed(!!m.locks[key])} aria-label="Lock ${name}" title="${m.locks[key] ? 'Locked: Randomize will not change it' : 'Lock it against Randomize'}">${icon(m.locks[key] ? 'lock' : 'unlock')}</button>`;
const group = (key, name, m, body) => `<div class="trait" role="group" aria-label="${name}"><div class="traithead"><h3>${name}</h3>${lockButton(key, name, m)}</div>${body}</div>`;
const option = (key, id, on, art, label, off = '') => `<button type="button" data-act="trait" data-key="${key}" data-id="${id}" ${pressed(on)} ${off ? 'disabled' : ''}>${art}<span>${label}</span></button>`;
// Horns, antennae and the like are not hair, so the hair tab says where their color lives.
const note = text => text ? `<p class="soft hint">${text}</p>` : '';
const hint = (key, look) => { const on = hairOn(look), other = [on.brows && 'eyebrows', on.beard && 'facial hair'].filter(Boolean).join(' and ');
  return key === 'hairColor' && !on.hair ? `There is no hair on this head. These color the ${other}.` : key === 'fireColor' ? 'This hair is living fire. Pick a color for it to burn in, or keep the original flame.' : key === 'hairColor' && ['hair-spines', 'hair-crest'].includes(look.hair) ? 'Spines and fins grow in place of hair and take the hair color.' : ''; };
const headFeature = m => { const h = m.look.horns; if (m.look.hair !== 'hair-none' || h === 'none' || partOf(m) === 'beard') return ''; const name = TRAITS.horns.choices.find(c => c.id === h).label;
  return `<div class="panel headpart"><p><b>${name}</b><br><span class="soft">A head feature, not hair. It has its own color.</span></p><button type="button" class="btn" data-act="hornpart">${icon('palette')}Color it</button></div>`; };
function trait(key, m) {
  const t = TRAITS[key], cur = m.look[key];
  if (t.color) {
    const off = noColor(key, m.look), horn = key === 'hornColor', on = horn ? hornColor(m) : cur, list = horn && hornsKeep(m.look) ? [{ id: '', label: 'Original colors' }, ...t.choices] : t.choices;
    return group(key, t.name, m, `${note(off || hint(key, m.look))}<div class="swatches">${list.map(c => { const own = ['same', 'original', ''].includes(c.id); return `<button type="button" class="sw${own ? ' same' : ''}" ${own ? '' : `style="--s:${c.id}"`} data-act="trait" data-key="${key}" data-id="${c.id}" ${pressed(!off && on === c.id)} ${off ? 'disabled' : ''} aria-label="${t.name}: ${c.label}" title="${c.label}">${own ? icon(c.id === 'same' ? 'link' : 'undo') : ''}</button>`; }).join('')}</div>`);
  }
  const view = VIEW[key] ?? 'features', eq = plain(m), off = noColor(key, m.look), dye = m.colors;
  if (key === 'texture') eq.shirt = null;
  const seen = { shape: { hair: 'hair-none', horns: 'none', ears: 'none' }, marks: BALD, ears: BALD, jaw: { ...BALD, beard: 'none' }, cheeks: { ...BALD, beard: 'none' }, age: BALD, freckles: BALD, scar: BALD, makeup: BALD, paint: { ...BALD, beard: 'none' }, detail: { ...BALD, beard: 'none' }, mouth: { beard: 'none' }, teeth: { beard: 'none' }, hair: { horns: 'none' }, hairMix: { horns: 'none' } }[key];
  return group(key, t.name, m, `${note(off)}<div class="picks ${view}">${t.choices.map(c => option(key, c.id, cur === c.id, hero({ ...m.look, ...seen, dye, [key]: c.id }, eq, { view: CROPS[view] }), c.label, off)).join('')}</div>`);
}
const TABS = { ...SECTIONS, wear: 'Starter clothes' }, SHORT = { extra: 'Fantasy', wear: 'Clothes' };
const partOf = m => m.parts[m.section] ?? Object.keys(PARTS[m.section])[0];
const same = (a, b) => Object.keys(TRAITS).every(k => a[k] === b[k]);
// A hat would cover the hair, ears or horns being worked on, so it comes off the preview there. It stays equipped.
const hatOff = m => !m.bare && m.wear.hat && (m.section === 'hair' || (m.section === 'extra' && ['ears', 'horns'].includes(partOf(m))));
export const makerStage = m => figure({ name: 'Your', look: m.look, colors: m.colors, pets: m.pets, equipped: m.bare ? { background: m.wear.background, ...plain(m) } : hatOff(m) ? { ...m.wear, hat: null } : m.wear }, 'Your hero, live preview', { roomy: true });
export const makerControls = m => `<div class="makertabs" role="group" aria-label="What to change">${Object.entries(TABS).map(([k, n]) => `<button type="button" data-act="section" data-id="${k}" ${pressed(m.section === k)} aria-label="${n}">${SHORT[k] ?? n}</button>`).join('')}</div>
  <div class="makerhead"><h2>${TABS[m.section]}</h2><div class="acts"><button type="button" class="btn" data-act="reroll" data-id="${m.section}">${icon('dice')}Randomize ${(SHORT[m.section] ?? TABS[m.section]).toLowerCase()}</button><button type="button" class="btn" data-act="randomize">${icon('dice')}Randomize all</button></div></div>
  ${m.section === 'race' ? `<div class="picks presets">${Object.entries(PRESETS).map(([k, p]) => `<button type="button" data-act="preset" data-id="${k}" ${pressed(same(m.look, p.look))}>${hero(lookOf(p), plain(m), { view: CROPS.crest })}<span>${p.name}</span></button>`).join('')}</div><p class="soft">A race is a starting point. Mix any feature with any other afterwards. No race is stronger than another.</p>`
    : m.section === 'wear' ? Object.keys(STARTER).map(slot => group(slot, SLOTS[slot].name, m, `<div class="picks">${starters(slot).map(c => option(slot, c.id, m.wear[slot] === c.id, hero(lookOf(m), { ...plain(m), [slot]: c.id }, { view: CROPS[slot] }), c.name)).join('')}</div>`)).join('')
    : `${PARTS[m.section] ? `<div class="chips parts" role="group" aria-label="Part of ${TABS[m.section].toLowerCase()}">${Object.entries(PARTS[m.section]).map(([k, n]) => `<button type="button" class="chip" data-act="part" data-id="${k}" ${pressed(partOf(m) === k)}>${n}</button>`).join('')}</div>` : ''}${hatOff(m) ? note('Your hat is off the preview here, so you can see what you are changing.') : ''}${m.section === 'hair' ? headFeature(m) : ''}${Object.keys(TRAITS).filter(k => TRAITS[k].section === m.section && (!PARTS[m.section] || TRAITS[k].part === partOf(m)) && (!NEEDS[k] || m.look[NEEDS[k]] !== 'none') && k !== (m.look.hair === FLAME ? 'hairColor' : 'fireColor') && !(k === 'hairColor2' && noColor(k, m.look))).map(k => trait(k, m)).join('')}`}`;
const bareSwitch = m => `<button type="button" class="btn" data-act="bare" ${pressed(!m.bare)}>${icon(m.bare ? 'eyeoff' : 'eye')}Show gear</button>`;
const resetButton = `<button type="button" class="btn" data-act="resetlook">${icon('undo')}Reset</button>`;

export function avatar(s, ui) {
  if (ui.make) return `<div class="page"><div class="head"><h1>Character creator</h1></div><div class="two making"><div class="makerstage"><section class="stage round" aria-label="Live preview">${makerStage(ui.make)}</section><div class="acts"><button class="btn gold" data-act="savelook">${icon('check')}Save</button>${bareSwitch(ui.make)}${resetButton}<button class="btn" data-act="leavemaker">${icon('x')}Cancel</button></div></div>
  <div class="panel" id="maker">${makerControls(ui.make)}</div></div></div>`;
  return wardrobe(s, ui);
}

// ---- dialogs
export const titleRow = (s, t) => { const has = s.titles.includes(t.id), on = (s.title ?? s.titles.at(-1)) === t.id; return `<li class="titlerow k-${t.rarity} ${has ? '' : 'no'}"><span><b>${t.name}</b><small>${rarityTag(t.rarity)} ${t.retired ? 'From the early days of I-R-L' : has ? 'Earned' : need(t)}</small></span>${on ? '<span class="on">Equipped</span>' : has ? `<button class="opt" data-act="title" data-id="${t.id}">Equip</button>` : icon('lock')}</li>`; };
export function titlesSheet(s) {
  const mine = TITLES.filter(t => s.titles.includes(t.id)), rest = TITLES.filter(t => !t.retired && !s.titles.includes(t.id));
  return `${sheetHead('Titles')}<p class="soft">Titles you earn are yours forever.</p><ul class="hist">${mine.map(t => titleRow(s, t)).join('')}</ul><h3>Still to earn</h3><ul class="hist">${rest.map(t => titleRow(s, t)).join('')}</ul>`;
}
// With no search and no filter, the list leads with what this player logs most.
// Typed text first offers known activities it might mean, so one deed is not logged twice under two names.
export function logList(s, q, view, now, max = PAGE) {
  const m = q.trim(), uses = usesOf(s), like = m.length > 1 ? lookalikes(s, m) : []; let found;
  if (m) { const near = new Set(like.map(a => a.id)); found = [...search(s, m), ...recentFree(s, 20).filter(a => a.name.toLowerCase().includes(m.toLowerCase()))].filter(a => !near.has(a.id)); }
  else if (view) { found = view === 'recent' ? recents(s) : pool(s, view); if (CATEGORIES[view]) found = found.map(a => [uses(a), a]).sort((x, y) => y[0] - x[0]).map(x => x[1]); }
  else found = [...s.activities.filter(a => !a.archived && !finished(s, a) && uses(a)), ...recentFree(s)].sort((x, y) => uses(y) - uses(x)).slice(0, 16);
  const rows = list => `<ul class="list">${list.map(x => row(x, { extra: true, fav: x.a.loose ? [] : s.favorites })).join('')}</ul>`;
  let list = withStatus(s, found.filter(a => !finished(s, a)), now); const total = list.length, cap = m && max === PAGE ? (like.length ? 3 : 8) : max;
  [{ rows: list }] = steady('log', `${view}|${m}`, [{ key: 'all', rows: m || view === 'recent' ? list : list.sort(available) }], m || view ? cap : 7);
  return (like.length ? `<h3>Is it one of these?</h3>${rows(withStatus(s, like, now))}` : '') + (list.length ? `<h3>${m ? (like.length ? 'Also close' : 'Matches') : CATEGORIES[view]?.name ?? VIEWS[view] ?? 'Your usual deeds'}</h3>${rows(list)}${m || view ? more('logmore', total - list.length) : ''}` : view && !m ? `<p class="soft">${EMPTY[view] ?? ''}</p>` : '');
}
// Free check-in: shown as soon as something is typed. f: { cat, effort, sure }. When the words are close to a known
// activity, the player says it is different before a new one is made.
export function logFree(s, q, f, now) {
  const name = q.trim(); if (name.length < 2) return '';
  const { activity: a, known } = freeActivity(s, name, f.cat, f.effort), st = status(s, a, now), e = EFFORTS[a.effort], pays = st.state === 'ready';
  const have = known || s.history.some(x => x.aid === a.id);
  if (!have && f.sure !== name && lookalikes(s, name).length) return `<button class="btn wide" data-act="freenew">${icon('plus')}None of these. Log it as something new</button>`;
  const pick = (act, map, cur, label) => Object.entries(map).map(([k, v]) => `<button type="button" class="opt" data-act="${act}" data-id="${k}" ${pressed(cur === k)}>${label(v)}</button>`).join('');
  const pause = justLogged(st, now), why = st.state === 'unpaid' && st.why === 'cap' ? `${CATEGORIES[a.cat].stat} rewards are full today.` : st.state === 'cooldown' ? `You already logged this. It pays again in ${duration(st.wait)}.` : st.state === 'done' ? `${doneNote(a, st)}.` : 'This already paid out.';
  return `<div class="panel free"><h3>${have ? 'You already have this one' : 'One-off deed'}</h3><p class="freename">${esc(known ? a.name : name)}</p>
  ${have ? `<p class="soft">${known ? '' : 'You logged this before as a one-off deed. '}It counts as your ${CATEGORIES[a.cat].name} activity, with the same rewards and limits however you log it.</p>` : `<fieldset><legend>Category</legend><div class="opts">${pick('freecat', CATEGORIES, f.cat, v => v.name)}</div></fieldset><fieldset><legend>Effort</legend><div class="opts">${pick('freeeffort', EFFORTS, f.effort, v => `${v.name} <span class="num">${v.coins}</span>`)}</div><p class="soft">${e.size}. ${e.hint}.</p></fieldset>`}
  ${st.state === 'done' && a.schedule === 'once' ? '<p class="soft">You finished this goal already.</p>' : pause ? `<p class="soft">${icon('check')}You logged this a moment ago.${st.state === 'cooldown' ? ` It pays again in ${duration(st.wait)}.` : ''}</p>` : `<button class="btn gold wide" data-act="free">${icon('plus')}${pays ? `<span>Check in: +${st.coins} coins, +${e.xp} hero XP, +${e.xp} ${CATEGORIES[a.cat].stat} XP</span>` : 'Record without a reward'}</button>${st.short ? `<p class="soft">${shortNote(a, st)}XP is paid in full.</p>` : ''}${pays ? '' : `<p class="soft">${why} It still counts in your history.</p>`}`}
  ${known ? '' : `<p class="soft">A one-off deed is recorded once. You will find it under Recent, not under My own.</p><button class="btn wide" data-act="reuse" data-id="">${icon('pin')}Make a reusable activity instead</button>`}</div>`;
}
export const logFrame = (s, cat, now, live) => `<div class="sheettop">${sheetHead('What did you do?')}<div class="searchline"><input type="search" id="log-q" aria-label="Search activities or type your own" placeholder="Search, or type anything you did" maxlength="${LIMITS.nameLength}" autocomplete="off" enterkeyhint="done"></div></div><div class="scroll"><div id="log-private">${privateToggle(s, live)}</div><div id="log-cats">${logCats(cat)}</div><div id="log-list">${logList(s, '', cat, now)}</div><div id="log-free"></div></div>`;
export const logCats = cat => `<div class="chips tight" role="group" aria-label="Lists">${[['', 'Usual'], ['fav', 'Favorites'], ['recent', 'Recent']].map(([k, n]) => `<button class="chip small" data-act="logcat" data-id="${k}" ${pressed(cat === k)}>${n}</button>`).join('')}</div>${catGrid('logcat', cat)}`;
export const logPrivate = privateToggle;

// Shown in the editor when a new activity looks like one that exists.
export const editorLike = list => `<p><b>Is it one of these?</b> Using it keeps your history and rewards in one place.</p><ul class="hist">${list.map(a => `<li><span class="grow"><b>${esc(a.name)}</b><small>${CATEGORIES[a.cat].name}</small></span><button type="button" class="opt" data-act="usethis" data-id="${a.id}">Use this</button></li>`).join('')}</ul><button type="button" class="btn wide" data-act="itsnew">No, mine is different</button>`;
// How much of an activity's usual pay its category has left today, when that is less.
const roomLine = (s, cat, coins) => { const c = CATEGORIES[cat], room = roomFor(indexToday(s, Date.now()), cat); return room >= coins ? '' : room ? ` Today only ${room} ${c.stat} coins are left.` : ` ${c.stat} is full for today, so it starts paying tomorrow.`; };
export function editor(d, isNew, s) {
  const e = EFFORTS[d.effort], pick = (name, map, cur) => `<div class="opts">${Object.entries(map).map(([k, v]) => `<button type="button" class="opt" data-act="draft" data-key="${name}" data-id="${k}" ${pressed(cur === k)}>${v.name}</button>`).join('')}</div>`;
  return `${sheetHead(isNew ? 'New activity' : 'Edit activity')}<form id="edit-form" class="dlg bare" novalidate>
  <label class="f">Name<input type="text" id="ed-name" maxlength="${LIMITS.nameLength}" value="${esc(d.name)}" autocomplete="off" placeholder="Water the plants"></label>
  <label class="f">Description (optional)<textarea id="ed-note" rows="2" maxlength="${LIMITS.noteLength}" placeholder="Anything that helps you do it">${esc(d.flavor)}</textarea></label>
  <fieldset><legend>Category</legend>${pick('cat', CATEGORIES, d.cat)}<p class="soft">Trains ${CATEGORIES[d.cat].stat}.</p></fieldset>
  <fieldset><legend>Effort</legend>${pick('effort', EFFORTS, d.effort)}<p class="soft">${e.size}. ${e.hint}. Pays <b class="ink">${e.coins} ${coin} and ${e.xp} XP</b>.${roomLine(s, d.cat, e.coins)}</p></fieldset>
  ${d.effort === 'grand' ? '' : `<fieldset><legend>How often</legend>${pick('schedule', SCHEDULES, d.schedule)}<p class="soft">${SCHEDULES[d.schedule].hint}.</p></fieldset>`}
  ${d.schedule === 'repeat' && d.effort !== 'grand' ? `<div class="pair"><label class="f">Cooldown (minutes)<input type="number" id="ed-cool" inputmode="numeric" value="${d.cooldown}"></label><label class="f">Rewards per day<input type="number" id="ed-max" inputmode="numeric" value="${d.max}"></label></div>` : ''}
  ${d.schedule === 'few' && d.effort !== 'grand' ? `<label class="f">Rewarded days per week<input type="number" id="ed-week" inputmode="numeric" min="1" max="${LIMITS.perWeek}" value="${Math.min(d.max, LIMITS.perWeek)}"></label>` : ''}
  <fieldset><legend>Icon</legend><div class="icons">${d.icons.map(i => `<button type="button" data-act="draft" data-key="icon" data-id="${i}" ${pressed(d.icon === i)} aria-label="${i}">${icon(i)}</button>`).join('')}</div></fieldset>
  <fieldset><legend>Pin to Home</legend><div class="opts">${[['', 'Not pinned'], ...PLANS.filter(k => plansFor(d.effort === 'grand' ? { schedule: 'once' } : d).includes(k)).map(k => [k, PLAN[k].name])].map(([k, n]) => `<button type="button" class="opt" data-act="draft" data-key="plan" data-id="${k}" ${pressed((d.plan ?? '') === k)}>${n}</button>`).join('')}</div></fieldset>
  <label class="f">Due date (optional)<input type="date" id="ed-due" min="${d.minDue}" value="${d.due ?? ''}"></label><p class="soft">Only a reminder. Nothing is lost if the day goes by.</p>
  <label class="switch"><input type="checkbox" id="ed-private" ${d.private ? 'checked' : ''}>Never share this with friends</label>
  <p class="soft">${s.privacy.share[d.cat] ? 'If shared, friends see the stat you trained. They never see a name you typed.' : `${CATEGORIES[d.cat].name} is private for you already.`}</p>
  ${isNew ? '' : '<p class="soft">What you logged and earned stays as it is. If you loosen how often it pays, that starts once the day, week or month you were already paid for is over.</p>'}
  <p class="err" id="ed-err" role="alert"></p><div id="ed-like" class="list"></div>
  <div class="acts">${isNew || !s.activities.some(a => a.id === d.id) ? '' : `<button type="button" class="btn bad" data-act="delete" data-id="${d.id}">${CATALOG_BY_ID[d.id] ? 'Undo my changes' : 'Delete'}</button>${CATALOG_BY_ID[d.id] ? '' : `<button type="button" class="btn" data-act="archive" data-id="${d.id}">Archive</button>`}`}<button class="btn gold">${isNew ? 'Create activity' : 'Save changes'}</button></div></form>`;
}

export const welcome = (s, m, name) => `<div class="scroll" data-stay><div class="preview sticky">${makerStage(m)}</div><div class="hello"><h1 id="sheet-title">Create your hero</h1><p class="soft">Every change is free, now and later.</p></div>
<div class="namerow"><label class="f">Your name<input type="text" id="hero-name" maxlength="${LIMITS.playerNameLength}" value="${esc(name)}" placeholder="Hero" autocomplete="off"></label>${resetButton}</div>
<div id="maker">${makerControls(m)}</div>
</div><div class="sheetfoot"><button class="btn gold wide" data-act="begin">Begin the journey</button></div>`;

// The large celebration is kept for titles, treasures, rare achievements and every fifth level. Smaller wins get a toast.
export const isMilestone = r => !!(r.titles.length || r.items.length || (r.levelUp && r.levelUp % 5 === 0) || r.ach.some(a => !['common', 'uncommon'].includes(a.rarity)));
export const shopNews = (s, level) => COSMETICS.filter(c => !c.reward && c.level === level && !owns(s, c.id));
export function celebrate(s, { levelUp, titles, items, ach = [] }) {
  const news = levelUp ? shopNews(s, levelUp).slice(0, 4) : [], t = titles.at(-1), feats = ach.filter(a => !['common', 'uncommon'].includes(a.rarity)), RANK = Object.keys(RARITIES);
  const top = [...titles, ...items, ...feats].sort((a, b) => RANK.indexOf(b.rarity) - RANK.indexOf(a.rarity))[0], grand = top && ['legendary', 'mythic'].includes(top.rarity), lead = grand ? top : null;
  const text = lead ? (lead.slot ? 'A treasure few will ever hold.' : lead.stat ? `${CATEGORIES[lead.stat].stat} ${lead.level}. Few heroes walk this far.` : 'A feat for the songbooks.') : levelUp ? `Your real life made ${esc(s.name)} stronger.` : t ? 'A new title is yours, forever.' : items.length ? 'A new treasure is yours.' : 'A feat worth remembering.';
  return `<div class="levelup dlg bare k-${top?.rarity ?? 'legendary'} ${grand ? 'grand' : ''}"><div class="preview framed"><span class="rays"></span>${figure(s, undefined, { fx: true })}</div><p class="big" id="sheet-title">${lead ? lead.name : levelUp ? `Level ${levelUp}` : (t ?? items[0] ?? feats[0]).name}</p>
  <p>${text}</p>
  <ul class="hist">${levelUp && lead ? `<li><span><b>Hero level ${levelUp}</b><small>Your real life made ${esc(s.name)} stronger.</small></span></li>` : ''}${feats.map(a => `<li>${badge(a.icon, a.rarity)}<span class="grow"><b>${a.name}</b><small>${rarityTag(a.rarity)} achievement</small></span></li>`).join('')}${titles.map(x => `<li>${badge(x.level ?? 'crown', x.rarity, { stat: x.stat })}<span class="grow"><b>${x.name}</b><small>${rarityTag(x.rarity)} title${x.stat ? ` for ${CATEGORIES[x.stat].stat} ${x.level}` : ''}</small></span>${(s.title ?? s.titles.at(-1)) === x.id ? '<span class="on">Equipped</span>' : `<button class="opt" data-act="title" data-id="${x.id}">Equip</button>`}</li>`).join('')}
  ${items.map(c => `<li><span class="thumb k-${c.rarity}">${preview(s, c)}</span><span class="grow"><b>${c.name}</b><small>${rarityTag(c.rarity)} treasure</small></span>${s.equipped[c.slot] === c.id ? '<span class="on">Equipped</span>' : `<button class="opt" data-act="wear" data-id="${c.id}">Equip</button>`}</li>`).join('')}
  ${news.map(c => `<li><span class="thumb k-${c.rarity}">${preview(s, c)}</span><span class="grow"><b>${c.name}</b><small>Now in the shop</small></span></li>`).join('')}</ul><button class="btn gold" data-act="close">Onward</button></div>`;
}
// ---- the welcome page
const dress = (look, eq) => ({ look: { ...PRESETS[look].look }, equipped: { ...DEFAULT_EQUIP, ...eq } });
export const CAST = [
  ['Starlit wizard', dress('elf', { hat: 'hat-wizard', shirt: 'shirt-rune', jacket: 'jacket-oracle', pants: 'pants-moon', shoes: 'shoes-felt', held: 'acc-staff', pet: 'pet-cat', back: 'back-hope' })],
  ['Keeper of the flame', dress('orc', { jacket: 'jacket-titan', pants: 'pants-squire', shoes: 'shoes-tall', held: 'journey-inferno', back: 'journey-cape' })],
  ['Alien, black tie', dress('alien', { jacket: 'jacket-tux', pants: 'pants-tux', hat: 'hat-tophat', shoes: 'shoes-gold', pet: 'acc-drake' })],
  ['Weekend ranger', dress('human', { hat: 'hat-feather', shirt: 'shirt-stripe', jacket: 'jacket-ranger', pants: 'pants-shorts', shoes: 'shoes-strider', back: 'back-pack', held: 'acc-lantern' })],
].map(([name, p]) => ({ name, ...p, equipped: Object.fromEntries(Object.entries(p.equipped).map(([k, id]) => [k, id && BY_ID[id]?.slot === k ? id : k in DEFAULT_EQUIP ? DEFAULT_EQUIP[k] : null])) }));
export const castFigure = i => `${hero(CAST[i].look, CAST[i].equipped, { label: `Example hero: ${CAST[i].name}`, rich: true })}<div class="who"><b>${CAST[i].name}</b><span class="dots">${CAST.map((c, k) => `<button data-act="cast" data-id="${k}" ${pressed(k === i)} aria-label="Show ${c.name}"></button>`).join('')}</span></div>`;
const G_LOGO = '<svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
export const googleButton = `<button class="google" data-act="signin">${G_LOGO}<span>Sign in with Google</span></button>`;
export const landing = (ready, invited) => `<div class="landing"><div class="view"><img class="vista pix" src="${artUrl('ui/welcome.png')}" width="480" height="300" alt=""><canvas class="scene even" data-even width="1" height="1" aria-hidden="true"></canvas><div class="mast"><h1>I-R-L</h1><p>Level up your real life.</p></div>
  <div id="cast" class="cast">${castFigure(0)}</div></div>
  <div class="gate">${invited ? '<p class="invited"><b>A friend invited you.</b> Sign in with a new account to accept.</p>' : ''}${googleButton}<p>${ready ? 'Your hero, coins and progress follow you to every device.' : 'With an account, your hero, coins and progress will follow you to every device. Sign-in is not switched on yet.'}</p><button class="btn" data-act="local">Play without an account</button><small>Progress is then saved on this device only. You can move it to an account later.</small></div></div>`;
const totals = s => `<div class="panel bare save"><span class="face">${hero(lookOf(s), s.equipped, { view: CROPS.bust })}</span><div><b>${esc(s.name)}, level ${levelOf(s.xp).level}</b><small>${plural(s.coins, 'coin')}, ${plural(s.history.length, 'activity', 'activities')}, ${plural(COSMETICS.filter(c => (c.price || c.reward) && owns(s, c.id)).length, 'item')}</small></div></div>`;
export const moveSheet = s => `<div data-stay></div><div class="head"><h2 id="sheet-title">Bring your progress along?</h2></div><p>You are signed in, and this account has no hero yet. This one lives on this device:</p>${totals(s)}<p class="soft">Moving takes everything: coins, stats, items, outfits, history and Journey rewards. It happens once.</p><button class="btn gold wide" data-act="move-yes">Move my progress</button><button class="btn wide" data-act="move-no">Start a new hero instead</button><p class="soft">A new hero leaves the one on this device where it is.</p>`;
export const joinSheet = (cloud, local) => `<div data-stay></div><div class="head"><h2 id="sheet-title">Two heroes found</h2></div><p>Your account already has a hero:</p>${totals(cloud)}<p>This device has another:</p>${totals(local)}<p class="soft">They cannot be combined, because the same coins could be counted twice. Nothing is deleted either way.</p><button class="btn gold wide" data-act="join-yes">Continue with my account</button><button class="btn wide" data-act="join-no">Sign out and stay on this device</button>`;
const CLOUD_SAYS = { saved: 'Everything is saved to your account.', saving: 'Saving to your account…', offline: 'You are offline. Changes are kept on this device and upload when you reconnect.' };

export const settings = (s, saved, hasBackup, cloud) => `${sheetHead('Settings')}${saved ? '' : '<p class="err">This browser is blocking storage, so progress will be lost when you close the page. Copy your save below.</p>'}
<button class="btn wide" data-act="feedback">${icon('quill')}Send beta feedback</button>${cloud?.admin ? `<button class="btn wide" data-act="fblist" data-id="new">${icon('scroll')}Read tester feedback</button>` : ''}
<label class="switch"><input type="checkbox" id="calm" ${s.settings.calm ? 'checked' : ''}>Reduce motion</label>
<div class="f"><b id="gfx-label">Graphics</b><div class="chips" role="group" aria-labelledby="gfx-label">${GRAPHICS.map(g => `<button class="chip" data-act="graphics" data-id="${g}" ${pressed(graphics() === g)}>${g[0].toUpperCase() + g.slice(1)}</button>`).join('')}</div><small class="soft">For this device. Low saves battery, High moves the most.</small></div>
<div class="panel bare"><h3>Account</h3>${cloud ? `<p>Signed in${cloud.username ? ` as <b>@${esc(cloud.username)}</b>` : ''}. ${CLOUD_SAYS[cloud.status]}</p><div class="acts"><button class="btn" data-act="syncnow">Save now</button><button class="btn" data-act="signout">Sign out</button></div>` : `<p class="soft">Sign in to keep this hero on every device. You will be asked before anything moves.</p>${googleButton}`}</div>
<div class="panel bare"><h3>Back up your save</h3><p class="soft">${cloud ? 'Your account keeps your save. You can also keep your own copy.' : 'Progress lives only in this browser. Keep a copy somewhere safe.'}</p><div class="acts"><button class="btn" data-act="export">Download file</button><button class="btn" data-act="copy">Copy as text</button></div></div>
${cloud ? '' : `<div class="panel bare"><h3>Restore a save</h3><label class="f">Choose a save file<input type="file" id="import-file" accept=".json,application/json"></label><label class="f" for="import-text">Or paste save text<textarea id="import-text" spellcheck="false"></textarea></label><p class="err" id="import-err" role="alert"></p><button class="btn" data-act="import">Check this save</button>${hasBackup ? '<button class="btn" data-act="restore">Bring back the save you replaced</button>' : ''}</div>`}
<div class="panel bare again"><h3>Start again</h3><p class="soft">Two different things. Both ask first and show exactly what changes.</p><button class="btn" data-act="resetlook1">Reset my character</button><small class="soft">Face and clothes only. Coins, XP and items stay.</small>${cloud ? '<p class="soft">Erasing all progress is not possible while you are signed in, so nothing in your account can be deleted by accident here.</p>' : '<button class="btn bad" data-act="reset">Erase all progress</button><small class="soft">A new game on this device, from zero.</small>'}</div>`;
const fate = (title, cls, list) => `<div class="fate ${cls}"><h3>${title}</h3><ul>${list.map(x => `<li>${icon(cls === 'goes' ? 'x' : 'check')}<span>${x}</span></li>`).join('')}</ul></div>`;
export const resetSheet = (s, all) => all ? `${sheetHead('Erase all progress?')}<p>This starts a new game on this device.</p>
  ${fate('Erased', 'goes', [`${esc(s.name)}, level ${levelOf(s.xp).level}, with look, titles and stats`, `${plural(s.coins, 'coin')} and ${plural(s.purchased.length, 'bought item')}`, `${plural(s.history.length, 'logged activity', 'logged activities')}, achievements, Paths and login rewards`, 'Your own activities, pins, favorites, quests and interests', 'Saved outfits, item colors and wishlist', 'Demo friends, requests and blocks', 'Privacy choices and settings'])}
  ${fate('Kept', 'stays', ['One copy of this save, until you replace a save again. Bring it back from Settings', 'Any Google account and its cloud save. Those are not touched'])}<div class="acts"><button class="btn gold" data-act="close">Keep playing</button><button class="btn bad" data-act="reset-yes">Erase everything</button></div>`
  : `${sheetHead('Reset your character?')}${fate('Reset', 'goes', ['Race, face, hair, body and horns', 'What your hero is wearing now, back to starter clothes'])}
  ${fate('Kept', 'stays', [`${plural(s.coins, 'coin')}, level ${levelOf(s.xp).level} and every stat`, 'Every item, title, achievement and Path', 'Saved outfits, item colors and wishlist', 'Your name, history, quests, friends and settings'])}<div class="acts"><button class="btn" data-act="close">Cancel</button><button class="btn gold" data-act="resetlook-yes">Reset character</button></div>`;
export const saveSummary = s => `${esc(s.name)}, level ${levelOf(s.xp).level}, with ${plural(s.coins, 'coin')}, ${plural(s.history.length, 'activity', 'activities')} recorded and ${plural(s.purchased.length, 'item')} bought`;
