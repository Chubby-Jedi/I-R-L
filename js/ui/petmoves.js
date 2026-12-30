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
  // moves only one pet knows
  knead: seq(130, [0, -1, 0, 1], [0, 1, 0, 2], [0, -1, 0, 1], [0, 1, 0, 2], [0, -1, 1, 1], [0, 1, 1, 2], [0, -1, 0, 1], [0, 0, 0, 0, 1]),
  stalk: seq(100, [0, 0, 0, 4], [0, -1, 0, 5], [0, 0, 0, 5], [0, -1, 0, 5], [0, -2, 0, 5], [0, -3, 0, 5], [5, -6], [9, -9], [6, -11], [0, -12, 0, 5], [0, -11, -2, 1], [0, -11, 2, 1], [0, -8], [0, -4], [0]),
  rollover: seq(105, [0, 1, 0, 3], [0, 3, 0, 7], [0, 5, 0, 10, 0, 1], [0, 6, 0, 11, 0, 1], [0, 5, 0, 10, 0, 1], [0, 6, 0, 11, 0, 1], [0, 3, 0, 7], [0, 1, 0, 3], [2]),
  fetch: seq(75, [2, -3], [0, -6], [3, -9], [0, -12, 0, 2], [0, -12, 0, 4], [2, -10, 0, 0, 0, 1], [0, -7, 0, 0, 0, 1], [3, -4, 0, 0, 0, 1], [0, 0, 0, 0, 0, 1], [0, 0, 1, 0, 1], [0, 0, -1, 0, 1], [0]),
  melt: seq(230, [0, 0, 0, 1], [0, 0, 0, 3], [0, 0, 0, 5], [0, 0, 0, 7], [0, 0, 0, 8], [0, 0, 0, 8], [0, 0, 0, 5], [0, 0, 0, 2]),
  nudge: seq(260, [0, 0, 0, 1], [0, -1, 0, 1], [0, -2, 0, 1], [0, -3, 0, 1], [0, -3, 0, 2], [0, -2, 0, 1], [0]),
  fluff: seq(110, [0, 0, 1, 0, 1], [1, 0, -1, 0, 2], [1, 0, 1, 0, 3], [1, 0, -1, 0, 3], [1, 0, 1, 0, 3], [0, 0, 0, 0, 2], [0, 0, 0, 3], [0, 0, 0, 1]),
  swoop: seq(90, [0, 0, 0, 4], [4, 1], [8, 3], [11, 5], [12, 2, 0, 0, 0, 1], [11, -2, 0, 0, 0, 1], [8, -5, 0, 0, 0, 1], [4, -4], [1, -2], [0, 0, 0, 3], [0]),
  wind: seq(120, [0, 0, 3], [0, 0, 3, 0, 1], [0, 0, 0, 1], [0, 0, -3], [0, 0, -3, 0, 1], [0, 0, 0, 1], [0, 0, 3], [0, 0, 0, 2], [1], [0]),
  march: seq(120, [2, -2], [0, -4, 0, 1], [2, -6], [0, -8, 0, 1], [2, -6, 0, 0, 0, 1], [0, -4, 0, 1, 0, 1], [2, -2, 0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 0, 3], [0, 0, 0, 0, 3], [0]),
  splat: seq(85, [5], [9], [12], [7], [0, 0, 0, 11], [0, 0, 0, 13], [0, 0, 0, 13], [0, 0, 0, 12], [0, 0, 0, 8], [2], [4], [0, 0, 0, 4], [0]),
  grin: seq(140, [0, 0, 0, 0, 2], [0, 1, 0, 0, 4], [0, -1, 0, 0, 5], [0, 1, 0, 0, 5], [0, -1, 0, 0, 5], [0, 0, 0, 0, 3], [0]),
  snap: seq(80, [0, 0, 0, 3], [3, -3, 0, 0, 6], [5, -6, 0, 0, 8], [2, -8, 0, 0, 8], [0, -8, 0, 4], [0, -8, 0, 1], [0, -6, 0, 0, 3], [0, -4, 0, 1], [0, -2, 0, 0, 3], [0]),
  nuzzle: seq(120, [0, -1, -2], [0, -2, -4, 1], [0, -2, -3, 1], [0, -2, -4, 1], [0, -2, -3, 1], [0, -2, -4, 1], [0, -1, -2], [0]),
  slide: seq(75, [0, 2, 0, 3], [0, 3, 0, 4], [0, 0, 0, 5], [0, -4, 0, 5], [0, -8, 0, 5], [0, -11, 0, 5], [0, -12, 0, 4], [0, -12, 0, 2, 0, 1], [0, -8, 0, 4, 0, 1], [0, -3, 0, 4, 0, 1], [0, 1, 0, 2, 0, 1], [0]),
  purr: seq(60, [0, 1], [0, 0, 0, 1], [0, 1], [0, 0, 0, 1], [0, 1, -1], [0, 0, -1, 1], [0, 1, -2], [0, 0, -2, 1], [0, 1, -2], [0, 0, -2, 1], [0, 1, -1], [0]),
  puff: seq(120, [0, 0, 0, 2], [0, 0, 0, 0, 2], [0, 0, 0, 0, 4], [0, 1, 0, 0, 5], [0, -2, -2, 1], [0, -2, -3, 1], [0, -1, -1], [2], [0]),
  bask: seq(210, [0, 0, 0, 0, 1], [0, 0, 1, 0, 2], [0, 0, 2, 0, 3], [0, 0, 1, 0, 3], [0, 0, 0, 1, 2], [0, 0, 0, 2], [0]),
  twirl: seq(100, [3, 2], [5, 5], [6, 6, 0, 0, 0, 1], [7, 3, 0, 0, 0, 1], [6, -2, 0, 0, 0, 1], [6, -5], [5, -6], [3, -3], [2, 0, 0, 0, 0, 1], [0, 0, 0, 2], [0]),
  tumble: seq(80, [2, -2], [3, -4, 0, 2, 0, 1], [0, -6, 0, 7, 0, 1], [2, -8, 0, 4], [0, -10, 0, 8], [2, -8, 0, 3, 0, 1], [0, -6, 0, 7, 0, 1], [2, -3, 0, 2], [0, 0, 0, 3], [0, 0, 2], [0, 0, -2], [0]),
  blink: seq(90, [0, -4], [0, 4], [0, -4, 0, 0, 0, 1], [0, 4], [0, 6], [0, -6, 0, 0, 0, 1], [0, 2], [0]),
  twinkle: seq(80, [1], [2, 0, 1], [3, 0, -1], [2, 0, 1], [3, 0, -1], [4, 0, 1], [3, 0, -1], [2, 0, 1], [1]),
  breach: seq(110, [0, 2, 0, 3], [2, 2], [6, 1], [10], [12, -1], [12, -2, 0, 0, 0, 1], [8, -2, 0, 0, 0, 1], [3, -1, 0, 0, 0, 1], [0, 0, 0, 4], [0, 0, 0, 2], [1]),
  preen: seq(130, [0, 0, -2], [0, 0, -4, 1], [0, 0, -3, 1], [0, 0, -4, 1], [0, 0, -3, 1], [0, 0, 0, 0, 1], [0, 0, 1, 0, 2], [0]),
  dive: seq(80, [0, 0, 0, 4], [5, 2], [9, 1], [12, -1], [12, -3], [8, -6], [3, -8], [0, -9, 0, 6], [0, -9, 0, 2], [2, -6], [0, -4], [2, -2], [0]),
  glow: seq(170, [0, 0, 0, 0, 1], [1, 0, 0, 0, 2], [1, 0, 0, 0, 3], [2, 0, 0, 0, 3], [1, 0, 0, 0, 2], [0, 0, 0, 1], [0]),
  flutter: seq(65, [0, 0, 0, 4], [4], [7], [6], [9], [8], [11], [9, 1], [11, 1], [8, -1], [9, -1], [5], [2], [0, 0, 0, 5], [0, 0, 0, 2], [0]),
};
// The four frames of a pet's picture: 0 at rest, 1 wings or tail one way, 2 halfway there, 3 the other way.
// Each line is what a pet does with them when left alone: the frames, how long each one lasts, and how long the whole pause is.
const FLAP = [1, 2, 0, 3, 3, 0, 2], LIMB = {
  'pet-dog': [[2, 1, 2, 0, 3, 0, 2, 1, 2, 0, 3, 0, 2, 1, 2, 0, 3, 0], 85, 3600], 'pet-cat': [[2, 1, 1, 1, 2, 0, 3, 3, 3, 0], 260, 3400], 'pet-loaf': [[2, 1, 2, 0], 300, 5200],
  'pet-owl': [[2, 1, 1, 2], 160, 6400], 'journey-owl': [[2, 1, 2, 0, 3, 0], 150, 4200], 'journey-dragon': [[2, 1, 1, 1, 2, 0, 3, 3, 0], 190, 4600], 'friend-dragon': [[2, 1, 2, 0, 3, 0, 2, 1, 2, 0], 80, 3000],
  'journey-fox': [[2, 1, 1, 2, 0, 3, 3, 0], 240, 2600], 'journey-sprite': [[1, 2, 0, 3, 0, 2], 70, 420], 'friend-whale': [[2, 1, 1, 2, 0, 3, 3, 0], 220, 1760],
  'acc-drake': [[2, 1, 2, 0, 3, 3, 0, 2, 1, 2, 0, 3, 0], 130, 4400], 'pet-dragon': [[2, 1, 1, 2, 0, 3, 3, 3, 3, 0], 200, 5200], 'pet-griffin': [[2, 1, 2, 0, 3, 3, 3, 0], 150, 4800], 'pet-phoenix': [[2, 1, 2, 0, 3, 0, 2, 1, 2, 0, 3, 0], 105, 3400],
};
export function petLimb(id, age, kind, since) {
  const [frames, step, every] = LIMB[id] ?? []; if (!frames) return 0;
  if (kind && since < 1900) return id === 'pet-cat' || id === 'pet-loaf' ? [2, 1, 2, 0, 3, 0][Math.floor(since / 130) % 6] : FLAP[Math.floor(since / 75) % FLAP.length];
  return frames[Math.floor((age % every) / step)] ?? 0;
}
// What drifts around the pets with magic in them. way: up, down or round. Small, few, and never in front of a face for long.
const AIR = {
  'acc-drake': { way: 'up', n: 7, over: 2300, colors: ['#ffe79a', '#ffae3d', '#f0662e'] }, 'pet-dragon': { way: 'down', n: 8, over: 3600, colors: ['#ffffff', '#c9f1ff', '#8fd4ff'], flake: true }, 'pet-griffin': { way: 'round', n: 5, over: 4200, colors: ['#fff6cf', '#ffd45e', '#e6a832'], flake: true },
  'pet-phoenix': { way: 'up', n: 11, over: 2000, colors: ['#fffbe0', '#ffd257', '#ff7a35'] }, 'journey-dragon': { way: 'round', n: 5, over: 5200, colors: ['#ffffff', '#cdb8ff', '#8d6be0'], flake: true }, 'journey-fox': { way: 'up', n: 6, over: 3200, colors: ['#e6fff4', '#8ff0cc', '#a98be8'] },
  'journey-sprite': { way: 'down', n: 5, over: 2600, colors: ['#fffbe0', '#ffe07a', '#9ff0cf'] }, 'friend-whale': { way: 'round', n: 4, over: 5600, colors: ['#ffffff', '#a8e4ff', '#5fb0f0'], flake: true }, 'pet-slime': { way: 'up', n: 3, over: 3000, colors: ['#eafff7', '#9ff0d2', '#5fcfae'] },
};
const part = v => v - Math.floor(v), rnd = n => part(Math.sin(n * 127.1) * 43758.5453);
export const hasAir = id => id in AIR;
// Every speck as [x, y, size, color, shape] in picture pixels, measured from the pet's middle at the ground.
export function petAir(id, age) {
  const a = AIR[id], out = []; if (!a) return out;
  for (let n = 0; n < a.n; n++) {
    const life = age / a.over + n * .618, t = part(life), turn = Math.floor(life) * 7 + n, r = rnd(turn + 3), side = n % 2 ? 1 : -1, size = t < .12 || t > .86 ? 1 : t < .6 ? 3 : 2;
    const x = a.way === 'round' ? Math.cos(life * Math.PI * 2) * (70 + r * 14) : side * (34 + r * 48) + Math.sin(life * 9 + n) * 7, y = a.way === 'up' ? -20 - t * 200 : a.way === 'down' ? -214 + t * 206 : -112 + Math.sin(life * Math.PI * 2) * 66 - n * 9;
    out.push([Math.round(x), Math.round(y), size, a.colors[t < .35 ? 0 : t < .7 ? 1 : 2], a.flake && size > 1]);
  }
  return out;
}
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
// What each pet has on its mind, for the moves that answer a hand or a game.
const SIGNS = {
  heart: [heart, '#ff9bb4'], fish: ['..##..#', '.######', '#.####.', '#####..', '.######', '..##..#'], bone: ['##...##', '#######', '.#####.', '.#####.', '#######', '##...##'], zed: ['####...', '..#....', '.#.....', '####.##', '......#', '.....##'],
  feather: ['....##.', '..####.', '.#####.', '.####..', '.##....', '#......'], gear: ['..#.#..', '.#####.', '##...##', '##...##', '.#####.', '..#.#..'], drop: ['...#...', '..###..', '.#####.', '.#####.', '.#####.', '..###..'], coin: ['..###..', '.##.##.', '.#.#.#.', '.#.#.#.', '.##.##.', '..###..'],
  snow: ['#..#..#', '.#.#.#.', '..###..', '..###..', '.#.#.#.', '#..#..#'], flame: ['...#...', '..##...', '.####.#', '.######', '.##.##.', '..###..'], flame2: ['...#...', '..##...', '.####.#', '.######', '.##.##.', '..###..'], moon: ['..###..', '.###...', '.##....', '.##....', '.###...', '..###..'], spark: ['...#...', '...#...', '.#####.', '.#####.', '...#...', '...#...'],
}, TINT = { fish: '#ffb27a', bone: '#fff0cf', zed: '#c9c3ff', feather: '#ffe2ae', gear: '#ffcb4e', drop: '#7fe0ff', coin: '#ffd23f', snow: '#d9f3ff', flame: '#ff9a3c', flame2: '#9fd8ff', moon: '#e6e2ff', spark: '#fff29a' };
export const signsFor = (id, kind) => { const own = SIGNS[PETS[id]?.sign]; return ['petted', 'played'].includes(kind) && own ? [...EMOTES[kind], Array.isArray(own[0]) ? own[0] : own, TINT[PETS[id].sign] ?? own[1]] : EMOTES[kind]; };
export const EMOTES = { petted: [heart, '#ff7d9c'], played: [note, '#8fe6ff'], cheer: [star, '#ffd873'], party: [star, '#ffd873', heart, '#ff7d9c', note, '#8fe6ff'] };
export const MOOD_FOR = 2600;
