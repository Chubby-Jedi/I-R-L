// Google sign-in and the cloud save. The game keeps using an ordinary store. This file keeps that store in step with Supabase.
// The rules that matter (prices, one Journey claim a day, whose data is whose) are enforced in supabase/1-schema.sql, not here.
import { CLOUD } from '../data/cloud.js';
import { createStore, validate } from '../core/save.js';
import { merge, text } from './merge.js';

export const cloudReady = () => /^https?:\/\//.test(CLOUD.url) && !!CLOUD.key;
const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return 'UTC'; } };
const LAST = 'irl.account', keyOf = uid => `irl.save3.${uid}`, baseOf = uid => `irl.base3.${uid}`, oldKeyOf = uid => `irl.save.${uid}`, oldBaseOf = uid => `irl.base.${uid}`; // see SAVE_KEY in data/config.js
export class Offline extends Error {}

let client;
async function connect() {
  if (client) return client;
  if (!globalThis.supabase) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../vendor/supabase.js', import.meta.url).href; s.onload = ok; s.onerror = () => no(new Offline('The sign-in library did not load.')); document.head.append(s); setTimeout(() => { if (!globalThis.supabase) { s.remove(); no(new Offline('The sign-in library is taking too long.')); } }, 20000); });
  return client = globalThis.supabase.createClient(CLOUD.url, CLOUD.key, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true, storageKey: 'irl.auth' } });
}
// Calls a database function. Network trouble becomes Offline, so callers can tell "try later" from "no".
export async function call(name, args = {}) {
  let r; try { r = await (await connect()).rpc(name, args); } catch (e) { throw e instanceof Offline ? e : new Offline(e.message); }
  if (r.error) { if (!r.status || r.status >= 500 || r.status === 429 || /fetch|network/i.test(r.error.message)) throw new Offline(r.error.message); const e = new Error(r.error.message); e.status = r.status; throw e; }
  return r.data;
}
const here = () => location.origin + location.pathname;
export const signIn = async () => { const r = await (await connect()).auth.signInWithOAuth({ provider: 'google', options: { redirectTo: here(), queryParams: { prompt: 'select_account' } } }); if (r.error) throw r.error; };
export const lastAccount = storage => { try { return storage.getItem(LAST); } catch { return null; } };
export async function currentUser(storage) {
  if (!cloudReady()) return null;
  const back = new URLSearchParams(location.search), failed = back.get('error_description') ?? back.get('error');
  if (!back.has('code') && !failed && !lastAccount(storage) && !storageHas(storage, 'irl.auth')) return null; // guests never load the library
  const { data } = await (await connect()).auth.getSession();
  if (back.has('code') || failed) history.replaceState(null, '', here() + location.hash);
  if (failed && !data.session) throw new Error('Google sign-in did not finish. Nothing was changed.');
  return data.session?.user.id ?? null; // the account id. The email address is never read or stored by the game.
}
const storageHas = (storage, k) => { try { return storage.getItem(k) !== null; } catch { return false; } };

