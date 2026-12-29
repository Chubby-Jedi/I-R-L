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
const QUICK = 500, NEAR = 32, SETTLED = 400;
const LOOK = 600; // long enough to see what a page offers before a tap may spend coins or change clothes
let last = null, settledAt = -Infinity, openedAt = -Infinity;
export const opened = () => { openedAt = performance.now(); };
export const settled = () => { settledAt = performance.now(); };
export function stray(e, key, pays, commits) {
  if (!e.detail) return false; // the keyboard, which follows focus and not a place on the screen
  const t = performance.now(), again = last && t - last.t < QUICK && Math.hypot(e.clientX - last.x, e.clientY - last.y) < NEAR;
  if (again) { last.t = t; if (key !== last.key) return true; }
  else last = { t, key, x: e.clientX, y: e.clientY };
  if (commits && t - openedAt < LOOK) return true; // the finger was already on its way when this page appeared under it
  return pays && t - settledAt < SETTLED; // the rows moved an instant before this tap
}
