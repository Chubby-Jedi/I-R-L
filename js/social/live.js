// The real Fellowship, with the same methods as the demo. The server decides what each player may see.
// Profiles arrive from other people's browsers, so every field is checked before it reaches the page.
import { CATEGORIES } from '../data/activities.js';
import { ACHIEVEMENTS, TITLE } from '../data/progression.js';
import { BY_ID, SLOTS, DEFAULT_EQUIP } from '../data/cosmetics.js';
import { cleanLook } from '../data/character.js';
import { REACTIONS } from './demo.js';

const FEATS = new Set(ACHIEVEMENTS.map(a => a.id)), num = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export function cleanPerson(p) {
  return {
    id: String(p.id), username: String(p.username ?? ''), name: String(p.name ?? 'Hero').slice(0, 20), friend: p.friend === true, xp: num(p.xp), title: has(TITLE, p.title) ? p.title : 'newcomer', look: cleanLook(p.look),
    equipped: Object.fromEntries(Object.keys(SLOTS).map(k => { const id = p.equipped?.[k]; return [k, has(BY_ID, id) && BY_ID[id].slot === k ? id : DEFAULT_EQUIP[k]]; })),
    achievements: (Array.isArray(p.achievements) ? p.achievements : []).filter(id => FEATS.has(id)).slice(0, 3), stats: p.stats ? Object.fromEntries(Object.keys(CATEGORIES).map(c => [c, num(p.stats[c])])) : null,
    events: (Array.isArray(p.events) ? p.events : []).filter(e => has(CATEGORIES, e.cat) && num(e.t)).map(e => ({ id: `${p.id}:${e.id}`, who: String(p.id), kind: 'activity', cat: e.cat, name: typeof e.name === 'string' ? e.name : null, t: e.t, coins: num(e.coins), xp: num(e.xp), reactions: Object.keys(REACTIONS).map(k => ({ kind: k, count: num(e.reactions?.[k]?.count), mine: e.reactions?.[k]?.mine === true })) })),
  };
}
export function createLiveSocial(call) {
  const people = l => (Array.isArray(l) ? l : []).map(cleanPerson);
  return {
    async snapshot() { const f = await call('fellowship'), friends = people(f.friends); return { demo: false, friends, incoming: people(f.incoming), sent: people(f.sent), blocked: people(f.blocked), feed: friends.flatMap(p => p.events).sort((a, b) => b.t - a.t).slice(0, 40) }; },
    search: async text => text.trim().replace(/^@/, '').length < 3 ? [] : people(await call('find_player', { p_username: text })),
    request: id => call('friend_request', { p_user: id }), cancel: id => call('friend_remove', { p_user: id }), respond: (id, yes) => call('friend_respond', { p_user: id, p_accept: yes }),
    remove: id => call('friend_remove', { p_user: id }), block: id => call('player_block', { p_user: id }), unblock: id => call('player_unblock', { p_user: id }),
    react: (event, kind) => { const i = event.indexOf(':'); return call('react', { p_owner: event.slice(0, i), p_event: event.slice(i + 1), p_kind: kind }); },
  };
}
