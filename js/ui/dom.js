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

export function toast(title, detail = '', actions, ms = 6000, meter = '', kind = '', deed = '') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`; el.dataset.deed = deed; el.dataset.kind = kind;
  el.innerHTML = `<div>${esc(title)}${detail ? `<small>${esc(detail)}</small>` : ''}${meter}</div>`;
  for (const action of [actions ?? []].flat()) {
    const b = document.createElement('button');
    b.innerHTML = `${icon(action.icon)}${esc(action.label)}`;
    const born = performance.now(); // the second tap of a double-tap is not an answer to a toast that just appeared under it
    b.onclick = e => { if (e.detail && performance.now() - born < 600 && sameSpot(e)) return; el.remove(); action.run(); };
    el.append(b);
  }
  const box = toasts;
  if (box.children.length > 1) box.firstElementChild.remove();
  box.append(el);
  // It waits while someone is reading or reaching for it.
  const leave = () => isPressed() || el.matches(':hover, :focus-within') ? setTimeout(leave, 1500) : el.remove();
  setTimeout(leave, ms);
}

// The one place effects are launched from. Each piece removes itself when its flight ends.
const fly = (el, frames, opt) => { fx.append(el); el.animate(frames, { fill: 'both', ...opt }).onfinish = () => el.remove(); };
const middle = r => [r.left + r.width / 2, r.top + r.height / 2];
// A gold check lands on the button that was pressed, with a ring in the category's color.
export function stampCheck(from, color) {
  if (still() || !from) return;
  const [x, y] = middle(from), at = `translate(${x - 28}px,${y - 28}px)`, mark = document.createElement('div'), ring = document.createElement('div');
  mark.className = 'stamp'; mark.innerHTML = icon('check'); ring.className = 'ring'; ring.style.borderColor = color;
  fly(ring, [{ transform: `${at} scale(.5)`, opacity: 1 }, { transform: `${at} scale(2)`, opacity: 0 }], { duration: 520, easing: 'ease-out' });
  fly(mark, [{ transform: `${at} scale(1.9) rotate(-16deg)`, opacity: 0 }, { transform: `${at} scale(.92) rotate(3deg)`, opacity: 1, offset: .35 }, { transform: `${at} scale(1)`, opacity: 1, offset: .7 }, { transform: `${at} scale(.8)`, opacity: 0 }], { duration: 760, easing: 'ease-out' });
}
// A few small coins hop out of the button and land in the purse.
export function coinBurst(from, amount, gains) {
  if (still() || !from) return;
  const purse = $('.purse').getBoundingClientRect(), [cx, cy] = middle(from), x = cx - 8, y = cy - 8, box = fx;
  const n = Math.min(9, 3 + Math.round(amount / 4));
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div'); el.innerHTML = coin;
    const a = -Math.PI * (.15 + .7 * (i + Math.random() * .6) / n), d = 34 + Math.random() * 34;
    fly(el, [
      { transform: `translate(${x}px,${y}px) scale(.4)`, easing: 'cubic-bezier(.1,.8,.3,1)' },
      { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px) scale(1.1) rotate(${a * 60}deg)`, offset: .38, easing: 'cubic-bezier(.6,0,.9,.5)' },
      { transform: `translate(${purse.left + 10}px,${purse.top + 10}px) scale(.7)` },
    ], { duration: 680 + i * 45 });
  }
  gains.forEach(([text, color], i) => {
  const b = document.createElement('b'); b.textContent = text; b.style.color = color; b.style.whiteSpace = 'nowrap'; box.append(b);
  const bx = Math.max(12, Math.min(x - 30, innerWidth - b.offsetWidth - 14)), by = y - 10 - i * 34;
  fly(b, [{ transform: `translate(${bx}px,${by}px) scale(.6)`, opacity: 0 }, { transform: `translate(${bx}px,${by - 36}px) scale(1.08)`, opacity: 1, offset: .2 }, { transform: `translate(${bx}px,${by - 46}px)`, opacity: 1, offset: .7 }, { transform: `translate(${bx}px,${by - 76}px)`, opacity: 0 }], { duration: 1500, delay: i * 120 });
  });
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
