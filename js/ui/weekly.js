// The Weekly tab on Home, and the quests a player pinned from it.
import { CATEGORIES } from '../data/activities.js';
import { weeklyGoals } from '../core/game.js';
import { pinnedWeekly, weeklyQuest } from '../core/quests.js';
import { weekDays } from '../core/time.js';
import { icon, coin } from '../core/icons.js';
import { esc, plural } from './dom.js';
import { bar, emblem, pressed } from './parts.js';

export function weekLeft(now) {
  const s = weekDays(now)[0], end = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7), h = Math.ceil((end - now) / 36e5);
  return h > 48 ? `${Math.floor(h / 24)} days left` : `${plural(h, 'hour')} left`;
}
const prize = q => `<span class="inpay">+${q.coins} ${coin}<span class="sr"> coins</span>${q.xp ? ` +${q.xp} XP` : ''}${q.a?.schedule === 'few' ? ' each time' : ''}</span>`;
// One weekly quest or goal: what it pays, how far along it is, how long is left, and its pin.
export function weekCard(s, q, now, { pinned = false, swap = false, tight = false } = {}) {
  const color = q.a ? CATEGORIES[q.a.cat].color : 'var(--gold)', ready = q.a && q.st.state === 'ready', done = q.done || (q.a && ['done', 'cooldown'].includes(q.st.state));
  const button = !q.a ? '' : ready ? `<button class="do" data-act="complete" data-id="${esc(q.a.id)}" aria-label="Complete ${esc(q.name)}">${icon('check')}</button>`
    : q.st.state === 'unpaid' ? `<button class="opt record" data-act="complete" data-id="${esc(q.a.id)}" aria-label="Record ${esc(q.name)} without a reward">Record</button>` : `<span class="do done" role="img" aria-label="Completed">${icon('check')}</span>`;
  return `<li class="row wquest ${done ? 'is-done' : 'is-ready'}" ${q.a ? `data-row="${esc(q.a.id)}"` : ''} style="--c:${color}">${q.a ? emblem(q.a.cat, q.a.icon) : `<span class="goalmark">${icon('flag')}</span>`}<div class="txt"><b>${esc(q.name)}</b><small>${prize(q)} · ${q.done ? 'Finished this week' : q.a?.schedule === 'few' && q.st.state === 'done' ? 'Done today, pays again tomorrow' : weekLeft(now)}</small>
  <div class="prog">${bar(q.value, q.target, q.done ? 'var(--good)' : color, `Progress on ${esc(q.name)}`)}<span class="num">${q.value} of ${q.target}</span></div>
  ${q.done || tight ? '' : `<div class="mini"><button class="opt" data-act="weekpin" data-id="${esc(q.id)}" ${pressed(pinned)} aria-label="${pinned ? 'Unpin' : 'Pin'} ${esc(q.name)}">${icon('pin')}${pinned ? 'Unpin' : 'Pin'}</button>${swap && q.a ? `<button class="opt" data-act="questmenu" data-id="${esc(q.a.id)}" data-key="weekly" aria-label="Swap ${esc(q.name)}">${icon('dice')}Swap</button>` : ''}</div>`}</div>${tight ? `<button class="iconbtn unpin" data-act="weekpin" data-id="${esc(q.id)}" aria-label="Unpin ${esc(q.name)}" title="Unpin">${icon('pin')}</button>` : ''}${button}</li>`;
}
export const pinnedSection = (s, now, list) => list.length ? `<section class="list pinned"><div class="head"><h2>${icon('pin')}Pinned this week</h2><span class="soft">${weekLeft(now)}</span></div><ul class="list">${list.map(q => weekCard(s, q, now, { tight: true })).join('')}</ul></section>` : '';
export const homeTabs = (tab, open) => `<div class="hometabs" role="group" aria-label="Quests">${[['daily', 'Daily'], ['weekly', 'Weekly']].map(([k, n]) => `<button data-act="hometab" data-id="${k}" ${pressed(tab === k)}>${n}<span class="num count">${open[k]}<span class="sr"> open</span></span></button>`).join('')}</div>`;
export function weeklyGoalList(s, now, sum, idx) {
  const pins = new Set(pinnedWeekly(s, now, idx).map(q => q.id)), goals = weeklyGoals(s, now, sum);
  return `<section class="list"><div class="head"><h2>Goals for the week</h2><span class="soft">Pay out on their own</span></div><ul class="list">${goals.map(g => weekCard(s, weeklyQuest(s, 'goal-' + g.id, now, idx, goals), now, { pinned: pins.has('goal-' + g.id) })).join('')}</ul></section>`;
}
