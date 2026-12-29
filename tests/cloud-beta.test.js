// The database rules for Exceptional Effort, invites, item colors and beta feedback, on a real Postgres. Set up like cloud.test.js.
import { test as check, after } from 'node:test';
import assert from 'node:assert/strict';
import { startCloud } from './cloud-server.mjs';
import { newSave, validate } from '../js/core/save.js';
import { complete, findActivity, undo } from '../js/core/game.js';
import { boost, boostable, boostState } from '../js/core/boost.js';
import { STARTER_ACTIVITIES } from '../js/data/activities.js';
import { CATALOG } from '../js/data/catalog.js';
import { REFERRALS } from '../js/data/referrals.js';
import { dayKey, weekKey } from '../js/core/time.js';

let c, n = 0; const clone = structuredClone;
const missing = await startCloud().then(x => { c = x; return false; }, e => { if (process.env.PGURL || !['MODULE_NOT_FOUND', 'ECONNREFUSED'].includes(e.code)) throw e; return 'no test database: see "Test" in README.md'; });
const test = (name, fn) => check(name, { skip: missing }, fn); after(() => c?.stop());
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone, denied = p => assert.rejects(p, e => e.code === '42501');
const player = async (s = Object.assign(newSave(), { onboarded: true })) => { const uid = await c.user('b' + n++), r = await c.rpc(uid, 'create_save', { p_state: s, p_timezone: zone }); return { uid, r, s: validate(r.state) }; };
const push = async (p, s = p.s) => { const r = await c.rpc(p.uid, 'push_save', { p_state: s, p_base: p.r.revision }); assert.ok(!r.conflict); p.r = r; p.s = validate(r.state); return r; };
const age = (uid, days) => c.db.query('update public.profiles set created_at = created_at - make_interval(days => $2) where user_id = $1', [uid, days]);
const deed = (s, id, now = Date.now()) => { const r = complete(s, findActivity(s, id), now); assert.ok(r.ok && r.entry.coins, id); return r.entry; };

test('an honest boost reaches the server to the coin and is not paid again', async () => {
  const p = await player(); for (const id of ['room', 'write', 'home-closet', 'cook']) deed(p.s, id); for (const e of p.s.history.slice(0, 3)) assert.ok(boost(p.s, e.id, 'all of it', Date.now()).ok);
  const want = [p.s.coins, p.s.xp]; await push(p); assert.deepEqual([p.s.coins, p.s.xp], want); assert.equal(p.s.history.filter(e => e.boost).length, 3); await push(p); assert.deepEqual([p.s.coins, p.s.xp], want);
  const last = p.s.history.findIndex(e => e.aid === 'cook'); assert.ok(undo(p.s, p.s.history[last].id, Date.now()).ok); await push(p); assert.equal(p.s.history.filter(e => e.boost).length, 3);
});
test('made-up boosts are taken off: too many, too big, twice, too late, unpaid or not allowed', async () => {
  const p = await player(), ids = ['room', 'write', 'home-closet', 'cook', 'bathroom', 'craft']; ids.forEach(id => deed(p.s, id)); await push(p); const clean = clone(p.s);
  const lie = async f => { const s = clone(p.s); f(s); const sum = s.history.reduce((k, e) => k + (e.boost?.coins ?? 0), 0); s.coins = p.s.coins + sum; s.xp = p.s.xp + sum; const r = await c.rpc(p.uid, 'push_save', { p_state: s, p_base: p.r.revision }); p.r = r; const got = r.state.history.filter(e => e.boost).length, v = validate(r.state); await push(p, Object.assign(clone(clean), {})); p.s = clone(clean); return [got, v.coins - clean.coins]; };
  const b = { coins: 3, xp: 3, note: '' }; assert.equal((await lie(s => s.history.forEach(e => { e.boost = { coins: 1, xp: 1, note: '' }; })))[0], 3, 'three a day');
  assert.deepEqual(await lie(s => { s.history[0].boost = { ...b, coins: 50, xp: 50 }; }), [0, 0], 'too big');
  assert.deepEqual(await lie(s => { s.history.push({ ...s.history[0], id: 'old1', day: '2026-01-05', week: '2026-01-05', t: Date.parse('2026-01-05T12:00Z'), aid: 'write', boost: { coins: 1, xp: 1, note: '' } }); }).then(x => x[0]), 0, 'too late');
  const gym = await player(); const e = deed(gym.s, 'exercise'); e.boost = { coins: 1, xp: 1, note: '' }; gym.s.coins++; gym.s.xp++; const before = gym.s.coins; await push(gym); assert.equal(gym.s.history[0].boost, undefined); assert.equal(gym.s.coins, before - 1);
});
test('the server and the game agree on what may take a boost', async () => {
  const names = ['Ran a marathon', 'Ran errands for my neighbor', 'Bought new shelves', 'Fasted all day', 'Reorganized the whole garage', 'Skipped dinner', 'Spent $40 on paint', 'Spent the afternoon fixing the fence', 'Played video games', 'Built a bookshelf', '10k steps before lunch', 'Stayed up all night', 'Lifted weights'];
  const list = [...[...STARTER_ACTIVITIES, ...CATALOG].filter(a => a.schedule !== 'once' && a.effort !== 'grand').map(a => ({ aid: a.id, name: a.name, cat: a.cat })), ...names.map((name, i) => ({ aid: 'free-' + i, name, cat: 'home' }))];
  const { rows } = await c.db.query(`select x ->> 'aid' as aid, coalesce((select boost from public.activity_rules where id = irl.deed_key(x ->> 'aid', x ->> 'name')), x ->> 'cat' = any (b.cats) and x ->> 'name' !~* b.words) as ok from jsonb_array_elements($1::jsonb) x, public.boost_rules b`, [JSON.stringify(list)]);
  const said = new Map(rows.map(r => [r.aid, r.ok])); const effort = Object.fromEntries([...STARTER_ACTIVITIES, ...CATALOG].map(a => [a.id, a.effort]));
  for (const x of list) if (effort[x.aid] !== 'quick') assert.equal(said.get(x.aid), boostable({ ...x, coins: 10, xp: 10, effort: 'moderate' }), x.name);
});

