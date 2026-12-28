// Two kinds of picture: heroes are layered pixel art, scenes are 480 x 300 pixel backdrops.
// hero() only writes down what to draw. ui/heroes.js paints it once its picture files arrive.
import { ART, CANVAS, PIXEL_SCENES } from '../data/artwork.js';

// Part of the canvas to show: x, y, width, height.
export const CROPS = {
  all: [0, 0, CANVAS.w, CANVAS.h], head: [64, 2, 160, 140], body: [66, 24, 156, 280], bust: [74, 10, 140, 140],
  hat: [66, 0, 156, 124], face: [92, 48, 104, 88], neck: [76, 100, 136, 110], shirt: [70, 100, 148, 112], jacket: [66, 98, 156, 156],
  gloves: [74, 150, 140, 74], costume: [60, 98, 168, 202], pants: [80, 172, 128, 130], shoes: [92, 232, 104, 70],
  held: [102, 0, 172, 304], back: [14, 20, 260, 284], pet: [150, 180, 138, 124], aura: [14, 0, 260, 304],
};
const attr = v => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// rich: a large, living figure with moving auras. fx: plays the level-up effect once. solo: only the item in this slot, with nobody wearing it.
export function hero(who, eq, { view = CROPS.all, cls = '', label = '', rich = false, fx = false, solo = '' } = {}) {
  const worn = Object.fromEntries(Object.entries(eq).filter(([slot, id]) => id && slot !== 'background'));
  return `<canvas class="hero ${cls}" width="${view[2]}" height="${view[3]}" data-hero="${attr(JSON.stringify({ who, eq: worn, view, rich, fx, ...(solo ? { solo } : {}) }))}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}></canvas>`;
}

// The hero stands on the ground of every scene. See PIXEL_SCENES in data/artwork.js.
export function scene(id, cls = '') {
  const path = `scenes/${PIXEL_SCENES.includes(id) ? id : 'bg-meadow'}.png`;
  return `<img class="scene pix ${cls}" src="${globalThis.IRL_ART?.[path] ?? ART + path}" width="480" height="300" alt="" loading="lazy" decoding="async">`;
}
