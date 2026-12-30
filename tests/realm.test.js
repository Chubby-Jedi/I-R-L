// The rules behind the Stronghold, the Quest Journal, sets, pets, the dressing room and the Progress page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { newSave, validate } from '../js/core/save.js';
import { buy, complete, findActivity, indexToday, owns, undo, unlocked, wear, summarize } from '../js/core/game.js';
import { BY_ID, COSMETICS, DEFAULT_EQUIP, SLOTS } from '../js/data/cosmetics.js';
import { DECOR, HOLD, ROOM, ROOMS, STAGES, STARTING, fits, stageId } from '../js/data/stronghold.js';
import { GOODS } from '../js/data/goods.js';
import { GEAR, PETS } from '../js/data/pets.js';
import { SETS } from '../js/data/sets.js';
import { ROAD, STOPS, TRAILS } from '../js/data/trails.js';
import { PATHS } from '../js/data/paths.js';
import { CATEGORIES } from '../js/data/activities.js';
import { ACHIEVEMENTS, TITLES } from '../js/data/progression.js';
import { LIMITS } from '../js/data/config.js';
import { choices, furnish, holdings, nextStage, openRooms, stageOf, standing } from '../js/core/stronghold.js';
import { agenda, calendar, dueList, dueOf, filtered, FILTERS, focus, focusIds, met, setDue, shift, toggleFocus } from '../js/core/journal.js';
import { bill, within, dropPlan, savePlan, setLook, setState } from '../js/core/dressing.js';
import { toggleWish, settleWishes } from '../js/core/wishes.js';
import { nextUp } from '../js/core/nextup.js';
import { petPose, EMOTES } from '../js/ui/petmoves.js';
import { dayKey } from '../js/core/time.js';
import { cleanHold } from '../js/social/live.js';


const NOW = new Date(2027, 2, 10, 15).getTime(), DAY = 864e5, there = p => existsSync(new URL('../assets/pixel/' + p, import.meta.url));
const hero = (coins = 0, xp = 0) => Object.assign(newSave(NOW), { onboarded: true, coins, xp }), money = s => [s.coins, s.xp, s.spent];

// ---- saves
test('a save from before all this loads with quiet defaults, and nothing in it changes', () => {
  const s = hero(321, 800); complete(s, 'dishes', NOW - DAY); s.purchased.push('hat-tophat'); const old = structuredClone(s); for (const k of ['stronghold', 'journal', 'pets', 'plans']) delete old[k];
  const next = validate(structuredClone(old)); assert.deepEqual([next.stronghold, next.journal, next.pets, next.plans], [{ rooms: {}, shared: false, home: null }, { due: {}, focus: { day: '', ids: [] } }, { wear: {} }, []]);
  for (const k of ['coins', 'xp', 'purchased', 'history', 'equipped', 'catXp', 'tiers', 'titles', 'achievements', 'outfits']) assert.deepEqual(next[k], old[k], k);
});
test('the new parts survive a save and a reload, and nonsense in them is dropped', () => {
  const s = hero(5000, 9000); assert.ok(buy(s, 'gear-bow', NOW).ok); s.pets.wear['pet-cat'] = 'gear-bow'; setDue(s, 'dishes', dayKey(NOW + DAY), NOW); toggleFocus(s, 'dishes', NOW); savePlan(s, 'Someday', { ...s.equipped, back: 'back-royal' in BY_ID ? 'back-royal' : 'set-royal-cape' }); s.stronghold.shared = true; furnish(s, 'hearth', standing(s, 'hearth'));
  const back = validate(structuredClone(s)); for (const k of ['stronghold', 'journal', 'pets', 'plans']) assert.deepEqual(back[k], s[k], k);
  Object.assign(s, { stronghold: { rooms: { hearth: { rug: 'constructor', window: 'dec-rug-rag' }, moon: {} }, shared: 'yes' }, journal: { due: { dishes: { day: '2027-02-31', set: 1 }, __proto__x: 4 }, focus: { day: 'x', ids: 'all' } }, pets: { wear: { 'pet-cat': 'toString', dog: 'gear-bow' } }, plans: [{ id: 'a b' }, null, { id: 'ok', equipped: { hat: 'pet-cat', shirt: 7 } }] });
  const n = validate(structuredClone(s)); assert.deepEqual(n.stronghold, { rooms: {}, shared: false, home: null }); assert.deepEqual(n.journal, { due: {}, focus: { day: '', ids: [] } }); assert.deepEqual(n.pets.wear, {}); assert.equal(n.plans.length, 1); assert.equal(n.plans[0].equipped.hat, null); assert.equal(n.plans[0].equipped.shirt, DEFAULT_EQUIP.shirt);
});

