// The big moments, each with a little pixel scene of its own: a hero level, a stat milestone, a finished set, a new or better room,
// a legendary find and a mythic one. (A finished path tier has its medal in climb.js.) They are over in about two seconds, lie over
// the page without ever taking a tap, and stand still as one picture when motion is reduced.
import { $, esc, still } from './dom.js';
import { C, GOLD, INK, N, S, SHIELD, TAU, art, back, circle, dip, hash, mix, number, out, part, px, ramp, rays, ring, spark } from './brush.js';
import { MILESTONES } from './milestones.js';

const STEPS = 30, STEP = 75;

const SCENES = {
  // A beam from the ground, a turning ring of runes, and the shield with the new level coming down through it.
  level(t, o) {
    const b = out(part(t, 0, .25)), fade = 1 - part(t, .8, 1), w = 30 * b * fade; for (let y = 4; y < 128; y += 1) { const half = w * (.55 + y / 290); for (let x = Math.round(72 - half); x < 72 + half; x++) if ((x + y) % 2 || Math.abs(x - 72) < half * .4) px(x, y, 1, 1, Math.abs(x - 72) < half * .4 ? '#7a5a4c' : '#5a3f5c'); }
    for (let i = 0; i < 22; i++) { const k = (hash(i) + t * 1.6) % 1; px(72 + (hash(i + 40) - .5) * 60 * b, 126 - k * 112, 1 + i % 2, 3 + i % 3, i % 3 ? GOLD[2] : GOLD[3]); }
    const r = 24 + 26 * out(part(t, .1, .5)); circle(r + 7, GOLD[1], 1, 1); circle(r + 8, GOLD[0], 1, 1); circle(r - 7, GOLD[1], 4, 1, t * 3); ring(r, 12, t * 1.4 - 1, t > .5 ? GOLD[3] : GOLD[2], 1, 2, out(part(t, .1, .5)));
    const y = -40 + 78 * back(part(t, .12, .45)), k = 3; art(SHIELD, 72 - 25, y, { k: INK, d: GOLD[2], s: GOLD[1], b: '#3b62cc', h: '#a9cbff' }, k); if (t > .3) number(o.level ?? '', 72, y + 14, String(o.level).length > 2 ? 3 : 4, '#fff6d8');
    if (t > .45 && t < .62) rays(30, 30 + 40 * part(t, .45, .6), 12, 0, [GOLD[3], GOLD[2]], .06);
  },
  // Every stat has a scene of its own, with the new number on a plaque under it.
  stat(t, o) { (MILESTONES[o.cat] ?? MILESTONES.home)(t, ramp(o.color)); const k = back(part(t, .42, .6)); if (k > 0) { const w = 17 * k, c = ramp(o.color); px(72 - w - 1, 116, w * 2 + 2, 24, INK); px(72 - w, 117, w * 2, 22, c[0]); px(72 - w, 117, w * 2, 2, GOLD[2]); px(72 - w, 137, w * 2, 2, GOLD[1]); if (k > .8) number(o.level ?? '', 72, 120, String(o.level).length > 2 ? 2 : 3, '#fff6d8'); } },
  // Six lights, one for each piece, circle in and close a wreath. A banner unrolls under it.
  set(t, o) {
    const c = ramp(o.color), n = o.pieces ?? 6, close = out(part(t, 0, .5)), done = part(t, .46, .62);
    for (let i = 0; i < 26 * done; i++) { const s = i % 2 ? 1 : -1, k = (i >> 1) / 13, a = Math.PI / 2 + s * (.25 + k * 2.35), x = 72 + C(a) * 40, y = 60 + S(a) * 38; const lx = i % 4 < 2 ? 4 : -4; px(x - 4 + lx / 2, y - 3, 8, 6, INK); px(x - 3 + lx / 2, y - 4, 6, 8, INK); px(x - 3 + lx / 2, y - 2, 6, 4, i % 4 < 2 ? c[2] : c[1]); px(x - 2 + lx / 2, y - 3, 4, 6, i % 4 < 2 ? c[2] : c[1]); px(x - 2 + lx / 2, y - 2, 2, 2, c[3]); }
    for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2 + (1 - close) * 5, r = 40 + (1 - close) * 34; for (let j = 1; j < 7; j++) { const q = a + j * .09 * (1 - close); px(72 + C(q) * r, 60 + S(q) * r, 2, 2, c[j < 3 ? 2 : 1]); } spark(72 + C(a) * r, 60 + S(a) * r, 3, c[3]); }
    if (done > 0) { const w = 40 * out(done); px(72 - w - 1, 101, w * 2 + 2, 15, INK); px(72 - w, 102, w * 2, 13, c[1]); px(72 - w, 103, w * 2, 2, c[2]); px(72 - w, 112, w * 2, 1, c[0]); for (const s of [-1, 1]) { const x = 72 + s * w; px(s < 0 ? x - 9 : x, 105, 9, 14, INK); px(s < 0 ? x - 8 : x + 1, 106, 7, 12, c[0]); } for (let i = 0; i < n; i++) if (done > i / n) spark(72 + (i - (n - 1) / 2) * 11, 108, 2, '#fff6d8'); }
    if (done > .2) { const y = 60 - 3 * S(t * 12); rays(15, 30, 10, t * 1.2, [c[3], c[2]], .1); art(['....k....', '...kgk...', '...kgk...', 'kkkgggkkk', 'kggghggk.', '.kggggk..', '.kggggk..', 'kggkkggk.', 'kgk..kgk.', 'kk....kk.'], 72 - 13, y - 15, { k: INK, g: GOLD[2], h: GOLD[3] }, 3); }
  },
  // Stones fall into place one course at a time, dust puffs out, and a flag goes up. Better rooms make a taller tower.
  room(t, o) {
    const tall = 3 + (o.stage ?? 1), stone = ['#565f8a', '#6d779f', '#828db4', '#454d75'], base = 112; px(26, base, 92, 3, INK); px(28, base + 1, 88, 2, '#3f6b46');
    for (let r = 0; r < tall; r++) for (let i = 0; i < 5; i++) { const k = part(t, .02 + (r * 5 + i) * .55 / (tall * 5), .02 + (r * 5 + i) * .55 / (tall * 5) + .13); if (!k) continue; const x = 42 + i * 12 + (r % 2 ? -4 : 2), y = base - 11 - r * 11 - (1 - k * k) * 60, door = r < 2 && i === 2; px(x, y, 13, 12, INK); px(x + 1, y + 1, 11, 10, door ? '#5b341f' : stone[(r * 3 + i * 2) % 3]); px(x + 1, y + 1, 11, 2, door ? '#8a5430' : '#a7b1d2'); px(x + 1, y + 9, 11, 2, door ? '#3d2114' : stone[3]); if (door && !r) px(x + 8, y + 5, 2, 2, GOLD[2]); if (r === 2 && i === 2 && t > .7) { px(x + 3, y + 2, 7, 8, INK); px(x + 4, y + 3, 5, 6, (Math.floor(t * 30) % 3) ? '#ffd45e' : '#ffb93a'); } }
    const top = base - tall * 11, m = part(t, .58, .7); if (m) for (let i = 0; i < 4; i++) { const y = top - 8 - (1 - m) * 30; px(38 + i * 19, y, 11, 9, INK); px(39 + i * 19, y + 1, 9, 7, stone[1]); px(39 + i * 19, y + 1, 9, 2, '#a7b1d2'); }
    const f = out(part(t, .68, .84)); if (f) { const y = top - 8 - 30 * f; px(71, y, 3, 30 * f + 2, INK); px(72, y, 1, 30 * f, GOLD[2]); for (let i = 0; i < 24; i++) { const w = Math.round(S(i * .5 - t * 26) * 1.6), h = 13 - Math.floor(i / 3.4); px(74 + i, y + 1 + w, 1, h + 1, INK); px(74 + i, y + 2 + w, 1, Math.max(1, h - 1), i % 8 < 2 ? GOLD[2] : '#d84648'); } }
    for (let i = 0; i < 22; i++) { const k = (t * 1.9 + hash(i)) % 1; if (t < .74) { const s = i % 2 ? 1 : -1, x = 72 + s * (34 + k * 32 * hash(i + 5)), y = base - 1 - k * 10 * hash(i + 8), z = Math.round(4 * (1 - k)); if (z) px(x, y, z, z, i % 3 ? '#a79ab8' : '#d3c8dc'); } else spark(26 + hash(i) * 92, 14 + hash(i + 3) * 60, 1 + 2 * Math.max(0, S(t * 22 + i)), i % 3 ? GOLD[2] : GOLD[3]); }
  },
  // A sunburst, and a chest that has been waiting for this.
  legendary(t, o) {
    const open = part(t, .28, .4), f = back(part(t, 0, .22)); if (open) rays(12, 12 + 58 * out(part(t, .3, .55)), 14, t * 1.1, ['#ff9a3a', '#ffcb4e'], .13);
    const y = 74 + (1 - f) * 70 + (t > .2 && t < .28 ? S(t * 300) : 0); if (open) { for (let i = 0; i < 30; i++) { const k = part(t, .3 + hash(i) * .2, .75 + hash(i) * .25); if (!k || k >= 1) continue; const dx = (hash(i + 7) - .5) * 116 * k, h = S(k * Math.PI) * (40 + hash(i + 2) * 32); spark(72 + dx, y + 6 - h + k * 26, 1 + i % 3, ['#ffcb4e', '#fff0b0', '#ff9a3a'][i % 3]); } }
    const box = (Y, h, lid) => { px(46, Y, 52, h, INK); px(48, Y + 2, 48, h - 4, '#7a4324'); px(48, Y + 2, 48, 3, '#a8683a'); for (const x of [50, 88]) { px(x, Y + 1, 6, h - 2, GOLD[1]); px(x + 1, Y + 1, 2, h - 2, GOLD[3]); } px(48, Y + h - 4, 48, 2, lid ? GOLD[2] : '#4d2627'); };
    if (open) { px(48, y - 4, 48, 10, '#fff0b0'); px(52, y - 8 * open, 40, 8, '#ffe07a'); } box(y + 4, 28, false); box(y - 12 - 16 * out(open), 16, true); px(67, y + 2, 11, 12, INK); px(68, y + 3, 9, 10, GOLD[2]); px(71, y + 6, 3, 5, INK);
    if (t > .45) { const Y = 44 - 5 * S(t * 9); art(['....k....', '...kwk...', '...kgk...', 'kkkkggkkkk', 'kwggggggk.', '.kwggggk..', '..kggggk..', '.kggkkggk.', '.kgk..kgk.', '.kk....kk.'], 57, Y - 14, { k: INK, g: '#ffb03a', w: '#fff6d8' }, 3); }
  },
  // Ribbons of every color, two counter-turning rings of runes, and a crystal eye that opens in the middle.
  mythic(t, o) {
    const HUES = ['#ff6fae', '#ffb04e', '#ffe27a', '#7fe8a0', '#6fd8ff', '#b58bff'], a = out(part(t, 0, .3)), fade = 1 - part(t, .88, 1);
    for (let j = 0; j < 6; j++) for (let x = 0; x < N * a; x++) { const X = j % 2 ? x : N - 1 - x, y = 62 + S(X * .055 + t * 7 + j * .5) * 26 + (j - 2.5) * 7, h = 6 * fade; for (let k = 0; k < h; k++) if ((X + k + j) % 2) px(X, y + k, 1, 1, HUES[j]); }
    const r = 58 - 12 * out(part(t, .1, .5)), show = part(t, .1, .45); ring(r, 14, t * 2, '#fff3cf', 1, 2, show); ring(r - 17, 8, -t * 2.6, HUES[Math.floor(t * 18) % 6], 1, 1, show); circle(r + 7, '#fff3cf', 3, 1, t * 2); circle(r - 8, '#e9d7ff', 2, 1, -t);
    const o2 = back(part(t, .34, .56)); if (o2 > 0) { const h = 22 * o2, w = 17 * o2; for (let y = -h; y <= h; y++) { const W = w * (1 - Math.abs(y) / h); for (let x = -Math.round(W) - 1; x <= W + 1; x++) { const edge = Math.abs(x) > W - .5, z = Math.floor((Math.atan2(y, x) / TAU + 1 + t * .5) * 12) % 6; px(72 + x, 66 + y, 1, 1, edge ? INK : Math.abs(x) + Math.abs(y) < 7 * o2 ? '#fffaf0' : y < 0 && x < 0 ? mix(HUES[z], '#ffffff', .55) : HUES[z]); } } }
    if (t > .5) for (let i = 0; i < 16; i++) { const b = S(t * 24 + i * 1.7); if (b > 0) spark(10 + hash(i) * 124, 8 + hash(i + 20) * 112, 1 + b * 3, HUES[i % 6]); }
  },
};
// The scene of one stat alone, for the card of a finished tier. Stops by itself.
export function milestone(c, cat, color) {
  c.width = c.height = N; const pen = c.getContext('2d'), draw = i => { dip(pen); pen.clearRect(0, 0, N, N); MILESTONES[cat](i / STEPS, ramp(color)); };
  let i = still() ? Math.round(STEPS * .74) : 0; draw(i); if (still()) return; const timer = setInterval(() => { if (++i > STEPS || !c.isConnected) return clearInterval(timer); draw(i); }, STEP);
}
export const FESTIVALS = Object.keys(SCENES);
let live = null;
export const endFestival = () => { clearInterval(live?.timer); clearTimeout(live?.end); live?.el.remove(); live = null; };
// name: the big line. eyebrow: the small one above it. color, level, stage, pieces: whatever the scene asks for.
export function festival(kind, { name, eyebrow = '', ...o }) {
  if (!SCENES[kind]) return; endFestival(); document.querySelector('#fx .party')?.remove();
  const el = document.createElement('div'), c = document.createElement('canvas'), calm = still(); el.className = `festival f-${kind}${calm ? ' quiet' : ''}`; el.dataset.kind = kind; if (o.color) el.style.setProperty('--c', o.color);
  c.width = c.height = N; el.append(c); el.insertAdjacentHTML('beforeend', `<p class="eyebrow">${esc(eyebrow)}</p><p class="big">${esc(name)}</p>`); el.setAttribute('role', 'status'); $('#fx').append(el);
  const pen = c.getContext('2d'), draw = i => { dip(pen); pen.clearRect(0, 0, N, N); SCENES[kind](i / STEPS, o); }; let i = calm ? Math.round(STEPS * .74) : 0; draw(i);
  live = { el, timer: calm ? 0 : setInterval(() => { if (++i > STEPS) return clearInterval(live?.timer); draw(i); }, STEP), end: setTimeout(endFestival, calm ? 2200 : STEPS * STEP + 350) };
}
// Things a player now owns that were not theirs a moment ago: the best of them sets the scene.
export function festivalFor(list) {
  const top = ['mythic', 'legendary'].map(r => list.find(x => x.rarity === r)).find(Boolean); if (!top) return false;
  festival(top.rarity, { name: top.name, eyebrow: top.rarity === 'mythic' ? 'Mythic find' : 'Legendary find' }); return true;
}
