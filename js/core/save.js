// Creates, checks, loads and stores the save. Nothing here touches the page.
import { SAVE_KEY as GUEST_KEY, OLD_SAVE_KEY, SAVE_VERSION, EFFORTS, SCHEDULES, LIMITS, QUEST_DEFAULTS, BOOST, PINNED_QUESTS } from '../data/config.js';
import { CATEGORIES, STARTER_ACTIVITIES } from '../data/activities.js';
import { ACHIEVEMENTS, TITLE, oldTitleId } from '../data/progression.js';
import { BY_ID, SLOTS, DEFAULT_EQUIP, splitSets } from '../data/cosmetics.js';
import { JOURNEYS } from '../data/journeys.js';
import { PATH, TIER } from '../data/paths.js';
import { CATALOG_BY_ID, MERGED } from '../data/catalog.js';
import { OLD_RULES } from '../data/legacy.js';
import { DEFAULT_LOOK, cleanLook, lookFromV1 } from '../data/character.js';
import { dayKey, weekKey } from './time.js';
import { owns, grantTitles } from './game.js';
import { cleanColors } from './colors.js';
import { freshMore, cleanMore } from './more.js';
import { GOODS } from '../data/goods.js';
import { settleWishes } from './wishes.js';
import { REFERRALS } from '../data/referrals.js';

const APP = 'i-r-l';
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, min = 0, max = 1e9, or = min) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : or;
const text = (v, max, or = '') => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : or;
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const okId = v => typeof v === 'string' && /^[\w-]{1,48}$/.test(v);
const okTime = v => Number.isFinite(v) && v > 0 && v < 8e15;
const okDay = v => typeof v === 'string' && /^\d{4,6}-\d\d-\d\d$/.test(v);
const uniq = a => [...new Set(a)];

// The generator's own notes about an activity stay in the catalog and are not saved.
const starters = () => STARTER_ACTIVITIES.map(({ some, needed, month, ...a }) => a);
export const newSave = (now = Date.now()) => ({
  app: APP, version: SAVE_VERSION, createdAt: now, name: 'Hero', onboarded: false,
  coins: 0, spent: 0, xp: 0,
  catXp: Object.fromEntries(Object.keys(CATEGORIES).map(c => [c, 0])),
  activities: starters(), seeded: STARTER_ACTIVITIES.map(a => a.id),
  history: [], purchased: [], achievements: {}, goals: {},
  titles: ['newcomer'], title: null,
  look: { ...DEFAULT_LOOK }, equipped: { ...DEFAULT_EQUIP }, outfits: [], colors: {},
  settings: { calm: false, private: false },
  interests: [], favorites: [], quests: { ...QUEST_DEFAULTS, hidden: [], skip: {}, keep: {}, pins: { week: '', ids: [] }, plan: {} }, journeys: {},
  oldRules: {}, // limits that activities had before they were edited. See core/custom.js
  referral: { claimed: [], welcome: false }, fellowship: { wins: 0 }, // written by the server only
  wishes: { main: null, ids: [], got: [] }, bought: {}, // the wishlist, and when each purchase was made (kept since January 2027)
  tiers: {}, paths: { goals: {}, follow: [], hidden: [] }, // finished tiers with the time they were reached, and the player's own choices about paths
  privacy: { share: Object.fromEntries(Object.entries(CATEGORIES).map(([c, v]) => [c, v.shared])), stats: false, achievements: true, milestones: false, picks: [] },
  ...freshMore(), // Stronghold, journal, pets and planned outfits
});

