// Demo Fellowship: fictional players on this device only.
//
// To go live, write another object with these same async methods (for example on Supabase)
// and pass it to the app in ui/app.js. Screens only ever see what snapshot() returns:
//   snapshot() -> { demo, friends, incoming, sent, blocked, feed }   people are public profiles
//   search(text) -> [profile]      request(id)  cancel(id)  respond(id, accept)
//   remove(id)  block(id)  unblock(id)      react(eventId, kind)  toggles one reaction
// Outgoing data must come from privacy.js and nowhere else.
import { DEMO_FRIENDS, DEMO_REQUESTS, DEMO_STRANGERS } from '../data/friends.js';
import { STARTER_ACTIVITIES, CATEGORIES } from '../data/activities.js';
import { EFFORTS, SOCIAL_KEY } from '../data/config.js';
import { CHALLENGE, GROUP } from '../data/challenges.js';
import { cleanHold } from './live.js';
import { partOf, sumUp } from '../core/challenges.js';
import { dayKey, weekKey } from '../core/time.js';

export const REACTIONS = { cheers: { name: 'Cheers', icon: 'cup' }, respect: { name: 'Respect', icon: 'shield' }, played: { name: 'Well Played', icon: 'star' } };
const PEOPLE = [...DEMO_FRIENDS, ...DEMO_REQUESTS, ...DEMO_STRANGERS], WHO = Object.fromEntries(PEOPLE.map(p => [p.id, p]));
const ACT = Object.fromEntries(STARTER_ACTIVITIES.map(a => [a.id, a]));
const ACCEPT_AFTER = 5000, FEED_DAYS = 4, HOUR = 3600000;
const roll = str => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ h >>> 15) >>> 0) / 4294967296; };

// The same day always yields the same deeds, so the feed holds still between visits.
function events(p, now, start) {
  const out = [];
  for (let back = 0; back < FEED_DAYS; back++) {
    const d = new Date(now), day = new Date(d.getFullYear(), d.getMonth(), d.getDate() - back), key = `${p.id}-${dayKey(day)}`;
    const picks = [...p.daily].sort((a, b) => roll(key + a) - roll(key + b)).slice(0, 1 + Math.floor(roll(key) * 3));
    for (const id of picks) {
      const a = ACT[id], t = +day + (7 + roll(key + id + 't') * 14) * HOUR, e = EFFORTS[a.effort];
      if (t <= now) out.push({ id: `${key}-${id}`, kind: 'activity', cat: a.cat, name: a.name, t, coins: e.coins, xp: e.xp });
    }
  }
  for (const m of p.moments) { const t = start - m.ago * HOUR; if (now - t < FEED_DAYS * 24 * HOUR) out.push({ id: `${p.id}-${m.kind}-${m.id}`, kind: m.kind, ref: m.id, t }); }
  return out.map(e => ({ ...e, who: p.id })).sort((a, b) => b.t - a.t);
}
// Made-up parts for a challenge: a little every day, the same numbers all week, and always less than the group needs without the player.
function demoPart(id, kind, now, week) {
  const c = CHALLENGE[kind], days = (new Date(now).getDay() + 6) % 7 + 1, p = WHO[id], cats = [...new Set(p.daily.map(a => ACT[a].cat))].slice(0, 2); let value = 0;
  for (let d = 0; d < days; d++) value += Math.min(c.perDay, Math.round(roll(`${id}|${week}|${kind}|${d}`) * (kind === 'gather' ? 2.4 : 1)));
  return kind === 'five' ? { value: Math.min(cats.length, days), cats: cats.slice(0, days) } : { value: Math.min(c.each, value), cats: [] };
}
const profile = (p, now, start, friend) => ({
  id: p.id, username: p.username, name: p.name, demo: true, friend, xp: p.xp, title: p.title, look: p.look, equipped: p.equipped, achievements: p.achievements,
  hold: friend && p.hold ? cleanHold(p.hold) : null, stats: p.showStats ? { ...Object.fromEntries(Object.keys(CATEGORIES).map(c => [c, 0])), ...p.stats } : null, events: friend ? events(p, now, start) : [],
});

