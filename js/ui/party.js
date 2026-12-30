// Celebrations: a different one for a hero level, a stat, a path, an achievement and a treasure. They are made of light only.
// Nothing here is solid and nothing takes a tap, so a deed can be logged straight through the middle of one.
import { CATEGORIES } from '../data/activities.js';
import { RARITIES } from '../data/cosmetics.js';
import { SETS } from '../data/sets.js';
import { $, still } from './dom.js';
import { endFestival, festival, festivalFor } from './festival.js';

const GOLD = ['#ffd76a', '#fff3cf', '#ffb03a'], rank = r => Object.keys(RARITIES).indexOf(r);
const COLORS = { common: ['#dfe4ff', '#aab4e8'], uncommon: ['#7fe08a', '#d5ffd2'], rare: ['#5ab0ff', '#d6ecff'], epic: ['#c07bff', '#f0d9ff'], legendary: ['#ffb03a', '#ffe9a8', '#ff7a3a'], mythic: ['#ff6fae', '#8fe8ff', '#ffe27a', '#b58bff'] };
// Each kind owns a few patterns and walks through them, so the same one never comes twice in a row.
const turn = {}, next = (kind, list) => list[(turn[kind] = (turn[kind] ?? Math.floor(Math.random() * list.length)) + 1) % list.length];
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);