export function cleanActivity(a) {
  if (!isObj(a) || !okId(a.id) || !has(CATEGORIES, a.cat) || !has(EFFORTS, a.effort)) return null;
  const name = text(a.name, LIMITS.nameLength);
  if (!name) return null;
  return {
    id: a.id, cat: a.cat, name, flavor: text(a.flavor, LIMITS.noteLength), icon: okId(a.icon) ? a.icon : CATEGORIES[a.cat].icon,
    effort: a.effort, schedule: a.effort === 'grand' ? 'once' : has(SCHEDULES, a.schedule) ? a.schedule : 'daily',
    cooldown: int(a.cooldown, LIMITS.minCooldown, LIMITS.maxCooldown, 60), max: int(a.max, 1, a.schedule === 'few' ? LIMITS.perWeek : LIMITS.maxPerDay, 3), pinned: a.pinned === true, private: a.private === true, ...(a.archived === true ? { archived: true } : {}),
  };
}
function cleanOutfit(raw, may) {
  const worn = splitSets(isObj(raw) ? raw : {}), ok = (slot, id) => has(BY_ID, id) && BY_ID[id].slot === slot && may(id);
  return Object.fromEntries(Object.keys(SLOTS).map(slot => [slot, ok(slot, worn[slot]) ? worn[slot] : ok(slot, raw?.[slot]) ? raw[slot] : DEFAULT_EQUIP[slot]]));
}
const cleanEntry = e => {
  if (!isObj(e) || !okId(e.id) || !okId(e.aid) || !has(CATEGORIES, e.cat) || !okTime(e.t)) return null;
  const key = v => typeof v === 'string' && /^\d{4,6}-\d\d-\d\d$/.test(v);
  const ids = v => Array.isArray(v) ? v.filter(okId) : [], keys = v => Array.isArray(v) ? uniq(v).filter(k => has(TIER, k)) : [];
  return {
    id: e.id, aid: e.aid, name: text(e.name, LIMITS.nameLength, 'Activity'), cat: e.cat, t: e.t,
    effort: has(EFFORTS, e.effort) ? e.effort : 'quick',
    day: key(e.day) ? e.day : dayKey(e.t), week: key(e.week) ? e.week : weekKey(e.t),
    coins: int(e.coins, 0, 1000), xp: int(e.xp, 0, 1000), bonus: int(e.bonus, 0, 1e4),
    ach: ids(e.ach), goals: ids(e.goals), titles: ids(e.titles), steps: keys(e.steps), tiers: keys(e.tiers), shared: e.shared === true,
    ...(isObj(e.boost) && int(e.boost.coins, 0, 50) ? { boost: { coins: int(e.boost.coins, 0, 50), xp: int(e.boost.xp, 0, 50), note: text(e.boost.note, BOOST.noteLength) } } : {}),
  };
};

// Version 1 paid twice the XP against curves twice as steep, so halving both keeps every level.
// It also sold hairstyles, which are free now, so their price comes back.
const HAIR_PRICES = { 'hair-topknot': 40, 'hair-braids': 50, 'hair-mane': 120, 'hair-flame': 300 };
function fromV1(raw) {
  const half = v => Number.isFinite(v) ? Math.ceil(v / 2) : v, title = t => typeof t === 'string' ? oldTitleId(t) : t;
  const refund = Array.isArray(raw.purchased) ? uniq(raw.purchased).reduce((n, id) => n + (HAIR_PRICES[id] ?? 0), 0) : 0;
  const { hair, accessory, ...worn } = isObj(raw.equipped) ? raw.equipped : {};
  return {
    ...raw, version: 2, coins: Number.isFinite(raw.coins) ? raw.coins + refund : raw.coins, look: lookFromV1(raw.look, hair),
    equipped: has(BY_ID, accessory) ? { ...worn, [BY_ID[accessory].slot]: accessory } : worn, xp: half(raw.xp), title: raw.title ? title(raw.title) : null,
    catXp: isObj(raw.catXp) ? Object.fromEntries(Object.entries(raw.catXp).map(([k, v]) => [k, half(v)])) : {},
    titles: Array.isArray(raw.titles) ? raw.titles.map(title) : [],
    history: Array.isArray(raw.history) ? raw.history.map(e => isObj(e) ? { ...e, xp: half(e.xp), titles: Array.isArray(e.titles) ? e.titles.map(title) : [] } : e) : raw.history,
  };
}

