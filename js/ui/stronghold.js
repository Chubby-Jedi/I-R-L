// The Stronghold screen: rooms, their upgrades, and decorating. What is being tried lives in ui.hold and is written to the save only by Save.
import { festival } from './festival.js';
import { ROOMS, ROOM, HOLD, KINDS, fits, slotsAt, stageId } from '../data/stronghold.js';
import { BY_ID, RARITIES } from '../data/cosmetics.js';
import { choices, dreamCost, dreamOf, dropDream, furnish, hasDream, holdings, homeRoom, liveIn, nextStage, readyPieces, roomSteps, saveDream, stageOf, standing, topStage } from '../core/stronghold.js';
import { levelOf, owns, priceOf } from '../core/game.js';
import { icon, coin } from '../core/icons.js';
import { esc, plural, sheetHead, openSheet, closeSheet, toast, $ } from './dom.js';
import { bar, need, pressed } from './parts.js';
import { decorPicture, emptyRoom, roomView, showcase } from './room.js';
import { goalButton } from './wishes.js';

export const freshHold = () => ({ room: 'hearth', edit: false, plan: null, slot: '', max: 24, dream: false, show: false });
const cost = c => `${c.price.toLocaleString()} ${coin}<span class="sr"> coins</span>`;
const lines = c => c.reward ? need(c.reward) : c.price ? cost(c) : 'Yours from the start';
// What stops a purchase right now, in words, or nothing.
const missing = (s, c) => c.needs && !owns(s, c.needs) ? `${HOLD[c.needs].name} comes first` : levelOf(s.xp).level < c.level ? `Opens at level ${c.level}` : s.coins < priceOf(s, c) ? `${plural(priceOf(s, c) - s.coins, 'more coin', 'more coins')} to go` : '';

