// The database rules for edited, renamed and deleted tasks, on a real Postgres. Set up like cloud.test.js.
import { test as check, after } from 'node:test';
import assert from 'node:assert/strict';
import { startCloud } from './cloud-server.mjs';
import { newSave, validate, cleanActivity } from '../js/core/save.js';
import { complete, findActivity, freeActivity } from '../js/core/game.js';
import { deleteActivity, saveActivity } from '../js/core/custom.js';
import { setPlan } from '../js/core/quests.js';

let c, n = 0;
const missing = await startCloud().then(x => { c = x; return false; }, e => { if (process.env.PGURL || !['MODULE_NOT_FOUND', 'ECONNREFUSED'].includes(e.code)) throw e; return 'no test database: see "Test" in README.md'; });
const test = (name, fn) => check(name, { skip: missing }, fn); after(() => c?.stop());
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const player = async s => { const uid = await c.user('t' + n++), r = await c.rpc(uid, 'create_save', { p_state: s, p_timezone: zone }); return { uid, r, s: validate(r.state) }; };
const push = async (p, s = p.s) => { const r = await c.rpc(p.uid, 'push_save', { p_state: s, p_base: p.r.revision }); assert.ok(!r.conflict); p.r = r; p.s = validate(r.state); return p.s; };
const own = (s, name, x) => { const t = cleanActivity({ ...freeActivity(s, name, 'home', 'easy').activity, ...x }); saveActivity(s, t); return t.id; };
const edit = (s, id, x) => saveActivity(s, cleanActivity({ ...findActivity(s, id), ...x })), OPEN = { schedule: 'repeat', cooldown: 5, max: 20 };
const pay = s => s.history.reduce((k, e) => k + e.coins, 0);
const at = (d, h = 9) => new Date(2026, 6, d, h).getTime(); // July 6, 2026 is a Monday

test('the server keeps limits from before an edit, even if the save hides them', async () => {
  for (const hide of [false, true]) for (const [x, later, free] of [[{ schedule: 'weekly' }, at(8), at(13)], [{ schedule: 'monthly' }, at(20), at(32)], [{ schedule: 'once' }, at(6, 20), at(7)], [{ schedule: 'repeat', cooldown: 60, max: 1 }, at(6, 20), at(7)]]) {
    const p = await player(newSave(at(1))), id = own(p.s, 'Feed the axolotl', x); complete(p.s, id, at(6)); await push(p); assert.equal(pay(p.s), 5);
    edit(p.s, id, OPEN); if (hide) p.s.oldRules = {}; await push(p); assert.equal(p.s.oldRules[id].length, 1);
    const cheat = structuredClone(p.s); cheat.oldRules = {}; complete(cheat, id, later); await push(p, cheat); assert.equal(pay(p.s), 5, x.schedule); assert.equal(p.s.history.length, 2, 'still in the history');
    if (hide) p.s.oldRules = {}; complete(p.s, id, free); await push(p); assert.equal(pay(p.s), 10, x.schedule + ' is over');
  }
});
test('edit and deed in one save, renaming, and deleting with a new start are judged the same', async () => {
  const p = await player(newSave(at(1))), id = own(p.s, 'Feed the axolotl', { schedule: 'weekly' }); complete(p.s, id, at(6)); await push(p);
  let s = structuredClone(p.s); s.activities.find(a => a.id === id).schedule = 'daily'; complete(s, id, at(7)); await push(p, s); assert.equal(pay(p.s), 5, 'both at once');
  s = structuredClone(p.s); s.oldRules = {}; Object.assign(s.activities.find(a => a.id === id), { name: 'Do some yoga', schedule: 'daily' }); const e = { ...s.history[0], id: 'renamed', name: 'Do some yoga', t: at(8), day: '2026-07-08' }; s.history.push(e); s.coins += 5; s.xp += 5; s.catXp.home += 5; await push(p, s); assert.equal(pay(p.s), 5, 'a new name');
  s = structuredClone(p.s); s.activities = s.activities.filter(a => a.id !== id); s.oldRules = {}; await push(p, s); own(p.s, 'Feed the axolotl', OPEN); s = structuredClone(p.s); s.oldRules = {}; complete(s, id, at(9)); await push(p, s); assert.equal(pay(p.s), 5, 'made again');
});
test('two hundred honest days of editing, renaming and deleting: the server agrees to the coin', async () => {
  let seed = 7; const rnd = k => (seed = seed * 48271 % 2147483647) % k, kinds = ['daily', 'few', 'weekly', 'monthly', 'repeat', 'once', 'seasonal'], names = ['Feed the axolotl', 'Dust the piano', 'Oil the hinges', 'Sort the buttons'];
  const runs = await Promise.all(Array.from({ length: 5 }, async () => {
    const p = await player(newSave(at(1))); let t = at(6), paid = 0;
    for (let i = 0; i < 40; i++) {
      let edits = 0; // one edit between two saves, as a device that syncs seconds after each change
      for (let j = 0; j < 4; j++) {
        t += (rnd(16) + 1) * 36e5; const mine = p.s.activities.filter(a => a.id.startsWith('free-')), a = mine[rnd(mine.length || 1)], x = { schedule: kinds[rnd(7)], max: rnd(3) + 1, cooldown: 30 * (rnd(20) + 1), effort: ['quick', 'easy', 'heroic'][rnd(3)] };
        if (!a || mine.length < 3) { const f = freeActivity(p.s, names[rnd(4)], 'home', 'easy'); if (!f.known) own(p.s, f.activity.name, x); } else if (!edits && rnd(3) === 0) { edits++; edit(p.s, a.id, x); } else if (rnd(9) === 0) edit(p.s, a.id, { name: a.name + ' twice' }); else if (!edits && rnd(9) === 0) { edits++; deleteActivity(p.s, a.id); } else if (rnd(6) === 0) setPlan(p.s, a.id, null);
        const b = p.s.activities.filter(y => y.id.startsWith('free-')).at(rnd(3) - 3); if (b) { const r = complete(p.s, b.id, t, { again: true }); if (r.ok && r.entry.coins) paid++; }
      }
      const want = [p.s.coins, p.s.xp, p.s.history.length]; await push(p); assert.deepEqual([p.s.coins, p.s.xp, p.s.history.length], want, `step ${i}`);
    }
    return paid;
  })); assert.ok(runs.reduce((x, y) => x + y) > 60, String(runs));
});
test('deeds logged before a stricter edit keep their pay, and a forged old limit buys nothing', async () => {
  const p = await player(newSave(at(1))), id = own(p.s, 'Feed the axolotl', { schedule: 'daily' }); for (const d of [6, 7, 8]) complete(p.s, id, at(d)); edit(p.s, id, { schedule: 'monthly' }); await push(p); assert.equal(pay(p.s), 15, 'offline for three days, then edited');
  const q = await player(newSave(at(1))), w = own(q.s, 'Feed the axolotl', { schedule: 'weekly' }); complete(q.s, w, at(6)); await push(q);
  const s = structuredClone(q.s), late = { schedule: 'repeat', cooldown: 5, max: 20, t: at(30), day: '2026-07-30', week: '2026-07-27' }; s.oldRules[w] = [late]; s.history.push({ ...s.history[0], id: 'forged', t: at(7), day: '2026-07-07' }); s.coins += 5; s.xp += 5; s.catXp.home += 5; await push(q, s); assert.equal(pay(q.s), 5);
});