export function createDemoSocial(storage, clock = Date.now) {
  const fresh = () => ({ start: clock(), friends: DEMO_FRIENDS.map(p => p.id), incoming: DEMO_REQUESTS.map(p => p.id), sent: {}, blocked: [], reactions: {} });
  let mem;
  const load = () => {
    let raw; try { raw = JSON.parse(storage.getItem(SOCIAL_KEY)); } catch { /* unreadable: start again */ }
    if (!raw || !Number.isFinite(raw.start) || !['friends', 'incoming', 'blocked'].every(k => Array.isArray(raw[k])) || typeof raw.sent !== 'object' || typeof raw.reactions !== 'object' || !raw.sent || !raw.reactions) return mem ??= fresh();
    for (const k of ['friends', 'incoming', 'blocked']) raw[k] = raw[k].filter(id => Object.hasOwn(WHO, id));
    for (const id in raw.sent) if (!Object.hasOwn(WHO, id)) delete raw.sent[id];
    return raw;
  };
  const save = st => { mem = st; try { storage.setItem(SOCIAL_KEY, JSON.stringify(st)); } catch { /* demo still works for this visit */ } };
  const change = async fn => { const st = load(); fn(st); save(st); };
  const drop = (st, id) => { for (const k of ['friends', 'incoming', 'blocked']) st[k] = st[k].filter(x => x !== id); delete st.sent[id]; };
  const settle = st => { let any = false; for (const [id, t] of Object.entries(st.sent)) if (clock() - t >= ACCEPT_AFTER) { drop(st, id); st.friends.push(id); any = true; } if (any) save(st); return st; };
  if (!load().saved) save({ ...load(), saved: true });
  return {
    // A new game meets the demo friends for the first time: nobody added, removed, blocked or waiting from before.
    reset() { save({ ...fresh(), saved: true }); },
    async snapshot() {
      const st = settle(load()), now = clock(), people = (ids, friend) => ids.map(id => profile(WHO[id], now, st.start, friend)), friends = people(st.friends, true);
      const feed = friends.flatMap(p => p.events).sort((a, b) => b.t - a.t).slice(0, 40).map(e => {
        const mine = Array.isArray(st.reactions[e.id]) ? st.reactions[e.id] : [];
        return { ...e, reactions: Object.keys(REACTIONS).map(k => ({ kind: k, mine: mine.includes(k), count: Math.floor(roll(e.id + k) * (e.kind === 'activity' ? 3 : 7)) + (mine.includes(k) ? 1 : 0) })) };
      });
      return { demo: true, friends, incoming: people(st.incoming, false), sent: people(Object.keys(st.sent), false), blocked: people(st.blocked, false), feed };
    },
    async search(text) {
      const st = settle(load()), m = text.trim().toLowerCase().replace(/^@/, '');
      return m ? PEOPLE.filter(p => !st.blocked.includes(p.id) && p.username.includes(m)).map(p => profile(p, clock(), st.start, st.friends.includes(p.id))) : [];
    },
    request: id => change(st => { if (WHO[id] && !st.friends.includes(id) && !st.incoming.includes(id) && !st.blocked.includes(id)) st.sent[id] ??= clock(); }),
    cancel: id => change(st => { delete st.sent[id]; }),
    respond: (id, accept) => change(st => { if (!st.incoming.includes(id)) return; drop(st, id); if (accept) st.friends.push(id); }),
    remove: id => change(st => { st.friends = st.friends.filter(x => x !== id); }),
    block: id => change(st => { if (!WHO[id]) return; drop(st, id); st.blocked.push(id); }),
    unblock: id => change(st => { st.blocked = st.blocked.filter(x => x !== id); }),
    // A challenge with fictional friends. The player's own part is real and is counted on this device. There is no reward to take, because nobody else took part.
    async challenges(s) {
      const st = load(), now = clock(), week = weekKey(now), c = st.challenge; if (!c || c.week !== week || !Object.hasOwn(CHALLENGE, c.kind) || !Array.isArray(c.with)) return { wins: 0, current: null, last: null, invites: [], error: '' };
      const list = [{ id: null, name: s.name, you: true, joined: true, ...partOf(c.kind, s.history, week) }, ...c.with.filter(id => st.friends.includes(id)).map(id => ({ id, name: WHO[id].name, you: false, joined: true, ...demoPart(id, c.kind, now, week) }))];
      return { wins: 0, last: null, invites: [], error: '', current: { id: 'demo', kind: c.kind, mine: true, won: false, ...sumUp(c.kind, list), members: list.map(({ cats, ...m }) => m) } };
    },
    async start(kind, ids) { if (!Object.hasOwn(CHALLENGE, kind)) return { error: 'There is no such challenge.' }; await change(st => { const week = weekKey(clock()), old = st.challenge?.week === week ? st.challenge.with : []; st.challenge = { week, kind, with: [...new Set([...old, ...ids])].filter(id => st.friends.includes(id)).slice(0, GROUP.most - 1) }; }); return { error: '' }; },
    async leave() { await change(st => { delete st.challenge; }); return { error: '' }; }, answer: async () => ({ error: '' }),
    react: (event, kind) => change(st => { if (!REACTIONS[kind]) return; const r = Array.isArray(st.reactions[event]) ? st.reactions[event] : []; st.reactions[event] = r.includes(kind) ? r.filter(k => k !== kind) : [...r, kind]; }),
  };
}
