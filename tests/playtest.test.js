// One test for every bug found in the January playtest, and for the rules added with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { readPng } from './png.mjs';
import { createComposer } from '../js/core/avatar.js';
import { PRESETS } from '../js/data/character.js';
import { CANVAS, frameWidth } from '../js/data/artwork.js';
import { COSMETICS, DEFAULT_EQUIP } from '../js/data/cosmetics.js';
import { partOf, sumUp } from '../js/core/challenges.js';
import { TOGETHER } from '../js/data/challenges.js';
import { cleanChallenges } from '../js/social/live.js';
import { recap, weeksOf } from '../js/core/recap.js';
import { settleWishes, toggleWish, wishState } from '../js/core/wishes.js';
import { ITEM_BOX } from '../js/data/frames.js';
import { itemView } from '../js/core/art.js';
import { buy, freeActivity, complete, undo, owns, equip, status, coinsOf, summarize, findActivity, coveredBy } from '../js/core/game.js';
import { newSave, validate, cleanActivity, resetCharacter } from '../js/core/save.js';
import { EFFORTS } from '../js/data/config.js';
import { CATEGORIES } from '../js/data/activities.js';
import { questBoard, suggested, planned, planOf, redraw, setInterests, setPlan } from '../js/core/quests.js';
import { merge } from '../js/cloud/merge.js';
import { JOURNEYS } from '../js/data/journeys.js';
import { createDemoSocial } from '../js/social/demo.js';

const at = (d, h = 9, m = 0) => new Date(2026, 5, d, h, m).getTime(); // 1 June 2026 is a Monday
const add = (s, o) => { const a = cleanActivity({ id: 'x' + s.activities.length, cat: 'home', name: 'Test ' + s.activities.length, effort: 'heroic', schedule: 'once', ...o }); s.activities.push(a); return a.id; };
const dayCoins = (s, cat) => s.history.filter(e => e.cat === cat).reduce((n, e) => n + e.coins, 0);

