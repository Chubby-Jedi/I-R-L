// Pins with a schedule, and a player's own tasks: editing, renaming, archiving and deleting them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSave, validate, cleanActivity } from '../js/core/save.js';
import { complete, everyActivity, findActivity, freeActivity, status, undo } from '../js/core/game.js';
import { archiveActivity, deleteActivity, saveActivity } from '../js/core/custom.js';
import { PLANS, planned, planOf, plansFor, setPlan, suggested, toggleFavorite, toggleWeeklyPin } from '../js/core/quests.js';
import { merge } from '../js/cloud/merge.js';
import { EFFORTS } from '../js/data/config.js';

const at = (d, h = 9, m = 0) => new Date(2026, 6, d, h, m).getTime(); // July 6, 2026 is a Monday
const keep = s => validate(JSON.parse(JSON.stringify(s))), ids = (s, kind, t) => planned(s, kind, t).map(q => q.id);
function own(s, name, x = {}) { const { activity: a } = freeActivity(s, name, x.cat ?? 'home', x.effort ?? 'easy'), t = cleanActivity({ ...a, schedule: 'daily', ...x }); saveActivity(s, t); return t.id; }
const edit = (s, id, x) => saveActivity(s, cleanActivity({ ...findActivity(s, id), ...x }));
const pays = (s, id, t) => { const r = complete(s, id, t, { again: true }); return r.ok ? r.entry.coins : 0; };

test('any activity can be pinned for the day, week or month, moved and unpinned, and it survives a reload', () => {
  let s = newSave(at(1)); const mine = own(s, 'Feed the axolotl'), few = everyActivity(s).find(a => a.schedule === 'few').id;
  for (const id of [mine, 'health-yoga', few]) {
    for (const kind of PLANS) { if (!plansFor(findActivity(s, id)).includes(kind)) continue; assert.ok(setPlan(s, id, kind).ok, id + kind); s = keep(s); for (const k of PLANS) assert.equal(ids(s, k, at(7)).includes(id), k === kind, `${id} ${kind} ${k}`); assert.equal(planOf(s, findActivity(s, id), at(7)), kind); }
    assert.ok(setPlan(s, id, null).ok); s = keep(s); assert.equal(planOf(s, findActivity(s, id), at(7)), null); assert.ok(!PLANS.some(k => ids(s, k, at(7)).includes(id)));
  }
  assert.ok(findActivity(s, mine), 'unpinning keeps the task');
});
test('a pin respects how often something pays', () => {
  const s = newSave(at(1)), by = k => everyActivity(s).find(a => a.schedule === k).id;
  assert.equal(setPlan(s, by('weekly'), 'daily').ok, false); assert.equal(setPlan(s, by('monthly'), 'weekly').ok, false); assert.equal(setPlan(s, by('yearly'), 'daily').ok, false); assert.ok(setPlan(s, by('yearly'), 'monthly').ok);
  const w = s.activities.find(a => a.pinned && a.schedule === 'weekly'); if (w) assert.equal(planOf(s, w, at(7)), 'weekly', 'a weekly chore pinned in an older version moves to the Weekly tab');
});
test('pins and favorites do not touch each other, and a pinned activity is not suggested as well', () => {
  const s = newSave(at(1)); s.quests.weekly = 5; const id = suggested(s, 'weekly', at(7))[0].a.id; toggleFavorite(s, id, 60); setPlan(s, id, 'weekly'); assert.ok(s.favorites.includes(id)); assert.ok(!suggested(s, 'weekly', at(7)).some(x => x.a.id === id));
  setPlan(s, id, null); assert.ok(s.favorites.includes(id)); toggleFavorite(s, id, 60); setPlan(s, id, 'monthly'); assert.ok(!s.favorites.includes(id));
});
test('a pin never adds a payout', () => {
  for (const kind of [null, ...PLANS]) { const s = newSave(at(1)), id = own(s, 'Feed the axolotl'); setPlan(s, id, kind); let sum = 0; for (let d = 6; d < 13; d++) for (const h of [8, 12, 20]) sum += pays(s, id, at(d, h)); assert.equal(sum, 7 * EFFORTS.easy.coins, String(kind)); }
  const s = newSave(at(1)), id = own(s, 'Feed the axolotl'); assert.equal(pays(s, id, at(7)), 5); for (const k of [...PLANS, null, 'daily']) { setPlan(s, id, k); assert.equal(pays(s, id, at(7, 15)), 0); }
});
test('progress counts days, and starts over with the week and the month', () => {
  const s = newSave(at(1)), id = own(s, 'Feed the axolotl', { schedule: 'few', max: 3 }), one = own(s, 'Dust the piano'); setPlan(s, id, 'weekly'); setPlan(s, one, 'monthly'); const q = (k, t) => planned(s, k, t)[k === 'weekly' ? 0 : 0];
  pays(s, id, at(7)); pays(s, id, at(7, 12)); assert.equal(planned(s, 'weekly', at(7)).find(x => x.id === id).value, 1); pays(s, id, at(8)); pays(s, id, at(10)); assert.equal(planned(s, 'weekly', at(10)).find(x => x.id === id).done, true); assert.equal(planned(s, 'weekly', at(13)).find(x => x.id === id).value, 0);
  pays(s, one, at(9)); assert.ok(planned(s, 'monthly', at(31)).find(x => x.id === one).done); assert.ok(!planned(s, 'monthly', at(32)).find(x => x.id === one).done);
});
test('a finished one-time task stays as done until its time is over, then never comes back', () => {
  for (const [kind, still, gone] of [['daily', at(8, 22), at(9)], ['weekly', at(12), at(13)], ['monthly', at(31), at(32)]]) {
    let s = newSave(at(1)); const id = own(s, 'Assemble the crib', { schedule: 'once' }); setPlan(s, id, kind); assert.equal(planned(s, kind, gone).find(q => q.id === id).done, false, 'an unfinished one waits');
    assert.equal(pays(s, id, at(8)), 5); s = keep(s); assert.equal(planned(s, kind, still).find(q => q.id === id).done, true); for (const t of [gone, at(60), at(400)]) for (const k of PLANS) assert.ok(!ids(s, k, t).includes(id), kind);
  }
});
test('weekly pins from the last version still show, until their week ends', () => {
  const s = newSave(at(1)), a = everyActivity(s).find(x => x.schedule === 'weekly' && !x.pinned); assert.ok(toggleWeeklyPin(s, a.id, at(7)).ok); assert.ok(ids(keep(s), 'weekly', at(9)).includes(a.id)); assert.ok(!ids(s, 'weekly', at(14)).includes(a.id)); setPlan(s, a.id, 'monthly'); assert.ok(!ids(s, 'weekly', at(9)).includes(a.id));
});

