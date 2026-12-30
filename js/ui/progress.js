// The Progress page, in five parts. It leads with what is nearly done, and keeps the long lists behind filters.
import { CATEGORIES } from '../data/activities.js';
import { ACHIEVEMENTS, TITLES } from '../data/progression.js';
import { RARITIES } from '../data/cosmetics.js';
import { PATHS } from '../data/paths.js';
import { levelOf, summarize } from '../core/game.js';
import { currentTier, indexSteps, pathState } from '../core/tiers.js';
import { nextUp } from '../core/nextup.js';
import { collection } from '../core/collection.js';
import { dayKey, weekKey } from '../core/time.js';
import { icon } from '../core/icons.js';
import { $, esc, plural } from './dom.js';
import { bar, pressed } from './parts.js';
import { medals, statCard } from './path.js';
import { recapPanel } from './recap.js';
import { pathMini } from './climb.js';
import { deeds, goalsPanel, titleRow } from './screens.js';

const PARTS = [['overview', 'Overview'], ['stats', 'Stats'], ['achievements', 'Achievements'], ['titles', 'Titles'], ['history', 'History']];
export const freshProgress = () => ({ part: 'overview', ach: 'open', achQ: '', achMax: 12, titles: 'near', titleCat: '', titleRar: '', titleQ: '', titleMax: 20, q: '', cat: '', from: '', to: '', max: 30 });
const words = t => t.toLowerCase().split(/\s+/).filter(Boolean), hit = (q, text) => { const low = ' ' + text.toLowerCase(); return words(q).every(w => low.includes(' ' + w)); };
const chips = (act, list, on, label) => `<div class="chips" role="group" aria-label="${label}">${list.map(([k, n, c]) => `<button class="chip small" data-act="${act}" data-id="${k}" ${pressed(on === k)}>${n}${c === undefined ? '' : ` <span class="num count">${c}</span>`}</button>`).join('')}</div>`;
const pick = (id, label, value, rows) => `<label class="f">${label}<select id="${id}">${rows.map(([k, n]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
const search = (id, value, label) => `<input type="search" id="${id}" aria-label="${label}" placeholder="${label}" value="${esc(value)}" maxlength="40" autocomplete="off" enterkeyhint="search">`;
const none = text => `<div class="panel empty"><p>${text}</p></div>`;

const GO = { achievement: x => `data-act="toach" data-id="${x.id}"`, stat: x => `data-act="tostat" data-id="${x.id}"`, hero: x => x.item ? `data-act="view" data-id="${x.item}"` : 'data-act="totitles"', set: x => `data-act="setview" data-id="${x.id}"`, wish: x => `data-act="goalgo" data-id="${x.id}"` }, MARK = { achievement: 'trophy', stat: 'star', hero: 'crown', set: 'shirt', wish: 'heart' };
function overview(s, ui, now, sum) {
  const l = levelOf(s.xp), next = nextUp(s, sum), at = { day: dayKey(now), week: weekKey(now) }, steps = indexSteps(s), all = collection(s);
  const active = PATHS.filter(p => !s.paths.hidden.includes(p.id) && currentTier(s, p) && (s.paths.follow.includes(p.id) || s.tiers[p.tiers[0].key] || steps.get(p.id)?.length)).map(p => pathState(s, p, at, steps)).sort((a, b) => s.paths.follow.includes(b.p.id) - s.paths.follow.includes(a.p.id) || b.value / b.tier.need - a.value / a.tier.need);
  return `<section class="panel"><div class="head"><h2>Hero level ${l.level}</h2><span class="soft">${l.need - l.into} XP to level ${l.level + 1}</span></div>${bar(l.into, l.need, '#4f9dff', 'Experience to next level')}</section>
  <section class="list"><h2>Nearly there</h2><ul class="nextup">${next.map(x => `<li><button ${GO[x.kind](x)} class="nextcard"><span class="mark">${icon(x.a?.icon ?? MARK[x.kind])}</span><span class="grow"><span class="top"><b>${esc(x.name)}</b><small class="num">${x.value.toLocaleString()} / ${x.target.toLocaleString()}</small></span>${bar(x.value, x.target, x.kind === 'stat' ? CATEGORIES[x.id].color : 'var(--gold)', esc(x.name))}<small>${x.a ? x.a.text : ''}${x.prize ? `${x.a ? '. Brings' : 'For'} ${esc(x.prize)}` : ''}</small></span></button></li>`).join('')}</ul></section>
  ${recapPanel(s, ui, now)}
  <section class="list"><div class="head"><h2>Active Paths</h2><a class="more" href="#paths">All paths</a></div>${active.length ? `<ul class="list minis">${active.slice(0, 4).map(x => pathMini(s, x)).join('')}</ul>` : '<p class="soft">Pick a Path and take one small step. It will show up here.</p>'}</section>
  ${goalsPanel(s, now, sum)}
  <a class="panel collection" href="#collections"><span class="top"><b>Collections</b><b class="num goldtext">${all.pct}%</b></span>${bar(all.have, all.all, 'var(--gold)', 'Whole collection')}<small>${all.have} of ${all.all} items. See every category</small></a>
  <section class="panel"><h2>Personal records</h2><div class="facts"><div><b>${sum.deeds.toLocaleString()}</b>activities in all</div><div><b>${sum.activeDays}</b>active days in all</div><div><b>${sum.bestDay}</b>most in a day</div><div><b>${sum.bestWeek}</b>most in a week</div><div><b>${sum.bestWeekDays}</b>most active days in a week</div><div><b>${sum.bestDayCoins}</b>most coins in a day</div></div><p class="soft">Days off cost you nothing. These only ever go up.</p></section>`;
}
const stats = (s, ui) => `<p class="soft">Every stat is a road from 1 to 100. Open one to see its titles, treasures and the reward at the summit.</p><div class="stats">${Object.keys(CATEGORIES).map(k => statCard(s, k, ui.road === k)).join('')}</div>`;

export function achList(s, f, sum = summarize(s)) {
  const is = a => s.achievements[a.id] ? 'got' : a.value(sum) > 0 ? 'open' : 'far', list = ACHIEVEMENTS.filter(a => (f.ach === 'all' || is(a) === f.ach) && hit(f.achQ, `${a.name} ${a.text} ${RARITIES[a.rarity].name}`)).sort((a, b) => is(a) === 'got' && is(b) === 'got' ? s.achievements[b.id] - s.achievements[a.id] : b.value(sum) / b.target - a.value(sum) / a.target);
  return `<p class="sr" role="status">${plural(list.length, 'achievement')}</p>${list.length ? medals(s, sum, list.slice(0, f.achMax)) : none(f.achQ ? 'Nothing matches that.' : f.ach === 'got' ? 'Your first one is close. Any deed will do.' : 'Nothing here. That is a good sign.')}${list.length > f.achMax ? `<button class="btn" data-act="partmore" data-id="achMax">Show more (${list.length - f.achMax})</button>` : ''}`;
}
function achievements(s, f, sum) {
  const n = { got: 0, open: 0, far: 0 }; for (const a of ACHIEVEMENTS) n[s.achievements[a.id] ? 'got' : a.value(sum) > 0 ? 'open' : 'far']++;
  return `<div class="searchline">${search('ach-q', f.achQ, 'Search achievements')}</div>${chips('achshow', [['open', 'In progress', n.open], ['got', 'Earned', n.got], ['far', 'Locked', n.far], ['all', 'All', ACHIEVEMENTS.length]], f.ach, 'Which achievements')}<section class="panel" id="ach-list">${achList(s, f, sum)}</section>`;
}

const kindOfTitle = t => t.stat ?? 'other', near = (s, t) => t.stat ? s.catXp[t.stat] : 0;
export function titleList(s, f) {
  let list = TITLES.filter(t => (!t.retired || s.titles.includes(t.id)) && (!f.titleCat || kindOfTitle(t) === f.titleCat) && (!f.titleRar || t.rarity === f.titleRar) && hit(f.titleQ, `${t.name} ${RARITIES[t.rarity].name} ${t.stat ? CATEGORIES[t.stat].stat + ' ' + CATEGORIES[t.stat].name : ''}`));
  const has = t => s.titles.includes(t.id); if (f.titles === 'got') list = list.filter(has).reverse(); else { list = list.filter(t => !has(t)); if (f.titles === 'near') { const first = new Set(); list = list.filter(t => { const k = t.stat ?? ['level', 'collect', 'referral', 'together', 'set', 'achievement', 'tiers', 'journey'].find(x => t[x] !== undefined) + (t.set ?? t.achievement ?? ''); return !first.has(k) && first.add(k); }); } list.sort((a, b) => near(s, b) - near(s, a)); }
  return `<p class="sr" role="status">${plural(list.length, 'title')}</p>${list.length ? `<ul class="hist">${list.slice(0, f.titleMax).map(t => titleRow(s, t)).join('')}</ul>` : none('No title matches that.')}${list.length > f.titleMax ? `<button class="btn" data-act="partmore" data-id="titleMax">Show more (${list.length - f.titleMax})</button>` : ''}`;
}
const titles = (s, f) => `<div class="searchline">${search('title-q', f.titleQ, 'Search titles')}</div>${chips('titleshow', [['near', 'Next up'], ['got', 'Earned', s.titles.length], ['far', 'All locked']], f.titles, 'Which titles')}
  <div class="pairs">${pick('title-cat', 'From', f.titleCat, [['', 'Anywhere'], ...Object.entries(CATEGORIES).map(([k, c]) => [k, `${c.stat} (${c.name})`]), ['other', 'Levels, collections, sets']])}${pick('title-rar', 'Rarity', f.titleRar, [['', 'Any'], ...Object.entries(RARITIES).filter(([k]) => k !== 'starter').map(([k, r]) => [k, r.name])])}</div><section class="panel" id="title-list">${titleList(s, f)}</section>`;

export const found = (s, f) => s.history.filter(e => (!f.cat || e.cat === f.cat) && (!f.from || e.day >= f.from) && (!f.to || e.day <= f.to) && hit(f.q, e.name)).reverse();
export function histList(s, f, now) {
  const list = found(s, f), narrowed = f.q || f.cat || f.from || f.to;
  return `<p class="soft num" role="status">${narrowed ? `${plural(list.length, 'record')} found` : plural(s.history.length, 'record')}</p>${list.length ? deeds(s, list.slice(0, f.max), now) : `<p class="soft">${s.history.length ? 'Nothing matches that.' : 'Your first deed will be written here.'}</p>`}${list.length > f.max ? `<button class="btn" data-act="more">Show more (${list.length - f.max})</button>` : ''}`;
}
const history = (s, f, now) => { const any = f.q || f.cat || f.from || f.to, max = dayKey(now); return `<div class="searchline">${search('hist-q', f.q, 'Search your history')}</div><div class="pairs three">${pick('hist-cat', 'Category', f.cat, [['', 'All'], ...Object.entries(CATEGORIES).map(([k, c]) => [k, c.name])])}<label class="f">From<input type="date" id="hist-from" value="${f.from}" max="${max}"></label><label class="f">To<input type="date" id="hist-to" value="${f.to}" max="${max}"></label></div>
  <div class="chips"><button class="chip small" data-act="histdays" data-id="0">Today</button><button class="chip small" data-act="histdays" data-id="6">Last 7 days</button><button class="chip small" data-act="histdays" data-id="29">Last 30 days</button>${any ? `<button class="chip small" data-act="histclear">${icon('x')}Clear filters</button>` : ''}</div>
  <section class="panel" id="hist-list">${histList(s, f, now)}</section><p class="soft">The eye shares one record with friends, and the lock keeps it to yourself. Undo is there for a short while after a check-in.</p>`; };

export function progress(s, ui, now) {
  const f = ui.prog ??= freshProgress(), sum = summarize(s);
  return `<div class="page"><div class="head"><h1>Progress</h1><span class="headbtns"><a class="btn" href="#paths">${icon('peak')}Paths</a><a class="btn" href="#journal">${icon('scroll')}Journal</a></span></div>
  <div class="hometabs parts" role="group" aria-label="Parts of your progress">${PARTS.map(([k, n]) => `<button data-act="ptab" data-id="${k}" ${pressed(f.part === k)}>${n}</button>`).join('')}</div>
  ${{ overview: () => overview(s, ui, now, sum), stats: () => stats(s, ui), achievements: () => achievements(s, f, sum), titles: () => titles(s, f), history: () => history(s, f, now) }[f.part]()}</div>`;
}
export function progressActions({ ui, state, render }) {
  const f = () => ui.prog ??= freshProgress(), set = o => { Object.assign(f(), o); render(); }, keep = (o, sel) => { set(o); $(sel)?.focus({ preventScroll: true }); };
  return {
    ptab: d => { keep({ part: d.id }, `.parts [data-id=${d.id}]`); $(`.parts [data-id=${d.id}]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }); scrollTo(0, 0); }, toach: d => { set({ part: 'achievements', ach: 'open', achQ: '', achMax: 999 }); const el = $(`#ach-list [data-ach=${d.id}]`); el?.scrollIntoView({ block: 'center' }); el?.classList.add('found'); }, totitles: () => { set({ part: 'titles', titles: 'near', titleCat: 'other', titleRar: '', titleQ: '' }); scrollTo(0, 0); }, tostat: d => { ui.road = d.id; set({ part: 'stats' }); $(`[data-act=stat][data-id=${d.id}]`)?.scrollIntoView({ block: 'center' }); },
    achshow: d => keep({ ach: d.id, achMax: 12 }, `[data-act=achshow][data-id=${d.id}]`), titleshow: d => keep({ titles: d.id, titleMax: 20 }, `[data-act=titleshow][data-id=${d.id}]`), partmore: d => set({ [d.id]: f()[d.id] + 24 }), more: () => set({ max: f().max + 40 }),
    histdays: d => { const now = Date.now(), t = new Date(now); t.setDate(t.getDate() - Number(d.id)); set({ from: dayKey(t.getTime()), to: dayKey(now), max: 30 }); }, histclear: () => set({ q: '', cat: '', from: '', to: '', max: 30 }),
    progTyped: t => { const k = { 'ach-q': ['achQ', '#ach-list', () => achList(state(), f())], 'title-q': ['titleQ', '#title-list', () => titleList(state(), f())], 'hist-q': ['q', '#hist-list', () => histList(state(), f(), Date.now())] }[t.id]; if (k) { f()[k[0]] = t.value; $(k[1]).innerHTML = k[2](); } },
    progPicked: t => { const k = { 'title-cat': 'titleCat', 'title-rar': 'titleRar', 'hist-cat': 'cat', 'hist-from': 'from', 'hist-to': 'to' }[t.id]; if (k) keep({ [k]: t.value, max: 30, titleMax: 20 }, '#' + t.id); },
  };
}
