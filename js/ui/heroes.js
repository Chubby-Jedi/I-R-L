// Paints every <canvas data-hero> on the page, and keeps large ones alive.
import { ART, CANVAS, frameWidth } from '../data/artwork.js';
import { createComposer, layersOf } from '../core/avatar.js';
const { w: W, h: H } = CANVAS, TICK = 120, FX_TICK = 80, FX_FRAMES = 16;
const files = new Map(), waiting = new Map(), live = new Set(), compose = createComposer();
// The preview build can hand over the files directly instead of fetching them.
const source = path => globalThis.IRL_ART?.[path] ?? ART + path;

function decode(img) {
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const px = new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer);
  for (let i = 0; i < px.length; i++) if (px[i] >>> 24 < 128) px[i] = 0;
  return { w: c.width, h: c.height, px };
}
// Returns the file, or null while it loads. `canvas` is repainted when it arrives.
function read(path, canvas) {
  if (files.has(path)) return files.get(path);
  let set = waiting.get(path);
  if (!set) {
    waiting.set(path, set = new Set());
    const img = new Image(), done = file => { files.set(path, file); waiting.delete(path); for (const c of set) if (c.isConnected) queue(c); };
    img.onload = () => { try { done(decode(img)); } catch (e) { console.warn('Unreadable artwork', path, e); done(null); } };
    img.onerror = () => { console.warn('Missing artwork', path); done(null); };
    img.src = source(path);
  }
  if (canvas) set.add(canvas);
  return null;
}
const loaded = path => files.has(path);

let sheet; // one shared canvas at true pixel size
function stamp(px) {
  sheet ??= Object.assign(document.createElement('canvas'), { width: W, height: H });
  sheet.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), W, H), 0, 0);
  return sheet;
}
function strip(g, path, frame, v, z) {
  const f = files.get(path); if (!f) return;
  const c = f.canvas ??= (() => { const x = Object.assign(document.createElement('canvas'), { width: f.w, height: f.h }); x.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(f.px.buffer), f.w, f.h), 0, 0); return x; })();
  const fw = frameWidth(path); g.drawImage(c, fw * frame, 0, fw, f.h, (CANVAS.center - fw / 2 - v[0]) * z, -v[1] * z, fw * z, f.h * z);
}
const FX = ['fx/level-up.behind.png', 'fx/level-up.front.png'];

// A blink lasts 140 ms, every few seconds, and now and then twice in a row.
const BLINKS = [2600, 6100, 6400, 10300, 14900], ROUND = 17000;
const blinking = age => BLINKS.some(at => age % ROUND >= at && age % ROUND < at + 140);
// The same hero with closed eyes. Only the eye layer differs, so hats, hair and glasses stay exactly where they are.
function shutEyes(c, spec, alone, spin) {
  if (c.shut) return true;
  const who = { ...spec.who, eyes: 'closed' }, eyes = layersOf(who, spec.eq).filter(l => l.slot === 'eyes').map(l => l.path);
  for (const p of eyes) read(p); if (!eyes.every(p => files.get(p))) return false;
  c.shut = compose(who, spec.eq, p => files.get(p), { pick: l => alone(l) && l.slot !== 'aura' && !(l.slot === 'held' && spin > 1) });
  return true;
}

