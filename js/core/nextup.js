// What is closest to coming true, from every part of the game, so the Progress page can lead with it.
import { ACHIEVEMENTS } from '../data/progression.js';
import { CATEGORIES } from '../data/activities.js';
import { COSMETICS } from '../data/cosmetics.js';
import { TITLES } from '../data/progression.js';
import { SETS } from '../data/sets.js';
import { levelOf, owns, statOf, statXpAt } from './game.js';
import { wishState } from './wishes.js';

// What each hero level brings: a title, or a cosmetic, which can be looked at before it is yours.
const heroAt = Object.fromEntries([...TITLES.filter(t => t.level && !t.stat && !t.retired).map(t => [t.level, { prize: `the title "${t.name}"` }]), ...COSMETICS.filter(c => c.reward?.level && !c.reward.stat).map(c => [c.reward.level, { prize: c.name, item: c.id }])]);
export function nextUp(s, sum, max = 6) {
  const out = [], add = (kind, id, name, value, target, prize, extra) => { if (value < target) out.push({ kind, id, name, value, target, prize, part: value / target, ...extra }); };
  for (const a of ACHIEVEMENTS) if (!s.achievements[a.id]) add('achievement', a.id, a.name, Math.min(a.value(sum), a.target), a.target, a.coins ? `${a.coins} coins` : '', { a });
  for (const k in CATEGORIES) { const xp = s.catXp[k], lv = statOf(xp).level, t = TITLES.find(t => t.stat === k && t.level > lv); if (t && xp) add('stat', k, `${CATEGORIES[k].stat} ${t.level}`, xp, statXpAt(t.level), `the title "${t.name}"`); }
  const lv = levelOf(s.xp).level, h = Object.keys(heroAt).map(Number).filter(n => n > lv).sort((a, b) => a - b)[0]; if (h) add('hero', String(h), `Hero level ${h}`, lv, h, heroAt[h].prize, { item: heroAt[h].item });
  for (const id in SETS) { const n = SETS[id].pieces.filter(p => owns(s, p)).length; if (n) add('set', id, `The ${SETS[id].name} set`, n, SETS[id].pieces.length, `the title "${SETS[id].title}"`); }
  if (s.wishes.main) { const w = wishState(s, s.wishes.main, sum), x = w.steps.find(q => !q.done) ?? w.steps[0]; if (x) add('wish', w.c.id, w.c.name, Math.min(x.value, x.target), x.target, 'your featured wish'); }
  // The closest first, but no more than two of a kind, so the list never turns into one long column of the same thing.
  const seen = {}; return out.sort((a, b) => b.part - a.part).filter(x => (seen[x.kind] = (seen[x.kind] ?? 0) + 1) <= 2).slice(0, max);
}
