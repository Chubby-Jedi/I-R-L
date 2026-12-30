// The shop and the item page. Owned items never appear in the shop. They live in the Avatar screen.
import { COSMETICS, RARITIES, AISLES, BY_ID, slotName } from '../data/cosmetics.js';
import { levelOf, owns, priceOf, wearing, showOff, coveredBy } from '../core/game.js';
import { partsOf } from '../core/colors.js';
import { icon, coin } from '../core/icons.js';
import { esc, plural, sheetHead } from './dom.js';
import { setLine } from './dressing.js';
import { goalButton, heart, wishButton } from './wishes.js';
import { ACH, card, figure, more, need, preview, pressed, rarityTag } from './parts.js';
import { CROPS, hero, scene } from '../core/art.js';
import { lookOf } from '../core/colors.js';

const aisleOf = c => AISLES.find(a => a.test(c));
const RANK = Object.keys(RARITIES), TEXT = new Map();
const textOf = c => { if (!TEXT.has(c.id)) TEXT.set(c.id, ` ${c.name} ${RARITIES[c.rarity].name} ${slotName(c)} ${aisleOf(c).name} ${c.desc ?? ''}`.toLowerCase()); return TEXT.get(c.id); };
const forSale = s => COSMETICS.filter(c => c.rarity !== 'starter' && !c.reward?.journey && !c.reward?.referral && !c.reward?.together && !owns(s, c.id));
const canBuy = (s, c, level) => !c.reward && level >= c.level && s.coins >= priceOf(s, c);

