// Two kinds of picture: heroes are layered pixel art, scenes are 480 x 300 pixel backdrops.
// hero() only writes down what to draw. ui/heroes.js paints it once its picture files arrive.
import { ITEM_BOX } from '../data/frames.js';
import { artUrl, CANVAS, HEADROOM, PIXEL_SCENES } from '../data/artwork.js';
import { lift } from './avatar.js';

// Part of the canvas to show: x, y, width, height.
export const CROPS = {
  petstage: [272, 288, 336, 320], // a pet with room for a tall hat
  all: [0, 0, CANVAS.w, CANVAS.h], head: [128, 4, 320, 280], body: [132, 48, 312, 560], bust: [148, 20, 280, 280],
  hat: [132, 0, 312, 248], face: [184, 96, 208, 176], neck: [152, 200, 272, 220], shirt: [140, 200, 296, 224], jacket: [132, 196, 312, 312],
  gloves: [148, 300, 280, 148], costume: [120, 196, 336, 404], pants: [160, 344, 256, 260], shoes: [184, 464, 208, 140],
  // Close-ups for the character creator. Whole bodies keep room above, so short and tall can be compared.
  features: [186, 118, 204, 150], chops: [196, 170, 184, 100], mug: [184, 78, 208, 184], skull: [138, 60, 300, 200], hairdo: [118, 0, 340, 330], crest: [104, 0, 368, 270], figure: [108, -HEADROOM, 360, CANVAS.h + HEADROOM], hips: [128, 340, 260, 264], hide: [148, 92, 280, 260],
  held: [204, 0, 344, 608], back: [28, 40, 520, 568], pet: [300, 360, 276, 248], aura: [28, 0, 520, 608],
};
// The item itself, big in its frame, with nobody wearing it. Small things such as rings are not blown up past a share of their category's usual frame,
// so a ring still reads as a ring next to a gauntlet. How it looks on the hero is on the item's own page.
const LEAST = { hat: .6, face: .55, neck: .6, gloves: .45, shoes: .75, held: .55, back: .6, pet: .7 }, PAD = .07;
const tuckOf = id => ITEM_BOX[id]?.[4] ?? 0;
export function itemView(c) {
  const box = ITEM_BOX[c.id], crop = CROPS[c.slot]; if (!box) return crop;
  const [left, y, wide, h, tuck = 0] = box, x = left + tuck, w = wide - tuck * 2, least = (LEAST[c.slot] ?? .7) * Math.min(crop[2], crop[3]), side = Math.max(w, h, least), pad = side * PAD, vw = Math.max(w, side * .8) + pad * 2, vh = Math.max(h, side * .8) + pad * 2;
  return [x + w / 2 - vw / 2, y + h / 2 - vh / 2, vw, vh].map(Math.round);
}
const attr = v => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// A taller or shorter hero moves the picture's edge along with the head. A whole figure only gains room above.
const HIGH = ['head', 'bust', 'hat', 'face', 'features', 'chops', 'mug', 'skull', 'hairdo', 'crest', 'hide'].map(k => CROPS[k]);
function aim(view, look) {
  const up = lift(look); if (!up) return view;
  const [x, y, w, h] = view;
  return HIGH.includes(view) ? [x, Math.max(-HEADROOM, y - up), w, h] : up > 0 && (view === CROPS.all || view === CROPS.body) ? [x, y - HEADROOM, w, h + HEADROOM] : view;
}
// rich: a large, living figure with moving auras. fx: plays the level-up effect once. solo: only the item in this slot, with nobody wearing it.
// roomy: air at both sides for a swing. The hero stays as large as before, see .roomy in css/look.css.
const ROOMY = 128;
export function hero(who, eq, { view = CROPS.all, cls = '', label = '', rich = false, fx = false, solo = '', light = '', roomy = false } = {}) {
  view = solo ? view : aim(view, who); if (roomy) { view = [view[0] - ROOMY, view[1], view[2] + ROOMY * 2, view[3]]; cls += ' roomy'; }
  const worn = Object.fromEntries(Object.entries(eq).filter(([slot, id]) => id && slot !== 'background'));
  if (who.petWear) { const { petWear, ...look } = who; who = worn.pet && petWear[worn.pet] ? { ...look, petGear: petWear[worn.pet] } : look; }
  if (who.dye) { const { dye, ...look } = who, ids = [...Object.values(worn), 'horns-' + look.horns], mine = Object.entries(dye).filter(([id]) => ids.includes(id)); who = mine.length ? { ...look, dye: Object.fromEntries(mine) } : look; } // only what this picture needs
  return `<canvas class="hero ${cls}" width="${view[2]}" height="${view[3]}" data-hero="${attr(JSON.stringify({ who, eq: worn, view, rich, fx, ...(light ? { light } : {}), ...(solo ? { solo, ...(tuckOf(worn[solo]) ? { tuck: tuckOf(worn[solo]) } : {}) } : {}) }))}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}></canvas>`;
}

// Scenes that ui/even.js draws again at the size of the screen, so that all their pixels are equally large.
const EVEN = new Set(['scenes/bg-meadow.png']);
// The hero stands on the ground of every scene. See PIXEL_SCENES in data/artwork.js.
// now: the picture behind a hero. It is unpacked together with the page, so a redraw never shows an empty stage.
export function scene(id, cls = '', now = false) {
  const path = `scenes/${PIXEL_SCENES.includes(id) ? id : 'bg-meadow'}.png`;
  return `<img class="scene pix ${cls}" src="${artUrl(path)}" width="480" height="300" alt="" ${now ? 'decoding="sync"' : 'loading="lazy" decoding="async"'}>${now && EVEN.has(path) ? `<canvas class="scene even" data-even width="1" height="1" aria-hidden="true"></canvas>` : ''}`;
}