// ---- Stronghold
test('every room, stage and decoration has artwork, a home and a fair way to get it', () => {
  for (const r of ROOMS) { assert.equal(r.stages.length, 3); for (let n = 1; n <= 3; n++) assert.ok(there(`hold/room-${r.id}-${n}.png`), r.id + n); }
  for (const c of DECOR) { assert.ok(there(`hold/${c.id}.png`), c.id); assert.ok(ROOMS.some(r => r.slots.some(x => fits(x, c))), `${c.id} fits nowhere`); assert.ok(c.reward ? !c.price : c.rarity === 'starter' ? c.price === 0 : c.price > 0, c.id); if (c.reward) unlocked(hero(), c.reward); }
  assert.equal(new Set([...COSMETICS.map(c => c.id), ...Object.keys(GOODS)]).size, COSMETICS.length + Object.keys(GOODS).length, 'no id is used twice');
  for (const c of Object.values(GOODS)) for (const k of Object.keys(c)) assert.ok(!/bonus|boost|xp|power|stat$/i.test(k), `${c.id} has ${k}`);
  for (const [room, first] of Object.entries(STARTING)) for (const [slot, id] of Object.entries(first)) assert.ok(fits(ROOM[room].slots.find(x => x.id === slot), HOLD[id]) && owns(hero(), id), id);
});
test('a new player has a furnished home, and rooms open and grow in order', () => {
  const s = hero(1e5, 1e6), before = openRooms(hero()).map(r => r.id); assert.ok(before.includes('hearth')); assert.ok(Object.values(standing(hero(), 'hearth')).filter(Boolean).length >= 4);
  const third = STAGES.find(c => c.stage === 3), second = HOLD[third.needs]; assert.match(buy(s, third.id, NOW).error, /comes first/); const start = s.coins; let won = 0; for (const c of [second, third]) { const r = buy(s, c.id, NOW); assert.ok(r.ok); won += r.ach.reduce((n, a) => n + a.coins, 0); } const coins = start + won; assert.equal(s.coins, coins - second.price - third.price); assert.equal(stageOf(s, third.room), 3); assert.equal(nextStage(s, third.room), null);
  assert.match(buy(s, third.id, NOW).error, /already own/); assert.equal(s.coins, coins - second.price - third.price, 'never charged twice');
});
test('decorating: only owned pieces, only where they fit, empty places allowed, and no coins move', () => {
  const s = hero(1000, 5000), was = money(s), rug = choices(s, 'hearth', 'rug').find(x => !x.own && !x.c.reward).c; assert.match(furnish(s, 'hearth', { rug: rug.id }).error, /do not own/); assert.match(furnish(s, 'hearth', { rug: 'dec-win-shutter' }).error, /does not fit/); assert.deepEqual(s.stronghold.rooms, {});
  assert.ok(furnish(s, 'hearth', { ...standing(s, 'hearth'), rug: null }).ok); assert.equal(standing(s, 'hearth').rug, null); assert.deepEqual(money(s), was);
  const closed = ROOMS.find(r => !stageOf(s, r.id)); assert.match(furnish(s, closed.id, {}).error, /not open/); assert.ok(holdings(s).all > 50);
});
test('a friend sees only what stands in the rooms', () => {
  assert.equal(cleanHold(null), null); const h = cleanHold({ stages: ['hold-hearth-2', 'nope'], rooms: { hearth: { rug: 'dec-rug-moss', window: '<img>' } }, coins: 900, email: 'x@y' }); assert.equal(h.stages.hearth, 2); assert.equal(h.rooms.hearth.rug, 'dec-rug-moss'); assert.deepEqual(Object.keys(h).sort(), ['rooms', 'stages']); assert.ok(!JSON.stringify(h).includes('<img'));
});

