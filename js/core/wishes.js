// The wishlist: things the player is saving or working toward. One of them is featured on Home. It changes no price and no rule.
import { LIMITS } from '../data/config.js';
import { ACHIEVEMENTS } from '../data/progression.js';
import { BY_ID } from '../data/cosmetics.js';
import { levelOf, owns, priceOf, statLevel, summarize } from './game.js';
import { collectedPct } from './collection.js';

const ACH = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));
export const canWish = (s, id) => !!BY_ID[id] && !BY_ID[id].retired && BY_ID[id].rarity !== 'starter' && !owns(s, id);
export const wished = (s, id) => s.wishes.ids.includes(id);
export function toggleWish(s, id) {
  const w = s.wishes;
  if (wished(s, id)) { w.ids = w.ids.filter(x => x !== id); if (w.main === id) w.main = w.ids[0] ?? null; return { ok: true, on: false }; }
  if (!canWish(s, id)) return { ok: false, error: owns(s, id) ? 'You already own this.' : 'That item cannot be wished for.' };
  if (w.ids.length >= LIMITS.wishes) return { ok: false, error: `Your wishlist holds ${LIMITS.wishes} items. Take one off first.` };
  w.ids.push(id); w.main ??= id; return { ok: true, on: true, main: w.main === id };
}
export function featureWish(s, id) { if (!wished(s, id)) return { ok: false, error: 'That is not on your wishlist.' }; s.wishes.main = id; return { ok: true }; }

// Moves granted wishes to the list of things that came true, and brings one back if it was lost to an undo. Returns what was granted now.
export function settleWishes(s, now) {
  const w = s.wishes, back = w.got.filter(g => !owns(s, g.id)), won = w.ids.filter(id => owns(s, id));
  if (!back.length && !won.length) return [];
  w.got = [...w.got.filter(g => !back.includes(g)), ...won.map(id => ({ id, t: now }))].slice(-LIMITS.wishes);
  w.ids = [...w.ids.filter(id => !won.includes(id)), ...back.map(g => g.id).filter(id => !w.ids.includes(id))].slice(0, LIMITS.wishes);
  if (!w.ids.includes(w.main)) w.main = w.ids[0] ?? null;
  return won;
}

// How close a wish is, as a list of steps. Each is { kind, value, target, done }.
export function wishState(s, id, sum) {
  const c = BY_ID[id], r = c.reward, steps = [];
  if (r?.achievement) { const a = ACH[r.achievement]; steps.push({ kind: 'achievement', a, value: Math.min(a.target, a.value(sum ?? summarize(s))), target: a.target, done: !!s.achievements[a.id] }); }
  else if (r?.journey) steps.push({ kind: 'journey', value: s.journeys[r.journey]?.length ?? 0, target: r.day });
  else if (r?.stat) steps.push({ kind: 'stat', stat: r.stat, value: statLevel(s, r.stat), target: r.level });
  else if (r?.collect) steps.push({ kind: 'collect', value: collectedPct(s), target: r.collect });
  else if (r?.referral || r?.together) steps.push({ kind: r.referral ? 'referral' : 'together', value: r.together ? s.fellowship.wins : 0, target: r.referral ?? r.together });
  else if (r?.level) steps.push({ kind: 'level', value: levelOf(s.xp).level, target: r.level });
  else {
    if (levelOf(s.xp).level < c.level) steps.push({ kind: 'level', value: levelOf(s.xp).level, target: c.level });
    steps.push({ kind: 'coins', value: s.coins, target: priceOf(s, c) });
  }
  for (const x of steps) x.done ??= x.value >= x.target;
  return { c, steps, price: r ? null : priceOf(s, c), left: r ? null : Math.max(0, priceOf(s, c) - s.coins), ready: steps.every(x => x.done) };
}