// The rules an activity has now, wherever it is listed.
const RULES = { ...CATALOG_BY_ID, ...Object.fromEntries(STARTER_ACTIVITIES.map(a => [a.id, a])) };
// Version 3 matched how often deeds pay to real life. A copy in the player's list that nobody edited takes the new rule.
// One the player changed stays exactly as they set it. Coins, XP and history are not touched.
function newRules(a) {
  const old = isObj(a) && has(OLD_RULES, a.id) && OLD_RULES[a.id], now = old && RULES[a.id];
  if (!old || a.effort !== old.effort || a.schedule !== old.schedule || (old.max && (a.max !== old.max || a.cooldown !== old.cooldown))) return a;
  return { ...a, effort: now.effort, schedule: now.schedule, cooldown: now.cooldown ?? a.cooldown, max: now.max ?? a.max };
}

// Turns unknown data into a safe save, or throws a message fit to show the player.
export function validate(raw) {
  if (!isObj(raw) || raw.app !== APP) throw new Error('This is not an I-R-L save.');
  if (!Number.isInteger(raw.version) || raw.version < 1) throw new Error('This save has no valid version.');
  if (raw.version > SAVE_VERSION) throw new Error('This save comes from a newer version of I-R-L.');
  for (const k of ['coins', 'xp']) if (!Number.isFinite(raw[k]) || raw[k] < 0) throw new Error(`This save is damaged: "${k}" is not a valid number.`);
  for (const k of ['activities', 'history', 'purchased']) if (!Array.isArray(raw[k])) throw new Error(`This save is damaged: "${k}" is missing.`);
  if (raw.version === 1) raw = fromV1(raw);
  if (raw.version < 3) raw = { ...raw, version: 3, activities: raw.activities.map(newRules) };
  const s = newSave(okTime(raw.createdAt) ? raw.createdAt : Date.now());
  if (isObj(raw.tiers)) for (const [k, t] of Object.entries(raw.tiers)) if (has(TIER, k) && okTime(t)) s.tiers[k] = t;
  if (isObj(raw.paths)) {
    if (isObj(raw.paths.goals)) for (const [id, v] of Object.entries(raw.paths.goals)) if (has(PATH, id) && PATH[id].goal && Number.isFinite(v)) s.paths.goals[id] = int(v, PATH[id].goal.min, PATH[id].goal.max);
    for (const k of ['follow', 'hidden']) if (Array.isArray(raw.paths[k])) s.paths[k] = uniq(raw.paths[k]).filter(id => has(PATH, id));
    s.paths.follow = s.paths.follow.slice(0, LIMITS.follow);
  }
  s.name = text(raw.name, LIMITS.playerNameLength, 'Hero');
  s.onboarded = raw.onboarded === true;
  s.coins = int(raw.coins); s.spent = int(raw.spent); s.xp = int(raw.xp);
  for (const c in s.catXp) s.catXp[c] = int(raw.catXp?.[c]);
  const seen = new Set(), once = x => x && !seen.has(x.id) && seen.add(x.id);
  s.activities = raw.activities.map(cleanActivity).filter(once);
  // Starters added in a later release join old saves; ones the player deleted stay deleted.
  const known = new Set([...(Array.isArray(raw.seeded) ? raw.seeded : s.seeded), ...s.activities.map(a => a.id)]);
  for (const a of starters()) if (!known.has(a.id)) s.activities.push(a);
  seen.clear();
  s.history = raw.history.map(cleanEntry).filter(once);
  s.purchased = uniq(raw.purchased).filter(id => (has(BY_ID, id) ? BY_ID[id] : has(GOODS, id) ? GOODS[id] : null)?.price > 0);
  for (const { id } of ACHIEVEMENTS) if (okTime(raw.achievements?.[id])) s.achievements[id] = raw.achievements[id];
  if (isObj(raw.goals)) for (const [w, ids] of Object.entries(raw.goals)) if (/^\d{4,6}-\d\d-\d\d$/.test(w) && Array.isArray(ids)) s.goals[w] = uniq(ids.filter(okId));
  if (isObj(raw.referral)) s.referral = { claimed: Array.isArray(raw.referral.claimed) ? uniq(raw.referral.claimed).filter(n => REFERRALS.some(r => r.n === n)) : [], welcome: raw.referral.welcome === true };
  if (isObj(raw.fellowship)) s.fellowship = { wins: int(raw.fellowship.wins, 0, 1e4) };
  if (isObj(raw.bought)) for (const id of s.purchased) if (okTime(raw.bought[id])) s.bought[id] = raw.bought[id];
  if (isObj(raw.wishes)) {
    const real = v => (Array.isArray(v) ? v : []).filter(id => has(BY_ID, id)), w = s.wishes;
    w.ids = uniq(real(raw.wishes.ids)).slice(0, LIMITS.wishes); w.main = w.ids.includes(raw.wishes.main) ? raw.wishes.main : w.ids[0] ?? null;
    if (Array.isArray(raw.wishes.got)) w.got = raw.wishes.got.filter(g => isObj(g) && has(BY_ID, g.id) && okTime(g.t)).map(g => ({ id: g.id, t: g.t })).slice(-LIMITS.wishes);
  }
  s.colors = cleanColors(raw.colors);
  if (Array.isArray(raw.titles)) s.titles = uniq(['newcomer', ...raw.titles.filter(t => has(TITLE, t))]);
  // Titles added in a later release reach players who already qualify. They slot in behind the newest one,
  // so nobody's displayed title changes without them choosing it.
  const top = s.titles.at(-1); if (grantTitles(s).length && s.titles.length > 2 && top !== 'newcomer') s.titles = [...s.titles.filter(t => t !== top), top];
  s.title = s.titles.includes(raw.title) ? raw.title : null;
  s.look = cleanLook(raw.look);
  for (const { id, items } of JOURNEYS) { // one claim per day, days in order, never more than the collection holds
    const list = Array.isArray(raw.journeys?.[id]) ? raw.journeys[id] : [], kept = [];
    for (const c of list) if (isObj(c) && okDay(c.day) && okTime(c.t) && kept.length < items.length && !(kept.length && c.day <= kept.at(-1).day)) kept.push({ day: c.day, t: c.t });
    if (kept.length) s.journeys[id] = kept;
  }
  // An activity folded into another is followed there, unless the player keeps a copy of their own.
  const moved = id => has(MERGED, id) && !s.activities.some(a => a.id === id) ? MERGED[id] : id;
  if (Array.isArray(raw.interests)) s.interests = uniq(raw.interests).filter(c => has(CATEGORIES, c));
  if (Array.isArray(raw.favorites)) s.favorites = uniq(raw.favorites.map(moved)).filter(okId).slice(0, LIMITS.favorites);
  if (isObj(raw.quests)) {
    for (const k in QUEST_DEFAULTS) s.quests[k] = int(raw.quests[k], 0, LIMITS.quests, QUEST_DEFAULTS[k]);
    if (Array.isArray(raw.quests.hidden)) s.quests.hidden = uniq(raw.quests.hidden.map(moved)).filter(okId).slice(0, 700);
    if (isObj(raw.quests.pins) && okDay(raw.quests.pins.week) && Array.isArray(raw.quests.pins.ids)) s.quests.pins = { week: raw.quests.pins.week, ids: uniq(raw.quests.pins.ids).filter(okId).slice(0, PINNED_QUESTS) };
    for (const f of ['skip', 'keep']) if (isObj(raw.quests[f])) for (const [k, ids] of Object.entries(raw.quests[f]).slice(-6)) if (okDay(k.slice(1)) && Array.isArray(ids)) s.quests[f][k] = uniq(ids).filter(okId).slice(0, 200);
  }
  if (isObj(raw.quests?.plan)) for (const [id, kind] of Object.entries(raw.quests.plan).slice(0, LIMITS.plan)) if (okId(id) && ['weekly', 'monthly'].includes(kind)) s.quests.plan[moved(id)] = kind;
  if (isObj(raw.oldRules)) for (const [id, list] of Object.entries(raw.oldRules).slice(-500)) {
    const kept = okId(id) && Array.isArray(list) ? list.filter(r => isObj(r) && has(SCHEDULES, r.schedule) && okTime(r.t) && okDay(r.day) && okDay(r.week)).slice(-6) : [];
    if (kept.length) s.oldRules[id] = kept.map(r => ({ schedule: r.schedule, cooldown: int(r.cooldown, LIMITS.minCooldown, LIMITS.maxCooldown, 60), max: int(r.max, 1, LIMITS.maxPerDay, 3), t: r.t, day: r.day, week: r.week }));
  }
  settleWishes(s, Date.now()); // a wish may have been granted on another device
  s.equipped = cleanOutfit(raw.equipped, id => owns(s, id));
  if (Array.isArray(raw.outfits)) s.outfits = raw.outfits.filter(o => isObj(o) && okId(o.id)).slice(0, LIMITS.outfits).map(o => ({ id: o.id, name: text(o.name, LIMITS.outfitNameLength, 'Outfit'), equipped: cleanOutfit(o.equipped, () => true) }));
  cleanMore(raw, s, cleanOutfit);
  s.settings.calm = raw.settings?.calm === true; s.settings.private = raw.settings?.private === true;
  for (const c in CATEGORIES) if (typeof raw.privacy?.share?.[c] === 'boolean') s.privacy.share[c] = raw.privacy.share[c];
  // A category that arrived later follows the player's own habit: if they share nothing, it is not shared either.
  const said = Object.entries(raw.privacy?.share ?? {}); if (said.length && !said.some(([, v]) => v === true)) for (const c in CATEGORIES) if (typeof raw.privacy.share[c] !== 'boolean') s.privacy.share[c] = false;
  if (typeof raw.privacy?.stats === 'boolean') s.privacy.stats = raw.privacy.stats;
  if (typeof raw.privacy?.achievements === 'boolean') s.privacy.achievements = raw.privacy.achievements;
  s.privacy.milestones = raw.privacy?.milestones === true;
  if (Array.isArray(raw.privacy?.picks)) s.privacy.picks = uniq(raw.privacy.picks).filter(id => s.achievements[id]).slice(0, LIMITS.showcase);
  return s;
}

