// Is what someone typed an activity the game already knows?
//   sameAs(name)  the one activity it certainly is, or null. Used by every reward rule, and by the server (irl.same_as).
//   similar(...)  activities it might be. These are only ever offered as suggestions.
import { STARTER_ACTIVITIES } from '../data/activities.js';
import { CATALOG, RETIRED, MERGED } from '../data/catalog.js';
import { ALIASES } from '../data/aliases.js';

// Words that carry no meaning here, and words that never make a deed a different deed.
export const FILLER = 'a an the my our your some of for to with at in on and or i we did do does done go goes going gone went take takes took taking taken had have having get got getting make made making it its this that by about me was is'.split(' ');
export const LIGHT = 'today tonight yesterday morning afternoon evening just quick quickly again finally up out off down all bit little few really early late now after before more'.split(' ');
export const IRREGULAR = { ran: 'run', swam: 'swim', rode: 'ride', drove: 'drive', wrote: 'write', written: 'write', paid: 'pay', bought: 'buy', sold: 'sell', sent: 'send', slept: 'sleep', ate: 'eat', drank: 'drink', swept: 'sweep', fed: 'feed', drew: 'draw', sang: 'sing', built: 'build', knitted: 'knit', gave: 'give', saw: 'see', met: 'meet', taught: 'teach', studied: 'study', tidied: 'tidy', tried: 'try', dried: 'dry', biked: 'bike', hung: 'hang', shoveling: 'shovel', shovelled: 'shovel', woke: 'wake' };
const small = new Set(FILLER);
const stem = w => {
  if (Object.hasOwn(IRREGULAR, w)) w = IRREGULAR[w];
  if (w.length > 4) w = w.replace(/(ing|ed|es|s)$/, ''); else if (w.length > 3) w = w.replace(/s$/, '');
  if (w.length > 3) w = w.replace(/([bdgmnprt])\1$/, '$1');
  return w.length > 3 ? w.replace(/e$/, '') : w;
};
export const LIGHT_STEMS = [...new Set(LIGHT.map(stem))]; const light = new Set(LIGHT_STEMS);
const cache = new Map();
export function meaning(name) {
  let w = cache.get(name); if (w) return w;
  w = [...new Set(name.toLowerCase().normalize('NFKD').replace(/[-\/]/g, ' ').replace(/[^\p{L}\p{N} ]/gu, '').split(/ +/).filter(x => x && !small.has(x)).map(stem))].sort();
  if (cache.size > 6000) cache.clear(); cache.set(name, w); return w;
}
const BASE = [...STARTER_ACTIVITIES, ...CATALOG], KNOWN = new Set(BASE.map(a => a.id));
const exact = new Map(BASE.map(a => [meaning(a.name).join(' '), a.id]));
// The name of an activity that was folded into another is one more way to say the other.
export const PHRASES = [...ALIASES, ...RETIRED.map(a => [MERGED[a.id], a.name])].map(([id, phrase]) => ({ id, words: meaning(phrase) }));
for (const { id, words } of PHRASES) if (!exact.has(words.join(' '))) exact.set(words.join(' '), id);
const LONG = PHRASES.filter(p => p.words.length > 1), heavy = words => words.filter(w => !light.has(w));

const settled = new Map();
export function sameAs(name) {
  if (settled.has(name)) return settled.get(name);
  const said = meaning(name), key = said.join(' '); let id = exact.get(key) ?? exact.get(heavy(said).join(' ')) ?? null;
  if (!id && said.length > 2) { // a known phrase with one more word around it, and only if every such phrase agrees
    const ids = new Set(LONG.filter(p => p.words.every(w => said.includes(w)) && heavy(said).filter(w => !p.words.includes(w)).length <= 1).map(p => p.id));
    if (ids.size === 1) [id] = ids;
  }
  if (settled.size > 6000) settled.clear(); settled.set(name, id); return id;
}
// The deed an entry stands for, so a custom "post office" and the catalog's own share one cooldown.
export const deedKey = (aid, name) => KNOWN.has(aid) ? aid : Object.hasOwn(MERGED, aid) ? MERGED[aid] : sameAs(name) ?? aid;

// ---- suggestions. Forgives typing slips.
const slip = (a, b) => { // one letter wrong, missing, extra or swapped
  if (a === b) return true; if (Math.min(a.length, b.length) < 3 || Math.max(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++; if (a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)) return true;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
};
const near = new Map(), rare = {}; // everything each activity is called, and how common each word is
for (const a of BASE) near.set(a.id, [meaning(a.name)]); for (const p of PHRASES) near.get(p.id)?.push(p.words);
for (const sets of near.values()) for (const w of new Set(sets.flat())) rare[w] = (rare[w] ?? 0) + 1;
const VAGUE = new Set('something someone thing new work day time home tim hom plan clean help friend read play visit watch learn writ set week money person min hour'.split(' '));
const worth = w => light.has(w) ? .1 : VAGUE.has(w) ? .35 : 1 / Math.sqrt(1 + (rare[w] ?? 0) / 6);
export function similar(name, list, max = 3) {
  const said = meaning(name), total = said.reduce((n, w) => n + worth(w), 0); if (!total) return [];
  const found = [];
  for (const a of list) {
    let best = 0;
    for (const set of [meaning(a.name), ...(near.get(a.id) ?? [])]) {
      let hit = 0, solid = 0;
      for (const w of said) { const m = set.includes(w) ? 1 : set.some(x => slip(w, x)) ? .9 : 0; hit += m * worth(w); if (m && !VAGUE.has(w) && !light.has(w)) solid++; }
      if (!solid) continue;
      const size = set.reduce((n, w) => n + worth(w), 0); if (set.length > 1 && set.every(w => said.includes(w))) best = Math.max(best, .8); best = Math.max(best, hit / total * .75 + hit / Math.max(size, hit) * .25);
    }
    if (best >= .62) found.push([best, a]);
  }
  return found.sort((x, y) => y[0] - x[0]).slice(0, max).map(x => x[1]);
}
