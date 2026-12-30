// The wishlist on screen: the heart on every item, the featured wish on Home, and the sheet with all of them.
import { BY_ID, RARITIES } from '../data/cosmetics.js';
import { CATEGORIES } from '../data/activities.js';
import { canWish, goalOf, wished, wishState } from '../core/wishes.js';
import { setLook } from '../core/dressing.js';
import { lookOf } from '../core/colors.js';
import { hero, scene } from '../core/art.js';
import { summarize } from '../core/game.js';
import { icon, coin } from '../core/icons.js';
import { esc, plural, sheetHead } from './dom.js';
import { plansList } from './dressing.js';
import { emptyRoom } from './room.js';
import { gearArt } from './petart.js';
import { bar, need, preview, pressed, rarityTag } from './parts.js';

export const heart = (s, c, wide = false) => !canWish(s, c.id) ? '' : `<button class="${wide ? 'btn wide' : 'wish'}" data-act="wish" data-id="${c.id}" ${pressed(wished(s, c.id))} aria-label="${wished(s, c.id) ? 'Take' : 'Add'} ${esc(c.name)} ${wished(s, c.id) ? 'off your' : 'to your'} wishlist">${icon('heart')}${wide ? wished(s, c.id) ? 'On your wishlist' : 'Add to wishlist' : ''}</button>`;

const SAYS = {
  achievement: x => [`${x.a.name}: ${x.a.text.toLowerCase()}`, `${x.value.toLocaleString()} of ${x.target.toLocaleString()}`], journey: x => ['Daily rewards claimed', `${x.value} of ${x.target}`],
  stat: x => [`${CATEGORIES[x.stat].stat} level`, `${x.value} of ${x.target}`], collect: x => ['Collection complete', `${x.value}% of ${x.target}%`], level: x => ['Hero level', `${x.value} of ${x.target}`],
  coins: x => [x.done ? 'You have enough coins' : `${(x.target - x.value).toLocaleString()} coins to go`, `${x.value.toLocaleString()} of ${x.target.toLocaleString()} ${coin}<span class="sr"> coins</span>`], together: x => ['Fellowship challenges finished', `${x.value} of ${x.target}`],
  pieces: x => ['Pieces you own', `${x.value} of ${x.target}`], tiers: x => ['Path tiers finished', `${x.value} of ${x.target}`], needs: x => [`${x.name} comes first`, `${x.value} of 1`],
};
function progress(s, w) {
  return w.steps.map(x => { if (x.kind === 'referral') return `<p class="need">${need(w.c.reward)}</p>`; const [what, count] = SAYS[x.kind](x); return `<div class="wishbar"><span class="top"><span>${esc(what)}</span><b class="num">${count}</b></span>${bar(x.value, x.target, x.done ? 'var(--good)' : x.kind === 'coins' ? 'var(--gold)' : RARITIES[w.rarity].color ?? 'var(--gold)', esc(what))}</div>`; }).join('');
}
const KIND = { item: 'item', set: 'whole set', room: 'Stronghold room', gear: 'pet accessory' }, money = n => `${n.toLocaleString()} ${coin}<span class="sr"> coins</span>`;
const get = w => !w.ready || w.price === null ? '' : `<button class="btn gold" data-act="goalgo" data-id="${w.id}">Get it for ${money(w.price)}</button>`;
// The next piece of a set, with its price. Pressing it opens that piece.
const nextPiece = (s, w) => !w.next ? '' : `<button class="nextpiece k-${w.next.rarity}" data-act="view" data-id="${w.next.id}"><span class="pic">${preview(s, w.next)}</span><span class="grow"><small>${w.can ? 'You can get this now' : 'Next piece'}</small><b>${esc(w.next.name)}</b></span><span class="num">${w.next.reward ? 'Earned' : money(w.next.price)}</span></button>`;
// The goal itself as a picture: the item, a hero in the whole set, the room as it will be, or the accessory.
const picture = (s, w) => w.kind === 'set' ? `${w.c.background ? scene(w.c.background) : ''}${hero(lookOf(s), setLook(s.equipped, w.set, false), {})}` : w.kind === 'room' ? `<span class="roomthumb">${emptyRoom(w.c.room, w.c.stage)}</span>` : w.kind === 'gear' ? gearArt(w.id) : preview(s, w.c);
const wishPic = (s, w) => `<button class="wishpic is-${w.kind}" data-act="goalgo" data-id="${w.id}" aria-label="Go to ${esc(w.name)}">${picture(s, w)}</button>`;
// "Save up for this", wherever a goal can be chosen. Pressed again, it leaves Home and the wishlist.
export const goalButton = (s, id, cls = 'btn wide') => { if (!canWish(s, id)) return ''; const on = s.wishes.main === id, g = goalOf(id); return `<button class="${cls} goalbtn" data-act="goalset" data-id="${id}" ${pressed(on)} aria-label="${on ? `${esc(g.name)} is your goal on Home. Press to take it off` : `Make ${esc(g.name)} your goal on Home`}">${icon(on ? 'check' : 'flag')}${on ? 'Your goal on Home' : 'Make this my goal'}</button>`; };