// ---- Quest Journal
test('a due date waits, is met by the next deed, opens again on undo, and never costs anything', () => {
  const s = hero(50, 50), day = dayKey(NOW + 2 * DAY); assert.match(setDue(s, 'dishes', dayKey(NOW - DAY), NOW).error, /today or a later/); assert.match(setDue(s, 'nope', day, NOW).error, /no longer/); assert.ok(setDue(s, 'dishes', day, NOW).ok); assert.deepEqual(dueList(s, NOW).map(d => d.id), ['dishes']);
  const late = NOW + 5 * DAY; assert.deepEqual([s.coins, s.xp], [50, 50]); assert.equal(dueList(s, late).length, 1, 'a missed day keeps waiting'); assert.ok(agenda(s, 'day', dayKey(late), late).open.some(x => x.a.id === 'dishes'));
  const r = complete(s, 'dishes', late); assert.ok(r.ok); assert.ok(met(s, 'dishes', indexToday(s, late))); assert.equal(dueList(s, late).length, 0); undo(s, r.entry.id, late + 1000); assert.equal(dueList(s, late + 2000).length, 1);
});
test('one task in three lists pays once', () => {
  const s = hero(); setDue(s, 'dishes', dayKey(NOW), NOW); toggleFocus(s, 'dishes', NOW); s.favorites.push('dishes'); for (const span of ['day', 'week', 'month']) assert.ok(agenda(s, span, dayKey(NOW), NOW, { favorites: true }).open.filter(x => x.a.id === 'dishes').length <= 1, span);
  const r = complete(s, 'dishes', NOW), paid = money(s); assert.ok(r.ok && r.entry.coins > 0); const twice = complete(s, 'dishes', NOW + 1000); assert.ok(!twice.ok || !twice.entry.coins); assert.deepEqual(money(s), paid); assert.equal(focus(s, NOW)[0].done, true); for (const span of ['day', 'week', 'month']) assert.equal(agenda(s, span, dayKey(NOW), NOW).done.length, 1);
});
test('three focus tasks a day, a clean slate tomorrow, and filters that add up', () => {
  const s = hero(); for (const id of ['dishes', 'walk', 'read']) assert.ok(toggleFocus(s, id, NOW).ok); assert.match(toggleFocus(s, 'cook', NOW).error, /Three is plenty/); assert.ok(toggleFocus(s, 'walk', NOW).ok); assert.deepEqual(focusIds(s, NOW), ['dishes', 'read']); assert.deepEqual(focusIds(s, NOW + DAY), []);
  setDue(s, 'dishes', dayKey(NOW), NOW); s.favorites.push('read'); complete(s, 'walk', NOW); const list = agenda(s, 'day', dayKey(NOW), NOW, { favorites: true }), f = o => filtered(s, list, { ...FILTERS, ...o }, NOW);
  assert.deepEqual(f({}).done.length, 1); assert.ok(f({ due: 'dated' }).open.every(x => x.due)); assert.deepEqual(f({ fav: true }).open.map(x => x.a.id), ['read']); assert.equal(f({ state: 'open' }).done.length, 0); assert.equal(f({ state: 'done' }).open.length, 0); assert.ok(f({ cat: 'home' }).open.every(x => x.a.cat === 'home'));
});
test('the calendar covers whole weeks across the ends of months, years and daylight saving', () => {
  const s = hero(); for (const day of ['2027-02-28', '2027-03-14', '2027-12-31', '2028-02-29', '2027-11-07']) { const m = calendar(s, 'month', day, NOW); assert.equal(m.length % 7, 0); assert.equal(new Set(m.map(x => x.day)).size, m.length); for (let i = 1; i < m.length; i++) assert.equal(m[i].day, shift(m[i - 1].day, 1)); assert.ok(m.some(x => x.day === day)); assert.equal(calendar(s, 'week', day, NOW).length, 7); }
});

