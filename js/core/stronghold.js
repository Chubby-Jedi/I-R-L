// The rules of the Stronghold. Pure functions over the save. Owning and buying are game.js's business, like for any item.
import { ROOM, ROOMS, STARTING, HOLD, DECOR, fits, slotsAt, stageId } from '../data/stronghold.js';
import { owns } from './game.js';

const fail = error => ({ ok: false, error });
// How far a room has come: 0 is not opened yet. Rooms always show the best stage the player owns.
export const stageOf = (s, room) => { let n = 0; while (n < ROOM[room].stages.length && owns(s, stageId(room, n + 1))) n++; return n; };
export const nextStage = (s, room) => { const n = stageOf(s, room) + 1; return n > ROOM[room].stages.length ? null : HOLD[stageId(room, n)]; };
export const openRooms = s => ROOMS.filter(r => stageOf(s, r.id) > 0);
// What stands in every place of a room. Something lost to an undo leaves its place empty until it is earned again.
export function standing(s, room, rooms = s.stronghold.rooms) {
  const put = rooms[room] ?? {}, first = STARTING[room] ?? {};
  return Object.fromEntries(slotsAt(room, Math.max(1, stageOf(s, room))).map(({ id }) => { const v = id in put ? put[id] : first[id] ?? null; return [id, v && owns(s, v) ? v : null]; }));
}
// The whole way of a room, step by step: what each step costs and opens, and what is left to pay from here. Reads the save and changes nothing.
export function roomSteps(s, room) {
  const now = stageOf(s, room); let sum = 0;
  return ROOM[room].stages.map(([name], i) => {
    const stage = i + 1, c = HOLD[stageId(room, stage)], own = stage <= now, was = stage > 1 ? slotsAt(room, stage - 1).map(x => x.id) : [], places = slotsAt(room, stage).filter(x => !was.includes(x.id)); if (!own) sum += c.price;
    return { stage, name, c, own, now: stage === now, last: stage === ROOM[room].stages.length, places, kinds: Object.entries(places.reduce((o, x) => ({ ...o, [x.kind]: (o[x.kind] ?? 0) + 1 }), {})), all: slotsAt(room, stage).length, sum };
  });
}
// Everything that may stand in a place, with what the player has first.
export const choices = (s, room, slot) => { const at = ROOM[room].slots.find(x => x.id === slot); return DECOR.filter(c => fits(at, c)).map(c => ({ c, own: owns(s, c.id) })).sort((a, b) => b.own - a.own || a.c.price - b.c.price); };
// Writes down a whole room at once, after the player pressed Save. A design that is owned may stand in as many places as they like.
export function furnish(s, room, plan) {
  if (!ROOM[room] || !stageOf(s, room)) return fail('That room is not open yet.');
  const next = { ...s.stronghold.rooms[room] };
  for (const slot of slotsAt(room, stageOf(s, room))) {
    const v = plan[slot.id] ?? null; if (v !== null && (!HOLD[v] || HOLD[v].kind === 'room' || !fits(slot, HOLD[v]))) return fail('That does not fit there.');
    if (v !== null && !owns(s, v)) return fail(`You do not own ${HOLD[v].name} yet.`);
    next[slot.id] = v;
  }
  s.stronghold.rooms[room] = next; return { ok: true };
}
// The room behind the hero on Home, or nothing when a scene is there. A room lost to an undo steps aside until it is back. Who may visit is another setting, and this one does not touch it.
export const homeRoom = s => { const id = s.stronghold.home; return id && ROOM[id] && stageOf(s, id) ? id : null; };
export function liveIn(s, room) {
  if (room && (!ROOM[room] || !stageOf(s, room))) return fail('That room is not open yet.');
  s.stronghold.home = room || null; return { ok: true };
}
// Starting pieces come with the house. They are counted apart from everything that was collected.
export const holdings = s => { const list = DECOR.filter(c => c.rarity !== 'starter'); return { have: list.filter(c => owns(s, c.id)).length, all: list.length, starters: DECOR.length - list.length }; };
