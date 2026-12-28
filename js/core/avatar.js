// Builds a hero from separate pixel layers. Pure: it takes pixel arrays and returns one, so it runs in tests too.
// Every piece is its own file. Changing one slot changes that slot's layers and nothing else.
import { CANVAS, RAMPS, EXACT, BLUSHES, FRONTS, COVERS, NO_HORNS, OVER_SHOES, OVER_SLEEVES, TUCKS, TALL, GRIPPED, HAIR_BEHIND, frameWidth } from '../data/artwork.js';
import { DEFAULT_LOOK } from '../data/character.js';
const { w: W, h: H, center: MID } = CANVAS;

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const pack = ([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0; // how a canvas stores a pixel
const blend = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
// Seven steps from one swatch. Shadows lean violet and highlights lean warm, like the painted ramps.
export function rampFor(kind, hex) {
  const known = EXACT[kind][hex]; if (known) return known.map(rgb);
  const c = rgb(hex), light = (.3 * c[0] + .59 * c[1] + .11 * c[2]) / 255, at = 1.5 + 3.2 * light;
  const vivid = blend(c.map(v => v * Math.min(3, 255 / Math.max(...c))), [255, 240, 205], .3), most = .3 + .45 * light;
  return RAMPS[kind].map((_, i) => i < at ? blend(c, [44, 16, 50], (at - i) / at * .74) : blend(c, vivid, (i - at) / (6 - at) * most));
}

// Body type and build. Each number is how many pixels a side moves out at that height; heads never change,
// so every hat fits everyone. Clothes go through the same table as the body, so every piece fits every body.
const ROWS = [122, 135, 165, 185, 199, 215, 239, 278, 296];
const BUILD = { slender: [0, -2, -3, -3, -2, -2, -2, -1, 0], average: null, sturdy: [0, 4, 4, 3, 3, 3, 2, 2, 2], stout: [0, 3, 8, 11, 9, 7, 4, 2, 2] };
const FRAME = { feminine: [0, -3, -3, -2, 1, 1, 0, 0, 0], neutral: null, masculine: [0, 4, 2, 0, 0, 0, 0, 0, 0] };
const spread = (look, y) => {
  let n = 0;
  for (const t of [BUILD[look.build], FRAME[look.frame]]) if (t) {
    let i = 1; while (i < ROWS.length - 1 && y > ROWS[i]) i++;
    n += t[i - 1] + (t[i] - t[i - 1]) * Math.min(1, Math.max(0, (y - ROWS[i - 1]) / (ROWS[i] - ROWS[i - 1])));
  }
  return Math.round(n);
};
const INNER = 8, OUTER = 24; // the middle stays put, the band between stretches, arms and sleeves shift

// The layers for one hero, back to front. This list is the only place that decides order.
export function layersOf(who, eq) {
  const look = { ...DEFAULT_LOOK, ...who }, out = [], hat = eq.hat, cover = COVERS[hat] ?? 0;
  const item = (slot, fit, x = {}) => { if (eq[slot]) out.push({ slot, path: `items/${slot}/${eq[slot]}.png`, fit, ...x }); };
  const trait = (slot, file, tint, x = {}) => out.push({ slot, path: `look/${file}.png`, tint, ...x });
  const hair = suffix => { if (look.hair !== 'hair-none') trait('hair', look.hair + suffix, 'hair', { from: cover }); };
  const pants = () => item('pants', 'body', TALL.includes(eq.shoes) && TUCKS[eq.pants] ? { to: TUCKS[eq.pants] } : {}), gloves = () => item('gloves', 'body'), horns = look.horns !== 'none' && !NO_HORNS.includes(hat);
  item('aura');
  item('back', 'shoulders');
  if (HAIR_BEHIND.includes(look.hair)) hair('.behind');
  if (horns && look.horns === 'antennae' && !cover) trait('horns', 'horns-antennae', 'skin');
  trait('body', 'body', 'skin', { fit: 'body' });
  if (!OVER_SLEEVES.includes(eq.gloves)) gloves();
  if (!OVER_SHOES.includes(eq.pants)) pants();
  item('shoes', 'body');
  if (OVER_SHOES.includes(eq.pants)) pants();
  item('shirt', 'body'); item('jacket', 'body');
  if (OVER_SLEEVES.includes(eq.gloves)) gloves();
  if (FRONTS.includes(eq.back)) out.push({ slot: 'back', path: `items/back/${eq.back}.front.png`, fit: 'body' });
  item('neck', 'body');
  if (look.ears !== 'none') trait('ears', 'ears-' + look.ears, 'skin');
  trait('head', 'head-' + look.shape, 'skin');
  if (BLUSHES.includes(look.skin)) trait('head', 'blush', 'skin');
  if (look.marks !== 'none') trait('marks', 'marks-' + look.marks, 'skin');
  trait('nose', 'nose-' + look.nose, 'skin');
  if (look.beard !== 'none') trait('beard', 'beard-' + look.beard, 'brow');
  trait('mouth', 'mouth-' + look.mouth, 'skin');
  trait('eyes', 'eyes-' + look.eyes, 'eye');
  if (look.brows !== 'none') trait('brows', 'brows-' + look.brows, 'brow');
  hair('');
  if (horns && look.horns !== 'antennae') trait('horns', 'horns-' + look.horns, null);
  item('face'); item('hat');
  item('pet', 'beside'); item('held', 'hand');
  if (GRIPPED.includes(eq.held)) {
    trait('held', 'body', 'skin', { fit: 'body', only: 'hand' });
    if (eq.gloves) item('gloves', 'body', { slot: 'held', only: 'hand' });
  }
  return out;
}
const inHand = (x, y) => y >= 189 && ((x - 126) / 12.6) ** 2 + ((y - 199.5) / 13) ** 2 <= 1; // right hand, in body pixels

const colorOf = (tint, look) => tint === 'skin' ? ['skin', look.skin] : tint === 'eye' ? ['eye', look.eyeColor] : ['hair', tint === 'brow' && look.hair === 'hair-flame' ? '#96552e' : look.hairColor];

// Places one layer on the full canvas. `file` is { w, h, px } with px one number per pixel.
function place(layer, look, file, frame) {
  const fw = frameWidth(layer.path), left = MID - fw / 2, count = Math.max(1, Math.floor(file.w / fw)), skip = fw * (frame % count), out = new Uint32Array(W * H);
  let swap = null;
  if (layer.tint) { const [kind, hex] = colorOf(layer.tint, look), to = rampFor(kind, hex); swap = new Map(RAMPS[kind].map((c, i) => [pack(rgb(c)), pack(to[i])])); }
  let side = 1;
  if (layer.fit === 'beside') { let sum = 0; file.px.forEach((v, i) => { if (v) sum += i % file.w % fw - fw / 2; }); side = Math.sign(sum) || 1; }
  const rigid = layer.fit === 'hand' ? spread(look, 199) : layer.fit === 'beside' ? side * Math.max(0, spread(look, 185)) : 0;
  for (let y = Math.max(0, layer.from ?? 0); y < Math.min(H, file.h, layer.to ?? H); y++) {
    const s = layer.fit === 'body' ? spread(look, y) : layer.fit === 'shoulders' ? spread(look, 135) : 0;
    for (let x = 0; x < W; x++) {
      let sx = x - rigid;
      if (s) {
        const d = x + .5 - MID, a = Math.abs(d);
        if (a >= OUTER + s) sx = x - Math.sign(d) * s;
        else if (a > INNER) sx = Math.floor(MID + Math.sign(d) * (INNER + (a - INNER) * (OUTER - INNER) / (OUTER + s - INNER)));
      }
      const fx = sx - left; if (fx < 0 || fx >= fw) continue;
      if (layer.only && !inHand(sx - (MID - 80), y)) continue;
      const v = file.px[y * file.w + skip + fx]; if (v) out[y * W + x] = swap?.get(v) ?? v;
    }
  }
  return out;
}

// Remembers placed layers, so trying on a hat redraws a hat and not a whole hero.
export function createComposer(limit = 160) {
  const kept = new Map();
  const placed = (layer, look, file, frame) => {
    const key = JSON.stringify([layer.path, layer.fit && layer.fit !== 'none' ? [look.frame, look.build] : 0, layer.tint ? colorOf(layer.tint, look) : 0, layer.from ?? 0, layer.to ?? 0, layer.only ?? 0, frame]);
    let hit = kept.get(key); if (hit) { kept.delete(key); kept.set(key, hit); return hit; }
    hit = place(layer, look, file, frame); kept.set(key, hit);
    if (kept.size > limit) kept.delete(kept.keys().next().value);
    return hit;
  };
  // read(path) returns a file, or nothing if it has not arrived. pick(layer) can limit what is drawn.
  return function compose(who, eq, read, { frame = 0, pick = () => true } = {}) {
    const look = { ...DEFAULT_LOOK, ...who }, out = new Uint32Array(W * H);
    for (const layer of layersOf(look, eq)) {
      const file = pick(layer) && read(layer.path); if (!file) continue;
      const px = placed(layer, look, file, file.w > frameWidth(layer.path) ? frame : 0);
      for (let i = 0; i < px.length; i++) if (px[i]) out[i] = px[i];
    }
    return out;
  };
}
