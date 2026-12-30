// The Dressing Room and the set pages. What is tried on lives in ui.fit and never touches the save: only Buy, Wear and Save plan do, and each says so.
import { boughtParty } from './party.js';
import { BY_ID, COSMETICS, DEFAULT_EQUIP, RARITIES, SLOTS, slotName } from '../data/cosmetics.js';
import { SETS } from '../data/sets.js';
import { TITLES } from '../data/progression.js';
import { LIMITS } from '../data/config.js';
import { bill, within, dropPlan, onlySet, pieces, planSet, planState, sameLook, savePlan, setLook, setState, setsWith, withSet } from '../core/dressing.js';
import { canWish, setGoal, toggleWish, wished } from '../core/wishes.js';
import { goalButton } from './wishes.js';
import { levelOf, owns } from '../core/game.js';
import { lookOf } from '../core/colors.js';
import { hero } from '../core/art.js';
import { icon, coin } from '../core/icons.js';
import { $, closeSheet, esc, openSheet, plural, sheetHead, toast } from './dom.js';
import { bar, figure, more, need, pressed, preview, rarityTag } from './parts.js';

const money = n => `${n.toLocaleString()} ${coin}<span class="sr"> coins</span>`, RANK = Object.keys(RARITIES), NAMES = { hat: 'Hats', face: 'Glasses', neck: 'Neck', shirt: 'Shirts', jacket: 'Jackets', gloves: 'Gloves', pants: 'Pants', shoes: 'Shoes', back: 'Capes, wings', held: 'Held', pet: 'Pets', aura: 'Auras', background: 'Scenes' };
export const freshFit = s => ({ eq: { ...s.equipped }, slot: 'hat', show: 'all', max: 24, skip: [], set: '' }); // skip: pieces that are only for show. set: the themed set this look came from
const reason = (s, c) => c.retired ? 'No longer available' : c.reward ? need(c.reward) : levelOf(s.xp).level < c.level ? `Opens at level ${c.level}, ${money(c.price)}` : money(c.price);
const blocked = (s, c) => !!c.reward || c.retired || levelOf(s.xp).level < c.level;

