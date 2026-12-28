// Small page helpers: escaping, dialogs, toasts and reward effects.
import { coin, icon } from '../core/icons.js';
export const $ = (q, el = document) => el.querySelector(q);
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v).replace(/[&<>"']/g, c => MAP[c]);
export const plural = (n, word, many = word + 's') => `${n.toLocaleString()} ${n === 1 ? word : many}`;
export const still = () => document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;

const sheet = $('#sheet'), toasts = $('#toasts'), fx = $('#fx');
export function openSheet(html) {
  document.body.append(toasts, fx); // out of the way before the old content is replaced
  sheet.innerHTML = `<div class="dlg">${html}</div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  // Toasts and effects live inside the open dialog, or its backdrop would cover them.
  sheet.append(toasts, fx);
}
export const clearToasts = () => toasts.replaceChildren();
export const closeSheet = () => sheet.close();
export const sheetOpen = () => sheet.open;
sheet.addEventListener('close', () => {
  if (sheet.open) return; // the event arrives late; another dialog may already be showing
  document.body.append(toasts, fx); sheet.innerHTML = ''; });
sheet.addEventListener('click', e => { if (e.target === sheet && !sheet.querySelector('[data-stay]')) sheet.close(); });
sheet.addEventListener('cancel', e => { if (sheet.querySelector('[data-stay]')) e.preventDefault(); });
export const sheetHead = title => `<div class="head"><h2 id="sheet-title">${title}</h2><button class="iconbtn" data-act="close" aria-label="Close">${icon('x')}</button></div>`;

export function toast(title, detail = '', action, ms = 6000, meter = '') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<div>${esc(title)}${detail ? `<small>${esc(detail)}</small>` : ''}${meter}</div>`;
  if (action) {
    const b = document.createElement('button');
    b.innerHTML = `${icon(action.icon)}${esc(action.label)}`;
    b.onclick = () => { el.remove(); action.run(); };
    el.append(b);
  }
  const box = toasts;
  if (box.children.length > 1) box.firstElementChild.remove();
  box.append(el);
  setTimeout(() => el.remove(), ms);
}

// Coins leap out of the button and land in the purse.
export function coinBurst(from, amount, gains) {
  if (still() || !from) return;
  const box = fx, to = $('.purse').getBoundingClientRect(), x = from.left + from.width / 2 - 13, y = from.top + from.height / 2 - 13;
  const fly = (el, frames, opt) => { box.append(el); el.animate(frames, { fill: 'both', ...opt }).onfinish = () => el.remove(); };
  const n = Math.min(14, 3 + Math.round(amount / 3));
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div'); el.innerHTML = coin;
    const a = Math.PI * 2 * i / n + Math.random(), d = 34 + Math.random() * 46;
    fly(el, [
      { transform: `translate(${x}px,${y}px) scale(.3)`, easing: 'cubic-bezier(.1,.8,.3,1)' },
      { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d - 24}px) scale(1.15) rotate(${a * 60}deg)`, offset: .4, easing: 'cubic-bezier(.6,0,.9,.5)' },
      { transform: `translate(${to.left + 6}px,${to.top + 6}px) scale(.7)` },
    ], { duration: 720 + i * 34 });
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
