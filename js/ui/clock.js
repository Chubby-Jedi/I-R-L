// The one clock behind everything that keeps moving: heroes, pets and the air in the scenes. It runs with the screen, and every job says how many
// frames a second it wants. Where things are is always worked out from the time and never from the number of frames, so a slow phone sees fewer
// pictures of the same movement and not a slower movement.
import { graphics } from './graphics.js';
const jobs = new Set(), TYPICAL = 8; let going = false, was = 0, gaps = [], load = 0, bad = 0, good = 0, patience = 10, second = 0, frames = 0;
// How hard the device is struggling, from 0 to 4. The scenes give way first, then the frame rate of the hero, and the sharpness of a moving hero last.
export const strain = () => load;
export const report = () => ({ load, frames });
const WANT = { hero: { low: [20, 20, 20, 15, 15], medium: [60, 60, 30, 30, 30], high: [60, 60, 30, 30, 30] }, air: { low: [6, 4, 2, 0, 0], medium: [20, 12, 6, 2, 0], high: [30, 15, 6, 3, 0] } };
const FINE = { low: [.75, .75, .6, .6, .5], medium: [1, 1, 1, .75, .55], high: [1, 1, 1, .75, .55] };
export const fineness = () => FINE[graphics()][load];
export const rateOf = kind => WANT[kind][graphics()][load];
// Calls job(now) at the rate its kind deserves at the moment. Skipped frames never add up: the next one simply shows the later moment.
export function every(kind, job) { const j = { kind, job, next: 0 }; jobs.add(j); wake(); return () => jobs.delete(j); }
function wake() { if (!going && !document.hidden) { going = true; was = 0; requestAnimationFrame(tick); } }
function tick(now) {
  if (document.hidden || !jobs.size) { going = false; return; }
  requestAnimationFrame(tick); frames++;
  if (was) judge(now - was, now); was = now;
  for (const j of jobs) { const fps = rateOf(j.kind); if (!fps || now < j.next - 3) continue; const step = 1000 / fps; j.next = now - j.next > step ? now + step : j.next + step; j.job(now); }
}
// Once a second: were many frames late? Two bad seconds in a row ease the load. It comes back after a good while, and each relapse makes that while longer.
function judge(gap, now) {
  if (gap < 1000) gaps.push(gap); if (now - second < 1000) return; second = now; if (gaps.length < 6) { gaps = []; return; }
  const usual = Math.max(TYPICAL, [...gaps].sort((a, b) => a - b)[gaps.length >> 2]), late = gaps.filter(g => g > usual * 1.4 + 2).length / gaps.length, slow = usual > 40 || gaps.reduce((a, b) => a + b, 0) / gaps.length > 36; gaps = [];
  if (late > .16 || slow) { good = 0; if ((++bad >= 2 || slow) && load < 4) { load++; bad = 0; patience = Math.min(60, patience * 1.6); show(); } } else { bad = 0; if (late < .04 && ++good >= patience && load) { load--; good = 0; show(); } }
}
const show = () => { document.documentElement.dataset.strain = load; };
if (globalThis.document) document.addEventListener('visibilitychange', () => { gaps = []; bad = 0; wake(); });
