// The newer parts of a save: the Stronghold, the Quest Journal, pets and planned outfits.
// Every one is optional. A save from before they existed gets these defaults, and nothing in it changes.
import { LIMITS } from '../data/config.js';
import { ROOM, HOLD, fits } from '../data/stronghold.js';
import { GEAR, PETS } from '../data/pets.js';
import { BY_ID } from '../data/cosmetics.js';
import { SETS } from '../data/sets.js';

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), okId = v => typeof v === 'string' && /^[\w-]{1,48}$/.test(v);
export const okDay = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);

export const freshMore = () => ({
  stronghold: { rooms: {}, shared: false, home: null }, // what stands where. A place that was never touched shows the room's starting piece. home: the room behind the hero on Home, or null for the chosen scene
  journal: { due: {}, focus: { day: '', ids: [] } }, // due: { activity: { day, set } }. A deed logged after `set` meets it
  pets: { wear: {} }, // which accessory each pet has on
  plans: [], // outfits put together in the dressing room, owned or not. skip: pieces left off the bill. set: the themed set it came from
});
export function cleanRooms(raw) {
  const rooms = {};
  if (isObj(raw)) for (const [id, room] of Object.entries(ROOM)) if (isObj(raw[id])) for (const slot of room.slots) {
    const v = raw[id][slot.id]; if (v === null || (has(HOLD, v) && HOLD[v].kind !== 'room' && fits(slot, HOLD[v]))) (rooms[id] ??= {})[slot.id] = v;
  }
  return rooms;
}
export function cleanMore(raw, s, cleanOutfit) {
  if (isObj(raw.stronghold)) { const dream = cleanRooms(raw.stronghold.dream); s.stronghold = { rooms: cleanRooms(raw.stronghold.rooms), shared: raw.stronghold.shared === true, home: has(ROOM, raw.stronghold.home) ? raw.stronghold.home : null, ...(Object.keys(dream).length ? { dream } : {}) }; } // dream: plans for later, with pieces that may not be owned
  if (isObj(raw.journal)) {
    if (isObj(raw.journal.due)) for (const [id, d] of Object.entries(raw.journal.due).slice(-LIMITS.due)) if (okId(id) && isObj(d) && okDay(d.day) && Number.isFinite(d.set) && d.set > 0) s.journal.due[id] = { day: d.day, set: d.set };
    const f = raw.journal.focus; if (isObj(f) && okDay(f.day) && Array.isArray(f.ids)) s.journal.focus = { day: f.day, ids: [...new Set(f.ids)].filter(okId).slice(0, LIMITS.focus) };
  }
  if (isObj(raw.pets?.wear)) for (const [pet, gear] of Object.entries(raw.pets.wear)) if (has(PETS, pet) && has(GEAR, gear)) s.pets.wear[pet] = gear;
  if (Array.isArray(raw.plans)) s.plans = raw.plans.filter(o => isObj(o) && okId(o.id)).slice(0, LIMITS.plans).map(o => ({ id: o.id, name: typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, LIMITS.outfitNameLength) : 'Planned outfit', equipped: cleanOutfit(o.equipped, () => true), ...(Array.isArray(o.skip) && o.skip.length ? { skip: o.skip.filter(x => typeof x === 'string' && Object.hasOwn(BY_ID, x)).slice(0, 13) } : {}), ...(typeof o.set === 'string' && Object.hasOwn(SETS, o.set) ? { set: o.set } : {}) }));
}