test('no category ever pays more base coins than its daily limit', () => {
  for (const cat in CATEGORIES) for (const effort of ['quick', 'easy', 'moderate', 'demanding', 'heroic']) {
    const s = newSave(); for (let i = 0; i < 45; i++) complete(s, add(s, { cat, effort }), at(1, 9, i));
    assert.equal(dayCoins(s, cat), CATEGORIES[cat].dailyCoins, `${cat}, ${effort}`);
  }
});
test('suggestions come only from the chosen interest when there is one', () => {
  for (const cat in CATEGORIES) for (let d = 1; d < 15; d++) {
    const s = newSave(at(1) - d * 7e6); s.interests = [cat]; const b = questBoard(s, at(d));
    for (const k of ['daily', 'weekly', 'monthly']) for (const x of b[k]) assert.equal(x.a.cat, cat, `${cat} ${k}: ${x.a.name}`);
  }
});
test('the deed that fills a category pays only what is left, and says so beforehand', () => {
  const s = newSave(), pay = effort => complete(s, add(s, { cat: 'fun', effort }), at(1)); for (const e of ['heroic', 'moderate', 'easy', 'quick']) pay(e); assert.equal(dayCoins(s, 'fun'), 37);
  const id = add(s, { cat: 'fun', effort: 'moderate' }), st = status(s, findActivity(s, id), at(1)); assert.deepEqual([st.state, st.coins, st.short], ['ready', 3, true]);
  const had = s.coins, r = complete(s, id, at(1)); assert.deepEqual([r.entry.coins, r.entry.xp, r.short, s.coins - had], [3, 10, true, 3 + r.entry.bonus]); assert.equal(dayCoins(s, 'fun'), 40);
  assert.equal(s.coins, s.history.reduce((n, e) => n + coinsOf(e), 0)); assert.equal(summarize(s).days.get(r.entry.day).coins, s.coins);
  const after = pay('moderate'); assert.deepEqual([after.ok, after.entry.coins, after.entry.xp], [true, 0, 0], 'still recorded'); assert.equal(complete(s, add(s, { cat: 'home' }), at(1)).entry.coins, 20);
  const last = s.history.at(-1); assert.ok(undo(s, last.id, at(1)).ok); undo(s, after.entry.id, at(1)); undo(s, r.entry.id, at(1)); assert.equal(s.coins, had);
});
test('coins from achievements, goals and tiers are paid on top of a full category', () => {
  const s = newSave(); for (let i = 0; i < 9; i++) complete(s, add(s, { effort: 'heroic' }), at(1)); assert.equal(dayCoins(s, 'home'), 60);
  const r = complete(s, add(s, {}), at(1)); assert.equal(r.entry.coins, 0); assert.ok(r.entry.bonus > 0, 'ten deeds is an achievement'); assert.ok(s.coins > 60);
});
test('an old day that paid past its limit keeps every coin', () => {
  const s = newSave(); complete(s, add(s, { cat: 'fun' }), at(1)); const e = s.history[0]; s.history.push({ ...e, id: 'b', aid: 'x-b' }, { ...e, id: 'c', aid: 'x-c', coins: 7, xp: 7 }); s.coins = 47; const v = validate(structuredClone(s)); assert.equal(v.coins, 47); assert.equal(dayCoins(v, 'fun'), 47);
});
test('two devices together cannot pass the limit either', () => {
  const base = newSave(at(1, 0)); base.activities = []; const ids = ['a', 'b', 'c', 'd'].map(n => add(base, { cat: 'fun', name: 'Task ' + n })), A = structuredClone(base), B = structuredClone(base);
  complete(A, ids[0], at(1, 9)); complete(B, ids[1], at(1, 10)); complete(A, ids[2], at(1, 11)); complete(B, ids[3], at(1, 12));
  const m = merge(base, A, B); assert.equal(dayCoins(m, 'fun'), 40); assert.equal(m.history.length, 4); assert.equal(m.coins, m.history.reduce((n, e) => n + coinsOf(e), 0));
});
test('a new draw keeps finished suggestions and pins, and brings different ones', () => {
  for (const cat in CATEGORIES) { const s = newSave(at(1) - 9e8), now = at(3); s.interests = [cat]; s.quests.daily = 4;
    setPlan(s, 'water', 'daily'); const first = questBoard(s, now).daily.map(x => x.a.id); if (first.length < 2) continue;
    complete(s, first[0], now); const paid = s.coins; assert.ok(redraw(s, 'daily', now).ok); const next = questBoard(s, now).daily.map(x => x.a.id);
    assert.ok(next.includes(first[0]), cat); assert.ok(!next.some(id => first.slice(1).includes(id)), `${cat}: ${first} -> ${next}`); assert.equal(s.coins, paid); assert.equal(planOf(s, findActivity(s, 'water'), now), 'daily');
    assert.equal(complete(s, first[0], now).ok, false, 'done stays done'); setInterests(s, [cat === 'home' ? 'work' : 'home'], now); assert.ok(questBoard(s, now).daily.some(x => x.a.id === first[0])); assert.deepEqual(validate(structuredClone(s)).quests, s.quests);
    assert.ok(!questBoard(s, at(4)).daily.some(x => x.a.id === first[0]), 'tomorrow is a new day'); }
});

