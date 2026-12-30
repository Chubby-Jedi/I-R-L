// The tabs on Home, their pinned activities, and the sheet that pins one.
import { CATEGORIES } from '../data/activities.js';
import { weeklyGoals } from '../core/game.js';
import { pinnedWeekly, plansFor, weeklyQuest } from '../core/quests.js';
import { weekDays } from '../core/time.js';
import { SCHEDULES, EFFORTS } from '../data/config.js';
import { icon, coin } from '../core/icons.js';
import { esc, plural, sheetHead } from './dom.js';
import { bar, emblem, pressed } from './parts.js';

export function weekLeft(now) {
  const s = weekDays(now)[0], end = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7), h = Math.ceil((end - now) / 36e5);
  return h > 48 ? `${Math.floor(h / 24)} days left` : `${plural(h, 'hour')} left`;
}
export function dayLeft(now) {
  const d = new Date(now), m = Math.ceil((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - now) / 6e4);
  return m > 90 ? `${Math.round(m / 60)} hours left` : `${plural(m, 'minute')} left`;
}
const lastDay = now => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth() + 1, 0); };
export const monthEnd = now => lastDay(now).toLocaleDateString([], { month: 'long', day: 'numeric' });
export function monthLeft(now) { const n = lastDay(now).getDate() - new Date(now).getDate(); return n ? `${plural(n + 1, 'day')} left` : dayLeft(now); }
export const PLAN = {
  daily: { name: 'Daily', left: dayLeft, done: 'Done today', on: 'Pinned daily', says: () => 'On the Daily tab, fresh every morning.' },
  weekly: { name: 'Weekly', left: weekLeft, done: 'Done this week', on: 'Pinned weekly', says: () => 'On the Weekly tab, fresh every Monday.' },
  monthly: { name: 'Monthly', left: monthLeft, done: 'Done this month', on: 'Pinned monthly', says: now => `On the Monthly tab. This round runs until ${monthEnd(now)}.` },
};
// The pin of one activity: pressed while it is on, and it always opens the same choices.
export const pinButton = (a, plan) => `<button class="iconbtn pin" data-act="pinsheet" data-id="${esc(a.id)}" ${pressed(!!plan)} aria-label="${plan ? `${PLAN[plan].on}. Change the pin of` : 'Pin'} ${esc(a.name)}" title="${plan ? PLAN[plan].on : 'Pin'}">${icon('pin')}</button>`;
export function pinSheet(a, plan, now, dates = '', st = null) {
  const may = plansFor(a), once = a.schedule === 'once', e = EFFORTS[a.effort], pays = st?.state === 'ready' && !st.short ? `${e.coins} coins and ${e.xp} XP` : st?.state === 'ready' ? `${st.coins} coins and ${st.xp} XP today, all that ${CATEGORIES[a.cat].stat} has left` : st?.why === 'cap' ? `nothing more today, because ${CATEGORIES[a.cat].stat} is full` : `${e.coins} coins and ${e.xp} XP when it is due`;
  return `${sheetHead('Plan this task')}<p class="freename">${esc(a.name)}</p><h3>Pin to Home</h3><div class="list plans">${Object.entries(PLAN).map(([k, p]) => `<button class="btn wide plan" data-act="setpin" data-id="${esc(a.id)}" data-key="${k}" ${pressed(plan === k)} ${may.includes(k) ? '' : 'disabled'}><span><b>${p.name}</b><small>${may.includes(k) ? p.says(now) : `Not for this one. It pays ${SCHEDULES[a.schedule].name.toLowerCase()}.`}</small></span>${plan === k ? icon('check') : ''}</button>`).join('')}
  ${plan ? `<button class="btn wide" data-act="setpin" data-id="${esc(a.id)}" data-key="">${icon('x')}Unpin</button>` : ''}</div>
  <p class="soft">${once ? 'This is a one-time task. It leaves the list once it is done and does not come back.' : 'It comes back each time until you unpin it. Missing one costs nothing.'} A pin never changes the reward: ${pays}. ${SCHEDULES[a.schedule].hint}.</p>${dates}`;
}
// What a card pays if it is done now, by the same status() the rules use. A finished one says what it brought.
function prize(q) {
  const pay = (c, x, more = '') => `<span class="inpay">+${c} ${coin}<span class="sr"> coins</span>${x ? ` +${x} XP` : ''}${more}</span>`, { a, st } = q, each = a?.schedule === 'few' ? ' each time' : '';
  if (!a) return pay(q.coins, 0);
  if (st.state === 'ready') return pay(st.coins, st.xp, each) + (st.short ? ` <span class="less">All that is left of today's ${CATEGORIES[a.cat].stat} coins, instead of ${q.coins}</span>` : '');
  if (st.state === 'unpaid') return `<span class="less">0 ${coin}<span class="sr"> coins</span> now. ${st.why === 'limit' ? 'It paid all it can today' : `${CATEGORIES[a.cat].stat} is full for today`}, you can still record it</span>`;
  return st.last?.coins ? `<span class="inpay">Paid ${st.last.coins} ${coin}<span class="sr"> coins</span>${each}</span>` : 'Written down';
}
// One weekly quest or goal: what it pays, how far along it is, how long is left, and its pin.
export function weekCard(s, q, now, { pinned = false, swap = false, tight = false, plan = 'weekly' } = {}) {
  const color = q.a ? CATEGORIES[q.a.cat].color : 'var(--gold)', ready = q.a && !q.done && q.st.state === 'ready', done = q.done || (q.a && ['done', 'cooldown'].includes(q.st.state));
  const button = !q.a ? '' : ready ? `<button class="do" data-act="complete" data-id="${esc(q.a.id)}" aria-label="Complete ${esc(q.name)}">${icon('check')}</button>`
    : !q.done && q.st.state === 'unpaid' ? `<button class="opt record" data-act="complete" data-id="${esc(q.a.id)}" aria-label="Record ${esc(q.name)} without a reward">Record</button>` : `<span class="do done" role="img" aria-label="Completed">${icon('check')}</span>`;
  return `<li class="row wquest ${done ? 'is-done' : 'is-ready'}" ${q.a ? `data-row="${esc(q.a.id)}"` : ''} style="--c:${color}">${q.a ? emblem(q.a.cat, q.a.icon) : `<span class="goalmark">${icon('flag')}</span>`}<div class="txt"><b>${esc(q.name)}</b><small>${prize(q)} · ${q.done ? PLAN[plan].done : q.a?.schedule === 'few' && q.st.state === 'done' ? 'Done today, pays again tomorrow' : PLAN[plan].left(now)}${q.a?.schedule === 'once' ? ' · One time' : ''}</small>
  ${q.a && q.target < 2 ? '' : `<div class="prog">${bar(q.value, q.target, q.done ? 'var(--good)' : color, `Progress on ${esc(q.name)}`)}<span class="num">${q.value} of ${q.target}</span></div>`}
  ${q.done || tight ? '' : `<div class="mini"><button class="opt" data-act="${q.a ? 'pinsheet' : 'weekpin'}" data-id="${esc(q.id)}" ${pressed(pinned)} aria-label="${pinned ? 'Unpin' : 'Pin'} ${esc(q.name)}">${icon('pin')}${pinned ? 'Unpin' : 'Pin'}</button>${swap && q.a ? `<button class="opt" data-act="questmenu" data-id="${esc(q.a.id)}" data-key="weekly" aria-label="Swap ${esc(q.name)}">${icon('dice')}Swap</button>` : ''}</div>`}</div>${!tight ? '' : q.a ? pinButton(q.a, plan) : `<button class="iconbtn unpin" data-act="weekpin" data-id="${esc(q.id)}" aria-label="Unpin ${esc(q.name)}" title="Unpin">${icon('pin')}</button>`}${button}</li>`;
}
export const pinnedSection = (s, now, list, plan, all = list.length) => `<section class="list pinned"><div class="head"><h2>${icon('pin')}Pinned</h2><span class="soft">${all ? `${all - list.length} of ${all} done` : ''}</span></div>${list.length ? `<ul class="list">${list.map(q => weekCard(s, q, now, { tight: true, plan })).join('')}</ul>` : all ? '<p class="soft">Everything you pinned is done. It is under Completed.</p>' : `<p class="soft">Nothing pinned for the ${plan === 'weekly' ? 'week' : 'month'}. Tap the <span class="inicon">${icon('pin')}</span><span class="sr">pin</span> on any activity and choose ${plan === 'weekly' ? 'Weekly' : 'By the end of the month'}.</p>`}</section>`;
export const homeTabs = (tab, open) => `<div class="hometabs" role="group" aria-label="Quests">${[['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']].map(([k, n]) => `<button data-act="hometab" data-id="${k}" ${pressed(tab === k)}>${n}<span class="num count">${open[k]}<span class="sr"> open</span></span></button>`).join('')}</div>`;
export function weeklyGoalList(s, now, sum, idx) {
  const pins = new Set(pinnedWeekly(s, now, idx).map(q => q.id)), goals = weeklyGoals(s, now, sum);
  return `<section class="list"><div class="head"><h2>Goals for the week</h2><span class="soft">Pay out on their own</span></div><ul class="list">${goals.map(g => weekCard(s, weeklyQuest(s, 'goal-' + g.id, now, idx, goals), now, { pinned: pins.has('goal-' + g.id) })).join('')}</ul></section>`;
}