// ---- sets
test('a set counts what is owned, asks for nothing twice, and gives its title and aura for the last piece', () => {
  for (const [id, set] of Object.entries(SETS)) {
    const s = hero(1e5, 1e6), first = set.pieces.find(p => !BY_ID[p].reward); assert.equal(new Set(set.pieces.map(p => BY_ID[p].slot)).size, set.pieces.length, id); if (!owns(s, first)) assert.ok(buy(s, first, NOW).ok);
    const half = setState(s, id); assert.ok(half.have.length >= 1 && half.all === 6); assert.ok(!owns(s, set.aura)); assert.ok(!buy(s, set.aura, NOW).ok, 'the aura is never sold');
    let got = []; for (const p of set.pieces) if (!owns(s, p)) { if (BY_ID[p].reward) continue; const r = buy(s, p, NOW); assert.ok(r.ok, p); got.push(...r.titles.map(t => t.id)); }
    if (set.pieces.every(p => owns(s, p))) { assert.ok(owns(s, set.aura), id); assert.ok(got.includes('set-' + id)); assert.ok(TITLES.find(t => t.id === 'set-' + id).name === set.title); assert.ok(setState(s, id).done); }
    const look = setLook(s.equipped, id); for (const p of set.pieces) assert.equal(look[BY_ID[p].slot], p); for (const k in SLOTS) if (look[k]) assert.equal(BY_ID[look[k]].slot, k);
  }
});

// ---- dressing room
test('trying things on changes nothing, and the bill is exact', () => {
  const s = hero(700, 1e6), was = JSON.stringify(s), eq = { ...s.equipped, hat: 'hat-tophat', back: 'set-royal-cape', aura: SETS.frost.aura }, b = bill(s, eq); assert.equal(JSON.stringify(s), was);
  assert.equal(b.total, BY_ID['hat-tophat'].price + BY_ID['set-royal-cape'].price); assert.deepEqual(b.earn.map(c => c.id), [SETS.frost.aura]); assert.equal(b.left, 700 - b.now); assert.ok(!wear(s, 'hat-tophat').ok); assert.ok(bill(s, s.equipped).owned);
  const low = bill(hero(9999, 0), { ...s.equipped, back: 'set-royal-cape' }); assert.equal(low.high.length + low.ready.length, 1); if (BY_ID['set-royal-cape'].level > 1) assert.equal(low.now, 0, 'what the level does not allow is not on the bill');
});
test('part of a look can be bought, cheapest first, and never what is locked', () => {
  const s = hero(1000, 1e6), look = { ...setLook(s.equipped, 'frost'), hat: 'journey-eternal' }, b = bill(s, look, ['bg-frost']), can = within(b.ready, s.coins), sum = can.reduce((n, c) => n + c.price, 0);
  assert.ok(can.length && sum <= 1000 && !b.enough); assert.ok(!can.some(c => c.reward || c.id === 'bg-frost')); assert.ok(!b.ready.some(c => c.id === 'journey-eternal')); assert.deepEqual(within(b.ready, 0), []);
  savePlan(s, 'Cold', look, { skip: ['bg-frost', 'nope'], set: 'frost' }); const back = validate(structuredClone(s)); assert.deepEqual([back.plans[0].skip, back.plans[0].set], [['bg-frost'], 'frost']); s.plans[0].skip = ['constructor', 4]; s.plans[0].set = 'toString'; const odd = validate(structuredClone(s)).plans[0]; assert.deepEqual([odd.skip ?? [], odd.set], [[], undefined]);
});
test('plans are kept apart from outfits, count what was bought, and can hold things not yet owned', () => {
  const s = hero(1e4, 1e6), eq = { ...s.equipped, hat: 'hat-tophat', pet: 'hat-tophat' }; assert.match(savePlan(s, '  ', eq).error, /name/); assert.ok(savePlan(s, 'Gala', eq).ok); assert.equal(s.outfits.length, 0); assert.equal(s.plans[0].equipped.pet, null, 'only a pet goes in the pet place'); assert.equal(bill(s, s.plans[0].equipped).owned, false);
  toggleWish(s, 'hat-tophat'); buy(s, 'hat-tophat', NOW); assert.deepEqual(settleWishes(s, NOW), ['hat-tophat']); assert.ok(bill(s, s.plans[0].equipped).owned); while (s.plans.length < LIMITS.plans) assert.ok(savePlan(s, 'x', eq).ok); assert.match(savePlan(s, 'more', eq).error, /Delete one/); dropPlan(s, s.plans[0].id); assert.equal(s.plans.length, LIMITS.plans - 1);
});

