// Paints every <canvas data-hero> on the page, and keeps large ones alive.
import { BY_ID } from '../data/cosmetics.js';
import { LIGHT } from '../data/light.js';
import { relight } from './relight.js';
import { graphics } from './graphics.js';
import { ART, CANVAS, WIDE, frameWidth, HEADROOM, UNBLINKING } from '../data/artwork.js';
import { createComposer, filesOf, layersOf, trim } from '../core/avatar.js';
import { unpack } from '../core/png.js';
import { hasAir, petAir, petLimb, petPose, signsFor, MOOD_FOR } from './petmoves.js';
import { PETS } from '../data/pets.js';
import { resize } from '../core/shrink.js';
import { STANDINS, standinFor } from '../data/standins.js';
const { w: W, h: H } = CANVAS, TICK = 120, FX_TICK = 80, FX_FRAMES = 16, ROOM = 40e6; // ROOM: bytes of artwork kept ready
const files = new Map(), waiting = new Map(), live = new Set(), compose = createComposer();
// The preview build can hand over the files directly instead of fetching them.
const source = path => globalThis.IRL_ART?.[path] ?? ART + path;
const surface = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, w), height: Math.max(1, h) });
// THE ONE RULE HERE: once a canvas has been copied to another, it is never changed again. iPhones may copy late, and then the copy shows
// whatever the canvas holds by that time. A shared canvas once put the hat slot's sample where the hero's head belonged.
// So every hero has canvases of its own, pictures that never move are written pixel by pixel, and nothing is copied at all.
// Phones give all canvases together a fixed amount of memory and free it late, so canvases are handed back as soon as late copies are done.
const free = s => { if (s) s.width = s.height = 0; }, retire = s => { if (s) setTimeout(free, 1000, s); };
function release(c) { retire(c.body); retire(c.shut); c.pet?.forEach(retire); c.held?.forEach(retire); c.body = c.held = c.shut = c.pet = null; }
// True when reading a canvas gives back exactly what was drawn. See core/png.js for when it does not.
let honest;
function readsTrue() {
  if (honest !== undefined) return honest;
  const g = surface(32, 32).getContext('2d', { willReadFrequently: true }), data = new ImageData(32, 32), px = new Uint32Array(data.data.buffer);
  for (let i = 0; i < px.length; i++) px[i] = (255 << 24 | (i * 7 & 255) << 16 | (i * 13 & 255) << 8 | i * 29 & 255) >>> 0;
  g.putImageData(data, 0, 0); return honest = new Uint32Array(g.getImageData(0, 0, 32, 32).data.buffer).every((v, i) => v === px[i]);
}

