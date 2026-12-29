// Item colors. A color belongs to one item (or one kind of horns) and is kept with the save, so it follows the player everywhere.
// Nothing here changes which item is worn, and the item stays one entry in the shop and the collection.
import { PARTS } from '../data/dyes.js';
import { BY_ID } from '../data/cosmetics.js';
import { HORNS_TINTED } from '../data/artwork.js';
import { owns } from './game.js';

export const PART_NAMES = ['Primary', 'Secondary', 'Accent'];
export const partsOf = id => typeof id === 'string' && Object.hasOwn(PARTS, id) ? PARTS[id] : null;
export const isHex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/.test(v);
export const hornsOf = look => look.horns && look.horns !== 'none' && partsOf('horns-' + look.horns) ? 'horns-' + look.horns : null;

// [primary, secondary, accent], where null keeps the original. Nothing but colors gets through, whatever a save or a friend's profile holds.
export function cleanColor(id, raw) {
  const parts = partsOf(id); if (!parts || !Array.isArray(raw)) return null;
  const list = parts.map((_, i) => isHex(raw[i]) ? raw[i] : null); return list.some(Boolean) ? list : null;
}
export function cleanColors(raw) {
  const out = {}; if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const id of Object.keys(raw)) { const list = cleanColor(id, raw[id]); if (list) out[id] = list; }
  return out;
}
// An empty list puts the original colors back.
export function setColors(s, id, list) {
  if (!partsOf(id)) return { ok: false, error: 'That cannot be recolored.' };
  if (BY_ID[id] && !owns(s, id)) return { ok: false, error: 'You do not own that yet.' };
  const clean = cleanColor(id, list ?? []); if (clean) s.colors[id] = clean; else delete s.colors[id];
  return { ok: true };
}
// The colors of what is being worn, and nothing else: this is all a friend's screen needs.
export const wornColors = p => { const ids = [...Object.values(p.equipped), hornsOf(p.look)]; return Object.fromEntries(Object.entries(p.colors ?? {}).filter(([id]) => ids.includes(id))); };
// The look to hand to hero(), with the player's colors along.
export const lookOf = p => { const dye = p.colors && Object.keys(p.colors).length, gear = p.pets && Object.keys(p.pets.wear).length; return dye || gear ? { ...p.look, ...(dye ? { dye: p.colors } : {}), ...(gear ? { petWear: p.pets.wear } : {}) } : p.look; };
// ---- the horn color of a character draft: { look, colors }.
// Most horns follow look.hornColor. The rest (ram, halo, lightning...) were painted in their own colors and keep them until one is picked,
// which is stored like any item color. A color given to one pair of horns in the wardrobe always wins, so it is what the creator shows too.
export const hornsKeep = look => !HORNS_TINTED.includes(look.horns);
export const hornColor = m => m.colors?.['horns-' + m.look.horns]?.[0] ?? (hornsKeep(m.look) ? '' : m.look.hornColor);
export function setHornColor(m, hex) {
  const id = hornsOf(m.look); if (!id) return;
  if (hex) m.look.hornColor = hex;
  const list = partsOf(id).map((_, i) => i ? m.colors[id]?.[i] ?? null : hornsKeep(m.look) && isHex(hex) ? hex : null), clean = cleanColor(id, list);
  if (clean) m.colors[id] = clean; else delete m.colors[id];
}