export function parseSave(str) {
  let raw;
  try { raw = JSON.parse(str); } catch { throw new Error('That text is not a complete save file.'); }
  return validate(raw);
}

// Storage wrapper. Every change re-reads first, so two open tabs cannot pay twice.
// OLD is where the release before version 3 kept the same save. It is read once, when there is no new one, and never written.
// Back to a new hero's face and starter clothes. Everything earned stays, and so do saved outfits and item colors.
export function resetCharacter(s) { const n = newSave(); s.look = n.look; s.equipped = n.equipped; return { ok: true }; }

export function createStore(storage, SAVE_KEY = GUEST_KEY, OLD = SAVE_KEY === GUEST_KEY ? OLD_SAVE_KEY : null) {
  let state, saved = true;
  const read = () => { try { return storage.getItem(SAVE_KEY) ?? (OLD && storage.getItem(OLD)); } catch { return null; } };
  const write = () => { try { storage.setItem(SAVE_KEY, JSON.stringify(state)); saved = true; } catch { saved = false; } return saved; };
  const load = () => {
    const str = read();
    if (str === null) return state ??= newSave();
    try { state = parseSave(str); } catch {
      try { storage.setItem(SAVE_KEY + '.damaged', str); } catch { /* nothing more we can do */ }
      state = newSave(); 
    }
    return state;
  };
  load();
  return {
    get state() { return state; }, get saved() { return saved; }, load,
    change(fn) { if (saved) load(); const r = fn(state); if (r?.ok !== false) write(); return r; },
    set(next) { state = next; return write(); },
    replace(next) {
      try { storage.setItem(SAVE_KEY + '.backup', JSON.stringify(state)); } catch { /* backup is best effort */ }
      state = next; return write();
    },
    backup() { try { return parseSave(storage.getItem(SAVE_KEY + '.backup')); } catch { return null; } },
  };
}