test('editing a task keeps its history, rewards and cooldown', () => {
  let s = newSave(at(1)); const id = own(s, 'Feed the axolotl', { schedule: 'weekly' }); assert.equal(pays(s, id, at(6)), 5); s = keep(s); const before = JSON.stringify([s.history, s.coins, s.xp, s.catXp]);
  edit(s, id, { name: 'Feed Gary', flavor: 'Two pellets', cat: 'community', effort: 'heroic', schedule: 'daily' }); s = keep(s); assert.equal(JSON.stringify([s.history, s.coins, s.xp, s.catXp]), before);
  const a = findActivity(s, id); assert.deepEqual([a.name, a.flavor, a.cat, a.effort, a.schedule], ['Feed Gary', 'Two pellets', 'community', 'heroic', 'daily']);
  const st = status(s, a, at(8)); assert.equal(st.state, 'done'); assert.equal(st.by.schedule, 'weekly', 'says which limit it is'); assert.equal(pays(s, id, at(8)), 0); assert.equal(pays(s, id, at(13)), 20, 'the new rule starts with the new week'); assert.equal(pays(s, id, at(14)), 20);
});
const OPEN = { schedule: 'repeat', cooldown: 5, max: 20 };
test('no edit makes a task pay again before its day, week, month, season or year is over', () => {
  for (const [x, later, free] of [[{ schedule: 'daily' }, at(8, 20), at(9)], [{ schedule: 'weekly' }, at(12, 20), at(13)], [{ schedule: 'monthly' }, at(31), at(32)], [{ schedule: 'seasonal' }, at(80), at(93)], [{ schedule: 'yearly' }, at(170), at(190)], [{ schedule: 'once' }, at(8, 20), at(9)], [{ schedule: 'repeat', cooldown: 60, max: 1 }, at(8, 20), at(9)]]) {
    const s = newSave(at(1)), id = own(s, 'Feed the axolotl', x); assert.equal(pays(s, id, at(8)), 5); edit(s, id, OPEN); edit(s, id, { schedule: 'daily' }); if (!['repeat', 'once'].includes(x.schedule)) { const st = status(s, findActivity(s, id), at(8, 9)); assert.equal((st.by ?? findActivity(s, id)).schedule, x.schedule, 'it tells about the longest limit'); } edit(s, id, OPEN); assert.equal(pays(keep(s), id, later), 0, x.schedule); assert.equal(pays(keep(s), id, free), 5, x.schedule + ' is over');
  }
  const s = newSave(at(1)), id = own(s, 'Feed the axolotl', { schedule: 'repeat', cooldown: 600, max: 3 }); pays(s, id, at(8, 22)); edit(s, id, OPEN); assert.equal(pays(s, id, at(9, 6)), 0, 'a cooldown runs on past midnight'); assert.equal(pays(s, id, at(9, 9)), 5);
  const f = newSave(at(1)), few = own(f, 'Feed the axolotl', { schedule: 'few', max: 2 }); pays(f, few, at(6)); edit(f, few, { max: 7 }); assert.equal(pays(f, few, at(7)), 5); assert.equal(pays(f, few, at(8)), 0); assert.equal(pays(f, few, at(13)), 5);
});
test('a wrong setting that never paid can be corrected at once', () => { const s = newSave(at(1)), id = own(s, 'Feed the axolotl', { schedule: 'yearly' }); edit(s, id, { schedule: 'daily' }); assert.equal(pays(s, id, at(7)), 5); assert.equal(pays(s, id, at(8)), 5); });
test('undoing the deed frees an edited task again', () => { const s = newSave(at(1)), id = own(s, 'Feed the axolotl', { schedule: 'weekly' }), r = complete(s, id, at(7)); edit(s, id, { schedule: 'daily' }); assert.ok(undo(s, r.entry.id, at(7) + 1000).ok); assert.equal(pays(s, id, at(7, 10)), 5); });
test('renaming, deleting and making a task again do not reset its limits', () => {
  const s = newSave(at(1)), id = own(s, 'Feed the axolotl', { schedule: 'weekly' }); pays(s, id, at(7));
  edit(s, id, { name: 'Give Gary lunch', schedule: 'daily' }); const again = freeActivity(s, 'Feed the axolotl', 'home', 'easy'); assert.ok(again.known); assert.equal(again.activity.id, id, 'the old name still means this task'); assert.equal(pays(s, id, at(8)), 0);
  edit(s, id, { name: 'Do some yoga' }); assert.equal(pays(s, id, at(8)), 0, 'a name the catalog knows');
  deleteActivity(s, id); assert.equal(findActivity(s, id), undefined); assert.equal(s.history.length > 0, true); const back = own(s, 'Feed the axolotl', OPEN); assert.equal(back, id); assert.equal(pays(s, back, at(9)), 0); assert.equal(pays(s, back, at(13)), 5);
});
test('an archived task leaves every list and comes back whole', () => {
  let s = newSave(at(1)); const id = own(s, 'Feed the axolotl'); toggleFavorite(s, id, 60); setPlan(s, id, 'weekly'); pays(s, id, at(7)); const coins = s.coins; assert.ok(archiveActivity(s, id).ok); s = keep(s);
  assert.ok(!everyActivity(s).some(a => a.id === id)); assert.ok(!PLANS.some(k => ids(s, k, at(8)).includes(id))); assert.ok(!s.favorites.includes(id)); assert.equal(s.coins, coins); assert.equal(s.history.length, 1); assert.ok(freeActivity(s, 'Feed the axolotl', 'home', 'easy').known, 'typing it finds the archived task'); assert.equal(setPlan(s, id, 'daily').ok, false);
  archiveActivity(s, id, false); assert.ok(everyActivity(keep(s)).some(a => a.id === id)); assert.equal(pays(s, id, at(7, 20)), 0); assert.equal(pays(s, id, at(8)), 5);
});
test('pins, archives and old limits travel between devices', () => {
  const base = newSave(at(1)), id = own(base, 'Feed the axolotl', { schedule: 'weekly' }); pays(base, id, at(6)); const a = structuredClone(base), b = structuredClone(base); edit(a, id, { schedule: 'daily' }); setPlan(a, id, 'monthly'); pays(b, 'water', at(7));
  const m = merge(base, a, b); assert.equal(planOf(m, findActivity(m, id), at(7)), 'monthly'); assert.equal(m.history.length, 2); assert.equal(pays(m, id, at(8)), 0); assert.equal(pays(m, id, at(13)), 5);
});
test('saves from before this version load unchanged', () => {
  const s = newSave(at(1)); own(s, 'Feed the axolotl'); const old = JSON.parse(JSON.stringify(s)); delete old.oldRules; delete old.quests.plan; const got = validate(old); assert.deepEqual(got, s);
  const bad = validate({ ...old, oldRules: { x: [{ schedule: 'nope' }, 4], '<b>': [] }, quests: { ...old.quests, plan: { water: 'hourly', '<i>': 'weekly' } } }); assert.deepEqual(bad.oldRules, {}); assert.deepEqual(bad.quests.plan, {});
});
