// Heroes and pets as puppets: a few pictures, each painted once and never changed, that are only moved, turned and bent. ui/motion.js and ui/petmoves.js say how.
// Nothing is composed, colored or lit while they move.
import { CANVAS, HEADROOM, UNBLINKING, WIDE } from '../data/artwork.js';
import { PUPPET, armsFree, jointsOf } from '../core/avatar.js';
import { PETRIG } from '../data/petrig.js';
import { PETS } from '../data/pets.js';
import { relight } from './relight.js';
import { petBreath, petLimbs } from './petmoves.js';
const { w: W, h: H, center: MID } = CANVAS, ROWS = H + HEADROOM;
const WINGS = /angel|-bat|butterfly|demon|dragon|fairy|hope|mech|phoenix|seraph|wings/, PACK = /banner|bedroll|guitar|pack|quiver|school|shell|swords|satchel/, SOFT = /butterfly|fairy/;
const backOf = id => !id ? '' : WINGS.test(id) ? 'wings' : PACK.test(id) ? 'pack' : 'cape';

// ---- pictures
const surface = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// Cuts a part out of a full-size buffer. x, y, w, h are its place on the hero; k is how many pixels it has for every pixel of the artwork.
const left = new Int16Array(ROWS), right = new Int16Array(ROWS), BAND = 20, LAP = 4;
let lap = LAP; // how far neighbouring pieces overlap: more in a small drawing, where one screen pixel covers several of the art
const lapFor = m => { lap = Math.min(LAP, Math.ceil(1 / m[0]) + 1); };
function cut(px, k, top = HEADROOM, keep) {
  if (keep) { const own = buffer(); for (let i = 0; i < px.length; i++) if (keep[i]) own[i] = px[i]; const made = cut(own, k, top); back(own); return made; }
  let x0 = W, y0 = -1, x1 = -1, y1 = -1;
  for (let y = 0; y < ROWS; y++) { let a = y * W, b = a + W - 1; const end = b; while (a <= end && px[a] === 0) a++; if (a > end) { left[y] = W; right[y] = -1; continue; } while (px[b] === 0) b--; left[y] = a - y * W; right[y] = b - y * W; if (left[y] < x0) x0 = left[y]; if (right[y] > x1) x1 = right[y]; if (y0 < 0) y0 = y; y1 = y; }
  if (y0 < 0) return null; const w = x1 - x0 + 1, h = y1 - y0 + 1, wide = w * k, image = new ImageData(wide, h * k), out = new Uint32Array(image.data.buffer);
  for (let y = 0; y < h; y++) {
    const r = y + y0; if (right[r] < 0) continue; const row = r * W; let to = y * k * wide + (left[r] - x0) * k; const from = to;
    if (k === 1) out.set(px.subarray(row + left[r], row + right[r] + 1), to); else { for (let i = row + left[r], end = row + right[r]; i <= end; i++) { const v = px[i]; for (let n = 0; n < k; n++) out[to++] = v; } for (let n = 1; n < k; n++) out.copyWithin(from + n * wide, from, to); }
  }
  const s = surface(wide, h * k); s.getContext('2d').putImageData(image, 0, 0);
  // Most parts are mostly air, and drawing air costs as much as drawing a hero. So every band of rows knows from where to where it has pixels.
  const runs = []; let full = 0; for (let y = 0; y < h; y += BAND) { let a = w, b = 0; for (let r = y; r < Math.min(h, y + BAND + LAP); r++) { if (right[r + y0] < 0) continue; a = Math.min(a, left[r + y0] - x0); b = Math.max(b, right[r + y0] - x0 + 1); } runs.push(a, b); full += Math.max(0, b - a) * BAND; }
  return { s, x: x0, y: y0 - top, w, h, k, runs, airy: full < w * h * .8 };
}
// A piece of a part, in its own pixels: columns a to b and rows c to d, without the air at its sides.
function piece(g, p, a, b, c, d) {
  if (!p.airy || d - c <= BAND) { const [u, v] = !p.runs || d - c > BAND * 2 ? [0, p.w] : reachOf(p, c, d); a = Math.max(a, u); b = Math.min(b, v); if (b > a) g.drawImage(p.s, a * p.k, c * p.k, (b - a) * p.k, (d - c) * p.k, p.x + a, p.y + c, b - a, d - c); return; }
  for (let y = c; y < d;) { const n = Math.floor(y / BAND), end = Math.min(d, (n + 1) * BAND), last = Math.min(d, end + lap), u = Math.max(a, p.runs[n * 2]), v = Math.min(b, p.runs[n * 2 + 1]); if (v > u) g.drawImage(p.s, u * p.k, y * p.k, (v - u) * p.k, (last - y) * p.k, p.x + u, p.y + y, v - u, last - y); y = end; }
}
function reachOf(p, c, d) { let a = p.w, b = 0; for (let n = Math.floor(c / BAND); n <= Math.min(p.runs.length / 2 - 1, Math.floor((d - .01) / BAND)); n++) { a = Math.min(a, p.runs[n * 2]); b = Math.max(b, p.runs[n * 2 + 1]); } return [a, b]; }
// Lights a whole figure once and hands every part the colors it has in that light. What another part hides gets the same light without the detail.
function shone(parts, order, env, options) {
  if (!env) return; const names = order.filter(n => parts[n]); let x0 = W, x1 = -1, y0 = ROWS, y1 = -1;
  for (const n of names) { const px = parts[n]; for (let y = 0; y < ROWS; y++) { let a = y * W, b = a + W - 1; const s = a, end = b; while (a <= end && px[a] === 0) a++; if (a > end) continue; while (px[b] === 0) b--; if (a - s < x0) x0 = a - s; if (b - s > x1) x1 = b - s; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  // The corner sits on a grid of four, as the grain of the light does. Otherwise wider gloves would move the grain on a shirt.
  if (x1 < 0) return; x0 = Math.max(0, x0 - 3) & -4; x1 = Math.min(W, x1 + 4); y0 = Math.max(0, y0 - 3) & -4; y1 = Math.min(ROWS, y1 + 4);
  const w = x1 - x0, h = y1 - y0, whole = new Uint32Array(w * h), seen = new Uint8Array(w * h); for (const n of names) { const px = parts[n]; for (let y = 0, o = 0; y < h; y++) for (let i = (y + y0) * W + x0, end = i + w; i < end; i++, o++) if (px[i]) whole[o] = px[i]; }
  const lit = relight(whole, w, h, env, options), { amb, key } = env, m = key.power * .55, [r, g, b] = [0, 1, 2].map(i => amb[i] + m * key.color[i]);
  for (const n of names.reverse()) { const px = parts[n]; for (let y = 0, o = 0; y < h; y++) for (let i = (y + y0) * W + x0, end = i + w; i < end; i++, o++) { const v = px[i]; if (!v) continue; if (!seen[o] && lit[o]) { seen[o] = 1; px[i] = lit[o]; } else px[i] = (0xff000000 | Math.min(255, (v >> 16 & 255) * b) << 16 | Math.min(255, (v >> 8 & 255) * g) << 8 | Math.min(255, (v & 255) * r)) >>> 0; } }
}
const free = s => { if (s) s.width = s.height = 0; };
export function scrap(p) { if (!p || p.gone) return; p.gone = true; setTimeout(() => { for (const x of p.all) free(x.s); }, 1000); } // phones copy late, so a canvas is handed back only when that is over
export const bytesOf = p => p ? p.all.reduce((n, x) => n + x.s.width * x.s.height * 4, 0) : 0;

const pool = []; const buffer = () => (pool.pop() ?? new Uint32Array(W * ROWS)).fill(0), back = b => { if (b && pool.length < 14) pool.push(b); };
const SLOTS = ['hat', 'face', 'neck', 'shirt', 'jacket', 'gloves', 'pants', 'shoes', 'back', 'held'];
const isItem = l => l.path.startsWith('items/held/');
// The far end of what is held, where its light and its sparks belong: the middle of its topmost pixels.
function tipOf(px, q) { let sum = 0, n = 0; for (let y = q.y + HEADROOM, end = y + Math.max(6, q.h * .1); y < end; y++) for (let x = q.x; x < q.x + q.w; x++) if (px[Math.floor(y) * W + x]) { sum += x; n++; } return [n ? sum / n : q.x + q.w / 2, q.y + Math.min(14, q.h * .1)]; }
// spec: who and eq. env: the light, or nothing. k: how many pixels for each pixel of the artwork. spin: how many frames the weapon has.
// Takes several small steps, one per `yield`, so that no single frame waits for all of it. Throwing it away halfway costs nothing.
export function* buildHero(compose, read, { who, eq }, { env, k = 1, spin = 1, great = [], colors } = {}) {
  const parts = {}, tags = great.length ? {} : null; for (const n of PUPPET) { parts[n] = buffer(); if (tags) tags[n] = new Uint8Array(W * ROWS); }
  compose.split(who, eq, read, HEADROOM, parts, tags, SLOTS); yield;
  const held = eq.held ? Array.from({ length: spin }, (_, frame) => compose(who, eq, read, { frame, pick: l => l.slot === 'held' && isItem(l), room: HEADROOM, into: buffer() })) : [], fist = eq.held ? compose(who, eq, read, { pick: l => l.slot === 'held' && !isItem(l), room: HEADROOM, into: buffer() }) : null, sheens = tags && Object.fromEntries(PUPPET.map(n => [n, great.map(([slot, rarity]) => [tags[n], SLOTS.indexOf(slot) + 1, rarity])])); if (eq.held) yield;
  shone({ ...parts, held0: held[0], ...(fist ? { fist } : {}) }, [...PUPPET, 'held0', 'fist'], env, { far: 14, through: SOFT.test(eq.back ?? '') || WINGS.test(eq.back ?? '') ? .12 : 0 });
  for (const h of held.slice(1)) { yield; shone({ h }, ['h'], env, { far: 14 }); } yield;
  const p = { joints: jointsOf(who), back: backOf(eq.back), free: armsFree(eq), all: [], sheen: null, blinks: !UNBLINKING.includes(who.eyes), head: null, lids: undefined, k };
  const add = x => { if (x) p.all.push(x); return x; };
  for (const n of PUPPET) { p[n] = add(cut(parts[n], k)); if (p[n]) yield; } p.held = []; for (const h of held) { p.held.push(add(cut(h, k))); yield; }
  if (p.held.length && !p.held[0]) p.held = []; p.fist = fist && add(cut(fist, k)); p.tip = held[0] && p.held[0] ? tipOf(held[0], p.held[0]) : null;
  if (tags) { // which pixels catch the light, part by part. The pictures of it are made in quiet moments, see polish()
    p.dull = []; const lists = Object.entries(sheens); if (great.some(([slot]) => slot === 'held') && held[0]) lists.push(['held', [[null, 0, great.find(([slot]) => slot === 'held')[1]]]]);
    for (const [n, rows] of lists) for (const [tag, no, rarity] of rows) { const m = p[n] || n === 'held' ? maskOf(n === 'held' ? held[0] : parts[n], tag, no) : null; if (m) p.dull.push([n, m, colors[rarity]]); }
  }
  p.grounded = !!p.held[0] && p.held[0].y + p.held[0].h > 570; for (const b of [...Object.values(parts), ...held, fist]) back(b); return p;
}
// The same head with closed eyes: only the pixels that differ.
export function buildLids(compose, read, { who, eq }, { env, k = 1 }) {
  const HEAD = ['head', 'nose', 'eyes', 'mouth', 'marks', 'makeup', 'paint', 'detail', 'beard', 'teeth', 'brows', 'hair', 'ears', 'horns', 'face', 'hat'], pick = l => HEAD.includes(l.slot) && !l.path.endsWith('.behind.png'), rows = [HEADROOM + 60, HEADROOM + 260];
  const open = compose(who, eq, read, { pick, room: HEADROOM, rows, into: buffer() }), shut = compose({ ...who, eyes: 'closed' }, eq, read, { pick, room: HEADROOM, rows, into: buffer() }), keep = new Uint8Array(open.length); let any = 0;
  for (let i = rows[0] * W; i < rows[1] * W; i++) if (open[i] !== shut[i] && shut[i]) { keep[i] = 1; any++; }
  shone({ shut }, ['shut'], env, { far: 14 }); const x = any ? cut(shut, k, HEADROOM, keep) : null; back(open); back(shut); return x;
}
// Every step of the band of light that crosses a Legendary thing: one small picture each, made once.
export const SHEEN_STEPS = 24;
function maskOf(px, tag, no) {
  let x0 = W, y0 = ROWS, x1 = -1, y1 = -1, any = 0; for (let y = 0, i = 0; y < ROWS; y++) for (let x = 0; x < W; x++, i++) if (px[i] && (!tag || tag[i] === no)) { any++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (any < 60) return null; const w = x1 - x0 + 1, h = y1 - y0 + 1, on = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0, i = (y + y0) * W + x0; x < w; x++, i++) if (px[i] && (!tag || tag[i] === no)) on[y * w + x] = 1; return { on, w, h, x: x0, y: y0 };
}
// Makes the next few of those pictures. True when there is nothing left to make.
export function polish(p) {
  if (!p.dull) return true; const [n, m, colors] = p.dull[0] ?? []; if (!n) { p.dull = null; return true; }
  const u = 4, wide = 28, tone = colors.map(c => (255 << 24 | parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0), list = m.list ??= [], step = m.step ?? 0; m.step = step + 3;
  for (let s = step; s < Math.min(SHEEN_STEPS, step + 3); s++) {
    const at = (s + .5) / SHEEN_STEPS * (W + ROWS), hits = []; let x0 = 1e4, y0 = 1e4, x1 = -1, y1 = -1;
    for (let y = 0; y < m.h; y++) { const row = Math.floor((y + m.y) / u) * u; for (let i = 0; i < tone.length; i++) { const from = Math.round((at - row - i * 30) / u) * u - m.x; for (let x = Math.max(0, from), end = Math.min(m.w, from + wide); x < end; x++) if (m.on[y * m.w + x]) { hits.push(x, y, tone[i]); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } } }
    if (!hits.length) continue; const w = x1 - x0 + 1, h = y1 - y0 + 1, image = new ImageData(w, h), out = new Uint32Array(image.data.buffer); for (let i = 0; i < hits.length; i += 3) out[(hits[i + 1] - y0) * w + hits[i] - x0] = hits[i + 2];
    const c = surface(w, h); c.getContext('2d').putImageData(image, 0, 0); const q = { s: c, x: m.x + x0, y: m.y + y0 - HEADROOM, w, h, k: 1, step: s }; list.push(q); p.all.push(q);
  }
  if (m.step >= SHEEN_STEPS) { p.dull.shift(); (p.ready ??= {}); (p.ready[n] ??= []).push(list); if (!p.dull.length) { p.sheen = p.ready; p.dull = null; return true; } } return false;
}

// ---- moving them. A matrix is [a, b, c, d, e, f], as a canvas takes it.
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const at = (x, y, turn = 0, dx = 0, dy = 0, sx = 1, sy = 1) => { const c = Math.cos(turn), s = Math.sin(turn), a = c * sx, b = s * sx, cc = -s * sy, d = c * sy; return [a, b, cc, d, x + dx - a * x - cc * y, y + dy - b * x - d * y]; }; // turn and stretch about a point, then move
const use = (g, m) => g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
const put = (g, m, p) => { if (!p) return; use(g, m); piece(g, p, 0, p.w, 0, p.h); };
// Rows y0 to y1 of a part. It reaches a few pixels further down, over what is already there, so no gap can open between two slices.
function slice(g, m, p, y0, y1, over = lap) {
  const a = Math.max(0, y0 - p.y), b = Math.min(p.h, y1 - p.y + over); if (b <= a || y1 <= p.y) return; use(g, m); piece(g, p, 0, p.w, a, b);
}
// Everything between two heights, carried from where it was drawn to where its upper and lower edge are now: { x, y } each, and a width.
const span = (y0, y1, up, down, wide = 1) => { const sy = (y1 + down.y - y0 - up.y) / (y1 - y0), shear = (down.x - up.x) / (y1 - y0); return [wide, 0, shear, sy, MID - MID * wide + up.x - shear * y0, y0 + up.y - sy * y0]; };
const mixAt = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

const ANKLE = 562;
// Where the item is in a pose, in the hero's own coordinates. The arc of a swing asks for a few moments ago.
export function weaponAt(p, o) {
  const J = p.joints, e = [2 * MID - J.elbow[0], J.elbow[1]], sh = [1, 0, 0, 1, o.sway + o.lean, (o.crouch - o.chest) * .75 + o.crouch * .25];
  let m = mul(sh, at(J.armR[0], J.armR[1], o.R)); for (let i = 1; i <= 4; i++) m = mul(m, at(e[0], e[1] - 12 + 24 * i / 5, o.ER / 4)); return mul(m, at(J.grip[0], J.grip[1], o.W));
}
export function drawHero(g, base, p, o, { frame = 0, sheen = -1, before, simple = false } = {}) {
  lapFor(base);
  const J = p.joints, on = m => mul(base, m), hip = { x: o.sway, y: o.crouch }, bust = { x: o.sway + o.lean * .6, y: o.crouch - o.chest }, high = { x: o.sway + o.lean, y: bust.y }, foot = { x: 0, y: 0 };
  const top = J.neck - 14, atY = y => y >= ANKLE ? foot : y >= J.waist ? mixAt(hip, foot, (y - J.waist) / (ANKLE - J.waist)) : y >= J.chest ? mixAt(bust, hip, (y - J.chest) / (J.waist - J.chest)) : mixAt(high, bust, Math.max(0, (y - top) / (J.chest - top)));
  const ribs = on(span(top, J.chest, high, bust)), sh = on([1, 0, 0, 1, high.x, high.y * .75 + o.crouch * .25]); // shoulders rise less than the chest does
  // the parts of the trunk, from the feet up. Every one starts where the one below it ends
  const mid = (J.waist + J.chest) / 2, belly = atY(mid), waves = [[ANKLE, H, base], [J.waist, ANKLE, on(span(J.waist, ANKLE, hip, foot))], [mid, J.waist, on(span(mid, J.waist, belly, hip, 1 + o.wide * .35))], [J.chest, mid, on(span(J.chest, mid, bust, belly, 1 + o.wide * .8))], [-HEADROOM, J.chest, on(span(top, J.chest, high, bust, 1 + o.wide))]];
  const trunk = q => { for (const [a, b, m] of waves) slice(g, m, q, a, b); };
  // arms: the upper arm turns at the shoulder, the lower arm at the elbow, and the bend between them is spread over a few slices
  const limb = (side, turn, bend) => { const s = side < 0 ? J.armL : J.armR, e = side < 0 ? J.elbow : [2 * MID - J.elbow[0], J.elbow[1]], n = simple ? 1 : 4, list = [[-HEADROOM, e[1] - 12, mul(sh, at(s[0], s[1], turn))]]; for (let i = 1; i <= n; i++) { const y = e[1] - 12 + 24 * i / (n + 1); list.push([list.at(-1)[1], i === n ? H : y + 12 / (n + 1), mul(list.at(-1)[2], at(e[0], y, bend / n))]); } list.over = 1 + Math.min(9, Math.abs(bend) / n * 55); return list; };
  const left = limb(-1, o.L, o.EL), right = limb(1, o.R, o.ER), arm = list => q => { for (let i = list.length - 1; i >= 0; i--) slice(g, list[i][2], q, list[i][0], list[i][1], list.over); };
  const skull = on(at(MID, J.neck, o.tilt, high.x + o.hx, high.y + o.hy)), hand = right.at(-1)[2], weapon = mul(hand, at(J.grip[0], J.grip[1], o.W)), fist = mul(hand, at(J.grip[0], J.grip[1] - 6, Math.max(-.5, Math.min(.5, o.W * .5)))); // the wrist gives half the way, the handle turns the rest of it inside the fist
  const mane = mul(skull, [1, 0, o.mane / 160, 1, -o.mane / 160 * J.crown, 0]);
  const cloak = q => { // a cape hangs from the shoulders: the lower, the later it follows and the wider it swings
    const y0 = q.y, y1 = q.y + q.h, n = simple ? 4 : 10, off = y => { const k = Math.max(0, (y - J.armL[1]) / (y1 - J.armL[1])); return { x: high.x * (1 - k) + (Math.sin(o.flow - k * 2.2) * 5.5 + Math.sin(o.flow * .43 - k * 1.4) * 3) * k * k * o.cape, y: high.y * (1 - k) + Math.sin(o.flow * .9 - k * 2.6) * 1.1 * k * o.cape }; };
    for (let i = n - 1; i >= 0; i--) { const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n; slice(g, on(span(a, b, off(a), off(b), 1 + Math.sin(o.flow * .8 - i / n * 3) * .012 * i / n * o.cape)), q, a, b); }
  };
  const wings = q => { for (const s of [-1, 1]) { const f = o.wing, m = mul(sh, at(MID + s * 26, J.armL[1] + 8, -s * (f - .4) * .1, 0, 0, 1 - f * .1, 1 + (f - .5) * .03)); use(g, m); const half = Math.max(0, Math.min(q.w, MID - q.x)); if (s < 0 && half) piece(g, q, 0, half, 0, q.h); if (s > 0 && half < q.w) piece(g, q, half, q.w, 0, q.h); } };
  const tail = q => { // from the hips outwards, bending more toward the tip
    const n = simple ? 3 : 8, inner = MID, far = Math.max(Math.abs(q.x - inner), Math.abs(q.x + q.w - inner)), side = Math.abs(q.x - inner) > Math.abs(q.x + q.w - inner) ? -1 : 1, hipAt = mixAt(hip, foot, .1); let m = on([1, 0, 0, 1, hipAt.x, hipAt.y]);
    for (let i = 0; i < n; i++) { const a = 24 + (far - 24) * i / n, b = 24 + (far - 24) * (i + 1) / n, x0 = side < 0 ? inner - b : inner + a - (i ? 1 : 60), x1 = side < 0 ? inner - a + (i ? 1 : 60) : inner + b; m = mul(m, at(inner + side * a, J.waist + 30, o.tail * .028 * (i + 1) / n * 2)); const u = Math.max(0, x0 - q.x), v = Math.min(q.w, x1 - q.x); if (v > u) { use(g, m); piece(g, q, u, v, 0, q.h); } }
  };
  const how = { back: p.back === 'wings' ? wings : p.back === 'cape' ? cloak : q => put(g, ribs, q), mane: q => put(g, mane, q), tail, torso: trunk, armL: arm(left), armR: arm(right), cap: q => put(g, sh, q), over: trunk, head: q => put(g, skull, q), held: q => put(g, weapon, q) };
  for (const n of PUPPET) if (p[n]) { how[n](p[n]); if (n === 'head' && p.lids && o.lid > .04) { const q = p.lids, h = Math.max(1, q.h * o.lid); use(g, skull); g.drawImage(q.s, 0, 0, q.s.width, h * q.k, q.x, q.y, q.w, h); } }
  const w = p.held[frame % p.held.length];
  const wield = () => { if (!w) return; before?.(); put(g, weapon, w); };
  if (sheen >= 0 && p.sheen) { g.globalAlpha = .42; g.globalCompositeOperation = 'lighter'; for (const [n, sets] of Object.entries(p.sheen)) if (n !== 'held') for (const s of sets) { const q = s.find(x => x.step === sheen); if (q) how[n](q); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  return () => { wield(); const last = () => put(g, fist, p.fist); if (!(sheen >= 0 && p.sheen?.held)) last(); if (sheen >= 0 && p.sheen?.held) { g.globalAlpha = .42; g.globalCompositeOperation = 'lighter'; for (const s of p.sheen.held) { const q = s.find(x => x.step === sheen); if (q) how.held(q); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; last(); } };
}

// ---- pets
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
export const petFiles = id => PETRIG[id]?.parts ? [`items/pet/${id}.parts.png`] : [];
export function buildPet(compose, read, { who, eq }, { env, k = 1 } = {}) {
  const id = eq.pet, rig = PETRIG[id] ?? { eyes: [], limbs: [] }, main = `items/pet/${id}.png`, J = jointsOf(who), DX = MID - WIDE / 2 + J.beside, file = rig.parts && read(petFiles(id)[0]);
  const draw = (path, frame = 0) => compose(who, eq, read, { frame, pick: l => l.path === main, swap: () => path, room: HEADROOM, into: buffer() }), gear = compose(who, eq, read, { pick: l => l.slot === 'pet' && l.path !== main, room: HEADROOM, into: buffer() });
  const parts = {}, order = [], limbs = [], whole = draw(main); if (!whole.some(Boolean)) { back(whole); back(gear); return null; }
  const add = (name, px, limb) => { parts[name] = px; order.push(name); if (limb) limbs.push({ ...limb, name }); };
  let body = whole; const fronts = [], idx = (x, y) => (y + HEADROOM) * W + x + DX;
  if (file) {
    const cell = n => draw(petFiles(id)[0], n); add('base', cell(0)); body = cell(3);
    rig.limbs.forEach((l, i) => { const px = cell(l.cell), m = DX + mid(id); if (l.side) for (let y = 0; y < ROWS; y++) l.side < 0 ? px.fill(0, y * W + m, y * W + W) : px.fill(0, y * W, y * W + m); add('limb' + i, px, l); });
    back(whole);
  } else if (!rig.parts) rig.limbs.forEach((l, i) => {
    if (!l.area) return; const px = buffer();
    for (let y = 340; y < H; y++) for (let x = 320; x < WIDE; x++) { const n = idx(x, y), v = body[n]; if (!v || !inside(l.area, x + .5, y + .5) || (l.only && !l.only(v))) continue; px[n] = v; if (Math.hypot(x - l.at[0], y - l.at[1]) > l.root) body[n] = l.front ? (l.under && Math.abs(x - 430) < 52 ? l.under : 0) : 0; }
    if (l.front) fronts.push(['limb' + i, px, l]); else add('limb' + i, px, l);
  });
  if (rig.limbs.some(l => l.is === 'lid')) { // the upper teeth belong to the lid, and there is a mouth behind them
    const l = rig.limbs.find(x => x.is === 'lid'), px = buffer(), bone = v => (v & 255) > 150 && (v >> 8 & 255) > 140 && (v >> 16 & 255) > 110, mouth = 0xff3a1e7c, y1 = l.at[1] + 21, tooth = (x, y) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const v = body[idx(x + a, y + b)]; if (v && bone(v) && y + b >= l.at[1] - 1 && y + b < y1) return true; } return false; };
    const take = []; for (let y = 340; y < y1; y++) for (let x = 320; x < WIDE; x++) { const v = body[idx(x, y)]; if (v && (y < l.at[1] || (x > 370 && x < 488 && tooth(x, y)))) take.push([idx(x, y), v, y]); }
    for (const [n, v, y] of take) { px[n] = v; body[n] = y < l.at[1] ? 0 : mouth; } for (let x = 366; x < 494; x++) for (let y = l.at[1] - 26; y < l.at[1]; y++) body[idx(x, y)] = x < 369 || x > 490 ? 0xff38162a : mouth; fronts.push(['lid', px, l]);
  }
  add('body', body); for (const f of fronts) add(...f);
  const wear = PETS[id] ? gear : null; order.push('gear'); parts.gear = wear;
  // lids: they cover the whole eye with its outline, in the ordinary color of the face around it, and close with a curved line of lashes
  const face = fronts.find(f => f[0] === 'lid')?.[1] ?? body, around = [], off = ([x, y, a, b], c, r) => ((c - x) / a) ** 2 + ((r - y) / b) ** 2, light = v => (v & 255) * .3 + (v >> 8 & 255) * .59 + (v >> 16 & 255) * .11;
  for (const eye of rig.eyes) { const [x, y, a, b] = eye; for (let r = Math.floor(y - b * 1.7); r <= y + b * .5; r++) for (let c = Math.floor(x - a * 1.7); c <= x + a * 1.7; c++) { const v = face[idx(c, r)], d = off(eye, c, r); if (d > 1.7 && d < 2.8 && v && !rig.eyes.some(e => off(e, c, r) < 1.7)) around.push(v); } }
  const skin = around.sort((p, q) => light(p) - light(q))[Math.floor(around.length * .62)] ?? 0xff888888;
  const lids = rig.eyes.map(eye => { const [x, y, a, b] = eye, px = buffer(), far = 1 + 5 / Math.min(a, b), thick = Math.max(1.5, a * .13); for (let r = Math.ceil(y - b * far); r <= y + b * far; r++) for (let c = Math.ceil(x - a * far); c <= x + a * far; c++) { const u = (c - x) / a, n = idx(c, r); if (off(eye, c, r) > far * far * .92 || !face[n] || gear[n]) continue; px[n] = Math.abs(u) <= 1 && Math.abs(r - y - b * (.42 - .55 * u * u)) <= thick ? 0xff38162a : skin; } return px; });
  shone({ ...parts }, order, env, { far: 14 }); lids.forEach(px => env && shone({ px }, ['px'], env, { far: 14 }));
  const p = { id, dx: DX, limbs, order, all: [], floor: 596, k, neck: PETS[id]?.neck[1] ?? 520, x: (PETS[id]?.top[0] ?? 412) + DX, parts: {}, lids: [], split: rig.limbs.find(l => l.is === 'lid')?.at[1] };
  for (const n of order) { const q = parts[n] && cut(parts[n], k); if (q) { p.parts[n] = q; p.all.push(q); } back(parts[n]); }
  for (const px of lids) { const q = cut(px, k); if (q) { p.lids.push(q); p.all.push(q); } back(px); } return p;
}
const mid = id => PETS[id]?.top[0] ?? 420;
const UNIT = 2; // one step of a move is two pixels of the artwork
// pose: [up, side, head, squash, lift, flip, roll] from ui/petmoves.js
export function drawPet(g, base, p, t, pose, { busy = false, lid = 0, simple = false, calm = false } = {}) {
  lapFor(base);
  let [up, side, head, squash, lift, flip, roll] = pose; const b = calm ? 0 : petBreath(p.id, t), limb = calm ? { tail: 0, tip: 0, wing: 0 } : petLimbs(p.id, t, pose, busy), mimic = p.split;
  squash += (1 - b) * .35; const sy = 1 - squash * .025, sx = 1 + squash * .014, face = 1 - 2 * Math.min(1, Math.max(0, flip)), turned = (face < 0 ? -1 : 1) * (.66 + .34 * Math.abs(face)); // it turns like an animal and not like a card: quickly, and never thin
  // turning over happens around the middle of the body, and the body is lifted so that it rolls on the floor and not through it
  const rad = roll * Math.PI / 180, tall = p.floor - (PETS[p.id]?.top[1] ?? 430), heart = p.floor - tall * .42, all = mul(base, mul(at(p.x, heart, rad, side * UNIT, -up * UNIT - (1 - Math.cos(rad)) * tall * .1), at(p.x, p.floor, 0, 0, 0, sx * turned, sy)));
  const hx = head * UNIT, hy = -lift * UNIT - b * 1.1, n = simple ? 3 : 7, y0 = p.neck + 16, y1 = p.neck - 22, turn = head * .012; // the neck: where the head's own movement begins and where all of it is there
  const headM = mul(all, at(p.x, p.neck, turn, hx, hy)), curveAt = k => { const s = k * k * (3 - 2 * k), a = turn * s, y = y0 + (y1 - y0) * k; return { x: hx * s, y: hy * s, a, at: y }; };
  const whole = q => {
    if (mimic) return put(g, all, q);
    slice(g, all, q, y0, H); let low = curveAt(0);
    for (let i = 1; i <= n; i++) { const c = curveAt(i / n), m = mul(all, mul(span(c.at, low.at, c, low), at(p.x, p.neck, (c.a + low.a) / 2))); slice(g, m, q, c.at, low.at); low = c; } slice(g, headM, q, -HEADROOM, y1);
  };
  const hinge = mimic && mul(all, at(p.x - 62, mimic, -Math.max(0, lift) * .018 + turn * .4, hx * .4, -Math.max(0, lift) * UNIT * 1.5 - b * 1.2)); // the lid of a chest opens on its hinge
  const DEG = Math.PI / 180;
  for (const name of p.order) {
    const q = p.parts[name]; if (!q) continue; const l = p.limbs.find(x => x.name === name);
    if (name === 'body') whole(q); else if (name === 'base') put(g, base, q); else if (name === 'lid') put(g, hinge, q); else if (name === 'gear') mimic ? put(g, q.y < mimic ? hinge : all, q) : whole(q);
    else if (l.is === 'wing') { const [x, y] = [l.at[0] + p.dx, l.at[1]], v = l.fan ? limb.tail : limb.wing, a = v > 0 ? l.by[0] * v : l.by[1] * -v; put(g, mul(all, at(x, y, a * DEG, hx * .3, hy * .4, 1 - Math.abs(v) * .07, 1)), q); }
    else if (l.is === 'tail') tail(g, mul(all, [1, 0, 0, 1, 0, 0]), q, l.at[0] + p.dx, l.at[1], limb.tail * l.by, limb.tip * l.by, simple ? 4 : 12);
  }
  if (lid > .05) for (const q of p.lids) { const h = Math.max(1, q.h * lid); use(g, mimic ? hinge : headM); g.drawImage(q.s, 0, 0, q.s.width, h * q.k, q.x, q.y, q.w, h); }
  return { x: p.x + side * UNIT, floor: p.floor, up };
}
// A tail stands up from its joint. It bends a little more at every slice on the way to the tip, and the tip comes later than the root.
function tail(g, m, q, x, y, root, tip, n) {
  const far = Math.max(1, y - q.y), low = q.y + q.h; let from = Math.min(low, y + 4), acc = m; const total = (root * .45 + tip * .55) / far;
  const bend = i => { const k = (i + .5) / n; return (root * (1 - k) + tip * k) / far * 1.9 / n * (k * 1.2 + .4); }, list = [[from, low + 1, mul(m, at(x, y, total * .5))]]; acc = list[0][2];
  for (let i = 0; i < n; i++) { const to = from - (from - q.y) / (n - i); const cx = center(q, (from + to) / 2, x); acc = mul(acc, at(cx, from, bend(i))); list.push([to, from, acc]); from = to; }
  for (const [a, b, mm] of list) slice(g, mm, q, a, b);
}
// The middle of a part at some height, read once from its own pixels.
const middles = new WeakMap();
function center(q, y, x) { let c = middles.get(q); if (!c) middles.set(q, c = new Map()); const r = Math.max(0, Math.min(q.h - 1, Math.round(y - q.y))); if (c.has(r)) return c.get(r); c.set(r, x + (q.x + q.w / 2 - x) * Math.min(1, Math.max(0, (q.h - r) / q.h))); return c.get(r); }
