// Paints every <canvas data-hero> on the page, and keeps large ones alive.
import { BY_ID } from '../data/cosmetics.js';
import { LIGHT } from '../data/light.js';
import { graphics } from './graphics.js';
import { artUrl as source, CANVAS, WIDE, frameWidth, HEADROOM, UNBLINKING } from '../data/artwork.js';
import { createComposer, filesOf, layersOf, trim } from '../core/avatar.js';
import { unpack } from '../core/png.js';
import { hasAir, petAir, petLids, petPose, signsFor, answerTime, MOOD_FOR } from './petmoves.js';
import { ACTS, STILL, heroPose, smooth } from './motion.js';
import { handlingOf, WAYS } from '../data/handling.js';
import { arc, dust, on as spot2, sparks } from './handfx.js';
import { SHEEN_STEPS, buildHero, buildLids, buildPet, bytesOf, drawHero, drawPet, petFiles, polish, scrap, weaponAt } from './puppet.js';
import { every, fineness, strain } from './clock.js';
import { PETS } from '../data/pets.js';
import { resize } from '../core/shrink.js';
import { STANDINS, standinFor } from '../data/standins.js';
const { w: W, h: H } = CANVAS, TICK = 120, FX_TICK = 80, FX_FRAMES = 16, ROOM = 40e6; // ROOM: bytes of artwork kept ready
const files = new Map(), waiting = new Map(), live = new Set(), compose = createComposer();
// The preview build can hand over the files directly instead of fetching them.
const surface = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, w), height: Math.max(1, h) });
// THE ONE RULE HERE: once a canvas has been copied to another, it is never changed again. iPhones may copy late, and then the copy shows
// whatever the canvas holds by that time. A shared canvas once put the hat slot's sample where the hero's head belonged.
// So pictures that never move are written pixel by pixel and copy nothing, and the parts of a moving hero (ui/puppet.js) are painted once and only read after that.
// Phones give all canvases together a fixed amount of memory and free it late, so canvases are handed back as soon as late copies are done.
const free = s => { if (s) s.width = s.height = 0; };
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
    fetchArt(path, canvas?.large).then(done, async () => { console.warn('Missing artwork', path); await standin(path); done(null); later(path); });
  }
  if (canvas) set.add(canvas);
  return null;
}
const loaded = path => files.has(path);
// A dropped connection or a full memory is no reason to leave an item off the hero, so a picture gets several tries.
const PAUSES = [250, 800, 2000], PATIENCE = 8000, wait = ms => new Promise(ok => setTimeout(ok, ms));
const inTime = job => { let t; return Promise.race([job, new Promise((_, no) => { t = setTimeout(() => no(new Error('slow')), PATIENCE); })]).finally(() => clearTimeout(t)); };
async function fetchArt(path, first) {
  for (let n = 0; ; n++) try {
    const img = new Image(); if (first) img.fetchPriority = 'high'; img.src = source(path); // unpacked away from the main thread, so scrolling stays smooth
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
let scratch; // plain memory for one hero at true size
// The finished pixels of a hero.
function pixels(who, eq, options, v, z) {
  const draw = (into, o) => compose(who, eq, p => read(p), { ...o, room: HEADROOM, rows: [v[1] + HEADROOM, v[1] + v[3] + HEADROOM], into });
  // A picture with room at its sides: the artwork ends there, so it is drawn at its own width and set in the middle.
  if (v[0] < 0) { const inner = pixels(who, eq, options, [0, v[1], W, v[3]], z), wide = new ImageData(Math.round(v[2] * z), inner.height), a = new Uint32Array(inner.data.buffer), b = new Uint32Array(wide.data.buffer), off = Math.round(-v[0] * z); for (let y = 0; y < inner.height; y++) b.set(a.subarray(y * inner.width, (y + 1) * inner.width).subarray(0, wide.width - off), y * wide.width + off); return wide; }
  const px = draw(scratch ??= new Uint32Array(W * (H + HEADROOM)), options);
  if (options.tuck) closer(px, options.tuck, v);
  const image = new ImageData(Math.round(v[2] * z), Math.round(v[3] * z));
  resize(px, W, v[0], v[1] + HEADROOM, v[2], v[3], image.width, image.height, new Uint32Array(image.data.buffer));
  if (options.env) tinted(image.data, options.env);
  return image;
}
// The color of the place without the modelling of it: quick, for a hero whose lit parts are still being made.
function tinted(d, { amb, key }) { const by = [0, 1, 2].map(i => Uint8ClampedArray.from({ length: 256 }, (_, v) => v * (amb[i] + key.power * .8 * key.color[i]))); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { d[i] = by[0][d[i]]; d[i + 1] = by[1][d[i + 1]]; d[i + 2] = by[2][d[i + 2]]; } }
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
// Legendary and Mythic things catch the light: every few seconds a band of it crosses them, and only the parts of them that show.
const GREAT = { legendary: ['#fff0b8', '#ffd35c'], mythic: ['#ffd9f0', '#ff8ad0', '#9fe8ff'] }, SHEEN_EVERY = 5200, SHEEN_LASTS = 1120;
const greatIn = eq => Object.entries(eq).filter(([slot, id]) => !['aura', 'pet'].includes(slot) && GREAT[BY_ID[id]?.rarity]).map(([slot, id]) => [slot, BY_ID[id].rarity]);
function strip(g, path, frame, v, z) {
  const f = files.get(path); if (!f?.img) return; f.used = performance.now();
  const fw = frameWidth(path); g.drawImage(f.img, fw * frame, 0, fw, f.h, (CANVAS.center - fw / 2 - v[0]) * z, -v[1] * z, fw * z, f.h * z);
}
const FX = ['fx/level-up.behind.png', 'fx/level-up.front.png'];

// The puppets on hand. A redraw of the page finds its hero here and goes on in the middle of a breath. Nothing is composed twice.
const puppets = new Map(), SPARE = 4;
function puppet(key, make) {
  let p = puppets.get(key); if (p) { puppets.delete(key); puppets.set(key, p); return p; }
  p = make(); if (p) puppets.set(key, p); return p;
}
function clearOut(all) { const used = new Set([...live].flatMap(c => [c.keyH, c.keyP])); let spare = 0; for (const [k, p] of [...puppets].reverse()) if (!used.has(k) && ++spare > (all ? 0 : SPARE)) { puppets.delete(k); scrap(p); } }
export const memory = () => ({ puppets: puppets.size, bytes: [...puppets.values()].reduce((n, p) => n + bytesOf(p), 0), living: live.size });

// ---- what heroes and pets are doing right now. It belongs to the hero and not to a canvas, so it survives every redraw of the page.
const deeds = new Map(); // role: { kind, at, next }. at is empty until somebody can see it
const LINE = { nod: 2, cheer: 3, party: 4 }, line = k => LINE[k] ?? 1, ended = new Map();
function begin(role, kind) {
  const d = deeds.get(role); if (d && (d.at === null || performance.now() - d.at < ACTS[d.kind])) { if (d.at === null ? line(kind) > line(d.kind) : kind !== d.kind) d.at === null ? d.kind = kind : d.next = kind; return; } // one thing at a time, so nothing jumps
  deeds.set(role, { kind, at: null, asked: performance.now() });
}
function doing(role, now) {
  let d = deeds.get(role); if (!d) return null; if (d.at === null) { if (now - d.asked > 12000) { deeds.delete(role); return null; } d.at = now; }
  if (now - d.at >= ACTS[d.kind]) { if (!d.next) { deeds.delete(role); ended.set(role, now); return null; } deeds.set(role, d = { kind: d.next, at: now }); }
  return { kind: d.kind, since: now - d.at };
}
// A tap on the hero uses what they hold in the way it is meant to be used, see data/handling.js. With empty hands they wave.
export function swingHeld(c) { if (c?.whose) { begin(c.whose, handlingOf(c.spec?.eq.held).way); if (c.spec?.eq.pet) notice(c.spec.eq.pet); } }
// Something good happened: 'cheer', or 'party' for something great. The player's own hero is glad about it.
export const heroFeels = kind => begin('me', kind);

// The last finished picture of the player's own hero for each kind of frame. While new artwork is on its way, the new canvas shows
// that one, so the hero never vanishes between two outfits. It steps aside only when the new picture is complete. Pictures that show
// something by name never borrow: an old item under a new name would be a lie, so they say that they are loading.
const finished = new Map(), frameOf = (c, spec) => spec.rich && !spec.solo && !c.closest('.hero-card, #cast, .preview, .setpic, .roomview, [data-item]') ? (spec.view[3] > 500 ? 'whole' : spec.view.join()) : null;
function borrow(c, spec, z) {
  const old = c.stale === undefined && finished.get(frameOf(c, spec)); if (!old) return; c.stale = false;
  const pick = l => l.slot !== 'aura', paths = filesOf(layersOf(old.who, old.eq).filter(pick)); if (!paths.every(loaded)) return;
  const v = spec.view, small = Math.min(z, 1), image = pixels(old.who, old.eq, { pick }, v, small); c.width = image.width; c.height = image.height; c.getContext('2d').putImageData(image, 0, 0); c.stale = true; c.dataset.stale = '';
}
const isCalm = () => document.documentElement.classList.contains('calm') || reduced.matches, reduced = matchMedia('(prefers-reduced-motion: reduce)');
const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; return Math.abs(h) % 97; };
const lightOf = spec => spec.light && LIGHT[spec.light] && graphics() !== 'low' ? LIGHT[spec.light] : null;
// How far this item may be lifted in this movement before it leaves the picture. Worked out once for each hero and movement.
function fitting(p, kind, v) {
  const key = `${kind}|${v[1]}`, known = (p.fits ??= {})[key]; if (known) return known; const q = p.held[0], ends = [[q.x, q.y], [q.x + q.w, q.y]];
  const inside = (fit, round, ok) => { for (let t = 60; t < ACTS[kind]; t += 40) { const m = weaponAt(p, heroPose(0, { held: true, free: p.free, fit, round, simple: true, what: { kind, since: t } })); if (!ends.every(e => ok(spot2(m, e)))) return false; } return true; };
  const first = (list, f) => list.find(f) ?? list.at(-1), round = first([1, .9, .8, .7, .6, .5, .4], r => inside(1, r, ([x]) => x < Math.max(v[0] + v[2] - 3, q.x + q.w + 12))), fit = first([1, .85, .7, .55, .4, .25, .1], f => inside(f, round, ([, y]) => y > Math.min(v[1] + 3, q.y - 12))); return p.fits[key] = { fit, round };
}
// Gets a canvas ready: its files, its size and its puppet. True when there is something to show. A dressed hero comes here again only to be resized.
function dress(c) {
  const spec = c.spec ??= JSON.parse(c.dataset.hero), v = spec.view, box = c.box ??= c.getBoundingClientRect(), real = (Math.min(box.width / v[2], box.height / v[3]) || .5) * devicePixelRatio, fit = zoomFor(real);
  // What moves is drawn at the very size it is shown, so nothing is scaled twice. What stands still keeps whole pixels.
  const z = !spec.rich ? fit : isCalm() ? Math.max(1, fit) : Math.max(.5, Math.round(Math.min(2, real) * fineness() * 32) / 32);
  const aura = spec.eq.aura && `items/aura/${spec.eq.aura}.png`, alone = l => !spec.solo || (l.slot === spec.solo && !l.tint), rig = spec.rich && spec.eq.pet ? petFiles(spec.eq.pet) : [], lit = spec.rich ? lightOf(spec) : null;
  if (c.zoom === z && c.dressed && c.lit === lit) return true;
  // The whole hero appears at once, never half dressed.
  const paths = [...filesOf(layersOf(spec.who, spec.eq).filter(alone)), ...rig]; for (const p of paths) read(p, c); if (!paths.every(loaded)) { if (!c.dressed) borrow(c, spec, z); return false; }
  if (aura && !loaded(aura)) read(aura, c); if (spec.fx) for (const p of FX) read(p, c);
  const held = spec.eq.held && files.get(`items/held/${spec.eq.held}.png`), spin = held ? Math.max(1, Math.floor(held.w / WIDE)) : 1, part = paths.some(p => files.get(p) === null); c.toggleAttribute('data-missing', part);
  if (!spec.solo && !filesOf(layersOf(spec.who, spec.eq)).filter(p => ['body', 'head'].includes(standinFor(p))).every(p => read(p))) throw new Error('no body yet'); // never a hero without a head
  if (!spec.rich) { c.width = Math.round(v[2] * z); c.height = Math.round(v[3] * z); } delete c.dataset.stale;
  const frame = frameOf(c, spec); if (frame && !c.closest('[data-item]')) finished.set(frame, spec); // trying something on is not what the hero looks like
  if (!spec.rich) { // small pictures never move, and a full shop holds hundreds, so they keep nothing but their own pixels
    const g = pen(c, z), still = l => alone(l) && l.slot !== 'aura', draw = () => pixels(spec.who, spec.eq, { pick: still, tuck: spec.tuck }, v, z);
    g.putImageData(part ? draw() : finishedPic(`${z}|${spin}|${c.dataset.hero}`, draw), 0, 0);
    g.globalCompositeOperation = 'destination-over'; shadow(g, spec, z); if (aura) strip(g, aura, 0, v, z); g.globalCompositeOperation = 'source-over';
    c.zoom = z; c.dressed = true; c.dataset.ready = ''; return false;
  }
  const k = fit > 1 ? 2 : 1, { pet, aura: _, ...worn } = spec.eq, same = `${k}|${lit ? spec.light : ''}|${part ? c.dataset.hero + (c.nth ??= ++nth) : ''}`, { petGear, dye, ...look } = spec.who;
  const keyH = spec.solo ? null : `${same}|${JSON.stringify([look, worn, dye])}`, keyP = pet && (!spec.solo || spec.solo === 'pet') ? `${same}|pet|${JSON.stringify([pet, petGear, look.build, look.frame])}` : null, great = v[3] > 500 && graphics() !== 'low' ? greatIn(spec.eq) : [];
  // A new look is shown at once as a plain picture, in the right light. The hero that moves is built behind it, a little in every frame, and then takes its place.
  // A look that is replaced in the meantime, as with Randomize pressed again and again, is dropped halfway.
  if (keyH && !puppets.has(keyH)) {
    if (c.still !== c.dataset.hero + z) { const flat = Math.min(z, 1); c.width = Math.round(v[2] * flat); c.height = Math.round(v[3] * flat); const g = c.getContext('2d'); g.putImageData(pixels(spec.who, spec.eq, { pick: l => l.slot !== 'aura', env: lit }, v, flat), 0, 0); g.globalCompositeOperation = 'destination-over'; shadow(g, spec, flat); if (aura && loaded(aura)) strip(g, aura, 0, v, flat); c.still = c.dataset.hero + z; c.dataset.ready = c.dataset.still = ''; }
    c.zoom = 0; c.dressed = false; c.hero = c.pet = null;
    construct(keyH, c, () => buildHero(compose, read, { who: spec.who, eq: worn }, { env: lit, k, spin, great, colors: GREAT })); return false;
  }
  c.width = Math.round(v[2] * z); c.height = Math.round(v[3] * z); c.still = null; delete c.dataset.still; c.hero = keyH && puppet(keyH, () => null); c.pet = keyP && puppet(keyP, () => buildPet(compose, read, { who: spec.who, eq: { pet } }, { env: lit, k }));
  c.keyH = keyH; c.keyP = keyP; c.lit = lit; c.k = k; c.zoom = z; c.fine = fineness(); c.dressed = true; c.last = ''; c.whose ??= !c.closest('#cast, .hero-card, .wishpic, .setpic') ? 'me' : c.dataset.hero; c.seed ??= c.whose === 'me' ? 0 : hash(c.whose); clearOut(); return true;
}
let nth = 0;
// Heroes under construction. One step a frame, or as many as fit into a few milliseconds.
const sites = new Map(); let digging = false, lastSite = -1e9;
// When looks follow each other quickly, building waits until the pressing stops.
const rushed = () => { const now = performance.now(), quick = now - lastSite < 900; lastSite = now; return quick ? now + 350 : now; };
function construct(key, c, start) {
  const s = sites.get(key); if (s) { s.for.add(c); return; } sites.set(key, { for: new Set([c]), start, job: null, slow: 0, from: rushed() }); if (digging) return; digging = true;
  requestAnimationFrame(function dig() {
    const stop = performance.now() + 5;
    do {
      const [key, s] = sites.entries().next().value ?? []; if (!key) break; const wanted = [...s.for].filter(x => x.isConnected); if (!wanted.length) { sites.delete(key); continue; } if (performance.now() < s.from) break;
      try { s.job ??= s.start(); const { done, value } = s.job.next(); if (!done) continue; sites.delete(key); puppets.set(key, value); for (const x of wanted) attempt(x); }
      catch (e) { sites.delete(key); if ((s.slow = (wanted[0].fails = (wanted[0].fails ?? 0) + 1)) < 6) { clearOut(true); setTimeout(() => { for (const x of wanted) if (x.isConnected) queue(x); }, 150 * s.slow); } else console.warn('Could not build a hero', e.message); }
    } while (performance.now() < stop);
    if (sites.size) requestAnimationFrame(dig); else digging = false;
  });
}
// Eyelids are made when the first blink is due, and only if the closed eyes are there. Until then the hero simply does not blink.
function lids(c, p, spec) { const who = { ...spec.who, eyes: 'closed' }, paths = filesOf(layersOf(who, spec.eq)); for (const q of paths) read(q); if (!paths.every(loaded)) return; p.lids = buildLids(compose, q => read(q), spec, { env: c.lit, k: c.k }); if (p.lids) p.all.push(p.lids); }
// One picture of a hero at one moment. Everything in it follows from the time.
function show(c, now) {
  const spec = c.spec, v = spec.view, z = c.zoom, calm = isCalm(), low = graphics() === 'low', simple = low || strain() > 1, p = c.hero, pet = c.pet, id = spec.eq.pet;
  const aura = spec.eq.aura && files.get(`items/aura/${spec.eq.aura}.png`), count = aura ? Math.max(1, Math.floor(aura.w / WIDE)) : 1, beat = calm ? 0 : Math.floor(now / TICK), fx = spec.fx && !calm && FX.every(loaded) ? Math.floor((now - (c.fxAt ??= now)) / FX_TICK) : FX_FRAMES;
  const mood = pet && feeling(id, now), sign = mood && now - mood.shown < MOOD_FOR ? calm ? 3 : (now - mood.shown) / 90 : -1;
  if (calm) { const key = `${sign}|${!!aura}|${z}`; if (c.last === key) return; c.last = key; } else c.last = '';
  const g = c.pen?.canvas === c ? c.pen : c.pen = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false;
  if (aura) strip(g, `items/aura/${spec.eq.aura}.png`, beat % count, v, z); if (fx < FX_FRAMES) strip(g, FX[0], fx, v, z);
  const base = [z, 0, 0, z, -v[0] * z, -v[1] * z]; let wield, flying;
  g.imageSmoothingEnabled = !calm || z % 1 > 0; g.imageSmoothingQuality = 'low';
  if (p) {
    const what = calm ? null : doing(c.whose, now), held = !!p.held.length, hold = c.hold ??= handlingOf(spec.eq.held), how = { seed: c.seed, held, idle: hold.idle, sway: hold.sway, quiet: smooth((now - (ended.get(c.whose) ?? -1e9)) / 700), grounded: p.grounded, free: p.free, simple, ...(what && held && p.tip ? fitting(p, what.kind, v) : {}) }, pose = calm ? STILL : heroPose(now, { ...how, what });
    if (p.blinks && p.lids === undefined && pose.lid > 0) lids(c, p, spec);
    if (!calm && p.dull && strain() < 2 && now - (p.since ??= now) > 700) polish(p);
    const gleam = p.sheen && !calm && strain() < 2 ? now % SHEEN_EVERY : 1e9, fx = held && !low && what && p.tip && WAYS[what.kind]?.fx, where = ago => weaponAt(p, ago ? heroPose(now - ago, { ...how, what: { ...what, since: what.since - ago } }) : pose);
    if (fx) flying = () => { const tip = spot2(where(0), p.tip); if (fx === 'dust') { const q = p.held[0]; dust(g, base, what.since, hold.tones, spot2(where(0), [p.joints.grip[0], q.y + q.h - 6])); } else if (fx !== 'arc') sparks(g, base, fx, what.since, ACTS[what.kind], hold.tones, tip, ago => spot2(where(ago), p.tip), spot2(where(0), p.joints.grip)); };
    shadow(g, spec, z, pose); wield = drawHero(g, base, p, pose, { frame: beat, sheen: gleam < SHEEN_LASTS ? Math.floor(gleam / SHEEN_LASTS * SHEEN_STEPS) : -1, before: fx === 'arc' ? () => arc(g, base, what.kind, what.since, hold.tones, p.joints.grip, p.tip, where) : null, simple }); wield();
  }
  if (pet) {
    const t = now + hash(id) * 137, at = mood && { ...mood, at: mood.at + hash(id) * 137 }, pose = calm ? [0, 0, 0, 0, 0, 0, 0] : petPose(id, t, at); if (!p) shadowOf(g, pet, base, pose);
    const spot = drawPet(g, base, pet, t, pose, { calm, simple, busy: !!at && t - at.at < answerTime(id, at.kind, at.way), lid: calm ? 0 : petLids(id, t, at) });
    flying?.(); g.setTransform(1, 0, 0, 1, 0, 0); around(g, id, spot, v, z, !calm && !low && strain() < 2 && hasAir(id) ? petAir(id, t) : [], sign, mood?.kind);
  } else flying?.();
  g.setTransform(1, 0, 0, 1, 0, 0); if (fx < FX_FRAMES) { g.imageSmoothingEnabled = false; strip(g, FX[1], fx, v, z); }
  c.dataset.ready ??= '';
}
function paint(c) { if (dress(c)) show(c, performance.now()); }

// Something happened that a pet has a feeling about: 'petted', 'played', 'cheer' or 'party'. Every living picture of it answers. See ui/petmoves.js.
// The same thing again, while it is still answering, is remembered once and comes after. Something else melts into it from wherever the pet is at that moment.
let any = null, ways = 0, glanced = -1e9; const moods = new Map();
// Now and then a pet looks up at what its hero is doing. Not every time, and not while it is busy with something of its own.
function notice(id) { const now = performance.now(), m = moods.get(id); if (!PETS[id] || now - glanced < 9000 || m?.at && now - m.at < 5000 || Math.random() < .4) return; glanced = now; petFeels('noticed', id); }
export function petFeels(kind, pet) {
  const now = performance.now(); if (!pet) { any = { kind, at: now }; for (const id of moods.keys()) petFeels(kind, id); return; }
  const m = moods.get(pet), t = now + hash(pet) * 137, off = hash(pet) * 137, busy = m && now - m.at < answerTime(pet, m.kind, m.way);
  if (busy && m.kind === kind) { m.again = true; if (now - m.shown > 700) m.shown = now; return; }
  moods.set(pet, { kind, way: ways++, at: now, shown: now, from: petPose(pet, t, m && { ...m, at: m.at + off }) });
}
function feeling(id, now) {
  let m = moods.get(id); if (!m && any && now - any.at < 400) moods.set(id, m = { kind: any.kind, at: any.at, shown: any.at, from: null });
  if (m && !m.at) return null; if (!m) { moods.set(id, { kind: '', at: 0, shown: 0 }); return null; }
  const over = now - m.at - answerTime(id, m.kind, m.way); if (over > 0 && m.again) moods.set(id, m = { kind: m.kind, way: ways++, at: now, shown: now, from: null }); return over > 3000 && now - m.shown > MOOD_FOR ? null : m;
}
// What floats around a pet, and the little signs over its head.
function around(g, id, { x: px0, floor: f0, up }, v, z, air, sign, kind) {
  const at = PETS[id], x = (px0 - v[0]) * z, floor = (f0 - v[1]) * z;
  for (const [ax, ay, size, color, cross] of air) { const u = Math.max(1, Math.round(2 * z)), X = Math.round(x + ax * z), Y = Math.round(floor + (ay - up * 2) * z); g.fillStyle = color; if (cross) { g.fillRect(X - u, Y, u * 3, u); g.fillRect(X, Y - u, u, u * 3); } else g.fillRect(X, Y, Math.max(1, Math.round(size * u * .7)), Math.max(1, Math.round(size * u * .7))); }
  const list = signsFor(id, kind); if (sign < 0 || !list) return;
  const px = Math.max(1, Math.round(3 * z)), top = ((at?.top[1] ?? 430) - v[1]) * z;
  for (let n = 0; n < 3; n++) { const t = sign - n * 5; if (t < 0 || t > 14) continue; const m = n * 2 % list.length, rows = list[m], ox = Math.round(x + [-1, 1, 0][n] * 11 * px - 3.5 * px), oy = Math.max(px, Math.round(top - (5 + t * .9) * px));
    g.globalAlpha = Math.min(1, t * 2, (14 - t) * .7); for (const [d, color] of [[1, '#2a1638'], [0, list[m + 1]]]) { g.fillStyle = color; rows.forEach((r, y) => { for (let i = 0; i < 7; i++) if (r[i] === '#') g.fillRect(ox + (i - d) * px, oy + (y - d) * px, px * (1 + 2 * d), px * (1 + 2 * d)); }); } g.globalAlpha = 1; }
}
const SHADOW = Array.from({ length: 10 }, (_, i) => [582 + i * 2, Math.round(116 * Math.sqrt(1 - ((i - 4.5) / 5.6) ** 2))]); // a soft oval under the feet
function shadow(g, { view: v, solo }, z) { if (v[3] > 500 && !solo) for (const [y, r] of SHADOW) { g.fillStyle = 'rgba(10,4,24,.45)'; g.fillRect((CANVAS.center - r - v[0]) * z, (y - v[1]) * z, r * 2 * z, 2 * z); } }
function shadowOf(g, pet, base, [up, side]) { const k = 1 - Math.min(.4, Math.max(0, up) * .03); g.setTransform(...base); g.fillStyle = 'rgba(10,4,24,.32)'; for (let i = 0; i < 7; i++) { const r = Math.round(62 * k * Math.sqrt(1 - ((i - 3) / 3.7) ** 2)); g.fillRect(pet.x + side * 2 - r, 587 + i * 2, r * 2, 2); } }

// Visible heroes are painted before the browser shows the page, so nothing flickers. The rest wait for scrolling.
// The browser skips what is inside a shop card until the card is on screen, so there the card is watched in place of its picture.
const near = new IntersectionObserver(list => { for (const { target: x, isIntersecting } of list) if (isIntersecting) { near.unobserve(x); for (const c of x.matches('canvas') ? [x] : x.querySelectorAll('canvas[data-hero]')) if (!('ready' in c.dataset)) queue(c); } }, { rootMargin: '900px' }), watched = c => c.closest('.item') ?? c;
const resized = new ResizeObserver(list => { for (const e of list) { e.target.box = e.contentRect.width ? e.contentRect : null; if (e.target.dressed) attempt(e.target); } });
const seen = new IntersectionObserver(list => { for (const e of list) e.target.off = !e.isIntersecting; }, { rootMargin: '40px' }); // what nobody can see does not move
let todo = new Set(), booked = false;
function queue(c) {
  todo.add(c); if (booked) return; booked = true;
  requestAnimationFrame(function run() {
    const stop = performance.now() + 10;
    // The hero comes before any thumbnail, and what is no longer on the page is not painted at all.
    for (const x of [...todo].sort((a, b) => b.large - a.large)) { todo.delete(x); if (x.isConnected) attempt(x); if (performance.now() > stop) break; }
    if (todo.size) requestAnimationFrame(run); else booked = false;
  });
}
// One picture that cannot be painted must never stop the ones after it. Out of memory is the usual reason, so it frees some and tries again.
function attempt(c) {
  try { paint(c); c.tries = 0; } catch (e) {
    c.zoom = 0; for (const x of live) if (!x.isConnected) drop(x); clearOut(true);
    c.tries = (c.tries ?? 0) + 1; if (c.tries < 6) setTimeout(() => c.isConnected && queue(c), 150 * c.tries); else console.warn('Could not paint a hero', e.message);
  }
}
const drop = c => { live.delete(c); todo.delete(c); for (const set of waiting.values()) set.delete(c); resized.unobserve(c); seen.unobserve(c); near.unobserve(c); c.hero = c.pet = c.keyH = c.keyP = null; c.dressed = false; free(c); };
function adopt(changes = []) {
  for (const m of changes) for (const n of m.removedNodes) if (n.nodeType === 1) for (const c of n.matches('canvas[data-hero]') ? [n] : n.querySelectorAll('canvas[data-hero]')) if (!c.isConnected) drop(c);
  // Plain pictures say that they are loading in the same way. One that is ready already, because it was shown before, never does.
  for (const m of document.images) if (!m.complete && !('loading' in m.dataset)) { m.dataset.loading = ''; const done = () => { delete m.dataset.loading; }; m.addEventListener('load', done, { once: true }); m.addEventListener('error', done, { once: true }); }
  // Loading panels all shine in step, so a list that is drawn again does not start its waiting over and look empty.
  document.documentElement.style.setProperty('--beat', `${-(performance.now() % 1400) | 0}ms`);
  const heroes = [], small = [], stop = performance.now() + 24;
  for (const c of document.querySelectorAll('canvas[data-hero]:not([data-seen])')) {
    c.dataset.seen = ''; const b = c.getBoundingClientRect(), rich = c.large = c.dataset.hero.includes('"rich":true');
    if (rich) { live.add(c); c.box = b.width ? b : null; resized.observe(c); seen.observe(c); }
    if (rich) heroes.push(c); else if (b.bottom > 0 && b.top < innerHeight && b.height) small.push(c); else near.observe(watched(c));
  }
  for (const c of heroes) attempt(c); for (const c of small) performance.now() < stop ? attempt(c) : queue(c);
}
// Fetches the artwork of things the player is likely to put on next, a piece at a time while nothing else is going on.
export function warm(items) {
  const rest = [...new Set(items)].flatMap(c => filesOf(layersOf({}, { [c.slot]: c.id }).filter(l => l.slot === c.slot))).filter(p => !loaded(p) && !waiting.has(p)).slice(0, 120);
  const idle = globalThis.requestIdleCallback ?? (f => setTimeout(f, 200)), step = () => { const p = rest.shift(); if (!p) return; if (todo.size || waiting.size > 3) return setTimeout(step, 400); read(p); idle(step); }; idle(step);
}
export function startHeroes() {
  new MutationObserver(list => adopt(list)).observe(document.body, { childList: true, subtree: true }); adopt();
  // Heroes behind an open dialog wait. They go on from the time, so nobody notices that they did.
  every('hero', now => { const open = document.querySelector('dialog[open]'); for (const c of live) { if (!c.isConnected) { drop(c); continue; } if (c.off || (open && !open.contains(c))) continue; if (c.dressed) try { if (c.lit !== lightOf(c.spec) || c.fine !== fineness()) attempt(c); else show(c, now); } catch { c.dressed = false; queue(c); } } });
}
