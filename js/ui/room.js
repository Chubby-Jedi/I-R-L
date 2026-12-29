// One Stronghold room as a picture: the painted room, everything standing in it, the hero and their pet. Used for the player's own rooms and for a friend's.
import { ROOM, ROOM_SIZE, HOLD } from '../data/stronghold.js';
import { DECOR_BOX } from '../data/stronghold-art.js';
import { ART } from '../data/artwork.js';
import { hero } from '../core/art.js';
import { lookOf } from '../core/colors.js';
import { esc } from './dom.js';

const { w: W, h: H } = ROOM_SIZE, pc = (n, of) => `${+(n / of * 100).toFixed(3)}%`;
export const holdArt = name => globalThis.IRL_ART?.[`hold/${name}.png`] ?? `${ART}hold/${name}.png`;
export const roomPicture = (room, stage, cls = '') => `<img class="roomart ${cls}" src="${holdArt(`room-${room}-${stage}`)}" width="${W}" height="${H}" alt="" decoding="async">`;
export const decorPicture = c => { const [, , w, h] = DECOR_BOX[c.id]; return `<img class="decorart" src="${holdArt(c.id)}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">`; };
// Rugs lie under everything, walls come next, and what stands on the floor is ordered from back to front.
const depth = slot => slot.kind === 'rug' ? 1 : ['window', 'wall', 'hang'].includes(slot.kind) ? 2 : 10 + Math.round(slot.y / 4);
function piece(slot, id, extra = '') {
  const c = HOLD[id], [l, t, w, h] = DECOR_BOX[id], glow = c.glow && `<i class="glowing" style="--g:${c.glow[0]};left:${pc(slot.x, W)};top:${pc(slot.y + c.glow[2], H)};width:${pc(c.glow[1] * 2, W)};z-index:${depth(slot) + 1}"></i>`;
  return `<img class="placed ${extra}" data-slot="${slot.id}" src="${holdArt(id)}" alt="" style="left:${pc(slot.x + l, W)};top:${pc(slot.y + t, H)};width:${pc(w, W)};height:${pc(h, H)};z-index:${depth(slot)}">${glow || ''}`;
}
// who: whose hero stands in the room, or null. trying: the place whose piece is only being tried on.
export function roomView(room, stage, placed, { who = null, label = '', trying = '', over = '', cls = '' } = {}) {
  const r = ROOM[room], things = r.slots.filter(x => placed[x.id]), names = things.map(x => HOLD[placed[x.id]].name);
  return `<div class="roomview ${cls}" role="group" aria-label="${esc(label || r.name)}${names.length ? `. ${esc(names.join(', '))}` : ''}">${roomPicture(room, stage)}${things.map(x => piece(x, placed[x.id], trying === x.id ? 'trying' : '')).join('')}
  ${who ? `<div class="dweller" style="left:${pc(r.hero[0], W)};top:${pc(r.hero[1], H)}">${hero(lookOf(who), { ...who.equipped, background: null }, { label: `${esc(who.name)}'s hero`, rich: true })}</div>` : ''}${over}</div>`;
}
