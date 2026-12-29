// How pets move. A move is a list of steps [up, side, head, squash, lift, flip] with a length per step in milliseconds:
// up: off the ground. side: whole body. head: the head alone, sideways. squash: how much flatter it is. lift: head or lid raised. flip: facing the other way.
import { PETS } from '../data/pets.js';
const seq = (step, ...rows) => ({ step, rows });
const MOVES = {
  hop: seq(70, [0, 0, 0, 2], [3], [5], [6], [5], [3], [0, 0, 0, 1], [0], [2], [3], [2], [0]),
  stretch: seq(120, [0, 0, 0, 1], [0, 0, 0, 2], [0, 1, 1, 4], [0, 1, 2, 5], [0, 1, 2, 5], [0, 1, 2, 5], [0, 0, 1, 3], [0, 0, 0, 0, 1], [0, 0, 0, 0, 2], [0, 0, 0, 0, 1]),
  wiggle: seq(65, [0, 1], [0, -1], [0, 2], [0, -2], [0, 2, 1], [0, -2, -1], [0, 2, 1], [0, -2, -1], [0, 1], [0, -1]),
  spin: seq(110, [2], [4, 0, 0, 0, 0, 1], [2, 0, 0, 0, 0, 1], [0, 0, 0, 1, 0, 1], [3], [5, 0, 0, 0, 0, 1], [2, 0, 0, 0, 0, 1], [0, 0, 0, 2], [0]),
  sigh: seq(260, [0, 0, 0, 0, 1], [0, 0, 0, 0, 2], [0, 0, 0, 0, 2], [0, 0, 0, 2], [0, 0, 0, 4], [0, 0, 0, 4], [0, 0, 0, 2]),
  tilt: seq(110, [0, 0, 1], [0, 0, 2], [0, 0, 3], [0, 0, 3], [0, 0, 3], [0, 0, 3], [0, 0, 1], [0, 0, -1], [0, 0, -3], [0, 0, -3], [0, 0, -3], [0, 0, -1]),
  tick: seq(150, [0, 0, 1], [0, 0, 2], [0, 0, 3], [0, 0, 2, 0, 1], [0, 0, 0, 0, 2], [0, 0, -2, 0, 1], [0, 0, -3], [0, 0, -2], [0, 0, -1]),
  boing: seq(75, [0, 0, 0, 4], [0, 0, 0, 7], [4], [8], [10], [8], [4], [0, 0, 0, 6], [0, 0, 0, 3], [3], [4], [2], [0, 0, 0, 3], [0, 0, 0, 1]),
  squish: seq(90, [0, 0, 0, 3], [0, 0, 0, 7], [0, 0, 0, 9], [0, 0, 0, 9], [0, 0, 0, 6], [2], [3], [0, 0, 0, 4], [0, 0, 0, 2]),
  chomp: seq(95, [0, 0, 0, 0, 3], [0, 0, 0, 0, 6], [0, 0, 0, 0, 7], [0, 0, 0, 1], [0, 0, 0, 0, 5], [0, 0, 0, 0, 6], [0, 0, 0, 2], [0]),
  rear: seq(110, [0, 0, 0, 2], [0, 0, 0, 3], [1, 0, 0, 0, 1], [2, 0, 1, 0, 3], [2, 0, 2, 0, 4], [2, 0, 1, 0, 4], [2, 0, 2, 0, 3], [0, 0, 0, 2], [0, 0, 0, 1]),
  pounce: seq(80, [0, 1, 0, 3], [0, 2, 0, 5], [0, 1, 0, 5], [0, 2, 0, 5], [4, -2], [7, -5], [7, -8], [3, -10], [0, -10, 0, 4], [0, -10, 0, 1], [0, -8], [2, -6], [0, -4], [2, -2], [0]),
  lean: seq(130, [0, -1, -1], [0, -2, -2], [0, -3, -3], [0, -3, -4, 1], [0, -3, -4, 1], [0, -3, -4, 1], [0, -2, -3], [0, -1, -1]),
  flap: seq(70, [0, 0, 0, 3], [3], [6], [4], [7], [5], [8], [6], [4], [2], [0, 0, 0, 3], [0, 0, 0, 1]),
  loop: seq(100, [3, -2], [6, -4], [9, -3], [11, 0, 0, 0, 0, 1], [9, 3, 0, 0, 0, 1], [6, 4, 0, 0, 0, 1], [3, 2], [1]),
  sway: seq(130, [1, -1], [2, -3], [3, -4], [2, -3], [1, 0], [2, 3], [3, 4], [2, 3], [1, 1]),
};
const BOB = [0, 1, 2, 3, 3, 2, 1, 0], REST = [0, 0, 0, 0, 0, 0], full = r => REST.map((v, i) => r?.[i] ?? v);
const at = (m, t) => { const i = Math.floor(t / m.step); return i >= 0 && i < m.rows.length ? full(m.rows[i]) : null; };
// kind: petted, played, cheer (something good happened) or party (something great did). since: how long ago that was.
export function petPose(id, age, kind, since) {
  const p = PETS[id]; if (!p) return { pose: REST, puff: Math.floor(age / 1150) % 2 };
  const floats = p.idle === 'bob', base = floats ? [BOB[Math.floor(age / 260) % BOB.length], 0, 0, 0, 0, 0] : REST, add = r => r && r.map((v, i) => v + (i < 5 ? base[i] : 0));
  if (kind) {
    const list = { petted: [p.petted], played: [p.played, p.played], cheer: [floats ? 'sway' : p.idle === 'sigh' ? 'sigh' : 'hop'], party: [p.played, 'hop', p.petted] }[kind] ?? []; let t = since;
    for (const name of list) { const m = MOVES[name], long = m.step * m.rows.length; if (t < long) return { pose: add(at(m, t)) ?? base, puff: 0 }; t -= long + 120; }
  }
  const idle = MOVES[p.idle], r = idle && at(idle, age % p.every - p.every * .55);
  return r ? { pose: r, puff: 0 } : { pose: base, puff: floats ? 0 : Math.floor(age / (p.idle === 'sigh' ? 1900 : p.idle === 'wiggle' ? 700 : 1150)) % 2 };
}
// Little signs over its head.
const heart = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], star = ['...#...', '..###..', '#######', '.#####.', '.##.##.', '#.....#'], note = ['...###.', '...#.##', '...#..#', '...#...', '.###...', '.###...'];
export const EMOTES = { petted: [heart, '#ff7d9c'], played: [note, '#8fe6ff'], cheer: [star, '#ffd873'], party: [star, '#ffd873', heart, '#ff7d9c', note, '#8fe6ff'] };
export const MOOD_FOR = 2600;