function piece(box, color, size, shape, frames, opt) {
  const el = document.createElement('i'); el.className = 'spark ' + shape; el.style.cssText = `--s:${size}px;color:${color}`; box.append(el);
  el.animate(frames, { fill: 'both', easing: 'cubic-bezier(.15,.7,.35,1)', ...opt });
}
const at = (x, y, more = '') => `translate(${x}px,${y}px) ${more}`;
// Every pattern gets a layer, its middle, how many pieces to use and the colors.
const SHAPES = {
  burst: (b, x, y, n, c, s) => { for (let i = 0; i < n; i++) { const a = TAU * i / n, d = rnd(90, 190); piece(b, c[i % c.length], rnd(6, 12), s, [{ transform: at(x, y, 'scale(.3)'), opacity: 1 }, { transform: at(x + Math.cos(a) * d, y + Math.sin(a) * d, 'scale(1) rotate(200deg)'), opacity: 1, offset: .6 }, { transform: at(x + Math.cos(a) * d * 1.15, y + Math.sin(a) * d * 1.15 + 40, 'scale(.2) rotate(320deg)'), opacity: 0 }], { duration: rnd(900, 1500) }); } },
  fountain: (b, x, y, n, c, s) => { for (let i = 0; i < n; i++) { const dx = rnd(-170, 170), h = rnd(120, 250); piece(b, c[i % c.length], rnd(6, 12), s, [{ transform: at(x, y + 110, 'scale(.4)'), opacity: 0 }, { transform: at(x + dx * .5, y + 110 - h, 'rotate(140deg)'), opacity: 1, offset: .4 }, { transform: at(x + dx, y + 210, 'rotate(420deg) scale(.7)'), opacity: 0 }], { duration: rnd(1200, 2000), delay: rnd(0, 350), easing: 'linear' }); } },
  spiral: (b, x, y, n, c, s) => { for (let i = 0; i < n; i++) { const a = TAU * i / n * 2, p = [0, .35, .7, 1].map(k => ({ transform: at(x + Math.cos(a + k * 5) * (150 * (1 - k) + 26), y + Math.sin(a + k * 5) * (110 * (1 - k) + 26) - k * 90, `scale(${1.1 - k * .6})`), opacity: k === 1 ? 0 : k ? 1 : 0 })); piece(b, c[i % c.length], rnd(5, 10), s, p, { duration: 1600, delay: i * 18, easing: 'linear' }); } },
  unfurl: (b, x, y, n, c, s) => { for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, d = 60 + (i >> 1) * 9; piece(b, c[i % c.length], rnd(7, 12), s, [{ transform: at(x, y, 'scale(.3)'), opacity: 0 }, { transform: at(x + side * d, y + Math.sin(i) * 26, `scale(1) rotate(${side * 40}deg)`), opacity: 1, offset: .35 }, { transform: at(x + side * (d + 14), y + 150 + rnd(0, 80), `rotate(${side * 420}deg)`), opacity: 0 }], { duration: rnd(1700, 2500), delay: i * 14, easing: 'ease-in-out' }); } }, // a banner opening from the middle
  rise: (b, x, y, n, c, s) => { for (let i = 0; i < n; i++) { const dx = rnd(-innerWidth * .42, innerWidth * .42); piece(b, c[i % c.length], rnd(5, 11), s, [{ transform: at(x + dx, y + 200), opacity: 0 }, { transform: at(x + dx + rnd(-20, 20), y + 40), opacity: 1, offset: .4 }, { transform: at(x + dx + rnd(-30, 30), y - 190, 'scale(.3) rotate(180deg)'), opacity: 0 }], { duration: rnd(1300, 2200), delay: rnd(0, 500), easing: 'ease-out' }); } },
  rain: (b, x, y, n, c, s) => { for (let i = 0; i < n; i++) { const fx = rnd(0, innerWidth); piece(b, c[i % c.length], rnd(6, 12), s, [{ transform: at(fx, -20), opacity: 1 }, { transform: at(fx + rnd(-60, 60), innerHeight * .75, `rotate(${rnd(300, 900)}deg)`), opacity: 0 }], { duration: rnd(1700, 2800), delay: rnd(0, 700), easing: 'cubic-bezier(.3,.2,.7,1)' }); } },
  ribbons: (b, x, y, n, c, s) => { for (let i = 0; i < n; i++) { const left = i % 2, sx = left ? -10 : innerWidth + 10, ex = innerWidth * (left ? rnd(.1, .6) : rnd(.4, .9)); piece(b, c[i % c.length], rnd(7, 13), s, [{ transform: at(sx, y + 160, 'scale(.6)'), opacity: 1 }, { transform: at((sx + ex) / 2, y - rnd(60, 150), 'rotate(300deg)'), opacity: 1, offset: .45 }, { transform: at(ex, y + rnd(120, 260), 'rotate(700deg)'), opacity: 0 }], { duration: rnd(1400, 2100), delay: rnd(0, 260), easing: 'linear' }); } },
};
const PLANS = {
  level: { shapes: ['fountain', 'rise', 'spiral'], piece: 'star' }, stat: { shapes: ['spiral', 'burst'], piece: 'gem' },
  achievement: { shapes: ['ribbons', 'burst', 'rain'], piece: 'slip' }, title: { shapes: ['unfurl'], piece: 'slip' }, treasure: { shapes: ['burst', 'spiral', 'rain'], piece: 'gem' }, grand: { shapes: ['rain', 'ribbons', 'fountain'], piece: 'star' },
};
const SAY = {
  level: ['Stronger than this morning.', 'The training dummy has requested a transfer.', 'Your shadow stands a little taller.', 'Same boots, bigger footprints.', 'Someone re-tuned a lute for you.'],
  title: ['Somebody is embroidering it on a banner.', 'Yours, forever.', 'Say it out loud once. It helps.', 'The herald has been practicing.'],
  achievement: ['A feat worth remembering.', 'The songbook needed a new page anyway.', 'Carved somewhere sensible.', 'The scribes are out of ink.'],
  treasure: ['It was waiting for you.', 'Finders, keepers. Mostly keepers.', 'Earned, not bought.', 'It fits. Of course it fits.'],
};
// What this deed is worth celebrating as, the biggest thing first. Nothing for an ordinary deed.
function occasion(r, entry) {
  const top = [...r.titles, ...r.items].sort((a, b) => rank(b.rarity) - rank(a.rarity))[0], feat = [...r.ach].sort((a, b) => rank(b.rarity) - rank(a.rarity))[0];
  if (top && rank(top.rarity) >= 4) return { kind: 'grand', name: top.name, colors: COLORS[top.rarity], size: 3 };
  if (r.levelUp) return { kind: 'level', name: `Level ${r.levelUp}`, colors: GOLD, size: r.levelUp % 10 === 0 ? 3 : r.levelUp % 5 === 0 ? 2 : 1 };
  if (r.titles.includes(top) && top) return { kind: 'title', name: top.name, colors: COLORS[top.rarity], size: 2 };
  if (r.items.length) return { kind: 'treasure', name: r.items[0].name, colors: COLORS[r.items[0].rarity], size: 2 };
  if (feat && rank(feat.rarity) >= 2) return { kind: 'achievement', name: feat.name, colors: COLORS[feat.rarity], size: 2 };
  if (r.statUp) return { kind: 'stat', name: `${CATEGORIES[entry.cat].stat} ${r.statUp}`, colors: [CATEGORIES[entry.cat].color, '#fff'], size: r.statUp % 5 === 0 ? 2 : 1 };
  if (feat) return { kind: 'achievement', name: feat.name, colors: COLORS[feat.rarity], size: 1 };
  return null;
}
let last = null;
const gone = () => { last?.remove(); last = null; };
export function party(r, entry) {
  gone(); endFestival(); if (r.tiers.length) return; // a finished tier brings its own medal
  // The moments that deserve a scene get one, the biggest first. Everything smaller is a handful of sparks, and most deeds are neither.
  const set = r.titles.find(t => t.set), c = CATEGORIES[entry.cat];
  if (set) return setDone(set); if (festivalFor([...r.items, ...r.titles])) return;
  if (r.levelUp) return festival('level', { name: `Level ${r.levelUp}`, eyebrow: next('say-level', SAY.level), level: r.levelUp });
  if (r.statUp && r.statUp % 5 === 0) return festival('stat', { name: `${c.stat} ${r.statUp}`, eyebrow: 'Stat milestone', color: c.color, cat: entry.cat, level: r.statUp });
  const o = occasion(r, entry); if (!o || still()) return;
  const box = document.createElement('div'), plan = PLANS[o.kind], shape = next(o.kind, plan.shapes), n = [0, 12, 24, 40][o.size]; box.className = `party p-${o.kind} size${o.size}`; box.dataset.shape = shape; box.style.setProperty('--c', o.colors[0]);
  const x = innerWidth / 2, y = Math.min(innerHeight * .34, 300);
  if (o.size > 1) box.innerHTML = `<span class="halo" style="top:${y}px"></span>`;
  if (o.kind === 'title') { const cloth = document.createElement('span'); cloth.className = 'banner'; cloth.style.top = `${y}px`; box.append(cloth); }
  if (o.size > 1) { const word = document.createElement('span'); word.className = 'word'; word.style.top = `${y}px`; word.textContent = o.name; box.append(word); }
  $('#fx').append(last = box); SHAPES[shape](box, x, y, n, o.colors, plan.piece); setTimeout(() => { if (last === box) gone(); }, 3200);
}
// title: the title a finished set gives, which knows its set.
export function setDone(title) { const x = SETS[title.set]; festival('set', { name: x.name, eyebrow: 'The whole set is yours', color: x.color, pieces: x.pieces.length }); }
// What a purchase or a claimed reward is worth. Most are worth a quiet word and no more.
export function boughtParty(items, titles = []) { const set = titles.find(t => t.set); if (set) setDone(set); else festivalFor(items); }
// The headline and the line under it for the message that opens the full celebration.
export function partyLine(r, s) {
  const RANK = x => rank(x.rarity), top = [...r.titles.map(x => ({ x, kind: 'title', text: `New title: ${x.name}` })), ...r.items.map(x => ({ x, kind: 'treasure', text: `Treasure found: ${x.name}` })), ...r.ach.map(x => ({ x, kind: 'achievement', text: `Achievement: ${x.name}` }))].sort((a, b) => RANK(b.x) - RANK(a.x))[0];
  const lead = r.levelUp && !(top && RANK(top.x) >= 4) ? { kind: 'level', text: `Level ${r.levelUp}!` } : top, others = [r.levelUp && lead !== top ? top?.text : r.levelUp ? `Level ${r.levelUp}` : '', r.statUp ? `${CATEGORIES[r.entry.cat].stat} rose to ${r.statUp}` : ''].filter(Boolean);
  return [lead.text, [next('say-' + lead.kind, SAY[lead.kind]), ...others].join(' ')];
}
