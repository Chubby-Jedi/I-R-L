// Paths and tiers on screen: the cards on Home, the page with every path, one path's ladder, and the moment a tier is finished.
import { CATEGORIES } from '../data/activities.js';
import { PATHS, PATH } from '../data/paths.js';
import { artUrl } from '../data/artwork.js';
import { findActivity, status, indexToday } from '../core/game.js';
import { creditFor, currentTier, goalOf, indexSteps, pathState, tierText } from '../core/tiers.js';
import { clock, dayKey, weekKey } from '../core/time.js';
import { icon, coin } from '../core/icons.js';
import { esc, plural, sheetHead, still, $ } from './dom.js';
import { EFFORTS } from '../data/config.js';
import { ROAD, STOPS, TRAILS } from '../data/trails.js';
import { bar, emblem, pressed } from './parts.js';
import { picture } from './badges.js';
import { milestone } from './festival.js';

// A tier's place on its path decides its medal: copper, silver, gold, amethyst, sunfire.
export const TIER_RANK = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const tierBadge = (t, { earned = true, label = '' } = {}) => picture(`ui/tier-${t.n}.png`, TIER_RANK[t.n - 1], { earned, label });
const UNIT = { times: 'day', week: 'day', weeks: 'week' };
const count = (x, v = x.value) => `${v} of ${plural(x.tier.need, UNIT[x.tier.kind])}${x.tier.kind === 'week' ? ' this week' : ''}`;
const prize = n => `<span class="prize">+${n} ${coin}<span class="sr"> coins</span> +${n} XP</span>`;
// Two different rewards, each under its own name: what one check-in brings, and what the finished tier brings.
function pays(s, x, now, idx) {
  const a = findActivity(s, x.tier.logs), st = a && status(s, a, now, idx), e = a && EFFORTS[a.effort], on = st?.state === 'ready';
  const step = x.today ? 'Done for today' : on ? `+${st.coins} ${coin}<span class="sr"> coins</span> +${st.xp} XP${st.short ? ' <span class="less">all that is left today</span>' : ''}` : 'Counts as a step';
  return `<dl class="pathpay"><div><dt>Each check-in</dt><dd>${step}</dd></div><div><dt>Finishing tier ${x.tier.n}</dt><dd>${prize(x.tier.prize)}</dd></div></dl>`;
}
// "2 more days" or "3 more weeks", whatever this tier counts.
const leftOf = x => { const n = x.tier.need - x.value; return `${n} more ${UNIT[x.tier.kind]}${n === 1 ? '' : 's'}${x.tier.kind === 'week' ? ' this week' : ''}`; };
const pips = (s, p) => `<span class="pips" aria-hidden="true">${p.tiers.map(t => `<i class="${s.tiers[t.key] ? 'got' : currentTier(s, p) === t ? 'now' : ''}"></i>`).join('')}</span>`;

