// One scene on one canvas. What stands still is painted once; every frame adds only what moves, and nothing runs while it is out of sight.
import { createComposer, layersOf, filesOf } from '../js/core/avatar.js';
import { ROOM, HOLD, slotsAt, sizeOf } from '../js/data/stronghold.js';
import { DECOR_BOX } from '../js/data/stronghold-art.js';
import { HEADROOM, readFiles } from './files.js';
import { relight } from './relight.js';
const W = 576, H = 608 + HEADROOM;
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const compose = createComposer();
export const ENV = {
  night: { amb: [.90, .90, 1.0], key: { dir: [-.55, -.7, .55], color: [.80, .84, 1.06], power: .30 }, rim: { dir: [-.8, -.6, 0], color: [.72, .78, 1.25], power: .75 } },
  lamps: { amb: [.90, .88, .94], key: { dir: [-.45, -.6, .7], color: [.9, .88, 1], power: .28 }, rim: { dir: [.9, -.1, 0], color: [1.3, .72, .3], power: .7 } },
  hearth: { amb: [.80, .74, .78], key: { dir: [-.7, -.1, .6], color: [1.18, .86, .58], power: .42 }, rim: { dir: [-.9, .1, 0], color: [1.4, .66, .24], power: .8 } },
  studio: { amb: [.92, .92, .97], key: { dir: [-.5, -.7, .6], color: [1, .98, .94], power: .26 }, rim: { dir: [.85, -.4, 0], color: [.75, .6, 1.25], power: .7 } },
};
// The hero's parts on transparent sheets, each lit for the place. env null: exactly as drawn.
export async function heroSheets(who, eq, env, lamps) {
  const read = await readFiles(filesOf(layersOf(who, eq))), get = (pick, opts, frame = 0) => {
    const px = compose(who, eq, read, { pick, frame, room: HEADROOM }), lit = env ? relight(px, W, H, env, opts) : px, c = sheet(W, H);
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(lit.buffer.slice(lit.byteOffset, lit.byteOffset + W * H * 4)), W, H), 0, 0); return c; };
  const wide = (path, w) => { const f = read(path); return f ? Math.max(1, Math.floor(f.w / w)) : 1; };
  const spin = eq.held ? wide(`items/held/${eq.held}.png`, 512) : 0, pets = eq.pet ? wide(`items/pet/${eq.pet}.png`, 512) : 0, wing = /dragon|wings|angel|phoenix|seraph|butterfly|fairy/.test(eq.back ?? '') ? .55 : 0;
  return { back: get(l => l.slot === 'back', { through: wing }), body: get(l => !['back', 'aura', 'held', 'pet'].includes(l.slot)),
    held: Array.from({ length: spin }, (_, f) => get(l => l.slot === 'held', { shine: 1.4 }, f)), pet: Array.from({ length: pets }, (_, f) => get(l => l.slot === 'pet', { through: .22 }, f)), eq };
}
// Soft round glows and shadows: painted once per color, then only stretched.
const blobs = new Map(), blob = col => { let c = blobs.get(col); if (!c) { c = sheet(128, 128); const g = c.getContext('2d'); soft(g, 64, 64, 64, 64, 1, col); blobs.set(col, c); } return c; };
const ellipse = (g, x, y, rx, ry, a, col = '8,6,20') => { const s = g.imageSmoothingEnabled, o = g.globalAlpha; g.imageSmoothingEnabled = true; g.globalAlpha = o * Math.min(1, a); g.drawImage(blob(col), x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = o; g.imageSmoothingEnabled = s; };
const soft = (g, x, y, rx, ry, a, col) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.55, `rgba(${col},${a * .55})`); q.addColorStop(1, `rgba(${col},0)`); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
const beam = (g, pts, col, a) => { const [x0, y0, x1, y1] = [pts[0][0], pts[0][1], (pts[2][0] + pts[3][0]) / 2, (pts[2][1] + pts[3][1]) / 2], q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.fill(); };
// A smaller hero is shrunk once and kept, not again for every frame.
const small = (s, k) => { if (k >= 1) return s; const to = c => { const o = sheet(Math.round(W * k), Math.round(H * k)), g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); return o; }; s.at ??= {}; return s.at[k] ??= { back: to(s.back), body: to(s.body), held: s.held.map(to), pet: s.pet.map(to) }; };
let glass;
export function drawHero(g, s, x, foot, k, t, { shade = .5, mirror = 0, calm = false, swing = -1 } = {}) {
  s = small(s, k); const w = Math.round(W * k), h = Math.round(H * k), left = Math.round(x - w / 2), top = Math.round(foot - (596 + HEADROOM) * k), breath = calm ? 0 : Math.round(Math.sin(t / 900) * 1.2 + .5) * Math.max(1, k * 1.5), flap = calm ? 1 : 1 + Math.sin(t / 640) * .035, pf = s.pet.length ? s.pet[calm ? 0 : [0, 1, 0, 3, 0, 0][Math.floor(t / 260) % 6] % s.pet.length] : null, held = s.held.length ? s.held[calm ? 0 : Math.floor(t / 120) % s.held.length] : null;
  g.imageSmoothingEnabled = k < 1; g.imageSmoothingQuality = 'high';
  const parts = (gg, y, dir) => { gg.save(); gg.translate(x, 0); gg.scale(flap, 1); gg.translate(-x, 0); gg.drawImage(s.back, left, y - breath * dir, w, h); gg.restore(); gg.drawImage(s.body, left, y, w, h); if (pf) gg.drawImage(pf, left, y, w, h); if (held) weapon(gg, y); };
  // A flourish: wind up, cut, settle. The cut leaves ghosts of the blade behind it, the way a drawn smear frame does.
  const angle = p => p < .28 ? -.55 * p / .28 : p < .52 ? -.55 + 1.75 * (p - .28) / .24 : 1.2 * Math.max(0, 1 - (p - .52) / .4) ** 2, turned = (gg, y, p, a) => { const hx = x + 90 * k, hy = y + 469 * k; gg.save(); gg.globalAlpha = a; gg.translate(hx, hy); gg.rotate(angle(p)); gg.translate(-hx, -hy); gg.drawImage(held, left, y, w, h); gg.restore(); };
  const weapon = (gg, y) => { if (swing < 0) return gg.drawImage(held, left, y, w, h); if (swing > .26 && swing < .66) for (let i = 7; i > 0; i--) turned(gg, y, Math.max(.26, swing - i * .022), .42 * (1 - i / 8)); turned(gg, y, swing, 1); };
  if (mirror) { const m = glass?.width === w && glass.height === Math.ceil(150 * k) ? glass : glass = sheet(w, Math.ceil(150 * k)), mg = m.getContext('2d'); mg.globalCompositeOperation = 'source-over'; mg.clearRect(0, 0, m.width, m.height); mg.imageSmoothingEnabled = k < 1; mg.save(); mg.scale(1, -1); mg.translate(-left, -(foot)); parts(mg, top, 1); mg.restore(); mg.globalCompositeOperation = 'destination-in'; const q = mg.createLinearGradient(0, 0, 0, m.height); q.addColorStop(0, `rgba(0,0,0,${mirror})`); q.addColorStop(1, 'rgba(0,0,0,0)'); mg.fillStyle = q; mg.fillRect(0, 0, m.width, m.height); g.drawImage(m, left, foot - 5 * k); }
  if (shade) { ellipse(g, x + 10 * k, foot + 1, 108 * k, 15 * k, shade); ellipse(g, x - 21 * k, foot - 2 * k, 34 * k, 8 * k, shade + .2); ellipse(g, x + 24 * k, foot - 2 * k, 34 * k, 8 * k, shade + .2); if (pf) ellipse(g, x + 124 * k, foot - 1, 76 * k, 12 * k, shade + .12); }
  parts(g, top, 1);
}
export const QUALITY = { low: { dpr: 1, fly: 0, ray: 1, water: 0, mirror: 0, fps: 8 }, medium: { dpr: 1, fly: .55, ray: 1, water: 1, mirror: 1, fps: 30 }, high: { dpr: 2, fly: 1, ray: 1, water: 1, mirror: 1, fps: 60 } };
const seeded = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
function fireflies(g, n, t, box, col) { for (let i = 0; i < n; i++) { const a = seeded(i), b = seeded(i + 50), x = box[0] + a * box[2] + Math.sin(t / 1900 + i * 2.1) * 26, y = box[1] + b * box[3] + Math.cos(t / 1500 + i) * 15, k = Math.max(0, Math.sin(t / 700 + i * 1.7)); g.fillStyle = `rgba(${col},${k * .16})`; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = `rgba(255,250,210,${k})`; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); } }
function embers(g, n, t, x, y, wide, tall) { for (let i = 0; i < n; i++) { const p = (t / (1500 + seeded(i) * 1500) + seeded(i + 9)) % 1, u = x + (seeded(i + 3) - .5) * wide + Math.sin(p * 7 + i) * 13 * p, v = y - p * tall; g.fillStyle = `rgba(255,${200 - p * 110 | 0},${90 - p * 60 | 0},${(1 - p) * .95})`; const s = p < .5 ? 3 : 2; g.fillRect(Math.round(u), Math.round(v), s, s); } }
function petals(g, n, t, w, h) { for (let i = 0; i < n; i++) { const p = (t / (9000 + seeded(i) * 6000) + seeded(i + 7)) % 1, x = (seeded(i + 2) * 1.25 - .2) * w + p * 190 + Math.sin(t / 700 + i) * 16, y = p * h, f = Math.abs(Math.sin(t / 420 + i * 1.3)); g.fillStyle = ['#e7a3c8', '#c88be0', '#f2c1d4'][i % 3]; g.fillRect(Math.round(x), Math.round(y), 2 + Math.round(4 * f), 3); g.fillStyle = '#ffe3ee'; g.fillRect(Math.round(x), Math.round(y), 1 + Math.round(2 * f), 1); } }
function mist(g, t, y, h, w, col, a) { for (let i = 0; i < 5; i++) { const x = ((i * 290 + t / (38 + i * 9)) % (w + 700)) - 350; ellipse(g, x, y + (i % 2) * h * .4, 330, h, a, col); } }