// ---- pets, trails, progress
test('every pet moves in its own way, answers, comes back to rest, and floats only if it can', () => {
  const ways = new Set(); for (const [id, p] of Object.entries(PETS)) {
    const run = Array.from({ length: 600 }, (_, i) => petPose(id, i * 40).join()); assert.ok(new Set(run).size > 30, `${id} stands still`); ways.add(`${p.idle}|${p.every}|${p.petted}|${p.played}`);
    for (const kind of Object.keys(EMOTES)) { const seen = Array.from({ length: 80 }, (_, i) => petPose(id, 100 + i * 40, { kind, at: 100 })); assert.ok(new Set(seen.map(String)).size > 12, `${id} ignores ${kind}`); for (const x of seen) for (const v of x.slice(0, 6)) assert.ok(Math.abs(v) <= 16, `${id} leaps out of the picture`); assert.deepEqual(petPose(id, 9e4, { kind, at: 100 }), petPose(id, 9e4)); }
  } assert.equal(ways.size, Object.keys(PETS).length, 'no two pets behave alike'); assert.deepEqual(COSMETICS.filter(c => c.slot === 'pet').map(c => c.id).sort(), Object.keys(PETS).sort());
  for (const g of Object.values(GEAR)) assert.ok(g.reward ? !g.price : g.price > 0, g.id);
});
test('every trail is painted, and every tier has a place on it', () => { assert.deepEqual(Object.keys(TRAILS).sort(), Object.keys(CATEGORIES).sort()); for (const c in TRAILS) assert.ok(there(`trails/${c}.png`), c); for (const p of PATHS) assert.equal(STOPS[p.tiers.length].length, p.tiers.length, p.id); for (const [x, y] of [...ROAD, ...Object.values(STOPS).flat()]) assert.ok(x > 0 && x < 480 && y > 100 && y < 300); });
test('Progress leads with a handful of goals that are really open and really close', () => {
  const s = hero(100, 2500); for (let i = 0; i < 8; i++) complete(s, 'dishes', NOW - i * DAY); s.purchased.push(SETS.wood.pieces[0]); const list = nextUp(s, summarize(s)); assert.ok(list.length >= 3 && list.length <= 6);
  for (const x of list) { assert.ok(x.value < x.target, x.name); if (x.kind === 'achievement') assert.ok(!s.achievements[x.id] && ACHIEVEMENTS.some(a => a.id === x.id)); } for (let i = 1; i < list.length; i++) assert.ok(list[i].part <= list[i - 1].part); assert.ok(nextUp(newSave(NOW), summarize(newSave(NOW))).length, 'also for somebody brand new');
});
test('asking for the same day again after the task was done is a new date, with a marker', () => {
  const s = hero(), day = shift(dayKey(NOW), 1), marks = () => calendar(s, 'month', day, NOW + 9e3).filter(x => x.due).map(x => x.day); setDue(s, 'water', day, NOW); assert.deepEqual(marks(), [day]);
  const r = complete(s, 'water', NOW + 1e3); assert.deepEqual(marks(), []); assert.equal(dueOf(s, 'water', NOW + 2e3), ''); undo(s, r.entry.id, NOW + 2e3); assert.deepEqual(marks(), [day], 'undo brings it back');
  complete(s, 'water', NOW + 3e3); setDue(s, 'water', day, NOW + 4e3); assert.deepEqual(marks(), [day], 'and so does asking again'); setDue(s, 'water', shift(day, 40), NOW + 5e3); assert.deepEqual(marks(), []); assert.equal(dueList(s, NOW + 6e3)[0].day, shift(day, 40));
});
test('only things from the shop count for Keeper of Treasures, and a player who has it keeps it', () => {
  const s = hero(1e6, 1e6), a = ACHIEVEMENTS.find(x => x.id === 'collector'); s.purchased.push('hold-garden', 'hold-hearth-2', 'gear-bow', 'dec-books'); assert.equal(a.value(summarize(s)), 0); assert.ok(buy(s, 'hat-tophat', NOW).ok); assert.equal(a.value(summarize(s)), 1);
  s.achievements.collector = NOW - DAY; const coins = s.coins, back = validate(structuredClone(s)); assert.equal(back.achievements.collector, NOW - DAY); assert.equal(back.coins, coins);
});
test('a card on Progress leads to what it promises', () => {
  const s = hero(0, 1000); let n = 0; for (let xp = 0; xp < 60000; xp += 500) { s.xp = xp; const h = nextUp(s, summarize(s), 20).find(x => x.kind === 'hero'); if (!h) continue; n++; if (h.item) { assert.equal(h.prize, BY_ID[h.item].name); assert.equal(BY_ID[h.item].reward.level, h.target); } else assert.match(h.prize, /title/); } assert.ok(n > 5);
  const ten = COSMETICS.find(c => c.reward?.level === 10); assert.equal(ten.name, 'Citadel in the Clouds');
});