// One signed-in player. `onChange(status)` runs when the save or the connection changes:
// status is 'saved' | 'saving' | 'offline'.
export function openAccount(storage, uid, onChange) {
  const store = createStore(storage, keyOf(uid), oldKeyOf(uid)); let status = 'saving', timer = null, wait = 2000, running = null, info = {}, closed = false;
  try { storage.setItem(LAST, uid); } catch { /* the session still works for this visit */ }
  const base = () => { try { const b = JSON.parse(storage.getItem(baseOf(uid)) ?? storage.getItem(oldBaseOf(uid))); return b ? { revision: b.revision, state: validate(b.state) } : null; } catch { return null; } };
  const setBase = (revision, state) => { try { storage.setItem(baseOf(uid), text({ revision, state })); } catch { /* the next sync starts from the cloud */ } };
  const say = v => { status = v; if (!closed) onChange(v); };
  const learn = r => { info = { username: r.username, today: r.today, admin: r.admin === true }; return r; };
  // Takes a newer cloud save, keeping anything done here since `from`.
  const adopt = (r, from) => { store.load(); const theirs = validate(r.state), mine = store.state, next = from && text(mine) !== text(from) ? merge(from, mine, theirs) : theirs; setBase(r.revision, theirs); store.set(next); return next; };
  const dirty = () => { const b = base(); store.load(); return !b || text(b.state) !== text(store.state); };

  async function run() {
    for (let turn = 0; turn < 6; turn++) {
      const b = base(); store.load(); const sent = structuredClone(store.state);
      if (!b || text(b.state) === text(sent)) { const r = learn(await call('my_account', { p_timezone: zone() })); if (r.state && (!b || r.revision !== b.revision)) adopt(r, b?.state); if (!dirty()) return; continue; }
      const r = learn(await call('push_save', { p_state: sent, p_base: b.revision, p_timezone: zone() }));
      adopt(r, r.conflict ? b.state : sent);
      if (!dirty()) return;
    }
  }
  const sync = () => running ??= (async () => {
    clearTimeout(timer); timer = null; if (status !== 'offline') say('saving');
    try { await run(); wait = 2000; say('saved'); return true; }
    catch (e) { if (!(e instanceof Offline)) console.warn('Cloud save', e.message); say('offline'); if (!closed) timer = setTimeout(sync, wait = Math.min(wait * 2, 60000)); return false; }
    finally { running = null; }
  })();
  const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 900); };
  // Purchases and claims are decided by the server, so they need a connection.
  async function decide(name, args) {
    if (!await sync() || dirty() && !await sync()) return { ok: false, error: 'You are offline. Your progress is safe here, but this needs a connection.' };
    try { const r = learn(await call(name, args)); if (r.state) adopt(r, base()?.state); onChange(status); return r.error ? { ok: false, error: r.error } : { ok: true, ...r }; }
    catch (e) { if (e instanceof Offline) { say('offline'); return { ok: false, error: 'The connection dropped. Check again in a moment: nothing is charged twice.' }; } return { ok: false, error: e.message }; }
  }
  const online = () => sync(), seen = () => { if (!document.hidden) sync(); }, ear = setInterval(() => { if (!document.hidden) sync(); }, 60000);
  addEventListener('online', online); document.addEventListener('visibilitychange', seen);
  return {
    uid, store, sync, soon, dirty, get status() { return status; }, get username() { return info.username; }, get admin() { return info.admin === true; }, get key() { return keyOf(uid); },
    look: async () => learn(await call('my_account', { p_timezone: zone() })),
    start: async state => { const r = learn(await call('create_save', { p_state: state, p_timezone: zone() })); setBase(r.revision, validate(r.state)); store.set(validate(r.state)); say('saved'); return !r.exists; },
    loaded: () => !!base(),
    // The player has chosen this account on this device, so it opens without asking again.
    known: () => !!base() && storageHas(storage, 'irl.joined.' + uid), choose() { try { storage.setItem('irl.joined.' + uid, '1'); } catch { /* asked again next time */ } },
    claim: () => decide('claim_journey', {}), buy: id => decide('purchase_item', { p_item: id }), claimReferral: n => decide('claim_referral', { p_n: n }), claimChallenge: id => decide('claim_challenge', { p_id: id }),
    rename: async u => { const r = await call('set_username', { p_username: u }); if (r.username) info.username = r.username; return r; },
    close() { closed = true; clearTimeout(timer); clearInterval(ear); removeEventListener('online', online); document.removeEventListener('visibilitychange', seen); },
    async signOut() { this.close(); try { storage.removeItem(LAST); } catch { /* nothing to forget */ } 
      // Offline, the library would keep its session, so it is removed here in any case.
      try { await Promise.race([connect().then(c => c.auth.signOut({ scope: 'local' })), new Promise(ok => setTimeout(ok, 3000))]); } catch { /* handled below */ }
      try { for (const k of Object.keys(storage)) if (k.startsWith('irl.auth')) storage.removeItem(k); } catch { /* blocked storage kept nothing */ }
      client = null;
    },
  };
}
// After progress moved to an account, the guest save is set aside, so it cannot be moved a second time. It is kept, not deleted.
export function retireGuest(storage, ...keys) { try { for (const key of keys) { const v = storage.getItem(key); if (v !== null) { storage.setItem(key + '.moved', v); storage.removeItem(key); } } } catch { /* blocked storage has nothing to move */ } }