export async function vista(who, eq) {
  const back = await img('v2/vista.webp'); let s = await heroSheets(who, eq, ENV.lamps);
  return { w: 960, h: 720, focus: 480, wear: async e => { s = await heroSheets(who, e, ENV.lamps); }, draw(g, t, q, calm) {
    g.drawImage(back, 0, 0); const slow = calm ? 0 : t;
    if (q.water && !calm) for (let y = 446; y < 499; y += 2) { const d = (y - 446) / 53, dx = Math.round(Math.sin(t / 420 + y * .55) * (1 + d * 2.6)); g.drawImage(back, 286, y, 390, 2, 286 + dx, y, 390, 2); }
    g.save(); g.globalCompositeOperation = 'lighter'; if (q.ray) { const k = .075 + Math.sin(slow / 2600) * .018; for (const [a, b, wd] of [[300, 120, 60], [330, 330, 90], [350, 560, 70]]) beam(g, [[a, 150], [a + 14, 150], [b + wd * 2.2, 560], [b, 560]], '150,160,255', k); }
    for (const [i, x] of [262, 700].entries()) { const f = .15 + (calm ? 0 : Math.sin(t / 90 + i * 4) * .014 + Math.sin(t / 233 + i) * .022); ellipse(g, x, 416, 150, 150, f, '255,150,60'); ellipse(g, x, 640, 96, 46, f * .9, '255,150,70'); }
    g.restore(); mist(g, slow, 520, 26, 960, '150,140,215', .085);
    fireflies(g, 24 * q.fly, slow, [60, 420, 840, 220], '180,255,140');
    drawHero(g, s, 480, 676, 1, t, { mirror: q.mirror ? .17 : 0, shade: .55, calm }); mist(g, slow * 1.4 + 900, 715, 30, 960, '110,100,190', .10); if (!calm) petals(g, 14 * q.fly, t, 960, 720);
  } };
}
export async function hearth(who, eq, placed) {
  const back = await img('v2/hearth.webp'), fire = await img('v2/fire.webp'), r = ROOM.hearth; let s = await heroSheets(who, eq, ENV.hearth), base, glows;
  const build = async placed => { const next = sheet(960, 600), g = next.getContext('2d'); g.drawImage(back, 0, 0);
  const flat = x => ['window', 'wall', 'hang'].includes(x.kind) || x.stand === 'shelf', order = slotsAt('hearth', 2).filter(x => HOLD[placed[x.id]]).sort((a, b) => (a.kind === 'rug' ? 0 : flat(a) ? 1 : 2 + a.y / 1000) - (b.kind === 'rug' ? 0 : flat(b) ? 1 : 2 + b.y / 1000)), lit = [];
  for (const slot of order) {
    const id = placed[slot.id], c = HOLD[id], [l, t, w, h] = DECOR_BOX[id], k = sizeOf(slot, c) * 2, pic = await img(`assets/pixel/hold/${id}.png`), x = flat(slot) || slot.kind === 'rug' ? slot.x * 2 : Math.max(6 - l * k, Math.min(954 - (l + w) * k, slot.x * 2)), y = slot.y * 2, wide = w * k, tall = h * k, m = sheet(pic.width, pic.height), mg = m.getContext('2d', { willReadFrequently: true }); mg.drawImage(pic, 0, 0);
    // furniture is lit from the side the fire is on, and shades the floor or the wall away from it
    const side = x < 480 ? 1 : -1, data = mg.getImageData(0, 0, m.width, m.height), cool = slot.kind === 'window' || c.glow;
    if (!cool) { const o = relight(new Uint32Array(data.data.buffer), m.width, m.height, { amb: [.74, .66, .74], key: { dir: [side * .7, .1, .6], color: [1.2, .84, .55], power: .46 }, rim: { dir: [side, .2, 0], color: [1.5, .7, .25], power: .7 } }); mg.putImageData(new ImageData(new Uint8ClampedArray(o.buffer), m.width, m.height), 0, 0); }
    if (flat(slot)) { g.save(); g.filter = 'blur(6px) brightness(0)'; g.globalAlpha = .5; g.drawImage(pic, x + l * k - side * 9, y + t * k + 9, wide, tall); g.restore(); }
    else if (slot.kind !== 'rug') { ellipse(g, x - side * 14, y - 3, wide * .56, Math.max(10, wide * .07), .62); ellipse(g, x - side * wide * .3, y - 2, wide * .5, wide * .09, .4); }
    g.imageSmoothingEnabled = k < 1 || k % 1 > 0; g.imageSmoothingQuality = 'high'; g.drawImage(m, x + l * k, y + t * k, wide, tall);
    if (slot.kind === 'rug') { g.save(); g.globalCompositeOperation = 'multiply'; ellipse(g, x, y - 26, wide * .62, tall * .8, 0); g.restore(); }
    if (c.glow) lit.push([x, y + c.glow[2] * k, c.glow[1] * k]);
  }
  base = next; glows = lit; }; await build(placed);
  return { w: 960, h: 600, focus: 480, build, draw(g, t, q, calm) {
    const slow = calm ? 0 : t, n = calm ? 0 : Math.floor(t / 110) % 8; g.drawImage(base, 0, 0); g.imageSmoothingEnabled = false;
    g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(fire, n * 180, 0, 180, 170, 402, 234, 156, 166);
    const f = calm ? .2 : .2 + Math.sin(t / 83) * .02 + Math.sin(t / 211) * .03; ellipse(g, 480, 372, 260, 190, f, '255,120,40'); ellipse(g, 480, 470, 230, 74, f * .9, '255,130,50'); for (const [x, y, w] of glows) ellipse(g, x, y, w * 1.7, w * 1.7, f * .8, '255,180,90');
    if (q.ray) { const a = .105 + Math.sin(slow / 3100) * .015; beam(g, [[122, 120], [196, 120], [430, 560], [196, 560]], '150,175,255', a); beam(g, [[150, 130], [170, 130], [330, 560], [276, 560]], '190,205,255', a * .8); }
    g.restore(); if (q.fly) { g.fillStyle = '#dfe6ff'; for (let i = 0; i < 26 * q.fly; i++) { const p = (seeded(i) + slow / 26000) % 1, x = 150 + p * 190 + seeded(i + 4) * 60, y = 150 + p * 370 + Math.sin(slow / 1700 + i) * 12; g.globalAlpha = .25 + .5 * Math.abs(Math.sin(slow / 1300 + i)); g.fillRect(x | 0, y | 0, 2, 2); } g.globalAlpha = 1; }
    if (!calm) embers(g, 22 * q.fly, t, 480, 380, 90, 150); drawHero(g, s, 610, 588, .56, t, { mirror: q.mirror ? .2 : 0, shade: .6, calm });
  } };
}
// The avatar on a plinth of its own, to look at clothes in even light.
export async function studio(who, eq) {
  let s = await heroSheets(who, eq, ENV.studio), from = -1e9;
  return { w: 860, h: 790, focus: 440, wear: async e => { s = await heroSheets(who, e, ENV.studio); from = performance.now(); }, tap: t => { from = t; }, draw(g, t, q, calm) {
    const bg = g.createRadialGradient(430, 390, 30, 430, 420, 560); bg.addColorStop(0, '#3a2c74'); bg.addColorStop(.42, '#1d1a4c'); bg.addColorStop(1, '#090a20'); g.fillStyle = bg; g.fillRect(0, 0, 860, 790); const slow = calm ? 0 : t;
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const x = 40 + i * 130 + Math.sin(slow / 3000 + i) * 12; beam(g, [[x - 14, -10], [x + 14, -10], [x + 90, 730], [x - 50, 730]], '150,120,255', .06); } g.restore();
    ellipse(g, 430, 736, 270, 40, .85); for (const [r, c] of [[214, '#121230'], [206, '#34356a'], [200, '#1c1d48']]) { g.fillStyle = c; g.beginPath(); g.ellipse(430, 728 + (r === 214 ? 9 : 0), r, r * .125, 0, 0, 7); g.fill(); } g.strokeStyle = '#6b62c4'; g.lineWidth = 2; g.beginPath(); g.ellipse(430, 728, 176, 21, 0, 0, 7); g.stroke();
    const d = t - from, go = !calm && d < 620; if (q.fly && !calm) embers(g, 20 * q.fly, t, 522, 530, 60, 330);
    drawHero(g, s, 430, 732, 1, t, { mirror: q.mirror ? .22 : 0, shade: .5, calm, swing: go ? d / 620 : -1 });
  } };
}
// Runs a scene on a canvas: whole art pixels, cropped around the hero, asleep while it is off screen or the tab is hidden.
export function run(canvas, scene, options = {}) {
  let seen = true, last = 0, stopped = false, was; const stats = { ms: 0, n: 0, worst: 0 }; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);
  const inner = sheet(scene.w, scene.h), ig = inner.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const size = () => { const b = canvas.getBoundingClientRect(), d = Math.min(QUALITY[options.quality?.() ?? 'high'].dpr, devicePixelRatio); was = options.quality?.(); canvas.width = Math.round(b.width * d); canvas.height = Math.round(b.height * d); last = 0; }; size(); new ResizeObserver(size).observe(canvas);
  const frame = now => { if (stopped) return; requestAnimationFrame(frame); const q = QUALITY[options.quality?.() ?? 'high'], calm = still.matches || options.calm?.(); if (!seen || document.hidden || was === options.quality?.() && last && now - last < (calm ? 1e9 : 1000 / q.fps - 3)) return; last = now; const a = performance.now(); if (was !== options.quality?.()) size(); last = now;
    const g = canvas.getContext('2d'), k = Math.max(canvas.height / scene.h, options.cover === false ? 0 : canvas.width / scene.w), w = canvas.width / k, h = canvas.height / k, x = Math.max(0, Math.min(scene.w - w, (options.focus?.() ?? scene.focus) - w / 2)); ig.save(); ig.beginPath(); ig.rect(Math.floor(x) - 1, Math.floor(scene.h - h) - 1, Math.ceil(w) + 3, Math.ceil(h) + 3); ig.clip(); scene.draw(ig, now, q, calm); ig.restore(); g.imageSmoothingEnabled = k < 1 || k % 1 > .02; g.imageSmoothingQuality = k < 1 && q.dpr > 1 ? 'high' : 'low'; g.drawImage(inner, x, scene.h - h, w, h, 0, 0, canvas.width, canvas.height); canvas.dataset.ready = ''; const ms = performance.now() - a; stats.ms += ms; stats.n++; stats.worst = Math.max(stats.worst, ms); };
  requestAnimationFrame(frame); canvas.addEventListener('click', () => scene.tap?.(performance.now())); canvas.stats = stats; return () => { stopped = true; };
}
