// The database rules for the Stronghold, pet accessories, sets, the journal and plans, on a real Postgres. Set up like cloud.test.js.
import { test as check, after } from 'node:test';
import assert from 'node:assert/strict';
import { startCloud } from './cloud-server.mjs';
import { newSave, validate } from '../js/core/save.js';
import { complete, owns } from '../js/core/game.js';
import { furnish, standing } from '../js/core/stronghold.js';
import { savePlan } from '../js/core/dressing.js';
import { setDue, toggleFocus } from '../js/core/journal.js';
import { cleanPerson } from '../js/social/live.js';
import { GOODS } from '../js/data/goods.js';
import { STAGES, HOLD } from '../js/data/stronghold.js';
import { SETS } from '../js/data/sets.js';
import { BY_ID } from '../js/data/cosmetics.js';
import { dayKey } from '../js/core/time.js';

let c, n = 0; const missing = await startCloud().then(x => { c = x; return false; }, e => { if (process.env.PGURL || !['MODULE_NOT_FOUND', 'ECONNREFUSED'].includes(e.code)) throw e; return 'no test database: see "Test" in README.md'; });
const test = (name, fn) => check(name, { skip: missing }, fn); after(() => c?.stop());
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone, rich = () => Object.assign(newSave(), { onboarded: true });
const player = async (s = rich()) => { const uid = await c.user('realm' + n++), r = await c.rpc(uid, 'create_save', { p_state: s, p_timezone: zone }); return { uid, r, s: validate(r.state) }; };
const fund = async (p, coins, xp) => { await c.db.query('update public.saves set extra_coins = extra_coins + $2, extra_xp = extra_xp + $3 where user_id = $1', [p.uid, coins, xp]); p.s.coins += coins; p.s.xp += xp; await push(p); assert.ok(p.s.coins >= coins && p.s.xp >= xp); };
const push = async (p, s = p.s) => { const r = await c.rpc(p.uid, 'push_save', { p_state: s, p_base: p.r.revision }); assert.ok(!r.conflict); p.r = r; p.s = validate(r.state); return r; };
const buy = async (p, id) => { const r = await c.rpc(p.uid, 'purchase_item', { p_item: id }); if (!r.error) { p.r = r; p.s = validate(r.state); } return r; };

test('rooms are bought in order, at the listed price, once', async () => {
  const p = await player(); await fund(p, 20000, 60000); const third = STAGES.find(x => x.stage === 3 && HOLD[x.needs].price > 0), second = HOLD[third.needs];
  assert.match((await buy(p, third.id)).error, /comes first/); const at = p.s.coins; assert.ok(!(await buy(p, second.id)).error); assert.ok(!(await buy(p, third.id)).error); assert.ok(p.s.coins >= at - second.price - third.price && p.s.coins <= at - second.price - third.price + 100, 'only an achievement may add to it'); assert.match((await buy(p, third.id)).error, /already own/);
  assert.ok(owns(p.s, third.id)); const poor = await player(); assert.ok((await buy(poor, second.id)).error); assert.match((await buy(p, Object.values(GOODS).find(x => x.reward).id)).error, /earned/);
});
test('a purchase the server never saw is not kept, whatever the browser says', async () => {
  const p = await player(); p.s.purchased.push('gear-tophat', 'hold-hearth-2'); await push(p); assert.ok(!owns(p.s, 'gear-tophat')); assert.ok(!owns(p.s, 'hold-hearth-2'));
});
test('a finished set brings its title and aura with the last piece, on the server too', async () => {
  const p = await player(); await fund(p, 60000, 300000); const id = Object.keys(SETS).find(k => SETS[k].pieces.every(x => !BY_ID[x].reward)); assert.match((await buy(p, SETS[id].aura)).error, /earned/);
  for (const x of SETS[id].pieces) if (!owns(p.s, x)) assert.ok(!(await buy(p, x)).error, x); assert.ok(owns(p.s, SETS[id].aura)); await push(p); p.s.equipped.aura = SETS[id].aura; await push(p); assert.equal(p.s.equipped.aura, SETS[id].aura); assert.ok(p.s.titles.includes('set-' + id));
});
test('journal, room, pet and plans come back on another device, and an older app does not wipe them', async () => {
  const p = await player(); assert.ok(setDue(p.s, 'dishes', dayKey(Date.now() + 864e5), Date.now()).ok); toggleFocus(p.s, 'walk', Date.now()); assert.ok(furnish(p.s, 'hearth', { ...standing(p.s, 'hearth'), rug: null }).ok); savePlan(p.s, 'Later', { ...p.s.equipped, hat: 'hat-tophat' }); await push(p);
  const want = structuredClone([p.s.stronghold, p.s.journal, p.s.pets, p.s.plans]), other = validate((await c.rpc(p.uid, 'load_save', {}).catch(() => p.r)).state ?? p.r.state); assert.deepEqual([other.stronghold, other.journal, other.pets, other.plans], want);
  const old = structuredClone(p.s); for (const k of ['stronghold', 'journal', 'pets', 'plans']) delete old[k]; assert.ok(complete(old, 'dishes', Date.now()).ok); await push(p, old); assert.deepEqual([p.s.stronghold, p.s.journal, p.s.pets, p.s.plans], want); assert.equal(p.s.history.length, 1);
});
test('friends see a Stronghold only after its owner opens it, strangers never, and the journal stays home', async () => {
  const a = await player(), b = await player(), x = await player(); await fund(a, 5000, 60000); await c.rpc(b.uid, 'friend_request', { p_user: a.uid }); await c.rpc(a.uid, 'friend_respond', { p_user: b.uid, p_accept: true });
  const rug = Object.values(HOLD).find(d => d.kind === 'rug' && d.price > 0 && d.level < 10).id; assert.ok(!(await buy(a, rug)).error); assert.ok(furnish(a.s, 'hearth', { ...standing(a.s, 'hearth'), rug }).ok); assert.ok(setDue(a.s, 'dishes', dayKey(Date.now()), Date.now()).ok); await push(a);
  const see = async () => (await c.rpc(b.uid, 'fellowship')).friends[0]; assert.equal((await see()).hold ?? null, null, 'closed by default'); a.s.stronghold.shared = true; a.s.stronghold.rooms.hearth.left = 'dec-bed-canopy'; await push(a);
  const f = await see(); assert.equal(f.hold.rooms.hearth.rug, rug); assert.equal(f.hold.rooms.hearth.left ?? null, null, 'a bed that was never bought is not shown'); const seen = cleanPerson?.(f) ?? f; assert.ok(seen.hold); assert.ok(!/journal|due|focus|plans|"coins":5|example/.test(JSON.stringify(f.hold)));
  const r = await c.rpc(x.uid, 'find_player', { p_username: 'nobody' }); assert.ok(!JSON.stringify(r).includes(rug)); a.s.stronghold.shared = false; await push(a); assert.equal((await see()).hold ?? null, null, 'and closed again');
});
