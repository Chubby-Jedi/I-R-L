// The Quest Journal screen, today's focus on Home, and the due date part of the pin sheet. View state lives in ui.journal.
import { CATEGORIES } from '../data/activities.js';
import { LIMITS } from '../data/config.js';
import { FILTERS, SPANS, agenda, at, calendar, dueList, dueOf, filtered, focus, focusChoices, focusIds, setDue, shift, step, toggleFocus, within } from '../core/journal.js';
import { coinsOf, findActivity } from '../core/game.js';
import { planOf } from '../core/quests.js';
import { dayKey, daysBetween, weekKey } from '../core/time.js';
import { icon } from '../core/icons.js';
import { $, esc, openSheet, plural, sheetHead, toast } from './dom.js';
import { emblem, more, pressed } from './parts.js';
import { deeds, row } from './screens.js';
import { steady } from './steady.js';

export const freshJournal = () => ({ span: 'day', day: '', f: { ...FILTERS }, filters: false, max: 20 });
const say = (day, o) => new Date(at(day)).toLocaleDateString([], o), long = day => say(day, { weekday: 'long', month: 'long', day: 'numeric' });
export function dueWords(day, now) {
  const n = daysBetween(dayKey(now), day); if (n < 0) return `From ${say(day, { month: 'short', day: 'numeric' })}, no rush`;
  return n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : n < 7 ? `Due ${say(day, { weekday: 'long' })}` : `Due ${say(day, { month: 'short', day: 'numeric' })}`;
}
const marks = (s, now, tight) => { const f = tight ? [] : focusIds(s, now); return x => { const d = x.due ?? dueOf(s, x.a.id, now); return `${f.includes(x.a.id) ? `<span class="mark focus">${icon('star')}Focus</span>` : ''}${d ? `<span class="mark">${icon('clock')}${dueWords(d, now)}</span>` : ''}`; }; };
const taskList = (s, list, now, tight) => { const m = marks(s, now, tight); return `<ul class="list">${list.map(x => row(x, { plans: tight ? null : a => planOf(s, a, now), marks: m(x), focusDone: !!x.done })).join('')}</ul>`; };

