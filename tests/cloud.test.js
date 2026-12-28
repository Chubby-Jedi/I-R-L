// The database rules, checked on a real Postgres. See cloud-server.mjs for what it needs.
//   PGURL=postgres://postgres@127.0.0.1:5432/postgres node --test tests/cloud.test.js
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startCloud } from './cloud-server.mjs';
import { newSave, validate } from '../js/core/save.js';
import { complete, everyActivity, findActivity, levelOf, buy, equip } from '../js/core/game.js';
import { claim } from '../js/core/journey.js';
import { merge } from '../js/cloud/merge.js';
import { JOURNEYS } from '../js/data/journeys.js';
import { COSMETICS } from '../js/data/cosmetics.js';
import { dayKey } from '../js/core/time.js';

let c, n = 0; const DAY = 864e5, J = JOURNEYS[0].id, clone = structuredClone;
before(async () => { c = await startCloud(); }); after(() => c?.stop());
const player = async (s = newSave()) => { const uid = await c.user('p' + n++); const r = await c.rpc(uid, 'create_save', { p_state: s, p_timezone: 'America/New_York' }); return { uid, r }; };
// Real play over several days, by the real rules.
function played(days = 12, spend = true) {
  const now = Date.now(), s = newSave(now - days * DAY); s.onboarded = true; s.name = 'Rhea'; let k = 0;
  for (let d = days; d > 0; d--) { const t = now - d * DAY; for (const a of everyActivity(s).filter(a => a.schedule === 'daily' && !a.private).slice(0, 14)) complete(s, a, t + ++k * 1000, { shared: k % 2 === 0 }); claim(s, t); }
  if (spend) for (const x of COSMETICS.filter(x => x.price > 0 && x.price < 60).slice(0, 3)) buy(s, x.id, now);
  return s;
}
const denied = p => assert.rejects(p, e => e.code === '42501');

