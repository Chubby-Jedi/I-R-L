// Two kinds of picture: heroes are layered pixel art, scenes are 480 x 300 pixel backdrops.
// hero() only writes down what to draw. ui/heroes.js paints it once its picture files arrive.
import { ART, CANVAS, PIXEL_SCENES } from '../data/artwork.js';

// Part of the canvas to show: x, y, width, height.
export const CROPS = {
  all: [0, 0, CANVAS.w, CANVAS.h], head: [128, 4, 320, 280], body: [132, 48, 312, 560], bust: [148, 20, 280, 280],
  hat: [132, 0, 312, 248], face: [184, 96, 208, 176], neck: [152, 200, 272, 220], shirt: [140, 200, 296, 224], jacket: [132, 196, 312, 312],
  gloves: [148, 300, 280, 148], costume: [120, 196, 336, 404], pants: [160, 344, 256, 260], shoes: [184, 464, 208, 140],
  held: [204, 0, 344, 608], back: [28, 40, 520, 568], pet: [300, 360, 276, 248], aura: [28, 0, 520, 608],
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
