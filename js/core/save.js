// Creates, checks, loads and stores the save. Nothing here touches the page.
import { SAVE_KEY, SAVE_VERSION, EFFORTS, SCHEDULES, LIMITS } from '../data/config.js';
import { CATEGORIES, STARTER_ACTIVITIES } from '../data/activities.js';
import { ACHIEVEMENTS, CLASSES } from '../data/progression.js';
import { BY_ID, SLOTS, LOOKS, DEFAULT_LOOK, DEFAULT_EQUIP } from '../data/cosmetics.js';
import { dayKey, weekKey } from './time.js';
import { owns } from './game.js';

const APP = 'i-r-l';
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, min = 0, max = 1e9, or = min) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : or;
const text = (v, max, or = '') => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : or;
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const okId = v => typeof v === 'string' && /^[\w-]{1,48}$/.test(v);
const okTime = v => Number.isFinite(v) && v > 0 && v < 8e15;
const uniq = a => [...new Set(a)];

export const newSave = (now = Date.now()) => ({
  app: APP, version: SAVE_VERSION, createdAt: now, name: 'Hero', onboarded: false,
  coins: 0, spent: 0, xp: 0,
  catXp: Object.fromEntries(Object.keys(CATEGORIES).map(c => [c, 0])),
  activities: structuredClone(STARTER_ACTIVITIES), seeded: STARTER_ACTIVITIES.map(a => a.id),
  history: [], purchased: [], achievements: {}, goals: {},
  titles: ['wanderer'], title: null,
  look: { ...DEFAULT_LOOK }, equipped: { ...DEFAULT_EQUIP },
  settings: { calm: false },
});

export function cleanActivity(a) {
  if (!isObj(a) || !okId(a.id) || !has(CATEGORIES, a.cat) || !has(EFFORTS, a.effort)) return null;
  const name = text(a.name, LIMITS.nameLength);
  if (!name) return null;
  return {
    id: a.id, cat: a.cat, name, flavor: text(a.flavor, 80), icon: okId(a.icon) ? a.icon : CATEGORIES[a.cat].icon,
    effort: a.effort, schedule: a.effort === 'grand' ? 'once' : has(SCHEDULES, a.schedule) ? a.schedule : 'daily',
    cooldown: int(a.cooldown, LIMITS.minCooldown, LIMITS.maxCooldown, 60), max: int(a.max, 1, LIMITS.maxPerDay, 3), pinned: a.pinned === true,
  };
}
const cleanEntry = e => {
  if (!isObj(e) || !okId(e.id) || !okId(e.aid) || !has(CATEGORIES, e.cat) || !okTime(e.t)) return null;
  const key = v => typeof v === 'string' && /^\d{4,6}-\d\d-\d\d$/.test(v);
  const ids = v => Array.isArray(v) ? v.filter(okId) : [];
  return {
    id: e.id, aid: e.aid, name: text(e.name, LIMITS.nameLength, 'Activity'), cat: e.cat, t: e.t,
    effort: has(EFFORTS, e.effort) ? e.effort : 'quick',
    day: key(e.day) ? e.day : dayKey(e.t), week: key(e.week) ? e.week : weekKey(e.t),
    coins: int(e.coins, 0, 1000), xp: int(e.xp, 0, 1000), bonus: int(e.bonus, 0, 1e4),
    ach: ids(e.ach), goals: ids(e.goals), titles: ids(e.titles),
  };
};

// Turns unknown data into a safe save, or throws a message fit to show the player.
export function validate(raw) {
  if (!isObj(raw) || raw.app !== APP) throw new Error('This is not an I-R-L save.');
  if (!Number.isInteger(raw.version) || raw.version < 1) throw new Error('This save has no valid version.');
  if (raw.version > SAVE_VERSION) throw new Error('This save comes from a newer version of I-R-L.');
  for (const k of ['coins', 'xp']) if (!Number.isFinite(raw[k]) || raw[k] < 0) throw new Error(`This save is damaged: "${k}" is not a valid number.`);
  for (const k of ['activities', 'history', 'purchased']) if (!Array.isArray(raw[k])) throw new Error(`This save is damaged: "${k}" is missing.`);
  const s = newSave(okTime(raw.createdAt) ? raw.createdAt : Date.now());
  s.name = text(raw.name, LIMITS.playerNameLength, 'Hero');
  s.onboarded = raw.onboarded === true;
  s.coins = int(raw.coins); s.spent = int(raw.spent); s.xp = int(raw.xp);
  for (const c in s.catXp) s.catXp[c] = int(raw.catXp?.[c]);
  const seen = new Set(), once = x => x && !seen.has(x.id) && seen.add(x.id);
  s.activities = raw.activities.map(cleanActivity).filter(once);
  // Starters added in a later release join old saves; ones the player deleted stay deleted.
  const known = new Set([...(Array.isArray(raw.seeded) ? raw.seeded : s.seeded), ...s.activities.map(a => a.id)]);
  for (const a of STARTER_ACTIVITIES) if (!known.has(a.id)) s.activities.push({ ...a });
  seen.clear();
  s.history = raw.history.map(cleanEntry).filter(once);
  s.purchased = uniq(raw.purchased).filter(id => has(BY_ID, id) && BY_ID[id].price > 0);
  for (const { id } of ACHIEVEMENTS) if (okTime(raw.achievements?.[id])) s.achievements[id] = raw.achievements[id];
  if (isObj(raw.goals)) for (const [w, ids] of Object.entries(raw.goals)) if (/^\d{4,6}-\d\d-\d\d$/.test(w) && Array.isArray(ids)) s.goals[w] = uniq(ids.filter(okId));
  if (Array.isArray(raw.titles)) s.titles = uniq(['wanderer', ...raw.titles.filter(t => has(CLASSES, t))]);
  s.title = s.titles.includes(raw.title) ? raw.title : null;
  for (const k in LOOKS) if (LOOKS[k].includes(raw.look?.[k])) s.look[k] = raw.look[k];
  for (const slot in SLOTS) {
    const id = raw.equipped?.[slot];
    if (has(BY_ID, id) && BY_ID[id].slot === slot && owns(s, id)) s.equipped[slot] = id;
  }
  s.settings.calm = raw.settings?.calm === true;
  return s;
}

export function parseSave(str) {
  let raw;
  try { raw = JSON.parse(str); } catch { throw new Error('That text is not a complete save file.'); }
  return validate(raw);
}

// Storage wrapper. Every change re-reads first, so two open tabs cannot pay twice.
export function createStore(storage) {
  let state, saved = true;
  const read = () => { try { return storage.getItem(SAVE_KEY); } catch { return null; } };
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
    replace(next) {
      try { storage.setItem(SAVE_KEY + '.backup', JSON.stringify(state)); } catch { /* backup is best effort */ }
      state = next; return write();
    },
    backup() { try { return parseSave(storage.getItem(SAVE_KEY + '.backup')); } catch { return null; } },
  };
}