function roomTabs(s, h) {
  if (h.dream) return `<div class="roomtabs" role="group" aria-label="Rooms to dream about">${ROOMS.map(r => `<button data-act="dreamroom" data-id="${r.id}" ${pressed(h.room === r.id)}><span class="roomthumb">${emptyRoom(r.id, topStage(r.id))}</span><b>${r.name}</b><small>${hasDream(s, r.id) ? 'Plan saved' : 'No plan yet'}</small></button>`).join('')}</div>`;
  return `<div class="roomtabs" role="group" aria-label="Rooms">${ROOMS.map(r => { const n = stageOf(s, r.id); return `<button data-act="holdroom" data-id="${r.id}" ${pressed(h.room === r.id)}><span class="roomthumb ${n ? '' : 'shut'}">${emptyRoom(r.id, n || 1)}${n ? '' : icon('lock')}</span><b>${r.name}</b><small>${n ? r.stages[n - 1][0] : `Level ${HOLD[stageId(r.id, 1)].level}`}</small></button>`; }).join('')}</div>`;
}
function upgrade(s, h) {
  const c = nextStage(s, h.room), n = stageOf(s, h.room), stop = c && missing(s, c);
  if (!c) return `<section class="panel upgrade done"><p class="goldtext">${icon('crown')}${ROOM[h.room].stages.at(-1)[0]}. This room is as grand as rooms get.</p></section>`;
  return `<section class="panel upgrade"><button class="roomthumb big" data-act="holdpeek" data-id="${c.id}" aria-label="See ${esc(c.name)}">${emptyRoom(c.room, c.stage)}</button><div class="grow"><small class="soft">${n ? 'Next upgrade' : 'Open this room'}</small><h3>${c.name}</h3><small class="soft">${stop ? `${stop}. ` : ''}${c.says}${n && extra(c) ? ` ${extra(c)}` : ''}</small></div>
  <button class="btn ${stop ? '' : 'gold'}" data-act="holdpeek" data-id="${c.id}">${stop ? icon('lock') : ''}${cost(c)}</button></section>`;
}
// How many more places an upgrade opens, in words.
const extra = c => { const n = slotsAt(c.room, c.stage).length - slotsAt(c.room, c.stage - 1).length; return n ? `Opens ${plural(n, 'more place', 'more places')} to decorate.` : ''; };
const spots = (r, h, n) => slotsAt(r.id, n).map(x => `<button class="spot ${h.plan[x.id] ? 'full' : ''}" data-act="holdslot" data-id="${x.id}" ${pressed(h.slot === x.id)} aria-label="${x.name}: ${h.plan[x.id] ? esc(HOLD[h.plan[x.id]].name) : 'empty'}" style="left:${(x.tap?.[0] ?? x.x) / 4.8}%;top:${x.tap ? x.tap[1] / 3 : Math.min(90, Math.max(9, (x.y - (['rug', 'wall', 'window', 'petbed', 'toy'].includes(x.kind) ? 0 : x.kind === 'hang' ? -26 : 24 * (x.scale ?? 1))) / 3))}%">${icon(h.plan[x.id] ? 'edit' : 'plus')}</button>`).join('');
// The piece in the chosen place, with what can be done about it. It stays under the picture, so Buy is never scrolled away.
function chosen(s, h) {
  const now = h.plan[h.slot], c = now && HOLD[now], own = c && owns(s, now), stop = c && !own && !c.reward ? missing(s, c) : ''; if (!c) return '';
  return `<div class="chosen k-${c.rarity}"><div class="grow"><b>${esc(c.name)}</b><small>${RARITIES[c.rarity].name}${own ? ' · Yours' : h.dream ? ' · Not yours yet' : ' · Just trying it on'}</small>${c.desc ? `<small class="flavor">${esc(c.desc)}</small>` : ''}</div>${own || h.dream ? `${own ? '' : `<small class="need">${lines(c)}</small>`}<button class="btn" data-act="holdput" data-id="">Remove</button>` : c.reward ? `<small class="need">${icon('lock')}${need(c.reward)}</small>` : stop ? `<small class="need">${icon('lock')}${cost(c)}. ${stop}</small>` : `<button class="btn gold" data-act="holdbuy" data-id="${c.id}">Buy for ${cost(c)}</button>`}</div>`;
}
function tray(s, h) {
  const r = ROOM[h.room], slot = r.slots.find(x => x.id === h.slot), now = h.plan[h.slot];
  if (!slot) return `<section class="panel tray"><p>Pick a place in the room, or from this list.</p><div class="opts">${slotsAt(r.id, h.dream ? topStage(r.id) : stageOf(s, r.id)).map(x => `<button class="opt" data-act="holdslot" data-id="${x.id}" data-key="list">${x.name}</button>`).join('')}</div></section>`;
  const all = choices(s, h.room, h.slot), shown = all.slice(0, h.max);
  return `<section class="panel tray"><div class="head"><div><h2>${slot.name}</h2><small class="soft">${KINDS[slot.kind]}</small></div><button class="chip small" data-act="holdslot" data-id="">All places</button></div>
  <ul class="decors">${shown.map(({ c, own }) => `<li><button class="decor k-${c.rarity} ${own ? '' : 'miss'}" data-act="holdput" data-id="${c.id}" ${pressed(now === c.id)} aria-label="${esc(c.name)}, ${own ? 'yours' : 'not owned, try it on'}"><span class="pic">${decorPicture(c)}${own || !(c.reward || missing(s, c)) ? '' : icon('lock')}</span><b>${esc(c.name)}</b><small>${own ? 'Yours' : lines(c)}</small></button></li>`).join('')}</ul>${all.length > h.max ? `<button class="btn" data-act="holdmore">Show more (${all.length - h.max})</button>` : ''}</section>`;
}
// ---- The Dream Room: the finished room, furnished with anything at all. A plan, not a purchase.
const same = (a, b) => Object.keys({ ...a, ...b }).every(k => (a[k] ?? null) === (b[k] ?? null));
export const unsaved = (s, h) => h.dream && !!h.plan && !same(h.plan, dreamOf(s, h.room));
function bill(s, h) {
  const x = dreamCost(s, h.room, h.plan), coins = n => `${n.toLocaleString()} ${coin}<span class="sr"> coins</span>`, fact = (k, v, state = '') => `<div class="${state}"><dt>${k}</dt><dd>${v}</dd></div>`, row = (c, text) => `<li><span>${esc(c.name)}</span><b class="num">${text}</b></li>`;
  return `<section class="panel bill"><h2>What it takes</h2><dl class="itemfacts">${fact(`Room upgrades${x.steps.length ? ` (${x.steps.length})` : ''}`, x.steps.length ? coins(x.rooms) : 'All yours', x.steps.length ? '' : 'met')}${fact(`Decorations${x.buy.length ? ` (${x.buy.length})` : ''}`, x.buy.length ? coins(x.decor) : 'Nothing to buy', x.buy.length ? '' : 'met')}${fact('Altogether', coins(x.total))}${fact('You have', coins(x.coins))}${fact('Still to save', x.left ? coins(x.left) : 'Nothing. You could pay for it today', x.left ? '' : 'met')}${x.level > x.here ? fact('Hero level', `Level ${x.level}. You are level ${x.here}`, 'unmet') : ''}</dl>
  ${x.total ? bar(Math.min(x.coins, x.total), x.total, 'var(--gold)', 'Saved for this room') : ''}${x.steps.length + x.buy.length ? `<details class="billlist"><summary>See every price</summary><ul>${[...x.steps, ...x.buy].map(c => row(c, coins(priceOf(s, c)))).join('')}</ul></details>` : ''}${x.earn.length ? `<p class="soft">${plural(x.earn.length, 'piece is', 'pieces are')} earned, not sold:</p><ul class="earnlist">${x.earn.map(c => `<li><b>${esc(c.name)}</b> <small>${need(c.reward)}</small></li>`).join('')}</ul>` : ''}</section>`;
}
function dreamRoom(s, h) {
  const r = ROOM[h.room], n = topStage(r.id); h.plan ??= dreamOf(s, h.room); const open = unsaved(s, h), kept = hasDream(s, h.room);
  return `<div class="page hold dreaming"><div class="head"><div><h1>Dream Room</h1><small class="soft">The finished room, with anything you like in it. Nothing here spends coins or unlocks anything.</small></div></div>${roomTabs(s, h)}
  <div class="holdgrid editing"><div class="roomwrap"><div class="stepview">${roomView(h.room, n, h.plan, { label: `${r.name}, your dream`, trying: h.slot, over: spots(r, h, n) })}<span class="roomflag">Dream: ${r.stages[n - 1][0]}</span></div>
  <div class="acts holdacts"><button class="btn" data-act="dreamleave">${icon('hearth')}My real room</button><button class="btn gold" data-act="dreamsave" ${open || !kept ? '' : 'disabled'}>${icon(open || !kept ? 'pin' : 'check')}${open || !kept ? 'Save plan' : 'Plan saved'}</button></div>${chosen(s, h)}${kept ? '<button class="btn wide" data-act="dreamdrop">Clear this plan</button>' : ''}</div>
  <div class="list">${bill(s, h)}${tray(s, h)}</div></div></div>`;
}
const dreamButton = (s, r) => `<button class="btn wide" data-act="dream" data-id="${r.id}">${icon('moon')}${hasDream(s, r.id) ? 'Open your Dream Room plan' : 'Plan a Dream Room'}</button>`;
export function stronghold(s, ui) {
  if (ui.hold?.dream) return dreamRoom(s, ui.hold);
  const h = ui.hold ??= freshHold(), r = ROOM[h.room], n = stageOf(s, h.room), all = holdings(s), edit = h.edit && n > 0;
  if (edit) h.plan ??= standing(s, h.room); const placed = edit ? h.plan : standing(s, h.room), tried = edit ? r.slots.filter(x => placed[x.id] && !owns(s, placed[x.id])) : [];
  return `<div class="page hold"><div class="head"><div><h1>Stronghold</h1><small class="soft">${all.have} of ${all.all} decorations collected</small></div><span class="headbtns">${edit ? '' : `<button class="btn" data-act="holdshare">${icon(s.stronghold.shared ? 'eye' : 'eyeoff')}${s.stronghold.shared ? 'Friends can visit' : 'Private'}</button>`}</span></div>
  ${edit ? '' : roomTabs(s, h)}
  <div class="holdgrid ${edit ? 'editing' : ''}"><div class="roomwrap">${n && h.show && !edit ? showcase(h.room, n, placed, s) : n ? roomView(h.room, n, placed, { who: edit ? null : s, label: `Your ${r.name}`, trying: tried.some(x => x.id === h.slot) ? h.slot : '', over: edit ? spots(r, h, n) : '' }) : roomView(h.room, 1, {}, { cls: 'shut', label: `${r.name}, not open yet`, over: `<span class="shutsign">${icon('lock')}<b>${r.name}</b><small>${missing(s, HOLD[stageId(r.id, 1)]) || 'Ready to open'}</small></span>` })}
  ${edit ? `<div class="acts holdacts"><button class="btn" data-act="holdcancel">Cancel</button><button class="btn gold" data-act="holdsave">${icon('check')}Save room</button></div>${chosen(s, h)}${tried.length ? `<small class="soft" role="status">${plural(tried.length, 'piece')} on trial. Saving keeps only what you own.</small>` : ''}${Object.entries(readyPieces(s, h.room)).some(([k, v]) => h.plan[k] !== v) ? `<button class="btn wide" data-act="dreamfill">${icon('moon')}Set out the pieces I own from my plan</button>` : ''}`
    : n ? `<div class="underpic"><span><b>${r.stages[n - 1][0]}</b> <small class="soft">${r.stages[n - 1][3]}</small></span><button class="btn gold" data-act="holdedit">${icon('hammer')}Decorate</button></div><div class="acts holdhome"><button class="btn wide" data-act="holdshow" ${pressed(h.show)}>${icon(h.show ? 'hearth' : 'eye')}${h.show ? 'Back to the whole room' : 'See your hero up close'}</button><button class="btn wide" data-act="holdlive" data-id="${homeRoom(s) === h.room ? '' : h.room}" ${pressed(homeRoom(s) === h.room)}>${icon(homeRoom(s) === h.room ? 'check' : 'home')}${homeRoom(s) === h.room ? 'Behind your hero on Home. Go back to a scene' : 'Use this room on Home'}</button></div>` : ''}</div>
  ${edit ? tray(s, h) : `<div class="list">${upgrade(s, h)}${stepsButton(r)}${dreamButton(s, r)}${reaching(s)}</div>`}</div></div>`;
}
// The next few decorations, best first: what can be bought this minute, then what is closest in coins, then what a level or two brings.
export function nearest(s, max = 5) {
  const lv = levelOf(s.xp).level, places = ROOMS.flatMap(r => { const n = stageOf(s, r.id); return n ? slotsAt(r.id, n) : []; });
  return Object.values(HOLD).filter(c => c.kind !== 'room' && places.some(x => fits(x, c)) && !owns(s, c.id)).map(c => {
    const up = c.reward ? (c.reward.level && !c.reward.stat ? c.reward.level - lv : null) : Math.max(0, c.level - lv); if (up === null || up > 6) return null;
    const short = c.reward ? 0 : Math.max(0, c.price - s.coins); return { c, rank: c.reward || up ? 2 : short ? 1 : 0, way: c.reward || up ? up * 1000 + short : short || c.price };
  }).filter(Boolean).sort((a, b) => a.rank - b.rank || a.way - b.way).slice(0, max);
}
function reaching(s) {
  const near = nearest(s), all = holdings(s);
  return near.length ? `<section class="panel"><h2>Within reach</h2><ul class="hist nearby">${near.map(({ c, rank }) => `<li class="k-${c.rarity}"><button class="linkrow" data-act="holdnear" data-id="${c.id}" aria-label="Try ${esc(c.name)} in your Stronghold"><span class="decorthumb">${decorPicture(c)}</span><span class="grow"><b>${esc(c.name)}</b><small>${KINDS[c.kind]} · ${lines(c)}</small><small class="${rank ? 'soft' : 'goldtext'}">${c.reward ? 'Earned, not sold' : rank ? missing(s, c) : 'You can get this now'}</small></span></button></li>`).join('')}</ul>${bar(all.have, all.all, 'var(--gold)', 'Decorations collected')}<small class="soft">The ${all.starters} pieces your home came with are not counted.</small></section>` : '';
}
const peekSheet = (s, id) => {
  const c = HOLD[id], stop = missing(s, c), had = stageOf(s, c.room), placed = standing(s, c.room);
  return `${sheetHead(c.name)}${roomView(c.room, c.stage, placed, { label: `${c.name}, a look ahead` })}<p class="soft">${c.says} ${had ? `Everything you placed stays where it is. ${extra(c)}` : `It opens with ${plural(slotsAt(c.room, 1).length, 'place')} to decorate.`} It changes nothing about your rewards.</p>
  ${owns(s, id) ? '<p class="goldtext">This is yours.</p>' : stop ? `<button class="btn wide" disabled>${icon('lock')}${cost(c)}. ${stop}</button>` : `<button class="btn gold wide" data-act="holdbuild" data-id="${id}">${had ? 'Upgrade' : 'Open'} for ${cost(c)}</button>`}${goalButton(s, id)}<button class="btn wide" data-act="close">Not now</button>`;
};
// Every step of a room, from the first to the last, whether it is open or not. A look only: no coins, no furniture and no room changes here.
const MANY = { rug: 'rugs', window: 'windows', wall: 'walls', hang: 'hanging lights', big: 'furniture', small: 'small things', trophy: 'trophies', tree: 'trees', bed: 'flower beds', feature: 'garden features', post: 'garden lights', petbed: 'pet beds', toy: 'pet toys' };
function stepsSheet(s, room, at) {
  const r = ROOM[room], list = roomSteps(s, room), x = list[at - 1], placed = standing(s, room), has = stageOf(s, room), kept = Object.values(placed).filter(Boolean).length, lv = levelOf(s.xp).level, left = list.at(-1).sum;
  const fact = (k, v, state = '') => `<div class="${state}"><dt>${k}</dt><dd>${v}</dd></div>`;
  return `${sheetHead(`${r.name}: every upgrade`)}<div class="stepview">${roomView(room, at, placed, { label: `${x.name}, a look ahead` })}<span class="roomflag">${x.now ? 'Your room now' : x.own ? 'Already yours' : x.last ? 'Fully upgraded' : 'A look ahead'}</span></div>
  <div class="steps" role="group" aria-label="Upgrades">${list.map(y => `<button data-act="holdstep" data-id="${room}" data-key="${y.stage}" ${pressed(y.stage === at)} aria-label="Tier ${y.stage}, ${esc(y.name)}${y.now ? ', your room now' : ''}"><span class="roomthumb ${y.own ? '' : 'later'}">${emptyRoom(room, y.stage)}</span><b>Tier ${y.stage}</b><span>${y.now ? 'You are here' : y.own ? 'Yours' : cost(y.c)}</span></button>`).join('')}</div>
  <h3>${esc(x.name)}</h3><p class="soft">${esc(x.c.says)}</p>
  <dl class="itemfacts">${fact('Tier', `${at} of ${list.length}${has ? `. You are at ${has}` : '. Not opened yet'}`)}${fact('Hero level', x.c.level > 1 ? `Level ${x.c.level}${lv >= x.c.level ? '' : `. You are level ${lv}`}` : 'None', lv >= x.c.level ? 'met' : 'unmet')}${fact('This upgrade', x.own ? 'Yours' : cost(x.c), x.own ? 'met' : '')}${fact('Left to the top', left ? `${left.toLocaleString()} ${coin}<span class="sr"> coins</span>${!x.own && !x.last ? `, ${x.sum.toLocaleString()} of it up to here` : ''}` : 'Nothing. It is finished', left ? '' : 'met')}</dl>
  <h3>${at === 1 ? `${plural(x.places.length, 'place')} to decorate` : x.places.length ? `${plural(x.places.length, 'new place', 'new places')} to decorate` : 'No new places, only grander'}</h3>${x.places.length ? `<ul class="newplaces">${x.kinds.map(([k, n]) => `<li><b>${n}</b> ${n === 1 ? KINDS[k].toLowerCase() : MANY[k]}</li>`).join('')}</ul>` : ''}<p class="soft">${x.all} in all at this tier. ${kept ? `Your ${plural(kept, 'decoration')} would stay right where ${kept === 1 ? 'it is' : 'they are'}.` : ''} Looking around spends nothing and changes nothing.</p>
  ${x.last ? '' : `<button class="btn gold wide" data-act="holdstep" data-id="${room}" data-key="${list.length}">${icon('crown')}Jump to the finished room</button>`}<button class="btn wide" data-act="dream" data-id="${room}">${icon('moon')}Furnish it in the Dream Room</button><button class="btn wide" data-act="close">Close</button>`;
}
const stepsButton = r => `<button class="btn wide" data-act="holdsteps" data-id="${r.id}">${icon('eye')}Preview all upgrades</button>`;
const shareSheet = s => `${sheetHead('Who can visit?')}<p>Friends in your Fellowship can look at your rooms when this is on. They see the rooms and what stands in them, and nothing about your coins or your tasks. Some pieces are rewards, so a visitor can tell you earned them.</p><label class="switch"><input type="checkbox" id="hold-share" ${s.stronghold.shared ? 'checked' : ''}>Friends can visit my Stronghold</label><button class="btn wide" data-act="close">Done</button>`;