function paint(c) {
  const spec = c.spec ??= JSON.parse(c.dataset.hero), v = spec.view, box = c.getBoundingClientRect();
  const fit = Math.min(box.width / v[2], box.height / v[3]) || 1, z = Math.max(1, Math.min(8, Math.ceil(fit * devicePixelRatio - .02)));
  const alone = l => !spec.solo || (l.slot === spec.solo && !l.tint), paths = layersOf(spec.who, spec.eq).filter(alone).map(l => l.path);
  for (const p of paths) read(p, c); if (spec.fx) for (const p of FX) read(p, c);
  if (!paths.every(loaded)) return; // the whole hero appears at once, never half dressed
  const now = performance.now(), arm = spec.eq.held && files.get(`items/held/${spec.eq.held}.png`), spin = arm ? Math.max(1, Math.floor(arm.w / frameWidth(`items/held/${spec.eq.held}.png`))) : 1;
  if (!c.body || c.zoom !== z) {
    c.zoom = z; c.width = v[2] * z; c.height = v[3] * z;
    c.body = compose(spec.who, spec.eq, p => files.get(p), { pick: l => alone(l) && l.slot !== 'aura' && !(l.slot === 'held' && spin > 1) });
    c.shut = null;
    // An animated weapon is painted over the finished hero, so it works with every body and outfit.
    c.held = spin > 1 ? Array.from({ length: spec.rich ? spin : 1 }, (_, frame) => compose(spec.who, spec.eq, p => files.get(p), { frame, pick: l => alone(l) && l.slot === 'held' })) : null;
    c.born ??= now; c.last = '';
  }
  const calm = document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const beat = spec.rich && !calm ? Math.floor(now / TICK) : 0, breath = spec.rich && !calm && Math.floor(now / 900) % 2 ? 1 : 0;
  const wink = spec.rich && !calm && spec.who.eyes !== 'closed' && blinking(now - c.born) && shutEyes(c, spec, alone, spin) ? 1 : 0;
  const fx = spec.fx && !calm && FX.every(loaded) ? Math.floor((now - (c.fxAt ??= now)) / FX_TICK) : FX_FRAMES;
  const aura = spec.eq.aura && `items/aura/${spec.eq.aura}.png`, count = aura && files.get(aura) ? Math.max(1, Math.floor(files.get(aura).w / frameWidth(aura))) : 1;
  const key = `${beat % count}|${beat % spin}|${breath}|${wink}|${Math.min(fx, FX_FRAMES)}`; if (c.last === key) return; c.last = key;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height);
  if (aura) strip(g, aura, beat % count, v, z);
  if (fx < FX_FRAMES) strip(g, FX[0], fx, v, z);
  if (v[3] > 250 && !spec.solo) for (const [y, r] of [[291, 50], [293, 56], [295, 58], [297, 54], [299, 44]]) { g.fillStyle = 'rgba(10,4,24,.45)'; g.fillRect((CANVAS.center - r - v[0]) * z, (y - v[1]) * z, r * 2 * z, 2 * z); }
  let s; const draw = (y0, y1, down) => { const a = Math.max(y0, v[1]), b = Math.min(y1, v[1] + v[3]); if (b > a) g.drawImage(s, v[0], a, v[2], b - a, 0, (a - v[1] + down) * z, v[2] * z, (b - a) * z); };
  for (const px of [wink ? c.shut : c.body, c.held?.[beat % c.held.length]]) if (px) { s = stamp(px); if (breath) { draw(186, H, 0); draw(0, 186, 1); } else draw(0, H, 0); } // breathing in moves the chest one pixel
  if (fx < FX_FRAMES) strip(g, FX[1], fx, v, z);
  c.dataset.ready = '';
  if (!spec.rich) c.body = c.held = c.shut = null; // small pictures never move, and a full shop holds hundreds
}

// Visible heroes are painted before the browser shows the page, so nothing flickers. The rest wait for scrolling.
const near = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { near.unobserve(e.target); queue(e.target); } }, { rootMargin: '400px' });
const resized = new ResizeObserver(list => { for (const e of list) if (e.target.body) paint(e.target); });
let todo = new Set(), booked = false;
function queue(c) {
  todo.add(c); if (booked) return; booked = true;
  requestAnimationFrame(function run() {
    const stop = performance.now() + 10;
    for (const x of todo) { todo.delete(x); if (x.isConnected) paint(x); if (performance.now() > stop) break; }
    if (todo.size) requestAnimationFrame(run); else booked = false;
  });
}
function adopt() {
  for (const c of document.querySelectorAll('canvas[data-hero]:not([data-seen])')) {
    c.dataset.seen = ''; const b = c.getBoundingClientRect(), rich = c.dataset.hero.includes('"rich":true');
    if (rich) live.add(c); if (rich) resized.observe(c);
    if (rich || (b.bottom > 0 && b.top < innerHeight && b.height)) paint(c); else near.observe(c);
  }
}
export function startHeroes() {
  new MutationObserver(adopt).observe(document.body, { childList: true, subtree: true }); adopt();
  setInterval(() => { if (!document.hidden) for (const c of live) c.isConnected ? c.body && paint(c) : (live.delete(c), resized.unobserve(c)); }, 40);
}
