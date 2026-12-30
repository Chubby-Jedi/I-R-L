// One Stronghold room as a picture: the painted room, everything standing in it, the hero and their pet. Used for the player's own rooms and for a friend's.
import { ROOM, ROOM_SIZE, HOLD, sizeOf, slotsAt } from '../data/stronghold.js';
import { DECOR_BOX, FIXED_BOX, FX_BOX } from '../data/stronghold-art.js';
import { artUrl } from '../data/artwork.js';
import { CROPS, hero } from '../core/art.js';
import { PETS } from '../data/pets.js';
import { lookOf } from '../core/colors.js';
import { esc } from './dom.js';

const { w: W, h: H } = ROOM_SIZE, pc = (n, of) => `${+(n / of * 100).toFixed(3)}%`;
export const holdArt = name => artUrl(`hold/${name}.png`);
export const roomPicture = (room, stage, cls = '') => `<img class="roomart ${cls}" src="${holdArt(`room-${room}-${stage}`)}" width="${W}" height="${H}" alt="" decoding="async">`;
export const decorPicture = c => { const [, , w, h] = DECOR_BOX[c.id]; return `<img class="decorart" src="${holdArt(c.id)}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">`; };
// Rugs lie under everything, walls come next, and what stands on the floor is ordered from back to front.
const flat = slot => ['window', 'wall', 'hang'].includes(slot.kind) || slot.stand === 'shelf', depth = slot => slot.kind === 'rug' ? 1 : flat(slot) ? 3 : 10 + Math.round(slot.y / 4);
const put = (x, y, [l, t, w, h], z, k = 1) => `left:${pc(x + l * k, W)};top:${pc(y + t * k, H)};width:${pc(w * k, W)};height:${pc(h * k, H)};z-index:${z}`;
// Something that moves: pictures side by side in one file, shown one after another. With reduced motion the first one stays.
const moving = (id, x, y, z, k = 1) => { const [l, t, w, h, n] = FX_BOX[id]; return `<i class="moving" style="--n:${n};background-image:url('${holdArt('fx-' + id)}');${put(x, y, [l, t, w, h], z, k)}"></i>`; };
const shine = (x, y, color, r, z, cls = '') => `<i class="glowing ${cls}" style="--g:${color};left:${pc(x, W)};top:${pc(y, H)};width:${pc(r * 2, W)};z-index:${z}"></i>`;
function piece(slot, id, extra = '') {
  const c = HOLD[id], [l, t, w, h] = DECOR_BOX[id], k = sizeOf(slot, c), z = depth(slot), name = id.slice(4), x = flat(slot) || slot.kind === 'rug' ? slot.x : Math.max(3 - l * k, Math.min(W - 3 - (l + w) * k, slot.x)); // wide furniture is pushed back in from the edge
  return `<img class="placed ${k < .7 ? 'fine ' : ''}${extra}" data-slot="${slot.id}" data-piece="${id}" src="${holdArt(id)}" alt="" style="${put(x, slot.y, [l, t, w, h], z, k)}">${FX_BOX[name] ? moving(name, x, slot.y, z, k) : ''}${c.glow ? shine(x, slot.y + c.glow[2] * k, c.glow[0], c.glow[1] * k, z + 1) : ''}`;
}
const fixed = (name, slot, z) => `<img class="placed" src="${holdArt(name)}" alt="" style="${put(slot.x, slot.y, FIXED_BOX[name], z)}">`;
// What belongs to the room itself: its shelves and plinths, and what a place shows while nothing stands there.
const built = (slot, stage, full) => (slot.stand ? fixed(`stand-${slot.stand}-${stage < 3 ? 'a' : 'b'}`, slot, slot.stand === 'shelf' ? 2 : depth(slot)) : '') + (slot.bare && !full ? fixed(`bare-${slot.bare}-${stage}`, slot, 2) : '');
// Light falls through a window onto the floor, and polished floors show who stands on them, unless a rug lies there.
const SHAFT = { hearth: '#ffd9a0', study: '#a9c4ff', trophies: '#c9b6ff' }, POLISHED = { hearth: [3], study: [3], trophies: [3], tower: [2, 3] };
const shaft = (r, places, placed) => places.filter(x => x.kind === 'window' && placed[x.id]).map(x => `<i class="shaft" style="--g:${SHAFT[r.id] ?? '#a9c4ff'};left:${pc(x.x - 26, W)};top:${pc(x.y - 24, H)};height:${pc(H - x.y + 18, H)}"></i>`).join('');
const some = (n, f) => Array.from({ length: n ?? 0 }, (_, i) => f(i, (i * 61 + 17) % 100, (i * 37 + 9) % 100)).join('');
function life(r, stage) {
  const lights = (r.fx?.[stage - 1] ?? []).map(([id, x, y]) => id === 'lamp' ? shine(x, y, '#ffc24d', 30, 4, 'slow') : moving(id, x, y, 2) + shine(x, y - 26, '#ff8a2c', 74, 4)).join('');
  return `${lights}${some(r.flies?.[stage - 1], (i, a, b) => `<i class="fly" style="left:${8 + a * .84}%;top:${50 + b * .4}%;--d:${-i * 1.7}s;--t:${7 + i % 4 * 2}s"></i>`)}${some(r.leaves?.[stage - 1], (i, a) => `<i class="leaf" style="left:${a}%;--d:${-i * 4.3}s;--t:${13 + i % 3 * 3}s;background-image:url('${holdArt('fx-leaf')}')"></i>`)}`;
}
// A pet with a bed of its own sits in it, and not beside the hero.
function atRest(r, stage, placed, who) {
  const den = slotsAt(r.id, stage).find(x => x.kind === 'petbed' && HOLD[placed[x.id]]?.sit), id = who?.equipped.pet; if (!den || !id || !PETS[id]) return '';
  const c = HOLD[placed[den.id]]; return `<div class="napper" style="left:${pc(den.x, W)};top:${pc(den.y - c.sit * sizeOf(den, c), H)};z-index:${depth(den) + 1}">${hero(lookOf(who), { pet: id }, { view: CROPS.petstage, solo: 'pet', rich: true, light: r.id })}</div>`;
}
// A room with nothing of the player's in it, for small pictures.
export const emptyRoom = (room, stage) => { const r = ROOM[room]; return `${roomPicture(room, stage)}${(r.fx?.[stage - 1] ?? []).filter(x => x[0] !== 'lamp').map(([id, x, y]) => moving(id, x, y, 2)).join('')}${slotsAt(room, stage).map(x => built(x, stage, false)).join('')}`; };
// The hero up close, in front of their own room: the whole figure, what they hold and their pet, as large as the space allows.
export const showcase = (room, stage, placed, who) => `<div class="showcase" role="group" aria-label="${esc(who.name)}'s hero, up close"><div class="homeroom" style="--hx:.5" aria-hidden="true">${roomView(room, stage, placed, { tall: true })}</div><div class="star">${hero(lookOf(who), { ...who.equipped, background: null }, { label: `${esc(who.name)}'s hero`, rich: true, light: room })}</div></div>`;
// tall: with the ceiling above and the floor in front painted on, for a space that is taller than a room.
// who: whose hero stands in the room, or null. trying: the place whose piece is only being tried on.
export function roomView(room, stage, placed, { who = null, label = '', trying = '', over = '', cls = '', tall = false } = {}) {
  const r = ROOM[room], places = slotsAt(room, stage), things = places.filter(x => HOLD[placed[x.id]]), names = things.map(x => HOLD[placed[x.id]].name), pet = atRest(r, stage, placed, who);
  const mirror = POLISHED[room]?.includes(stage) && !places.some(x => x.kind === 'rug' && placed[x.id]);
  return `<div class="roomview g-${room} ${mirror ? 'polished' : ''} ${cls}" role="group" aria-label="${esc(label || r.name)}${names.length ? `. ${esc(names.join(', '))}` : ''}">${tall ? ['over', 'under'].map(k => `<img class="roommore ${k}" src="${holdArt(`room-${room}-${stage}-${k}`)}" alt="" decoding="async">`).join('') : ''}${roomPicture(room, stage)}${life(r, stage)}${places.map(x => built(x, stage, !!placed[x.id])).join('')}${things.map(x => piece(x, placed[x.id], trying === x.id ? 'trying' : '')).join('')}${shaft(r, places, placed)}
  ${who ? `<div class="dweller" style="left:${pc(r.hero[0], W)};top:${pc(r.hero[1], H)}">${hero(lookOf(who), { ...who.equipped, background: null, ...(pet ? { pet: null } : {}) }, { label: `${esc(who.name)}'s hero`, rich: true, light: r.id })}</div>${pet}` : ''}${over}</div>`;
}
