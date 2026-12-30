// The badge, one place per task, daily priorities, and deeds that count for a path without being logged twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { complete, creditPath, findActivity, summarize, undo } from '../js/core/game.js';
import { newSave, validate } from '../js/core/save.js';
import { agenda, bringBack, focusIds, leftFocus, replaceFocus, setDue, shift, toggleFocus, urgent } from '../js/core/journal.js';
import { creditFor, creditOffers, currentTier, pathState } from '../js/core/tiers.js';
import { merge } from '../js/cloud/merge.js';
import { PATH, PATHS, TIER } from '../js/data/paths.js';
import { dayKey, weekKey } from '../js/core/time.js';
const at = (d, h = 9, m = 0) => new Date(2026, 5, d, h, m).getTime(), NOW = at(3), TODAY = dayKey(NOW), MIN = 60000; // 3 June 2026 is a Wednesday
const hero = () => newSave(at(1)), money = s => [s.coins, s.xp, s.history.length], copy = x => structuredClone(x);

test('only what is overdue or due today counts on the badge', () => {
  const s = hero(); setDue(s, 'dishes', TODAY, NOW); setDue(s, 'walk', shift(TODAY, 1), NOW); setDue(s, 'read', shift(TODAY, 20), NOW); setDue(s, 'cook', TODAY, NOW); s.journal.due.cook.day = shift(TODAY, -2);
  assert.deepEqual(urgent(s, NOW).map(x => x.id), ['cook', 'dishes']); complete(s, 'dishes', NOW + MIN); assert.deepEqual(urgent(s, NOW + 2 * MIN).map(x => x.id), ['cook']);
  const list = agenda(s, 'week', TODAY, NOW + 2 * MIN).open; assert.equal(list.find(x => x.a.id === 'cook').when, 'over'); assert.equal(list.find(x => x.a.id === 'walk').when, 'soon'); assert.ok(!list.some(x => x.a.id === 'dishes'));
  assert.deepEqual(urgent(s, at(4)).map(x => x.id), ['cook', 'walk'], 'tomorrow becomes today');
});
test('a task that was done is never open and completed at once, in any view', () => {
  const s = hero(); s.activities.forEach(a => { a.pinned = true; }); s.quests.plan['room'] = 'weekly'; let t = NOW; for (const id of ['dishes', 'water', 'walk', 'room', 'cook', 'read']) { complete(s, id, t += MIN); }
  setDue(s, 'dishes', TODAY, t + MIN); setDue(s, 'water', TODAY, t + MIN);
  for (const span of ['day', 'week', 'month']) { const a = agenda(s, span, TODAY, t + 2 * MIN), done = new Set(a.done.map(e => e.aid)); for (const x of a.open) assert.ok(x.st.state === 'ready' || x.st.state === 'unpaid' || !done.has(x.a.id), `${span} ${x.a.id} ${x.st.state}`); }
});
test('priorities can be replaced, removed and brought back, and never pay by themselves', () => {
  const s = hero(), was = money(s); for (const id of ['dishes', 'walk', 'read']) toggleFocus(s, id, NOW); assert.ok(replaceFocus(s, 'walk', 'cook', NOW).ok); assert.deepEqual(focusIds(s, NOW), ['dishes', 'cook', 'read'], 'in the same place');
  assert.ok(!replaceFocus(s, 'cook', 'read', NOW).ok, 'never the same one twice'); assert.ok(!replaceFocus(s, 'cook', 'nothing', NOW).ok); assert.deepEqual(money(s), was);
  const r = complete(s, 'dishes', NOW + MIN); assert.ok(r.paid); const paid = money(s); assert.ok(!complete(s, 'dishes', NOW + 9 * MIN).ok); assert.deepEqual(money(s), paid, 'a priority pays once');
  const next = at(4); assert.deepEqual(focusIds(s, next), []); assert.deepEqual(leftFocus(s, next), ['cook', 'read']); assert.ok(bringBack(s, next).ok); assert.deepEqual(focusIds(s, next), ['cook', 'read']); assert.deepEqual(leftFocus(s, next), []); assert.deepEqual(money(s), paid);
});
test('a walk that was logged can become the step it was, once, without a second reward', () => {
  const s = hero(); s.paths.follow = ['walking']; const p = PATH.walking; complete(s, 'walk', NOW); assert.deepEqual(s.history[0].steps, [], 'the game does not guess how long it was');
  const [o] = creditOffers(s, TODAY); assert.equal(o.p, p); assert.equal(o.sure, false); const was = money(s), r = creditPath(s, o.e.id, 'walking', NOW + MIN); assert.ok(r.ok); assert.deepEqual(money(s), was, 'no pay and no second entry'); assert.deepEqual(s.history[0].steps, ['walking.1']);
  assert.ok(!creditPath(s, o.e.id, 'walking', NOW + 2 * MIN).ok); assert.deepEqual(creditOffers(s, TODAY), []);
  complete(s, 'walk', at(3, 20), { again: true }); assert.deepEqual(creditOffers(s, TODAY), [], 'one step a day'); assert.ok(!creditPath(s, s.history.at(-1).id, 'walking', at(3, 20, 1)).ok);
  assert.ok(!creditPath(s, o.e.id, 'walking', at(4)).ok, 'yesterday stays yesterday'); assert.equal(pathState(s, p, { day: TODAY, week: weekKey(NOW) }).value, 1);
});
test('the step that finishes a tier pays its prize once, and an undo takes it back', () => {
  const s = hero(); s.paths.follow = ['walking']; for (let d = 1; d <= 3; d++) { complete(s, 'walk', at(d)); if (d < 3) assert.ok(creditPath(s, s.history.at(-1).id, 'walking', at(d, 10)).ok); }
  const before = copy(s), e = s.history.at(-1), r = creditPath(s, e.id, 'walking', at(3, 9, 2)); assert.equal(r.tiers.length, 1); const prize = TIER['walking.1'].prize; assert.equal(s.xp, before.xp + prize); assert.equal(s.coins, before.coins + r.coins); assert.ok(r.coins >= prize); assert.ok(s.tiers['walking.1']);
  assert.deepEqual(validate(copy(s)).history.at(-1).steps, ['walking.1']); const all = copy(s); assert.ok(undo(s, e.id, at(3, 9, 5)).ok); assert.ok(!s.tiers['walking.1']); assert.equal(s.xp, before.xp - e.xp); assert.ok(summarize(all));
});
test('a step added on one device reaches the other one, and only one of two is kept', () => {
  const base = hero(); base.paths.follow = ['walking']; complete(base, 'walk', NOW); const mine = copy(base), theirs = copy(base), id = base.history[0].id;
  creditPath(mine, id, 'walking', NOW + MIN); const a = merge(base, mine, theirs); assert.deepEqual(a.history[0].steps, ['walking.1']); assert.deepEqual(money(a), money(base));
  creditPath(theirs, id, 'walking', NOW + 2 * MIN); const b = merge(base, mine, theirs); assert.deepEqual(b.history[0].steps, ['walking.1']); assert.deepEqual(money(b), money(base));
});
test('no deed is offered to a path it has nothing to do with', () => {
  for (const p of PATHS) { const s = hero(); s.paths.follow = [p.id]; for (const id of ['dishes', 'water', 'spending']) if (!p.any.includes(id)) { complete(s, id, NOW); assert.equal(creditFor(s, p, TODAY), null, `${p.id} ${id}`); s.history = []; } const t = currentTier(s, p); assert.ok(findActivity(s, t.logs)); }
});
