// The Avatar screen: equipment slots around the hero, the wardrobe, outfits and collection progress.
import { COSMETICS, SLOTS, AISLES, BY_ID } from '../data/cosmetics.js';
import { DEFAULT_LOOK } from '../data/character.js';
import { LIMITS } from '../data/config.js';
import { owns } from '../core/game.js';
import { hero, scene, CROPS } from '../core/art.js';
import { icon } from '../core/icons.js';
import { esc, sheetHead } from './dom.js';
import { bar, card, figure, more, pressed } from './parts.js';

// Around the hero, left column then right column. The picture is what an empty slot shows, as a shadow.
const DOLL = { hat: ['Hat', 'hat-wizard'], face: ['Glasses', 'acc-specs'], neck: ['Neck', 'neck-moon'], shirt: ['Shirt', 'shirt-linen'], jacket: ['Jacket', 'jacket-ranger'], pants: ['Pants', 'pants-brown'], shoes: ['Shoes', 'shoes-worn'],
  back: ['Back', 'back-cape'], gloves: ['Gloves', 'gloves-gauntlet'], held: ['Held', 'acc-sword'], pet: ['Pet', 'pet-cat'], aura: ['Aura', 'aura-dreams'], background: ['Scene', 'bg-meadow'] };
const picture = (slot, id) => slot === 'background' ? scene(id) : hero(DEFAULT_LOOK, { [slot]: id }, { view: CROPS[slot], solo: slot });
const pieces = COSMETICS.filter(c => !c.pieces);
const tally = s => Object.fromEntries(Object.keys(SLOTS).map(k => { const all = pieces.filter(c => c.slot === k); return [k, [all.filter(c => owns(s, c.id)).length, all.length]]; }));

function slotButton(s, ui, k, i, count) {
  const [name, sample] = DOLL[k], id = s.equipped[k], c = id && BY_ID[id];
  return `<button class="slot ${c ? `k-${c.rarity}` : 'bare'}" style="--n:${i % 7 + 1};--side:${i < 7 ? 1 : 3}" data-act="slot" data-id="${k}" ${pressed(ui.slot === k)} aria-label="${SLOTS[k].name}: ${c ? esc(c.name) : 'empty'}. ${count[0]} of ${count[1]} owned"><span class="slotpic">${picture(k, id ?? sample)}</span><span>${name}</span></button>`;
}
function outfits(s) {
  return `<section class="list"><button class="btn gold" data-act="outfit" data-id="">${icon('plus')}Save this look as an outfit</button>
  ${s.outfits.length ? `<ul class="items">${s.outfits.map(o => { const on = Object.keys(SLOTS).every(k => (o.equipped[k] ?? null) === (s.equipped[k] ?? null)); return `<li class="item ${on ? 'on' : ''}" style="--k:#8a7cff"><button class="pic tallpic" data-act="wearoutfit" data-id="${esc(o.id)}" aria-label="Wear ${esc(o.name)}">${hero(s.look, { ...o.equipped, background: null }, {})}${on ? icon('check') : ''}</button><div><b>${esc(o.name)}</b><div class="pairbtn">${on ? '<button class="btn" disabled>Wearing</button>' : `<button class="btn good" data-act="wearoutfit" data-id="${esc(o.id)}">Wear</button>`}<button class="iconbtn" data-act="outfit" data-id="${esc(o.id)}" aria-label="Edit ${esc(o.name)}">${icon('edit')}</button></div></div></li>`; }).join('')}</ul>` : `<p class="panel empty">Dress your hero, then save the look here to switch back to it in one tap.</p>`}</section>`;
}
function collection(counts, open) {
  const [have, all] = Object.values(counts).reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
  return `<details class="panel collection" id="collection" ${open ? 'open' : ''}><summary><span class="top"><b>Collection</b><b class="num goldtext">${Math.floor(have / all * 100)}%</b></span>${bar(have, all, 'var(--gold)', 'Whole collection')}<small>${have} of ${all} pieces. See every category</small></summary>
  <ul class="counts">${Object.entries(counts).map(([k, [n, of]]) => `<li><button data-act="slot" data-id="${k}" data-key="count"><span class="top"><span>${SLOTS[k].name}</span><b class="num">${n}/${of}</b></span>${bar(n, of, n === of ? 'var(--good)' : '#8a7cff', SLOTS[k].name)}</button></li>`).join('')}</ul></details>`;
}
export function wardrobe(s, ui) {
  const slot = ui.slot, counts = tally(s), mine = COSMETICS.filter(c => c.slot === slot && owns(s, c.id)), shown = mine.slice(0, ui.shopMax);
  return `<div class="page"><div class="head"><h1>Avatar</h1><button class="btn" data-act="rename">${icon('edit')}Rename</button></div><div class="two wide"><div class="makerstage"><div class="doll"><section class="stage round" aria-label="Your hero">${figure(s)}</section>${Object.keys(DOLL).map((k, i) => slotButton(s, ui, k, i, counts[k])).join('')}<button class="slot bare outfitslot" style="--n:7;--side:3" data-act="slot" data-id="outfits" ${pressed(slot === 'outfits')} aria-label="Outfits: ${s.outfits.length} saved"><span class="slotpic">${icon('star')}</span><span>Outfits</span></button></div>
  <button class="btn gold wide" data-act="make">${icon('palette')}Edit character</button>${collection(counts, ui.counts)}</div>
  <div class="list wardrobe"><div class="head"><h2>${slot === 'outfits' ? 'Outfits' : SLOTS[slot].name}</h2>${slot === 'outfits' ? `<span class="soft">${s.outfits.length} of ${LIMITS.outfits} saved</span>` : `<span class="soft num">${counts[slot][0]} of ${counts[slot][1]} owned</span>`}</div>
  ${slot === 'outfits' ? outfits(s) : `${mine.length ? `<ul class="items">${shown.map(c => card(s, c)).join('')}</ul>${more('shopmore', mine.length - shown.length)}` : `<div class="panel empty"><p>You have nothing for this yet.</p></div>`}
  <button class="btn" data-act="toshop" data-id="${AISLES.find(a => a.test({ slot })).id}">${icon('shop')}Browse the shop</button>`}</div></div></div>`;
}
export const outfitSheet = (s, o) => `${sheetHead(o ? 'Edit outfit' : 'Save outfit')}<form id="outfit-form" class="dlg bare" novalidate data-id="${o ? esc(o.id) : ''}"><div class="preview">${figure(o ? { ...s, equipped: o.equipped } : s)}</div><label class="f">Outfit name<input type="text" id="outfit-name" maxlength="${LIMITS.outfitNameLength}" value="${o ? esc(o.name) : ''}" placeholder="Festival night" autocomplete="off"></label>
  ${o ? `<label class="switch"><input type="checkbox" id="outfit-replace">Replace with what I am wearing now</label>` : ''}<p class="err" id="outfit-err" role="alert"></p><div class="acts">${o ? `<button type="button" class="btn bad" data-act="dropoutfit" data-id="${esc(o.id)}">Delete</button>` : ''}<button class="btn gold">Save outfit</button></div></form>`;