// ---- every set, in every state of being collected
test('all sets: the price is the missing pieces, the scene is extra, and the prize needs every piece and nothing else', () => {
  assert.equal(Object.keys(SETS).length, 8); assert.equal(Object.values(SETS).filter(x => x.first).length, 3);
  for (const [id, set] of Object.entries(SETS)) {
    const total = list => list.reduce((n, x) => n + BY_ID[x].price, 0), slots = set.pieces.map(x => BY_ID[x].slot); assert.equal(set.pieces.length, 6, id); assert.equal(new Set(slots).size, 6, `${id} has one piece for each place`); assert.ok(!slots.includes('background')); assert.deepEqual(BY_ID[set.aura].reward, { set: id }); assert.ok(TITLES.find(t => t.set === id)); assert.ok(set.pieces.every(x => !BY_ID[x].reward));
    for (const scene of set.background ? [false, true] : [false]) for (const have of [0, 2, 6]) {
      const s = hero(1e5, 1e5); s.purchased.push(...set.pieces.slice(0, have), ...(scene ? [set.background] : [])); const look = setLook(s.equipped, id, false), skip = set.background && !scene ? [set.background] : [], b = bill(s, look, skip), missing = set.pieces.filter(x => !owns(s, x)), st = setState(s, id);
      assert.equal(st.left, total(missing), `${id} ${have}`); assert.equal(b.total, total(missing), `${id} ${have} ${scene}`); assert.deepEqual(b.ready.map(c => c.id).sort(), [...missing].sort()); assert.equal(st.done, have === 6);
      if (set.background && !scene) { assert.ok(!b.ready.some(c => c.id === set.background)); assert.equal(bill(s, look).total, total(missing) + BY_ID[set.background].price, 'ticked, it is added'); }
      const was = s.coins; let won = 0; for (const c of b.ready) { const r = buy(s, c.id, NOW); assert.ok(r.ok, c.id); won += r.ach.reduce((n, a) => n + a.coins, 0); assert.ok(buy(s, c.id, NOW).error, 'never charged twice'); } assert.equal(s.coins, was - total(missing) + won); assert.ok(owns(s, set.aura)); if (have === 6) assert.equal(s.purchased.length, 6 + (scene ? 1 : 0));
    }
  }
});
test('the first sets cost what a first week brings, and stay far below the grand ones', () => {
  const cost = x => x.pieces.reduce((n, p) => n + BY_ID[p].price, 0), first = Object.values(SETS).filter(x => x.first), grand = Object.values(SETS).filter(x => !x.first);
  for (const x of first) { assert.ok(cost(x) >= 300 && cost(x) <= 450, `${x.name} ${cost(x)}`); for (const p of x.pieces) assert.ok(BY_ID[p].level <= 2 && BY_ID[p].price <= 100, p); } assert.ok(Math.min(...grand.map(cost)) > 4 * Math.max(...first.map(cost)));
});
test('every pet has ways, words and a favorite thing of its own', async () => {
  const { signsFor } = await import('../js/ui/petmoves.js'), ids = Object.keys(PETS), says = [];
  for (const id of ids) { const p = PETS[id]; for (const k of ['petted', 'played']) { assert.ok(p.says[k].length >= 6, id); assert.equal(new Set(p.says[k]).size, p.says[k].length); assert.ok(signsFor(id, k).length >= 2); } says.push(...new Set([...p.says.petted, ...p.says.played])); assert.ok(HOLD[p.loves] && ['toy', 'petbed'].includes(HOLD[p.loves].kind), `${id} loves ${p.loves}`); }
  assert.equal(new Set(says).size, says.length, 'no two pets share a line');
  assert.equal(new Set(ids.map(id => [PETS[id].idle, PETS[id].petted, PETS[id].played].join())).size, ids.length, 'each has its own mix of moves'); assert.equal(new Set(ids.map(id => PETS[id].played)).size, ids.length, 'and its own way to play');
});
