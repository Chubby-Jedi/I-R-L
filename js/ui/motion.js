// How a hero moves: plain arithmetic, from a moment in time to a pose. Nothing is drawn or remembered here, so a redraw of the page never interrupts a movement.
// Lengths are pixels of the artwork, angles are radians. Feet never leave the ground.
const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k;
export const smooth = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
export const dice = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// The value at time t of something that rests at every [time, value] and eases from one to the next.
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, u] = keys[i - 1], [b, v] = keys[i]; return mix(u, v, smooth((t - a) / (b - a))); }
  return keys.at(-1)[1];
}
// A curve through evenly spaced values, without corners.
export function curve(list, at) {
  const i = Math.floor(at), k = at - i, p = n => list[Math.max(0, Math.min(list.length - 1, n))], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2), m = (c - a) * .4, n = (d - b) * .4, k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * b + (k3 - 2 * k2 + k) * m + (3 * k2 - 2 * k3) * c + (k3 - k2) * n;
}

// Air goes in quicker than it goes out, and there is a small rest before the next breath.
export const BREATH = 3800;
export const breath = t => { const p = ((t % BREATH) + BREATH) % BREATH / BREATH; return p < .38 ? smooth(p / .38) : p < .46 ? 1 : p < .9 ? 1 - smooth((p - .46) / .44) : 0; };
// How far the eyelids are down, 0 to 1. A blink takes 170 ms, every few seconds, and now and then there are two.
const BLINKS = [2600, 6100, 6430, 10300, 14900], ROUND = 17000;
export const blink = t => { const p = t % ROUND; for (const b of BLINKS) if (p >= b && p < b + 170) return track(p - b, [[0, 0], [55, 1], [95, 1], [170, 0]]); return 0; };
// The head turns to something, stays there a while, and turns to something else.
const LOOK = 4600; const glance = (t, seed) => { const n = Math.floor(t / LOOK), pick = i => { const r = dice(i + seed); return r < .34 ? 0 : (r - .67) * 2.6; }; return mix(pick(n - 1), pick(n), smooth((t - n * LOOK) / 900)); };