// ---- invites
async function pair() { const host = await player(); await age(host.uid, 30); const code = (await c.rpc(host.uid, 'my_referrals')).code, friend = await player(); return { host, friend, code }; }
// Plays a deed on each of the server's days by moving what the server noted back in time.
async function settleIn(friend, days = 3, deeds = 5) {
  const ids = ['room', 'write', 'cook', 'craft', 'dishes', 'bathroom', 'home-closet']; let k = 0;
  for (let d = 0; d < days; d++) { for (const upTo = k + Math.ceil((deeds - k) / (days - d)); k < upTo; k++) deed(friend.s, ids[k]); await push(friend); if (d < days - 1) await c.db.query('update public.referral_deeds set day = day - 1 where friend = $1', [friend.uid]); }
}
const joined = async p => (await c.rpc(p.uid, 'my_referrals')).joined;
test('a friend counts after five deeds on three days, and gets 100 coins once', async () => {
  const { host, friend, code } = await pair(); assert.match(code, /^[A-Z2-9]{8}$/); assert.deepEqual(await c.rpc(friend.uid, 'use_referral', { p_code: ` ${code.toLowerCase()} ` }), { ok: true });
  await settleIn(friend, 2, 4); assert.equal(await joined(host), 0); const at = await c.rpc(friend.uid, 'my_referrals'); assert.deepEqual([at.invited.deeds, at.invited.days], [4, 2]);
  await c.db.query('update public.referral_deeds set day = day - 1 where friend = $1', [friend.uid]); deed(friend.s, 'bathroom'); const coins = friend.s.coins; await push(friend);
  assert.equal(await joined(host), 1); assert.equal(friend.s.coins, coins + 100); assert.equal(friend.s.referral.welcome, true); deed(friend.s, 'home-closet'); const next = friend.s.coins; await push(friend); assert.equal(friend.s.coins, next); assert.equal(await joined(host), 1);
});
test('five deeds in one day, undone deeds, unpaid deeds and an unfinished hero do not count', async () => {
  const a = await pair(); await c.rpc(a.friend.uid, 'use_referral', { p_code: a.code }); for (const id of ['room', 'write', 'cook', 'craft', 'dishes', 'bathroom']) deed(a.friend.s, id); await push(a.friend); assert.equal(await joined(a.host), 0);
  const faked = clone(a.friend.s); faked.history.push(...Array.from({ length: 6 }, (_, i) => ({ ...faked.history[0], id: 'fake' + i, t: Date.now() - i * 864e5, day: dayKey(Date.now() - i * 864e5), week: weekKey(Date.now() - i * 864e5) }))); await push(a.friend, faked); assert.equal(await joined(a.host), 0, 'dates come from the server');
  const b = await pair(); await c.rpc(b.friend.uid, 'use_referral', { p_code: b.code }); await settleIn(b.friend, 2, 4); await c.db.query('update public.referral_deeds set day = day - 1 where friend = $1', [b.friend.uid]); const e = deed(b.friend.s, 'home-closet'); undo(b.friend.s, e.id, Date.now()); await push(b.friend); assert.equal(await joined(b.host), 0);
  const d = await pair(); await c.rpc(d.friend.uid, 'use_referral', { p_code: d.code }); d.friend.s.onboarded = false; await settleIn(d.friend); assert.equal(await joined(d.host), 0); d.friend.s.onboarded = true; await push(d.friend); assert.equal(await joined(d.host), 1);
});
test('no self-invites, second invites, swaps, old accounts or made-up codes', async () => {
  const { host, friend, code } = await pair(), use = (p, k) => c.rpc(p.uid, 'use_referral', { p_code: k });
  assert.match((await use(host, code)).error, /new accounts/); const fresh = await player(), own = (await c.rpc(fresh.uid, 'my_referrals')).code; assert.match((await use(fresh, own)).error, /your own/); assert.match((await use(friend, 'NOPE2345')).error, /No invite/); assert.match((await use(friend, null)).error, /No invite/);
  const all = await Promise.all(Array.from({ length: 6 }, () => use(friend, code))); assert.equal(all.filter(r => r.ok).length, 1); const other = await pair(); assert.match((await use(friend, other.code)).error, /already/);
  const older = await player(), newer = await player(), theirs = (await c.rpc(newer.uid, 'my_referrals')).code; assert.match((await use(older, theirs)).error, /after you/);
  const crowd = await pair(); for (let i = 0; i < 10; i++) assert.ok((await use(await player(), crowd.code)).ok); assert.match((await use(await player(), crowd.code)).error, /tomorrow/);
});
test('rewards need the friends, are claimed once, and cannot be worn or named without a claim', async () => {
  const { host } = await pair(), claim = k => c.rpc(host.uid, 'claim_referral', { p_n: k }), make = async k => { for (let i = 0; i < k; i++) { const f = await player(); await c.db.query('insert into public.referrals (friend, inviter, qualified_at) values ($1, $2, now())', [f.uid, host.uid]); } };
  assert.match((await claim(1)).error, /Not enough/); assert.match((await claim(2)).error, /no such/);
  const lie = clone(host.s); Object.assign(lie.equipped, { pet: 'friend-dragon', aura: 'friend-aura' }); lie.titles.push('referral-25'); lie.title = 'referral-25'; lie.referral = { claimed: [1, 3, 5, 10, 25], welcome: true }; lie.coins += 100; await push(host, lie);
  assert.equal(host.r.state.equipped.pet, null); assert.equal(host.r.state.equipped.aura, null); assert.deepEqual(host.r.state.referral, { claimed: [], welcome: false }); assert.ok(!host.r.state.titles.includes('referral-25')); assert.equal(host.r.state.title, null); assert.ok(host.s.coins < 100);
  await make(3); const all = await Promise.all(Array.from({ length: 6 }, () => claim(1))); assert.equal(all.filter(r => r.item === 'friend-dragon').length, 1); assert.equal(all.filter(r => /already/.test(r.error ?? '')).length, 5); assert.equal((await claim(3)).item, 'friend-cape'); assert.match((await claim(5)).error, /Not enough/);
  host.r = await c.rpc(host.uid, 'my_account'); host.s = validate(host.r.state); assert.deepEqual(host.s.referral.claimed, [1, 3]); host.s.equipped.pet = 'friend-dragon'; host.s.equipped.back = 'friend-wings'; await push(host); assert.equal(host.r.state.equipped.pet, 'friend-dragon'); assert.equal(host.r.state.equipped.back, null);
  assert.match((await c.rpc(host.uid, 'purchase_item', { p_item: 'friend-aura' })).error, /earned/); assert.equal((await c.db.query('select count(*)::int as n from public.referral_rewards')).rows[0].n, REFERRALS.length);
});
test('invites give away nobody: counts only, and no table can be read or written from outside', async () => {
  const { host, friend, code } = await pair(); await c.rpc(friend.uid, 'use_referral', { p_code: code }); const text = JSON.stringify(await c.rpc(host.uid, 'my_referrals')); assert.ok(!text.includes(friend.uid) && !text.includes('@') && !/hero\./.test(text));
  for (const t of ['referral_codes', 'referrals', 'referral_deeds', 'referral_claims', 'referral_rewards', 'referral_rules', 'boost_rules', 'admins', 'feedback', 'feedback_shots']) { await denied(c.as(host.uid, `select * from public.${t}`)); await denied(c.as(null, `select * from public.${t}`)); }
  await denied(c.as(host.uid, 'insert into public.referral_claims values (auth.uid(), 25, now())')); await denied(c.as(host.uid, 'insert into public.admins values (auth.uid())')); for (const f of ['my_referrals', 'use_referral', 'claim_referral', 'review_feedback']) await denied(c.rpc(null, f, f === 'use_referral' ? { p_code: code } : f === 'claim_referral' ? { p_n: 1 } : {}));
});

