// The database rules, checked on a real Postgres. See cloud-server.mjs for what it needs.
//   PGURL=postgres://postgres@127.0.0.1:5432/postgres node --test tests/cloud.test.js
import { GOODS } from '../js/data/goods.js';
import { test as check, after } from 'node:test';
import assert from 'node:assert/strict';
import { startCloud } from './cloud-server.mjs';
import { newSave, validate } from '../js/core/save.js';
import { complete, everyActivity, findActivity, levelOf, buy, equip } from '../js/core/game.js';
import { claim } from '../js/core/journey.js';
import { merge } from '../js/cloud/merge.js';
import { JOURNEYS } from '../js/data/journeys.js';
import { COSMETICS } from '../js/data/cosmetics.js';
import { dayKey } from '../js/core/time.js';
import { sameAs, PHRASES } from '../js/core/match.js';
import { ALIASES } from '../js/data/aliases.js';
import { CATALOG, RETIRED } from '../js/data/catalog.js';
import { PATHS } from '../js/data/paths.js';
import { currentTier } from '../js/core/tiers.js';
import { questBoard } from '../js/core/quests.js';
import { readFileSync } from 'node:fs';

let c, n = 0; const DAY = 864e5, J = JOURNEYS[0].id, clone = structuredClone;
// With no database at hand these tests say so and step aside. If PGURL is set, a missing database is a failure.
const missing = await startCloud().then(x => { c = x; return false; }, e => { if (process.env.PGURL || !['MODULE_NOT_FOUND', 'ECONNREFUSED'].includes(e.code)) throw e; return e.code === 'ECONNREFUSED' ? 'no test database: see "Test" in README.md' : 'the pg package is missing: run npm install'; });
const test = (name, fn) => check(name, { skip: missing }, fn);
after(() => c?.stop());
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
  const items = (await c.db.query('select * from public.items')).rows; const all = [...COSMETICS, ...Object.values(GOODS)]; assert.equal(items.length, all.length); for (const x of all) assert.equal(items.find(i => i.id === x.id).price, x.price, x.id);
  for (const xp of [0, 29, 30, 74, 75, 500, 9999]) assert.equal((await c.db.query('select irl.level($1) as l', [xp])).rows[0].l, levelOf(xp).level); assert.equal(dayKey(0).length, 10);
});
test('the server recognizes the same deed in other words exactly as the game does', async () => {
  const said = ['post office', 'Post-office!', 'mailed some packages', 'post office with mom before work', 'went running', 'called my mom about dinner', 'Washed the dishes', 'taught the parrot to swear', 'morning walk today', 'café visit', 'swam laps', 'push-ups', 'read', 'walked the dog again', '!!!', 'cleaned up the kitchen', ...PHRASES.slice(0, 120).map(p => p.words.join(' ')), ...CATALOG.slice(0, 80).map(a => a.name), ...ALIASES.map(a => a[1])];
  const { rows } = await c.db.query('select x as said, irl.same_as(x) as id from unnest($1::text[]) x', [said]); assert.deepEqual(rows.map(r => [r.said, r.id]), said.map(x => [x, sameAs(x)]));
});
test('a deed logged twice in other words pays once, even from a changed browser, and old earnings stay', async () => {
  const now = Date.now(), base = newSave(now - 3 * DAY); base.onboarded = true;
  const deed = (id, aid, name, t, cat = 'work') => ({ id, aid, name, cat, effort: 'moderate', t, day: dayKey(t), week: dayKey(t), coins: 10, xp: 10, bonus: 0, ach: [], goals: [], titles: [], shared: false });
  const pay = (s, ...list) => { for (const e of list) { s.history.push(e); s.coins += e.coins; s.xp += e.xp; s.catXp[e.cat] += e.xp; } return s; };
  pay(base, deed('old1', 'work-post-office', 'Go to the post office', now - 2 * DAY), deed('old2', 'free-abc', 'post office', now - 2 * DAY + 60000)); // from before this rule
  const { uid, r } = await player(base); assert.equal(r.state.coins, 20, 'nothing already earned is taken');
  const next = pay(clone(r.state), deed('new1', 'work-post-office', 'Go to the post office', now - 5000), deed('new2', 'free-abc', 'post office', now - 4000), deed('new3', 'free-xyz', 'fixed the time machine', now - 3000), deed('new4', 'custom-1', 'Mailed a package', now - 2000));
  const p = await c.rpc(uid, 'push_save', { p_state: next, p_base: r.revision }); assert.equal(p.state.coins, 40); assert.equal(p.state.xp, 40); assert.equal(p.state.catXp.work, 40);
  assert.deepEqual(p.state.history.map(e => [e.id, e.coins]), [['old1', 10], ['old2', 10], ['new1', 10], ['new2', 0], ['new3', 10], ['new4', 0]], 'the extra ones are kept as records');
  const again = await c.rpc(uid, 'push_save', { p_state: p.state, p_base: p.revision }); assert.equal(again.state.coins, 40, 'and judging twice changes nothing');
});
test('honest play over many days is never refused', async () => {
  const s = newSave(Date.now() - 20 * DAY); s.onboarded = true; const { uid, r } = await player(s), mine = validate(r.state); let k = 0;
  for (let d = 12; d >= 0; d--) for (let h = 0; h < 5; h++) for (const a of everyActivity(mine).filter(a => a.effort !== 'grand').slice(k % 60, k % 60 + 6)) { complete(mine, a, Date.now() - d * DAY - (5 - h) * 36e5 + ++k * 100, { again: true }); }
  const p = await c.rpc(uid, 'push_save', { p_state: mine, p_base: r.revision }); assert.equal(p.state.coins, mine.coins); assert.equal(p.state.xp, mine.xp); assert.deepEqual(p.state.history.map(e => e.coins), mine.history.map(e => e.coins));
});
test('milestones reach friends only when a player turns them on, and never reveal a private category', async () => {
  const s = played(3); s.catXp.finance = 139; s.catXp.home = 139; const now = Date.now(); complete(s, 'spending', now - 9000); complete(s, 'home-bulb', now - 8000); assert.ok(s.titles.includes('finance-lv5') && s.titles.includes('home-lv5'));
  const a = await player(s), b = await player(); await c.rpc(b.uid, 'friend_request', { p_user: a.uid }); await c.rpc(a.uid, 'friend_respond', { p_user: b.uid, p_accept: true });
  const news = async () => (await c.rpc(b.uid, 'fellowship')).friends[0].events.filter(e => e.kind !== 'activity').map(e => e.ref); assert.deepEqual(await news(), []);
  const on = clone(a.r.state); on.privacy.milestones = true; await c.rpc(a.uid, 'push_save', { p_state: on, p_base: a.r.revision }); const seen = await news(); assert.ok(seen.includes('home-lv5')); assert.ok(!seen.some(x => /finance|self/.test(x)), seen.join());
  const e = (await c.rpc(b.uid, 'fellowship')).friends[0].events.find(e => e.kind === 'title'); await c.rpc(b.uid, 'react', { p_owner: a.uid, p_event: e.id, p_kind: 'cheers' }); assert.equal((await c.rpc(b.uid, 'fellowship')).friends[0].events.find(x => x.id === e.id).reactions.cheers.count, 1);
  assert.deepEqual((await c.rpc(b.uid, 'find_player', { p_username: a.r.username }))[0].events, []);
});
// ---- realistic frequency and tiers
const climb = (s, days, now = Date.now()) => { for (let d = days; d > 0; d--) for (const [i, p] of PATHS.slice(0, 20).entries()) { const t = currentTier(s, p); if (t && (d + i) % 3) complete(s, t.logs, now - d * DAY + i * 1000, { again: true, on: [p.id] }); } return s; };
test('every schedule pays on the server exactly as in the game, over half a year', async () => {
  const start = Date.now() - 190 * DAY, s = newSave(start); s.onboarded = true; const { uid, r } = await player(s), mine = validate(r.state), pool = [...everyActivity(mine), ...RETIRED].filter(a => a.effort !== 'grand'); let k = 0;
  for (let d = 185; d > 0; d--) for (let i = 0; i < 6; i++) complete(mine, pool[(d * 5 + i * 37 + ++k % 4) % 90 * 6 % pool.length], Date.now() - d * DAY + i * 6e5, { again: true });
  assert.ok(mine.history.some(e => !e.coins) && mine.history.filter(e => e.coins).length > 300); const p = await c.rpc(uid, 'push_save', { p_state: mine, p_base: r.revision });
  const off = p.state.history.map((e, i) => [e.aid, e.day, e.coins, mine.history[i].coins]).filter(x => x[2] !== x[3]); assert.deepEqual(off, []); assert.deepEqual([p.state.coins, p.state.xp, p.state.catXp], [mine.coins, mine.xp, mine.catXp]);
});
test('tier prizes are paid once by the server, and made-up tiers are not', async () => {
  const s = climb(Object.assign(newSave(Date.now() - 40 * DAY), { onboarded: true }), 30); assert.ok(Object.keys(s.tiers).length > 20); const { uid, r } = await player(s); assert.deepEqual([r.state.coins, r.state.xp, r.state.catXp, r.state.tiers], [s.coins, s.xp, s.catXp, s.tiers]);
  const next = climb(validate(clone(r.state)), 1), p = await c.rpc(uid, 'push_save', { p_state: next, p_base: r.revision }); assert.deepEqual([p.state.coins, p.state.xp], [next.coins, next.xp]); assert.deepEqual(validate(p.state), next);
  const t = Object.fromEntries(PATHS.flatMap(x => x.tiers).map(x => [x.key, 5])), fresh = await player(), lie = await c.rpc(fresh.uid, 'push_save', { p_state: { ...clone(fresh.r.state), tiers: t, coins: 8200, xp: 8200 }, p_base: fresh.r.revision }); assert.deepEqual([lie.state.coins, lie.state.xp], [0, 0]);
  for (const q of ['update public.tier_prizes set prize = 9', 'delete from public.tier_prizes']) await denied(c.as(uid, q)); assert.equal((await c.db.query('select sum(prize)::int as n from public.tier_prizes')).rows[0].n, PATHS.flatMap(x => x.tiers).reduce((a, x) => a + x.prize, 0));
});
test('playing the quests and paths on Home for 100 days agrees with the server to the coin', async () => {
  const s = Object.assign(newSave(Date.now() - 101 * DAY), { onboarded: true, interests: ['fun', 'home'] }); let { uid, r } = await player(s), mine = validate(r.state), base = r.revision;
  for (let d = 100; d > 0; d--) { const t = Date.now() - d * DAY, b = questBoard(mine, t); [...b.daily, ...(d % 3 ? [] : [...b.weekly, ...b.monthly])].forEach((x, i) => complete(mine, x.a, t + i * 1000)); for (const x of b.paths) { const w = currentTier(mine, x.p); if (w) complete(mine, w.logs, t + 9000, { again: true, on: [x.p.id] }); }
    if (d % 10 === 1) { const p = await c.rpc(uid, 'push_save', { p_state: mine, p_base: base }); assert.deepEqual([p.state.coins, p.state.xp], [mine.coins, mine.xp], `${d} days ago`); mine = validate(p.state); base = p.revision; } }
  assert.ok(mine.history.flatMap(e => e.goals).some(g => g.startsWith('m-')) && Object.keys(mine.tiers).length > 30);
});
test('an account from the release before moves up with everything, and a stale tab cannot push it back', async () => {
  const old = JSON.parse(readFileSync(new URL('fixtures/save-v2.json', import.meta.url), 'utf8')), uid = await c.user('p' + n++), r = await c.rpc(uid, 'create_save', { p_state: old, p_timezone: 'UTC' }); assert.equal(r.state.coins, old.coins);
  const up = validate(clone(r.state)); complete(up, 'video-game', Date.now()); const p = await c.rpc(uid, 'push_save', { p_state: up, p_base: r.revision }); assert.deepEqual([p.state.version, p.state.coins, p.state.xp, p.state.history.length], [3, up.coins, up.xp, old.history.length + 1]); assert.ok(p.state.catXp.fun > 0);
  await assert.rejects(c.rpc(uid, 'push_save', { p_state: r.state, p_base: p.revision }), /Reload the page/); assert.equal((await c.rpc(uid, 'my_account')).state.catXp.fun, p.state.catXp.fun);
});
test('a tier reaches friends only from a category that is shared', async () => {
  const s = Object.assign(newSave(Date.now() - 20 * DAY), { onboarded: true }); s.privacy.milestones = true; const walk = PATHS.find(p => p.cat === 'home'), money = PATHS.find(p => p.cat === 'finance'); for (let d = 12; d > 0; d--) for (const p of [walk, money]) if (currentTier(s, p)) complete(s, currentTier(s, p).logs, Date.now() - d * DAY, { again: true, on: [p.id] });
  const a = await player(s), b = await player(); await c.rpc(b.uid, 'friend_request', { p_user: a.uid }); await c.rpc(a.uid, 'friend_respond', { p_user: b.uid, p_accept: true }); const refs = (await c.rpc(b.uid, 'fellowship')).friends[0].events.filter(e => e.kind === 'tier').map(e => e.ref); assert.ok(refs.some(x => x.startsWith(walk.id + '.'))); assert.ok(!refs.some(x => x.startsWith(money.id + '.')), refs.join());
});