// ---- what is hidden, checked against the finished picture
const PIX = new URL('../assets/pixel/', import.meta.url), files = new Map(), read = p => { if (!files.has(p)) files.set(p, existsSync(new URL(p, PIX)) ? readPng(readFileSync(new URL(p, PIX))) : null); return files.get(p); };
const compose = createComposer(400), look = PRESETS.human.look;
// The share of an item's own pixels that change when it is taken off: 1 is as good as worn alone.
function visible(c, eq) {
  const path = `items/${c.slot}/${c.id}.png`, f = read(path), w = frameWidth(path), left = CANVAS.center - w / 2, seen = e => { const on = compose(look, e, read), off = compose(look, { ...e, [c.slot]: null }, read); let n = 0; for (let y = 0; y < f.h; y++) for (let x = 0; x < w; x++) if (f.px[y * f.w + x] && x + left >= 0 && x + left < CANVAS.w && on[y * CANVAS.w + x + left] !== off[y * CANVAS.w + x + left]) n++; return n; };
  return seen(eq) / Math.max(1, seen({ ...DEFAULT_EQUIP, [c.slot]: c.id }));
}
test('no pair of glasses or mask is called hidden by the Adventurer\'s Cap while it is in plain sight', () => {
  const faces = COSMETICS.filter(c => c.slot === 'face'); assert.ok(faces.length > 15);
  for (const c of faces) for (const hat of ['journey-cap', 'hat-cap']) { const eq = { ...DEFAULT_EQUIP, hat, face: c.id }, part = visible(c, eq), said = coveredBy({ equipped: eq }, c); if (part > .35) assert.deepEqual(said.by, [], `${c.id} under ${hat} shows ${part.toFixed(2)}`); if (said.all) assert.ok(part < .15, `${c.id} ${part}`); }
});
test('for 400 mixed outfits, the page says hidden when it is and stays quiet when it is not', () => {
  let seed = 7; const r = n => (seed = seed * 16807 % 2147483647) % n, by = {}; for (const c of COSMETICS) if (!c.pieces && !['background', 'aura', 'pet'].includes(c.slot)) (by[c.slot] ??= []).push(c); const slots = Object.keys(by), bad = []; let told = 0;
  for (let i = 0; i < 400; i++) { const eq = { ...DEFAULT_EQUIP }; for (const s of slots) if (r(3)) eq[s] = by[s][r(by[s].length)].id; const slot = slots[r(slots.length)]; const c = by[slot].find(c => c.id === eq[slot]) ?? by[slot][r(by[slot].length)]; eq[slot] = c.id;
    const part = visible(c, eq), said = coveredBy({ equipped: eq }, c); told += said.by.length > 0;
    if (said.all ? part > .2 : said.by.length ? part > .45 : part < .08) bad.push(`${c.id} shows ${part.toFixed(2)}, said ${JSON.stringify(said)} in ${JSON.stringify(eq)}`); }
  assert.deepEqual(bad, []); assert.ok(told > 10);
});

// ---- reset
test('resetting the character changes only the face and the clothes', () => {
  const s = newSave(at(1)); s.name = 'Rhea'; s.coins = 77; s.purchased = ['hat-wizard']; s.equipped.hat = 'hat-wizard'; s.look = { ...PRESETS.orc.look }; s.outfits = [{ id: 'o1', name: 'Wizard', equipped: { ...s.equipped } }]; s.colors = { 'hat-wizard': ['#ff0000', null, null] }; s.interests = ['fun']; complete(s, 'dishes', at(1));
  const was = structuredClone(s); assert.ok(resetCharacter(s).ok); const { look: l1, equipped: e1, ...rest } = s, { look: l2, equipped: e2, ...before } = was; assert.deepEqual(rest, before); assert.notDeepEqual(l1, l2); assert.deepEqual(e1, newSave().equipped); assert.notDeepEqual(e1, e2);
});
test('a full reset leaves no demo friend, request or block behind', async () => {
  const m = new Map(), store = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, d = createDemoSocial(store), first = await d.snapshot(), names = x => [x.friends, x.incoming, x.sent, x.blocked].map(l => l.map(p => p.id));
  await d.block(first.friends[0].id); await d.remove(first.friends[1].id); await d.respond(first.incoming[0].id, true); await d.react(first.feed[0].id, 'cheers'); assert.notDeepEqual(names(await d.snapshot()), names(first));
  d.reset(); assert.deepEqual(names(await d.snapshot()), names(first)); assert.ok((await createDemoSocial(store).snapshot()).feed.every(e => e.reactions.every(r => !r.mine)));
});