// What a visitor sees: the rooms a friend opened. Nothing here can be pressed except the choice of room.
export function visitSheet(p, room) {
  const list = ROOMS.filter(r => p.hold.stages[r.id]), r = list.find(x => x.id === room) ?? list[0];
  return `${sheetHead(`${esc(p.name)}'s Stronghold`)}${p.demo ? '<p class="demo"><b>Demo player.</b> Not a real person.</p>' : ''}${roomView(r.id, p.hold.stages[r.id], p.hold.rooms[r.id], { who: p, label: `${p.name}'s ${r.name}` })}<p><b>${r.stages[p.hold.stages[r.id] - 1][0]}</b></p>${list.length > 1 ? `<div class="opts" role="group" aria-label="Rooms">${list.map(x => `<button class="opt" data-act="visit" data-id="${esc(p.id)}" data-key="${x.id}" ${pressed(x === r)}>${x.name}</button>`).join('')}</div>` : ''}<button class="btn wide" data-act="profile" data-id="${esc(p.id)}">Back to profile</button>`;
}

// app: { ui, state(), act(), render(), acquire() }. See ui/app.js.
export function strongholdActions({ ui, state, act, render, acquire, someone }) {
  const h = () => ui.hold ??= freshHold(), again = (sel, move) => { const y = $('.decors')?.scrollTop ?? 0; render(); if ($('.decors')) $('.decors').scrollTop = y; $(sel)?.focus({ preventScroll: !move }); };
  // Unsaved plans wait here, one for each room, until the page is closed. So a look at another room never loses one.
  const drafts = ui.dreams ??= {}, dreamAt = room => { ui.hold = { ...freshHold(), room, dream: true, plan: { ...(drafts[room] ?? dreamOf(state(), room)) } }; };
  return {
    dream: d => { if (!ROOM[d.id]) return; closeSheet(); dreamAt(d.id); render(); scrollTo(0, 0); $('[data-act=dreamleave]')?.focus({ preventScroll: true }); },
    dreamroom: d => { if (!ROOM[d.id]) return; dreamAt(d.id); render(); },
    dreamsave: () => { const x = h(); if (act(s => saveDream(s, x.room, x.plan)).ok === false) return; delete drafts[x.room]; render(); toast('Plan saved', 'It will be here when your coins catch up.', null, 2500); },
    dreamleave: () => {
      const x = h(), left = unsaved(state(), x) ? { ...x.plan } : null, room = x.room; delete drafts[room]; ui.hold = { ...freshHold(), room }; render(); scrollTo(0, 0); $('[data-act=dream]')?.focus({ preventScroll: true });
      if (left) toast('Back in your real room', 'The changes to your plan were not saved.', { label: 'Save them', icon: 'pin', run: () => { act(s => saveDream(s, room, left)); render(); } }, 7000);
    },
    dreamdrop: () => { const x = h(), was = dreamOf(state(), x.room), room = x.room; act(s => dropDream(s, room)); delete drafts[room]; dreamAt(room); render(); toast('Plan cleared', 'Your real room never noticed.', { label: 'Bring it back', icon: 'undo', run: () => { act(s => saveDream(s, room, was)); if (h().dream && h().room === room) dreamAt(room); render(); } }, 7000); },
    dreamfill: () => { const x = h(); x.plan = { ...x.plan, ...readyPieces(state(), x.room) }; again('[data-act=holdsave]'); },
    holdshow: () => { h().show = !h().show; render(); $('.showcase')?.scrollIntoView({ block: 'center' }); $('[data-act=holdshow]')?.focus({ preventScroll: true }); },
    holdroom: d => { if (ROOM[d.id]) ui.hold = { ...freshHold(), room: d.id }; render(); },
    holdedit: () => { Object.assign(h(), { edit: true, plan: null, slot: '' }); render(); $('.spot')?.focus({ preventScroll: true }); },
    holdcancel: () => { ui.hold = { ...freshHold(), room: h().room }; render(); $('[data-act=holdedit]')?.focus({ preventScroll: true }); },
    holdslot: d => { h().slot = d.id; h().max = 24; again(d.id ? `.spot[data-id="${d.id}"]` : '.tray [data-act=holdslot]'); if (d.id && d.key) $('.roomview')?.scrollIntoView({ block: 'center' }); },
    holdput: d => { const x = h(); x.plan = { ...x.plan, [x.slot]: x.plan[x.slot] === d.id ? null : d.id || null }; if (x.dream) drafts[x.room] = x.plan; again(d.id ? `.decor[data-id="${d.id}"]` : '.decor'); },
    // From a piece in Within reach to the place where it could stand, with the piece on trial.
    holdnear: d => {
      const s = state(), c = HOLD[d.id], open = ROOMS.filter(r => stageOf(s, r.id)), here = [...open.filter(r => r.id === h().room), ...open], r = here.find(r => slotsAt(r.id, stageOf(s, r.id)).some(x => fits(x, c))); if (!r) return;
      const plan = standing(s, r.id), can = slotsAt(r.id, stageOf(s, r.id)).filter(x => fits(x, c)).sort((a, b) => (b.kind === c.kind) - (a.kind === c.kind)), slot = can.find(x => !plan[x.id]) ?? can[0]; ui.hold = { ...freshHold(), room: r.id, edit: true, plan: { ...plan, [slot.id]: c.id }, slot: slot.id }; if (location.hash === '#stronghold') render(); else { closeSheet(); location.hash = 'stronghold'; } scrollTo(0, 0); $('.chosen .btn')?.focus({ preventScroll: true });
    },
    holdmore: () => { h().max += 24; again('.decor'); },
    holdsave: () => {
      const x = h(), s = state(), plan = Object.fromEntries(Object.entries(x.plan).map(([k, v]) => [k, v && owns(s, v) ? v : null])), was = standing(s, x.room);
      for (const [k, v] of Object.entries(x.plan)) if (v && !owns(s, v)) plan[k] = was[k]; // something only tried on makes way for what stood there before
      if (act(s => furnish(s, x.room, plan)).ok === false) return; ui.hold = { ...freshHold(), room: x.room }; render(); toast('Room saved', ROOM[x.room].stages[stageOf(s, x.room) - 1][0], null, 2500);
    },
    holdbuy: async d => { const x = h(), r = await acquire(d.id); if (!r?.ok) return; toast(`${HOLD[d.id].name} is yours`, 'Save the room to leave it standing here.', null, 4000); if (h() === x) again('[data-act=holdsave]'); },
    holdpeek: d => { if (HOLD[d.id]?.kind === 'room') openSheet(peekSheet(state(), d.id)); },
    // Opens at the next step, where the interest is, or at the last one when everything is done.
    holdsteps: d => { if (ROOM[d.id]) openSheet(stepsSheet(state(), d.id, Math.min(ROOM[d.id].stages.length, stageOf(state(), d.id) + 1))); },
    holdstep: d => { const n = +d.key; if (!ROOM[d.id]?.stages[n - 1]) return; const y = $('#sheet').scrollTop; openSheet(stepsSheet(state(), d.id, n)); $('#sheet').scrollTop = y; $(`.steps [data-key="${n}"]`)?.focus({ preventScroll: true }); },
    holdbuild: async d => { const c = HOLD[d.id], r = await acquire(d.id); if (!r?.ok) return; closeSheet(); if (h().room !== c.room) ui.hold = { ...freshHold(), room: c.room }; render(); $('.roomview')?.classList.add('grand'); festival('room', { name: c.stage > 1 ? c.name : ROOM[c.room].name, eyebrow: c.stage > 1 ? 'Your room has grown' : 'A new room', stage: c.stage }); toast(c.stage > 1 ? `Behold the ${c.name}` : `${ROOM[c.room].name} opened`, c.stage > 1 ? 'Looks like you did something with your life.' : 'It is a little bare. Decorate has opinions about that.', null, 5000, '', 'win'); },
    // Which room, or none, is behind the hero on Home. It says nothing about who may visit.
    holdlive: d => { const r = act(s => liveIn(s, d.id)); if (r?.ok === false) return; toast(d.id ? `Home is now the ${ROOM[d.id].name}` : 'Your scene is back on Home', d.id ? `Only you see this. Your rooms are ${state().stronghold.shared ? 'open to friends, as before' : 'still private'}.` : BY_ID[state().equipped.background]?.name ?? '', null, 3500); $(`[data-act=holdlive]`)?.focus({ preventScroll: true }); },
    holdshare: () => openSheet(shareSheet(state())),
    visit: d => { const p = someone(d.id); if (p?.hold) openSheet(visitSheet(p, d.key)); },
  };
}