// One missing piece: a box that says whether it is on the bill, what it is, and a way to take it off again.
function missingRow(s, f, c, extra = false) {
  const stop = blocked(s, c), on = !stop && !f.skip.includes(c.id);
  return `<li class="k-${c.rarity} ${on ? '' : 'out'}">${stop ? `<span class="tick shut">${icon('lock')}</span>` : `<button class="tick" role="checkbox" aria-checked="${on}" data-act="fitpick" data-id="${c.id}" aria-label="${on ? 'On the bill' : 'Not on the bill'}: ${esc(c.name)}">${on ? icon('check') : ''}</button>`}<button class="linkrow" data-act="fitsee" data-id="${c.id}" aria-label="Look closer at ${esc(c.name)}"><span class="grow"><b>${esc(c.name)}</b><small>${extra ? 'Optional. ' : ''}${reason(s, c)}</small></span></button><button class="iconbtn" data-act="fitoff" data-id="${c.slot}" aria-label="Take off ${esc(c.name)}">${icon('x')}</button></li>`;
}
// The same look with everything unowned left as the hero wears it now.
const wearable = (s, eq) => Object.fromEntries(Object.keys(SLOTS).map(k => [k, !eq[k] || owns(s, eq[k]) ? eq[k] ?? null : s.equipped[k] ?? null]));
// Wearing changes only what differs from the outfit. With a set there is a second way, which says plainly that everything else comes off.
function wearButtons(s, f, b, x) {
  const new_ = !sameLook(wearable(s, f.eq), s.equipped), none = x && !x.have.length, all = b.missing.every(c => f.skip.includes(c.id));
  return `<button class="btn good" data-act="fitwear" ${new_ ? '' : 'disabled'}>${icon('check')}${new_ ? all ? 'Wear this' : 'Wear what I own' : none || !x ? 'Nothing here is yours yet' : 'Wearing all you own'}</button>${x && !none ? replaceButton(s, f.set) : ''}`;
}
const replaceButton = (s, id) => `<button class="btn replace" data-act="fitall" data-id="${id}" ${sameLook(onlySet(s, id), s.equipped) ? 'disabled' : ''}><span>Replace entire outfit<small>Takes off everything else. Your pet stays.</small></span></button>`;
const line = (name, value, cls = '') => `<div class="${cls}"><dt>${name}</dt><dd class="num">${value}</dd></div>`;
function wallet(s, f) {
  const b = bill(s, f.eq, f.skip), same = sameLook(f.eq, s.equipped), x = f.set && setState(s, f.set), part = c => x.pieces.includes(c.id), rows = (list, extra) => `<ul class="hist tried">${list.map(c => missingRow(s, f, c, extra)).join('')}</ul>`;
  const need = x ? b.missing.filter(part) : b.missing, extras = x ? b.missing.filter(c => !part(c)) : [], mine = x ? x.have.filter(id => f.eq[BY_ID[id].slot] === id).map(id => BY_ID[id]) : [], can = b.enough ? [] : within(b.ready, s.coins), left = need.filter(c => !c.reward).reduce((n, c) => n + c.price, 0);
  const title = x ? `${x.name}, ${x.have.length} of ${x.all}` : b.owned ? same ? 'What you are wearing' : 'All of it is yours' : plural(b.missing.length, 'new piece');
  return `<section class="panel bill" ${x ? `style="--k:${x.color}"` : ''}><div class="head"><h2>${title}</h2>${same ? '' : `<button class="btn" data-act="fitreset">${icon('undo')}My outfit</button>`}</div>
  ${mine.length ? `<p class="soft ownline">${icon('check')}Already yours: ${mine.map(c => esc(c.name)).join(', ')}</p>` : ''}
  ${need.length ? `${x ? `<h3>Still missing</h3>` : ''}${rows(need)}` : x && x.done ? '<p class="goldtext">The whole set is yours.</p>' : ''}
  ${extras.length ? `<h3>Optional extras</h3><p class="soft">Not part of the set, and not needed for its title or aura.</p>${rows(extras, true)}` : ''}
  ${b.missing.length ? `<dl class="sums">${x && need.length ? line('Left for the set', money(left)) : ''}${b.earn.filter(c => !x || part(c)).length ? line('To earn, never sold', plural(b.earn.filter(c => !x || part(c)).length, 'piece')) : ''}${line(`Chosen now, ${plural(b.ready.length, 'piece')}`, money(b.now), 'now')}${line('You have', money(s.coins))}${b.ready.length ? line(b.enough ? 'Left afterward' : 'Still to save up', money(Math.abs(b.left)), b.enough ? 'met' : 'unmet') : ''}</dl>` : same ? '<p class="soft">Tap anything below to try it on. Nothing is bought or changed until you say so.</p>' : ''}
  <div class="acts">${b.ready.length ? b.enough ? `<button class="btn gold" data-act="fitbuy">Buy ${plural(b.ready.length, 'piece')} for ${money(b.now)}</button>` : can.length ? `<button class="btn gold" data-act="fitbuy" data-key="can">Buy ${can.length} you can afford for ${money(can.reduce((n, c) => n + c.price, 0))}</button>` : `<button class="btn" disabled>${money(-b.left)} short</button>` : ''}${same ? '' : wearButtons(s, f, b, x)}${same ? '' : `<button class="btn" data-act="fitplan">${icon('heart')}Save as a plan</button>`}</div></section>`;
}
function rack(s, f) {
  const lv = levelOf(s.xp).level, ok = { all: () => true, new: c => !owns(s, c.id), can: c => !owns(s, c.id) && !blocked(s, c) && c.price <= s.coins, mine: c => owns(s, c.id) }[f.show];
  const list = COSMETICS.filter(c => c.slot === f.slot && !(c.retired && !owns(s, c.id)) && ok(c)).sort((a, b) => owns(s, b.id) - owns(s, a.id) || !!a.reward - !!b.reward || (a.level > lv) - (b.level > lv) || a.price - b.price || RANK.indexOf(a.rarity) - RANK.indexOf(b.rarity));
  return `<section class="list rack"><div class="chips slots" role="group" aria-label="Kind of item">${Object.keys(SLOTS).map(k => `<button class="chip" data-act="fitslot" data-id="${k}" ${pressed(f.slot === k)}>${NAMES[k]}${f.eq[k] && !owns(s, f.eq[k]) ? '<i class="newdot" aria-label="trying something new"></i>' : ''}</button>`).join('')}</div>
  <div class="chips" role="group" aria-label="Show">${[['all', 'All'], ['new', 'Not owned'], ['can', 'Affordable'], ['mine', 'Mine']].map(([k, n]) => `<button class="chip small" data-act="fitshow" data-id="${k}" ${pressed(f.show === k)}>${n}</button>`).join('')}</div>
  ${list.length ? `<ul class="fits">${SLOTS[f.slot].required || f.show !== 'all' ? '' : `<li><button class="fit" data-act="fitoff" data-id="${f.slot}" ${pressed(!f.eq[f.slot])}><span class="pic">${icon('x')}</span><b>Nothing</b></button></li>`}${list.slice(0, f.max).map(c => { const own = owns(s, c.id); return `<li><button class="fit k-${c.rarity}" data-act="fiton" data-id="${c.id}" ${pressed(f.eq[f.slot] === c.id)} aria-label="Try on ${esc(c.name)}, ${own ? 'yours' : 'not owned'}"><span class="pic">${preview(s, c)}${own ? '' : blocked(s, c) ? icon('lock') : ''}</span><b>${esc(c.name)}</b><small>${own ? 'Yours' : reason(s, c)}</small></button></li>`; }).join('')}</ul>${more('fitmore', list.length - f.max)}` : '<div class="panel empty"><p>Nothing here right now.</p></div>'}</section>`;
}
const planCard = (s, p) => { const b = { ...bill(s, p.equipped, p.skip) }, x = planState(s, p); b.owned = x.done; return `<li class="item" style="--k:${b.owned ? '#7fd69a' : '#ff9ab8'}"><button class="pic tallpic" data-act="planopen" data-id="${esc(p.id)}" aria-label="Try on ${esc(p.name)}">${hero(lookOf(s), { ...p.equipped, background: null }, {})}${b.owned ? icon('check') : ''}</button><div><b>${esc(p.name)}</b><small>${x.done ? x.set ? `All ${x.all} pieces are yours` : 'All yours now' : `${x.have} of ${x.all} ${x.set ? `${SETS[x.set].name} pieces` : 'pieces'}${x.cost ? `, ${money(x.cost)} to go` : ''}${x.earn ? `, ${x.earn} to earn` : ''}`}</small>${x.extras ? `<small class="soft">Optional: ${plural(x.extras, 'extra')}${x.extraCost ? `, ${money(x.extraCost)}` : ''}</small>` : ''}<div class="pairbtn"><button class="btn ${b.owned ? 'good' : ''}" data-act="planopen" data-id="${esc(p.id)}">Try on</button><button class="iconbtn" data-act="plandrop" data-id="${esc(p.id)}" aria-label="Delete ${esc(p.name)}">${icon('x')}</button></div></div></li>`; };
export const plansList = s => s.plans.length ? `<ul class="items plans">${s.plans.map(p => planCard(s, p)).join('')}</ul>` : '';
export function dressing(s, ui) {
  const f = ui.fit ??= freshFit(s), b = bill(s, f.eq, f.skip);
  return `<div class="page dressing"><div class="head"><h1>Dressing Room</h1><span class="headbtns"><a class="btn" href="#sets">${icon('crown')}Sets</a><a class="btn" href="#avatar">${icon('helm')}Avatar</a></span></div>
  <div class="fitgrid"><div class="fitleft"><section class="stage round" aria-label="Your hero in the dressing room">${figure({ ...s, equipped: f.eq }, `Your hero trying on ${esc(pieces(f.eq).filter(c => !owns(s, c.id)).map(c => c.name).join(', ') || 'their own clothes')}`)}</section><div class="underpic"><span class="trying">${b.missing.length ? 'Just trying it on' : 'From your wardrobe'}</span></div>${wallet(s, f)}</div>
  <div class="list">${rack(s, f)}</div></div>
  <section class="list" id="plans"><div class="head"><div><h2>Planned outfits</h2><small class="soft">Looks to work toward. Outfits you own are saved on Avatar.</small></div><span class="soft num">${s.plans.length} of ${LIMITS.plans}</span></div>${plansList(s) || '<p class="soft">Try some things on, then choose Save as a plan.</p>'}</section></div>`;
}
const planSheet = () => `${sheetHead('Save as a plan')}<p>A plan is a wish for a whole outfit. It costs nothing, and it keeps count as you collect the pieces.</p><label class="f">Name<input type="text" id="plan-name" maxlength="${LIMITS.outfitNameLength}" placeholder="Winter banquet" autocomplete="off"></label><label class="switch"><input type="checkbox" id="plan-wish">Also put the missing pieces on my wishlist</label><p class="err" id="plan-err" role="alert"></p><div class="acts"><button class="btn" data-act="close">Cancel</button><button class="btn gold" data-act="plansave">Save plan</button></div>`;
// list: what is bought. rest: how many other pieces of the look stay unbought.
const buySheet = (s, list, rest) => { const sum = list.reduce((n, c) => n + c.price, 0); return `${sheetHead(`Buy ${plural(list.length, 'piece')}?`)}<ul class="hist">${list.map(c => `<li class="k-${c.rarity}"><span class="grow"><b>${esc(c.name)}</b><small>${slotName(c)}</small></span><span class="num">${money(c.price)}</span></li>`).join('')}</ul><dl class="sums">${line('Total', money(sum))}${line('Left afterward', money(s.coins - sum))}</dl>${rest ? `<p class="soft">${plural(rest, 'other piece')} of this look will not be bought or charged.</p>` : ''}<div class="acts"><button class="btn" data-act="close">Cancel</button><button class="btn gold" data-act="fitpay">Buy for ${money(sum)}</button></div>`; };

