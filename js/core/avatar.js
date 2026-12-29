// Builds a hero from separate pixel layers. Pure: it takes pixel arrays and returns one, so it runs in tests too.
// Every piece is its own file. Changing one slot changes that slot's layers and nothing else.
import { CANVAS, RAMPS, EXACT, BLUSHES, FRONTS, COVERS, NO_HORNS, OVER_SHOES, OVER_SLEEVES, TUCKS, TALL, GRIPPED, HAIR_BEHIND, frameWidth } from '../data/artwork.js';
import { DEFAULT_LOOK } from '../data/character.js';
const { w: W, h: H, center: MID } = CANVAS;

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const pack = ([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0; // how a canvas stores a pixel
const blend = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
// Ten steps from one swatch. Shadows lean violet and highlights lean warm, like the painted ramps.
export function rampFor(kind, hex) {
  const known = EXACT[kind][hex]; if (known) return known.map(rgb);
  const c = rgb(hex), light = (.3 * c[0] + .59 * c[1] + .11 * c[2]) / 255, at = 1.5 + 3.2 * light;
  const vivid = blend(c.map(v => v * Math.min(3, 255 / Math.max(...c))), [255, 240, 205], .3), most = .3 + .45 * light;
  return RAMPS[kind].map((_, n) => { const i = n * 6 / (RAMPS[kind].length - 1); return i < at ? blend(c, [44, 16, 50], (at - i) / at * .74) : blend(c, vivid, (i - at) / (6 - at) * most); });
}

// Body type and build. Each number is how many pairs of pixels a side moves out at that height; heads never change,
// so every hat fits everyone. Clothes go through the same table as the body, so every piece fits every body.
const ROWS = [244, 270, 330, 370, 398, 430, 478, 556, 592];
const BUILD = { slender: [0, -2, -3, -3, -2, -2, -2, -1, 0], average: null, sturdy: [0, 4, 4, 3, 3, 3, 2, 2, 2], stout: [0, 3, 8, 11, 9, 7, 4, 2, 2] };
const FRAME = { feminine: [0, -3, -3, -2, 1, 1, 0, 0, 0], neutral: null, masculine: [0, 4, 2, 0, 0, 0, 0, 0, 0] };
const spread = (look, y) => {
  let n = 0;
  for (const t of [BUILD[look.build], FRAME[look.frame]]) if (t) {
    let i = 1; while (i < ROWS.length - 1 && y > ROWS[i]) i++;
    n += t[i - 1] + (t[i] - t[i - 1]) * Math.min(1, Math.max(0, (y - ROWS[i - 1]) / (ROWS[i] - ROWS[i - 1])));
  }
  return Math.round(n * 2);
};
const INNER = 16, OUTER = 48; // the middle stays put, the band between stretches, arms and sleeves shift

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
const inHand = (x, y) => y >= 378 && ((x - 252.5) / 25.2) ** 2 + ((y - 399.5) / 26) ** 2 <= 1; // right hand, in body pixels

const colorOf = (tint, look) => tint === 'skin' ? ['skin', look.skin] : tint === 'eye' ? ['eye', look.eyeColor] : ['hair', tint === 'brow' && look.hair === 'hair-flame' ? '#96552e' : look.hairColor];

// Artwork is mostly air. A frame keeps only the box that has pixels in it, one byte per pixel, and its few colors.
//   { x, y, w, h, idx, pal }   idx 0 is clear; anything else is a place in pal
export function trim(px, w, left, fw, h) {
  let x0 = fw, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0, i = y * w + left; x < fw; x++, i++) if (px[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (x1 < 0) return { x: 0, y: 0, w: 0, h: 0, idx: new Uint8Array(0), pal: new Uint32Array(1) };
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, seen = new Map(), pal = [0], wide = new Uint16Array(cw * ch);
  for (let y = 0, o = 0; y < ch; y++) for (let x = 0, i = (y + y0) * w + left + x0; x < cw; x++, i++, o++) {
    const v = px[i]; if (!v) continue;
    let n = seen.get(v); if (!n) { seen.set(v, n = pal.length); pal.push(v); } wide[o] = n;
  }
  return { x: x0, y: y0, w: cw, h: ch, idx: pal.length < 257 ? Uint8Array.from(wide) : wide, pal: Uint32Array.from(pal) };
}
const trimmed = new WeakMap(); // plain { w, h, px } files, as the tests read them
const frameOf = (file, fw, n) => {
  if (file.at) return file.at(n);
  let set = trimmed.get(file); if (!set) trimmed.set(file, set = []);
  return set[n] ??= trim(file.px, file.w, fw * n, fw, file.h);
};

// Places one layer on the canvas. A layer that is not stretched or cut keeps its pixels and only gains a position.
function place(layer, look, file, frame) {
  const fw = frameWidth(layer.path), left = MID - fw / 2, f = frameOf(file, fw, frame % Math.max(1, Math.floor(file.w / fw)));
  let pal = f.pal;
  if (layer.tint) { const [kind, hex] = colorOf(layer.tint, look), to = rampFor(kind, hex), swap = new Map(RAMPS[kind].map((c, i) => [pack(rgb(c)), pack(to[i])])); pal = pal.map(v => swap.get(v) ?? v); }
  const rigid = layer.fit === 'hand' ? spread(look, 398) : layer.fit === 'beside' ? (f.x + f.w / 2 < fw / 2 ? -1 : 1) * Math.max(0, spread(look, 370)) : 0;
  const move = layer.fit === 'body' ? y => spread(look, y) : layer.fit === 'shoulders' ? () => spread(look, 270) : null;
  const top = Math.max(f.y, layer.from ?? 0), end = Math.min(H, f.y + f.h, layer.to ?? H), rows = Math.max(0, end - top), by = [];
  let most = 0; if (move) for (let y = top; y < end; y++) { by.push(move(y)); most = Math.max(most, Math.abs(by.at(-1))); }
  if (!most && !layer.only) return { x: f.x + left + rigid, y: top, w: f.w, h: rows, idx: top === f.y ? f.idx : f.idx.subarray((top - f.y) * f.w), pal };
  const x0 = Math.max(0, f.x + left + rigid - most), w = Math.min(W, f.x + left + rigid + f.w + most) - x0, idx = new f.idx.constructor(w * rows);
  for (let y = top, o = 0; y < end; y++) {
    const s = move ? by[y - top] : 0, line = (y - f.y) * f.w - f.x - left;
    for (let c = 0, x = x0; c < w; c++, x++, o++) {
      let sx = x - rigid;
      if (s) {
        const d = x + .5 - MID, a = Math.abs(d);
        if (a >= OUTER + s) sx = x - Math.sign(d) * s;
        else if (a > INNER) sx = Math.floor(MID + Math.sign(d) * (INNER + (a - INNER) * (OUTER - INNER) / (OUTER + s - INNER)));
      }
      const fx = sx - left - f.x; if (fx < 0 || fx >= f.w || (layer.only && !inHand(sx - (MID - 160), y))) continue;
      idx[o] = f.idx[line + sx];
    }
  }
  return { x: x0, y: top, w, h: rows, idx, pal };
}

// Remembers placed layers, so trying on a hat redraws a hat and not a whole hero.
export function createComposer(limit = 120) {
  const kept = new Map();
  const placed = (layer, look, file, frame) => {
    const key = JSON.stringify([layer.path, layer.fit && layer.fit !== 'none' ? [look.frame, look.build] : 0, layer.tint ? colorOf(layer.tint, look) : 0, layer.from ?? 0, layer.to ?? 0, layer.only ?? 0, frame]);
    let hit = kept.get(key); if (hit) { kept.delete(key); kept.set(key, hit); return hit; }
    hit = place(layer, look, file, frame); kept.set(key, hit);
    if (kept.size > limit) kept.delete(kept.keys().next().value);
    return hit;
  };
  // read(path) returns a file, or nothing if it has not arrived. pick(layer) can limit what is drawn. into: a canvas to reuse.
  // rows: only fill in from one height to another, for a close-up.
  return function compose(who, eq, read, { frame = 0, pick = () => true, into, rows: [top, end] = [0, H] } = {}) {
    const look = { ...DEFAULT_LOOK, ...who }, out = into ? into.fill(0, top * W, end * W) : new Uint32Array(W * H);
    for (const layer of layersOf(look, eq)) {
      const file = pick(layer) && read(layer.path); if (!file) continue;
      const { x, y, w, h, idx, pal } = placed(layer, look, file, file.w > frameWidth(layer.path) ? frame : 0), a = Math.max(0, -x), b = Math.min(w, W - x);
      for (let r = Math.max(0, top - y), last = Math.min(h, end - y); r < last; r++) { const to = (y + r) * W + x, from = r * w; for (let c = a; c < b; c++) { const v = idx[from + c]; if (v) out[to + c] = pal[v]; } }
    }
    return out;
  };
}
