// Fellowship challenges and the daily coin limits, on a real Postgres. Set up like cloud.test.js.
import { test as check, after } from 'node:test';
import assert from 'node:assert/strict';
import { startCloud } from './cloud-server.mjs';
import { newSave, validate } from '../js/core/save.js';
import { complete, findActivity, freeActivity, summarize } from '../js/core/game.js';
import { partOf, sumUp } from '../js/core/challenges.js';
import { CHALLENGES, TOGETHER } from '../js/data/challenges.js';
import { CATEGORIES } from '../js/data/activities.js';
import { dayKey, weekKey } from '../js/core/time.js';

let c, n = 0; const clone = structuredClone, DAY = 864e5;
const missing = await startCloud().then(x => { c = x; return false; }, e => { if (process.env.PGURL || !['MODULE_NOT_FOUND', 'ECONNREFUSED'].includes(e.code)) throw e; return 'no test database: see "Test" in README.md'; });
const test = (name, fn) => check(name, { skip: missing }, fn); after(() => c?.stop());
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone, denied = p => assert.rejects(p, e => e.code === '42501');
const player = async (name = 'Hero') => { const uid = await c.user('ch' + n++), r = await c.rpc(uid, 'create_save', { p_state: Object.assign(newSave(), { onboarded: true, name }), p_timezone: zone }); return { uid, r, s: validate(r.state) }; };
const push = async (p, s = p.s) => { const r = await c.rpc(p.uid, 'push_save', { p_state: s, p_base: p.r.revision }); assert.ok(!r.conflict); p.r = r; p.s = validate(r.state); return r; };
const friends = async (...list) => { for (const a of list) for (const b of list) if (a !== b) { await c.rpc(a.uid, 'friend_request', { p_user: b.uid }); await c.rpc(b.uid, 'friend_respond', { p_user: a.uid, p_accept: true }); } };
const mine = p => c.rpc(p.uid, 'my_challenges'), start = (p, kind, ...f) => c.rpc(p.uid, 'start_challenge', { p_kind: kind, p_friends: f.map(x => x.uid) }), answer = (p, id, yes) => c.rpc(p.uid, 'answer_challenge', { p_id: id, p_join: yes }), claim = (p, id) => c.rpc(p.uid, 'claim_challenge', { p_id: id });
const week = weekKey(Date.now()), today = dayKey(Date.now());
// Puts paid deeds straight into the stored save, so a test does not need a whole week. day: 0 is Monday.
let k = 0; const entry = (day, cat, more = {}) => { const d = new Date(week + 'T12:00'); d.setDate(d.getDate() + day); return { id: 'x' + k++, aid: 'secret-' + k, name: 'Secret thing ' + k, cat, effort: 'easy', t: +d, day: dayKey(+d), week, coins: 5, xp: 5, bonus: 0, ach: [], goals: [], titles: [], steps: [], tiers: [], ...more }; };
const put = async (p, list) => { await c.db.query("update public.saves set state = jsonb_set(state, '{history}', $2::jsonb) where user_id = $1", [p.uid, JSON.stringify(list)]); p.list = list; };