// ---- themed sets
const setCard = (s, id) => { const x = setState(s, id); return `<li class="setcard ${x.done ? 'done' : ''}" style="--k:${x.color}"><button class="setpic" data-act="setview" data-id="${id}" aria-label="See the ${x.name} set">${figure({ ...s, equipped: setLook(s.equipped, id, false) }, `The ${x.name} set`, { rich: false })}</button><div class="list"><div><h2>${x.name}</h2><p class="flavor">${x.says}</p></div><div class="wishbar"><span class="top"><span>${x.done ? 'Set complete' : x.left ? `${money(x.left)} to go` : 'Collected'}</span><b class="num">${x.have.length}/${x.all}</b></span>${bar(x.have.length, x.all, x.color, `${x.name} pieces`)}</div><button class="btn ${x.done ? 'good' : 'gold'}" data-act="setview" data-id="${id}">${x.done ? 'Admire it' : 'See the set'}</button></div></li>`; };
const group = (s, name, says, first) => `<section class="list"><div><h2>${name}</h2><small class="soft">${says}</small></div><ul class="setlist">${Object.keys(SETS).filter(id => !!SETS[id].first === first).map(id => setCard(s, id)).join('')}</ul></section>`;
export function sets(s) {
  return `<div class="page"><div class="head"><div><h1>Themed sets</h1><small class="soft">Collect every piece for a title and an aura that are never sold.</small></div><span class="headbtns"><a class="btn" href="#dressing">${icon('shirt')}Dressing Room</a><a class="btn" href="#avatar">${icon('helm')}Avatar</a></span></div>
  ${group(s, 'For your first days', 'A piece or two a day, and it is yours within the week or so.', true)}${group(s, 'The grand sets', 'Something to save for.', false)}</div>`;
}
export function setSheet(s, id) {
  const x = setState(s, id), title = TITLES.find(t => t.set === id), aura = BY_ID[x.aura], cost = x.left, look = setLook(s.equipped, id), wearing = x.pieces.every(p => s.equipped[BY_ID[p].slot] === p), glowing = wearing && s.equipped.aura === x.aura;
  return `${sheetHead(x.name)}<div class="preview tallp framed" style="--k:${x.color}">${figure({ ...s, equipped: look }, `Your hero in the whole ${x.name} set`)}</div><div class="underpic"><span class="trying">${x.done ? 'Yours, all of it' : 'Just trying it on'}</span></div>
  <div class="wishbar" style="--k:${x.color}"><span class="top"><span>${x.done ? 'Set complete' : cost ? `${money(cost)} to go` : 'To go'}</span><b class="num">${x.have.length}/${x.all} pieces</b></span>${bar(x.have.length, x.all, x.color, `${x.name} pieces`)}</div>
  <ul class="setpieces">${x.pieces.map(p => { const c = BY_ID[p], own = owns(s, p); return `<li class="k-${c.rarity} ${own ? 'have' : ''}"><button data-act="view" data-id="${p}" aria-label="${esc(c.name)}, ${own ? 'owned' : 'missing'}"><span class="pic">${preview(s, c)}${own ? icon('check') : ''}</span><b>${esc(c.name)}</b><small>${own ? 'Owned' : reason(s, c)}</small></button></li>`; }).join('')}</ul>
  ${x.scene ? `<button class="linkrow panel sceneline" data-act="view" data-id="${x.scene.id}"><span class="pic">${preview(s, x.scene)}</span><span class="grow"><b>${esc(x.scene.name)}</b><small>The scene behind it. Optional, not part of the set. ${owns(s, x.scene.id) ? 'Yours' : reason(s, x.scene)}</small></span></button>` : ''}
  <section class="panel setprize ${x.done ? 'got' : ''}"><h3>${x.done ? 'You earned' : 'For the whole set'}</h3><div class="prizes"><button class="setaura k-${aura.rarity}" data-act="view" data-id="${aura.id}" aria-label="Look at the aura ${esc(aura.name)}"><span class="pic">${preview(s, aura)}</span><span><b>${esc(aura.name)}</b><small>${RARITIES[aura.rarity].name} aura</small></span></button><p><b class="goldtext">"${esc(title.name)}"</b><small>${RARITIES[title.rarity].name} title</small></p></div></section>
  ${x.done ? `<button class="btn good wide" data-act="setwear" data-id="${id}" ${glowing ? 'disabled' : ''}>${glowing ? 'You are wearing it' : wearing ? 'Put on its aura too' : 'Wear the whole set'}</button>${replaceButton(s, id)}` : `<button class="btn gold wide" data-act="settry" data-id="${id}">${icon('shirt')}Try it in the Dressing Room</button>${goalButton(s, setGoal(id))}`}<p class="soft">Pieces you already own count. Mix them with anything. A set changes how you look and nothing else.</p>`;
}
export const setLine = (s, id) => setsWith(id).map(k => { const x = setState(s, k); return `<button class="btn wide setlink" data-act="setview" data-id="${k}" style="--k:${x.color}">${icon('crown')}Part of the ${x.name} set <span class="num">${x.have.length}/${x.all}</span></button>`; }).join('');

