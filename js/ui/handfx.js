// The light and the small things that fly when a hero uses what they hold: a drawn arc behind a blade, sparks at a staff, foam, notes, paint.
// Everything follows from the moment in time. Nothing here is ever a copy of the hero, so no second arm can appear.
const TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, rnd = n => { const x = Math.sin(n * 127.1 + 11.3) * 43758.5453; return x - Math.floor(x); };
export const on = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const NOTE = [[2, 0, 4, 1], [2, 0, 1, 5], [5, 0, 1, 4], [0, 4, 3, 2], [3, 3, 3, 2]];
// Square specks on a grid of art pixels, to match the artwork.
const dot = (g, x, y, s, c, a) => { if (a <= 0) return; g.globalAlpha = Math.min(1, a); g.fillStyle = c; const u = Math.max(2, Math.round(s * 1.5)); g.fillRect(Math.round(x - u / 2), Math.round(y - u / 2), u, u); };
const star = (g, x, y, s, c, a) => { dot(g, x, y, s, c, a); const r = s * 1.5; for (const [i, j] of [[r, 0], [-r, 0], [0, r], [0, -r]]) dot(g, x + i, y + j, s * .62, c, a * .8); };
const lamps = new Map();
function lamp(color) { let c = lamps.get(color); if (c) return c; c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }); const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, color); f.addColorStop(.35, color + '88'); f.addColorStop(1, color + '00'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); lamps.set(color, c); return c; }
const shine = (g, [x, y], r, color, a) => { if (a <= .02) return; g.globalAlpha = Math.min(1, a); g.globalCompositeOperation = 'lighter'; g.drawImage(lamp(color), x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; };

// Drawn before the item. where(ms ago) gives the item's matrix at that moment. grip and tip are places on the item.
export function arc(g, base, kind, since, tones, grip, tip, where) {
  const from = kind === 'smash' ? 440 : 262, to = kind === 'smash' ? 575 : 395; if (since < from || since > to + 130) return;
  const fade = since > to ? 1 - (since - to) / 130 : 1, n = 10, long = 110, outer = [], inner = [], mid = [];
  for (let i = 0; i <= n; i++) { const ago = Math.min(since - from, i / n * long + Math.max(0, since - to) * .6), m = where(ago), k = 1 - i / n, at = f => on(m, [grip[0] + (tip[0] - grip[0]) * f, grip[1] + (tip[1] - grip[1]) * f]); outer.push(at(1)); inner.push(at(1 - .5 * k)); mid.push(at(1 - .16 * k)); }
  g.setTransform(...base); const fill = (a, b, c, alpha) => { g.globalAlpha = alpha * fade; g.fillStyle = c; g.beginPath(); a.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); for (const p of [...b].reverse()) g.lineTo(...p); g.closePath(); g.fill(); };
  fill(outer, inner, tones[1], .34); fill(outer, mid, tones[0], .8); g.globalAlpha = 1;
}
// Drawn over everything else about the hero. at: where the tip is now, spots(ms ago): where it was.
export function sparks(g, base, fx, t, long, tones, at, spots, hand) {
  g.setTransform(...base); const [x, y] = at, tone = n => tones[n % tones.length];
  if (fx === 'cast') {
    if (t < 640) for (let i = 0; i < 10; i++) { const k = clamp((t - i * 28) / 420), a = i / 10 * TAU + k * 2.4, r = 62 * (1 - ease(k)); if (k > 0 && k < 1) dot(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 4, tone(i), k * 1.4); }
    shine(g, at, 30 + 46 * ease((t - 560) / 140), tones[1], ease(t / 560) * .55 * (1 - ease((t - 1000) / 500)) + .4 * clamp(1 - Math.abs(t - 690) / 130));
    if (t > 640) for (let i = 0; i < 16; i++) { const k = clamp((t - 640) / (620 + rnd(i) * 300)), a = i / 16 * TAU + rnd(i + 40) * .5, r = (26 + rnd(i + 9) * 62) * (1 - (1 - k) ** 3); if (k < 1) (i % 3 ? dot : star)(g, x + Math.cos(a) * r, y + Math.sin(a) * r * .86 + k * k * 26, i % 3 ? 4 : 5, tone(i), 1.5 * (1 - k)); }
  } else if (fx === 'foam') {
    if (t > 520) for (let i = 0; i < 9; i++) { const k = (t - 520 - i * 14) / 620, side = (rnd(i) - .5) * 84; if (k > 0 && k < 1) dot(g, x + side * k, y - 8 - Math.sin(k * 2.5) * (26 + rnd(i + 5) * 26) + k * k * 62, i % 3 ? 5 : 7, tone(i), 1.6 * (1 - k)); }
    if (t > 540 && t < 860) star(g, x + 16, y - 6, 7, '#fff6cf', (860 - t) / 200);
  } else if (fx === 'notes' || fx === 'call') {
    const start = fx === 'notes' ? 300 : 560; if (fx === 'call') for (let i = 0; i < 3; i++) { const k = ((t - start) / 420 - i * .33); if (t > start && t < 1330 && k > 0) { const f = k % 1; g.globalAlpha = (1 - f) * .8; g.strokeStyle = tones[0]; g.lineWidth = 4; g.beginPath(); g.arc(x, y + 6, 14 + f * 46, -Math.PI * .85, -Math.PI * .15); g.stroke(); } }
    for (let i = 0; i < 6; i++) { const k = (t - start - i * 230) / 950; if (k <= 0 || k >= 1) continue; const top = fx === 'notes' ? y + 78 : y - 8, nx = Math.round(x - 10 + (i % 2 ? 1 : -1) * (fx === 'notes' ? 58 + k * 16 : 34 * k) + Math.sin(k * 7 + i) * 7), ny = Math.round(top - k * 84), a = Math.min(1, 4 * k, 3 * (1 - k)); for (const [d, c] of [[2, '#2a1638'], [0, tone(i)]]) { g.globalAlpha = a; g.fillStyle = c; for (const [a2, b, w, h] of NOTE) g.fillRect(nx + a2 * 5 - d, ny + b * 5 - d, w * 5 + d * 2, h * 5 + d * 2); } }
  } else if (fx === 'motes') {
    shine(g, [x, y + 14], 52, tones[1], .5 * ease((t - 250) / 400) * (1 - ease((t - 1500) / 600)));
    for (let i = 0; i < 12; i++) { const k = ((t - 380) / 1100 - rnd(i) * .7); if (k > 0 && k < 1) (i % 4 ? dot : star)(g, x + (rnd(i + 3) - .5) * 52 + Math.sin(k * 6 + i) * 8, y + 6 - k * 78, i % 4 ? 4 : 5, tone(i), Math.min(1.2, 3 * k) * (1 - k) * 1.6); }
  } else if (fx === 'glow') {
    const k = ease((t - 200) / 420) * (1 - ease((t - 1200) / 560)); shine(g, [x, y + 26], 62 + Math.sin(t / 90) * 3, tones[1], .62 * k); for (let i = 0; i < 8; i++) { const f = ((t / 1300 + rnd(i)) % 1); dot(g, x + (rnd(i + 7) - .5) * 76 + Math.sin(f * 5 + i) * 6, y + 44 - f * 92, 4, tone(i), k * Math.min(1, 4 * f, 3 * (1 - f))); }
  } else if (fx === 'clang') {
    const k = (t - 335) / 330; if (k > 0 && k < 1) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .3, r = 44 + 34 * (1 - (1 - k) ** 2); dot(g, x + Math.cos(a) * r, y + 40 + Math.sin(a) * r, i % 2 ? 5 : 4, tone(i), 1.5 * (1 - k)); }
  } else if (fx === 'paint') {
    if (t > 320) for (let ago = 0; ago < 620; ago += 12) { if (t - ago < 320 || t - ago > 1420) continue; const [a, b] = spots(ago), k = 1 - ago / 620, s = 13 * Math.sqrt(k), Y = b + Math.sin((t - ago) / 75) * 12, color = tones[Math.floor((t - ago) / 270) % tones.length], solid = Math.min(1, k * 2); dot(g, a, Y, s * .72, color, solid); g.fillRect(a - s / 2, Y - s * .22, s, s * .44); g.fillRect(a - s * .22, Y - s / 2, s * .44, s); }
  } else if (fx === 'shot') {
    const k = (t - 805) / 330; if (k > 0 && k < 1) { const a = -.42, r = 40 + k * 230, c = Math.cos(a), s = Math.sin(a), [gx, gy] = hand; for (let i = 0; i < 12; i++) dot(g, gx + c * (r - i * 9), gy + s * (r - i * 9), i ? 5 - i * .28 : 8, tones[i < 3 ? 0 : 1], (1 - i / 12) * 2 * (1 - k)); }
  }
  g.globalAlpha = 1;
}
// Dust at the foot of a broom.
export function dust(g, base, t, tones, [x, y]) { g.setTransform(...base); for (let i = 0; i < 12; i++) { const k = (t - 330 - i * 90) / 460; if (k > 0 && k < 1) dot(g, x + (i % 2 ? 1 : -1) * (12 + k * (22 + rnd(i) * 26)), y - k * (10 + rnd(i + 4) * 26), 6 - k * 3, i % 4 ? '#cdbfa4' : tones[0], .9 * (1 - k)); } g.globalAlpha = 1; }
