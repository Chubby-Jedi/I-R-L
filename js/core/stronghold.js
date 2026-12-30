// The rules of the Stronghold. Pure functions over the save. Owning and buying are game.js's business, like for any item.
import { ROOM, ROOMS, STARTING, HOLD, DECOR, fits, slotsAt, stageId } from '../data/stronghold.js';
import { levelOf, owns, priceOf } from './game.js';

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
// ---- The Dream Room: a plan for a room at its grandest, with pieces that may not be owned yet. It is only ever a wish: nothing here buys, unlocks or places anything.
export const topStage = room => ROOM[room].stages.length;
// What the plan holds in every place. A place that was never planned shows what stands there for real.
export function dreamOf(s, room) { const put = s.stronghold.dream?.[room] ?? {}, now = standing(s, room); return Object.fromEntries(slotsAt(room, topStage(room)).map(({ id }) => [id, id in put ? put[id] : now[id] ?? null])); }
export const hasDream = (s, room) => !!s.stronghold.dream?.[room];
// What the plan would still cost. One design may stand in many places, so it is paid once. Pieces that are earned have no price and are listed apart.
export function dreamCost(s, room, plan) {
  const steps = roomSteps(s, room).filter(x => !x.own).map(x => x.c), want = [...new Set(Object.values(plan))].filter(id => id && HOLD[id] && !owns(s, id)).map(id => HOLD[id]), buy = want.filter(c => !c.reward), earn = want.filter(c => c.reward);
  const sum = list => list.reduce((n, c) => n + priceOf(s, c), 0), rooms = sum(steps), decor = sum(buy), total = rooms + decor;
  return { steps, buy, earn, rooms, decor, total, coins: s.coins, left: Math.max(0, total - s.coins), level: Math.max(1, ...[...steps, ...buy].map(c => c.level ?? 1)), here: levelOf(s.xp).level };
}
// Keeps the plan. It may hold locked pieces, because it gives none of them.
export function saveDream(s, room, plan) {
  if (!ROOM[room]) return fail('There is no such room.'); const next = {};
  for (const slot of slotsAt(room, topStage(room))) { const v = plan[slot.id] ?? null; if (v !== null && (!Object.hasOwn(HOLD, v) || HOLD[v].kind === 'room' || !fits(slot, HOLD[v]))) return fail('That does not fit there.'); next[slot.id] = v; }
  (s.stronghold.dream ??= {})[room] = next; return { ok: true };
}
export function dropDream(s, room) { if (!s.stronghold.dream) return { ok: true }; delete s.stronghold.dream[room]; if (!Object.keys(s.stronghold.dream).length) delete s.stronghold.dream; return { ok: true }; }
// The planned pieces that are already owned and have a place in the room as it is today.
export const readyPieces = (s, room) => { const put = s.stronghold.dream?.[room]; return !put || !stageOf(s, room) ? {} : Object.fromEntries(slotsAt(room, stageOf(s, room)).filter(x => put[x.id] && owns(s, put[x.id])).map(x => [x.id, put[x.id]])); };
// The room behind the hero on Home, or nothing when a scene is there. A room lost to an undo steps aside until it is back. Who may visit is another setting, and this one does not touch it.
export const homeRoom = s => { const id = s.stronghold.home; return id && ROOM[id] && stageOf(s, id) ? id : null; };
export function liveIn(s, room) {
  if (room && (!ROOM[room] || !stageOf(s, room))) return fail('That room is not open yet.');
  s.stronghold.home = room || null; return { ok: true };
}
// Starting pieces come with the house. They are counted apart from everything that was collected.
export const holdings = s => { const list = DECOR.filter(c => c.rarity !== 'starter'); return { have: list.filter(c => owns(s, c.id)).length, all: list.length, starters: DECOR.length - list.length }; };