test('moving local progress keeps every coin, item, deed and reward, once', async () => {
  const s = played(), { uid, r } = await player(s), got = validate(r.state);
  for (const k of ['coins', 'xp', 'spent']) assert.equal(got[k], s[k], k); assert.deepEqual(got.catXp, s.catXp); assert.equal(got.history.length, s.history.length);
  assert.deepEqual([...got.purchased].sort(), [...s.purchased].sort()); assert.equal(got.journeys[J].length, s.journeys[J].length); assert.deepEqual(got.journeys[J].map(x => x.day), s.journeys[J].map(x => x.day)); assert.deepEqual(got.titles, s.titles);
  const again = await c.rpc(uid, 'create_save', { p_state: { ...s, coins: 9e6 } }); assert.equal(again.exists, true); assert.equal(again.state.coins, s.coins, 'a second move changes nothing');
});
test('made-up balances, items and rewards are not believed', async () => {
  const s = { ...played(3), coins: 1e6, xp: 1e6 }, { uid, r } = await player(s); assert.ok(r.state.coins < 3000 && r.state.xp < 3000, `${r.state.coins} coins`);
  const lie = { ...clone(r.state), coins: 1e6, xp: 1e6, spent: 0, purchased: COSMETICS.filter(x => x.price).map(x => x.id), journeys: { [J]: JOURNEYS[0].items.map((_, i) => ({ day: `2020-01-${String(i + 1).padStart(2, '0')}`, t: 1 })) } };
  const p = await c.rpc(uid, 'push_save', { p_state: lie, p_base: r.revision }); assert.ok(p.state.coins <= r.state.coins + 700); assert.equal(p.state.purchased.length, r.state.purchased.length); assert.equal(p.state.journeys[J].length, r.state.journeys[J].length);
});
test('two devices cannot claim the same login reward', async () => {
  const { uid } = await player(), all = await Promise.all(Array.from({ length: 10 }, () => c.rpc(uid, 'claim_journey'))); assert.equal(all.filter(x => x.day).length, 1); assert.match(all.find(x => x.error).error, /claimed today/);
  assert.equal((await c.as(uid, 'select * from public.journey_claims')).length, 1);
  await denied(c.as(uid, `insert into public.journey_claims values (auth.uid(), '${J}', 2, current_date + 1, now())`));
});
test('missed days cost nothing, day 30 finishes, and nothing repeats', async () => {
  const { uid } = await player(); let last;
  for (let i = 0; i < 30; i++) { last = await c.rpc(uid, 'claim_journey'); assert.equal(last.day, i + 1); await c.db.query('update public.journey_claims set day = day - 1000 where user_id = $1', [uid]); await c.db.query('update public.journey_claims set day = day + 997 where user_id = $1', [uid]); }
  assert.equal(last.complete, true); assert.match((await c.rpc(uid, 'claim_journey')).error, /every reward/); assert.equal((await c.rpc(uid, 'my_account')).state.journeys[J].length, 30);
});
test('hopping time zones does not open a second day', async () => {
  const { uid } = await player(); await c.rpc(uid, 'claim_journey'); const before = await c.rpc(uid, 'my_account'); await c.rpc(uid, 'my_account', { p_timezone: 'Pacific/Kiritimati' }); const after = await c.rpc(uid, 'my_account'); assert.equal(after.timezone, before.timezone); assert.ok((await c.rpc(uid, 'claim_journey')).error);
  await c.db.query(`update public.profiles set timezone_set_at = now() - interval '2 days' where user_id = $1`, [uid]); assert.equal((await c.rpc(uid, 'my_account', { p_timezone: 'Asia/Tokyo' })).timezone, 'Asia/Tokyo'); assert.equal((await c.rpc(uid, 'my_account', { p_timezone: 'Nowhere/Land' })).timezone, 'Asia/Tokyo');
});
test('one purchase charges once, at the server price, with the level rule', async () => {
  const { uid, r } = await player(played(12, false)), item = COSMETICS.find(x => x.price > 20 && x.price < 60 && x.level === 1 && !x.pieces), all = await Promise.all(Array.from({ length: 8 }, () => c.rpc(uid, 'purchase_item', { p_item: item.id })));
  assert.equal(all.filter(x => x.item).length, 1); const now = await c.rpc(uid, 'my_account'); assert.equal(now.state.coins, r.state.coins - item.price); assert.equal(now.state.spent, item.price);
  const poor = await player(); assert.match((await c.rpc(poor.uid, 'purchase_item', { p_item: item.id })).error, /more coins/); const high = COSMETICS.find(x => x.price && x.level > 1); assert.match((await c.rpc(poor.uid, 'purchase_item', { p_item: high.id })).error, /Reach level/); assert.match((await c.rpc(uid, 'purchase_item', { p_item: COSMETICS.find(x => x.reward).id })).error, /earned/);
});
test('a set charges only for the pieces that are missing', async () => {
  const s = played(40, false), { uid, r } = await player(s), set = COSMETICS.find(x => x.pieces), piece = COSMETICS.find(x => x.id === set.pieces[0]);
  await c.rpc(uid, 'purchase_item', { p_item: piece.id }); const got = await c.rpc(uid, 'purchase_item', { p_item: set.id }); assert.equal(got.item, set.id, got.error); assert.equal(got.state.coins, r.state.coins - set.price); assert.match((await c.rpc(uid, 'purchase_item', { p_item: set.pieces[1] })).error, /already/);
});
test('an older device cannot overwrite newer progress', async () => {
  const { uid, r } = await player(played(4)), a = clone(r.state), b = clone(r.state); a.name = 'First'; b.name = 'Second';
  const one = await c.rpc(uid, 'push_save', { p_state: a, p_base: r.revision }), two = await c.rpc(uid, 'push_save', { p_state: b, p_base: r.revision }); assert.equal(one.state.name, 'First'); assert.equal(two.conflict, true); assert.equal(two.state.name, 'First'); assert.equal((await c.as(uid, 'select revision from public.saves')).length, 1);
});
test('joining two devices keeps both and pays a daily once', async () => {
  const base = validate(played(4)), now = Date.now(), daily = everyActivity(base).filter(a => a.schedule === 'daily' && !a.private && a.effort !== 'grand').slice(20, 23), a = clone(base), b = clone(base);
  complete(a, daily[0], now - 5000); complete(a, daily[1], now - 4000); complete(b, daily[0], now - 3000); complete(b, daily[2], now - 2000); a.look = { ...a.look, skin: '#8f5736' }; equip(b, 'shirt', 'shirt-stripe');
  const m = merge(base, b, a), fresh = m.history.slice(base.history.length); assert.deepEqual(fresh.map(e => e.aid).sort(), daily.map(x => x.id).sort()); assert.equal(m.xp - base.xp, fresh.reduce((t, e) => t + e.xp, 0)); assert.equal(m.look.skin, '#8f5736'); assert.equal(m.equipped.shirt, b.equipped.shirt);
  assert.deepEqual(merge(base, base, a).history, validate(a).history); const same = merge(a, b, a); assert.ok(same.coins >= 0);
  const { uid, r } = await player(base), p = await c.rpc(uid, 'push_save', { p_state: m, p_base: r.revision }); assert.equal(p.state.coins, m.coins, 'the server agrees with the total');
});
test('an undone deed stays undone after a merge', () => {
  const base = validate(played(2)), mine = clone(base), e = mine.history.pop(); mine.coins -= e.coins + e.bonus; const m = merge(base, mine, base); assert.equal(m.history.length, base.history.length - 1); assert.equal(m.coins, mine.coins);
});
test('players cannot read or change each other, and guests can do nothing', async () => {
  const a = await player(played(3)), b = await player();
  for (const t of ['saves', 'profiles', 'purchases', 'journey_claims']) assert.ok((await c.as(b.uid, `select user_id from public.${t}`)).every(x => x.user_id === b.uid), t);
  assert.equal((await c.as(b.uid, 'select * from public.saves where user_id = $1', [a.uid])).length, 0);
  for (const q of [`update public.saves set state = state`, `delete from public.saves`, `update public.profiles set username = 'x'`, `insert into public.friendships values ('${b.uid}', '${a.uid}', true)`, `insert into public.purchases values ('${b.uid}', 'hat-wizard', 0)`, `select * from public.save_backups`, `select * from auth.users`, `select irl.card('${a.uid}', true, '${b.uid}')`]) await denied(c.as(b.uid, q));
  for (const q of ['select * from public.saves', 'select public.my_account()', 'select public.fellowship()', 'select public.claim_journey()', `select public.find_player('hero')`]) await denied(c.as(null, q));
  for (const { relname, relrowsecurity } of (await c.db.query(`select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'`)).rows) assert.ok(relrowsecurity, relname + ' has row-level security');
});
test('friends see only what was shared, never typed names, amounts or emails', async () => {
  const s = played(3); s.privacy.stats = false; s.privacy.share.home = true;
  complete(s, { id: 'custom-x', cat: 'home', name: 'Paid Dr Example 450 dollars', effort: 'easy', schedule: 'repeat', cooldown: 60, max: 3 }, Date.now() - 2000, { shared: true });
  const med = findActivity(s, 'vitamins'); complete(s, med, Date.now() - 1000, { shared: false });
  const a = await player(s), b = await player(), x = await player(); await c.rpc(a.uid, 'set_username', { p_username: 'Rhea.Test' });
  assert.match((await c.rpc(b.uid, 'set_username', { p_username: 'rhea.test' })).error, /taken/); assert.ok((await c.rpc(b.uid, 'set_username', { p_username: 'a@b.com' })).error);
  const [found] = await c.rpc(b.uid, 'find_player', { p_username: '@rhea' }); assert.equal(found.id, a.uid); assert.deepEqual(found.events, []); assert.equal(found.stats, null); assert.deepEqual(found.achievements, []);
  await c.rpc(b.uid, 'friend_request', { p_user: a.uid }); assert.equal((await c.rpc(b.uid, 'fellowship')).friends.length, 0); await c.rpc(b.uid, 'friend_respond', { p_user: a.uid, p_accept: true }); assert.equal((await c.rpc(b.uid, 'fellowship')).friends.length, 0, 'you cannot accept your own request');
  assert.equal((await c.rpc(a.uid, 'fellowship')).incoming.length, 1); await c.rpc(a.uid, 'friend_respond', { p_user: b.uid, p_accept: true });
  const f = (await c.rpc(b.uid, 'fellowship')).friends[0], text = JSON.stringify(f); assert.ok(f.events.length > 1); assert.equal(f.stats, null); assert.ok(!/example|dollars|medicine|vitamin|timezone/i.test(text), text.slice(0, 300)); assert.equal(f.events[0].name, null); assert.equal(f.coins, undefined);
  const e = f.events[1].id; await c.rpc(b.uid, 'react', { p_owner: a.uid, p_event: e, p_kind: 'cheers' }); assert.deepEqual((await c.rpc(b.uid, 'fellowship')).friends[0].events[1].reactions, { cheers: { count: 1, mine: true } });
  await c.rpc(x.uid, 'react', { p_owner: a.uid, p_event: e, p_kind: 'cheers' }); assert.equal((await c.rpc(b.uid, 'fellowship')).friends[0].events[1].reactions.cheers.count, 1, 'strangers cannot react');
  await c.rpc(a.uid, 'player_block', { p_user: b.uid }); assert.equal((await c.rpc(b.uid, 'fellowship')).friends.length, 0); assert.equal((await c.rpc(b.uid, 'find_player', { p_username: 'rhea' })).length, 0); await c.rpc(b.uid, 'friend_request', { p_user: a.uid }); assert.equal((await c.rpc(a.uid, 'fellowship')).incoming.length, 0);
});
test('the server knows every price and the levels match the game', async () => {
  const items = (await c.db.query('select * from public.items')).rows; assert.equal(items.length, COSMETICS.length); for (const x of COSMETICS) assert.equal(items.find(i => i.id === x.id).price, x.price, x.id);
  for (const xp of [0, 29, 30, 74, 75, 500, 9999]) assert.equal((await c.db.query('select irl.level($1) as l', [xp])).rows[0].l, levelOf(xp).level); assert.equal(dayKey(0).length, 10);
});
