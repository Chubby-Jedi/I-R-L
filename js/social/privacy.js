// The only place where a player's data becomes something other people may see.
// Both functions build new objects from an allowlist, so a field added to the save
// later stays private until someone adds it here on purpose.
import { STARTER_ACTIVITIES } from '../data/activities.js';
import { CATALOG } from '../data/catalog.js';
import { TITLE } from '../data/progression.js';
import { LIMITS } from '../data/config.js';

// Private ones are left out, so their names cannot leave the device even if someone shares the entry.
const KNOWN = Object.fromEntries([...STARTER_ACTIVITIES, ...CATALOG.filter(a => !a.private)].map(a => [a.id, a]));

// Will this activity be shared when it is completed right now?
export const shares = (s, a) => s.privacy.share[a.cat] === true && !a.private && !s.settings.private;

// Names a player typed never leave the device: they could hold an address, an amount or an email.
export const publicEvent = e => ({
  id: e.id, kind: 'activity', cat: e.cat, name: Object.hasOwn(KNOWN, e.aid) ? KNOWN[e.aid].name : null, t: e.t, coins: e.coins, xp: e.xp,
});
export const sharedEvents = (s, max = 30) => s.history.filter(e => e.shared).slice(-max).reverse().map(publicEvent);

export function publicProfile(s) {
  const picks = s.privacy.picks.length ? s.privacy.picks : Object.keys(s.achievements).slice(-LIMITS.showcase);
  return {
    name: s.name, xp: s.xp, title: TITLE[s.title ?? s.titles.at(-1)].id, look: { ...s.look }, equipped: { ...s.equipped },
    achievements: s.privacy.achievements ? [...picks] : [], stats: s.privacy.stats ? { ...s.catXp } : null, events: sharedEvents(s),
  };
}
