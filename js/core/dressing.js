// The dressing room: what an outfit would cost, and outfits planned for later. Nothing here buys or equips anything.
import { LIMITS } from '../data/config.js';
import { BY_ID, DEFAULT_EQUIP, SLOTS } from '../data/cosmetics.js';
import { SETS } from '../data/sets.js';
import { levelOf, newId, owns } from './game.js';

export const pieces = eq => Object.keys(SLOTS).map(k => BY_ID[eq[k]]).filter(Boolean);
// Every piece that is not owned yet, sorted by what stands between it and the player. skip: ids that stay in the picture but off the bill.
export function bill(s, eq, skip = []) {
  const lv = levelOf(s.xp).level, missing = pieces(eq).filter(c => !owns(s, c.id)), earn = missing.filter(c => c.reward || c.retired), sold = missing.filter(c => !c.reward && !c.retired), high = sold.filter(c => c.level > lv), open = sold.filter(c => c.level <= lv), ready = open.filter(c => !skip.includes(c.id)), sum = list => list.reduce((n, c) => n + c.price, 0);
  return { missing, earn, high, open, ready, total: sum(sold.filter(c => !skip.includes(c.id))), now: sum(ready), left: s.coins - sum(ready), enough: s.coins >= sum(ready), owned: !missing.length };
}
// As many of these as the purse allows, the cheapest first.
export function within(list, coins) { const out = []; for (const c of [...list].sort((a, b) => a.price - b.price)) if (c.price <= coins) { out.push(c); coins -= c.price; } return out; }
export const sameLook = (a, b) => Object.keys(SLOTS).every(k => (a[k] ?? null) === (b[k] ?? null));
export function savePlan(s, name, eq, { skip = [], set = '' } = {}) {
  const n = name.trim().slice(0, LIMITS.outfitNameLength); if (!n) return { ok: false, error: 'Give the plan a name.' };
  if (s.plans.length >= LIMITS.plans) return { ok: false, error: `You can keep ${LIMITS.plans} planned outfits. Delete one first.` };
  s.plans.push({ id: newId(), name: n, equipped: Object.fromEntries(Object.keys(SLOTS).map(k => [k, BY_ID[eq[k]]?.slot === k ? eq[k] : DEFAULT_EQUIP[k]])), ...(skip.length ? { skip: skip.filter(x => Object.values(eq).includes(x)) } : {}), ...(SETS[set] ? { set } : {}) }); return { ok: true };
}
export const dropPlan = (s, id) => { s.plans = s.plans.filter(p => p.id !== id); return { ok: true }; };

export const setState = (s, id) => { const set = SETS[id], have = set.pieces.filter(x => owns(s, x)); return { ...set, id, have, all: set.pieces.length, done: have.length === set.pieces.length, left: set.pieces.filter(x => !owns(s, x)).reduce((n, x) => n + BY_ID[x].price, 0), scene: BY_ID[set.background] ?? null }; };
export const setLook = (eq, id, aura = true) => ({ ...eq, ...Object.fromEntries(Object.keys(SLOTS).filter(k => k !== 'background').map(k => [k, DEFAULT_EQUIP[k]])), ...Object.fromEntries(SETS[id].pieces.map(x => [BY_ID[x].slot, x])), ...(SETS[id].background ? { background: SETS[id].background } : {}), ...(aura ? { aura: SETS[id].aura } : {}) });
// A set worn over what the hero has on. Only the slots of its pieces change. `mine`: just the pieces that are owned.
export const withSet = (s, id, mine = false) => ({ ...s.equipped, ...Object.fromEntries(SETS[id].pieces.filter(x => !mine || owns(s, x)).map(x => [BY_ID[x].slot, x])) });
// The other way to wear it: everything else comes off, except the pet and the scene, which are not clothes. Its aura and scene join in if they are owned.
export const onlySet = (s, id) => { const own = x => x && owns(s, x), look = setLook(s.equipped, id), keep = { pet: s.equipped.pet, background: own(SETS[id].background) ? SETS[id].background : s.equipped.background }; return { ...Object.fromEntries(Object.keys(SLOTS).map(k => [k, own(look[k]) ? look[k] : DEFAULT_EQUIP[k]])), ...keep }; };
// The set a plan is about. Plans from before sets were written down are recognized by their pieces.
export const planSet = p => SETS[p.set] ? p.set : Object.keys(SETS).find(k => SETS[k].pieces.every(x => p.equipped[BY_ID[x].slot] === x)) ?? '';
// How far a plan is. all, have: the pieces of its set, or for any other look the pieces that were chosen, never the plain clothes everyone starts with.
// cost: exactly the missing pieces that are on the bill. extras: what is optional, with a price of its own.
export function planState(s, p) {
  const set = planSet(p), skip = p.skip ?? [], chosen = pieces(p.equipped).filter(c => c.id !== DEFAULT_EQUIP[c.slot]), part = c => !set || SETS[set].pieces.includes(c.id), sum = list => list.filter(c => !c.reward && !c.retired).reduce((n, c) => n + c.price, 0);
  const need = set ? SETS[set].pieces.map(x => BY_ID[x]) : chosen.filter(c => !skip.includes(c.id)), miss = need.filter(c => !owns(s, c.id)), extras = chosen.filter(c => !(set ? part(c) : !skip.includes(c.id)) && !owns(s, c.id)), pick = c => p.equipped[c.slot] === c.id && !skip.includes(c.id);
  return { set, all: need.length, have: need.length - miss.length, done: !miss.length, cost: sum(miss.filter(pick)), earn: miss.filter(c => c.reward || c.retired).length, extras: extras.length, extraCost: sum(extras) };
}
export const setsWith = id => Object.keys(SETS).filter(k => SETS[k].pieces.includes(id));
