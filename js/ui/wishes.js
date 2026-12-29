// The wishlist on screen: the heart on every item, the featured wish on Home, and the sheet with all of them.
import { BY_ID, RARITIES } from '../data/cosmetics.js';
import { CATEGORIES } from '../data/activities.js';
import { canWish, wished, wishState } from '../core/wishes.js';
import { summarize } from '../core/game.js';
import { icon, coin } from '../core/icons.js';
import { esc, plural, sheetHead } from './dom.js';
import { plansList } from './dressing.js';
import { bar, need, preview, pressed, rarityTag } from './parts.js';

export const heart = (s, c, wide = false) => !canWish(s, c.id) ? '' : `<button class="${wide ? 'btn wide' : 'wish'}" data-act="wish" data-id="${c.id}" ${pressed(wished(s, c.id))} aria-label="${wished(s, c.id) ? 'Take' : 'Add'} ${esc(c.name)} ${wished(s, c.id) ? 'off your' : 'to your'} wishlist">${icon('heart')}${wide ? wished(s, c.id) ? 'On your wishlist' : 'Add to wishlist' : ''}</button>`;

const SAYS = {
  achievement: x => [`${x.a.name}: ${x.a.text.toLowerCase()}`, `${x.value.toLocaleString()} of ${x.target.toLocaleString()}`], journey: x => ['Daily rewards claimed', `${x.value} of ${x.target}`],
  stat: x => [`${CATEGORIES[x.stat].stat} level`, `${x.value} of ${x.target}`], collect: x => ['Collection complete', `${x.value}% of ${x.target}%`], level: x => ['Hero level', `${x.value} of ${x.target}`],
  coins: x => [x.done ? 'You have enough coins' : `${(x.target - x.value).toLocaleString()} coins to go`, `${x.value.toLocaleString()} of ${x.target.toLocaleString()} ${coin}<span class="sr"> coins</span>`], together: x => ['Fellowship challenges finished', `${x.value} of ${x.target}`],
};
function progress(s, w) {
  return w.steps.map(x => { if (x.kind === 'referral') return `<p class="need">${need(w.c.reward)}</p>`; const [what, count] = SAYS[x.kind](x); return `<div class="wishbar"><span class="top"><span>${esc(what)}</span><b class="num">${count}</b></span>${bar(x.value, x.target, x.done ? 'var(--good)' : x.kind === 'coins' ? 'var(--gold)' : RARITIES[w.c.rarity].color ?? 'var(--gold)', esc(what))}</div>`; }).join('');
}
const get = w => !w.ready || w.price === null ? '' : `<button class="btn gold" data-act="view" data-id="${w.c.id}">Get it for ${w.price.toLocaleString()} ${coin}</button>`;

export function wishOnHome(s, sum = summarize(s)) {
  const { main, ids, got } = s.wishes;
  if (!main) { const last = got.at(-1); return !last ? '' : `<section class="wishcard quiet"><span class="wishdone">${icon('check')}</span><p class="grow"><b>Wish granted</b><small>${esc(BY_ID[last.id].name)} is yours. What is next?</small></p><a class="btn" href="#shop">Pick a new one</a></section>`; }
  const w = wishState(s, main, sum);
  return `<section class="wishcard k-${w.c.rarity}" aria-label="Featured wish"><button class="wishpic" data-act="view" data-id="${main}" aria-label="Try on ${esc(w.c.name)}">${preview(s, w.c)}</button><div class="grow"><small class="eyebrow">${icon('heart')}${w.price === null ? 'Working toward' : 'Saving up for'}</small><b class="wishname">${esc(w.c.name)}</b> ${rarityTag(w.c.rarity)}${progress(s, w)}<div class="wishacts">${get(w)}<button class="btn" data-act="wishes">${ids.length > 1 ? `Wishlist (${ids.length})` : 'Wishlist'}</button></div></div></section>`;
}
export function wishSheet(s) {
  const sum = summarize(s), { main, ids, got } = s.wishes, order = [...ids].sort((a, b) => (b === main) - (a === main));
  return `${sheetHead('Wishlist')}<p class="soft">Coins you have: <b class="ink num">${s.coins.toLocaleString()} ${coin}</b>. The featured wish is shown on Home.</p>
  ${order.length ? `<ul class="wishlist">${order.map(id => { const w = wishState(s, id, sum); return `<li class="wishcard k-${w.c.rarity} ${id === main ? 'main' : ''}"><button class="wishpic" data-act="view" data-id="${id}" aria-label="Try on ${esc(w.c.name)}">${preview(s, w.c)}</button><div class="grow"><b class="wishname">${esc(w.c.name)}</b> ${rarityTag(w.c.rarity)}${progress(s, w)}<div class="wishacts">${get(w)}${id === main ? `<span class="on">${icon('home')}On Home</span>` : `<button class="btn" data-act="feature" data-id="${id}">Show on Home</button>`}<button class="iconbtn" data-act="unwish" data-id="${id}" aria-label="Take ${esc(w.c.name)} off your wishlist">${icon('x')}</button></div></div></li>`; }).join('')}</ul>` : `<div class="panel empty"><p>No open wishes. Tap the heart on anything in the shop or your collection.</p><button class="btn gold" data-act="toshop" data-id="all">Browse the shop</button></div>`}
  ${s.plans.length ? `<h3>Planned outfits</h3>${plansList(s)}` : ''}
  ${got.length ? `<h3>Came true</h3><ul class="hist">${[...got].reverse().slice(0, 10).map(g => `<li><span class="grow"><b>${esc(BY_ID[g.id].name)}</b><small>${new Date(g.t).toLocaleDateString([], { month: 'short', day: 'numeric' })}</small></span><span class="on">${icon('check')}Yours</span></li>`).join('')}</ul>` : ''}`;
}
export const wishButton = s => `<button class="btn" data-act="wishes">${icon('heart')}Wishlist${s.wishes.ids.length ? ` (${s.wishes.ids.length})` : ''}</button>`;
