// Small page helpers: escaping, dialogs, toasts and reward effects.
import { coin, icon } from '../core/icons.js';
import { opened, sameSpot, isPressed } from './steady.js';
export const $ = (q, el = document) => el.querySelector(q);
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v).replace(/[&<>"']/g, c => MAP[c]);
export const plural = (n, word, many = word + 's') => `${n.toLocaleString()} ${n === 1 ? word : many}`;
export const still = () => document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;

const sheet = $('#sheet'), toasts = $('#toasts'), fx = $('#fx');
export function openSheet(html) {
  document.body.append(toasts, fx); // out of the way before the old content is replaced
  sheet.innerHTML = `<div class="dlg">${html}</div>`;
  opened(); if (!sheet.open) sheet.showModal();
  scroller().scrollTop = 0;
  // Toasts and effects live inside the open dialog, or its backdrop would cover them. Toasts take a strip of their own at its foot.
  sheet.append(toasts, fx);
}
// The part of the dialog that scrolls. A dialog with a fixed top or foot marks its middle with .scroll.
export const scroller = () => $('.scroll', sheet) ?? $('.dlg', sheet) ?? sheet;
// Removes the toasts that match, for example everything that announced a deed which was just undone.
export const dropToasts = test => { for (const el of [...toasts.children]) if (test(el.dataset)) el.remove(); };
// Toasts sit in a strip of their own above the navigation. The page ends higher while they show, so nothing is out of reach.
new ResizeObserver(() => document.documentElement.style.setProperty('--tray', `${toasts.parentElement === document.body ? toasts.offsetHeight : 0}px`)).observe(toasts);
export const closeSheet = () => sheet.close();
export const sheetOpen = () => sheet.open;
sheet.addEventListener('close', () => {
  if (sheet.open) return; // the event arrives late; another dialog may already be showing
  document.body.append(toasts, fx); sheet.innerHTML = ''; });
sheet.addEventListener('click', e => { if (e.target === sheet && !sheet.querySelector('[data-stay]')) sheet.close(); });
sheet.addEventListener('cancel', e => { if (sheet.querySelector('[data-stay]')) e.preventDefault(); });
export const sheetHead = title => `<div class="head"><h2 id="sheet-title">${title}</h2><button class="iconbtn" data-act="close" aria-label="Close">${icon('x')}</button></div>`;

const news = lines => { const li = l => `<li>${esc(l)}</li>`, rest = lines.slice(2); return !lines.length ? '' : `<ul class="news">${lines.slice(0, 2).map(li).join('')}</ul>${rest.length ? `<details class="news"><summary>${rest.length} more</summary><ul>${rest.map(li).join('')}</ul></details>` : ''}`; };
// lines: more news from the same moment, folded into the one card. The first two show, the rest open on a tap.
export function toast(title, detail = '', actions, ms = 6000, meter = '', kind = '', deed = '', lines = []) {
  const el = document.createElement('div');
  el.className = `toast ${kind}`; el.dataset.deed = deed; el.dataset.kind = kind;
  el.innerHTML = `<div>${esc(title)}${detail ? `<small>${esc(detail)}</small>` : ''}${meter}${news(lines)}</div>`;
  for (const action of [actions ?? []].flat()) {
    const b = document.createElement('button');
    b.innerHTML = `${icon(action.icon)}${esc(action.label)}`;
    const born = performance.now(); // the second tap of a double-tap is not an answer to a toast that just appeared under it
    b.onclick = e => { if (e.detail && performance.now() - born < 600 && sameSpot(e)) return; (action.keep ? b : el).remove(); action.run(); };
    el.append(b);
  }
  const box = toasts;
  for (const old of [...box.children]) if (!old.querySelector('button')) old.remove(); // nothing to press on it, so the newer message takes its place
  if (box.children.length > 1) box.firstElementChild.remove();
  box.append(el);
  // It waits while someone is reading or reaching for it.
  const leave = () => isPressed() || el.matches(':hover, :focus-within') ? setTimeout(leave, 1500) : el.remove();
  setTimeout(leave, ms); placeToasts();
}
// Messages stay off the buttons that matter. Called when one appears and when the page under it changes.
const MATTERS = '#main :is(a[href],button)', WEIGHT = b => b.dataset.act === 'pet' || b.dataset.act === 'holdsave' ? 20 : b.closest('.stage') ? 8 : b.matches('.do,.btn.gold,.btn.good,.record') ? 2 : 1;
export function placeToasts() {
  if (!toasts.childElementCount || toasts.parentElement !== document.body || isPressed()) return;
  document.documentElement.style.setProperty('--top', `${Math.round($('#top')?.getBoundingClientRect().bottom ?? 64)}px`);
  const phone = innerWidth < 900, spots = phone ? ['', 'up'] : ['', 'start', 'end', 'up'], buttons = [...document.querySelectorAll(MATTERS)].map(b => [b.getBoundingClientRect(), WEIGHT(b)]).filter(([r, w]) => (!phone || w > 7) && r.width && r.bottom > 0 && r.top < innerHeight);
  const covers = spot => { toasts.className = spot; const t = toasts.lastElementChild.getBoundingClientRect(); return buttons.reduce((n, [r, w]) => n + (r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top ? w : 0), 0); };
  // On a phone the strip above the navigation is the usual place and the page scrolls clear of it, so only a button on the picture is worth moving for.
  const score = spots.map((spot, i) => covers(spot) + i * .1); toasts.className = spots[score.indexOf(Math.min(...score))];
}

// The one place effects are launched from. Each piece removes itself when its flight ends.
const fly = (el, frames, opt) => { fx.append(el); el.animate(frames, { fill: 'both', ...opt }).onfinish = () => el.remove(); };
const inside = (v, edge, size) => Math.max(edge, Math.min(v, size - edge)); // keeps an effect on the screen
const middle = r => [r.left + r.width / 2, r.top + r.height / 2];
// A gold check lands on the button that was pressed, with a ring in the category's color.
export function stampCheck(from, color) {
  if (still() || !from) return;
  const [mx, my] = middle(from), x = inside(mx, 30, innerWidth), y = inside(my, 30, innerHeight), at = `translate(${x - 28}px,${y - 28}px)`, mark = document.createElement('div'), ring = document.createElement('div');
  mark.className = 'stamp'; mark.innerHTML = icon('check'); ring.className = 'ring'; ring.style.borderColor = color;
  fly(ring, [{ transform: `${at} scale(.5)`, opacity: 1 }, { transform: `${at} scale(1.5)`, opacity: 0 }], { duration: 420, easing: 'ease-out' });
  fly(mark, [{ transform: `${at} scale(1.9) rotate(-16deg)`, opacity: 0 }, { transform: `${at} scale(.92) rotate(3deg)`, opacity: 1, offset: .35 }, { transform: `${at} scale(1)`, opacity: 1, offset: .7 }, { transform: `${at} scale(.8)`, opacity: 0 }], { duration: 620, easing: 'ease-out' });
}
// Every category answers a finished deed in its own way: hearts for friends, leaves on the road, embers at home. [shape, how many, how far sideways, how far up, turns]
const FLOURISH = { home: ['ember', 9, 34, 74, 0], health: ['bolt', 7, 62, 34, 0], growth: ['page', 6, 48, 62, 1], work: ['cog', 5, 52, 46, 2], self: ['ray', 8, 58, 58, 0], social: ['heart', 6, 44, 70, 0], creative: ['drop', 9, 60, 48, 0], finance: ['clover', 6, 46, 54, 1], explore: ['leaf', 7, 78, 40, 2], community: ['star', 7, 56, 56, 1], fun: ['note', 6, 40, 78, 0] };
export function flourish(from, cat, color) {
  if (still() || !from) return; const [name, n, wide, up, spin] = FLOURISH[cat] ?? FLOURISH.community, [x, y] = middle(from);
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i'), a = Math.PI * (i + .5) / n, dx = Math.cos(a) * wide * (.7 + Math.random() * .5), dy = -Math.sin(a) * up * (.6 + Math.random() * .6), to = (k, more = '') => `translate(${inside(x + dx * k - 6, 0, innerWidth - 14)}px,${y + dy * k - 6}px) ${more}`;
    el.className = `fl fl-${name}`; el.style.color = i % 3 === 2 ? '#fff6dc' : color;
    fly(el, [{ transform: to(0, 'scale(.2)'), opacity: 0 }, { transform: to(.7, `scale(1) rotate(${spin * 120}deg)`), opacity: 1, offset: .35, easing: 'ease-out' }, { transform: to(1.1, `scale(.5) rotate(${spin * 300}deg)`), opacity: 0 }], { duration: 640 + Math.random() * 320 });
  }
}
// The XP goes where XP goes: a few motes of light run from the button to the level bar, which flashes when they arrive.
export function xpTrail(from) {
  const bar = $('#top .bar'); if (still() || !from || !bar) return; const r = bar.getBoundingClientRect(), i = bar.querySelector('i'), [x, y] = middle(from), tx = i ? i.getBoundingClientRect().right : r.left, ty = r.top + r.height / 2;
  for (let k = 0; k < 5; k++) { const el = document.createElement('i'), side = (k - 2) * 26; el.className = 'xpmote'; fly(el, [{ transform: `translate(${x}px,${y}px) scale(.3)`, opacity: 0 }, { transform: `translate(${inside(x + side, 4, innerWidth - 10)}px,${y - 34}px) scale(1.2)`, opacity: 1, offset: .3, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: `translate(${tx}px,${ty}px) scale(.6)`, opacity: .9 }], { duration: 560 + k * 60 }); }
  setTimeout(() => $('#top .bar')?.animate([{ filter: 'brightness(2.2)' }, { filter: 'none' }], { duration: 420 }), 580);
}
// A few small coins hop out of the button and land in the purse, and one short line beside the button says what it paid.
// Everything stays inside the screen, under the top bar, and off the button itself, so the next tap is never aimed at a moving number.
export function coinBurst(from, amount, gains) {
  if (still() || !from) return;
  const purse = $('.purse').getBoundingClientRect(), [cx, cy] = middle(from), top = ($('#top')?.getBoundingClientRect().bottom ?? 0) + 6, x = inside(cx - 8, 6, innerWidth - 20), y = Math.max(top, Math.min(cy - 8, innerHeight - 30));
  const n = !amount ? 0 : Math.min(8, 2 + Math.round(amount / 8));
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div'); el.innerHTML = coin;
    const a = -Math.PI * (.15 + .7 * (i + Math.random() * .6) / n), d = 22 + Math.random() * 24;
    fly(el, [
      { transform: `translate(${x}px,${y}px) scale(.4)`, easing: 'cubic-bezier(.1,.8,.3,1)' },
      { transform: `translate(${inside(x + Math.cos(a) * d, 6, innerWidth - 20)}px,${Math.max(top, y + Math.sin(a) * d)}px) scale(1) rotate(${a * 60}deg)`, offset: .38, easing: 'cubic-bezier(.6,0,.9,.5)' },
      { transform: `translate(${purse.left + 10}px,${Math.max(0, purse.top + 10)}px) scale(.7)` },
    ], { duration: 600 + i * 45 });
  }
  if (!gains.length) return;
  const b = document.createElement('div'); b.className = 'gain'; b.innerHTML = gains.map(([text, color]) => `<b style="color:${color}">${esc(text)}</b>`).join(''); fx.append(b);
  const w = b.offsetWidth, h = b.offsetHeight, room = from.left - w - 10, bx = Math.max(8, Math.min(room > 8 ? room : cx - w / 2, innerWidth - w - 8)), by = Math.max(top, Math.min(room > 8 ? cy - h / 2 : from.top - h - 8, innerHeight - h - 8));
  fly(b, [{ transform: `translate(${bx}px,${by + 6}px)`, opacity: 0 }, { transform: `translate(${bx}px,${by}px)`, opacity: 1, offset: .15 }, { transform: `translate(${bx}px,${by}px)`, opacity: 1, offset: .75 }, { transform: `translate(${bx}px,${Math.max(top, by - 8)}px)`, opacity: 0 }], { duration: 1300 });
}
export function countUp(el, from, to) {
  const start = performance.now();
  if (still() || from === to) { el.textContent = to.toLocaleString(); return; }
  const id = el._run = (el._run ?? 0) + 1;
  requestAnimationFrame(function tick(t) {
    if (el._run !== id) return;
    const k = Math.min(1, Math.max(0, (t - start) / 850));
    el.textContent = Math.round(from + (to - from) * k * k).toLocaleString();
    if (k < 1) requestAnimationFrame(tick);
  });
  setTimeout(() => { if (el._run === id) el.textContent = to.toLocaleString(); }, 1000); // background tabs pause frames
}