// The painted trail of a category, with every tier of one path standing on the road.
const view = cat => artUrl(`trails/${cat}.png`);
const scenery = (cat, cls = '') => `<img class="scenery pix ${cls}" src="${view(cat)}" width="480" height="300" alt="" loading="lazy" decoding="async">`;
const reach = (s, p) => (p.tiers.filter(t => s.tiers[t.key]).length);
function trail(s, x) {
  const { p } = x, stops = STOPS[p.tiers.length] ?? STOPS[5], n = reach(s, p);
  return `<div class="trail" style="--c:${CATEGORIES[p.cat].color}">${scenery(p.cat)}<ol>${p.tiers.map((t, i) => { const [l, y] = stops[i], got = !!s.tiers[t.key], now = x.tier === t; return `<li class="${got ? 'got' : now ? 'now' : 'far'} k-${TIER_RANK[t.n - 1]}" style="left:${l / 4.8}%;top:${y / 3}%;--s:${(.62 + (y - 160) / 130 * .5).toFixed(2)}">${tierBadge(t, { earned: got || now })}<span class="sr">Tier ${t.n}, ${got ? 'finished' : now ? 'under way' : 'locked'}</span>${got ? icon('check') : now ? '' : icon('lock')}</li>`; }).join('')}<li class="goal ${n === p.tiers.length ? 'got' : 'far'}" style="left:${ROAD.at(-1)[0] / 4.8}%;top:${ROAD.at(-1)[1] / 3 - 12}%" aria-hidden="true">${icon('flag')}</li></ol></div>`;
}
export const pathMini = (s, x) => `<li class="mini-path" style="--c:${CATEGORIES[x.p.cat].color}" data-path="${x.p.id}">${scenery(x.p.cat)}<button data-act="path" data-id="${x.p.id}" aria-label="${esc(x.p.name)}: see every tier">${tierBadge(x.tier, { earned: true })}<span class="grow"><b>${esc(x.p.name)}</b><small>${esc(tierText(s, x.tier))}</small>${bar(x.value, x.tier.need, CATEGORIES[x.p.cat].color, `${esc(x.p.name)}, tier ${x.tier.n}`)}<small>${leftOf(x)} for tier ${x.tier.n} of ${x.p.tiers.length}</small></span>${icon('chevron')}</button></li>`;

// The button logs the tier's activity. It is only there when pressing it takes a step.
const stepButton = x => x.today ? `<p class="stepdone" role="img" aria-label="Step taken today">${icon('check')}Today's step is taken</p>` : `<button class="btn gold stepbtn" data-act="step" data-id="${x.p.id}" aria-label="Complete today's step on ${esc(x.p.name)}">${icon('check')}Complete today's step</button>`;
// A deed from today that may already be this step. Nothing is logged twice: a yes puts the step on the deed that is there.
export const declined = new Set(); // "deed|path" the player said no to, until the page is opened again
export const creditOf = (s, p, now) => { const o = creditFor(s, p, dayKey(now)); return o && !declined.has(`${o.e.id}|${p.id}`) ? o : null; };
export function creditBox(s, { p, tier, e, sure }, title = false) {
  return `<div class="credit">${title ? `<b class="top">${tierBadge(tier, { earned: true })}${esc(p.name)}</b>` : ''}<p>You logged <b>${esc(e.name)}</b> at ${clock(e.t)}. ${sure ? 'That is exactly this step.' : `This step asks: <b>${esc(tierText(s, tier))}</b>. Did you?`}</p><div class="acts"><button class="btn gold" data-act="credit" data-id="${p.id}" data-key="${esc(e.id)}">${icon('check')}${sure ? 'Count it' : 'Yes, count it'}</button><button class="btn" data-act="nocredit" data-id="${p.id}" data-key="${esc(e.id)}">${sure ? 'Leave it' : 'Not quite'}</button></div></div>`;
}
export const creditSheet = (s, offers) => `${sheetHead('Does this count for a path?')}<p class="soft">Your deed is logged and paid. A path only takes the step when it met what the tier asks.</p>${offers.map(o => creditBox(s, o, true)).join('')}`;
export function pathCard(s, x, now = Date.now(), idx = indexToday(s, now)) {
  const { p, tier } = x, offer = tier && creditOf(s, p, now), c = CATEGORIES[p.cat], name = `<button class="pathname" data-act="path" data-id="${p.id}" aria-label="${esc(p.name)}: see every tier"><b>${esc(p.name)}</b>${icon('chevron')}</button>`;
  if (!tier) return `<li class="climb finished k-legendary" style="--c:${c.color}" data-path="${p.id}">${scenery(p.cat)}${tierBadge(p.tiers.at(-1))}<div class="grow">${name}<small>All ${p.tiers.length} tiers finished</small></div></li>`;
  return `<li class="climb k-${TIER_RANK[tier.n - 1]} ${x.today ? 'stepped' : ''}" style="--c:${c.color}" data-path="${p.id}">${scenery(p.cat)}${tierBadge(tier, { earned: false, label: `Tier ${tier.n}` })}<div class="grow">${name}<small class="tierline">${emblem(p.cat, p.icon)}Tier ${tier.n} of ${p.tiers.length}${pips(s, p)}</small><span class="asks">${esc(tierText(s, tier))}</span>
  ${bar(x.value, tier.need, c.color, `${esc(p.name)}, tier ${tier.n}`)}<small class="climbfacts"><span>${count(x)} done</span><b>${leftOf(x)}</b></small>
  ${pays(s, x, now, idx)}<small class="soft">${x.next ? `Then tier ${x.next.n}: ${esc(tierText(s, x.next))}` : 'This is the last tier'}</small></div>${offer ? creditBox(s, offer) : stepButton(x)}</li>`;
}
export const pathsOnHome = (s, list, now, idx) => list.length ? `<section class="list"><div class="head"><h2>Your paths</h2><a class="more" href="#paths">See all ${PATHS.length}</a></div><ul class="list climbs">${list.map(x => pathCard(s, x, now, idx)).join('')}</ul></section>` : '';

