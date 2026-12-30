// The wishlist: goals the player is saving or working toward. One of them is featured on Home. It changes no price and no rule.
// A goal is written down as the id of a cosmetic, a Stronghold room at some stage ("room-study-2"), a pet accessory ("gear-bow"), or a whole set ("set:frost").
import { LIMITS } from '../data/config.js';
import { ACHIEVEMENTS } from '../data/progression.js';
import { BY_ID } from '../data/cosmetics.js';
import { GOODS } from '../data/goods.js';
import { SETS } from '../data/sets.js';
import { levelOf, owns, priceOf, statLevel, summarize } from './game.js';
import { collectedPct } from './collection.js';

const ACH = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a])), has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const setGoal = id => `set:${id}`;
// What an id stands for: { kind, id, name, rarity, c } with kind item, set, room or gear. Nothing for anything that cannot be a goal.
export function goalOf(id) {
  if (has(BY_ID, id)) return { kind: 'item', id, name: BY_ID[id].name, rarity: BY_ID[id].rarity, c: BY_ID[id] };
  if (has(GOODS, id) && ['room', 'gear'].includes(GOODS[id].kind)) return { kind: GOODS[id].kind, id, name: GOODS[id].name, rarity: GOODS[id].rarity, c: GOODS[id] };
  const set = typeof id === 'string' && id.startsWith('set:') ? id.slice(4) : ''; if (!has(SETS, set)) return null;
  return { kind: 'set', id, set, name: `The ${SETS[set].name} set`, rarity: BY_ID[SETS[set].aura].rarity, c: SETS[set] };
}
export const goalMet = (s, id) => { const g = goalOf(id); return !!g && (g.kind === 'set' ? g.c.pieces.every(p => owns(s, p)) : owns(s, id)); };
export const canWish = (s, id) => { const g = goalOf(id); return !!g && !g.c.retired && g.rarity !== 'starter' && !goalMet(s, id); };
export const wished = (s, id) => s.wishes.ids.includes(id);
export function toggleWish(s, id) {
  const w = s.wishes;
  if (wished(s, id)) { w.ids = w.ids.filter(x => x !== id); if (w.main === id) w.main = w.ids[0] ?? null; return { ok: true, on: false }; }
  if (!canWish(s, id)) return { ok: false, error: goalMet(s, id) ? 'You already own this.' : 'That item cannot be wished for.' };
  if (w.ids.length >= LIMITS.wishes) return { ok: false, error: `Your wishlist holds ${LIMITS.wishes} items. Take one off first.` };
  w.ids.push(id); w.main ??= id; return { ok: true, on: true, main: w.main === id };
}
export function featureWish(s, id) { if (!wished(s, id)) return { ok: false, error: 'That is not on your wishlist.' }; s.wishes.main = id; return { ok: true }; }
// Puts a goal on the list if it is not there yet, and on Home.
export function saveFor(s, id) { if (!wished(s, id)) { const r = toggleWish(s, id); if (!r.ok) return r; } return featureWish(s, id); }

// Moves granted wishes to the list of things that came true, and brings one back if it was lost to an undo. Returns what was granted now.
export function settleWishes(s, now) {
  const w = s.wishes, back = w.got.filter(g => !goalMet(s, g.id)), won = w.ids.filter(id => goalMet(s, id));
  if (!back.length && !won.length) return [];
  w.got = [...w.got.filter(g => !back.includes(g)), ...won.map(id => ({ id, t: now }))].slice(-LIMITS.wishes);
  w.ids = [...w.ids.filter(id => !won.includes(id)), ...back.map(g => g.id).filter(id => !w.ids.includes(id))].slice(0, LIMITS.wishes);
  if (!w.ids.includes(w.main)) w.main = w.ids[0] ?? null;
  return won;
}

// How close a goal is, as a list of steps. Each is { kind, value, target, done }. left: the coins still to save. next: for a set, the piece to get next.
export function wishState(s, id, sum) {
  const goal = goalOf(id), { c } = goal, r = c.reward, steps = [], lv = levelOf(s.xp).level; let next = null, sold = !r, price = null;
  if (goal.kind === 'set') {
    const miss = c.pieces.filter(p => !owns(s, p)).map(p => BY_ID[p]), buy = miss.filter(p => !p.reward && !p.retired), open = buy.filter(p => p.level <= lv);
    steps.push({ kind: 'pieces', value: c.pieces.length - miss.length, target: c.pieces.length });
    price = buy.reduce((n, p) => n + p.price, 0); if (buy.length) steps.push({ kind: 'coins', value: s.coins, target: price });
    next = [...(open.length ? open : buy)].sort((a, b) => open.length ? a.price - b.price : a.level - b.level || a.price - b.price)[0] ?? miss[0] ?? null; sold = !!buy.length;
  } else if (r?.achievement) { const a = ACH[r.achievement]; steps.push({ kind: 'achievement', a, value: Math.min(a.target, a.value(sum ?? summarize(s))), target: a.target, done: !!s.achievements[a.id] }); }
  else if (r?.journey) steps.push({ kind: 'journey', value: s.journeys[r.journey]?.length ?? 0, target: r.day });
  else if (r?.stat) steps.push({ kind: 'stat', stat: r.stat, value: statLevel(s, r.stat), target: r.level });
  else if (r?.collect) steps.push({ kind: 'collect', value: collectedPct(s), target: r.collect });
  else if (r?.tiers) steps.push({ kind: 'tiers', value: Object.keys(s.tiers).length, target: r.tiers });
  else if (r?.set) steps.push({ kind: 'pieces', value: SETS[r.set].pieces.filter(p => owns(s, p)).length, target: SETS[r.set].pieces.length });
  else if (r?.referral || r?.together) steps.push({ kind: r.referral ? 'referral' : 'together', value: r.together ? s.fellowship.wins : 0, target: r.referral ?? r.together });
  else if (r?.level) steps.push({ kind: 'level', value: lv, target: r.level });
  else {
    if (c.needs && !owns(s, c.needs)) steps.push({ kind: 'needs', name: GOODS[c.needs].name, value: 0, target: 1 });
    if (lv < c.level) steps.push({ kind: 'level', value: lv, target: c.level });
    price = priceOf(s, c); steps.push({ kind: 'coins', value: s.coins, target: price });
  }
  for (const x of steps) x.done ??= x.value >= x.target;
  return { ...goal, steps, price: sold ? price : null, left: sold ? Math.max(0, price - s.coins) : null, next, can: !!next && !next.reward && next.level <= lv && s.coins >= next.price, ready: goal.kind !== 'set' && steps.every(x => x.done) };
}
