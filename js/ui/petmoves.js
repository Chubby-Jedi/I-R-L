// How pets move. A move is a list of keyframes [up, side, head, squash, lift, flip, roll] with a time between two of them in milliseconds. ui/puppet.js shows the curve that
// goes through them, so there is no such thing as a step: 
// up: off the ground. side: whole body. head: the head alone, sideways. squash: how much flatter it is. lift: head or lid raised. flip: facing the other way. roll: turned over, in degrees.
import { PETS } from '../data/pets.js';
import { curve, smooth } from './motion.js';
const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k;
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
  rollover: seq(150, [0, 1, 0, 4], [0, 4, 0, 5, 0, 0, -35], [1, 7, 0, 2, 0, 0, -100], [1, 8, 0, 1, 0, 0, -168], [0, 7, 1, 2, 0, 0, -190], [0, 8, -1, 1, 0, 0, -166], [0, 7, 1, 2, 0, 0, -190], [0, 8, -1, 1, 0, 0, -168], [1, 6, 0, 2, 0, 0, -95], [0, 3, 0, 5, 0, 0, -25], [0, 0, 0, 3]),
  look: seq(330, [0, 0, -1.4], [0, 0, -2.6], [0, 0, -2.6], [0, 0, 0], [0, 0, 2.6], [0, 0, 2.6], [0, 0, 1]),
  bow: seq(170, [0, 0, 0, 3], [0, -1, -2, 7], [0, -1, -2.4, 8.5], [0, 1, -2, 8], [0, -1, -2.4, 8.5], [0, 1, -2, 8], [0, 0, 0, 3], [1, 0, 0, -1]),
  sit: seq(260, [0, 0, 0, 2], [0, 0, 0, 5], [0, 0, 1.5, 5], [0, 0, 1.5, 5], [0, 0, -1, 4], [0, 0, 0, -1.5]),
  groom: seq(150, [0, 0, 1], [0, 0, 3, 2, -1], [0, 0, 2.4, 2, .5], [0, 0, 3.2, 2, -1], [0, 0, 2.4, 2, .5], [0, 0, 3.2, 2, -1], [0, 0, 2.4, 2, .5], [0, 0, 1]),
  hover: seq(210, [0, 0, 0, 4], [3], [6, 1], [7, 0], [6, -1], [7, 0], [6, 1], [3], [0, 0, 0, 4], [0, 0, 0, 1]),
  jiggle: seq(85, [0, 0, 0, 3], [0, 0, 0, -3], [0, 0, 0, 4], [0, 0, 0, -3.5], [0, 0, 0, 3], [0, 0, 0, -2], [0, 0, 0, 1.4], [0, 0, 0, -.8]),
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
// ---- tails and wings, apart from the rest. Everything here is a value from -1 to 1 for ui/puppet.js to turn into angles.
// A tail: how long one wag takes, how much of the time it wags, and how much it moves when left alone. A wing: how long one beat takes, how long a flutter lasts, and how often there is one.
const WAG = { 'pet-dog': [330, 1, .55], 'pet-cat': [2600, 0, .8], 'pet-loaf': [3400, 0, .5], 'journey-fox': [2300, 0, .8], 'friend-dragon': [700, .6, .4], 'friend-whale': [2400, 0, .9], 'pet-dragon': [2500, 0, .7], 'acc-drake': [1700, .3, .6], 'pet-griffin': [2100, 0, .7], 'pet-phoenix': [2700, 0, 1] };
const BEAT = { 'pet-owl': [300, 900, 6400], 'journey-owl': [420, 840, 4200], 'journey-dragon': [620, 1240, 4600], 'friend-dragon': [300, 900, 3000], 'journey-sprite': [170, 1e9, 1e9], 'acc-drake': [420, 1260, 4400], 'pet-dragon': [640, 1280, 5200], 'pet-griffin': [440, 1320, 4800], 'pet-phoenix': [330, 1320, 3800] };
export function petLimbs(id, t, pose, busy) {
  const out = { tail: 0, tip: 0, wing: 0 }, wag = WAG[id], beat = BEAT[id], fast = busy ? 1 : 0;
  if (wag) { const [each, often, idle] = wag, lively = often ? mix(idle * .35, 1, smooth(Math.sin(t / 1500) * often + often - .3)) : idle, k = Math.max(lively, fast), pace = t / each * TAU; out.tail = Math.sin(pace) * k; out.tip = Math.sin(pace - 1.5) * k; if (id === 'pet-cat') out.tip += Math.max(0, Math.sin(t / 900)) ** 8 * Math.sin(t / 70) * .5; }
  if (beat) {
    const [each, long, every] = beat, at = t % every, flutter = every > 1e8 ? 1 : at < long ? smooth(at / 160) * smooth((long - at) / 220) : 0, lift = Math.min(1, Math.max(0, pose[0]) / 4), k = Math.max(flutter * .8, lift, fast * .75), rest = Math.sin(t / 1500) * .12; // off the ground means flying
    out.wing = mix(rest, Math.sin(t / (lift > .3 ? Math.min(each, 240) : each) * TAU), Math.min(1, k)); if (k > .02 && k < 1) out.wing = rest * (1 - k) + Math.sin(t / each * TAU) * k;
  }
  return out;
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
const REST = [0, 0, 0, 0, 0, 0, 0], full = r => REST.map((v, i) => r?.[i] ?? v), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const paths = new Map(), listOf = name => { let p = paths.get(name); if (!p) { const rows = [REST, ...MOVES[name].rows.map(full), REST]; paths.set(name, p = REST.map((_, i) => rows.map(r => r[i]))); } return p; };
export const moveTime = name => MOVES[name].step * (MOVES[name].rows.length + 1);
// A move at a moment: a curve through its steps, from rest and back to rest. A turn goes all the way round at an even pace.
const during = (name, t) => { const at = t / MOVES[name].step, lines = listOf(name); return lines.map((l, i) => i === 5 ? mix(l[Math.min(l.length - 1, Math.floor(at))], l[Math.min(l.length - 1, Math.floor(at) + 1)], smooth(at % 1)) : i === 6 && l.every(v => !v) ? 0 : curve(l, at)); };
// What a pet does when nobody is looking, one thing after another. The first is its favorite.
const PASTIME = {
  'pet-dog': ['wiggle', 'look', 'bow', 'wiggle', 'sit', 'tilt'], 'pet-cat': ['stretch', 'look', 'knead', 'groom'], 'pet-loaf': ['sigh', 'look', 'sigh'], 'pet-owl': ['tilt', 'fluff', 'look', 'hover'], 'journey-owl': ['tick', 'look', 'wind'], 'pet-slime': ['boing', 'jiggle', 'look', 'melt'],
  'pet-mimic': ['chomp', 'look', 'grin'], 'pet-dragon': ['rear', 'look', 'sigh', 'stretch'], 'acc-drake': ['rear', 'look', 'hop', 'stretch'], 'journey-dragon': ['rear', 'look', 'bask'], 'friend-dragon': ['hop', 'tilt', 'wiggle', 'look'], 'journey-fox': ['stretch', 'look', 'lean', 'bow'],
  'pet-griffin': ['preen', 'look', 'stretch', 'hover'], 'pet-phoenix': ['flap', 'preen', 'hover', 'look'],
};
// Which one comes next is chance, but never the same one twice, and its favorite comes most.
const pick = (list, n) => { const at = i => { const r = rnd(i * 3 + list.length); return r < .3 ? 0 : 1 + Math.floor((r - .3) / .7 * (list.length - 1)) % Math.max(1, list.length - 1); }, k = at(n) % list.length; return list[list.length > 1 && k === at(n - 1) % list.length ? (k + 1) % list.length : k]; };
const floats = id => PETS[id].idle === 'bob', drift = t => { const a = Math.sin(t / 660) * 1.5 + 1.5, b = Math.sin(t / 1470) * .8; return [a, b, 0, 0, 0, 0, 0]; };
function idle(id, t) {
  const p = PETS[id]; if (floats(id)) return drift(t);
  const list = PASTIME[id] ?? [p.idle], n = Math.floor(t / p.every), at = t - n * p.every - p.every * (.2 + .25 * rnd(n + 5)), name = pick(list, n); return at > 0 && at < moveTime(name) ? during(name, at) : REST;
}
// way: the same thing is not answered the same way every time. 0 is how it always was.
const answer = (id, kind, way = 0) => { const p = PETS[id], own = floats(id) ? 'sway' : (PASTIME[id] ?? [p.idle])[0], other = floats(id) ? 'loop' : (PASTIME[id] ?? [p.idle]).at(-1); if (kind === 'noticed') return [floats(id) ? 'twinkle' : way % 2 ? 'look' : 'tilt'];
  if (kind === 'dozy') return [['stretch', 'sigh', 'purr'][way % 3]];
  if (way % 3) return { petted: way % 3 === 1 ? [p.petted, own] : [other, p.petted], played: way % 3 === 1 ? [p.played, own, p.played] : [other, p.played], cheer: way % 3 === 1 ? [own] : [p.idle === 'sigh' ? 'squish' : 'hop', own], party: way % 3 === 1 ? [p.played, own, p.petted] : ['hop', p.played, own] }[kind] ?? [];
  return { petted: [p.petted], played: [p.played, p.played], cheer: [floats(id) ? 'sway' : p.idle === 'sigh' ? 'sigh' : 'hop'], party: [p.played, 'hop', p.petted] }[kind] ?? []; };
export const answerTime = (id, kind, way) => answer(id, kind, way).reduce((n, m) => n + moveTime(m) + 90, 0);
function answering(id, kind, since, way) { let t = since; for (const name of answer(id, kind, way)) { const long = moveTime(name); if (t < long) return during(name, t); if ((t -= long + 90) < 0) return REST; } return null; }
// mood: { kind, at, from } or null. kind: petted, played, cheer (something good happened) or party (something great did). from: the pose it was in when that began.
// Every change of mind is a movement too: the old pose melts into the new one, so nothing ever jumps.
export function petPose(id, t, mood) {
  if (!PETS[id]) return REST; const own = idle(id, t); if (!mood) return own;
  const since = t - mood.at, long = answerTime(id, mood.kind, mood.way); if (since < 0) return own;
  if (since < long) { const now = add(answering(id, mood.kind, since, mood.way) ?? REST, floats(id) ? drift(t) : REST), k = smooth(since / (200 + Math.abs(mood.from?.[6] ?? 0) * 2.2)); return mood.from && k < 1 ? now.map((v, i) => mix(mood.from[i] ?? 0, v, k)) : now; }
  const k = smooth((since - long) / 420); return k < 1 ? own.map((v, i) => mix(floats(id) ? drift(t)[i] : 0, v, k)) : own;
}
const PACE = { sigh: 4200, wiggle: 1700, boing: 2300 };
export const petBreath = (id, t) => .5 - .5 * Math.cos(t / (PACE[PETS[id]?.idle] ?? 2900) * TAU);
// Lids: a slow blink now and then, and eyes that close with pleasure when it is petted.
export function petLids(id, t, mood) { const p = (t + 900) % 5300, b = p < 220 ? Math.sin(p / 220 * Math.PI) ** .6 : 0, since = mood?.kind === 'petted' ? t - mood.at : -1; return since > 0 && since < 1700 ? Math.max(b, smooth(since / 180) * smooth((1700 - since) / 220)) : b; }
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