// A file hands out one trimmed frame at a time, so a shop full of auras only ever unpacks their first frames.
let bench;
function open(img, path, plain) {
  const fw = frameWidth(path), h = img.naturalHeight, frames = [], count = Math.max(1, Math.floor(img.naturalWidth / fw));
  const file = { w: img.naturalWidth, h, img, bytes: 0, used: 0, at(n) {
    if (frames[n]) return frames[n];
    if (plain) { const f = frames[n] = trim(plain.px, plain.w, fw * n, fw, h); file.bytes += f.idx.byteLength; return f; }
    bench ??= surface(WIDE, H).getContext('2d', { willReadFrequently: true });
    bench.clearRect(0, 0, WIDE, H); bench.drawImage(img, fw * n, 0, fw, h, 0, 0, fw, h);
    const px = new Uint32Array(bench.getImageData(0, 0, fw, h).data.buffer);
    for (let i = 0; i < px.length; i++) if (px[i] >>> 24 < 128) px[i] = 0;
    const f = frames[n] = trim(px, fw, 0, fw, h); file.bytes += f.idx.byteLength; if (count === 1) file.img = null;
    return f;
  } };
  return file;
}
// Forgets artwork nobody has looked at for a while. It comes back from the browser cache if it is needed again.
function tidy(now) {
  let sum = 0; for (const f of files.values()) sum += f?.bytes ?? 0; if (sum < ROOM) return;
  for (const [path, f] of [...files].filter(([, f]) => f && now - f.used > 2e4).sort((a, b) => a[1].used - b[1].used)) { files.delete(path); if ((sum -= f.bytes) < ROOM * .7) break; }
}
// Returns the file, or null while it loads. `canvas` is repainted when it arrives.
function read(path, canvas) {
  if (files.has(path)) { const f = files.get(path); if (f) f.used = performance.now(); return f ?? spare.get(standinFor(path)) ?? null; }
  let set = waiting.get(path);
  if (!set) {
    waiting.set(path, set = new Set());
    const done = file => { if (file) file.used = performance.now(); files.set(path, file); waiting.delete(path); tidy(performance.now()); for (const c of set) if (c.isConnected) queue(c); };
    fetchArt(path).then(done, async () => { console.warn('Missing artwork', path); await standin(path); done(null); later(path); });
  }
  if (canvas) set.add(canvas);
  return null;
}
const loaded = path => files.has(path);
// A dropped connection or a full memory is no reason to leave an item off the hero, so a picture gets several tries.
const PAUSES = [250, 800, 2000], PATIENCE = 8000, wait = ms => new Promise(ok => setTimeout(ok, ms));
const inTime = job => { let t; return Promise.race([job, new Promise((_, no) => { t = setTimeout(() => no(new Error('slow')), PATIENCE); })]).finally(() => clearTimeout(t)); };
async function fetchArt(path) {
  for (let n = 0; ; n++) try {
    const img = new Image(); img.src = source(path); // unpacked away from the main thread, so scrolling stays smooth
    await inTime(img.decode()); const file = open(img, path, readsTrue() ? null : await inTime(unpack(source(path))));
    // A browser short of memory can call a picture ready and then draw nothing. Every hero file has something in its first frame.
    return /^(look|items\/(?!aura))/.test(path) && !file.at(0).w ? open(img, path, await inTime(unpack(source(path)))) : file;
  } catch (e) { if (e.message === 'slow' || n >= PAUSES.length) throw e; await wait(PAUSES[n]); }
}
// A plain body, face and hair travel with the code itself. They step in for a file that cannot be had, so nobody ever stands there without a head.
const spare = new Map();
async function standin(path) {
  const kind = standinFor(path); if (!kind || spare.has(kind)) return;
  const from = STANDINS[kind];
  try { const px = await unpack(from); spare.set(kind, open({ naturalWidth: px.w, naturalHeight: px.h }, `look/${kind}.png`, px)); }
  catch { try { const img = new Image(); img.src = from; await img.decode(); spare.set(kind, open(img, `look/${kind}.png`, null)); } catch { /* a browser that cannot read its own code's pictures */ } }
}
// Still missing: the hero is shown with a stand-in or without it and says so (data-missing), and it is tried again until it arrives.
function later(path) {
  const again = () => { removeEventListener('online', again); clearTimeout(timer); if (files.get(path) === null) { files.delete(path); for (const c of document.querySelectorAll('canvas[data-missing]')) { c.zoom = 0; queue(c); } } };
  const timer = setTimeout(again, 10000); addEventListener('online', again);
}