// What the shop opens with, so its pictures can be fetched ahead of time.
export const shopFirst = (s, n) => forSale(s).sort((a, b) => !!a.reward - !!b.reward || RANK.indexOf(a.rarity) - RANK.indexOf(b.rarity) || a.price - b.price).slice(0, n);
export function shopList(s, ui) {
  const words = ui.shopQ.toLowerCase().split(/\s+/).filter(Boolean), level = levelOf(s.xp).level, sale = forSale(s);
  const all = sale.filter(c => words.every(w => textOf(c).includes(' ' + w)) && (!ui.afford || canBuy(s, c, level)));
  const inAisle = (from, id) => from.filter(c => id === 'all' ? true : id === 'earned' ? c.reward : aisleOf(c).id === id), here = inAisle(all, ui.shop), filtered = words.length || ui.afford;
  const list = here.filter(c => ui.rarity === 'all' || c.rarity === ui.rarity).sort((a, b) => !!a.reward - !!b.reward || RANK.indexOf(a.rarity) - RANK.indexOf(b.rarity) || a.price - b.price);
  const kinds = Object.entries(RARITIES).filter(([k]) => k !== 'starter');
  const none = () => !inAisle(sale, ui.shop).length ? `<div class="panel empty"><p class="big">Collection complete!</p><p>Everything here is already in your wardrobe.</p><a class="btn" href="#avatar">Open Avatar</a></div>`
    : `<div class="panel empty"><p>${words.length ? `Nothing here matches "${esc(ui.shopQ.trim())}"${ui.afford ? ' within your means' : ''}.` : ui.afford ? `Nothing here for ${plural(s.coins, 'coin')} or less yet. A few good deeds will fix that.` : `No ${RARITIES[ui.rarity].name.toLowerCase()} items are left in this category.`}</p><button class="btn" data-act="shopclear">Clear filters</button></div>`;
  const pick = (id, label, cur, rows) => `<label class="f">${label}<select id="${id}">${rows.map(([k, n, count]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${n}${count === undefined ? '' : ` (${count})`}</option>`).join('')}</select></label>`;
  const aisles = [['all', 'Everything'], ...AISLES.map(a => [a.id, a.name]), ['earned', 'Exclusive rewards']].map(([k, n]) => [k, n, inAisle(all, k).length]), tiers = kinds.map(([k, r]) => [k, r.name, here.filter(c => c.rarity === k).length]);
  // Phones get two menus, wider screens get every choice as a button. CSS shows one or the other.
  return `<div class="shopmenus">${pick('shop-aisle', 'Category', ui.shop, aisles)}${pick('shop-rarity', 'Rarity', ui.rarity, [['all', 'Any'], ...tiers])}</div>
  <div class="filters"><h2 class="mini">Category</h2><div class="chips" role="group" aria-label="Category">${aisles.map(([k, n, count]) => `<button class="chip" data-act="shopslot" data-id="${k}" ${pressed(ui.shop === k)}>${n} <span class="num count">${count}</span></button>`).join('')}</div>
  <h2 class="mini">Rarity</h2><div class="chips" role="group" aria-label="Rarity"><button class="chip" data-act="rarity" data-id="all" ${pressed(ui.rarity === 'all')}>Any</button>${tiers.map(([k, n, count]) => `<button class="chip k-${k}" data-act="rarity" data-id="${k}" ${pressed(ui.rarity === k)}><i class="gemdot"></i>${n} <span class="num count">${count}</span></button>`).join('')}</div></div>
  ${ui.shop === 'earned' || ui.rarity === 'mythic' ? '<p class="soft">Coins cannot buy these. Each one waits at a stat milestone, a level or an achievement.</p>' : ''}
  <p class="sr" role="status">${filtered ? plural(list.length, 'item') : ''}</p>
  ${list.length ? `<ul class="items">${list.slice(0, ui.shopMax).map(c => tile(s, c, ui.tryOn)).join('')}</ul>${more('shopmore', list.length - ui.shopMax)}` : none()}`;
}
// The fitting room above the shelves: the hero in whatever was tapped last, with its price beside it.
export function fitting(s, ui) {
  const c = BY_ID[ui.tryOn], own = c && owns(s, c.id), price = c && priceOf(s, c), short = c && price - s.coins, shut = c && (c.reward || levelOf(s.xp).level < c.level);
  const say = !c ? '' : own ? 'Yours' : shut ? need(c.reward ?? { level: c.level }) : short > 0 ? `${short.toLocaleString()} more coins to go` : '';
  const act = !c ? '' : own ? (wearing(s, c) ? '<span class="on">Equipped</span>' : `<button class="btn good" data-act="equip" data-id="${c.id}">Equip</button>`) : shut || short > 0 ? '' : `<button class="btn gold" data-act="buy" data-id="${c.id}" aria-label="Buy ${esc(c.name)} for ${price} coins">Buy ${price.toLocaleString()} ${coin}</button>`;
  const aside = c && !wearing(s, c) ? showOff(s.equipped, c).off : [];
  return `<section class="stage fitting ${c ? `k-${c.rarity}` : ''}" aria-label="Fitting room">${figure(c ? { ...s, equipped: showOff(s.equipped, c).equipped } : s, c ? `Your hero trying on ${esc(c.name)}` : 'Your hero')}
  <div class="fitbar">${c ? `<div class="grow"><small class="rar">${RARITIES[c.rarity].name}</small><b>${esc(c.name)}</b>${say ? `<small>${say}</small>` : ''}${aside.length ? `<small>Shown without your ${aside.map(x => esc(BY_ID[x].name)).join(' and ')}</small>` : ''}</div><button class="btn" data-act="view" data-id="${c.id}">Details</button>${act}` : '<p class="grow">Tap anything to try it on.</p>'}</div></section>`;
}
export const shop = (s, ui) => `<div class="page shoppage"><h1 class="sr">Shop</h1>${fitting(s, ui)}<div class="shelves">
  <div class="searchline"><input type="search" id="shop-q" aria-label="Search the shop" placeholder="Search items" value="${esc(ui.shopQ)}" maxlength="40" autocomplete="off" enterkeyhint="search"><button class="chip" data-act="afford" ${pressed(ui.afford)}>${coin}<span>Affordable<span class="wideonly"> only</span></span></button>${wishButton(s)}</div>
  <div id="shop-list" class="list">${shopList(s, ui)}</div></div></div>`;

// One thing on a shelf: its picture, its rarity and its price. The name is on the fitting bar and read out here.
const tile = (s, c, now) => { const price = priceOf(s, c), locked = c.reward || levelOf(s.xp).level < c.level; return `<li class="item tile k-${c.rarity}"><button class="pic ${locked ? 'locked' : ''}" data-act="try" data-id="${c.id}" ${pressed(now === c.id)} aria-label="Try on ${esc(c.name)}, ${RARITIES[c.rarity].name}, ${c.reward ? 'earned, never sold' : `${price} coins`}${!c.reward && locked ? `, opens at level ${c.level}` : ''}">${preview(s, c)}${locked ? icon('lock') : ''}<span class="tag"><i class="gemdot"></i><b class="num ${!locked && s.coins >= price ? '' : 'far'}">${c.reward ? 'Earned' : `${price.toLocaleString()} ${coin}`}</b></span></button>${heart(s, c)}</li>`; };
const fact = (label, value, state = '') => `<div class="${state}"><dt>${label}</dt><dd>${value}</dd></div>`;
export function itemSheet(s, id) {
  const c = BY_ID[id], own = owns(s, id), lv = levelOf(s.xp).level, on = wearing(s, c), price = priceOf(s, c), short = price - s.coins, tall = c.level > 1;
  const act = own ? (on ? '<button class="btn wide" data-act="close">Equipped</button>' : `<button class="btn good wide" data-act="equip" data-id="${id}">Equip</button>`)
    : c.reward ? ''
    : lv < c.level ? `<button class="btn wide" disabled>${icon('lock')}Unlocks at level ${c.level}</button>`
    : short > 0 ? `<p>You need ${plural(short, 'more coin', 'more coins')}.</p><button class="btn wide" disabled>${price.toLocaleString()} ${coin}</button>`
    : `<button class="btn gold wide" data-act="buy" data-id="${id}">Buy for ${price.toLocaleString()} ${coin}</button>`;
  const set = !c.pieces ? '' : `<p class="soft">Every piece is its own item. Buy or wear them one at a time, and mix them with anything.</p><ul class="hist">${c.pieces.map(id => { const x = BY_ID[id]; return `<li><span class="grow"><b>${esc(x.name)}</b><small>${slotName(x)}</small></span>${owns(s, id) ? '<span class="on">Owned</span>' : `<button class="opt" data-act="view" data-id="${id}">${x.price} ${coin}</button>`}</li>`; }).join('')}</ul>`;
  const facts = `<dl class="itemfacts">${fact('Rarity', rarityTag(c.rarity))}${fact('Worn as', slotName(c))}${fact('Price', own ? 'Owned' : c.reward ? 'Earned, never sold' : `${price.toLocaleString()} ${coin}`, own || c.reward ? '' : short > 0 ? 'unmet' : 'met')}
  ${fact('Requirement', c.reward ? `${need(c.reward)}${c.reward.achievement ? `: ${ACH[c.reward.achievement].text.toLowerCase()}` : ''}` : tall ? `Hero level ${c.level}${own || lv >= c.level ? '' : `. You are level ${lv}`}` : 'None', own ? 'met' : c.reward ? 'unmet' : tall ? (lv >= c.level ? 'met' : 'unmet') : '')}</dl>`;
  // What would cover the piece is put aside on the picture only, and the page says so.
  const show = showOff(s.equipped, c), names = ids => ids.map(x => esc(BY_ID[x].name)).join(' and '), over = on ? coveredBy(s, c) : { by: [] }, aside = names(show.off),
    note = over.by.length ? `Right now ${over.all ? 'this is' : 'most of this is'} hidden under your ${names(over.by)}.` : aside && !on ? `Shown without your ${aside}, so you can see all of it.` : show.under.length ? `The sleeves of your ${names(show.under)} come over part of these.` : '', dye = own && partsOf(id) ? `<button class="btn wide" data-act="dye" data-id="${id}">${icon('palette')}Change colors</button>` : '';
  return `${sheetHead(c.name)}<div class="preview tallp framed k-${c.rarity}" data-item="${id}">${figure({ ...s, equipped: show.equipped }, `Your hero wearing ${esc(c.name)}`)}</div><div class="underpic"><span class="trying">${own ? (on ? 'You are wearing this' : 'In your wardrobe') : 'Just trying it on'}</span><button class="chip small" data-act="closer" data-id="${id}">${icon('search')}Look closer</button></div>${note ? `<p class="soft aside">${icon('eye')}${note}</p>` : ''}${c.desc ? `<p class="flavor">${esc(c.desc)}</p>` : ''}${facts}${set}${act}${own ? '' : `${heart(s, c, true)}${goalButton(s, id)}`}${own || c.pieces ? '' : `<button class="btn wide" data-act="fitadd" data-id="${id}">${icon('shirt')}Add to the Dressing Room</button>`}${dye}${setLine(s, id)}`;
}

// The artwork itself, as large as the player likes: the item alone, or up close on the hero. Nothing is bought or worn from here.
export function closerSheet(s, id, { how, zoom }) {
  const c = BY_ID[id], back = c.slot === 'background', worn = how === 'worn' || !!c.pieces, art = back ? scene(id, '', true) : worn ? hero(lookOf(s), showOff(s.equipped, c).equipped, { view: CROPS[c.slot] ?? CROPS.all, label: `${esc(c.name)} on your hero` }) : preview(s, c);
  const step = (key, label, off) => `<button class="iconbtn" data-act="zoom" data-id="${id}" data-key="${key}" aria-label="${label}" ${off ? 'disabled' : ''}>${key > 0 ? '+' : '−'}</button>`;
  return `${sheetHead(c.name)}<div class="closer k-${c.rarity} ${back ? 'wideart' : ''}" tabindex="0" role="group" aria-label="Artwork, scrolls when enlarged" style="--zoom:${zoom}"><div>${art}</div></div>
  <div class="underpic"><div class="stepper">${step(-1, 'Smaller', zoom <= 1)}<output class="num">${zoom}×</output>${step(1, 'Larger', zoom >= 4)}</div>${back || c.pieces ? '' : `<div class="opts">${[['item', 'The item'], ['worn', 'On your hero']].map(([k, n]) => `<button class="opt" data-act="closer" data-id="${id}" data-key="${k}" ${pressed((k === 'worn') === worn)}>${n}</button>`).join('')}</div>`}</div>
  <button class="btn wide" data-act="view" data-id="${id}">Back to ${esc(c.name)}</button>`;
}