function days(s, j, day, now) {
  const today = dayKey(now), list = calendar(s, j.span, day, now), narrow = list.slice(0, 7).map(x => `<span aria-hidden="true">${say(x.day, { weekday: 'narrow' })}</span>`).join('');
  return `<div class="cal by-${j.span}">${narrow}${list.map(x => `<button data-act="jday" data-id="${x.day}" class="${x.out ? 'out' : ''} ${x.day === today ? 'now' : ''} ${x.deeds ? 'did' : ''}" ${pressed(j.span === 'day' && x.day === day)} aria-label="${long(x.day)}${x.day === today ? ', today' : ''}. ${plural(x.deeds, 'deed')}${x.due ? `, ${x.due} due` : ''}"><b class="num">${Number(x.day.slice(-2))}</b><i>${x.deeds ? `<span class="n num">${x.deeds}</span>` : ''}${x.due ? icon('flag') : ''}</i></button>`).join('')}</div>`;
}
function focusPanel(s, now, home = false) {
  const list = focus(s, now), done = list.filter(x => x.done).length; if (home && !list.length) return '';
  return `<section class="panel focusbox"><div class="head"><div><h2>${icon('star')}Today's focus</h2><small class="soft">${list.length ? done === list.length ? 'All of it done. The rest of the day is yours.' : `${done} of ${list.length} done` : 'Up to three things that matter most today'}</small></div><button class="btn" data-act="focuspick">${list.length ? 'Change' : 'Choose'}</button></div>${list.length ? taskList(s, list, now, true) : ''}</section>`;
}
export const focusOnHome = (s, now) => focusPanel(s, now, true);
const chip = (key, on, name) => `<button class="chip" data-act="jfilter" data-id="${key}" ${pressed(on)}>${name}</button>`;
function filters(j) {
  const f = j.f, n = (f.cat ? 1 : 0) + (f.state !== 'all' ? 1 : 0) + (f.due !== 'any' ? 1 : 0) + f.pinned + f.fav, pick = (id, label, opts, cur) => `<label class="f">${label}<select id="${id}">${opts.map(([v, t]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  return `<details class="panel fold jfilters" data-fold="jfilters" ${j.filters ? 'open' : ''}><summary>${icon('search')}<span class="grow"><b>Filter</b><small>${n ? `${plural(n, 'filter')} on` : 'Showing everything'}</small></span>${icon('chevron')}</summary><div class="list"><div class="chips">${chip('pinned', f.pinned, 'Pinned')}${chip('fav', f.fav, 'Favorites')}${n ? `<button class="chip" data-act="jclear">${icon('x')}Clear</button>` : ''}</div>
  <div class="fgrid">${pick('jf-cat', 'Category', [['', 'All categories'], ...Object.entries(CATEGORIES).map(([k, c]) => [k, c.name])], f.cat)}${pick('jf-state', 'Status', [['all', 'Open and done'], ['open', 'Open'], ['done', 'Completed']], f.state)}${pick('jf-due', 'Due date', [['any', 'Any'], ['dated', 'Has a due date'], ['today', 'Due by today'], ['week', 'Due this week'], ['none', 'No due date']], f.due)}</div></div></details>`;
}
export function journal(s, ui, now) {
  const j = ui.journal ??= freshJournal(), today = dayKey(now), day = j.day || today, all = agenda(s, j.span, day, now, { favorites: j.f.fav }), some = filtered(s, all, j.f, now), focused = new Set(j.span === 'day' && all.current ? focusIds(s, now) : []);
  const name = j.span === 'day' ? (day === today ? 'Today' : day === shift(today, 1) ? 'Tomorrow' : day === shift(today, -1) ? 'Yesterday' : say(day, { weekday: 'long' })) : j.span === 'week' ? (all.current ? 'This week' : `Week of ${say(weekKey(at(day)), { month: 'short', day: 'numeric' })}`) : say(day, { month: 'long', year: 'numeric' });
  const rows = steady('journal', `${j.span}|${day}|${JSON.stringify(j.f)}`, [{ key: 'due', rows: some.open.filter(x => x.why === 'due') }, { key: 'pin', rows: some.open.filter(x => x.why === 'pin' && !focused.has(x.a.id)) }, { key: 'idea', rows: some.open.filter(x => ['idea', 'fav'].includes(x.why) && !focused.has(x.a.id)) }]), G = Object.fromEntries(rows.map(g => [g.key, g.rows.filter(x => !focused.has(x.a.id))]));
  const part = (key, title, hint = '') => G[key].length ? `<section class="list"><div class="head"><h2>${title}</h2>${hint ? `<span class="soft">${hint}</span>` : ''}</div>${taskList(s, G[key], now)}</section>` : '';
  const none = !some.open.length && !focused.size, later = dueList(s, now).filter(x => !within(j.span, x.day, day) && x.day > day).slice(0, 4), pay = some.done.reduce((n, e) => n + coinsOf(e), 0);
  return `<div class="page journal"><div class="head"><div><h1>Quest Journal</h1><small class="soft">Everything here is optional.</small></div><button class="btn gold" data-act="edit" data-id="" data-key="${day >= today ? day : ''}">${icon('plus')}New task</button></div>
  <div class="journalgrid"><div class="list"><div class="hometabs" role="group" aria-label="View">${SPANS.map(k => `<button data-act="jspan" data-id="${k}" ${pressed(j.span === k)}>${{ day: 'Day', week: 'Week', month: 'Month' }[k]}</button>`).join('')}</div>
  <section class="panel calbox"><div class="calhead"><button class="iconbtn back" data-act="jstep" data-id="-1" aria-label="Earlier">${icon('chevron')}</button><div><h2 aria-live="polite">${name}</h2>${j.span === 'day' ? `<small class="soft">${say(day, { month: 'long', day: 'numeric' })}</small>` : ''}</div><button class="iconbtn next" data-act="jstep" data-id="1" aria-label="Later">${icon('chevron')}</button></div>${days(s, j, day, now)}${all.current ? '' : '<button class="chip small" data-act="jday" data-id="">Back to today</button>'}</section>${filters(j)}</div>
  <div class="list">${j.span === 'day' && all.current ? focusPanel(s, now) : ''}
  ${part('due', 'Due', all.current ? '' : say(day, { month: 'short', day: 'numeric' }))}${part('pin', 'Pinned')}${part('idea', j.f.fav ? 'Favorites and suggestions' : 'Suggested', 'If you feel like it')}
  ${none && j.f.state !== 'done' && !(all.past && some.done.length) ? `<div class="panel empty"><p>${JSON.stringify(j.f) !== JSON.stringify(FILTERS) ? 'Nothing open matches these filters.' : all.past ? 'A blank page. Those are allowed.' : all.current ? 'Nothing left open. Go enjoy that.' : 'Nothing is due here. Give a task a date with its pin.'}</p></div>` : ''}
  ${j.f.state === 'open' ? '' : `<details class="panel fold" data-fold="jdone" ${j.done ?? (all.past || j.f.state === 'done') ? 'open' : ''}><summary>${icon('check')}<span class="grow"><b>Completed</b><small>${some.done.length ? `${plural(some.done.length, 'deed')}, ${pay.toLocaleString()} coins` : 'Nothing logged here'}</small></span>${icon('chevron')}</summary><div class="list">${some.done.length ? deeds(s, some.done.slice(0, j.max), now) : ''}${more('jmore', some.done.length - j.max)}</div></details>`}
  ${later.length ? `<section class="panel"><h2>Coming up</h2><ul class="hist">${later.map(x => `<li><button class="linkrow" data-act="jday" data-id="${x.day}">${emblem(x.a.cat, x.a.icon)}<span class="grow"><b>${esc(x.a.name)}</b><small>${dueWords(x.day, now)}</small></span></button></li>`).join('')}</ul></section>` : ''}</div></div></div>`;
}
export function focusSheet(s, now) {
  const on = focusIds(s, now), list = [...on.map(id => ({ a: findActivity(s, id) })), ...focusChoices(s, now).filter(x => !on.includes(x.a.id))].slice(0, 40);
  return `${sheetHead("Today's focus")}<p>Pick up to ${LIMITS.focus}. They sit at the top of Home and the Journal until midnight, and pay what they always pay.</p><p class="soft" role="status">${on.length} of ${LIMITS.focus} chosen</p><ul class="list">${list.map(({ a }) => `<li><button class="btn wide plan" data-act="focuson" data-id="${esc(a.id)}" data-key="list" ${pressed(on.includes(a.id))} ${on.length >= LIMITS.focus && !on.includes(a.id) ? 'disabled' : ''}><span><b>${esc(a.name)}</b><small>${CATEGORIES[a.cat].name}</small></span>${icon(on.includes(a.id) ? 'check' : 'plus')}</button></li>`).join('')}</ul><button class="btn gold wide" data-act="close">Done</button>`;
}
// A task can have a pin and a date at once. When they point at different weeks or months, that is said in words.
function both(plan, due, now) {
  const span = { daily: 'day', weekly: 'week', monthly: 'month' }[plan]; if (within(span, due, dayKey(now))) return '';
  const where = span === 'month' ? `in ${say(due, { month: 'long' })}` : span === 'week' ? `in the week of ${say(weekKey(at(due)), { month: 'short', day: 'numeric' })}` : `on ${say(due, { month: 'short', day: 'numeric' })}`;
  return `<p class="note">${icon('pin')}<span>The pin keeps this on your ${{ day: 'Daily', week: 'Weekly', month: 'Monthly' }[span]} tab now. The date shows up ${where}. Doing it once settles both.</span></p>`;
}
// The second half of the pin sheet: a due date and today's focus.
export function dateParts(s, a, now) {
  const today = dayKey(now), due = dueOf(s, a.id, now), plan = planOf(s, a, now), on = focusIds(s, now).includes(a.id), sat = shift(weekKey(now), 5), quick = [[today, 'Today'], [shift(today, 1), 'Tomorrow'], [sat > shift(today, 1) ? sat : shift(sat, 7), sat > shift(today, 1) ? 'Saturday' : 'Next Saturday']];
  return `<section class="list dates"><h3>${icon('clock')}Due date</h3><p class="soft">One day you choose. It has nothing to do with the pin above.</p><div class="opts">${quick.map(([d, n]) => `<button class="opt" data-act="setdue" data-id="${esc(a.id)}" data-key="${d}" ${pressed(due === d)}>${n}</button>`).join('')}${due ? `<button class="opt" data-act="setdue" data-id="${esc(a.id)}" data-key="">${icon('x')}No date</button>` : ''}</div><label class="f">Or pick a day<input type="date" id="due-day" data-id="${esc(a.id)}" min="${today}" value="${due}"></label><p class="soft">${due ? `${dueWords(due, now)}. ` : ''}A date is a reminder to yourself. Nothing is taken away if it passes.</p>${plan && due ? both(plan, due, now) : ''}
  <button class="btn wide plan" data-act="focuson" data-id="${esc(a.id)}" data-key="pin" ${pressed(on)}><span><b>${on ? "In today's focus" : "Add to today's focus"}</b><small>Three at most, until midnight</small></span>${icon(on ? 'check' : 'star')}</button></section>`;
}
export function journalActions({ ui, state, act, render, pinAgain }) {
  const j = () => ui.journal ??= freshJournal(), go = (o, sel) => { Object.assign(j(), { max: 20 }, o); render(); if (sel) $(sel)?.focus({ preventScroll: true }); };
  const due = (id, day) => { if (act(s => setDue(s, id, day, Date.now())).ok === false) return; pinAgain(id); toast(day ? dueWords(day, Date.now()) : 'Date removed', findActivity(state(), id)?.name ?? '', null, 2500); };
  return {
    jspan: d => go({ span: d.id }, `[data-act=jspan][data-id=${d.id}]`), jstep: d => go({ done: undefined, day: step(j().span, j().day || dayKey(Date.now()), Number(d.id)) }, `[data-act=jstep][data-id="${d.id}"]`),
    jday: d => go({ done: undefined, day: d.id === dayKey(Date.now()) ? '' : d.id, ...(d.id ? { span: 'day' } : {}) }, d.id ? `[data-act=jday][data-id="${d.id}"]` : '.cal .now'),
    jfilter: d => { const f = j().f; go({ f: { ...f, [d.id]: !f[d.id] } }, `[data-act=jfilter][data-id=${d.id}]`); }, jclear: () => go({ f: { ...FILTERS } }, '.jfilters summary'), jmore: () => { j().max += 20; render(); },
    focuspick: () => openSheet(focusSheet(state(), Date.now())),
    focuson: d => { if (act(s => toggleFocus(s, d.id, Date.now())).ok === false) return; if (d.key === 'pin') return pinAgain(d.id); const y = $('#sheet').scrollTop; openSheet(focusSheet(state(), Date.now())); $('#sheet').scrollTop = y; $(`#sheet [data-act=focuson][data-id="${CSS.escape(d.id)}"]`)?.focus({ preventScroll: true }); },
    setdue: d => due(d.id, d.key),
    changed: t => { if (t.id === 'due-day') due(t.dataset.id, t.value); const f = { 'jf-cat': 'cat', 'jf-state': 'state', 'jf-due': 'due' }[t.id]; if (f) go({ f: { ...j().f, [f]: t.value }, done: undefined }, '#' + t.id); },
  };
}
