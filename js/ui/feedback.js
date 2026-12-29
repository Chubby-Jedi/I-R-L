// Beta feedback: the form in Settings and the page where an admin reads what came in. The server decides who is an admin.
import { APP_VERSION, FEEDBACK } from '../data/config.js';
import { icon } from '../core/icons.js';
import { esc, plural, sheetHead } from './dom.js';
import { pressed } from './parts.js';

export const KINDS = { bug: ['Bug report', 'What did you do, and what happened instead?'], idea: ['Feature idea', 'What would make this better for you?'], art: ['Artwork or usability', 'What looks off, or is hard to use?'] };
const STATES = { new: 'New', seen: 'Seen', done: 'Done' };
// The kind of device and nothing that could single one out: no user agent, no exact size.
export function deviceType() {
  const ua = navigator.userAgent, pad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), os = pad ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? (/Mobile/.test(ua) ? 'Android phone' : 'Android tablet') : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : /Linux|CrOS/.test(ua) ? 'Linux' : 'Other';
  const app = /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Edg/.test(ua) ? 'Edge' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Other browser';
  return `${os}, ${app}, ${innerWidth < 600 ? 'small' : innerWidth < 900 ? 'medium' : 'large'} screen`;
}
// f: { kind, text, screen, shots }
export const feedbackSheet = (f, signedIn) => `${sheetHead('Send feedback')}<form id="feedback-form" class="dlg bare" novalidate><fieldset><legend>What is it about?</legend><div class="opts">${Object.entries(KINDS).map(([k, [n]]) => `<button type="button" class="opt" data-act="fbkind" data-id="${k}" ${pressed(f.kind === k)}>${n}</button>`).join('')}</div></fieldset>
  <label class="f">Your message<textarea id="fb-text" maxlength="${FEEDBACK.textLength}" placeholder="${KINDS[f.kind][1]}">${esc(f.text)}</textarea></label>
  ${signedIn ? `<div class="shots">${f.shots.map((src, i) => `<span class="shot"><img src="${src}" alt="Screenshot ${i + 1}"><button type="button" class="iconbtn" data-act="fbdrop" data-id="${i}" aria-label="Remove screenshot ${i + 1}">${icon('x')}</button></span>`).join('')}${f.shots.length < FEEDBACK.shots ? `<label class="btn shotpick">${icon('plus')}Add a screenshot<input type="file" id="fb-file" class="sr" accept="image/*"></label>` : ''}</div>` : ''}
  <p class="soft">Sent along: app version ${APP_VERSION}, ${esc(deviceType())}, the ${esc(f.screen)} screen${signedIn ? ' and your username' : ''}. Your check-ins, balance and email are not. Please keep private details out of ${signedIn ? 'the message and the picture' : 'the message'}.</p>
  <p class="err" id="fb-err" role="alert"></p>${signedIn ? '<button class="btn gold wide" id="fb-send">Send feedback</button>' : `<p>Sending needs an account. As a guest you can copy your message and pass it on yourself.</p><button type="button" class="btn gold wide" data-act="fbcopy">Copy my feedback</button>`}</form>`;
export const feedbackText = f => `I-R-L feedback (${KINDS[f.kind][0]})\n${f.text.trim()}\n\nVersion ${APP_VERSION}, ${deviceType()}, ${f.screen} screen`;

// Redraws a picture small enough to send. Redrawing also drops everything a photo file carries about where and when it was taken.
export async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode(); const c = document.createElement('canvas');
    for (const [side, q] of [[1400, .8], [1100, .72], [800, .65], [600, .55]]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const out = c.toDataURL('image/jpeg', q); if (out.startsWith('data:image/jpeg') && out.length * .75 < FEEDBACK.shotBytes) { c.width = c.height = 0; return out; }
    }
    throw 0;
  } catch { throw new Error('That picture could not be read. Try another one.'); } finally { URL.revokeObjectURL(url); }
}
// r: what review_feedback() returned. Everything in it was typed by someone else, so all of it is escaped.
export const reviewSheet = (r, status, open = {}) => `${sheetHead('Tester feedback')}<div class="chips" role="group" aria-label="Show">${[['', 'All'], ...Object.entries(STATES)].map(([k, n]) => `<button class="chip small" data-act="fblist" data-id="${k}" ${pressed(status === k)}>${n}${k ? ` <span class="num">${Number(r.counts[k] ?? 0)}</span>` : ''}</button>`).join('')}</div>
  ${r.list.length ? `<ul class="list reports">${r.list.map(f => `<li class="panel"><p class="soft"><b class="ink">${esc(KINDS[f.kind]?.[0] ?? f.kind)}</b> from ${f.from ? '@' + esc(f.from) : 'a deleted account'}, ${esc(new Date(f.t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }))}</p><p class="said">${esc(f.body)}</p><p class="soft">${esc(f.version)} · ${esc(f.device)} · ${esc(f.screen)}</p>
  ${f.shots ? (open[f.id] ? `<div class="shots">${open[f.id].filter(x => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x)).map((x, i) => `<img src="${x}" alt="Screenshot ${i + 1}">`).join('')}</div>` : `<button class="opt" data-act="fbshots" data-id="${Number(f.id)}">Show ${plural(Number(f.shots), 'screenshot')}</button>`) : ''}
  <div class="opts">${Object.entries(STATES).map(([k, n]) => `<button class="opt" data-act="fbmark" data-id="${Number(f.id)}" data-key="${k}" ${pressed(f.status === k)}>${n}</button>`).join('')}</div></li>`).join('')}</ul>${r.list.length === 30 ? `<button class="btn" data-act="fbolder" data-id="${Number(r.list.at(-1).id)}">Older</button>` : ''}` : '<p class="panel empty">Nothing here.</p>'}`;