export function dressingActions({ ui, state, act, render, acquire }) {
  const fit = () => ui.fit ??= freshFit(state()), again = sel => { const rack = $('.chips.slots')?.scrollLeft ?? 0; render(); if ($('.chips.slots')) $('.chips.slots').scrollLeft = rack; if (sel) $(sel)?.focus({ preventScroll: true }); };
  const go = (eq, { skip = [], set = '' } = {}) => { ui.fit = { ...fit(), eq: { ...eq }, skip: [...skip], set }; closeSheet(); if (location.hash === '#dressing') { render(); scrollTo(0, 0); } else location.hash = 'dressing'; };
  const wear = eq => act(s => { for (const c of pieces(eq)) if (!owns(s, c.id)) return { ok: false, error: `You do not own ${c.name} yet.` }; for (const k in SLOTS) s.equipped[k] = eq[k] ?? DEFAULT_EQUIP[k]; return { ok: true }; });
  return {
    fitslot: d => { Object.assign(fit(), { slot: d.id, max: 24 }); again(`[data-act=fitslot][data-id=${d.id}]`); }, fitshow: d => { Object.assign(fit(), { show: d.id, max: 24 }); again(`[data-act=fitshow][data-id=${d.id}]`); }, fitmore: () => { fit().max += 24; again(); },
    fiton: d => { const f = fit(), c = BY_ID[d.id]; if (f.eq[c.slot] !== c.id) f.skip = f.skip.filter(x => x !== c.id); f.eq = { ...f.eq, [c.slot]: c.id }; if (f.set && !SETS[f.set].pieces.some(x => f.eq[BY_ID[x].slot] === x)) f.set = ''; again(`[data-act=fiton][data-id="${d.id}"]`); },
    fitoff: d => { const f = fit(); f.eq = { ...f.eq, [d.id]: SLOTS[d.id].required ? state().equipped[d.id] : null }; again('.rack [aria-pressed=true].fit'); },
    fitpick: d => { const f = fit(); f.skip = f.skip.includes(d.id) ? f.skip.filter(x => x !== d.id) : [...f.skip, d.id]; again(`[data-act=fitpick][data-id="${d.id}"]`); },
    fitreset: () => { ui.fit = { ...fit(), eq: { ...state().equipped }, skip: [], set: '' }; again('.fit[aria-pressed=true]'); toast('Back to your own outfit', '', null, 2000); },
    fitsee: d => openSheet(closer(state(), d.id)), fitadd: d => { const c = BY_ID[d.id]; ui.fit = { ...fit(), slot: c.slot ?? fit().slot }; go({ ...fit().eq, [c.slot]: c.id }, fit()); },
    fitwear: () => { if (wear(wearable(state(), fit().eq)).ok !== false) toast('Looking good', 'Your hero is wearing it now.', null, 2500); },
    // Everything off but the pet, then the set. One press on the message brings the old outfit back.
    fitall: d => {
      const old = { ...state().equipped }, open = !!$('#sheet[open]'); if (wear(onlySet(state(), d.id)).ok === false) return; if (ui.fit?.set === d.id && !open) { ui.fit.eq = { ...withSet(state(), d.id) }; render(); } if (open) openSheet(setSheet(state(), d.id));
      toast('Outfit replaced', 'Everything you took off is still yours.', { label: 'Put it back', icon: 'undo', run: () => { act(s => { for (const k in SLOTS) s.equipped[k] = old[k] && owns(s, old[k]) ? old[k] : DEFAULT_EQUIP[k]; return { ok: true }; }); if (ui.fit?.set) ui.fit.eq = withSet(state(), ui.fit.set); render(); } }, 7000);
    },
    fitbuy: () => { const s = state(), f = fit(), b = bill(s, f.eq, f.skip), list = b.enough ? b.ready : within(b.ready, s.coins); f.cart = list.map(c => c.id); if (list.length) openSheet(buySheet(s, list, b.missing.length - list.length)); },
    fitpay: async () => {
      const f = fit(), cart = f.cart ?? [], list = bill(state(), f.eq, f.skip).ready.filter(c => cart.includes(c.id)), got = [], more = [], titles = []; f.cart = null; closeSheet(); // exactly what the page listed, and only once
      for (const c of list) { const r = await acquire(c.id); if (!r?.ok) break; got.push(c); titles.push(...r.titles); more.push(...r.titles.map(t => `New title: ${t.name}`), ...r.ach.map(a => `Achievement: ${a.name}`)); }
      if (got.length) { render(); toast(`${plural(got.length, 'piece')} added to your wardrobe`, got.length < list.length ? 'The rest was not bought or charged.' : bill(state(), fit().eq).owned ? 'The whole look is yours. Press Wear this to put it on.' : '', null, 5000, '', 'win', '', more); boughtParty(got, titles); }
    },
    fitplan: () => openSheet(planSheet()),
    plansave: () => {
      const eq = fit().eq, wish = $('#plan-wish').checked, name = $('#plan-name').value; let r;
      act(s => { r = savePlan(s, name, eq, fit()); if (r.ok && wish) for (const c of bill(s, eq).missing) if (!fit().skip.includes(c.id)) if (canWish(s, c.id) && !wished(s, c.id)) toggleWish(s, c.id); return { ok: true }; }, true);
      if (!r.ok) { $('#plan-err').textContent = r.error; $('#plan-name').focus(); return; } closeSheet(); render(); toast('Plan saved', 'It is under Planned outfits, here and in your wishlist.', null, 3500);
    },
    // A plan for a set goes over the outfit like the set itself. Any other plan is a whole look of its own.
    planopen: d => { const p = state().plans.find(x => x.id === d.id), set = p && planSet(p); if (p) go(set ? { ...state().equipped, ...Object.fromEntries(pieces(p.equipped).filter(c => c.id !== DEFAULT_EQUIP[c.slot]).map(c => [c.slot, c.id])) } : p.equipped, { ...p, set }); }, plandrop: d => { act(s => dropPlan(s, d.id)); toast('Plan deleted', 'Anything you bought for it is still yours.', null, 3000); if ($('#sheet[open]')) $('#sheet [data-act=wishes]')?.click(); },
    setview: d => openSheet(setSheet(state(), d.id)), settry: d => { const { background } = SETS[d.id]; const scene = background && !owns(state(), background); go({ ...withSet(state(), d.id), ...(scene ? { background } : {}) }, { set: d.id, skip: scene ? [background] : [] }); }, // The pieces first. The aura on the hero is only changed by asking for it.
    setwear: d => { const s = state(), x = setState(s, d.id), on = x.pieces.every(p => s.equipped[BY_ID[p].slot] === p); if (wear({ ...withSet(s, d.id, true), ...(on && owns(s, x.aura) ? { aura: x.aura } : {}) }).ok === false) return; openSheet(setSheet(state(), d.id)); toast(`${SETS[d.id].name}, head to toe`, '', null, 2500); },
  };
}
const closer = (s, id) => { const c = BY_ID[id]; return `${sheetHead(c.name)}<div class="closer k-${c.rarity} ${c.slot === 'background' ? 'wideart' : ''}" style="--zoom:1"><div>${preview(s, c)}</div></div><p>${rarityTag(c.rarity)} ${slotName(c)}. ${reason(s, c)}</p>${c.desc ? `<p class="flavor">${esc(c.desc)}</p>` : ''}<div class="acts"><button class="btn" data-act="close">Keep trying it on</button><button class="btn" data-act="closer" data-id="${id}">${icon('search')}Enlarge</button></div>`; };
