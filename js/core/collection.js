// The collection: every item once, whatever colors it has been given. All numbers are counted from the item catalog.
import { COSMETICS, AISLES, RARITIES } from '../data/cosmetics.js';
import { owns } from './game.js';

// Free starting clothes are everybody's, and a full set is only a bundle of pieces that are counted on their own.
const counted = c => !c.pieces && c.rarity !== 'starter';
const kind = c => c.reward?.referral || c.reward?.together ? 'friends' : c.retired || c.limited ? 'past' : AISLES.find(a => a.id !== 'costume' && a.test(c)).id;
export const GROUPS = [...AISLES.filter(a => a.id !== 'costume').map(({ id, name }) => ({ id, name })), { id: 'friends', name: 'Fellowship rewards', extra: true }, { id: 'past', name: 'Retired and limited', extra: true }];
export function collection(s, items = COSMETICS) {
  const groups = GROUPS.map(g => ({ ...g, items: [] })), at = Object.fromEntries(groups.map(g => [g.id, g]));
  for (const c of items) if (counted(c) && (!c.retired || owns(s, c.id))) at[kind(c)].items.push({ c, own: owns(s, c.id) });
  for (const g of groups) { g.have = g.items.filter(x => x.own).length; g.all = g.items.length; }
  // The percentage covers what anyone can earn alone. Friend rewards and retired pieces are shown beside it and never stand in the way of 100%.
  const main = groups.filter(g => !g.extra), have = main.reduce((n, g) => n + g.have, 0), all = main.reduce((n, g) => n + g.all, 0);
  const rarities = Object.keys(RARITIES).filter(r => r !== 'starter').map(r => { const list = main.flatMap(g => g.items).filter(x => x.c.rarity === r); return { id: r, have: list.filter(x => x.own).length, all: list.length }; });
  return { groups: groups.filter(g => g.all), have, all, pct: all ? Math.floor(have / all * 100) : 0, rarities };
}
const MAIN = COSMETICS.filter(c => counted(c) && !['friends', 'past'].includes(kind(c)));
export const collectedPct = s => Math.floor(MAIN.reduce((n, c) => n + owns(s, c.id), 0) / MAIN.length * 100);
