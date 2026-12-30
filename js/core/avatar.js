// Builds a hero from separate pixel layers. Pure: it takes pixel arrays and returns one, so it runs in tests too.
// Every piece is its own file. Changing one slot changes that slot's layers and nothing else.
import { GEAR, PETS } from '../data/pets.js';
import { CANVAS, RAMPS, EXACT, BLUSHES, FRONTS, COVERS, NO_HORNS, BIG_HORNS, OVER_SHOES, OVER_SLEEVES, TUCKS, TALL, GRIPPED, MITTS, NO_GRIP, HAIR_BEHIND, TOP_EARS, SNOUTS, HORNS_TINTED, UPWARD, TALL_HORNS, MARKS_ON_SKIN, DETAILS_ON_TOP, FACE_TONES, MARKS_TINTED, HEIGHTS, CHEST, LEGS, frameWidth } from '../data/artwork.js';
import { DEFAULT_LOOK, FLAME } from '../data/character.js';
import { MATERIALS, PARTS } from '../data/dyes.js';
const { w: W, h: H, center: MID } = CANVAS;

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const pack = ([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0; // how a canvas stores a pixel
const blend = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
// Ten steps from one swatch. Shadows lean violet and highlights lean warm, like the painted ramps.
export function rampFor(kind, hex, plain = false) {
  const known = !plain && EXACT[kind][hex]; if (known) return known.map(rgb);
  const c = rgb(hex), light = (.3 * c[0] + .59 * c[1] + .11 * c[2]) / 255, at = 1.5 + 3.2 * light;
  const vivid = blend(c.map(v => v * Math.min(3, 255 / Math.max(...c))), [255, 240, 205], .3), most = .3 + .45 * light;
  return RAMPS[kind].map((_, n) => { const i = n * 6 / (RAMPS[kind].length - 1); return i < at ? blend(c, [44, 16, 50], (at - i) / at * .74) : blend(c, vivid, (i - at) / (6 - at) * most); });
}

// Body type and build. Each number is how many pairs of pixels a side moves out at that height; heads never change,
// so every hat fits everyone. Clothes go through the same table as the body, so every piece fits every body.
const ROWS = [244, 270, 330, 370, 398, 430, 478, 556, 592];
const BUILD = { slender: [0, -2, -3, -3, -2, -2, -2, -1, 0], average: null, athletic: [0, 4, 3, -1, 0, 1, 1, 0, 0], muscular: [0, 8, 8, 3, 4, 5, 4, 1, 1],
  sturdy: [0, 4, 4, 3, 3, 3, 2, 2, 2], curvy: [0, -1, 1, -3, 5, 7, 3, 0, 0], stocky: [0, 7, 8, 7, 7, 6, 5, 3, 3], stout: [0, 3, 8, 11, 9, 7, 4, 2, 2] };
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

// Height works on rows, the way build works on columns. rowsOf lists which drawn row each finished row shows, from the top down.
const stretched = {};
export const lift = look => { const t = HEIGHTS[look.height]; return t ? t[0] + t[1] : 0; }; // how far the head rises
const legLift = look => HEIGHTS[look.height]?.[1] ?? 0;                                       // and the hands and hips
function rowsOf(look) {
  return stretched[look.height] ??= (([chest, legs]) => {
    const out = [];
    const zone = (a, b, more) => { const n = b - a, m = n + more; for (let i = 0; i < m; i++) out.push(a + Math.floor((i + .5) * n / m)); };
    zone(0, CHEST[0], 0); zone(...CHEST, chest); zone(CHEST[1], LEGS[0], 0); zone(...LEGS, legs); zone(LEGS[1], H, 0);
    return out;
  })(HEIGHTS[look.height]);
}

const GEAR_AT = [412, 420]; // the point every pet accessory is drawn around
// The layers for one hero, back to front. This list is the only place that decides order.
export function layersOf(who, eq) {
  const look = { ...DEFAULT_LOOK, ...who }, out = [], hat = eq.hat, cover = COVERS[hat] ?? 0;
  const UP = { hat: 'head', face: 'head', held: 'hips', pet: null, aura: null };
  const paint = id => look.dye?.[id] && PARTS[id] ? { dye: [id, ...look.dye[id]] } : {};
  const item = (slot, fit, x = {}) => { if (eq[slot]) out.push({ slot, path: `items/${slot}/${eq[slot]}.png`, fit, up: slot in UP ? UP[slot] : 'rows', ...paint(eq[slot]), ...x }); };
  const trait = (slot, file, tint, x = {}) => out.push({ slot, path: `look/${file}.png`, tint, up: 'head', ...x });
  // Texture and muscle nudge the tones of whatever skin they cross, so they follow any face, ear or build.
  const skinny = [look.texture !== 'none' && `look/tone-${look.texture}.png`].filter(Boolean), bodily = [...skinny, ...(['athletic', 'muscular'].includes(look.build) ? [`look/tone-${look.build}.png`] : [])];
  const hair = suffix => { if (look.hair !== 'hair-none') trait('hair', look.hair + suffix, look.hair === FLAME ? 'fire' : 'hair', { from: cover, ...(look.hairMix !== 'none' ? { mix: look.hairMix } : {}) }); };
  const pants = () => item('pants', 'body', TALL.includes(eq.shoes) && TUCKS[eq.pants] ? { to: TUCKS[eq.pants] } : {}), held = GRIPPED.includes(eq.held), closed = held && !NO_GRIP.includes(eq.gloves), gloves = () => item('gloves', 'body', closed ? { less: 380 } : {}), horns = (look.horns !== 'none' && !NO_HORNS.includes(hat)) && !(hat && BIG_HORNS.includes(look.horns)) && !(cover && TALL_HORNS.includes(look.horns));
  const face = `look/head-${look.shape}.png`, detail = top => { if (look.detail !== 'none' && DETAILS_ON_TOP.includes(look.detail) === top && !(look.detail === 'monocle' && eq.face)) trait('detail', 'detail-' + look.detail, 'detail', top ? {} : { within: face }); };
  item('aura');
  item('back', 'shoulders');
  if (HAIR_BEHIND.includes(look.hair)) hair('.behind');
  if (horns && look.horns === 'antennae' && !cover) trait('horns', 'horns-antennae', 'skin', paint('horns-antennae'));
  if (look.tail !== 'none') trait('tail', 'tail-' + look.tail, 'skin', { fit: 'beside', up: 'hips', tones: skinny });
  trait('body', 'body', 'skin', { fit: 'body', up: 'rows', tones: bodily, ...(held ? { less: 374 } : {}) });
  if (!OVER_SLEEVES.includes(eq.gloves)) gloves();
  if (!OVER_SHOES.includes(eq.pants)) pants();
  item('shoes', 'body');
  if (OVER_SHOES.includes(eq.pants)) pants();
  item('shirt', 'body'); item('jacket', 'body');
  if (OVER_SLEEVES.includes(eq.gloves)) gloves();
  if (FRONTS.includes(eq.back)) out.push({ slot: 'back', path: `items/back/${eq.back}.front.png`, fit: 'body', up: 'rows', ...paint(eq.back) });
  item('neck', 'body');
  const top = TOP_EARS.includes(look.ears), ears = () => { if (look.ears !== 'none') trait('ears', 'ears-' + look.ears, 'skin', { tones: skinny }); };
  if (!top) ears();
  trait('head', 'head-' + look.shape, 'skin', { tones: [...skinny, ...FACE_TONES.filter(k => look[k] !== 'none').map(k => `look/tone-${k}-${look[k]}.png`)] });
  if (BLUSHES.includes(look.skin)) trait('head', 'blush', 'skin');
  if (look.paint !== 'none') trait('paint', 'paint-' + look.paint, 'paint', { within: face, wash: true });
  if (look.makeup !== 'none') trait('makeup', 'makeup-' + look.makeup, 'makeup', { within: face });
  if (look.marks !== 'none') trait('marks', 'marks-' + look.marks, MARKS_TINTED.includes(look.marks) ? 'mark' : 'skin', MARKS_ON_SKIN.includes(look.marks) ? { within: face } : {});
  detail(false);
  trait('nose', 'nose-' + look.nose, 'skin', SNOUTS.includes(look.nose) ? { tones: skinny } : {});
  if (look.beard !== 'none') trait('beard', 'beard-' + look.beard, 'beard');
  trait('mouth', 'mouth-' + look.mouth, 'skin');
  if (look.teeth !== 'none') trait('teeth', 'teeth-' + look.teeth, null);
  if (look.eyeColor2 === 'same') trait('eyes', 'eyes-' + look.eyes, 'eye');
  else for (const half of [-1, 1]) trait('eyes', 'eyes-' + look.eyes, half < 0 ? 'eye' : 'eye2', { half });
  if (look.brows !== 'none') trait('brows', 'brows-' + look.brows, 'brow');
  detail(true);
  hair('');
  if (top && !cover) ears();
  if (horns && look.horns !== 'antennae') trait('horns', 'horns-' + look.horns, HORNS_TINTED.includes(look.horns) ? 'horn' : null, paint('horns-' + look.horns));
  item('face'); item('hat');
  item('held', 'hand');
  if (held) { // the open hand is left out and a closed one goes over the handle
    if (!MITTS.includes(eq.gloves) && !(closed && eq.gloves && eq.gloves !== 'gloves-fingerless')) trait('held', 'grip', 'skin', { ...(closed && eq.gloves ? { from: 380 } : {}), fit: 'body', up: 'rows', tones: bodily });
    if (eq.gloves) item('gloves', 'body', { slot: 'held', up: 'rows', ...(closed ? { path: `items/gloves/${eq.gloves}.grip.png` } : { only: 'hand' }) });
  }
  // The pet sits a step nearer than the hero, so no staff or blade ever crosses its face.
  item('pet', 'beside');
  if (eq.pet && look.petGear && GEAR[look.petGear] && PETS[eq.pet]) { const [x, y] = PETS[eq.pet][GEAR[look.petGear].at]; out.push({ slot: 'pet', path: `items/petgear/${look.petGear}.png`, fit: 'beside', up: null, dx: x - GEAR_AT[0], dy: y - GEAR_AT[1] }); }
  return out;
}
// Every file a layer needs.
export const filesOf = layers => layers.flatMap(l => [l.path, ...(l.tones ?? []), ...(l.within ? [l.within] : [])]);
const inHand = (x, y) => y >= 378 && ((x - 252.5) / 25.2) ** 2 + ((y - 399.5) / 26) ** 2 <= 1; // right hand, in body pixels

// Brows and a beard match the hair. Beside the original flame they are a warm brown.
const hairOf = look => look.hair !== FLAME ? look.hairColor : look.fireColor === 'original' ? '#96552e' : look.fireColor;
const colorOf = (tint, look) => ({
  skin: () => ['skin', look.skin], eye: () => ['eye', look.eyeColor], eye2: () => ['eye', look.eyeColor2],
  horn: () => ['horn', look.hornColor], mark: () => ['mark', look.markColor], paint: () => ['mark', look.paintColor], makeup: () => ['mark', look.makeupColor], detail: () => ['mark', look.detailColor], hair: () => ['hair', look.hairColor],
  fire: () => ['fire', look.fireColor], brow: () => ['hair', hairOf(look)], beard: () => ['hair', look.beardColor !== 'same' ? look.beardColor : hairOf(look)],
})[tint]();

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
function place(layer, look, file, frame, tones, face) {
  const flat = spreadOut(layer, look, file, frame, tones, face);
  if (!HEIGHTS[look.height] || !layer.up) return flat;
  if (layer.up !== 'rows') {
    if (layer.slot === 'held' && flat.y + flat.h > 570) return flat; // a broom or staff stands on the ground, so the hand slides along it instead
    return { ...flat, y: flat.y - (layer.up === 'head' ? lift : legLift)(look) };
  }
  const rows = rowsOf(look), first = H - rows.length, { x, y, w, h, pal } = flat, show = []; let top = null;
  rows.forEach((from, i) => { if (from >= y && from < y + h) { top ??= i + first; show.push(from - y); } });
  const idx = new flat.idx.constructor(w * show.length); show.forEach((r, i) => idx.set(flat.idx.subarray(r * w, r * w + w), i * w));
  return { x, y: top ?? 0, w, h: show.length, idx, pal };
}
// Moves the skin's tones up or down where the tone pictures say so. A tone picture is gray: 128 is no change, 12 is one step.
function textured(f, tones) {
  const ramp = RAMPS.skin.map(c => pack(rgb(c))), at = Array.from(f.pal, v => ramp.indexOf(v)), base = f.pal.length, pal = Uint32Array.from([...f.pal, ...ramp]), idx = f.idx.slice();
  for (let r = 0, o = 0; r < f.h; r++) for (let c = 0; c < f.w; c++, o++) {
    const n = at[idx[o]]; if (!(n >= 0) || !idx[o]) continue; let to = n;
    for (const t of tones) { const x = f.x + c - t.x, y = f.y + r - t.y; if (x >= 0 && y >= 0 && x < t.w && y < t.h) { const v = t.idx[y * t.w + x]; if (v) to += ((t.pal[v] & 255) - 128) / 6; } }
    if (to !== n) idx[o] = base + Math.max(0, Math.min(ramp.length - 1, to));
  }
  return { ...f, idx, pal };
}
// Keeps paint on the skin of the face behind it, and lets that face's own light and shadow show through a wash of color.
function onFace(f, face, wash) {
  const skin = RAMPS.skin.map(c => pack(rgb(c))), mark = RAMPS.mark.map(c => pack(rgb(c))), under = Array.from(face.pal, v => skin.indexOf(v)), at = Array.from(f.pal, v => mark.indexOf(v));
  const base = f.pal.length, pal = Uint32Array.from([...f.pal, ...mark]), idx = f.idx.slice();
  for (let r = 0, o = 0; r < f.h; r++) for (let c = 0; c < f.w; c++, o++) {
    if (!idx[o]) continue;
    const x = f.x + c - face.x, y = f.y + r - face.y, s = x >= 0 && y >= 0 && x < face.w && y < face.h ? under[face.idx[y * face.w + x]] : -1;
    if (s < 0) idx[o] = 0; else if (wash && at[idx[o]] >= 0) idx[o] = base + Math.max(0, Math.min(mark.length - 1, at[idx[o]] + Math.round((s - 14) * .7)));
  }
  return { ...f, idx, pal };
}
// Where the second hair color goes. x and y are canvas pixels; the box is the hair's own.
// The ramps a hairstyle is painted with, and the same ramps in another color. Fire has two: the flame and its bright core.
const HAIR = [RAMPS.hair], FIRE = [MATERIALS.red, MATERIALS.gold];
const strandsIn = (hex, fire) => fire ? [rampFor('hair', hex), rampFor('hair', '#' + blend(rgb(hex), [255, 250, 235], .42).map(v => v.toString(16).padStart(2, '0')).join(''), true)] : [rampFor('hair', hex)];
const jag = x => Math.round(Math.sin(x * .55) * 5 + Math.sin(x * .21) * 6);
const DYE = {
  tips: (x, y, f, up) => up ? y < f.y + Math.min(f.h * .4, 70) + jag(x) : y > f.y + f.h * .64 + jag(x),
  roots: (x, y, f, up) => up ? y > f.y + f.h * .55 + jag(x) : y < f.y + Math.min(f.h * .26, 34) + jag(x) * .6,
  highlights: (x, y) => Math.sin((x - MID) * .27 + Math.sin(y * .035) * 1.6) > .62,
  streak: (x, y, f, up, bald) => Math.abs(x - MID - (bald ? 62 : 24) - Math.max(0, y - 90) * .28) < 9,
  split: x => x >= MID,
};
function dyed(f, pal, left, mix, look, back) {
  if (mix === 'roots' && back) return pal; // roots are on the scalp
  const fire = look.hair === FLAME, from = (fire ? FIRE : HAIR).flat().map(c => pack(rgb(c))), at = Array.from(f.pal, v => from.indexOf(v)), base = pal.length, up = UPWARD.includes(look.hair) || fire, test = DYE[mix], bald = look.hair === 'hair-tonsure';
  for (let r = 0, o = 0; r < f.h; r++) for (let c = 0; c < f.w; c++, o++) if (at[f.idx[o]] >= 0 && test(f.x + left + c, f.y + r, f, up, bald)) f.idx[o] = base + at[f.idx[o]];
  return Uint32Array.from([...pal, ...strandsIn(look.hairColor2, fire).flat().map(pack)]);
}
// Ten tones for any color, dark to light: near black still catches light, and white still has folds.
const dyes = new Map(), light = v => (v & 255) * .3 + (v >> 8 & 255) * .59 + (v >> 16 & 255) * .11;
// Pure black would swallow every fold and seam, so the darkest colors keep just enough light to show them.
const lit = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), v = c[0] * .3 + c[1] * .59 + c[2] * .11, up = Math.max(0, 42 - v); return '#' + c.map(x => Math.min(255, Math.round(x + up)).toString(16).padStart(2, '0')).join(''); };
// Strong colors run out of room at the top, so their lightest tones lean toward white and the highlights stay visible.
const shine = r => r.map((v, i) => { const step = (r.length - 1) / 9, n = i / step, want = light(r[Math.round(3 * step)]) + (n - 3) * 9; if (n < 4 || light(v) >= want) return v; const k = Math.min(1, (want - light(v)) / (255 - light(v))), up = x => Math.round(x + (255 - x) * k); return (255 << 24 | up(v >> 16 & 255) << 16 | up(v >> 8 & 255) << 8 | up(v & 255)) >>> 0; });
export function dyeRamp(hex) { let r = dyes.get(hex); if (!r) { if (dyes.size > 200) dyes.clear(); dyes.set(hex, r = shine(rampFor('hair', lit(hex), true).map(pack).sort((a, b) => light(a) - light(b)))); } return r; }
// Swaps whole materials, tone for tone. `from` holds the colors as painted, `pal` the colors so far.
function repaint(from, pal, [id, ...colors]) {
  const swap = new Map(); PARTS[id].forEach((m, n) => { if (colors[n]) { const to = dyeRamp(colors[n]); MATERIALS[m].forEach((c, i) => swap.set(pack(rgb(c)), to[i])); } });
  return pal.map((v, i) => swap.get(from[i]) ?? v);
}
function spreadOut(layer, look, file, frame, tones, face) {
  const fw = frameWidth(layer.path), left = MID - fw / 2; let f = frameOf(file, fw, frame % Math.max(1, Math.floor(file.w / fw)));
  if (tones.length) f = textured(f, tones.map(t => frameOf(t, fw, 0)));
  if (face) f = onFace(f, frameOf(face, fw, 0), layer.wash);
  if (layer.mix) f = { ...f, idx: f.idx.slice() };
  let pal = f.pal;
  if (layer.tint) {
    const swap = new Map(); // skin around an eye or a gill follows the skin, and a lit gauge follows the eyes
    for (const tint of [...(layer.slot === 'held' ? [] : ['skin']), ...(layer.slot === 'ears' ? ['eye'] : []), layer.tint]) { const [kind, hex] = colorOf(tint, look); if (kind === 'fire') { if (hex !== 'original') strandsIn(hex, true).forEach((r, n) => FIRE[n].forEach((c, i) => swap.set(pack(rgb(c)), pack(r[i])))); continue; } const to = rampFor(kind, hex); RAMPS[kind].forEach((c, i) => swap.set(pack(rgb(c)), pack(to[i]))); }
    pal = pal.map(v => swap.get(v) ?? v);
    if (layer.mix) pal = dyed(f, pal, left, layer.mix, look, layer.path.endsWith('.behind.png'));
  }
  if (layer.dye) pal = repaint(f.pal, pal, layer.dye);
  const rigid = layer.fit === 'hand' ? spread(look, 398) : layer.fit === 'beside' ? (f.x + f.w / 2 < fw / 2 ? -1 : 1) * Math.max(0, spread(look, 370)) : 0;
  const move = layer.fit === 'body' ? y => spread(look, y) : layer.fit === 'shoulders' ? () => spread(look, 270) : null;
  const top = Math.max(f.y, layer.from ?? 0), end = Math.min(H, f.y + f.h, layer.to ?? H), rows = Math.max(0, end - top), by = [];
  let most = 0; if (move) for (let y = top; y < end; y++) { by.push(move(y)); most = Math.max(most, Math.abs(by.at(-1))); }
  if (!most && !layer.only && !layer.less && !layer.half) return { x: f.x + left + rigid, y: top, w: f.w, h: rows, idx: top === f.y ? f.idx : f.idx.subarray((top - f.y) * f.w), pal };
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
      const fx = sx - left - f.x; if (fx < 0 || fx >= f.w || (layer.only && !inHand(sx - (MID - 160), y)) || (layer.less && (y >= 382 && inHand(sx - (MID - 160), y) || y >= layer.less && y < 430 && sx - (MID - 160) > 218 && sx - (MID - 160) < 234)) || (layer.half && (sx < MID) !== (layer.half < 0))) continue;
      idx[o] = f.idx[line + sx];
    }
  }
  return { x: x0, y: top, w, h: rows, idx, pal };
}