// Art pixels stay hard when there is room to show them all. A thumbnail has fewer pixels than the art, so it is averaged down.
const zoomFor = fit => fit < 1 ? Math.max(1 / 8, Math.ceil(fit * 16 - .05) / 16) : Math.min(4, Math.ceil(fit - .15));
const pen = (c, z) => { const g = c.getContext('2d'); g.imageSmoothingEnabled = z < 1; g.imageSmoothingQuality = 'high'; return g; };
let scratch, second; // plain memory for one hero at true size, and one for a weapon that goes on top
// The finished pixels of a hero. `over`: also paint these layers on top, as the moving hero does with an animated weapon.
function pixels(who, eq, options, v, z, over) {
  const draw = (into, o) => compose(who, eq, p => read(p), { ...o, room: HEADROOM, rows: [v[1] + HEADROOM, v[1] + v[3] + HEADROOM], into });
  const px = draw(scratch ??= new Uint32Array(W * (H + HEADROOM)), options);
  if (over) { const top = draw(second ??= new Uint32Array(px.length), over); for (let i = (v[1] + HEADROOM) * W, end = i + v[3] * W; i < end; i++) if (top[i]) px[i] = top[i]; }
  if (options.tuck) closer(px, options.tuck, v);
  const image = new ImageData(Math.round(v[2] * z), Math.round(v[3] * z));
  resize(px, W, v[0], v[1] + HEADROOM, v[2], v[3], image.width, image.height, new Uint32Array(image.data.buffer));
  return image;
}
// Moves the left half right and the right half left, so a pair of gloves shown alone sits together.
function closer(px, by, v) {
  for (let y = Math.max(0, v[1] + HEADROOM); y < Math.min(H + HEADROOM, v[1] + v[3] + HEADROOM); y++) {
    const row = y * W, mid = CANVAS.center, a = px.slice(row, row + mid), b = px.slice(row + mid, row + W); px.fill(0, row, row + W);
    for (let i = 0; i < mid - by; i++) if (a[i]) px[row + i + by] = a[i]; for (let i = by; i < b.length; i++) if (b[i]) px[row + mid + i - by] = b[i];
  }
}
// Finished small pictures, kept as plain pixels, so going back to a screen shows its pictures at once and costs no drawing.
const KEEP = 24e6, kept = new Map(); let keptBytes = 0;
function finishedPic(key, make) {
  const hit = kept.get(key); if (hit) { kept.delete(key); kept.set(key, hit); return hit; }
  const image = make(); kept.set(key, image); keptBytes += image.data.length;
  for (const [k, x] of kept) { if (keptBytes <= KEEP) break; kept.delete(k); keptBytes -= x.data.length; }
  return image;
}
// light: the scene the hero stands in. Big pictures are lit for it. Small ones and the Low setting stay as they were drawn.
const THIN = /dragon|wings|angel|phoenix|seraph|butterfly|fairy/;
function stamp(who, eq, options, v, z, light) { // kept at the size it was drawn. Enlarging happens on the page, by whole pixels
  const image = pixels(who, eq, options, v, Math.min(z, 1)), c = surface(image.width, image.height); if (light && LIGHT[light] && graphics() !== 'low') image.data.set(new Uint8ClampedArray(relight(new Uint32Array(image.data.buffer), image.width, image.height, LIGHT[light], { far: Math.max(5, 14 * Math.min(z, 1)), through: THIN.test(eq.back ?? '') ? .12 : 0 }).buffer)); c.getContext('2d').putImageData(image, 0, 0); return c;
}
// Legendary and Mythic things catch the light: every few seconds a band of it crosses them, and only the parts of them that show.
const GREAT = { legendary: ['#fff0b8', '#ffd35c'], mythic: ['#ffd9f0', '#ff8ad0', '#9fe8ff'] }, SHEEN_EVERY = 5200, SHEEN_STEPS = 16;
const greatIn = eq => Object.entries(eq).filter(([slot, id]) => !['aura', 'pet'].includes(slot) && GREAT[BY_ID[id]?.rarity]);
const sheenAt = age => { const n = Math.floor(age % SHEEN_EVERY / 70); return age > 900 && n < SHEEN_STEPS ? n : -1; };
function sheenMask(c, spec, still) {
  const great = greatIn(spec.eq), out = [], z = Math.min(c.zoom, 1), all = l => still(l) || l.slot === 'held', whole = new Uint32Array(pixels(spec.who, spec.eq, { pick: all }, spec.view, z).data.buffer);
  for (const [slot, id] of great) {
    const image = pixels(spec.who, spec.eq, { pick: l => l.slot === slot }, spec.view, z), px = new Uint32Array(image.data.buffer); let any = 0; for (let i = 0; i < px.length; i++) if (px[i] && px[i] === whole[i]) any++; else px[i] = 0;
    if (any) out.push(bands(px, image.width, image.height, GREAT[BY_ID[id].rarity]));
  }
  return out;
}
// Every step of the light is one small picture, cut to what it covers, made once. Showing a step is then a single copy.
function bands(px, w, h, colors) {
  const u = Math.max(2, Math.round(h / 150)), wide = Math.max(1, Math.round(h * .05 / u)) * u, tone = colors.map(c => (255 << 24 | parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0);
  return Array.from({ length: SHEEN_STEPS }, (_, step) => {
    const at = (step + .5) / SHEEN_STEPS * (w + h), hits = []; let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y++) { const row = Math.floor(y / u) * u; for (let i = 0; i < colors.length; i++) { const from = Math.round((at - row - i * h * .05) / u) * u; for (let x = Math.max(0, from); x < Math.min(w, from + wide); x++) if (px[y * w + x]) { hits.push(x, y, tone[i]); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
    if (!hits.length) return null; const s = surface(x1 - x0 + 1, y1 - y0 + 1), g = s.getContext('2d'), image = g.createImageData(s.width, s.height), out = new Uint32Array(image.data.buffer);
    for (let i = 0; i < hits.length; i += 3) out[(hits[i + 1] - y0) * s.width + hits[i] - x0] = hits[i + 2]; g.putImageData(image, 0, 0); return [s, x0, y0];
  });
}
function sheen(g, c, step, k) {
  g.globalAlpha = .42; g.globalCompositeOperation = 'lighter';
  for (const steps of c.great) if (steps[step]) { const [s, x, y] = steps[step]; g.drawImage(s, 0, 0, s.width, s.height, x * k, y * k, s.width * k, s.height * k); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
// A tap on the hero swings what they hold. The fast part leaves smear frames behind the weapon, and nothing else blurs.
const SWING = 480, GRIP = [401, 402], ANGLES = [0, -.12, -.24, -.3, -.32, 0, .34, .5, .52, .44, .3, .18, .08, .02, 0];
function swung(g, s, step, v, small, k) {
  const at = ANGLES[Math.min(step, ANGLES.length - 1)], was = ANGLES[Math.max(0, step - 1)], fast = Math.abs(at - was) > .2, x = (GRIP[0] - v[0]) * small * k, y = (GRIP[1] - v[1]) * small * k;
  const turn = (a, alpha) => { g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(a); g.translate(-x, -y); g.drawImage(s, 0, 0, s.width, s.height, 0, 0, s.width * k, s.height * k); g.restore(); };
  if (fast) for (let i = 0; i < 5; i++) turn(was + (at - was) * i / 5, .1 + i * .09); turn(at, 1);
}
export function swingHeld(c) { if (c?.held && !(performance.now() - c.swungAt < SWING)) c.swungAt = performance.now(); }
function strip(g, path, frame, v, z) {
  const f = read(path); if (!f?.img) return;
  const fw = frameWidth(path); g.drawImage(f.img, fw * frame, 0, fw, f.h, (CANVAS.center - fw / 2 - v[0]) * z, -v[1] * z, fw * z, f.h * z);
}
const FX = ['fx/level-up.behind.png', 'fx/level-up.front.png'];

// A blink lasts 140 ms, every few seconds, and now and then twice in a row.
const BLINKS = [2600, 6100, 6400, 10300, 14900], ROUND = 17000;
const blinking = age => BLINKS.some(at => age % ROUND >= at && age % ROUND < at + 140);
// The same hero with closed eyes. Only the eye layer differs, so hats, hair and glasses stay exactly where they are.
function shutEyes(c, spec, still) {
  if (c.shut) return true;
  const who = { ...spec.who, eyes: 'closed' }, paths = filesOf(layersOf(who, spec.eq).filter(still));
  if (!paths.map(p => read(p, c)).every(Boolean) && !paths.every(loaded)) return false;
  c.shut = stamp(who, spec.eq, { pick: still }, spec.view, c.zoom, spec.light);
  return true;
}

// The last finished picture of the player's own hero for each kind of frame. While new artwork is on its way, the new canvas shows
// that one, so the hero never vanishes between two outfits. It steps aside only when the new picture is complete. Pictures that show
// something by name never borrow: an old item under a new name would be a lie, so they say that they are loading.
const finished = new Map(), frameOf = (c, spec) => spec.rich && !spec.solo && !c.closest('.hero-card, #cast, .preview, .setpic, .roomview, [data-item]') ? (spec.view[3] > 500 ? 'whole' : spec.view.join()) : null;
function borrow(c, spec, z) {
  const old = c.stale === undefined && finished.get(frameOf(c, spec)); if (!old) return; c.stale = false;
  const pick = l => l.slot !== 'aura', paths = filesOf(layersOf(old.who, old.eq).filter(pick)); if (!paths.every(loaded)) return;
  const v = spec.view, small = Math.min(z, 1), image = pixels(old.who, old.eq, { pick }, v, small); c.width = image.width; c.height = image.height; c.getContext('2d').putImageData(image, 0, 0); c.stale = true; c.dataset.stale = '';
}
function paint(c) {
  const spec = c.spec ??= JSON.parse(c.dataset.hero), v = spec.view, box = c.getBoundingClientRect();
  const z = zoomFor((Math.min(box.width / v[2], box.height / v[3]) || .5) * devicePixelRatio), held = spec.eq.held && `items/held/${spec.eq.held}.png`, aura = spec.eq.aura && `items/aura/${spec.eq.aura}.png`;
  const alone = l => !spec.solo || (l.slot === spec.solo && !l.tint), fresh = !c.body || c.zoom !== z;
  // A dressed hero is already painted, so only a new or resized one needs its files. The whole hero appears at once, never half dressed.
  if (fresh) { const paths = filesOf(layersOf(spec.who, spec.eq).filter(alone)); for (const p of paths) read(p, c); if (!paths.every(loaded)) { if (!c.body) borrow(c, spec, z); return; } }
  if (aura && !loaded(aura)) read(aura, c); if (spec.fx) for (const p of FX) read(p, c);
  const now = performance.now(), arm = held && files.get(held); if (arm) c.spin = Math.max(1, Math.floor(arm.w / WIDE)); const spin = held ? c.spin ?? 1 : 1;
  const pet = spec.rich && (!spec.solo || spec.solo === 'pet') && spec.eq.pet; // a pet moves by itself, so it and the weapon in front of it are kept apart from the hero
  const apart = spec.rich && !spec.solo && held && v[3] > 500; // a weapon that can be swung is kept apart too
  const still = l => alone(l) && l.slot !== 'aura' && !(l.slot === 'held' && (spin > 1 || pet || apart)) && !(l.slot === 'pet' && pet);
  if (fresh) {
    release(c); const part = filesOf(layersOf(spec.who, spec.eq).filter(alone)).some(p => files.get(p) === null); c.toggleAttribute('data-missing', part);
    if (!spec.solo && !filesOf(layersOf(spec.who, spec.eq)).filter(p => ['body', 'head'].includes(standinFor(p))).every(p => read(p))) throw new Error('no body yet'); // never a hero without a head
    c.zoom = z; c.width = Math.round(v[2] * z); c.height = Math.round(v[3] * z); delete c.dataset.stale;
    const frame = frameOf(c, spec); if (frame && !c.closest('[data-item]')) finished.set(frame, spec); // trying something on is not what the hero looks like
    const weapon = l => alone(l) && l.slot === 'held';
    if (!spec.rich) { // small pictures never move, and a full shop holds hundreds, so they keep nothing but their own pixels
      const g = pen(c, z), draw = () => pixels(spec.who, spec.eq, { pick: still, tuck: spec.tuck }, v, z, spin > 1 && { frame: 0, pick: weapon });
      g.putImageData(part ? draw() : finishedPic(`${z}|${spin}|${c.dataset.hero}`, draw), 0, 0);
      g.globalCompositeOperation = 'destination-over'; shadow(g, spec, z); if (aura) strip(g, aura, 0, v, z); g.globalCompositeOperation = 'source-over';
      c.dataset.ready = ''; return;
    }
    c.body = stamp(spec.who, spec.eq, { pick: still }, v, z, spec.light); c.shut = null; c.great = null; c.shines = v[3] > 500 && greatIn(spec.eq).length > 0; c.pet = pet ? [] : null; if (pet) petFrame(c, spec, 0);
    // An animated weapon is painted over the finished hero, so it works with every body and outfit.
    c.held = spin > 1 || held && (pet || apart) ? Array.from({ length: spin }, (_, frame) => stamp(spec.who, spec.eq, { frame, pick: weapon }, v, z, spec.light)) : null;
    c.born ??= now; c.last = '';
  }
  const calm = document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const beat = !calm ? Math.floor(now / TICK) : 0, breath = !calm && Math.floor(now / 900) % 2 ? 1 : 0;
  const wink = !calm && !UNBLINKING.includes(spec.who.eyes) && blinking(now - c.born) && shutEyes(c, spec, still) ? 1 : 0;
  const fx = spec.fx && !calm && FX.every(loaded) ? Math.floor((now - (c.fxAt ??= now)) / FX_TICK) : FX_FRAMES;
  const glow = aura && files.get(aura), count = glow ? Math.max(1, Math.floor(glow.w / WIDE)) : 1;
  const felt = c.pet && mood && now - mood.at < MOOD_FOR && (!mood.pet || mood.pet === pet) ? mood : null, { pose, puff } = c.pet && !calm ? petPose(pet, now - c.born, felt?.kind, felt && now - felt.at) : { pose: [0, 0, 0, 0, 0, 0], puff: 0 }, limb = c.pet && !calm ? petLimb(pet, now - c.born, felt?.kind, felt && now - felt.at) : 0, air = c.pet && !calm && hasAir(pet) ? Math.floor((now - c.born) / 90) : 0, sign = felt ? calm ? 3 : Math.floor((now - felt.at) / 90) : -1;
  const gleam = c.shines && !calm && graphics() !== 'low' ? sheenAt(now - c.born) : -1; if (gleam >= 0) c.great ??= sheenMask(c, spec, still);
  const swing = c.swungAt && !calm && now - c.swungAt < SWING ? Math.floor((now - c.swungAt) / 34) : -1;
  const key = `${swing}|${gleam}|${pose}|${limb}|${air}|${puff}|${sign}|${beat % count}|${beat % spin}|${breath}|${wink}|${Math.min(fx, FX_FRAMES)}|${!!glow}`; if (c.last === key) return; c.last = key;
  const g = pen(c, z); g.clearRect(0, 0, c.width, c.height);
  if (aura) strip(g, aura, beat % count, v, z);
  if (fx < FX_FRAMES) strip(g, FX[0], fx, v, z);
  shadow(g, spec, z);
  const small = Math.min(z, 1), k = z / small, split = Math.round((WAIST - v[1]) * small), dip = Math.max(1, Math.round(2 * z));
  for (const s of [wink ? c.shut : c.body, c.pet && petFrame(c, spec, limb), c.held?.[beat % c.held.length]]) if (s) {
    if (swing >= 0 && c.held?.includes(s)) swung(g, s, swing, v, small, k);
    else if (c.pet?.includes(s)) movePet(g, s, pet, pose, puff, sign, felt?.kind, v, small, k, dip, air && petAir(pet, air * 90));
    else if (breath && split > 0 && split < s.height) { g.drawImage(s, 0, split, s.width, s.height - split, 0, split * k, s.width * k, (s.height - split) * k); g.drawImage(s, 0, 0, s.width, split, 0, dip, s.width * k, split * k); } // breathing in moves the chest a touch
    else g.drawImage(s, 0, 0, s.width, s.height, 0, breath ? dip : 0, s.width * k, s.height * k);
  }
  if (gleam >= 0) sheen(g, c, gleam, k);
  if (fx < FX_FRAMES) strip(g, FX[1], fx, v, z);
  c.dataset.ready = '';
}
// The pet with its wings or tail in one of their four places, painted the first time that is needed.
function petFrame(c, spec, n) {
  const path = `items/pet/${spec.eq.pet}.png`, f = files.get(path); if (n && (!f || f.w < WIDE * 4)) n = 0;
  return c.pet[n] ??= stamp(spec.who, spec.eq, { frame: n, pick: l => l.slot === 'pet' }, spec.view, c.zoom, spec.light);
}
// Something happened that a pet has a feeling about: 'petted', 'played', 'cheer' or 'party'. Every living picture of it answers. See ui/petmoves.js.
let mood = null; const PET_WAIST = 520, GROUND = 596;
export const petFeels = (kind, pet) => { mood = { kind, pet, at: performance.now() }; };
function movePet(g, s, id, [up, side, head, squash, lifted, flip], puff, sign, kind, v, small, k, dip, air) {
  const at = PETS[id], neck = at?.neck[1] ?? PET_WAIST, cut = Math.round(((head || lifted ? neck : PET_WAIST) - v[1]) * small), x = ((at?.top[0] ?? 412) + 32 - v[0]) * small * k, floor = (GROUND - v[1]) * small * k;
  g.save(); g.translate(x + side * dip, floor - up * dip); g.scale(flip ? -1 : 1, 1 - squash * .025); g.translate(-x, -floor); // feet stay on the ground while it flattens
  if ((puff || head || lifted) && cut > 0 && cut < s.height) { // the head moves by itself, and it sits lower as it breathes out
    g.drawImage(s, 0, cut, s.width, s.height - cut, 0, cut * k, s.width * k, (s.height - cut) * k); g.drawImage(s, 0, 0, s.width, cut, head * dip, (puff - lifted) * dip, s.width * k, cut * k + (lifted > 0 ? 1 : 0));
  } else g.drawImage(s, 0, 0, s.width, s.height, 0, 0, s.width * k, s.height * k);
  g.restore(); for (const [ax, ay, size, color, cross] of air || []) { const u = Math.max(1, Math.round(2 * small * k)), X = Math.round(x + ax * small * k), Y = Math.round(floor + (ay - up * 2) * small * k); g.fillStyle = color; if (cross) { g.fillRect(X - u, Y, u * 3, u); g.fillRect(X, Y - u, u, u * 3); } else g.fillRect(X, Y, Math.max(1, Math.round(size * u * .7)), Math.max(1, Math.round(size * u * .7))); }
  const list = signsFor(id, kind); if (sign < 0 || !list) return;
  const px = Math.max(1, Math.round(3 * small * k)), top = ((at?.top[1] ?? 430) - v[1]) * small * k;
  for (let n = 0; n < 3; n++) { const t = sign - n * 5; if (t < 0 || t > 14) continue; const m = n * 2 % list.length, rows = list[m], ox = Math.round(x + [-1, 1, 0][n] * 11 * px - 3.5 * px), oy = Math.max(px, Math.round(top - (5 + t * .9) * px));
    for (const [d, color] of [[1, '#2a1638'], [0, list[m + 1]]]) { g.fillStyle = color; rows.forEach((r, y) => { for (let i = 0; i < 7; i++) if (r[i] === '#') g.fillRect(ox + (i - d) * px, oy + (y - d) * px, px * (1 + 2 * d), px * (1 + 2 * d)); }); } }
}
const WAIST = 372, SHADOW = Array.from({ length: 10 }, (_, i) => [582 + i * 2, Math.round(116 * Math.sqrt(1 - ((i - 4.5) / 5.6) ** 2))]); // a soft oval under the feet
function shadow(g, { view: v, solo }, z) { if (v[3] > 500 && !solo) for (const [y, r] of SHADOW) { g.fillStyle = 'rgba(10,4,24,.45)'; g.fillRect((CANVAS.center - r - v[0]) * z, (y - v[1]) * z, r * 2 * z, 2 * z); } }

// Visible heroes are painted before the browser shows the page, so nothing flickers. The rest wait for scrolling.
const near = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { near.unobserve(e.target); queue(e.target); } }, { rootMargin: '900px' });
const resized = new ResizeObserver(list => { for (const e of list) if (e.target.body) attempt(e.target); });
let todo = new Set(), booked = false;
function queue(c) {
  todo.add(c); if (booked) return; booked = true;
  requestAnimationFrame(function run() {
    const stop = performance.now() + 10;
    for (const x of todo) { todo.delete(x); if (x.isConnected) attempt(x); if (performance.now() > stop) break; }
    if (todo.size) requestAnimationFrame(run); else booked = false;
  });
}
// One picture that cannot be painted must never stop the ones after it. Out of memory is the usual reason, so it frees some and tries again.
function attempt(c) {
  try { paint(c); c.tries = 0; } catch (e) {
    release(c); c.zoom = 0; for (const x of live) if (!x.isConnected) { release(x); free(x); live.delete(x); resized.unobserve(x); }
    c.tries = (c.tries ?? 0) + 1; if (c.tries < 6) setTimeout(() => c.isConnected && queue(c), 150 * c.tries); else console.warn('Could not paint a hero', e.message);
  }
}
function adopt(changes = []) {
  for (const m of changes) for (const n of m.removedNodes) if (n.nodeType === 1) for (const c of n.matches('canvas[data-hero]') ? [n] : n.querySelectorAll('canvas[data-hero]')) if (!c.isConnected) { live.delete(c); resized.unobserve(c); near.unobserve(c); release(c); free(c); }
  // Plain pictures say that they are loading in the same way. One that is ready already, because it was shown before, never does.
  for (const m of document.images) if (!m.complete && !('loading' in m.dataset)) { m.dataset.loading = ''; const done = () => { delete m.dataset.loading; }; m.addEventListener('load', done, { once: true }); m.addEventListener('error', done, { once: true }); }
  for (const c of document.querySelectorAll('canvas[data-hero]:not([data-seen])')) {
    c.dataset.seen = ''; const b = c.getBoundingClientRect(), rich = c.dataset.hero.includes('"rich":true');
    if (rich) live.add(c); if (rich) resized.observe(c);
    if (rich || (b.bottom > 0 && b.top < innerHeight && b.height)) attempt(c); else near.observe(c);
  }
}
// Fetches the artwork of things the player is likely to put on next, a piece at a time while nothing else is going on.
export function warm(items) {
  const rest = [...new Set(items)].flatMap(c => filesOf(layersOf({}, { [c.slot]: c.id }).filter(l => l.slot === c.slot))).filter(p => !loaded(p) && !waiting.has(p)).slice(0, 120);
  const idle = globalThis.requestIdleCallback ?? (f => setTimeout(f, 200)), step = () => { const p = rest.shift(); if (!p) return; if (todo.size || waiting.size > 3) return setTimeout(step, 400); read(p); idle(step); }; idle(step);
}
export function startHeroes() {
  new MutationObserver(list => adopt(list)).observe(document.body, { childList: true, subtree: true }); adopt();
  setInterval(() => { if (!document.hidden) for (const c of live) c.isConnected ? c.body && attempt(c) : (live.delete(c), resized.unobserve(c)); }, 40);
}
