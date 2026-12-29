// The dressing room: what an outfit would cost, and outfits planned for later. Nothing here buys or equips anything.
import { LIMITS } from '../data/config.js';
import { BY_ID, DEFAULT_EQUIP, SLOTS } from '../data/cosmetics.js';
import { SETS } from '../data/sets.js';
import { levelOf, newId, owns } from './game.js';

export const pieces = eq => Object.keys(SLOTS).map(k => BY_ID[eq[k]]).filter(Boolean);
// Every piece that is not owned yet, sorted by what stands between it and the player.
export function bill(s, eq) {
  const lv = levelOf(s.xp).level, missing = pieces(eq).filter(c => !owns(s, c.id)), earn = missing.filter(c => c.reward || c.retired), sold = missing.filter(c => !c.reward && !c.retired), high = sold.filter(c => c.level > lv), ready = sold.filter(c => c.level <= lv), sum = list => list.reduce((n, c) => n + c.price, 0);
  return { missing, earn, high, ready, total: sum(sold), now: sum(ready), left: s.coins - sum(ready), enough: s.coins >= sum(ready), owned: !missing.length };
}
export const sameLook = (a, b) => Object.keys(SLOTS).every(k => (a[k] ?? null) === (b[k] ?? null));
export function savePlan(s, name, eq) {
  const n = name.trim().slice(0, LIMITS.outfitNameLength); if (!n) return { ok: false, error: 'Give the plan a name.' };
  if (s.plans.length >= LIMITS.plans) return { ok: false, error: `You can keep ${LIMITS.plans} planned outfits. Delete one first.` };
  s.plans.push({ id: newId(), name: n, equipped: Object.fromEntries(Object.keys(SLOTS).map(k => [k, BY_ID[eq[k]]?.slot === k ? eq[k] : DEFAULT_EQUIP[k]])) }); return { ok: true };
}
export const dropPlan = (s, id) => { s.plans = s.plans.filter(p => p.id !== id); return { ok: true }; };

export const setState = (s, id) => { const set = SETS[id], have = set.pieces.filter(x => owns(s, x)); return { ...set, id, have, all: set.pieces.length, done: have.length === set.pieces.length }; };
export const setLook = (eq, id, aura = true) => ({ ...eq, ...Object.fromEntries(Object.keys(SLOTS).filter(k => k !== 'background').map(k => [k, DEFAULT_EQUIP[k]])), ...Object.fromEntries(SETS[id].pieces.map(x => [BY_ID[x].slot, x])), background: SETS[id].background, ...(aura ? { aura: SETS[id].aura } : {}) });
export const setsWith = id => Object.keys(SETS).filter(k => SETS[k].pieces.includes(id));
