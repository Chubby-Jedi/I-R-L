// The real Fellowship, with the same methods as the demo. The server decides what each player may see.
// Profiles arrive from other people's browsers, so every field is checked before it reaches the page.
import { CATEGORIES } from '../data/activities.js';
import { ACHIEVEMENTS, TITLE } from '../data/progression.js';
import { TIER } from '../data/paths.js';
import { BY_ID, SLOTS, DEFAULT_EQUIP } from '../data/cosmetics.js';
import { cleanLook } from '../data/character.js';
import { REACTIONS } from './demo.js';
import { CHALLENGE } from '../data/challenges.js';
import { ROOMS, STARTING, HOLD, stageId } from '../data/stronghold.js';
import { cleanRooms } from '../core/more.js';
import { cleanColors } from '../core/colors.js';

const FEATS = new Set(ACHIEVEMENTS.map(a => a.id)), num = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const NEWS = { title: id => has(TITLE, id), achievement: id => FEATS.has(id), item: id => has(BY_ID, id), tier: id => has(TIER, id) };
function cleanEvent(who, e) {
  if (!e || !num(e.t)) return null;
  const base = { id: `${who}:${e.id}`, who: String(who), t: e.t, reactions: Object.keys(REACTIONS).map(k => ({ kind: k, count: num(e.reactions?.[k]?.count), mine: e.reactions?.[k]?.mine === true })) };
  if (Object.hasOwn(NEWS, e.kind)) return NEWS[e.kind](e.ref) ? { ...base, kind: e.kind, ref: e.ref } : null;
  return has(CATEGORIES, e.cat) ? { ...base, kind: 'activity', cat: e.cat, name: typeof e.name === 'string' ? e.name : null, coins: num(e.coins), xp: num(e.xp) } : null;
}
// A friend's rooms: how far each has come, and what stands in it. A place they never touched shows the piece every room starts with.
export function cleanHold(h) {
  if (!h || typeof h !== 'object') return null;
  const had = new Set(Array.isArray(h.stages) ? h.stages.filter(id => has(HOLD, id)) : []), put = cleanRooms(h.rooms), stages = {}, rooms = {};
  for (const r of ROOMS) {
    let n = 0; while (n < r.stages.length && (!HOLD[stageId(r.id, n + 1)].price || had.has(stageId(r.id, n + 1)))) n++;
    if (n) { stages[r.id] = n; rooms[r.id] = Object.fromEntries(r.slots.map(x => [x.id, put[r.id] && x.id in put[r.id] ? put[r.id][x.id] : STARTING[r.id]?.[x.id] ?? null])); }
  }
  return { stages, rooms };
}
export function cleanPerson(p) {
  return {
    id: String(p.id), username: String(p.username ?? ''), name: String(p.name ?? 'Hero').slice(0, 20), friend: p.friend === true, xp: num(p.xp), title: has(TITLE, p.title) ? p.title : 'newcomer', look: cleanLook(p.look), colors: cleanColors(p.colors),
    equipped: Object.fromEntries(Object.keys(SLOTS).map(k => { const id = p.equipped?.[k]; return [k, has(BY_ID, id) && BY_ID[id].slot === k ? id : DEFAULT_EQUIP[k]]; })),
    achievements: (Array.isArray(p.achievements) ? p.achievements : []).filter(id => FEATS.has(id)).slice(0, 3), stats: p.stats ? Object.fromEntries(Object.keys(CATEGORIES).map(c => [c, num(p.stats[c])])) : null, hold: p.friend === true ? cleanHold(p.hold) : null,
    events: (Array.isArray(p.events) ? p.events : []).map(e => cleanEvent(p.id, e)).filter(Boolean),
  };
}
const cleanGroup = g => !g || !has(CHALLENGE, g.kind) ? null : {
  id: String(g.id), kind: g.kind, mine: g.mine === true, done: g.done === true, won: g.won === true, total: num(g.total), target: Math.max(1, num(g.target)),
  members: (Array.isArray(g.members) ? g.members : []).slice(0, 5).map(m => ({ id: m.id ? String(m.id) : null, name: typeof m.name === 'string' ? m.name.slice(0, 20) : null, you: m.you === true, joined: m.joined === true, value: num(m.value) })),
};
export const cleanChallenges = r => ({ wins: num(r?.wins), current: cleanGroup(r?.current), last: cleanGroup(r?.last), invites: (Array.isArray(r?.invites) ? r.invites : []).filter(i => has(CHALLENGE, i?.kind)).map(i => ({ id: String(i.id), kind: i.kind, from: String(i.from ?? 'A friend').slice(0, 20) })) });
export function createLiveSocial(call) {
  const group = async (fn, args = {}) => { const r = await call(fn, args); return { ...cleanChallenges(r), error: typeof r?.error === 'string' ? r.error : '' }; };
  const people = l => (Array.isArray(l) ? l : []).map(cleanPerson);
  return {
    async snapshot() { const f = await call('fellowship'), friends = people(f.friends); return { demo: false, friends, incoming: people(f.incoming), sent: people(f.sent), blocked: people(f.blocked), feed: friends.flatMap(p => p.events).sort((a, b) => b.t - a.t).slice(0, 40) }; },
    search: async text => text.trim().replace(/^@/, '').length < 3 ? [] : people(await call('find_player', { p_username: text })),
    request: id => call('friend_request', { p_user: id }), cancel: id => call('friend_remove', { p_user: id }), respond: (id, yes) => call('friend_respond', { p_user: id, p_accept: yes }),
    remove: id => call('friend_remove', { p_user: id }), block: id => call('player_block', { p_user: id }), unblock: id => call('player_unblock', { p_user: id }),
    // Challenges. The server counts every hero's part from the saves it holds, so nothing about it is sent from here.
    challenges: () => group('my_challenges'), start: async (kind, ids) => { const r = await call('start_challenge', { p_kind: kind, p_friends: ids }); return r.error ? { error: r.error } : { ...cleanChallenges(r), error: '' }; },
    answer: (id, yes) => group('answer_challenge', { p_id: id, p_join: yes }), leave: id => group('leave_challenge', { p_id: id }),
    react: (event, kind) => { const i = event.indexOf(':'); return call('react', { p_owner: event.slice(0, i), p_event: event.slice(i + 1), p_kind: kind }); },
  };
}