export function wishOnHome(s, sum = summarize(s)) {
  const { main, ids, got } = s.wishes;
  if (!main) { const last = got.at(-1); return !last ? '' : `<section class="wishcard quiet"><span class="wishdone">${icon('check')}</span><p class="grow"><b>Wish granted</b><small>${esc(goalOf(last.id).name)} is yours. What is next?</small></p><a class="btn" href="#shop">Pick a new one</a></section>`; }
  const w = wishState(s, main, sum);
  return `<section class="wishcard k-${w.rarity}" aria-label="Your goal" data-goal="${w.kind}">${wishPic(s, w)}<div class="grow"><small class="eyebrow">${icon('flag')}${w.price === null ? 'Working toward' : 'Saving up for'} ${w.kind === 'item' ? 'an' : 'a'} ${KIND[w.kind]}</small><button class="wishname linkish" data-act="goalgo" data-id="${main}">${esc(w.name)}</button> ${rarityTag(w.rarity)}${progress(s, w)}${nextPiece(s, w)}<div class="wishacts">${get(w)}<button class="btn" data-act="wishes">${ids.length > 1 ? `All goals (${ids.length})` : 'Goals'}</button></div></div></section>`;
}
export function wishSheet(s) {
  const sum = summarize(s), { main, ids, got } = s.wishes, order = [...ids].sort((a, b) => (b === main) - (a === main));
  return `${sheetHead('Goals and wishlist')}<p class="soft">Coins you have: <b class="ink num">${s.coins.toLocaleString()} ${coin}</b>. One goal is shown on Home. It can be an item, a whole set, a Stronghold room or something for your pet.</p>
  ${order.length ? `<ul class="wishlist">${order.map(id => { const w = wishState(s, id, sum); return `<li class="wishcard k-${w.rarity} ${id === main ? 'main' : ''}">${wishPic(s, w)}<div class="grow"><b class="wishname">${esc(w.name)}</b> ${rarityTag(w.rarity)}${progress(s, w)}<div class="wishacts">${get(w)}${id === main ? `<span class="on">${icon('home')}On Home</span>` : `<button class="btn" data-act="feature" data-id="${id}">Show on Home</button>`}<button class="iconbtn" data-act="unwish" data-id="${id}" aria-label="Take ${esc(w.name)} off your wishlist">${icon('x')}</button></div></div></li>`; }).join('')}</ul>` : `<div class="panel empty"><p>No open wishes. Tap a heart in the shop, or choose Make this my goal.</p></div>`}
  <h3>Find something to save for</h3><div class="opts goalways"><button class="btn" data-act="toshop" data-id="all">${icon('shop')}The shop</button><a class="btn" href="#sets">${icon('crown')}Themed sets</a><a class="btn" href="#stronghold">${icon('castle')}Stronghold</a>${s.equipped.pet ? `<button class="btn" data-act="pet">${icon('paw')}Pet things</button>` : ''}</div>
  ${s.plans.length ? `<h3>Planned outfits</h3>${plansList(s)}` : ''}
  ${got.length ? `<h3>Came true</h3><ul class="hist">${[...got].reverse().slice(0, 10).map(g => `<li><span class="grow"><b>${esc(goalOf(g.id).name)}</b><small>${new Date(g.t).toLocaleDateString([], { month: 'short', day: 'numeric' })}</small></span><span class="on">${icon('check')}Yours</span></li>`).join('')}</ul>` : ''}`;
}
export const wishButton = s => `<button class="btn" data-act="wishes">${icon('heart')}Wishlist${s.wishes.ids.length ? ` (${s.wishes.ids.length})` : ''}</button>`;