// ---- feedback
const send = (p, x = {}) => c.rpc(p.uid, 'send_feedback', { p_kind: 'bug', p_body: 'The hat is wrong', p_version: 'test', p_device: 'iPhone, Safari, small screen', p_screen: 'Shop', p_shots: ['data:image/jpeg;base64,AAAA'], ...x });
test('testers can send feedback, and only an admin can read it', async () => {
  const p = await player(), boss = await player(); assert.deepEqual(await send(p), { ok: true });
  for (const [f, a] of [['review_feedback', {}], ['feedback_images', { p_id: 1 }], ['mark_feedback', { p_id: 1, p_status: 'done' }]]) await denied(c.rpc(p.uid, f, a)); assert.equal((await c.rpc(p.uid, 'my_account')).admin, false);
  await c.db.query('insert into public.admins values ($1)', [boss.uid]); assert.equal((await c.rpc(boss.uid, 'my_account')).admin, true); const r = await c.rpc(boss.uid, 'review_feedback'), f = r.list[0];
  assert.deepEqual(Object.keys(f).sort(), ['body', 'device', 'from', 'id', 'kind', 'screen', 'shots', 'status', 't', 'version']); assert.ok(!JSON.stringify(r).includes('@')); assert.equal(f.shots, 1); assert.deepEqual(await c.rpc(boss.uid, 'feedback_images', { p_id: f.id }), ['data:image/jpeg;base64,AAAA']);
  await c.rpc(boss.uid, 'mark_feedback', { p_id: f.id, p_status: 'done' }); assert.equal((await c.rpc(boss.uid, 'review_feedback', { p_status: 'new' })).list.length, 0); assert.equal((await c.rpc(boss.uid, 'review_feedback', { p_status: 'done' })).counts.done, 1);
});
test('odd feedback is refused and nobody can flood it', async () => {
  const p = await player(); for (const x of [{ p_kind: 'spam' }, { p_kind: null }, { p_body: ' ' }, { p_body: 'x'.repeat(2001) }, { p_shots: ['javascript:alert(1)'] }, { p_shots: ['data:image/svg+xml;base64,AAAA'] }, { p_shots: ['data:image/png;base64,AAAA"onerror='] }, { p_shots: Array(3).fill('data:image/png;base64,AAAA') }, { p_shots: ['data:image/png;base64,' + 'A'.repeat(700000)] }]) assert.ok((await send(p, x)).error, JSON.stringify(x).slice(0, 60));
  for (let i = 0; i < 10; i++) assert.ok((await send(p, { p_shots: [] })).ok); assert.match((await send(p)).error, /tomorrow/);
});
test('friends receive the colors of what is worn and no others', async () => {
  const a = await player(), b = await player(); await c.rpc(a.uid, 'friend_request', { p_user: b.uid }); await c.rpc(b.uid, 'friend_respond', { p_user: a.uid, p_accept: true });
  a.s.colors = { 'shirt-linen': ['#d83a40', null, null], 'hat-wizard': ['#111111'] }; a.s.look.horns = 'ram'; a.s.colors['horns-ram'] = ['#1c7c56']; await push(a); const seen = (await c.rpc(b.uid, 'fellowship')).friends[0]; assert.deepEqual(Object.keys(seen.colors).sort(), ['horns-ram', 'shirt-linen']);
});