// ---- the puppet: the same layers, sorted into the parts that move by themselves. js/ui/puppet.js moves them.
// Where an arm ends and the chest begins, as [x, y] on the left side of the plain body, and the places the parts turn on.
const SEAM = [[242, 230], [240, 244], [229, 262], [227, 310], [229, 350], [226, 372], [224.4, 404], [221, 408], [212, 414], [204, 421]], REACH = 422, SHOULDER = [212, 262], CUFF = 372;
export const PUPPET = ['back', 'mane', 'tail', 'torso', 'armL', 'armR', 'cap', 'over', 'head']; // back to front
const STIFF = ['jacket-poncho']; // one piece of cloth from hand to hand: the arms stay under it
export const armsFree = eq => !STIFF.includes(eq.jacket);
const seamAt = y => { let i = 1; while (i < SEAM.length - 1 && y > SEAM[i][1]) i++; const [a, b] = SEAM[i - 1], [c, d] = SEAM[i]; return a + (c - a) * Math.max(0, Math.min(1, (y - b) / (d - b))); };
// Where a point of the plain body lies on this one, whatever its height and build.
export function pointOn(who, x, y) {
  const look = { ...DEFAULT_LOOK, ...who }, d = x - MID, px = Math.abs(d) < INNER ? x : MID + Math.sign(d) * (Math.abs(d) + spread(look, y)); if (!HEIGHTS[look.height]) return [px, y];
  const rows = rowsOf(look), i = rows.findIndex(r => r >= y); return [px, (i < 0 ? rows.length : i) + H - rows.length];
}
export function jointsOf(who) {
  const at = (x, y) => pointOn(who, x, y), [sx, sy] = at(...SHOULDER), grip = at(380, 400);
  return { armL: [sx, sy], armR: [2 * MID - sx, sy], grip, neck: at(MID, 236)[1], waist: at(MID, 376)[1], chest: at(MID, 300)[1], elbow: [at(206, 332)[0], at(206, 332)[1]], hand: at(198, 398), crown: at(MID, 150)[1], ground: 592, beside: Math.max(0, spread({ ...DEFAULT_LOOK, ...who }, 370)) };
}
const seams = new Map();
function seamsOf(look) { // for every row of the finished canvas: the last column of the left arm, or -1. The right arm mirrors it
  const key = `${look.build}|${look.frame}|${look.height}`; let s = seams.get(key); if (s) return s;
  s = new Int16Array(H + 80).fill(-1); for (let y = SEAM[0][1]; y < REACH; y++) { const [x, to] = pointOn(look, seamAt(y), y); s[to + 40] = Math.round(x); }
  let last = -1; for (let y = 0; y < s.length; y++) if (s[y] >= 0) last = s[y]; else if (last >= 0 && s.indexOf(-1, y) >= 0 && s.slice(y).some(v => v >= 0)) s[y] = last;
  seams.set(key, s); return s;
}

