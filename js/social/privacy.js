// The only place where a player's data becomes something other people may see.
// Both functions build new objects from an allowlist, so a field added to the save
// later stays private until someone adds it here on purpose.
import { STARTER_ACTIVITIES, CATEGORIES } from '../data/activities.js';
import { CATALOG, RETIRED } from '../data/catalog.js';
import { TIER } from '../data/paths.js';
import { TITLE } from '../data/progression.js';
import { LIMITS } from '../data/config.js';
import { ROOMS } from '../data/stronghold.js';
import { stageOf, standing } from '../core/stronghold.js';
import { wornColors } from '../core/colors.js';

// Private ones are left out, so their names cannot leave the device even if someone shares the entry.
const KNOWN = Object.fromEntries([...STARTER_ACTIVITIES, ...[...CATALOG, ...RETIRED].filter(a => !a.private)].map(a => [a.id, a]));

// Will this activity be shared when it is completed right now?
export const shares = (s, a) => s.privacy.share[a.cat] === true && !a.private && !s.settings.private;

// Names a player typed never leave the device: they could hold an address, an amount or an email.
export const publicEvent = e => ({
  id: e.id, kind: 'activity', cat: e.cat, name: Object.hasOwn(KNOWN, e.aid) ? KNOWN[e.aid].name : null, t: e.t, coins: e.coins, xp: e.xp,
});
export const sharedEvents = (s, max = 30) => s.history.filter(e => e.shared).slice(-max).reverse().map(publicEvent);

// Titles, tiers and achievements a player chose to announce. One that would reveal a category they keep private stays private.
// The server applies the same test: irl.milestones in supabase/1-schema.sql. It also announces legendary and mythic treasures.
export function milestones(s, max = 12) {
  if (!s.privacy.milestones) return [];
  const open = c => !Object.hasOwn(CATEGORIES, c) || s.privacy.share[c] === true;
  const titles = s.history.flatMap(e => e.titles.filter(id => TITLE[id] && open(TITLE[id].stat ?? '')).map(id => ({ id: `${e.id}.${id}`, kind: 'title', ref: id, t: e.t })));
  const tiers = s.history.flatMap(e => e.tiers.filter(k => open(TIER[k].path.cat)).map(k => ({ id: `${e.id}.${k}`, kind: 'tier', ref: k, t: e.t })));
  const feats = !s.privacy.achievements ? [] : Object.entries(s.achievements).filter(([id]) => open(id.startsWith('c-') ? id.split('-')[1] : '')).map(([id, t]) => ({ id: `ach.${id}`, kind: 'achievement', ref: id, t }));
  return [...titles, ...tiers, ...feats].sort((a, b) => b.t - a.t).slice(0, max);
}

// The rooms a player opened to friends, as they stand. The server builds the same thing in irl.stronghold().
export function publicHold(s) {
  if (!s.stronghold.shared) return null; const open = ROOMS.filter(r => stageOf(s, r.id) > 0);
  return { stages: Object.fromEntries(open.map(r => [r.id, stageOf(s, r.id)])), rooms: Object.fromEntries(open.map(r => [r.id, standing(s, r.id)])) };
}

export function publicProfile(s) {
  const picks = s.privacy.picks.length ? s.privacy.picks : Object.keys(s.achievements).slice(-LIMITS.showcase);
  return {
    name: s.name, xp: s.xp, title: TITLE[s.title ?? s.titles.at(-1)].id, look: { ...s.look }, equipped: { ...s.equipped }, colors: wornColors(s),
    achievements: s.privacy.achievements ? [...picks] : [], stats: s.privacy.stats ? { ...s.catXp } : null, hold: publicHold(s), events: [...sharedEvents(s), ...milestones(s)].sort((a, b) => b.t - a.t),
  };
}
