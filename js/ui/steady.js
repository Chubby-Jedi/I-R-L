// Keeps targets still while someone is tapping. Finishing a deed changes how lists sort, and a row that jumps away
// leaves a different deed under the finger. So the lists hold their order for a moment, then settle.
const shown = new Map(); // surface -> { sig, groups: [{ key, ids }] } as last drawn
let held = false, moved = false;
export const hold = on => { held = on; };
// True once if letting go of the order really moved something.
export const tookMoves = () => { const m = moved; moved = false; return m; };

// groups: [{ key, rows: [{ a, st }] }] in their natural order. While held, every row stays in the group and place it
// was last drawn in, with its new state. `sig` names the view, so another filter or search starts fresh.
export function steady(surface, sig, groups, max = Infinity) {
  const old = shown.get(surface), same = old?.sig === sig; let out = groups;
  if (held && same) {
    const all = new Map(groups.flatMap(g => g.rows.map(x => [x.a.id, x]))), take = id => { const x = all.get(id); all.delete(id); return x; };
    const kept = old.groups.map(g => ({ key: g.key, rows: g.ids.map(take).filter(Boolean) }));
    out = groups.map(g => ({ ...g, rows: [...(kept.find(k => k.key === g.key)?.rows ?? []), ...g.rows.filter(x => all.has(x.a.id))] }));
  }
  let left = max; out = out.map(g => { const rows = g.rows.slice(0, left); left -= rows.length; return { ...g, rows }; });
  const now = out.map(g => ({ key: g.key, ids: g.rows.map(x => x.a.id) }));
  if (same && JSON.stringify(now) !== JSON.stringify(old.groups)) moved = true;
  shown.set(surface, { sig, groups: now });
  return out;
}

// The second half of a double-click belongs to the button that was aimed at, whatever lies there now.
const QUICK = 450, TWICE = 300, NEAR = 32, // the longer guard is for what pays or spends. Anything else only has to survive a double tap
   SETTLED = 400;
const BLINK = 250; // nobody aims and presses sooner than this, so such a tap was meant for what was there before
export const SPENDS = ['buy', 'fitpay', 'petbuy', 'holdbuild'];
let last = null, settledAt = -Infinity, openedAt = -Infinity, went = new Set();
// A page counts as open from the moment it can be seen, which on a slow phone is well after it was asked for.
export const opened = () => { const now = openedAt = performance.now(); requestAnimationFrame(() => requestAnimationFrame(() => { if (openedAt === now) openedAt = performance.now(); })); };
// ids: the rows that are somewhere else now. A tap on a row that stayed put is always meant for it.
export const settled = ids => { settledAt = performance.now(); went = new Set(ids); };
// True for a tap in the same place as the one just before it.
export const sameSpot = e => !!last && performance.now() - last.t < QUICK && Math.hypot(e.clientX - last.x, e.clientY - last.y) < NEAR;
// A finger or mouse button is down. The page must not redraw until it is up and its click has arrived, or the click is lost:
// the button that was pressed would no longer be the button that is let go. Nothing holds the page for longer than a few seconds.
let downAt = -Infinity, waiting = null; const HELD = 4000;
export const isPressed = () => performance.now() - downAt < HELD;
export const afterPress = fn => { waiting = fn; };
function lift() { downAt = -Infinity; const fn = waiting; waiting = null; fn?.(); }
addEventListener('pointerdown', e => { if (e.isPrimary !== false) { downAt = performance.now(); fingerAt = e.timeStamp || downAt; pressed = { el: e.target.closest?.('[data-act]'), x: e.clientX, y: e.clientY }; } }, true);
// When the page shifts by a hair between press and release, the browser hands the click to whatever holds both places. It was still meant for the button.
let pressed = null, fingerAt = -Infinity, aimedMs = -Infinity; // when the finger of this click went down. A click without one, from an aid or a script, has none
export function aimedAt(e) {
  const hit = e.target.closest('[data-act]'), p = pressed; pressed = null; aimedMs = fingerAt; fingerAt = -Infinity; if (hit || !e.detail) return hit;
  return p?.el?.isConnected && !p.el.disabled && e.target.contains(p.el) && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 12 ? p.el : null;
}
addEventListener('pointerup', () => { const mine = downAt; setTimeout(() => { if (downAt === mine) lift(); }, 60); }, true); // a phone sends the click a moment later
addEventListener('pointercancel', lift, true); addEventListener('blur', lift);
setInterval(() => { if (waiting && !isPressed()) lift(); }, 1000);
export const pressDone = () => { downAt = -Infinity; const fn = waiting; waiting = null; return fn; }; // called as the click arrives. Returns what was put off, if anything
// While developing, IRL_TAPS in the console lists every tap that was ignored, why, and how soon after the page opened.
const log = ['localhost', '127.0.0.1'].includes(location.hostname) ? globalThis.IRL_TAPS = [] : null;
const heard = log ? globalThis.IRL_DID = [] : null; export const did = key => { heard?.push(key); }; // and IRL_DID every press that was answered
const noted = (key, why, ms) => { log?.push({ key, why, ms: Math.round(ms) }); return true; };
export function stray(e, key, pays, commits, row) {
  if (!e.detail) return false; // the keyboard, which follows focus and not a place on the screen
  const t = performance.now(), again = last && t - last.t < (pays || commits || last.dear ? QUICK : TWICE) && Math.hypot(e.clientX - last.x, e.clientY - last.y) < NEAR;
  const near = sameSpot(e); if (again) { last.t = t; if (key !== last.key) return noted(key, 'same spot', t - openedAt); }
  else last = { t, key, dear: pays || commits, x: e.clientX, y: e.clientY };
  // Something that spends or changes clothes ignores a tap nobody could have aimed, and the rest of a double tap in one place.
  // A tap aimed somewhere else counts at once: it is how a quick player answers a question.
  const aimed = t - aimedMs < HELD ? Math.min(t, aimedMs) : t; // when the finger went down, not when the page got around to it
  if (commits && (aimed - openedAt < BLINK || near && t - openedAt < QUICK)) return noted(key, near ? 'double tap' : 'too soon', t - openedAt);
  return pays && t - settledAt < SETTLED && went.has(row) && noted(key, 'moved', t - settledAt); // this row moved under the finger an instant before the tap
}