// Remembers placed layers, so trying on a hat redraws a hat and not a whole hero.
export function createComposer(limit = 120) {
  const kept = new Map(), numbers = new WeakMap(); let count = 0;
  const no = file => { if (!file) return 0; let n = numbers.get(file); if (!n) numbers.set(file, n = ++count); return n; }; // a stand-in and the real file it stood in for are two files
  const placed = (layer, look, file, frame, tones, face) => {
    const key = JSON.stringify([layer.path, no(file), tones.map(no), no(face), layer.up ? look.height : 0, layer.half ?? 0, tones.length ? layer.tones : 0, layer.fit && layer.fit !== 'none' ? [look.frame, look.build] : 0, layer.tint ? [look.skin, look.eyeColor, colorOf(layer.tint, look)] : 0, layer.from ?? 0, layer.to ?? 0, layer.only ?? 0, layer.less ?? 0, frame, layer.within ?? 0, layer.dye ?? 0, layer.mix ? [layer.mix, look.hairColor2] : 0]);
    let hit = kept.get(key); if (hit) { kept.delete(key); kept.set(key, hit); return hit; }
    hit = place(layer, look, file, frame, tones, face); kept.set(key, hit);
    if (kept.size > limit) kept.delete(kept.keys().next().value);
    return hit;
  };
  // read(path) returns a file, or nothing if it has not arrived. pick(layer) can limit what is drawn. into: a canvas to reuse.
  // room: empty rows above the usual top edge, for tall heroes and tall hats.
  // rows: only fill in from one height to another, for a close-up. It may start above the canvas: a negative start would make fill() count from the end and wipe nothing.
  const reach = (look, layer, read, frame) => { const file = read(layer.path); return file && placed(layer, look, file, file.w > frameWidth(layer.path) ? frame : 0, (layer.tones ?? []).map(read).filter(Boolean), layer.within && read(layer.within)); };
  function compose(who, eq, read, { frame = 0, pick = () => true, swap, into, room = 0, rows: [top, end] = [0, H + room] } = {}) {
    const look = { ...DEFAULT_LOOK, ...who }, out = into ? into.fill(0, Math.max(0, top) * W, Math.max(0, end) * W) : new Uint32Array(W * (H + room));
    for (let layer of layersOf(look, eq)) {
      if (!pick(layer)) continue; if (swap) layer = { ...layer, path: swap(layer.path) };
      const at = reach(look, layer, read, frame); if (!at) continue;
      const { w, h, idx, pal } = at, x = at.x + (layer.dx ?? 0), y = at.y + room + (layer.dy ?? 0), a = Math.max(0, -x), b = Math.min(w, W - x);
      for (let r = Math.max(0, top - y), last = Math.min(h, end - y); r < last; r++) { const to = (y + r) * W + x, from = r * w; for (let c = a; c < b; c++) { const v = idx[from + c]; if (v) out[to + c] = pal[v]; } }
    }
    return out;
  }
  // The parts of one hero. bufs: one cleared Uint32Array per part, W wide with `room` rows above, and with `tags` the number of the slot each pixel came from.
  // At rest, all parts on top of each other give the picture that compose() makes, except that hands lie over a wide skirt and not under it.
  compose.split = (who, eq, read, room, bufs, tags, slots) => {
    const look = { ...DEFAULT_LOOK, ...who }, seam = seamsOf(look), free = armsFree(eq), y0 = y => pointOn(look, MID, y)[1], cuff = y0(CUFF), pad = y0(288), low = y0(424), [jx, jy] = pointOn(look, ...SHOULDER), edge = new Int16Array(H + 80).fill(9999), worn = eq.gloves && free ? new Uint8Array(W * (H + room)) : null;
    for (const layer of layersOf(look, eq)) {
      const { slot, path } = layer; if (slot === 'aura' || slot === 'pet' || slot === 'held') continue;
      const at = reach(look, layer, read, 0); if (!at) continue; const { w, h, idx, pal } = at, a = Math.max(0, -at.x), b = Math.min(w, W - at.x), tag = slots ? slots.indexOf(slot) + 1 : 0, front = path.endsWith('.front.png');
      const part = slot === 'back' ? front ? 'over' : 'back' : slot === 'neck' ? 'over' : slot === 'tail' ? 'tail' : path.endsWith('.behind.png') || path.endsWith('horns-antennae.png') ? 'mane' : ['body', 'gloves', 'pants', 'shoes', 'shirt', 'jacket'].includes(slot) ? 'torso' : 'head';
      const limb = slot === 'body' || slot === 'gloves', cloth = slot === 'shirt' || slot === 'jacket', splits = free && part === 'torso' && (limb || cloth); let padded = false;
      if (slot === 'body') for (let r = 0; r < h; r++) { const y = at.y + r; for (let c = a; c < b; c++) if (idx[r * w + c]) { edge[y + 40] = at.x + c; break; } }
      if (cloth && splits) { let n = 0; for (let r = 0; r < h; r++) { const y = at.y + r, e = edge[y + 40]; if (y < pad && y > pad - 70 && e < 9999) for (let c = a; c < b && at.x + c < e - 7; c++) if (idx[r * w + c]) n++; } padded = n > 1800; } // shoulder pieces stay on the shoulder when the arm goes up
      for (let r = 0; r < h; r++) {
        const y = at.y + r, row = (y + room) * W; if (row < 0 || y >= H) continue; const s = splits ? seam[y + 40] : -1;
        for (let c = a; c < b; c++) {
          const v = idx[r * w + c]; if (!v) continue; const x = at.x + c, i = row + x; let to = part;
          if (worn && slot === 'gloves') { to = x < MID ? 'armL' : 'armR'; worn[i] = 1; } else // all of a glove goes with its hand, claws and sparks too
          if (s >= 0 && (x <= s || x >= 2 * MID - 1 - s)) {
            const arm = x <= s ? 'armL' : 'armR';
            if (padded && (y < jy || (y < pad + 16 && ((Math.abs(x + .5 - MID) - MID + jx) / 50) ** 2 + ((y - jy) / 40) ** 2 < 1))) { to = 'cap'; if ((Math.abs(x + .5 - MID) - MID + jx) ** 2 + (y - jy) ** 2 < 1300) { bufs[arm][i] = pal[v]; if (tags) tags[arm][i] = tag; } } else if (limb || y < cuff || bufs[arm][i] || (y < low && Math.abs(x + .5 - MID) > MID - jx + 2)) to = arm; // a wide cuff goes with the hand, a wide skirt does not
            if (to === arm && (Math.abs(x + .5 - MID) - MID + jx) ** 2 + (y - jy) ** 2 < 441) { bufs.torso[i] = pal[v]; if (tags) tags.torso[i] = tag; } // the round of the shoulder, so a raised arm leaves no hole
          }
          bufs[to][i] = pal[v]; if (tags) tags[to][i] = tag;
        }
      }
    }
    // An arm is what hangs together with its shoulder. Crumbs of a hip or a hem on its side of the line go back to the body, and crumbs of a cuff on the body go to the arm.
    if (free) for (const arm of ['armL', 'armR']) {
      const side = arm === 'armL' ? -1 : 1, move = (from, to, i) => { bufs[to][i] = bufs[from][i]; if (tags) tags[to][i] = tags[from][i]; bufs[from][i] = 0; }, y1 = Math.min(H + room, low + room + 14), heapsOf = (px, y0, out) => {
        const seen = new Uint8Array(px.length), heaps = [];
        for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
          const i = y * W + x; if (!px[i] || seen[i] || (out && (x + .5 - MID) * side < out)) continue; const heap = [i]; seen[i] = 1;
          for (let n = 0; n < heap.length && heap.length < 9e4; n++) for (const d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) { const j = heap[n] + d; if (px[j] && !seen[j]) { seen[j] = 1; heap.push(j); } }
          heaps.push(heap);
        }
        return heaps;
      }, mine = heapsOf(bufs[arm], y0(SEAM[0][1]) + room - 6), most = Math.max(0, ...mine.map(h => h.length));
      for (const heap of mine) if (heap.length < most && !(worn && heap.some(i => worn[i]))) for (const i of heap) move(arm, 'torso', i);
      for (const heap of heapsOf(bufs.torso, cuff + room - 30, MID - jx - 14)) if (heap.length < 260) for (const i of heap) move('torso', arm, i);
      // Where they were cut apart both get an edge. The body's lies under the arm, so at rest nobody sees it.
      const px = bufs[arm], edge = v => (0xff000000 | (v >> 16 & 255) * .42 << 16 | (v >> 8 & 255) * .34 << 8 | (v & 255) * .4) >>> 0, cuts = [];
      for (let y = Math.max(1, jy + room + 14); y < y1; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x; if (px[i] && !bufs.torso[i] && bufs.torso[i - side]) cuts.push(i); }
      for (const i of cuts) { bufs.torso[i] = edge(px[i]); if (tags) tags.torso[i] = 0; if (px[i + side] && !bufs.torso[i + side]) { bufs.torso[i + side] = 0xff38162a; if (tags) tags.torso[i + side] = 0; } px[i] = edge(px[i]); }
    }
  };
  return compose;
}