// ---- login rewards
test('day 13 brings Moonweave Trousers, and nobody who has the old pair loses them', () => {
  const j = JOURNEYS[0]; assert.deepEqual([j.items[12].id, j.items[12].name, j.items[12].rarity, j.items[12].reward.day], ['journey-moonweave', 'Moonweave Trousers', 'uncommon', 13]); assert.equal(j.items.length, 30);
  assert.deepEqual([j.items[28].id, j.items[28].name, j.items[28].rarity], ['journey-inferno', "Inferno's Edge", 'legendary']); assert.deepEqual([j.items[29].id, j.items[29].rarity], ['journey-eternal', 'mythic']);
  const claims = (n, t) => Array.from({ length: n }, (_, i) => ({ day: `2026-10-${String(i + 1).padStart(2, '0')}`, t: t + i })), had = newSave(at(1)); had.journeys = { adventurer: claims(20, Date.UTC(2026, 9, 1)) }; had.equipped.pants = 'journey-trousers';
  const v = validate(structuredClone(had)); assert.equal(v.equipped.pants, 'journey-trousers', 'still wearing them'); assert.equal(v.journeys.adventurer.length, 20); assert.ok(owns(v, 'journey-trousers') && owns(v, 'journey-moonweave')); assert.ok(equip(v, 'pants', 'journey-moonweave').ok && equip(v, 'pants', 'journey-trousers').ok);
  const later = newSave(at(1)); later.journeys = { adventurer: claims(13, Date.UTC(2027, 5, 1)) }; assert.ok(owns(later, 'journey-moonweave')); assert.ok(!owns(later, 'journey-trousers')); const early = newSave(); early.journeys = { adventurer: claims(12, 1) }; assert.ok(!owns(early, 'journey-moonweave') && !owns(early, 'journey-trousers'));
  // Nothing sold or given shares a name with something else a player may own at the same time, apart from the retired pair.
  const names = COSMETICS.filter(c => !c.retired).map(c => c.name); assert.equal(new Set(names).size, names.length);
});
test('Moonweave Trousers look nothing like any starter trousers', () => {
  // The share of pixels that are nearly the same color in the same place, or missing from one of the two.
  const px = id => readPng(readFileSync(new URL(`items/pants/${id}.png`, PIX))).px, alike = (a, b) => { const A = px(a), B = px(b); let all = 0, same = 0; for (let i = 0; i < A.length; i++) if (A[i] || B[i]) { all++; if (A[i] && B[i] && Math.abs((A[i] & 255) - (B[i] & 255)) + Math.abs((A[i] >> 8 & 255) - (B[i] >> 8 & 255)) + Math.abs((A[i] >> 16 & 255) - (B[i] >> 16 & 255)) < 60) same++; } return same / all; };
  assert.ok(alike('journey-trousers', 'pants-slate') > .6, 'the old pair really was a lookalike: ' + alike('journey-trousers', 'pants-slate'));
  for (const c of COSMETICS.filter(c => c.slot === 'pants' && c.id !== 'journey-moonweave')) assert.ok(alike('journey-moonweave', c.id) < .4, `${c.id} ${alike('journey-moonweave', c.id)}`);
});

test('new suggestions replace only what is not done, keep pins, follow a changed interest and pay nothing twice', () => {
  const now = Date.UTC(2027, 0, 13, 15), s = newSave(now); s.onboarded = true; s.interests = ['fun'];
  const ids = () => suggested(s, 'daily', now).map(x => x.a.id), first = ids(); assert.ok(first.length);
  const pins = planned(s, 'daily', now).map(q => q.id); assert.ok(complete(s, first[0], now).ok); const coins = s.coins, xp = s.xp;
  assert.ok(redraw(s, 'daily', now).ok); const second = ids(); assert.ok(second.includes(first[0]), 'the finished one stays'); assert.ok(second.every(id => id === first[0] || !first.includes(id)), 'the others are new');
  setInterests(s, ['home'], now); const third = suggested(s, 'daily', now); assert.ok(third.some(x => x.a.id === first[0])); assert.ok(third.every(x => x.a.id === first[0] || x.a.cat === 'home'));
  assert.deepEqual(planned(s, 'daily', now).map(q => q.id), pins); assert.deepEqual([s.coins, s.xp], [coins, xp]); assert.equal(complete(s, first[0], now + 5000).ok && s.coins > coins, false);
});