test('a last deed that does not fit under the daily limit pays only what is left, for every category, and a browser cannot claim more', async () => {
  for (const [cat, { dailyCoins }] of Object.entries(CATEGORIES)) {
    const p = await player(), now = Date.now(); let i = 0, last;
    while ((summarize(p.s).days.get(today)?.coins ?? 0) >= 0 && i < 30) { last = complete(p.s, freeActivity(p.s, `Thing ${'abcdefghijklmnopqrstuvwxyzABCD'[i]}q number`, cat, i % 3 ? 'easy' : 'moderate').activity, now - (30 - i) * 1000); i++; if (last.entry && !last.entry.coins) break; }
    const sum = s => s.history.filter(e => e.cat === cat).reduce((a, e) => a + e.coins, 0); assert.equal(sum(p.s), dailyCoins, cat); const want = [p.s.coins, p.s.xp]; await push(p); assert.deepEqual([p.s.coins, p.s.xp], want, cat + ' is not paid the same on the server'); assert.equal(sum(p.s), dailyCoins);
  }
  const p = await player(), now = Date.now(), lie = clone(p.s); for (let i = 0; i < 12; i++) lie.history.push({ ...entry(0, 'fun'), id: 'lie' + i, aid: 'free-lie' + i, name: 'Lie ' + 'abcdefghijkl'[i] + 'q', effort: 'moderate', coins: 15, xp: 15, day: today, week, t: now - i * 1000 });
  lie.coins = 180; lie.xp = 180; await push(p, lie); assert.ok(p.s.history.reduce((a, e) => a + e.coins, 0) <= CATEGORIES.fun.dailyCoins); assert.ok(p.s.coins <= CATEGORIES.fun.dailyCoins + 60, String(p.s.coins));
});
test('the server counts a part exactly as the game does, for every kind, with limits', async () => {
  const p = await player(), cats = Object.keys(CATEGORIES);
  const list = []; for (let d = 0; d < 7; d++) for (let i = 0; i < d + 1; i++) list.push(entry(d, cats[(d * 3 + i) % cats.length], i % 4 === 3 ? { coins: 0, xp: 0 } : {})); list.push({ ...entry(0, 'work'), week: '2020-01-06', day: '2020-01-06' }); await put(p, list);
  for (const { id, most } of CHALLENGES) for (const upTo of [0, 1, 2, 5, 12, list.length]) { await put(p, list.slice(0, upTo)); const { rows: [r] } = await c.db.query('select value, cats from irl.part($1, $2, $3)', [p.uid, id, week]), js = partOf(id, list.slice(0, upTo), week); assert.deepEqual([r.value, [...r.cats].sort()], [js.value, [...js.cats].sort()], `${id} ${upTo}`); assert.ok(r.value <= most); }
});
test('friends start, join, add up, finish and are rewarded once', async () => {
  const [a, b, x] = await Promise.all([player('Ada'), player('Bo'), player('Cy')]); await friends(a, b, x);
  let r = await start(a, 'gather', b, x); assert.equal(r.current.members.length, 3); assert.equal(r.current.target, 10); assert.equal(r.current.done, false, 'nobody finishes alone');
  assert.deepEqual((await mine(b)).invites.map(i => [i.kind, i.from]), [['gather', 'Ada']]); const id = r.current.id; await answer(b, id, true); await answer(x, id, false); r = await mine(a); assert.deepEqual([r.current.target, r.current.members.map(m => m.name)], [20, ['Ada', 'Bo']]); assert.deepEqual((await mine(x)).invites, []);
  await put(a, Array.from({ length: 40 }, (_, i) => entry(i % 7, 'work'))); r = await mine(b); assert.deepEqual(r.current.members.map(m => m.value).sort((p, q) => p - q), [0, 14], 'one hero cannot carry the group'); assert.match((await claim(a, id)).error, /not finished/);
  await put(b, [0, 1, 2].flatMap(d => [entry(d, 'finance'), entry(d, 'self')])); r = await mine(a); assert.deepEqual([r.current.total, r.current.done], [20, true]);
  const got = await claim(a, id); assert.equal(got.item, TOGETHER[0].id); assert.equal(got.state.fellowship.wins, 1); assert.match((await claim(a, id)).error, /already/); assert.equal((await claim(b, id)).wins, 1); assert.match((await claim(x, id)).error, /over/); assert.equal((await mine(a)).current.won, true);
  a.r = got; a.s = validate(got.state); a.s.equipped.neck = 'together-ring'; a.s.equipped.back = 'together-quilt'; await push(a); assert.equal(a.r.state.equipped.neck, 'together-ring'); assert.equal(a.r.state.equipped.back, null, 'not earned yet');
  a.s.fellowship = { wins: 50 }; a.s.equipped.held = 'together-lantern'; const lie = clone(a.s); await push(a, lie); assert.deepEqual([a.r.state.fellowship.wins, a.r.state.equipped.held], [1, null]);
});
test('the other kinds: every hero keeps a promise, and five different stats between them', async () => {
  const [a, b] = await Promise.all([player(), player()]); await friends(a, b); let id = (await start(a, 'promise', b)).current.id; await answer(b, id, true);
  await put(a, [0, 1, 2, 3, 4, 5].map(d => entry(d, 'work'))); await put(b, [0, 0, 1, 2].map(d => entry(d, 'home'))); let r = (await mine(a)).current; assert.deepEqual([r.total, r.target, r.done], [7, 8, false]); await put(b, [0, 1, 2, 3].map(d => entry(d, 'home'))); assert.equal((await mine(a)).current.done, true);
  await c.rpc(a.uid, 'leave_challenge', { p_id: id }); r = (await mine(b)).current; assert.equal(r.mine, true, 'the oldest member carries on'); assert.equal(r.done, false); await c.rpc(b.uid, 'leave_challenge', { p_id: id }); assert.equal((await c.db.query('select count(*)::int as n from public.challenges where id = $1', [id])).rows[0].n, 0);
  id = (await start(a, 'five', b)).current.id; await answer(b, id, true); await put(a, ['work', 'home', 'fun', 'self', 'finance'].map(x => entry(0, x))); await put(b, ['work', 'home'].map(x => entry(0, x))); r = (await mine(a)).current; assert.deepEqual([r.total, r.done], [3, false], 'three stats each at most'); await put(b, ['work', 'social', 'creative'].map(x => entry(0, x))); r = (await mine(a)).current; assert.deepEqual([r.total, r.done], [5, true]);
  const js = sumUp('five', [partOf('five', a.list, week), partOf('five', b.list, week)]); assert.deepEqual(js, { total: 5, target: 5, done: true });
});
test('nothing private leaves: no activity, category, note, email, or the name of a stranger', async () => {
  const [host, f, g, out] = await Promise.all([player('Hostess'), player('Fern'), player('Gale'), player('Outsider')]); await friends(host, f); await friends(host, g); const id = (await start(host, 'five', f, g)).current.id; await answer(f, id, true); await answer(g, id, true);
  await put(host, ['finance', 'self'].map(x => entry(0, x))); await put(g, [entry(0, 'finance')]);
  for (const p of [host, f, g]) { const t = JSON.stringify(await mine(p)); assert.ok(!/secret|finance|self|@|cats|xp|coins/i.test(t), t); assert.equal(Object.keys((await mine(p)).current.members[0]).sort().join(), 'id,joined,name,value,you'); }
  const seen = (await mine(f)).current.members; assert.ok(!JSON.stringify(seen).includes('Gale') && !JSON.stringify(seen).includes(g.uid), 'a friend of a friend has no name'); assert.equal(seen.length, 3);
  assert.equal((await mine(out)).current, null); assert.match((await answer(out, id, true)).error, /gone/); assert.match((await claim(out, id)).error, /over/);
  assert.match((await start(out, 'gather', host)).error, /at least one friend/, 'only accepted friends can be asked'); for (const t of ['challenges', 'challenge_members', 'challenge_wins', 'challenge_rules', 'challenge_rewards']) await denied(c.as(host.uid, `select * from public.${t}`));
  await denied(c.as(host.uid, "insert into public.challenge_wins values (auth.uid(), '2020-01-06', 'five', now())")); await denied(c.as(host.uid, `select irl.part('${g.uid}', 'five', '${week}')`));
  await c.rpc(f.uid, 'player_block', { p_user: host.uid }); assert.ok(!JSON.stringify(await mine(f)).includes('Hostess'));
});
test('one challenge a week, five heroes at most, and last week can still be claimed', async () => {
  const p = await Promise.all(Array.from({ length: 7 }, (_, i) => player('P' + i))); await friends(p[0], p[1]); await friends(p[2], p[1]); for (const x of p.slice(2)) await friends(p[0], x);
  await assert.rejects(start(p[0], 'gather', ...p.slice(1)), /five heroes/); assert.equal((await mine(p[0])).current, null, 'nothing half made'); const one = (await start(p[0], 'gather', p[1])).current.id, two = (await start(p[2], 'five', p[1])).current.id;
  assert.equal((await mine(p[1])).invites.length, 2); await answer(p[1], one, true); assert.match((await answer(p[1], two, true)).error, /already/); assert.match((await start(p[1], 'gather', p[0])).error, /already/); assert.equal((await start(p[0], 'gather', p[3])).current.members.length, 3, 'more friends can be asked later');
  await put(p[0], Array.from({ length: 14 }, (_, i) => entry(i % 7, 'work'))); await put(p[1], Array.from({ length: 14 }, (_, i) => entry(i % 7, 'home')));
  await c.db.query("update public.challenges set week = week - 7 where id = $1", [one]); await c.db.query("update public.challenge_members set week = week - 7 where challenge = $1", [one]); const before = new Date(week + 'T12:00'); before.setDate(before.getDate() - 7); const wk = dayKey(+before);
  for (const x of p.slice(0, 2)) await put(x, x.list.map(e => ({ ...e, week: wk }))); const r = await mine(p[0]); assert.equal(r.current, null); assert.equal(r.last.done, true); assert.equal((await claim(p[0], one)).wins, 1); assert.equal((await mine(p[0])).last, null);
  await c.db.query("update public.challenges set week = week - 7 where id = $1", [one]); assert.match((await claim(p[1], one)).error, /over/);
});
test('coins somebody was paid above a limit before it was exact are never taken back', async () => {
  const p = await player(), now = Date.now(), over = [15, 10, 10, 12].map((coins, i) => entry(0, 'fun', { id: 'old' + i, aid: 'free-old' + i, name: 'Old ' + 'abcd'[i] + 'q', effort: 'moderate', coins, xp: coins, day: today, week, t: now - 9e5 + i }));
  await c.db.query("update public.saves set state = state || jsonb_build_object('history', $2::jsonb, 'coins', 47, 'xp', 47, 'catXp', (state -> 'catXp') || '{\"fun\":47}') where user_id = $1", [p.uid, JSON.stringify(over)]);
  p.r = await c.rpc(p.uid, 'my_account'); p.s = validate(p.r.state); assert.equal(p.s.coins, 47); const r = complete(p.s, 'dishes', now); assert.ok(r.ok); const want = p.s.coins; await push(p); assert.equal(p.s.coins, want); assert.equal(p.s.history.filter(e => e.cat === 'fun').reduce((a, e) => a + e.coins, 0), 47);
  const more = complete(p.s, freeActivity(p.s, 'Another thing q', 'fun', 'easy').activity, now); assert.equal(more.entry?.coins ?? 0, 0, 'and nothing more is paid today');
});