export const ACTS = { swing: 780, show: 1300, cheer: 1750, party: 2700, nod: 900 };
// held: something is in the right hand. gentle: a thing to be shown and not swung. grounded: a staff that stands on the floor. free: the arms can leave the body.
function act(kind, t, { held, gentle, free }) {
  const o = { L: 0, R: 0, EL: 0, ER: 0, W: 0, crouch: 0, lean: 0, tilt: 0, nod: 0, lid: 0, stir: 0, carry: 0 }, arm = free ? 1 : .0;
  if (kind === 'swing') { // wind up, strike, follow through, and back to rest
    o.R = track(t, [[0, 0], [190, .24], [310, -.5], [430, -.58], [780, 0]]) * arm; o.W = track(t, [[0, 0], [190, -.46], [310, .56], [430, .66], [780, 0]]);
    o.ER = track(t, [[0, 0], [190, -.5], [310, -.12], [430, -.05], [780, 0]]) * arm; o.L = track(t, [[0, 0], [190, .16], [320, -.05], [780, 0]]) * arm; o.EL = o.L * .8; o.lean = track(t, [[0, 0], [190, -4], [320, 6], [450, 5], [780, 0]]); o.crouch = track(t, [[0, 0], [190, 5], [320, 2], [780, 0]]); o.tilt = track(t, [[0, 0], [190, -.03], [330, .035], [780, 0]]); o.stir = track(t, [[0, 0], [310, 1], [780, 0]]); o.carry = track(t, [[0, 0], [120, 1], [560, 1], [780, 0]]);
  } else if (kind === 'show') {
    o.R = track(t, [[0, 0], [150, .08], [420, -.5], [900, -.46], [1300, 0]]) * arm; o.ER = o.R * .5; o.W = -(o.R + o.ER) + track(t, [[0, 0], [420, -.1], [640, .12], [900, -.04], [1300, 0]]); o.crouch = track(t, [[0, 0], [150, 3], [420, -3], [1300, 0]]); o.tilt = track(t, [[0, 0], [420, .03], [900, .03], [1300, 0]]); o.stir = track(t, [[0, 0], [420, .6], [1300, 0]]); o.carry = track(t, [[0, 0], [150, 1], [1050, 1], [1300, 0]]);
  } else if (kind === 'cheer' || kind === 'party') { // down first, then both arms up, and up again
    const end = ACTS[kind], more = kind === 'party', up = more ? [[1500, 1.4], [1800, 1.72], [2150, 1.42]] : [], hop = more ? [[1500, 3], [1800, -7], [2150, 0]] : [];
    o.L = track(t, [[0, 0], [190, -.1], [450, 1.72], [720, 1.42], [980, 1.72], [1250, 1.5], ...up, [end, 0]]) * arm; o.R = -track(t, [[0, 0], [220, -.1], [480, held ? .62 : 1.68], [750, held ? .44 : 1.38], [1010, held ? .62 : 1.68], [1280, held ? .5 : 1.46], ...up.map(([a, b]) => [a, held ? b * .38 : b]), [end, 0]]) * arm; o.EL = o.L * .42; o.ER = o.R * .42;
    o.W = held ? -(o.R + o.ER) + Math.sin(t / 150) * .035 * track(t, [[0, 0], [400, 1], [end - 500, 1], [end, 0]]) : 0; o.crouch = track(t, [[0, 0], [190, 9], [430, -7], [720, 2], [960, -7], [1250, 1], ...hop, [end, 0]]); o.tilt = Math.sin(t / 150) * .022 * track(t, [[0, 0], [400, 1], [end - 500, 1], [end, 0]]); o.lid = track(t, [[0, 0], [420, 0], [500, 1], [end - 640, 1], [end - 540, 0]]); o.stir = track(t, [[0, 0], [450, 1], [end, 0]]); o.carry = track(t, [[0, 0], [200, 1], [end - 260, 1], [end, 0]]);
  } else if (kind === 'nod') { o.nod = track(t, [[0, 0], [160, 5], [330, 0], [500, 4], [700, 0]]); o.crouch = o.nod * .3; o.L = track(t, [[0, 0], [250, .16], [900, 0]]) * arm; o.R = -o.L; o.EL = -o.L; o.ER = -o.R; }
  if (gentle && kind === 'swing') o.W *= .4; return o;
}
export const STILL = Object.freeze({ chest: 0, sway: 0, lean: 0, crouch: 0, tilt: 0, hx: 0, hy: 0, wide: 0, L: 0, R: 0, EL: 0, ER: 0, W: 0, carry: 0, cape: 0, wing: 0, mane: 0, tail: 0, lid: 0, flow: 0 });
// what: { kind, since } for a movement with a purpose, laid over the idle one. simple: only what is cheap.
export function heroPose(t, { seed = 0, what = null, held = false, gentle = false, grounded = false, free = true, simple = false } = {}) {
  t += seed * 1000; const b = breath(t), late = breath(t - 170), a = what && what.since >= 0 && what.since < ACTS[what.kind] ? act(what.kind, what.since, { held, gentle, free }) : act('', 0, {}), calm = 1 - a.carry * .8;
  // the weight goes from one leg to the other and stays there for a while
  const w = Math.sin(t / 2900) + .45 * Math.sin(t / 1730 + 1.3), sway = (w / (1 + Math.abs(w) * .35)) * 2.6 * calm, look = simple ? 0 : glance(t, seed + 7), arm = free ? 1 : 0, hang = arm * (grounded ? .35 : 1);
  return {
    chest: b * 3.4, wide: b * .014, sway, lean: a.lean - sway * .35, crouch: a.crouch, tilt: look * .02 + sway * .0024 + a.tilt, hx: look * 1.8 - sway * .25, hy: late * .9 - b * .9 + a.nod,
    L: arm * (.018 + .02 * Math.sin(t / 1210 + .6) + late * .022) + a.L, R: -hang * (.014 + .018 * Math.sin(t / 1370 + 2.4) + late * .02) + a.R, EL: -arm * (.02 + .03 * Math.sin(t / 1210 - .2)) + a.EL, ER: hang * (.02 + .026 * Math.sin(t / 1370 + 1.6)) + a.ER, W: hang * .012 * Math.sin(t / 1370 + 1.7) + a.W, carry: a.carry,
    cape: 1 + a.stir * 2.2, flow: t / 620, wing: .5 + .5 * Math.sin(t / 880) + a.stir * .9 * Math.sin(t / 62), mane: Math.sin(t / 1180 + .5) * 1.6 - sway * .35 + a.stir * 3 * Math.sin(t / 130), tail: Math.sin(t / 760) + .35 * Math.sin(t / 310) + a.stir * 1.6 * Math.sin(t / 95), lid: Math.max(blink(t), a.lid),
  };
}
// How fast the weapon goes at a moment of a swing. The fast part leaves a trail.
export const trail = what => what?.kind === 'swing' && what.since > 205 && what.since < 350 ? [52, 39, 26, 13] : [];