const at = now => ({ day: dayKey(now), week: weekKey(now) });
export function paths(s, ui, now) {
  const idx = indexToday(s, now), steps = indexSteps(s), list = PATHS.filter(p => p.cat === ui.pathCat && !s.paths.hidden.includes(p.id)).map(p => pathState(s, p, at(now), steps)), hidden = PATHS.filter(p => p.cat === ui.pathCat && s.paths.hidden.includes(p.id)), won = Object.keys(s.tiers).length;
  const done = c => PATHS.filter(p => p.cat === c).flatMap(p => p.tiers).filter(t => s.tiers[t.key]).length;
  return `<div class="page"><div class="head"><h1>Paths</h1><span class="soft">${plural(won, 'tier')} finished</span></div><p class="soft">Each path starts small and grows with you. One step a day at most, in any order, with any gaps. Nothing here ever runs out or goes backwards.</p>
  <div class="cats" role="group" aria-label="Category">${Object.entries(CATEGORIES).map(([k, c]) => `<button data-act="pathcat" data-id="${k}" ${pressed(ui.pathCat === k)}>${emblem(k)}<span>${c.name}</span>${done(k) ? `<i class="tick num">${done(k)}</i>` : ''}</button>`).join('')}</div>
  <section class="list"><div class="trailhead" style="--c:${CATEGORIES[ui.pathCat].color}">${scenery(ui.pathCat)}<div>${emblem(ui.pathCat)}<span class="grow"><h2>${TRAILS[ui.pathCat][0]}</h2><small>${CATEGORIES[ui.pathCat].name}. ${TRAILS[ui.pathCat][1]}</small></span><b class="num">${done(ui.pathCat)}/${PATHS.filter(p => p.cat === ui.pathCat).reduce((n, p) => n + p.tiers.length, 0)}<small> tiers</small></b></div></div><ul class="list climbs">${list.map(x => pathCard(s, x, now, idx)).join('')}</ul>${hidden.length ? `<p class="soft">Hidden: ${hidden.map(p => `<button class="linkish" data-act="path" data-id="${p.id}">${esc(p.name)}</button>`).join(', ')}</p>` : ''}</section><a class="btn" href="#home">Back to Home</a></div>`;
}
export function pathSheet(s, id, now) {
  const p = PATH[id], x = pathState(s, p, at(now)), g = p.goal, mine = goalOf(s, p), following = s.paths.follow.includes(id), away = s.paths.hidden.includes(id);
  const rung = t => {
    const got = !!s.tiers[t.key], now2 = x.tier === t;
    return `<li class="rung k-${TIER_RANK[t.n - 1]} ${got ? 'got' : now2 ? 'now' : 'far'}">${tierBadge(t, { earned: got, label: `Tier ${t.n}, ${got ? 'finished' : now2 ? 'under way' : 'not started'}` })}<div class="grow"><b>${esc(tierText(s, t))}</b>
    ${now2 ? `${bar(x.value, t.need, CATEGORIES[p.cat].color, `Tier ${t.n}`)}<small>${count(x)}</small>` : `<small>${got ? `Finished ${new Date(s.tiers[t.key]).toLocaleDateString([], { month: 'short', day: 'numeric' })}` : t.kind === 'weeks' ? `In ${plural(t.need, 'week')}` : t.kind === 'week' ? `On ${plural(t.need, 'day')} of one week` : `On ${plural(t.need, 'day')}, any days`}</small>`}</div>${got ? icon('check') : prize(t.prize)}</li>`;
  };
  const a = x.tier && findActivity(s, x.tier.logs), due = a && status(s, a, now, indexToday(s, now)).state === 'ready';
  return `${sheetHead(esc(p.name))}${trail(s, x)}<p class="soft">${CATEGORIES[p.cat].name} path. ${p.note ? esc(p.note) : 'Go at your own speed. Days off cost nothing.'}</p>
  ${g ? `<div class="panel bare mygoal"><div class="grow"><b>${g.ask}</b><small class="soft">Your number, your pace. The early tiers ask for part of it. Changing it keeps your progress.</small></div><div class="stepper"><button class="iconbtn" data-act="goal" data-id="${id}" data-key="-1" aria-label="Lower" ${mine <= g.min ? 'disabled' : ''}>−</button><output><b class="num">${mine}</b> ${mine === 1 ? g.unit.replace(/(ss)?es$|s$/, '$1') : g.unit}</output><button class="iconbtn" data-act="goal" data-id="${id}" data-key="1" aria-label="Raise" ${mine >= g.max ? 'disabled' : ''}>+</button></div></div>` : ''}
  <ol class="ladder">${p.tiers.map(rung).join('')}</ol>
  ${x.tier ? pays(s, x, now, indexToday(s, now)) : ''}
  ${x.tier ? x.today ? '<p class="soft">Today\'s step is taken. The next one opens tomorrow and waits for you.</p>' : creditOf(s, p, now) ? creditBox(s, creditOf(s, p, now)) : `<button class="btn gold wide" data-act="step" data-id="${id}">${icon('check')}Complete today's step</button><p class="soft">Today's step: ${esc(tierText(s, x.tier))}.</p>${due ? '' : '<p class="soft">You already logged this today, so only the step is counted now.</p>'}` : '<p class="goldtext">You walked the whole road. It stays on your record for good.</p>'}
  <div class="acts"><button class="btn" data-act="follow" data-id="${id}" ${pressed(following)}>${icon('pin')}${following ? 'Pinned to Home' : 'Pin to Home'}</button><button class="btn" data-act="hidepath" data-id="${id}" ${pressed(away)}>${icon(away ? 'eye' : 'eyeoff')}${away ? 'Show again' : 'Not for me'}</button></div>`;
}

// The moment itself: the category's own scene plays, the new medal lands in front of it, the card says its line, and leaves by itself.
// It never covers a button for longer than a breath, and a tap goes straight through it.
export function tierUp(s, tiers) {
  const t = tiers.at(-1), p = t.path, next = currentTier(s, p), el = document.createElement('div');
  el.className = `tierup k-${TIER_RANK[t.n - 1]} ${next ? '' : 'roadsend'}`; el.setAttribute('role', 'status'); el.style.setProperty('--c', CATEGORIES[p.cat].color);
  el.innerHTML = `<span class="tierart scene"><canvas aria-hidden="true"></canvas>${tierBadge(t)}</span>
  <p class="eyebrow">${next ? `Tier ${t.n} finished` : 'Path complete'}</p><p class="big">${esc(p.name)}</p><p>${prize(tiers.reduce((n, x) => n + x.prize, 0))}</p>${next ? `<p class="unlocks">Now open: ${esc(tierText(s, next))}</p>` : '<p class="unlocks">Every tier is yours</p>'}`;
  $('#fx .tierup')?.remove(); $('#fx').append(el); milestone(el.querySelector('canvas'), p.cat, CATEGORIES[p.cat].color); setTimeout(() => el.remove(), still() ? 2800 : 2400);
}