test('a wish shows the price, the coins and what is missing, follows an achievement, and is granted once', () => {
  const now = Date.UTC(2027, 0, 13, 15), s = newSave(now), c = COSMETICS.find(c => c.price === 25 && c.level === 1), a = COSMETICS.find(c => c.reward?.achievement === 'ten');
  s.coins = 10; assert.ok(toggleWish(s, c.id).main); assert.equal(toggleWish(s, a.id).main, false); assert.equal(toggleWish(s, 'shirt-linen').ok, false);
  const w = wishState(s, c.id); assert.deepEqual([w.price, w.left, w.ready], [25, 15, false]); assert.deepEqual(wishState(s, a.id).steps.map(x => [x.kind, x.value, x.target]), [['achievement', 0, 10]]);
  s.coins = 40; assert.ok(wishState(s, c.id).ready); assert.ok(buy(s, c.id, now).ok); assert.equal(s.bought[c.id], now); assert.deepEqual(settleWishes(s, now), [c.id]); assert.deepEqual(settleWishes(s, now), []); assert.equal(s.wishes.main, a.id);
  const back = validate(JSON.parse(JSON.stringify(s))); assert.deepEqual(back.wishes, s.wishes); assert.deepEqual(back.bought, s.bought);
  let last; for (let i = 0; i < 10; i++) last = complete(s, freeActivity(s, `Odd job number ${'abcdefghij'[i]}x`, 'home', 'quick').activity, now + i * 1000); assert.ok(last.ok, last.error); assert.deepEqual(settleWishes(s, now), [a.id]); assert.equal(s.wishes.main, null);
  undo(s, last.entry.id, now + 20000); assert.deepEqual(settleWishes(s, now), []); assert.deepEqual(s.wishes.ids, [a.id], 'an undone unlock is a wish again');
  const old = JSON.parse(JSON.stringify(newSave(now))); delete old.wishes; delete old.bought; delete old.fellowship; assert.deepEqual(validate(old).wishes, { main: null, ids: [], got: [] });
});
test('two devices keep one wishlist: the one that changed it wins', () => { const base = newSave(1e12), mine = structuredClone(base); toggleWish(mine, 'hat-dragon'); assert.deepEqual(merge(base, mine, structuredClone(base)).wishes.ids, ['hat-dragon']); });
test('every item card frames its item, inside the canvas and big enough to see', () => { for (const c of COSMETICS) if (!c.pieces && !['background', 'aura'].includes(c.slot)) { const [left, y, wide, h, tuck = 0] = ITEM_BOX[c.id], x = left + tuck, w = wide - tuck * 2, v = itemView(c); /* tuck: each hand moves in by this much, so a pair of gloves sits together */ assert.ok(v[0] <= x && v[1] <= y && v[0] + v[2] >= x + w && v[1] + v[3] >= y + h, c.id + ' is cut off'); assert.ok(Math.max(w / v[2], h / v[3]) > .3, `${c.id} is tiny`); } });

