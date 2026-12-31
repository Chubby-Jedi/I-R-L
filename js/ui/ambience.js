// The living part of a background: one small pixel canvas laid over the scene and behind the hero.
// Everything is worked out from the clock, so nothing is stored, and any number of canvases stay in step.
import { AMBIENCE } from '../data/ambience.js';
import { WATER } from '../data/water.js';
import { still } from './dom.js';
import { density, graphics } from './graphics.js';
import { every, strain } from './clock.js';
const W = 480, H = 300, TAU = Math.PI * 2;
const dice = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }; // the same number for the same input
const flicker = (t, i) => .72 + .16 * Math.sin(t * 7.3 + i * 5) + .12 * Math.sin(t * 13.7 + i * 9);
const wrap = (v, m) => ((v % m) + m) % m;
const FINE = 2, half = v => Math.round(v * FINE) / FINE; // two real pixels for every place, like the paintings
const dot = (g, x, y, c, w = 1, h = w) => { g.fillStyle = c; g.fillRect(half(x), half(y), w, h); };

// Each kind of drifting thing: how it moves and how it looks. p runs from 0 to 1 over one trip.
const DRIFT = {
  firefly(g, p, i, t, c) { const on = Math.sin(t * (1.1 + dice(i) * .9) + i * 3); if (on < -.1) return; const x = p.x + Math.sin(t * .5 + i) * 14, y = p.y + Math.cos(t * .37 + i * 2) * 9; g.globalAlpha = .22 * Math.max(0, on); dot(g, x - 2, y - 2, c, 6); g.globalAlpha = Math.min(1, on + .3); dot(g, x, y, c, 2); },
  mote(g, p, i, t, c) { g.globalAlpha = .25 + .4 * Math.abs(Math.sin(t * .8 + i * 2)); dot(g, p.x + Math.sin(t * .4 + i) * 12, p.y - wrap(t * (2 + dice(i) * 4), 40) + 20, c, dice(i + 9) > .7 ? 2 : 1); },
  leaf(g, p, i, t, c) { const x = wrap(p.x + t * (9 + dice(i) * 9), p.w), y = wrap(p.y + t * (10 + dice(i + 4) * 10), p.h), turn = Math.sin(t * 3 + i); const a = p.ox + x + Math.sin(t * 1.4 + i) * 9, b = p.oy + y; if (turn > 0) { dot(g, a, b + .5, c, 4, 1); dot(g, a + .5, b, c, 2.5, 2); } else { dot(g, a + .5, b, c, 1, 3); dot(g, a, b + .5, c, 2, 2); } g.globalAlpha = .35; dot(g, a + .5, b + 1, '#1a1024', turn > 0 ? 3 : 1, .5); },
  petal(g, p, i, t, c) { const x = wrap(p.x + t * (5 + dice(i) * 7), p.w), y = wrap(p.y + t * (7 + dice(i + 4) * 7), p.h); const a = p.ox + x + Math.sin(t * 1.2 + i) * 8, b = p.oy + y; if (Math.sin(t * 2 + i) > 0) { dot(g, a + .5, b, c, 2, 2); dot(g, a, b + .5, c, 3, 1); } else dot(g, a, b, c, 1.5, 2); g.globalAlpha = .6; dot(g, a + .5, b, '#ffffff', .5); },
  snow(g, p, i, t, c) { const near = dice(i + 7), y = wrap(p.y + t * (12 + near * 22), p.h); g.globalAlpha = .55 + near * .45; dot(g, p.ox + wrap(p.x + Math.sin(t * .6 + i) * 12 + t * 4, p.w), p.oy + y, c, near > .75 ? 3 : near > .4 ? 2 : 1); },
  ember(g, p, i, t, c) { const life = wrap(t * (.1 + dice(i) * .14) + dice(i + 5), 1); g.globalAlpha = 1 - life; dot(g, p.x + Math.sin(t * 1.8 + i) * 6, p.oy + p.h * (1 - life), c, life < .4 ? 2 : 1); },
  bubble(g, p, i, t, c) { const y = p.oy + p.h - wrap(p.y + t * (14 + dice(i) * 16), p.h), x = Math.round(p.x + Math.sin(t * 1.5 + i) * 4), r = dice(i + 3) > .6 ? 4 : 3; g.globalAlpha = .75; dot(g, x + 1, y, c, r - 2, 1); dot(g, x + 1, y + r - 1, c, r - 2, 1); dot(g, x, y + 1, c, 1, r - 2); dot(g, x + r - 1, y + 1, c, 1, r - 2); },
  smoke(g, p, i, t, c) { const life = wrap(t * .07 + i / 6, 1), r = 4 + life * 9; g.globalAlpha = .26 * (1 - life) * Math.min(1, life * 6); dot(g, p.x + life * 16 - r / 2, p.oy + p.h * (1 - life), c, Math.round(r), Math.round(r * .6)); },
  cloud(g, p, i, t, c) { const x = wrap(p.x + t * (3 + i), p.w + 160) - 80, w = 60 + i * 12; g.globalAlpha = .28; for (const [dx, dy, dw, dh] of [[0, 4, w, 4], [w * .15, 1, w * .5, 4], [w * .4, -2, w * .3, 4]]) dot(g, p.ox + x + dx, p.y + dy, c, Math.round(dw), dh); },
  drip(g, p, i, t, c) { const life = wrap(t * .28 + i / 3, 1); if (life < .5) dot(g, p.x, p.oy + p.h * (life * 2) ** 2, c, 1, 4); else { const r = (life - .5) * 26; g.globalAlpha = 1 - (life - .5) * 2; dot(g, p.x - r, p.oy + p.h, c, Math.max(1, Math.round(r * 2)), 1); } },
};
const EFFECT = {
  light(g, t, { at, color, slow, deep = 1 }) {
    at.forEach(([x, y, r], i) => { const f = slow ? .7 + .3 * Math.sin(t * 1.3 + i * 1.7) : flicker(t, i); for (const [k, a] of [[1, .05], [.68, .07], [.4, .1]]) { g.fillStyle = `rgba(${color},${(a * f * deep).toFixed(3)})`; disc(g, x, y, Math.round(r * k * (.9 + .1 * f))); } });
  },
  drift(g, t, { kind, n, colors, area: [ox, oy, w, h] }) {
    n = Math.ceil(n * density() * [1, .7, .4, .3, .3][strain()]); for (let i = 0; i < n; i++) { const x = dice(i + 1) * w, y = dice(i + 51) * h, own = kind === 'leaf' || kind === 'petal' || kind === 'snow'; g.globalAlpha = 1; DRIFT[kind](g, { x: own ? x : ox + x, y: own || kind === 'bubble' ? y : oy + y, ox, oy, w, h }, i, t, colors[i % colors.length]); }
  },
  // Water carries its reflections along: every line of the painting slides a little to and fro, more so toward the front.
  // Only open water moves (data/water.js). Each stretch keeps clear of its ends, so what stands in front is neither bent nor dragged along.
  water(g, t, { areas }, img, id) {
    if (graphics() === 'low' || strain() > 1 || !img?.complete || !img.naturalWidth) return; const k = img.naturalWidth / W; g.globalAlpha = 1;
    areas.forEach(([, y, , h, power = 1], n) => { for (let j = 0; j < h; j += 1) {
      const dx = half(Math.sin(t * 2.1 + (y + j) * .9) * (.5 + j / h * 1.7) * power), row = WATER[id]?.[n]?.[j]; if (!dx || !row) continue;
      for (let i = 0; i < row.length; i += 2) { const x = row[i] + 3, w = row[i + 1] - 6; g.drawImage(img, x * k, (y + j) * k, w * k, k, x + dx, y + j, w, 1); }
    } });
  },
  twinkle(g, t, { n, area: [x, y, w, h], colors }) {
    for (let i = 0; i < n; i++) { const a = Math.sin(t * (.7 + dice(i) * 1.6) + i * 2.4); if (a < .35) continue; const px = x + dice(i + 21) * w, py = y + dice(i + 71) * h, c = colors[i % colors.length]; g.globalAlpha = a; dot(g, px, py, c); if (a > .88) { g.globalAlpha = .7; dot(g, px - 1, py, c, 3, 1); dot(g, px, py - 1, c, 1, 3); } }
  },
  glint(g, t, { n, area: [x, y, w, h], colors }) {
    for (let i = 0; i < n; i++) { const a = Math.sin(t * (1.2 + dice(i) * 1.8) + i * 2); if (a < .2) continue; const k = dice(i + 71); g.globalAlpha = a * .85; dot(g, x + dice(i + 21) * w + Math.sin(t + i) * 3, y + k * h, colors[i % colors.length], Math.round(2 + k * 7), 1); }
  },
  falls(g, t, { x, y, w, h, colors }) {
    for (let i = 0; i < w * 2; i++) { const len = 4 + Math.round(dice(i) * 6), at = wrap(dice(i + 9) * h + t * (34 + dice(i + 3) * 22), h); g.globalAlpha = .85; dot(g, x + i % w, y + at, colors[i % colors.length], 1, Math.min(len, h - at)); }
    for (let i = 0; i < 4; i++) { g.globalAlpha = .35 + .3 * Math.sin(t * 6 + i * 2); dot(g, x - 2 + i * (w + 3) / 4, y + h - 1 - i % 2, colors[0], 2); }
  },
  flame(g, t, { x, y, w, h }) {
    for (const [k, c, s] of [[1, '#ff7a2a', 0], [.7, '#ffb03a', 2], [.4, '#fff0a0', 5]]) for (let r = 0; r < h * k; r += 2) { const up = r / (h * k), half = w / 2 * k * Math.sin(Math.PI * (.22 + up * .78)) * (.85 + .15 * Math.sin(t * 11 + s)); g.globalAlpha = .5; if (half >= 1) dot(g, x - half + Math.sin(t * 8 + up * 5 + s) * up * w * .16, y - r, c, Math.round(half * 2), 2); }
  },
  rays(g, t, { at, color }) {
    at.forEach(([x, y, w, h], i) => { g.fillStyle = `rgba(${color},${(.05 + .035 * Math.sin(t * .6 + i * 2)).toFixed(3)})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * .6, y); g.lineTo(x + w * 1.6, y + h); g.lineTo(x + w * .4, y + h); g.fill(); });
  },
  aurora(g, t, { area: [x, y, w, h], color }) {
    for (let i = 0; i < w; i += 6) { const a = Math.max(0, Math.sin(i * .021 + t * .5) * Math.sin(i * .05 - t * .3)); g.fillStyle = `rgba(${color},${(a * .16).toFixed(3)})`; g.fillRect(x + i, y + 20 + Math.round(Math.sin(i * .02 + t * .2) * 12), 6, h * .7); }
  },
  // Weather that comes and goes: `lasts` seconds out of every `every`, fading in and out. The rest of the time it costs nothing.
  weather(g, t, { kind, n, colors, every, lasts, at = 0, floor = 170 }) {
    const now = wrap(t - at, every); if (now > lasts) return; const k = Math.min(1, now / 4, (lasts - now) / 4);
    for (let i = 0; i < n * k; i++) {
      const c = colors[i % colors.length], near = dice(i + 7);
      if (kind === 'rain') {
        const fall = floor + dice(i + 31) * (H - floor), y = wrap(dice(i + 51) * fall + t * (230 + near * 90), fall + 24), x = wrap(dice(i + 1) * W - y * .12, W);
        if (y < fall) { g.globalAlpha = (.28 + near * .3) * k; dot(g, x, y, c, 1, near > .5 ? 9 : 6); } else { g.globalAlpha = .5 * k * (1 - (y - fall) / 24); dot(g, x - 2, fall, c, 5, 1); }
      } else { // a gust: the same small things, all hurrying one way
        const x = wrap(dice(i + 1) * W + t * (70 + near * 70), W + 20) - 10, y = wrap(dice(i + 51) * H + t * 12, H) + Math.sin(t * 2.2 + i) * 7; g.globalAlpha = (.5 + near * .5) * k; dot(g, x, y, c, kind === 'snow' ? 2 : 3, 2);
      }
    }
  },
  comet(g, t, { every }) {
    const n = Math.floor(t / every), p = (t % every) / 1.1; if (p > 1) return; const x = 60 + dice(n) * 280 + p * 130, y = 10 + dice(n + 4) * 60 + p * 46;
    for (let i = 0; i < 16; i++) { g.globalAlpha = (1 - i / 16) * (1 - p); dot(g, x - i * 3, y - i, '#ffffff', i < 3 ? 2 : 1); }
  },
};
function disc(g, x, y, r) { for (let j = -r; j <= r; j += 2) { const half = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(x - half, y + j, half * 2, 2); } }

export const air = id => AMBIENCE[id] ? `<canvas class="scene pix air" data-air="${id}" width="${W * FINE}" height="${H * FINE}" aria-hidden="true"></canvas>` : '';
export function paintAir(c, t) {
  const g = c.getContext('2d'); g.setTransform(FINE, 0, 0, FINE, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.clearRect(0, 0, W, H); const img = c.parentElement?.querySelector(':scope > img.scene');
  for (const [name, options] of AMBIENCE[c.dataset.air] ?? []) { g.globalAlpha = 1; EFFECT[name](g, t, options, img, c.dataset.air); }
}
// As often as ui/clock.js allows, only for what is on screen, and never behind an open dialog. With reduced motion, one calm frame and then nothing.
export function startAmbience() {
  const all = new Set(), eye = new IntersectionObserver(list => { for (const e of list) e.target.on = e.isIntersecting; });
  const find = () => { for (const c of all) if (!c.isConnected) { all.delete(c); eye.unobserve(c); c.width = c.height = 0; } for (const c of document.querySelectorAll('canvas[data-air]')) if (!all.has(c)) { all.add(c); c.on = true; eye.observe(c); if (still()) paintAir(c, 2); } };
  new MutationObserver(find).observe(document.body, { childList: true, subtree: true }); find();
  every('air', now => {
    if (!all.size) return; const calm = still(), open = document.querySelector('dialog[open]');
    for (const c of all) { if (!c.on || (open && !open.contains(c)) || (calm && c.dataset.held)) continue; paintAir(c, calm ? 2 : now / 1000); if (calm) c.dataset.held = '1'; else delete c.dataset.held; }
  });
}
