// Time with a pet: say hello, play, and dress it up. There is nothing to fill, nothing to lose and nothing to earn here. It is just nice.
import { GEAR, PETS } from '../data/pets.js';
import { BY_ID, COSMETICS, RARITIES } from '../data/cosmetics.js';
import { levelOf, owns } from '../core/game.js';
import { lookOf } from '../core/colors.js';
import { CROPS, hero, scene } from '../core/art.js';
import { ART } from '../data/artwork.js';
import { icon, coin } from '../core/icons.js';
import { $, esc, openSheet, plural, sheetHead, toast } from './dom.js';
import { need, pressed } from './parts.js';
import { petFeels } from './heroes.js';
import { decorPicture } from './room.js';
import { HOLD, DECOR } from '../data/stronghold.js';
import { DECOR_BOX } from '../data/stronghold-art.js';

const art = id => globalThis.IRL_ART?.[`items/petgear/${id}.png`] ?? `${ART}items/petgear/${id}.png`;
const blocked = (s, c) => c.reward ? need(c.reward) : levelOf(s.xp).level < c.level ? `Opens at level ${c.level}` : s.coins < c.price ? `${plural(c.price - s.coins, 'more coin', 'more coins')} to go` : '';
// The toy or bed on trial: buy it, or put the one you own into a room.
function offer(s, p) {
  const c = HOLD[p.toy]; if (!c) return ''; const own = owns(s, c.id), stop = own ? '' : blocked(s, c);
  return `<div class="chosen k-${c.rarity}"><div class="grow"><b>${esc(c.name)}</b><small>${own ? c.kind === 'toy' ? 'Yours to play with' : 'Yours to nap on' : 'Just trying it out'}</small></div>${own ? `<button class="btn" data-act="holdnear" data-id="${c.id}">${icon('home')}Place it</button>` : stop ? `<small class="need">${icon('lock')}${c.price} ${coin}. ${stop}</small>` : `<button class="btn gold" data-act="pettoybuy" data-id="${c.id}">Buy for ${c.price} ${coin}</button>`}</div>`;
}
// Toys and beds are Stronghold decorations, so they are bought once and used in both places.
const TOYS = DECOR.filter(c => c.kind === 'toy' || c.kind === 'petbed');
const thing = (s, p) => { const c = HOLD[p.toy]; if (!c) return ''; const [, , w] = DECOR_BOX[c.id]; return `<span class="pettoy ${c.kind}" style="--w:${Math.round(w * (c.kind === 'toy' ? .62 : .8))}%">${decorPicture(c)}</span>`; };
export function petSheet(s, id, p) {
  const c = BY_ID[id], pet = PETS[id], try_ = p.trying && GEAR[p.trying], wear = p.trying === '' ? null : p.trying ?? s.pets.wear[id], shown = { ...lookOf(s), petWear: wear ? { [id]: wear } : {} }, stop = try_ && !owns(s, try_.id) ? blocked(s, try_) : '';
  const mine = COSMETICS.filter(x => x.slot === 'pet' && owns(s, x.id));
  return `${sheetHead(c.name)}<div class="preview petstage framed k-${c.rarity}">${scene(s.equipped.background, '', true)}${hero(shown, { pet: id }, { view: CROPS.petstage, solo: 'pet', rich: true, label: `${esc(c.name)}${wear ? ` wearing the ${GEAR[wear].name}` : ''}` })}${thing(s, p)}</div>
  <p class="petsays" role="status">${p.said ? esc(p.said) : `<small class="soft">${pet.mood}</small>`}</p>
  <div class="acts petacts"><button class="btn gold" data-act="petdo" data-id="petted">${icon('paw')}Pet</button><button class="btn gold" data-act="petdo" data-id="played">${icon('star')}Play</button></div>
  ${try_ && !owns(s, try_.id) ? `<div class="chosen k-${try_.rarity}"><div class="grow"><b>${esc(try_.name)}</b><small>Just trying it on</small></div>${try_.reward || stop ? `<small class="need">${icon('lock')}${try_.reward ? '' : `${try_.price} ${coin}. `}${stop}</small>` : `<button class="btn gold" data-act="petbuy" data-id="${try_.id}">Buy for ${try_.price} ${coin}</button>`}</div>` : ''}
  <section class="list"><div class="head"><h3>Accessories</h3><span class="soft num">${Object.keys(GEAR).filter(g => owns(s, g)).length} of ${Object.keys(GEAR).length}</span></div><ul class="decors"><li><button class="decor" data-act="petwear" data-id="" ${pressed(!wear)}><span class="pic">${icon('x')}</span><b>Nothing</b></button></li>${Object.values(GEAR).map(g => { const own = owns(s, g.id); return `<li><button class="decor k-${g.rarity} ${own ? '' : 'miss'}" data-act="petwear" data-id="${g.id}" ${pressed(wear === g.id)} aria-label="${esc(g.name)}, ${RARITIES[g.rarity].name}, ${own ? 'yours' : 'not owned, try it on'}"><span class="pic gearpic"><img src="${art(g.id)}" alt="" loading="lazy" class="${g.at}">${own || !(g.reward || levelOf(s.xp).level < g.level) ? '' : icon('lock')}</span><b>${esc(g.name)}</b><small>${own ? 'Yours' : g.reward ? need(g.reward) : `${g.price} ${coin}`}</small></button></li>`; }).join('')}</ul></section>
  <section class="list"><div class="head"><h3>Toys and beds</h3><span class="soft num">${TOYS.filter(c => owns(s, c.id)).length} of ${TOYS.length}</span></div><ul class="decors">${TOYS.map(c => { const own = owns(s, c.id), loved = pet.loves === c.id; return `<li><button class="decor k-${c.rarity} ${own ? '' : 'miss'}" data-act="pettoy" data-id="${c.id}" ${pressed(p.toy === c.id)} aria-label="${esc(c.name)}, ${RARITIES[c.rarity].name}, ${own ? 'yours' : 'not owned, try it'}${loved ? ', a favorite' : ''}"><span class="pic">${decorPicture(c)}${own || levelOf(s.xp).level >= c.level ? '' : icon('lock')}${loved ? `<i class="loved">${icon('heart')}</i>` : ''}</span><b>${esc(c.name)}</b><small>${own ? 'Yours' : `${c.price} ${coin}`}</small></button></li>`; }).join('')}</ul>${offer(s, p)}<p class="soft">What you own can also stand in the pet corner of your Stronghold rooms.</p></section>
  ${mine.length > 1 ? `<section class="list"><h3>Who comes along</h3><div class="opts">${mine.map(x => `<button class="opt" data-act="petswap" data-id="${x.id}" ${pressed(x.id === id)}>${esc(x.name)}</button>`).join('')}</div></section>` : ''}<p class="soft">Pets are never hungry, never leave, and are happy to see you whenever that is.</p>`;
}
export const petButton = s => s.equipped.pet && PETS[s.equipped.pet] ? `<button class="petbtn" data-act="pet" aria-label="Spend time with your ${esc(BY_ID[s.equipped.pet].name)}">${icon('paw')}</button>` : '';
export function petActions({ ui, state, act, acquire }) {
  const show = () => { const s = state(), y = $('#sheet').scrollTop; openSheet(petSheet(s, s.equipped.pet, ui.pet ??= {})); $('#sheet').scrollTop = y; };
  const bags = {}; // every answer comes up once before any comes again
  const answer = (id, kind) => { const key = id + kind, all = PETS[id].says[kind]; if (!bags[key]?.length) { const was = ui.pet?.said; bags[key] = all.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); if (bags[key].at(-1) === was) bags[key].reverse(); } return bags[key].pop(); };
  const say = text => { ui.pet.said = text; const el = $('#sheet .petsays'); if (el) el.textContent = text; };
  return {
    pet: () => { if (!state().equipped.pet) return; ui.pet = {}; show(); $('#sheet').scrollTop = 0; },
    petdo: d => { const id = state().equipped.pet, toy = d.id === 'played' && HOLD[ui.pet.toy]?.kind === 'toy' && $('#sheet .pettoy'); petFeels(d.id, id); say(answer(id, d.id)); if (toy) { toy.classList.remove('go'); void toy.offsetWidth; toy.classList.add('go'); } },
    pettoy: d => { const id = state().equipped.pet, c = HOLD[d.id], off = ui.pet.toy === d.id; ui.pet.toy = off ? '' : d.id; show(); $(`#sheet [data-act=pettoy][data-id="${d.id}"]`)?.focus({ preventScroll: true }); if (off) return; const loved = PETS[id].loves === d.id; petFeels(loved ? 'party' : c.kind === 'toy' ? 'played' : 'petted', id); say(loved ? `${BY_ID[id].name} has a new favorite thing. It is this one.` : answer(id, c.kind === 'toy' ? 'played' : 'petted')); $('#sheet .pettoy')?.classList.add('go'); },
    pettoybuy: async d => { const id = state().equipped.pet, r = await acquire(d.id); if (!r?.ok) return; show(); petFeels('party', id); toast(`${HOLD[d.id].name} is yours`, 'It can also stand in your Stronghold.', null, 3000); },
    petwear: d => {
      const id = state().equipped.pet, own = !d.id || owns(state(), d.id); ui.pet.trying = own ? undefined : d.id;
      if (own) act(s => { if (d.id) s.pets.wear[id] = d.id; else delete s.pets.wear[id]; }); show(); $(`#sheet [data-act=petwear][data-id="${d.id}"]`)?.focus({ preventScroll: true });
    },
    petbuy: async d => { const id = state().equipped.pet, r = await acquire(d.id, s => { s.pets.wear[id] = d.id; }); if (!r?.ok) return; ui.pet.trying = undefined; show(); petFeels('party', id); toast(`${GEAR[d.id].name} is yours`, `${BY_ID[id].name} is already wearing it.`, null, 3000); },
    petswap: d => { const r = act(s => owns(s, d.id) ? (s.equipped.pet = d.id, { ok: true }) : { ok: false, error: 'You do not own that yet.' }); if (r?.ok === false) return; ui.pet = {}; show(); petFeels('cheer', d.id); },
  };
}