test('the weekly recap adds up, finds what was new, and keeps earlier weeks', () => {
  const day = 864e5, t0 = new Date(2027, 0, 4, 10).getTime(), s = newSave(t0); // a Monday
  for (let d = 0; d < 9; d++) for (const id of ['walk', 'read', 'dishes']) assert.ok(complete(s, id, t0 + d * day).ok);
  s.journeys.adventurer = [{ day: '2027-01-05', t: t0 + day }]; s.coins += 100; const spent = COSMETICS.find(c => c.price === 25 && c.level === 1); buy(s, spent.id, t0 + 8 * day);
  const now = t0 + 8 * day, weeks = weeksOf(s, now); assert.deepEqual(weeks, ['2027-01-11', '2027-01-04']);
  const one = recap(s, '2027-01-04'), two = recap(s, '2027-01-11'), sum = (r, f) => r.list.reduce((n, e) => n + f(e), 0);
  assert.deepEqual([one.deeds, one.activeDays, two.deeds, two.activeDays, two.before.deeds], [21, 7, 6, 2, 21]); assert.equal(one.before, null);
  assert.equal(one.coins, sum(one, coinsOf)); assert.equal(one.xp + two.xp, s.xp, 'all experience belongs to a week'); assert.equal(one.by.reduce((n, c) => n + c.xp, 0), one.xp); assert.equal(one.best.cat, one.by[0].cat);
  assert.ok(one.items.includes('journey-cap') || one.items.some(id => id.startsWith('journey-')), 'the claimed login reward'); assert.ok(two.items.includes(spent.id)); assert.ok(!one.items.includes(spent.id));
  assert.ok(one.feats.includes('first') && !two.feats.includes('first')); assert.equal(recap(newSave(t0), '2027-01-04').deeds, 0);
  for (const r of [one, two]) for (const x of r.stats) assert.ok(x.to > x.from);
});

test('challenges: nobody carries a group alone, limits hold, and a demo challenge is counted but never rewarded', async () => {
  const now = new Date(2027, 0, 6, 12).getTime(), wk = '2027-01-04', e = (d, cat, coins = 5) => ({ week: wk, day: `2027-01-0${4 + d}`, cat, coins, xp: coins });
  assert.equal(partOf('gather', Array.from({ length: 30 }, () => e(0, 'home')), wk).value, 3); assert.equal(partOf('gather', Array.from({ length: 60 }, (_, i) => e(i % 6, 'home')), wk).value, 14); assert.equal(partOf('gather', [e(0, 'home', 0)], wk).value, 0, 'unpaid repeats do not count');
  assert.deepEqual(partOf('five', ['home', 'fun', 'work', 'self'].map(c => e(0, c)), wk).cats, ['home', 'fun', 'work']); assert.equal(sumUp('gather', [{ value: 14, cats: [] }]).done, false); assert.equal(sumUp('gather', [{ value: 14, cats: [] }, { value: 6, cats: [] }]).done, true); assert.equal(sumUp('promise', [{ value: 4 }, { value: 3 }]).done, false);
  const box = {}, storage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } }, demo = createDemoSocial(storage, () => now), s = newSave(now); s.onboarded = true; assert.equal((await demo.challenges(s)).current, null);
  await demo.start('five', ['demo-jordan', 'demo-imani', 'nobody']); let v = await demo.challenges(s); assert.equal(v.current.members.length, 3); assert.ok(v.current.members.every(m => !('cats' in m))); complete(s, 'read', now); const w = await demo.challenges(s); assert.equal(w.current.members[0].value, 1); assert.equal(w.wins, 0);
  await demo.leave(); assert.equal((await demo.challenges(s)).current, null); await demo.start('gather', ['demo-imani']); await demo.reset(); assert.equal((await demo.challenges(s)).current, null, 'a new game starts without one');
  for (const r of TOGETHER) { assert.equal(owns({ ...s, fellowship: { wins: r.n - 1 } }, r.id), false); assert.equal(owns({ ...s, fellowship: { wins: r.n } }, r.id), true); }
});
test('what arrives about a challenge is checked before it is shown', () => { const v = cleanChallenges({ wins: 'x', current: { id: 1, kind: 'constructor', members: [] }, last: { id: 'a', kind: 'five', total: -3, target: 5, members: [{ name: 5, value: '9', cats: ['self'] }] }, invites: [{ kind: 'nope' }, { id: 1, kind: 'gather', from: 'x'.repeat(90) }] }); assert.equal(v.current, null); assert.deepEqual(v.last.members, [{ id: null, name: null, you: false, joined: false, value: 0 }]); assert.equal(v.invites.length, 1); assert.equal(v.invites[0].from.length, 20); });
