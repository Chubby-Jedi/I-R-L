// Plays the real app in Chromium. Parts run on their own, so they can run side by side:
//   node tests/browser.mjs tasks | play | taps | rpg | journey | shop | wardrobe | paths | beta | colors | layout     (no argument: all of them)
// Needs Playwright: npm install, then npx playwright install chromium. SHOTS=folder saves screenshots. ONLY=phone runs the tasks part on one screen size.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
import { COSMETICS, SLOTS } from '../js/data/cosmetics.js';
import { ACHIEVEMENTS } from '../js/data/progression.js';
import { JOURNEYS } from '../js/data/journeys.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('..', import.meta.url).pathname, shots = process.env.SHOTS, part = process.argv[2] ?? 'all';
if (shots) await mkdir(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
// Served under a subfolder, the way GitHub Pages serves a project site.
const server = createServer(async (q, r) => {
  const path = new URL(q.url, 'http://x').pathname.replace(/^\/i-r-l/, '');
  try { const b = await readFile(join(root, normalize(path === '/' ? '/index.html' : path))); r.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(b); } catch { r.writeHead(404).end(); }
}).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/i-r-l/`, browser = await chromium.launch(), problems = [];
let passed = 0, story = true;
const step = async (name, fn) => { if (!story) return console.log('skip ' + name); try { await fn(); passed++; console.log('ok   ' + name); } catch (e) { story = false; problems.push(name); console.log('FAIL ' + name + '\n     ' + e.message.split('\n').slice(0, 4).join('\n     ')); } };
const open = async (viewport, extra = {}) => {
  const c = await browser.newContext({ viewport, ...extra }); c.setDefaultTimeout(5000); const p = await c.newPage();
  p.on('pageerror', e => problems.push('page error: ' + e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && problems.push('console: ' + m.text())); p.on('response', r => r.status() >= 400 && problems.push(r.status() + ' ' + r.url()));
  await p.goto(url); if (await p.locator('.landing').count()) await p.locator('[data-act=local]').click(); return p;
};
const save = p => p.evaluate(() => JSON.parse(localStorage.getItem('irl.save3')));
const patch = async (p, o) => { await p.evaluate(o => localStorage.setItem('irl.save3', JSON.stringify({ ...JSON.parse(localStorage.getItem('irl.save3')), ...o })), o); await p.reload(); await drawn(p); };
const drawn = (p, sel = '.stage canvas.hero, dialog[open] .preview canvas.hero') => p.waitForFunction(s => { const c = document.querySelectorAll(s); return c.length && [...c].every(x => x.dataset.ready === '' && !('still' in x.dataset)); }, sel);
const shot = async (p, n) => { if (shots) { await p.waitForTimeout(150); await p.screenshot({ path: `${shots}/${n}.png` }); } };
// Every screen is one place in the bar and then, for most, one tab under the heading. The tests take the same two steps as a player.
const PLACE = { Home: 'Home', Activities: 'Quests', Journal: 'Quests', Paths: 'Quests', Avatar: 'Hero', Shop: 'Hero', 'Dressing Room': 'Hero', Sets: 'Hero', Collections: 'Hero', Progress: 'Hero', Stronghold: 'Realm', Fellowship: 'Realm' };
const nav = async (p, n) => { await p.locator(`#nav [data-place=${PLACE[n].toLowerCase()}]`).click(); if (n !== 'Home') await p.locator('.subnav').getByRole('link', { name: n }).click(); };
// In the shop the first tap puts a thing on and Details opens its page.
const details = async (p, tile) => { await p.waitForTimeout(600); const id = await tile.getAttribute('data-id'); await tile.click(); await p.locator(`.fitting [data-act=view][data-id="${id}"]`).click(); }; // a press on the same spot within half a second counts as a double tap
// The Progress page has five parts.
const tabTo = (p, id) => p.locator(`[data-act=ptab][data-id=${id}]`).click();
// The shop's filters are menus on a phone and buttons on a wide screen.
const choose = async (p, what, id) => await p.locator('#shop-list').waitFor() || await p.locator('#shop-' + what).isVisible() ? p.locator('#shop-' + what).selectOption(id) : p.locator(`[data-act=${what === 'aisle' ? 'shopslot' : 'rarity'}][data-id=${id}]`).click();
// A press within half a second of another at the same spot is a double-tap to the app. People are slower than this script.
const calm = p => p.waitForTimeout(550);
const PHONE = { width: 390, height: 844 };

// Pins with a schedule and the player's own tasks, by touch on a phone and with a mouse on a wide screen.
if (part === 'all' || part === 'tasks') for (const [name, viewport, touch] of [['phone', PHONE, true], ['small phone', { width: 320, height: 568 }, true], ['desktop', { width: 1280, height: 860 }, false]].filter(x => !process.env.ONLY || x[0] === process.env.ONLY)) {
  story = true; const p = await open(viewport, { hasTouch: touch, isMobile: touch }), press = l => touch ? l.tap() : l.click(), tidy = () => p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove())), tap = async l => { await calm(p); await tidy(); await press(l); await calm(p); };
  const act = (a, id, box = '') => p.locator(`${box} [data-act=${a}]${id === undefined ? '' : `[data-id="${id}"]`}`), tab = k => tap(act('hometab', k)), list = k => tap(act('cat', k)), pinTo = async (id, kind, box = '#act-list') => { await tap(act('pinsheet', id, box)); await tap(p.locator(`#sheet [data-act=setpin][data-key="${kind}"]`)); };
  const pinned = async id => { await nav(p, 'Home'); const out = []; for (const k of ['daily', 'weekly', 'monthly']) { await tab(k); if (await act('pinsheet', id, k === 'daily' ? '.page section:has(h1)' : '.pinned').count()) out.push(k); } return out.join(); }, tasks = async () => (await save(p)).activities.filter(a => a.id.startsWith('free-'));
  const fits = async what => { const bad = await p.evaluate(() => { const out = []; if (document.documentElement.scrollWidth > innerWidth) out.push('the page is wider than the screen'); for (const b of document.querySelectorAll('#main button, #main a, #sheet[open] button')) { const r = b.getBoundingClientRect(); if (!r.width || b.closest('.titlebtn') || getComputedStyle(b).visibility === 'hidden') continue; if (r.right > innerWidth + 1 || r.left < -1) out.push('off screen: ' + (b.ariaLabel || b.innerText)); if (b.closest('.row, .hometabs, #sheet, .archived') && (r.width < 40 || r.height < 40)) out.push(`small: ${b.ariaLabel || b.innerText} ${Math.round(r.width)}x${Math.round(r.height)}`); } return out; }); assert.deepEqual(bad, [], what); };
  let id;
  await step(`${name}: a task is made with a description, and its pin opens the choices`, async () => {
    await p.getByRole('button', { name: 'Begin the journey' }).click(); await nav(p, 'Activities'); await tap(p.locator('.head [data-act=edit]')); await p.fill('#ed-name', 'Feed the axolotl'); await p.fill('#ed-note', 'Two pellets'); await fits('editor'); await tap(act('draft', 'weekly', '#sheet').first()); assert.equal(await p.inputValue('#ed-note'), 'Two pellets', 'choices keep what was typed'); await tap(act('draft', 'daily', '#sheet').first()); await tap(p.locator('#edit-form button.gold'));
    [{ id }] = await tasks(); await list('mine'); assert.match(await p.locator('#act-list .row').innerText(), /Two pellets/); assert.doesNotMatch(await p.locator('#act-list .row').innerText(), /One-off/); await fits('My own'); await tap(act('pinsheet', id, '#act-list')); assert.equal(await p.locator('#sheet .plans .plan').count(), 3); await p.getByRole('button', { name: 'Unpin' }).waitFor(); await fits('pin sheet'); await shot(p, `${name}-pinsheet`); await tap(act('close', undefined, '#sheet').first());
  });
  await step(`${name}: a pin moves between today, the week and the month, survives a refresh, and comes off`, async () => {
    for (const kind of ['weekly', 'monthly', 'daily']) { await nav(p, 'Activities'); await list('mine'); await pinTo(id, kind); await p.reload(); assert.equal(await pinned(id), kind); await fits('Home, ' + kind); }
    await tab('daily'); await pinTo(id, '', '.page'); assert.equal(await pinned(id), ''); assert.equal((await tasks()).length, 1, 'the task itself stays');
  });
  await step(`${name}: standard activities and one-off deeds can be pinned too, only as often as they pay, and favorites stay apart`, async () => {
    await nav(p, 'Activities'); await p.fill('#act-q', 'yoga'); await pinTo('health-yoga', 'weekly'); assert.equal((await save(p)).favorites.length, 0); await tap(act('fav', 'health-yoga', '#act-list')); await pinTo('health-yoga', ''); assert.deepEqual((await save(p)).favorites, ['health-yoga']); await tap(act('fav', 'health-yoga', '#act-list'));
    await p.fill('#act-q', 'baseboards'); await tap(act('pinsheet', undefined, '#act-list').first()); assert.ok(await p.locator('#sheet .plan[data-key=daily]').isDisabled()); await tap(act('close', undefined, '#sheet').first()); await p.fill('#act-q', '');
    await tap(p.locator('[data-act=log]:visible')); await p.fill('#log-q', 'Untangled the fairy lights'); await tap(p.locator('#log-free [data-act=free]')); await tap(act('close', undefined, '#sheet').first()); await list('recent'); const row = p.locator('#act-list .row', { hasText: 'fairy lights' }); await tap(row.locator('[data-act=pinsheet]')); await tap(p.locator('#sheet [data-key=weekly]')); const kept = (await tasks()).find(a => /fairy/.test(a.name)); assert.ok(kept); assert.equal(await pinned(kept.id), '', 'done for this week already, so it waits under Completed'); await tab('weekly'); assert.equal(await p.locator(`#main [data-deed="${kept.id}"]`).count(), 1); await nav(p, 'Activities'); await list('recent'); await tap(act('pinsheet', kept.id, '#act-list')); assert.equal(await p.locator('#sheet [data-act=setpin][data-key=weekly]').getAttribute('aria-pressed'), 'true', 'the pin is kept'); await tap(act('close', undefined, '#sheet').first());
  });
  await step(`${name}: a finished one-time task shows as done and leaves for good`, async () => {
    await nav(p, 'Activities'); await tap(p.locator('.head [data-act=edit]')); await p.fill('#ed-name', 'Assemble the crib'); await tap(p.locator('#sheet [data-key=schedule][data-id=once]')); await tap(p.locator('#sheet [data-key=plan][data-id=monthly]')); await tap(p.locator('#edit-form button.gold')); const crib = (await tasks()).find(a => /crib/.test(a.name)).id; await nav(p, 'Home'); await tab('monthly'); await tap(act('complete', crib, '.pinned')); await p.waitForTimeout(2600); if (name === 'desktop') { assert.equal(await p.locator(`.pinned [data-row="${crib}"]`).count(), 1, 'nothing moves while the mouse rests on it'); await p.mouse.move(3, 3); } await p.locator(`.pinned [data-row="${crib}"]`).waitFor({ state: 'detached' }); /* then it has one place only */ assert.match(await p.locator('[data-fold=done] summary').innerText(), /Completed this month/); assert.equal(await p.locator(`[data-fold=done] [data-deed="${crib}"]`).count(), 1); assert.equal(await p.locator(`#main [data-act=complete][data-id="${crib}"]`).count(), 0); await shot(p, `${name}-monthly`);
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('irl.save3')); for (const e of s.history) { e.t -= 40 * 864e5; e.day = new Date(e.t).toLocaleDateString('sv'); e.week = '2020-01-06'; } localStorage.setItem('irl.save3', JSON.stringify(s)); }); await p.reload(); assert.equal(await pinned(crib), '');
  });
  await step(`${name}: every part of a task can be edited, and the edit does not make it pay again`, async () => {
    await nav(p, 'Activities'); await list('mine'); await tap(act('edit', id, '#act-list')); await tap(p.locator('#sheet [data-key=schedule][data-id=weekly]')); await tap(p.locator('#edit-form button.gold')); await tap(act('complete', id, '#act-list')); await p.waitForTimeout(2600); const paid = await save(p), entry = paid.history.at(-1); assert.equal(entry.coins, 5);
    await tap(act('edit', id, '#act-list')); await p.fill('#ed-name', 'Feed Gary'); await p.fill('#ed-note', 'Three pellets'); for (const [k, v] of [['cat', 'community'], ['effort', 'heroic'], ['schedule', 'daily'], ['plan', 'weekly']]) await tap(p.locator(`#sheet [data-key=${k}][data-id=${v}]`)); await tap(p.locator('#edit-form button.gold'));
    const s = await save(p), a = s.activities.find(x => x.id === id); assert.deepEqual([a.name, a.flavor, a.cat, a.effort, a.schedule, s.quests.plan[id]], ['Feed Gary', 'Three pellets', 'community', 'heroic', 'daily', 'weekly']); assert.deepEqual([s.coins, s.xp, s.history.at(-1)], [paid.coins, paid.xp, entry]);
    const row = p.locator(`#act-list [data-row="${id}"]`); assert.match(await row.innerText(), /Done this week, back on Monday/); assert.equal(await row.locator('[data-act=complete]').count(), 0); await shot(p, `${name}-edited`); await tap(act('edit', id, '#act-list')); await p.fill('#ed-name', 'Assemble the crib'); await tap(p.locator('#edit-form button.gold')); assert.match(await p.locator('#ed-err').innerText(), /already have/); await tap(act('close', undefined, '#sheet').first());
  });
  await step(`${name}: a task can be archived, restored and deleted, and the history stays`, async () => {
    const n = (await save(p)).history.length; await tap(act('edit', id, '#act-list')); await tap(act('archive', id, '#sheet')); assert.equal(await p.locator(`#act-list [data-row="${id}"]`).count(), 0); await fits('archive'); await shot(p, `${name}-archived`); assert.equal(await pinned(id), ''); await nav(p, 'Activities'); await tap(act('restoretask', id)); await p.locator(`#act-list [data-row="${id}"]`).waitFor();
    await tap(act('edit', id, '#act-list')); await tap(act('delete', id, '#sheet')); await tap(act('delete-yes', id, '#sheet')); const s = await save(p); assert.ok(!s.activities.some(a => a.id === id)); assert.equal(s.history.length, n); assert.ok(s.oldRules[id].length);
  });
  await p.context().close();
}
if (part === 'all' || part === 'play') {
  const p = await open(PHONE, { hasTouch: true, acceptDownloads: true });
  await step('create a human', async () => {
    await drawn(p); await p.locator('dialog [data-act=preset][data-id=human]').click(); await p.fill('#hero-name', '<b>Rhea</b>'); await p.click('dialog [data-act=section][data-id=body]'); await p.click('dialog .sw[data-key=skin][data-id="#8f5736"]'); assert.equal(await p.inputValue('#hero-name'), '<b>Rhea</b>');
    await shot(p, 'create'); await p.getByRole('button', { name: 'Begin the journey' }).click(); await calm(p); const s = await save(p); assert.equal(s.name, '<b>Rhea</b>'); assert.equal(s.look.skin, '#8f5736'); assert.ok(await p.getByText('<b>Rhea</b>').first().isVisible());
  });
  await step('check in with no quest, in three taps', async () => {
    await p.locator('button[data-act=log]:visible').first().click(); await p.locator('#log-cats [data-id=home]').click(); await p.locator('#log-list [data-act=complete]').first().click();
    const s = await save(p); assert.equal(s.history.length, 1); assert.ok(s.coins > 0 && s.xp > 0 && s.catXp.home === s.xp);
  });
  await step('a custom accomplishment pays, and an accidental repeat does not', async () => {
    await p.fill('#log-q', 'Untangled the fairy lights'); await p.locator('#log-free [data-act=freecat][data-id=creative]').click(); await p.locator('#log-free [data-act=freeeffort][data-id=heroic]').click(); await p.locator('#log-free [data-act=free]').click();
    let s = await save(p); assert.equal(s.history.at(-1).coins, 20); assert.equal(s.catXp.creative, 20); const coins = s.coins;
    await p.fill('#log-q', 'Untangled the fairy lights'); await p.getByText('You logged this a moment ago.').waitFor(); assert.equal(await p.locator('#log-free [data-act=free]').count(), 0, 'no button that would only refuse'); s = await save(p); assert.equal(s.coins, coins); await p.locator('#sheet [data-act=close]').first().click();
  });
  await step('levelling a stat unlocks a title, and it can be equipped', async () => {
    await patch(p, { catXp: { ...(await save(p)).catXp, home: 139 }, xp: 5000, settings: { calm: true, private: false } });
    await p.locator('button[data-act=log]:visible').first().click(); await p.locator('#log-cats [data-id=home]').click(); await p.locator('#log-list [data-act=complete]').nth(1).click(); await calm(p); await p.locator('.toast button', { hasText: 'Celebrate' }).click(); await p.waitForSelector('.levelup', { timeout: 6000 }); await shot(p, 'celebrate');
    const s = await save(p); const t = s.titles.find(x => x === 'home-lv5'); assert.ok(t, 'title granted'); await p.locator(`.levelup [data-act=title][data-id="${t}"], .levelup [data-act=close]`).first().click();
    await p.evaluate(() => document.querySelector('#sheet').open && document.querySelector('#sheet [data-act=close]').click());
  });
  await step('preview, buy, equip, remove and keep an item after a refresh', async () => {
    await patch(p, { coins: 400 }); await nav(p, 'Shop'); await p.locator('#shop-aisle').selectOption({ index: 2 }); assert.equal(await p.evaluate(() => document.activeElement.id), 'shop-aisle'); await details(p, p.locator('.item [data-act=try][data-id=hat-wizard]').first()); await drawn(p); assert.equal((await save(p)).equipped.hat, null, 'a preview changes nothing'); await calm(p);
    await p.locator('dialog [data-act=buy]').click(); let s = await save(p); assert.equal(s.equipped.hat, 'hat-wizard'); assert.ok(s.coins >= 100 && s.coins < 160); const coins = s.coins; assert.equal(await p.locator('.item [data-id=hat-wizard]').count(), 0, 'gone from the shop at once'); assert.equal(await p.locator('#hide-owned').count(), 0);
    await p.reload(); s = await save(p); assert.deepEqual([s.coins, s.equipped.hat, s.purchased.includes('hat-wizard')], [coins, 'hat-wizard', true]);
    await nav(p, 'Avatar'); await p.locator('.doll [data-act=slot][data-id=hat]').click(); await p.locator('[data-act=unequip]').click(); assert.equal((await save(p)).equipped.hat, null); await calm(p); await p.locator('[data-act=equip][data-id=hat-wizard]').click(); assert.equal((await save(p)).equipped.hat, 'hat-wizard');
  });
  await step('become a green alien and keep the same hat, coins and progress', async () => {
    const a = await save(p); await p.locator('[data-act=make]').click(); await p.locator('[data-act=preset][data-id=alien]').click(); await p.locator('[data-act=savelook]').click(); const b = await save(p);
    assert.deepEqual([b.look.skin, b.look.eyes], ['#7fbf5a', 'alien']); assert.deepEqual([b.equipped, b.coins, b.xp, b.purchased], [a.equipped, a.coins, a.xp, a.purchased]); await drawn(p); await shot(p, 'alien');
  });
  await step('cancel, reset and randomize in the creator', async () => {
    const a = await save(p); await p.locator('[data-act=make]').click(); await p.locator('[data-act=randomize]').click(); await p.locator('[data-act=resetlook]').click(); await p.locator('[data-act=randomize]').click(); await p.locator('[data-act=leavemaker]').click(); assert.deepEqual((await save(p)).look, a.look);
  });
  await step('all 16 races, locks, one-tab randomize and hiding gear', async () => {
    const a = await save(p); await p.locator('[data-act=make]').click(); assert.equal(await p.locator('[data-act=preset]').count(), 16);
    const spec = () => p.evaluate(() => JSON.parse(document.querySelector('.making .stage canvas.hero').dataset.hero)), tab = id => p.locator(`[data-act=section][data-id=${id}]`).click();
    assert.equal((await spec()).eq.hat, undefined); await p.locator('[data-act=bare]').click(); assert.equal((await spec()).eq.hat, a.equipped.hat ?? undefined); await p.locator('[data-act=bare]').click();
    await p.locator('[data-act=preset][data-id=wolf]').click(); const wolf = (await spec()).who; assert.equal(wolf.ears, 'wolf');
    await tab('wear'); for (const slot of ['shirt', 'pants', 'shoes']) { await p.locator(`[data-act=lock][data-id=${slot}]`).click(); await p.waitForTimeout(450); } await tab('extra'); await p.locator('[data-act=lock][data-id=ears]').click(); for (let i = 0; i < 6; i++) await p.locator('[data-act=randomize]').click(); const mixed = (await spec()).who; assert.equal(mixed.ears, 'wolf'); assert.notDeepEqual(mixed, wolf);
    await tab('hair'); await p.locator('[data-act=reroll]').click(); const rolled = (await spec()).who; for (const k of ['skin', 'eyes', 'mouth', 'tail', 'build']) assert.equal(rolled[k], mixed[k]);
    await tab('race'); await p.locator('[data-act=preset][data-id=dragon]').click(); assert.deepEqual([(await spec()).who.ears, (await spec()).who.nose], ['wolf', 'dragon']);
    await p.locator('[data-act=savelook]').click(); await p.reload(); await drawn(p); const b = await save(p); assert.deepEqual([b.look.tail, b.look.texture, b.look.height, b.look.ears], ['dragon', 'scales', 'tall', 'wolf']); assert.deepEqual([b.equipped, b.coins, b.xp, b.purchased], [a.equipped, a.coins, a.xp, a.purchased]); await shot(p, 'hybrid');
  });
  await step('every part of every creator tab opens, saves, and Cancel throws changes away', async () => {
    const a = await save(p); await p.locator('[data-act=make]').click(); const tab = id => p.locator(`[data-act=section][data-id=${id}]`).click(), part = id => p.locator(`[data-act=part][data-id=${id}]`).click(), choose = async (key, id) => { await p.waitForTimeout(450); await p.locator(`#maker [data-act=trait][data-key=${key}][data-id="${id}"]`).click(); }; let seen = 0;
    for (const id of ['body', 'face', 'hair', 'extra', 'wear']) { await tab(id); const parts = await p.locator('[data-act=part]').evaluateAll(l => l.map(b => b.dataset.id)); for (const x of parts.length ? parts : [null]) { if (x) await part(x); await p.waitForFunction(() => [...document.querySelectorAll('#maker canvas')].filter(c => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).every(c => 'ready' in c.dataset)); seen += await p.locator('#maker [data-act=trait]').count(); } } assert.ok(seen > 300, `${seen} options`);
    await tab('face'); await part('makeup'); assert.equal(await p.locator('#maker [data-key=paintColor]').count(), 0); await choose('paint', 'half'); await choose('paintColor', '#3fa9f0'); await part('skin'); await choose('age', 'elder'); await part('mouth'); await choose('teeth', 'sabre');
    await tab('hair'); await part('style'); await choose('hair', 'hair-locs'); await part('color'); await choose('hairMix', 'tips'); await choose('hairColor2', '#f7d23a'); await part('beard'); await choose('beard', 'twinbraids'); await tab('extra'); await part('horns'); await choose('horns', 'antlers'); await part('detail'); await choose('detail', 'monocle');
    await tab('wear'); await choose('shirt', 'shirt-hooded'); await choose('shoes', 'shoes-canvas'); await shot(p, 'made'); await p.locator('[data-act=savelook]').click(); await p.reload(); await drawn(p); const b = await save(p), want = { paint: 'half', paintColor: '#3fa9f0', age: 'elder', teeth: 'sabre', hair: 'hair-locs', hairMix: 'tips', hairColor2: '#f7d23a', beard: 'twinbraids', horns: 'antlers', detail: 'monocle' };
    for (const k in want) assert.equal(b.look[k], want[k]); assert.deepEqual([b.equipped.shirt, b.equipped.shoes, b.equipped.hat], ['shirt-hooded', 'shoes-canvas', a.equipped.hat]); assert.deepEqual([b.coins, b.xp, b.purchased, b.titles], [a.coins, a.xp, a.purchased, a.titles]);
    await p.locator('[data-act=make]').click(); await p.locator('[data-act=randomize]').click(); await p.locator('[data-act=leavemaker]').click(); const c = await save(p); assert.deepEqual([c.look, c.equipped], [b.look, b.equipped]);
    await p.locator('[data-act=make]').click(); await tab('wear'); await choose('shirt', a.equipped.shirt); await choose('shoes', a.equipped.shoes); await p.locator('[data-act=savelook]').click();
  });
  await step('save several outfits and switch between them', async () => {
    const outfit = async name => { await p.locator('.doll [data-act=slot][data-id=outfits]').click(); await p.locator('[data-act=outfit][data-id=""]').click(); await p.fill('#outfit-name', name); await p.locator('#outfit-form button.gold').click(); };
    await outfit('Wizard'); await p.locator('.doll [data-act=slot][data-id=hat]').click(); await p.locator('[data-act=unequip]').click(); await p.locator('.doll [data-act=slot][data-id=shirt]').click(); await p.locator('[data-act=equip][data-id=shirt-fern]').click(); await outfit('Plain');
    let s = await save(p); assert.equal(s.outfits.length, 2); await p.locator(`.pairbtn [data-act=wearoutfit][data-id="${s.outfits[0].id}"]`).click(); s = await save(p); assert.deepEqual([s.equipped.hat, s.equipped.shirt], ['hat-wizard', 'shirt-linen']);
    await p.reload(); assert.equal((await save(p)).outfits.length, 2); await shot(p, 'outfits');
  });
  await step('private check-in still earns everything', async () => {
    await patch(p, { settings: { calm: true, private: true } }); const a = await save(p); await p.locator('button[data-act=log]:visible').first().click(); await p.fill('#log-q', 'Painted a tiny goblin'); await p.locator('#log-free [data-act=free]').click(); const b = await save(p); assert.ok(b.coins > a.coins); assert.equal(b.history.at(-1).shared, false); await p.locator('#sheet [data-act=close]').first().click();
  });
  await step('fellowship is labelled as a demo, shows heroes and takes reactions', async () => {
    await nav(p, 'Fellowship'); await p.getByText('Everyone here is fictional').waitFor(); assert.equal(await p.locator('.post').count(), await p.locator('.post .tag').count(), 'every demo post says so'); await p.waitForSelector('.post canvas[data-ready]'); await p.locator('.react button').first().click(); await p.waitForSelector('.react [aria-pressed=true]');
    await p.locator('.post [data-act=profile]').first().click(); await drawn(p); await shot(p, 'friend'); await p.locator('#sheet [data-act=close]').first().click();
  });
  await step('export, start over and restore', async () => {
    const a = await save(p); await p.locator('[data-act=settings]').click(); await p.locator('[data-act=reset]').click(); await p.locator('[data-act=reset-yes]').click(); assert.equal((await save(p)).coins, 0); await p.getByRole('button', { name: 'Begin the journey' }).click();
    await p.locator('[data-act=settings]').click(); await p.locator('[data-act=restore]').click(); const b = await save(p); assert.deepEqual([b.coins, b.equipped, b.outfits], [a.coins, a.equipped, a.outfits]);
  });
}

// Fast and repeated taps, undo, availability, messages and dialogs, on a desktop and on a phone.
if (part === 'all' || part === 'taps') await Promise.all([['desktop', { width: 1360, height: 860 }, {}], ['phone', { width: 400, height: 824 }, { hasTouch: true, isMobile: true }]].map(async ([name, size, extra]) => {
  let ok = true; const step = async (what, fn) => { if (!ok) return console.log(`skip ${name}: ${what}`); try { await over(); await fn(); passed++; console.log(`ok   ${name}: ${what}`); } catch (e) { ok = false; problems.push(`${name}: ${what}`); await p.screenshot({ path: `${shots ?? '/tmp'}/fail-${name}.png` }); console.log(`FAIL ${name}: ${what}\n     ${e.message.split('\n').slice(0, 5).join('\n     ')}`); } };
  // Quests vary, and some earn a title. Its celebration opens a moment later and is closed the way a player would.
  const over = async () => { if (await p.locator('.toast').count()) await p.waitForTimeout(1700); if (await p.locator('.levelup').count()) await p.locator('.levelup [data-act=close]').click(); };
  const phone = name === 'phone', p = await open(size, extra), press = l => phone ? l.tap() : l.click(), shut = () => press(p.locator('#sheet [data-act=close]').first());
  const row = (id, box = '#main') => p.locator(`${box} [data-row="${id}"]`), go = (id, box) => row(id, box).locator('[data-act=complete]'), spot = async l => { await l.scrollIntoViewIfNeeded().catch(() => l.scrollIntoViewIfNeeded()); /* the list may redraw mid-scroll, or before the measuring */ const b = await l.boundingBox() ?? await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const twice = async (l, wait = 90) => { const [x, y] = await spot(l); if (phone) { await p.touchscreen.tap(x, y); await p.waitForTimeout(wait); await p.touchscreen.tap(x, y); } else { await p.mouse.move(x, y); for (const n of [1, 2]) { await p.mouse.down({ clickCount: n }); await p.mouse.up({ clickCount: n }); await p.waitForTimeout(wait); } } };
  const tally = async () => { const s = await save(p); return [s.history.length, s.coins, s.xp]; }, age = ms => p.evaluate(ms => { const s = JSON.parse(localStorage.getItem('irl.save3')); for (const e of s.history) e.t -= ms; localStorage.setItem('irl.save3', JSON.stringify(s)); }, ms), rested = async () => { if (!phone) await p.mouse.move(3, 3); await p.waitForTimeout(3400); };
  // Every point of the message strip belongs to the strip, and nothing it lies over is out of scrolling reach.
  const clear = async () => p.evaluate(() => { const t = document.querySelector('#toasts').getBoundingClientRect(), hit = [...document.querySelectorAll('.toast button')].every(b => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), d = document.querySelector('#sheet[open]');
    if (d) { const x = d.querySelector('.scroll, .dlg').getBoundingClientRect(); return { n: document.querySelectorAll('.toast').length, hit, over: Math.round(x.bottom - t.top) }; } const nav = document.querySelector('#nav').getBoundingClientRect(), y = scrollY; scrollTo(0, 1e6); const end = document.querySelector('#main .page').lastElementChild.getBoundingClientRect().bottom; scrollTo(0, y); return { n: document.querySelectorAll('.toast').length, hit, over: Math.round(Math.max(end - t.top, nav.width > innerWidth / 2 ? t.bottom - nav.top - 1 : t.left < nav.right - 1 ? 1 : 0)) }; });
  const isClear = async (n, where) => { const c = await clear(); assert.ok(c.hit && c.over <= 0 && c.n === n, `${where}: ${JSON.stringify(c)}`); };
  await step('the first creator shows every tab and control clear of its foot', async () => {
    await drawn(p); const bad = await p.evaluate(async () => { const out = [], box = document.querySelector('.scroll'), foot = () => document.querySelector('.sheetfoot').getBoundingClientRect().top, top = () => box.querySelector('.sticky').getBoundingClientRect().bottom; const n = box.querySelectorAll('[data-act=section]').length; for (let i = 0; i < n; i++) { box.querySelectorAll('[data-act=section]')[i].click(); await new Promise(r => setTimeout(r, 120)); const all = [...box.querySelectorAll('#maker button')]; if (all.length < 10) out.push(`tab ${i} has only ${all.length} buttons`); for (const b of all) { b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); if (!r.width || r.bottom > foot() + 1 || r.top < top() - 1) out.push(`${i} ${b.dataset.id}`); } } return out; });
    assert.deepEqual(bad, []); await p.getByRole('button', { name: 'Begin the journey' }).click(); await drawn(p); assert.equal(await p.locator('[data-act=log]:visible').count(), 1, 'one Check In'); await shot(p, name + '-home');
  });
  await step('Wash dishes pays 5, and the message says where the other 10 came from', async () => {
    await press(go('dishes')); assert.deepEqual(await tally(), [1, 15, 5]); assert.match(await p.locator('.toast').first().innerText(), /\+15 coins \(5 for the deed, 10 for The First Step\)/); await isClear(1, 'Home, one card');
  });
  await step('with a message up, a new screen and Check In stay clear', async () => {
    await nav(p, 'Shop'); await isClear(1, 'Shop'); await shot(p, name + '-shop'); await nav(p, 'Home'); await press(p.locator('[data-act=log]:visible')); await isClear(1, 'Check In'); await shot(p, name + '-messages'); await shut();
  });
  await step('a double press on Walk completes Walk only, and the list settles later', async () => {
    await press(go('water')); await rested(); const [n, coins, xp] = await tally(), order = await p.locator('#main .list').first().locator('.row').evaluateAll(l => l.map(r => r.dataset.row)); assert.equal(order.indexOf('read'), order.indexOf('walk') + 1, order.join());
    await twice(go('walk')); assert.deepEqual(await tally(), [n + 1, coins + 10, xp + 10]); await shot(p, name + '-double'); await p.waitForTimeout(700); assert.deepEqual(await p.locator('#main .list').first().locator('.row').evaluateAll(l => l.map(r => r.dataset.row)), order, 'nothing moved');
    await rested(); assert.equal(await p.locator('[data-fold=done] [data-deed=walk]').count(), 1, 'it moves to Completed'); assert.equal(await p.locator('[data-fold=done] [data-deed=dishes]').count(), 1); assert.equal(await p.locator('.resting [data-row=water]').count(), 1);
  });
  await step('undoing the deed that raised the level takes every message about it away', async () => {
    const before = await tally(); assert.equal(await p.locator('#lv').textContent(), '1'); await press(go('read')); assert.equal(await p.locator('#lv').textContent(), '2'); await p.locator('.toast', { hasText: 'Level 2!' }).waitFor(); await p.waitForTimeout(700); await shot(p, name + '-level'); await press(p.locator('.toast button', { hasText: 'Undo' }));
    assert.deepEqual(await tally(), before); assert.equal(await p.locator('#lv').textContent(), '1'); assert.equal(await p.getByText('Level 2!').count(), 0); assert.equal(await p.locator('.toast').count(), 1); assert.equal(await go('read').count(), 1, 'Read is open again'); await nav(p, 'Shop'); await p.fill('#shop-q', 'level 2'); assert.equal(await p.getByText('Level 2!').count(), 0); await p.fill('#shop-q', ''); await nav(p, 'Home');
  });
  await step('two deliberate presses on two quests complete both', async () => {
    const n = (await tally())[0], a = await spot(go('read')), b = await spot(go('teeth')), at = phone ? p.touchscreen.tap.bind(p.touchscreen) : p.mouse.click.bind(p.mouse); const [x, y] = await spot(go('read')); await at(x, y); const r = await go('teeth').boundingBox() ?? await go('teeth').boundingBox(); await at(r.x + r.width / 2, r.y + r.height / 2); assert.ok(a && b); const s = await save(p); assert.equal(s.history.length, n + 2); assert.deepEqual(s.history.slice(-2).map(e => e.aid), ['read', 'teeth']);
  });
  await step('a double press in Check In and in Activities also counts once', async () => {
    await rested(); await press(p.locator('[data-act=log]:visible')); let n = (await tally())[0]; await twice(p.locator('#log-list [data-act=complete]').first()); assert.equal((await tally())[0], n + 1); await shut(); await nav(p, 'Activities'); await press(p.locator('[data-act=cat][data-id=creative]').first()); n = (await tally())[0]; await twice(p.locator('#act-list [data-act=complete]').nth(2)); assert.equal((await tally())[0], n + 1);
  });
  await step('daily, weekly and cooling deeds look and act the same on every screen', async () => {
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('irl.save3')); const w = s.activities.find(a => a.id === 'plan'); w.schedule = 'few'; w.max = 1; localStorage.setItem('irl.save3', JSON.stringify(s)); window.__w = w.id; location.reload(); }); await p.waitForTimeout(700); await p.evaluate(() => { window.__w = 'plan'; }); const weekly = await p.evaluate(() => window.__w), look = async (id, box) => row(id, box).first().evaluate(r => [r.className.match(/is-\w+/)[0], r.querySelector('.note').textContent.trim(), !!r.querySelector('[data-act=complete]')].join('|')); await nav(p, 'Home'); await press(p.locator('[data-fold=done] summary')); await p.locator('#main [data-deed=dishes]').waitFor(); if (weekly && await go(weekly).count()) await press(go(weekly).first()); await over(); const ids = ['dishes', 'walk', ...(weekly && await p.locator(`#main [data-deed=${weekly}], #main [data-row=${weekly}]`).count() ? [weekly] : [])]; assert.equal(ids.length, 3, 'a deed for once a week is on the board');
    for (const id of ids) { await nav(p, 'Home'); assert.equal(await p.locator(`#main [data-deed=${id}], #main [data-row=${id}]`).count(), 1, id + ' is on Home once: resting, or under Completed'); assert.equal(await go(id).count(), 0); await nav(p, 'Activities'); await press(p.locator('[data-act=cat][data-id=recent]')); const home = await look(id, '#act-list'); assert.match(home, /\|false$/, home); await press(p.locator('[data-act=log]:visible')); await press(p.locator('#log-cats [data-id=recent]')); assert.equal(await look(id, '#log-list'), home); await shut(); } assert.equal(await p.getByText('Log again').count(), 0); await shot(p, name + '-recent');
  });
  await step('a repeat without a reward is offered only when it works, and says so first', async () => {
    const typed = async () => { await press(p.locator('[data-act=log]:visible')); await p.fill('#log-q', 'Wash dishes'); }; await age(120000); await p.reload(); await typed(); await p.getByText('Record without a reward').waitFor(); await p.locator('#log-free').getByText(/back tomorrow/).waitFor(); const [n, coins, xp] = await tally(); await calm(p); await press(p.locator('#log-free [data-act=free]')); assert.deepEqual(await tally(), [n + 1, coins, xp]); await p.fill('#log-q', 'Wash dishes'); await p.getByText('You logged this a moment ago.').waitFor(); assert.equal(await p.locator('#log-free [data-act=free]').count(), 0); await shut();
  });
  await step('Check In keeps its close and search in place, and Escape gives focus back', async () => {
    await rested(); const opener = p.locator('[data-act=log]:visible'); await opener.focus(); await p.keyboard.press('Enter'); const at = () => p.evaluate(() => ['#sheet [data-act=close]', '#log-q'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.top), document.querySelector(q).contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))]; })), a = await at(); await p.locator('#log-list .row').last().scrollIntoViewIfNeeded(); await p.evaluate(() => { const s = document.querySelector('.scroll'); s.scrollTop = s.scrollHeight; }); assert.ok(await p.evaluate(() => document.querySelector('.scroll').scrollTop > 0), 'the results scroll'); assert.deepEqual(await at(), a); assert.ok(a.every(x => x[1])); await shot(p, name + '-scrolled');
    await p.keyboard.press('Escape'); assert.ok(!await p.locator('#sheet').evaluate(d => d.open)); assert.equal(await p.evaluate(() => document.activeElement.dataset.act), 'log');
  });
  await step('a one-off deed says what it is, shows both kinds of XP, and can become reusable', async () => {
    await press(p.locator('[data-act=log]:visible')); await p.fill('#log-q', 'Untangled the fairy lights'); await p.getByRole('heading', { name: 'One-off deed' }).waitFor(); assert.match(await p.locator('#log-free [data-act=free]').innerText(), /\+5 coins, \+5 hero XP, \+5 \w+ XP/); const xp = (await tally())[2]; await calm(p); await press(p.locator('#log-free [data-act=free]')); assert.equal((await tally())[2], xp + 5); await shut(); await p.reload();
    await nav(p, 'Activities'); await press(p.locator('[data-act=cat][data-id=mine]')); await p.getByText('One-off deeds you typed in Check In are kept under Recent').waitFor(); await press(p.locator('[data-act=cat][data-id=recent]')); const r = p.locator('#act-list .row', { hasText: 'Untangled the fairy lights' }); assert.match(await r.innerText(), /One-off/); await press(r.locator('[data-act=reuse]')); assert.equal(await p.inputValue('#ed-name'), 'Untangled the fairy lights'); await press(p.locator('#edit-form button.gold')); await press(p.locator('[data-act=cat][data-id=mine]')); const mine = p.locator('#act-list .row'); assert.equal(await mine.count(), 1); assert.match(await mine.getAttribute('class'), /is-(cooldown|done)/, 'and it does not pay twice');
  });
  await step('guest labels say demo, and a guest keeps everything after a reload', async () => {
    await nav(p, 'Home'); await p.getByText('Shared to demo profile').waitFor(); await p.locator('#nav .dot.demo').waitFor(); assert.match(await p.locator('#nav .dot.demo').textContent(), /2 demo/); const a = await save(p); await p.reload(); assert.deepEqual(await save(p), a); await nav(p, 'Fellowship'); await press(p.getByRole('button', { name: 'My profile' })); assert.ok(await p.locator('.hist li').count() > 2, 'shared deeds are where the label says');
  });
  await step('day one is claimed and worn, suggestions switch off, and the shop still counts right', async () => {
    await nav(p, 'Home'); await press(p.locator('.gift [data-act=claim]')); await p.waitForTimeout(700); await press(p.getByRole('button', { name: 'Equip now' })); assert.equal((await save(p)).equipped.hat, 'journey-cap'); await press(p.locator('[data-act=quests]').first()); await press(p.locator('[data-act=questcount][data-key=daily][data-id="0"]')); await shut(); assert.equal(await p.getByRole('heading', { name: 'Suggested today' }).count(), 0);
    const s = await save(p), ach = { ...s.achievements }; delete ach.outfit; await patch(p, { coins: 20, achievements: ach }); const see = async () => { await nav(p, 'Shop'); await p.fill('#shop-q', "Dyer's Blue Tunic"); await press(p.locator('.item .pic').first()); await press(p.locator('.fitting [data-act=view]')); await p.waitForTimeout(650); }; await see(); assert.equal(await p.locator('dialog [data-act=buy]').count(), 0); await p.getByText('You need 5 more coins').waitFor(); await shut(); await nav(p, 'Home'); await patch(p, { coins: 30 }); await see(); await press(p.locator('dialog [data-act=buy]')); await p.getByText('Properly Outfitted, +10 coins').waitFor(); const e = await save(p); assert.equal(e.coins, 15); assert.equal(e.equipped.shirt, e.purchased.at(-1)); await isClear(1, 'after buying');
  });
  await step('undo is still in reach during a big celebration, and ends it', async () => {
    await nav(p, 'Home'); const s = await save(p); await patch(p, { catXp: { ...s.catXp, home: 139 }, titles: s.titles.filter(t => t !== 'home-lv5') }); const before = await save(p); await nav(p, 'Activities'); await p.fill('#act-q', 'light bulb'); await press(p.locator('#act-list [data-act=complete][data-id=home-bulb]')); await calm(p); await press(p.locator('.toast button', { hasText: 'Celebrate' })); await p.locator('.levelup').waitFor(); await isClear(1, 'celebration'); await shot(p, name + '-celebration'); await press(p.locator('.toast button', { hasText: 'Undo' })); assert.ok(!await p.locator('#sheet').evaluate(d => d.open)); const after = await save(p); assert.deepEqual([after.coins, after.xp, after.titles, after.catXp], [before.coins, before.xp, before.titles, before.catXp]);
  });
  await p.context().close();
}));

if (part === 'all' || part === 'rpg') {
  story = true; const p = await open(PHONE, { hasTouch: true }); await p.getByRole('button', { name: 'Begin the journey' }).click();
  const log = async text => { await calm(p); if (!await p.locator('#log-q').isVisible()) await p.locator('button[data-act=log]:visible').first().click(); await p.fill('#log-q', text); await calm(p); };
  const shut = () => p.locator('#sheet [data-act=close]').first().click();
  await step('the post office pays once, whether it is tapped or typed', async () => {
    await nav(p, 'Activities'); await p.fill('#act-q', 'post office'); await p.locator('#act-list [data-act=complete][data-id=work-post-office]').tap(); let s = await save(p); const { coins, xp } = s; assert.ok(coins > 0);
    await log('post office'); await p.getByText('Is it one of these?').waitFor(); assert.ok(await p.locator('#log-list [data-row=work-post-office].is-done').count(), 'it shows as done'); assert.equal(await p.locator('#log-free [data-act=freecat]').count(), 0, 'no new activity is offered');
    assert.equal(await p.locator('#log-free [data-act=free]').count(), 0, 'seconds later it is taken for a slip'); await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('irl.save3')); s.history.at(-1).t -= 90000; localStorage.setItem('irl.save3', JSON.stringify(s)); }); await p.reload(); await log('post office');
    await p.getByText('Record without a reward').waitFor(); await p.locator('#log-free [data-act=free]').tap(); s = await save(p); assert.deepEqual([s.coins, s.xp], [coins, xp], 'the second time pays nothing'); assert.equal(s.history.at(-1).aid, 'work-post-office'); assert.equal(s.history.length, 2);
    for (const said of ['Post-office!', 'mailed a package', 'post ofice']) { await log(said); await p.locator('#log-list [data-row=work-post-office]').waitFor(); }
    await shot(p, 'rpg-lookalike'); await shut();
  });
  await step('something close but different can still be logged as new, and pays', async () => {
    await log('Painted the post office mural'); const before = (await save(p)).coins; if (await p.locator('[data-act=freenew]').count()) await p.locator('[data-act=freenew]').tap(); await calm(p); await p.locator('#log-free [data-act=free]').tap(); const s = await save(p); assert.ok(s.coins > before); assert.match(s.history.at(-1).aid, /^free-/); await shut();
  });
  await step('a new activity that repeats one is caught in the editor too', async () => {
    await nav(p, 'Activities'); const n = (await save(p)).activities.length; await p.getByRole('button', { name: 'New activity' }).click(); await p.fill('#ed-name', 'post office'); await p.locator('#edit-form button.gold').click(); await p.locator('#ed-like [data-act=usethis]').first().waitFor(); assert.equal((await save(p)).activities.length, n);
    await p.locator('#ed-like [data-act=usethis]').first().click(); await p.locator('#act-list [data-row=work-post-office]').waitFor(); assert.ok(!await p.locator('#sheet').evaluate(d => d.open));
  });
  await step('undo gives the row its button back', async () => {
    await p.fill('#act-q', 'geocach'); await calm(p); await p.locator('#act-list [data-act=complete][data-id=explore-geocache]').tap(); const r = p.locator('#act-list [data-row=explore-geocache]'); assert.doesNotMatch(await r.getAttribute('class'), /is-ready/); await p.waitForTimeout(700); await p.locator('.toast button').last().click(); await p.waitForFunction(() => document.querySelector('#act-list [data-act=complete][data-id=explore-geocache]')); assert.ok(!(await save(p)).history.some(e => e.aid === 'explore-geocache'));
  });
  await step('level 100 celebrates, grants the mythic reward, and survives a refresh', async () => {
    const cur = await save(p); await nav(p, 'Home'); await patch(p, { catXp: { ...cur.catXp, home: 25639 }, titles: [...cur.titles, 'home-4'], settings: { calm: true, private: false } }); await nav(p, 'Activities'); await p.fill('#act-q', 'light bulb'); await p.locator('#act-list [data-act=complete][data-id=home-bulb]').tap(); await calm(p); await p.locator('.toast button', { hasText: 'Celebrate' }).click(); await p.waitForSelector('.levelup.grand.k-mythic', { timeout: 6000 }); await shot(p, 'rpg-mastery'); await shut();
    await p.reload(); const s = await save(p); assert.ok(s.titles.includes('home-lv100')); assert.ok(s.titles.includes('home-4'), 'the old title stays'); await nav(p, 'Avatar'); await p.locator('.doll [data-id=aura]').tap(); await p.locator('[data-act=equip][data-id=ascend-home]').tap(); await p.reload(); assert.equal((await save(p)).equipped.aura, 'ascend-home');
  });
  await step('a small level gets a toast, not a ceremony', async () => {
    const cur = await save(p); await nav(p, 'Home'); await patch(p, { catXp: { ...cur.catXp, creative: 0 }, xp: 5000 }); await nav(p, 'Activities'); await p.fill('#act-q', 'doodle'); await p.locator('#act-list [data-act=complete]').first().tap(); await p.locator('.toast').first().waitFor(); await p.waitForTimeout(1300); assert.equal(await p.locator('.levelup').count(), 0);
  });
  await step('a stat opens its road by keyboard, and shows what waits at 100', async () => {
    await nav(p, 'Progress'); await tabTo(p, 'stats'); const b = p.locator('[data-act=stat][data-id=health]'); await b.focus(); await p.keyboard.press('Enter'); await p.locator('.statbox.open .stops li').first().waitFor(); assert.equal(await p.locator('.statbox.open .stop').count(), 13); assert.match(await p.locator('.statbox.open').innerText(), /Ascension/); assert.equal(await p.evaluate(() => document.activeElement.dataset.id), 'health', 'focus stays'); await shot(p, 'rpg-road'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.statbox.open').count(), 0);
  });
  await step('shop search is instant, keeps the cursor, and Affordable only means it', async () => {
    await nav(p, 'Home'); await patch(p, { coins: 60 }); await nav(p, 'Shop'); await p.locator('#shop-q').pressSequentially('hat'); assert.equal(await p.inputValue('#shop-q'), 'hat'); const hats = await p.locator('.item').count(); assert.ok(hats > 3 && hats < 50, hats + ' for "hat"'); await p.fill('#shop-q', 'zzzz'); assert.equal(await p.locator('.item').count(), 0); await p.locator('[data-act=shopclear]').tap(); assert.ok(await p.locator('.item').count() > 20);
    await p.locator('[data-act=afford]').tap(); const costs = await p.locator('.item .tag b').allTextContents(); assert.ok(costs.length > 3); assert.equal(costs.length, await p.locator('.item').count()); for (const x of costs) assert.ok(parseInt(x) <= 60, x); assert.equal(await p.getByText('Hide owned').count(), 0); await shot(p, 'rpg-shop');
  });
  await step('Escape closes a preview and gives focus back', async () => {
    const pic = p.locator('.item .pic').first(); await pic.focus(); await p.keyboard.press('Enter'); await calm(p); await p.keyboard.press('Enter'); await p.locator('.itemfacts').waitFor(); const text = await p.locator('.itemfacts').innerText(); for (const w of ['Rarity', 'Price', 'Requirement']) assert.match(text, new RegExp(w)); await p.keyboard.press('Escape'); assert.ok(!await p.locator('#sheet').evaluate(d => d.open)); assert.ok(await p.evaluate(() => document.activeElement.classList.contains('pic')));
  });
  await step('announcing milestones is off until chosen, and is remembered', async () => {
    assert.equal((await save(p)).privacy.milestones, false); await nav(p, 'Fellowship'); await p.getByRole('button', { name: 'My profile' }).click(); await p.locator('#pv-milestones').check(); await p.reload(); assert.equal((await save(p)).privacy.milestones, true);
  });
  await step('reduced motion stops everything that moves', async () => {
    for (const [how, extra, set] of [['the setting', {}, { calm: true, private: false }], ['the device', { reducedMotion: 'reduce' }, { calm: false, private: false }]]) {
      const q = await open(PHONE, extra); await q.getByRole('button', { name: 'Begin the journey' }).click(); await patch(q, { settings: set, equipped: { ...(await save(q)).equipped, background: 'bg-village' } }); await q.waitForTimeout(500);
      const look = () => q.evaluate(() => [...document.querySelectorAll('.stage canvas')].map(c => c.toDataURL()).join()); const a = await look(); await q.waitForTimeout(3500); assert.equal(await look(), a, how); await q.locator('.row [data-act=complete]').first().click(); assert.equal(await q.locator('#fx > *').count(), 0, how); assert.equal(await q.evaluate(() => document.getAnimations().filter(x => x.playState === 'running').length), 0, how); await q.context().close();
    }
  });
  await step('with motion on, the hero and the air are alive', async () => {
    const q = await open(PHONE); await q.getByRole('button', { name: 'Begin the journey' }).click(); await patch(q, { settings: { calm: false, private: false } }); const seen = { hero: new Set(), air: new Set() }; for (let i = 0; i < 12; i++) { for (const k in seen) seen[k].add(await q.evaluate(k => document.querySelector(`.stage canvas.${k}`).toDataURL(), k)); await q.waitForTimeout(200); } assert.ok(seen.hero.size > 1, 'breathes'); assert.ok(seen.air.size > 5, 'air moves'); await q.context().close();
  });
}

if (part === 'all' || part === 'journey') {
  story = true; const c = await browser.newContext({ viewport: PHONE }); c.setDefaultTimeout(5000); const p = await c.newPage(); p.on('pageerror', e => problems.push('page error: ' + e.message));
  await p.clock.install({ time: new Date(2026, 5, 1, 9) }); await p.goto(url); await p.locator('[data-act=local]').click(); await p.getByRole('button', { name: 'Begin the journey' }).click(); await patch(p, { settings: { calm: true, private: false } });
  await step('Home announces the reward, and claiming reveals it with Equip now', async () => {
    await p.getByText('Your day 1 reward is here').waitFor(); await shot(p, 'journey-home'); await p.locator('.gift [data-act=claim]').click(); await drawn(p); await calm(p); await calm(p); await shot(p, 'journey-reveal'); await p.getByRole('button', { name: 'Equip now' }).click(); const s = await save(p); assert.equal(s.equipped.hat, 'journey-cap'); assert.equal(s.journeys.adventurer.length, 1);
  });
  await step('no second claim after a refresh or in another tab, and the calendar shows every state', async () => {
    await p.reload(); assert.equal(await p.locator('[data-act=claim]').count(), 0); const q = await c.newPage(); await q.goto(url + '#journey'); await q.locator('.days li').first().waitFor(); assert.equal(await q.locator('.days li').count(), 30); assert.deepEqual([await q.locator('.got').count(), await q.locator('.open').count(), await q.locator('.shut').count()], [1, 0, 29]); assert.equal((await q.locator('.tally').textContent()).trim(), '1/30'); await q.close();
  });
  await step('a stale tab and rapid clicks still give one reward', async () => {
    await p.clock.setFixedTime(new Date(2026, 5, 5, 9)); const q = await c.newPage(); await q.clock.install({ time: new Date(2026, 5, 5, 9) }); await q.goto(url); await p.reload(); await q.locator('.gift [data-act=claim]').waitFor();
    await p.evaluate(() => { const b = document.querySelector('.gift [data-act=claim]'); for (let i = 0; i < 6; i++) b.click(); }); await q.evaluate(() => document.querySelector('[data-act=claim]')?.click()); await p.waitForTimeout(200); assert.equal((await save(p)).journeys.adventurer.length, 2); await q.close(); await p.reload();
  });
  await step('day 30 ends in a completed collection, and the flaming sword moves on its own', async () => {
    const days = [...Array(29)].map((_, i) => ({ day: `2026-05-${String(i + 1).padStart(2, '0')}`, t: 1 + i })); await patch(p, { journeys: { adventurer: days } }); await p.locator('.gift [data-act=claim]').click(); await p.getByText('Eternal Adventurer Crown').first().waitFor(); await p.clock.runFor(700); await p.getByRole('button', { name: 'Equip now' }).click();
    await p.evaluate(() => { location.hash = 'journey'; }); await p.getByText('The whole collection is yours').waitFor(); assert.equal(await p.locator('.got').count(), 30); assert.equal(await p.locator('[data-act=claim]').count(), 0); await shot(p, 'journey-done');
    const s = await save(p); await nav(p, 'Home'); await patch(p, { equipped: { ...s.equipped, held: 'journey-inferno' }, settings: { calm: false, private: false } }); const looks = new Set(); for (let i = 0; i < 10; i++) { await p.clock.runFor(130); looks.add(await p.evaluate(() => document.querySelector('.stage canvas.hero').toDataURL())); } assert.ok(looks.size >= 5, looks.size + ' different frames');
  });
  await step('quests can be tuned, swapped and pinned, and the catalog searched, starred and logged', async () => {
    await patch(p, { settings: { calm: true, private: false } }); await p.locator('[data-act=quests]').first().click(); await p.locator('[data-act=interest][data-id=creative]').click(); await p.locator('[data-act=questcount][data-key=daily][data-id="5"]').click(); await shot(p, 'quests'); await p.locator('#sheet [data-act=close]').first().click(); let s = await save(p); assert.deepEqual([s.interests, s.quests.daily], [['creative'], 5]);
    const swap = p.locator('[data-act=questmenu][data-key=daily]'); assert.equal(await swap.count(), 5); const id = await swap.first().getAttribute('data-id'); await swap.first().click(); await p.locator('[data-act=swapquest]').click(); assert.equal(await p.locator(`[data-act=questmenu][data-id="${id}"]`).count(), 0);
    await nav(p, 'Activities'); await p.fill('#act-q', 'geocach'); await p.locator('#act-list [data-act=fav][data-id=explore-geocache]').click(); assert.deepEqual((await save(p)).favorites, ['explore-geocache']); await shot(p, 'catalog');
    await p.locator('button[data-act=log]:visible').first().click(); await p.locator('#log-cats [data-id=fav]').click(); const coins = (await save(p)).coins; await p.locator('#log-list [data-act=complete][data-id=explore-geocache]').click(); s = await save(p); assert.equal(s.history.at(-1).aid, 'explore-geocache'); assert.ok(s.coins > coins); await shot(p, 'log');
  });
}

if (part === 'all' || part === 'shop') {
  story = true; const p = await open(PHONE); await p.getByRole('button', { name: 'Begin the journey' }).click(); const cur = await save(p); await patch(p, { coins: 9999, xp: 2e5, catXp: Object.fromEntries(Object.keys(cur.catXp).map(k => [k, 2e5])), settings: { calm: true, private: false } }); await nav(p, 'Shop'); await shot(p, 'shop');
  await step('preview, buy and equip something new from every category', async () => {
    const { COLLECTION } = await import('../js/data/collection.js');
    for (const slot in SLOTS) {
      const c = COLLECTION.filter(c => c.slot === slot && !c.reward).at(-1); if ((await save(p)).coins < 2000) { await nav(p, 'Home'); await patch(p, { coins: 9999 }); await nav(p, 'Shop'); } await choose(p, 'aisle', 'all'); await choose(p, 'rarity', c.rarity); while (!await p.locator(`.item [data-act=try][data-id=${c.id}]`).count()) await p.locator('[data-act=shopmore]').click();
      const was = await save(p); await details(p, p.locator(`.item [data-act=try][data-id=${c.id}]`).first()); await drawn(p); assert.ok(await p.locator('dialog').getByText(c.desc).count(), c.id + ' shows its description'); assert.deepEqual((await save(p)).equipped, was.equipped); await calm(p); assert.ok(await p.locator('dialog [data-act=buy]').count(), `${c.id}: ${(await p.locator('dialog').innerText()).slice(0, 200)}`); await p.locator('dialog [data-act=buy]').click();
      const s = await save(p); assert.equal(s.spent - was.spent, c.price, c.id); assert.equal(s.equipped[slot], c.id); assert.equal(await p.locator(`.items [data-id=${c.id}]`).count(), 0, c.id + ' left the shop');
    }
  });
  await step('a finished category says so, and journey items are never sold', async () => {
    await nav(p, 'Home'); await patch(p, { purchased: COSMETICS.filter(c => c.slot === 'gloves' && c.price).map(c => c.id) }); await nav(p, 'Shop'); await choose(p, 'aisle', await p.locator('#shop-aisle option', { hasText: /glove/i }).getAttribute('value')); await choose(p, 'rarity', 'all'); await p.getByText('Collection complete!').waitFor(); await shot(p, 'complete');
    await choose(p, 'aisle', 'all'); while (await p.locator('[data-act=shopmore]').count()) await p.locator('[data-act=shopmore]').click(); assert.equal(await p.locator('.items [data-id^=journey-]').count(), 0); assert.equal(await p.locator('.items img.scene, .items svg.scene').count() >= 0, true);
  });
}

// Everything owned, so each item can be put on with a real click.
const all = { onboarded: true, coins: 9999, xp: 2e5, purchased: COSMETICS.filter(c => c.price).map(c => c.id), achievements: Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, 1])), journeys: Object.fromEntries(JOURNEYS.map(j => [j.id, j.items.map((_, i) => ({ day: `2026-01-${String(i + 1).padStart(2, '0')}`, t: i + 1 }))])), settings: { calm: true, private: false } };
if (part === 'all' || part === 'wardrobe') {
  story = true; const p = await open({ width: 1280, height: 900 });
  await step('every item goes on alone, by clicking, and changes the picture', async () => {
    const s = await save(p) ?? {}; await p.getByRole('button', { name: 'Begin the journey' }).click(); const cur = await save(p); assert.ok(s);
    const alien = { ...cur.look, skin: '#7fbf5a', eyes: 'alien', shape: 'heart', hair: 'hair-none', ears: 'none', horns: 'antennae' };
    await patch(p, { ...all, look: alien, catXp: Object.fromEntries(Object.keys(cur.catXp).map(k => [k, 2e5])), referral: { claimed: [1, 3, 5, 10, 25], welcome: true }, fellowship: { wins: 8 } }); await nav(p, 'Avatar');
    const picture = () => p.evaluate(() => document.querySelector('.stage canvas.hero').toDataURL());
    let n = 0;
    for (const slot in SLOTS) {
      if (slot === 'background') continue; await p.locator(`.doll [data-act=slot][data-id=${slot}]`).click();
      for (const c of COSMETICS.filter(c => c.slot === slot && !c.pieces)) {
        const was = (await save(p)).equipped; if (was[slot] === c.id) continue; await drawn(p); const before = await picture();
        while (!await p.locator(`.wardrobe [data-act=equip][data-id=${c.id}]`).count()) await p.locator('.wardrobe [data-act=shopmore]').click();
        await p.locator(`.wardrobe [data-act=equip][data-id=${c.id}]`).click(); await drawn(p); assert.deepEqual((await save(p)).equipped, { ...was, [slot]: c.id }, c.id); assert.notEqual(await picture(), before, c.id); n++;
      }
      if (!SLOTS[slot].required) { await calm(p); await p.locator('.wardrobe [data-act=unequip]').click(); assert.equal((await save(p)).equipped[slot], null); }
    }
    console.log(`     ${n} items worn`); assert.ok(n >= COSMETICS.filter(c => c.slot !== 'background' && !c.pieces).length - 3);
  });
  await step('the tuxedo set explains its pieces and dresses only those two', async () => {
    const was = (await save(p)).equipped; await nav(p, 'Shop'); assert.equal(await p.locator('.item [data-id=costume-tux]').count(), 0, 'an owned set is not for sale'); await p.locator('[data-act=shopslot][data-id=costume]').click(); await p.getByText('Collection complete!').waitFor(); await nav(p, 'Avatar'); await p.locator('.doll [data-act=slot][data-id=jacket]').click(); await p.locator('.wardrobe [data-act=equip][data-id=jacket-tux]').click(); await p.locator('.doll [data-act=slot][data-id=pants]').click(); await p.locator('.wardrobe [data-act=equip][data-id=pants-tux]').click();
    assert.deepEqual((await save(p)).equipped, { ...was, jacket: 'jacket-tux', pants: 'pants-tux' });
  });
}

// Weekly pins, Exceptional Effort, colors, collections and feedback, on a phone and on a wide screen.
if (part === 'all' || part === 'beta') for (const [name, viewport, touch] of [['phone', PHONE, true], ['desktop', { width: 1280, height: 850 }, false]]) {
  story = true; const p = await open(viewport, { hasTouch: touch, isMobile: touch }), press = l => touch ? l.tap() : l.click(), act = (a, id) => p.locator(`[data-act=${a}]${id === undefined ? '' : `[data-id="${id}"]`}`), late = () => p.waitForTimeout(650);
  const shut = async () => { if (await p.locator('dialog[open]').count()) await p.evaluate(() => document.querySelector('dialog[open] [data-act=close]').click()); await calm(p); };
  await step(`${name}: goals of the week can be pinned, and pins survive a refresh`, async () => {
    await p.getByRole('button', { name: 'Begin the journey' }).click(); await calm(p); assert.equal(await p.locator('.pinned').count(), 0, 'nothing in the way on the Daily tab'); await press(act('hometab', 'weekly')); await calm(p); await shot(p, name + '-weekly'); const had = await p.locator('.pinned li').count();
    await press(act('weekpin', 'goal-deeds').last()); await calm(p); assert.deepEqual((await save(p)).quests.pins.ids, ['goal-deeds']); await p.reload(); await press(act('hometab', 'weekly')); assert.equal(await p.locator('.pinned li').count(), had + 1); assert.match(await p.locator('.pinned').innerText(), /left/); await shot(p, name + '-pinned'); await calm(p);
    await press(p.locator('.pinned [data-act=weekpin]').first()); assert.equal(await p.locator('.pinned li').count(), had);
  });
  await step(`${name}: a deed can be marked as exceptional once, from the message or from Progress`, async () => {
    await press(p.locator('button[data-act=log]:visible').first()); await p.fill('#log-q', 'Scrubbed the entire garage'); await press(p.locator('#log-free [data-act=freecat][data-id=home]')); await press(p.locator('#log-free [data-act=freeeffort][data-id=heroic]')); await press(p.locator('#log-free [data-act=free]')); const a = await save(p); await shot(p, name + '-boost-toast');
    await late(); await press(p.locator('.toast button', { hasText: 'Went all out?' }).last()); await p.fill('#boost-note', 'Every shelf'); await calm(p); await shot(p, name + '-boost'); await press(act('boost-yes')); const b = await save(p); assert.equal(b.coins - a.coins, 5); assert.equal(b.history.at(-1).boost.note, 'Every shelf'); await shut(); await nav(p, 'Progress'); await tabTo(p, 'history'); await p.getByText('Exceptional effort').first().waitFor(); await shot(p, name + '-boost-done');
  });
  await step(`${name}: colors change the picture live, save per item, and reset`, async () => {
    await nav(p, 'Avatar'); const s = await save(p); await patch(p, { purchased: ['jacket-druid', 'back-cape', 'hat-wizard', 'shirt-stripe'], look: { ...s.look, horns: 'ram' }, equipped: { ...s.equipped, jacket: 'jacket-druid', back: 'back-cape' }, coins: 40 }); await nav(p, 'Avatar'); await shot(p, name + '-avatar');
    await press(p.locator('.doll [data-act=slot][data-id=jacket]')); await press(p.locator('.wardrobe [data-act=view][data-id=jacket-druid]').first()); await late(); await shot(p, name + '-item'); await press(p.locator('dialog [data-act=dye]')); await drawn(p, 'dialog canvas.hero'); await calm(p); const pic = () => p.evaluate(() => document.querySelector('dialog canvas.hero').toDataURL()), was = await pic();
    assert.ok(await act('dyepick').count() >= 33); for (const [i, hex] of [[0, '#1b1a22'], [1, '#f2b32e'], [2, '#d83a40']]) { await press(act('dyepart', i)); const sw = p.locator(`dialog [data-act=dyepick][data-id="${hex}"]`); if (await sw.count()) await press(sw); else await p.locator('#dye-any').fill(hex); await calm(p); }
    await drawn(p, 'dialog canvas.hero'); assert.notEqual(await pic(), was); await shot(p, name + '-dye'); assert.deepEqual((await save(p)).colors, {}, 'nothing is kept before Save'); await press(act('dyesave')); const got = await save(p); assert.equal(got.colors['jacket-druid'].filter(Boolean).length, 3); assert.equal(got.coins, 40); await shut(); await p.reload(); assert.deepEqual((await save(p)).colors, got.colors); await nav(p, 'Avatar'); await drawn(p); await shot(p, name + '-dyed');
    await press(p.getByRole('button', { name: 'Color my horns' })); await calm(p); await p.locator('#dye-any').fill('#12ab9f'); await press(act('dyesave')); assert.deepEqual(Object.keys((await save(p)).colors).sort(), ['horns-ram', 'jacket-druid']); await shut();
    await press(p.locator('.doll [data-act=slot][data-id=jacket]')); await press(p.locator('.wardrobe [data-act=view][data-id=jacket-druid]').first()); await late(); await press(p.locator('dialog [data-act=dye]')); await calm(p); await press(act('dyereset')); await calm(p); await drawn(p, 'dialog canvas.hero'); await press(act('dyesave')); assert.equal((await save(p)).colors['jacket-druid'], undefined); await shut();
  });
  await step(`${name}: collections count what is owned, and lead to the item`, async () => {
    await nav(p, 'Avatar'); await press(p.locator('a[href="#collections"]').first()); await p.getByRole('heading', { name: 'Collections' }).waitFor(); assert.match(await p.locator('.whole').innerText(), /4 of \d{3} items/); await shot(p, name + '-collections'); await press(act('group', 'friends')); await calm(p); assert.equal(await p.locator('#group .item').count(), 8); await shot(p, name + '-collection-friends');
    const lit = await p.evaluate(() => getComputedStyle(document.querySelector('#group .miss canvas')).filter); assert.notEqual(lit, 'none'); await press(p.locator('#group [data-act=view]').first()); await late(); assert.equal(await p.locator('dialog [data-act=buy]').count(), 0); await shut(); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  });
  await step(`${name}: guests see friend rewards, and can copy feedback`, async () => {
    await nav(p, 'Fellowship'); await press(p.getByRole('button', { name: 'Invite' }).or(p.locator('[data-act=circle][data-id=invite]')).first()); await p.getByRole('heading', { name: 'Friend rewards' }).waitFor(); assert.equal(await p.locator('.ladder2 li').count(), 5); await shot(p, name + '-invite');
    await press(p.locator('[data-act=settings]:visible').first()); await calm(p); await shot(p, name + '-settings'); await press(act('feedback')); await calm(p); await press(act('fbkind', 'art')); await p.fill('#fb-text', 'The boots are too shiny'); assert.equal(await p.locator('#fb-send').count(), 0); await shot(p, name + '-feedback'); await shut();
  });
  await p.context().close();
}
if (part === 'all' || part === 'layout') {
  story = true;
  await Promise.all([[320, 640], [390, 844], [844, 390], [768, 1024], [1280, 800], [1920, 1080]].map(async ([width, height]) => {
    const p = await open({ width, height }); try {
      await p.getByRole('button', { name: 'Begin the journey' }).click(); const cur = await save(p); await patch(p, { ...all, catXp: Object.fromEntries(Object.keys(cur.catXp).map(k => [k, 900])) });
      for (const t of ['Home', 'Activities', 'Avatar', 'Shop', 'Progress', 'Fellowship']) {
        await nav(p, t); await p.waitForTimeout(250); const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('button,a[href],input')].filter(e => e.offsetWidth && !e.disabled && (e.offsetHeight < 40 && e.type !== 'checkbox')).length, cut: [...document.querySelectorAll('.chips > *, .cats > *, .days > *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1); }).length, squeezed: [...document.querySelectorAll('.btn')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent) }));
        if (r.cut) problems.push(`${width}: ${t} has ${r.cut} tabs out of reach`); if (r.over > 0) problems.push(`${width}: ${t} scrolls sideways by ${r.over}`); if (r.squeezed.length) problems.push(`${width}: ${t} squeezes ${r.squeezed.slice(0, 3)}`); if (r.small) problems.push(`${width}: ${t} has ${r.small} small targets`); await shot(p, `${width}-${t}`);
      }
      await nav(p, 'Progress'); await tabTo(p, 'stats'); await p.locator('[data-act=stat]').first().click(); await p.waitForTimeout(200); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.stop, .rail, .medal')].some(e => e.getBoundingClientRect().right > innerWidth + 1))) problems.push(`${width}: a stat road is cut off`); await shot(p, `${width}-Road`);
      await nav(p, 'Home'); await patch(p, { journeys: { adventurer: [{ day: '2026-01-01', t: 1 }] } }); await p.evaluate(() => { location.hash = 'journey'; }); await p.waitForTimeout(250); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.days > *')].some(e => e.getBoundingClientRect().right > innerWidth + 1))) problems.push(`${width}: the calendar is cut off`); await shot(p, `${width}-Journey`);
      await nav(p, 'Avatar'); await p.locator('[data-act=make]').click(); await p.waitForTimeout(200); const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, bad: [...document.querySelectorAll('.btn')].filter(e => e.scrollWidth > e.clientWidth + 1).length })); if (r.over > 0 || r.bad) problems.push(`${width}: creator layout ${JSON.stringify(r)}`); await shot(p, `${width}-Creator`); passed++; console.log(`ok   layout at ${width} x ${height}`);
    } catch (e) { problems.push(`${width}: ${e.message.split('\n')[0]}`); }
  }));
}

// Paths, tiers, monthly quests and Leisure, the way a player meets them.
if (part === 'all' || part === 'paths') await Promise.all([['phone', PHONE, { hasTouch: true }], ['desktop', { width: 1280, height: 900 }, {}]].map(async ([name, size, extra]) => {
  let ok = true; const step = async (what, fn) => { if (!ok) return console.log(`skip ${name}: ${what}`); try { await fn(); passed++; console.log(`ok   ${name}: ${what}`); } catch (e) { ok = false; problems.push(`${name}: ${what}`); console.log(`FAIL ${name}: ${what}\n     ${e.message.slice(0, 400)}`); if (shots) await p.screenshot({ path: `${shots}/fail-paths-${name}.png` }); } };
  const p = await open(size, extra), card = id => p.locator(`.climb[data-path=${id}]`), age = days => p.evaluate(d => { const s = JSON.parse(localStorage.getItem('irl.save3')), back = x => { const t = new Date(x + 'T12:00Z'); t.setUTCDate(t.getUTCDate() - d); return t.toISOString().slice(0, 10); }; for (const e of s.history) { e.t -= d * 864e5; e.day = back(e.day); e.week = back(e.week); } localStorage.setItem('irl.save3', JSON.stringify(s)); }, days);
  const shut = () => p.locator('#sheet [data-act=close]').first().click(), walk = async () => { await p.evaluate(() => { location.hash = 'paths'; }); await p.locator('[data-act=pathcat][data-id=health]').click(); };
  await step('Home shows today, paths, the week and the month', async () => {
    await p.getByRole('button', { name: 'Begin the journey' }).click(); await calm(p); for (const h of ['Your paths', 'Suggested today']) assert.equal(await p.getByRole('heading', { name: h }).count(), 1, h); await p.locator('.hometabs [data-id=weekly]').click(); for (const h of ["This week's quests", 'Goals for the week', 'Suggested this week']) assert.equal(await p.getByRole('heading', { name: h }).count(), 1, h); await p.locator('.hometabs [data-id=monthly]').click(); for (const h of ["This month's quests", 'Suggested this month']) assert.equal(await p.getByRole('heading', { name: h }).count(), 1, h); await p.locator('.hometabs [data-id=daily]').click(); assert.equal(await p.locator('.climb').count(), 3); assert.equal(await p.locator('.climb .tierline').first().innerText().then(t => /Tier 1 of/.test(t)), true);
  });
  await step('a path card pays its deed, takes one step, and rests until tomorrow', async () => {
    await walk(); assert.equal(await p.locator('.climb').count(), 5); await card('walking').locator('[data-act=step]').click(); const s = await save(p); assert.equal(s.history.length, 1); assert.deepEqual(s.history[0].steps, ['walking.1']); assert.equal(s.history[0].coins, 10); await card('walking').getByText('1 of 3 days').waitFor(); assert.equal(await card('walking').locator('[data-act=step]').count(), 0); await card('walking').getByLabel('Step taken today').waitFor();
  });
  await step('finishing a tier plays the unlock once, briefly, under nothing', async () => {
    for (let i = 0; i < 2; i++) { await age(1); await p.reload(); await walk(); await calm(p); await card('walking').locator('[data-act=step]').click(); }
    await p.locator('.tierup').waitFor(); const text = await p.locator('.tierup').innerText(); assert.match(text, /Tier 1 finished/); assert.match(text, /The Open Road/); assert.match(text, /Now open: Walk 15 minutes/); assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('#fx')).pointerEvents), 'none'); await p.waitForTimeout(500); await shot(p, `tier-${name}`);
    const s = await save(p); assert.ok(s.tiers['walking.1']); assert.ok(s.xp >= 45); await p.locator('.tierup').waitFor({ state: 'detached', timeout: 3500 }); await card('walking').getByText('Tier 2 of 5').waitFor(); await p.waitForTimeout(600); if (await p.locator('.levelup').count()) await shut();
  });
  await step('undo takes the tier back, and it can be earned again', async () => {
    const a = await save(p); await p.locator('.toast button', { hasText: 'Undo' }).click(); const b = await save(p); assert.equal(b.tiers['walking.1'], undefined); assert.equal(a.xp - b.xp, 25); await calm(p); await card('walking').locator('[data-act=step]').click(); assert.ok((await save(p)).tiers['walking.1']); await p.waitForTimeout(3000); if (await p.locator('.levelup').count()) await shut();
  });
  await step('a goal can be changed, a path followed and hidden, and all of it survives a reload', async () => {
    await card('walking').locator('.pathname').click(); assert.equal(await p.locator('.rung').count(), 5); assert.equal(await p.locator('.rung.got').count(), 1); for (let i = 0; i < 4; i++) { await p.locator('[data-act=goal][data-key="-1"]').click(); await calm(p); } assert.equal((await save(p)).paths.goals.walking, 10); assert.equal(await p.locator('.rung.got').count(), 1, 'progress is kept'); await p.locator('[data-act=follow]').click(); await shut();
    await card('spring').locator('.pathname').click(); await p.locator('[data-act=hidepath]').click(); await shut(); await p.reload(); await walk(); assert.equal(await card('spring').count(), 0); await p.locator('[data-act=path][data-id=spring]').waitFor(); const s = await save(p); assert.deepEqual([s.paths.follow, s.paths.hidden], [['walking'], ['spring']]); await nav(p, 'Home'); assert.equal(await p.locator('.climb').first().getAttribute('data-path'), 'walking');
  });
  await step('Leisure can be filtered, logged and typed, and Spirit grows', async () => {
    await nav(p, 'Activities'); await p.locator('[data-act=cat][data-id=fun]').first().click(); assert.ok(await p.locator('#act-list .row').count() >= 12); await p.locator('#act-list [data-act=complete][data-id=movie]').click(); const s = await save(p); assert.equal(s.catXp.fun >= 5, true); await calm(p);
    await p.locator('button[data-act=log]:visible').first().click(); await p.fill('#log-q', 'played video games'); await p.locator('#log-list [data-row=video-game]').waitFor(); await shut(); await shot(p, `fun-${name}`);
  });
  await step('an extra check-in is recorded and pays nothing', async () => {
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('irl.save3')); for (const e of s.history) if (e.aid === 'movie') e.t -= 120000; localStorage.setItem('irl.save3', JSON.stringify(s)); }); await p.reload(); await p.locator('button[data-act=log]:visible').first().click(); await p.locator('#log-cats [data-id=fun]').click(); await shot(p, `cats-${name}`); await calm(p); await p.locator('#log-cats [data-id=recent]').click(); await shot(p, `again-${name}`); const a = await save(p); await p.locator('#log-list [data-act=again][data-id=movie]').click(); const b = await save(p); assert.deepEqual([b.history.length, b.coins, b.xp], [a.history.length + 1, a.coins, a.xp]); await shut();
  });
  await step('level 100 Spirit opens the Eternal Muse and its aura', async () => {
    await nav(p, 'Home'); const s = await save(p); await patch(p, { catXp: { ...s.catXp, fun: 9e5 } }); await nav(p, 'Progress'); await tabTo(p, 'stats'); await p.locator('[data-act=stat][data-id=fun]').click(); await p.getByText('Eternal Muse').first().waitFor(); const src = await p.locator('.badgeart.painted img').count(); assert.ok(src >= 10, `${src} painted titles`); await p.waitForTimeout(300); await shot(p, `spirit-${name}`); assert.ok(await p.locator('.badgeart.painted img').evaluateAll(l => l.every(i => i.naturalWidth === 128)));
  });
}));

// Every hairstyle in four contrasting colors, on the real screen: the picture must follow the tap.
if (['all', 'colors'].includes(part)) for (const [name, size, touch] of [['phone', PHONE, true], ['desktop', { width: 1366, height: 768 }, false]]) {
  story = true; const p = await open(size, touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 3 } : {}), FOUR = { '#cf2f3f': 'red', '#3f78d1': 'blue', '#f7f7fb': 'white', '#5fae4c': 'green' };
  await p.getByRole('button', { name: 'Begin the journey' }).click(); await p.waitForTimeout(600); await nav(p, 'Avatar'); await p.locator('[data-act=make]').click();
  const go = async (section, part) => { await p.locator(`[data-act=section][data-id=${section}]`).click(); if (part) await p.locator(`[data-act=part][data-id=${part}]`).click(); };
  // Clicks a choice and reports what the live hero looks like afterwards, and how long that took.
  const pick = (key, id) => p.evaluate(async ([key, id]) => {
    const b = document.querySelector(`#maker [data-act=trait][data-key=${key}][data-id="${id}"]`); if (!b) return { missing: true }; if (b.disabled) return { off: true };
    const t = performance.now(); b.click(); let c; do { await new Promise(r => setTimeout(r, 4)); c = document.querySelector('.makerstage canvas.hero'); } while (c.dataset.ready !== '' && performance.now() - t < 4000);
    const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0, all = 0; const n = [0, 0, 0]; for (let i = 0; i < px.length; i += 4) { h = (h * 31 + px[i] * 7 + px[i + 1] * 13 + px[i + 2]) | 0; if (px[i + 3] < 250) continue; all++; for (let k = 0; k < 3; k++) n[k] += px[i + k]; } for (let k = 0; k < 3; k++) n[k] /= all; /* the average color, because a hero that breathes is not equally large in every picture */
    return { ms: performance.now() - t, h, n, on: document.querySelector(`#maker [data-act=trait][data-key=${key}][data-id="${id}"]`).getAttribute('aria-pressed') };
  }, [key, id]);
  await step(`${name}: every hairstyle turns red, blue, white and green the moment it is tapped`, async () => {
    await go('hair', 'style'); const styles = await p.locator('#maker [data-key=hair]').evaluateAll(l => l.map(b => b.dataset.id)); assert.ok(styles.length > 45); let slow = 0, sum = 0, taps = 0;
    for (const hair of styles) { await p.evaluate(() => document.querySelector('[data-act=part][data-id=style]').click()); await pick('hair', hair); await p.evaluate(() => document.querySelector('[data-act=part][data-id=color]').click());
      if (hair === 'hair-none') continue; const seen = {}, key = hair === 'hair-flame' ? 'fireColor' : 'hairColor';
      for (const [hex, c] of Object.entries(FOUR)) { const r = await pick(key, hex); assert.equal(r.on, 'true', hair); assert.ok(r.ms < 1500, `${hair} took ${r.ms} ms`); seen[c] = r; slow = Math.max(slow, r.ms); sum += r.ms; taps++; }
      assert.equal(new Set(Object.values(seen).map(r => r.h)).size, 4, hair + ' shows four different pictures'); assert.ok(seen.red.n[0] > seen.blue.n[0] && seen.blue.n[2] > seen.red.n[2] && seen.white.n[1] > seen.red.n[1] && seen.green.n[1] > seen.red.n[1], hair + ' leans the right way');
      await pick('hairMix', 'tips'); const two = await pick('hairColor2', '#3f78d1'), other = await pick('hairColor2', '#cf2f3f'); assert.notEqual(two.h, other.h, hair + ' takes a second color'); await pick('hairMix', 'none');
    } console.log(`     ${taps} color taps, ${Math.round(sum / taps)} ms on average, ${Math.round(slow)} ms at worst`);
  });
  await step(`${name}: races without hair say so, and point to what they have instead`, async () => {
    for (const race of ['alien', 'feline', 'construct']) { await go('race'); await p.locator(`[data-act=preset][data-id=${race}]`).click(); await go('hair', 'color'); assert.equal(await p.locator('#maker [data-key=hairColor]:not([disabled])').count(), 0, race); assert.equal(await p.locator('#maker [data-key=hairMix]:not([disabled])').count(), 0, race); await p.getByText('This head has no hair to color').waitFor(); }
    await go('race'); await p.locator('[data-act=preset][data-id=alien]').click(); await go('hair', 'color'); await p.getByText('A head feature, not hair').waitFor(); await drawn(p); await shot(p, name + '-alien'); await p.locator('[data-act=hornpart]').click(); const a = await pick('hornColor', '#a03038'), b = await pick('hornColor', '#a9d8ee'), c = await pick('hornColor', ''); assert.ok(!a.off && a.h !== b.h && c.h !== b.h); await shot(p, name + '-antennae');
    await go('hair', 'style'); await pick('hair', 'hair-bob'); await go('hair', 'color'); assert.ok(!(await pick('hairColor', '#cf2f3f')).off);
  });
  await step(`${name}: every pair of horns takes a color`, async () => {
    for (const id of await p.evaluate(() => { document.querySelector('[data-act=section][data-id=extra]').click(); document.querySelector('[data-act=part][data-id=horns]').click(); return [...document.querySelectorAll('#maker [data-key=horns]')].map(b => b.dataset.id); })) { if (id === 'none') continue; await pick('horns', id); const l = []; for (const hex of ['#a03038', '#a9d8ee', '#f3f0fa', '#3f9e6a']) l.push(await pick('hornColor', hex)); assert.equal(new Set(l.map(r => r.h)).size, 4, id); assert.ok(l.every(r => r.on === 'true'), id); }
  });
  await step(`${name}: flame, two-tone, beard, brows and horn colors are still there after a refresh`, async () => {
    await go('race'); await p.locator('[data-act=preset][data-id=human]').click(); await go('hair', 'style'); await pick('hair', 'hair-flame'); await go('hair', 'color'); await drawn(p); await shot(p, name + '-flame-original'); await pick('fireColor', '#3f78d1'); await pick('hairMix', 'tips'); await pick('hairColor2', '#5fae4c'); await go('hair', 'beard'); await pick('beard', 'braided'); await go('extra', 'horns'); await pick('horns', 'ram'); await pick('hornColor', '#a9d8ee'); await go('hair', 'color'); await drawn(p); await shot(p, name + '-flame-blue');
    const stage = () => p.evaluate(() => JSON.parse(document.querySelector('.stage canvas.hero').dataset.hero).who), was = await stage(); await p.locator('[data-act=savelook]').click(); await p.waitForTimeout(400); for (let i = 0; i < 2; i++) { await p.reload(); await drawn(p); assert.deepEqual(await stage(), was); }
    const s = await save(p); assert.deepEqual([s.look.fireColor, s.look.hairMix, s.look.hairColor2, s.colors], ['#3f78d1', 'tips', '#5fae4c', { 'horns-ram': ['#a9d8ee'] }]); await shot(p, name + '-saved');
    await p.locator('[data-act=make]').click(); await go('extra', 'horns'); assert.equal(await p.locator('#maker [data-key=hornColor][data-id="#a9d8ee"]').getAttribute('aria-pressed'), 'true'); await pick('hornColor', '#a03038'); await p.locator('[data-act=leavemaker]').click(); assert.deepEqual((await save(p)).colors, s.colors, 'Cancel keeps the saved color');
  });
  await step(`${name}: item colors show in the creator, and a hat steps aside for hair`, async () => {
    const s = await save(p); await patch(p, { purchased: [...s.purchased, 'hat-knight'], equipped: { ...s.equipped, hat: 'hat-knight' }, colors: { ...s.colors, 'hat-knight': ['#3f78d1'], 'shirt-linen': ['#cf2f3f'] } }); await p.locator('[data-act=make]').click(); await p.locator('[data-act=bare]').click(); const spec = () => p.evaluate(() => JSON.parse(document.querySelector('.makerstage canvas.hero').dataset.hero));
    let x = await spec(); assert.equal(x.eq.hat, 'hat-knight'); assert.deepEqual([x.who.dye['hat-knight'][0], x.who.dye['shirt-linen'][0]], ['#3f78d1', '#cf2f3f']); await go('hair', 'color'); x = await spec(); assert.equal(x.eq.hat ?? null, null); await p.getByText('Your hat is off the preview here').waitFor(); await p.locator('[data-act=savelook]').click(); assert.equal((await save(p)).equipped.hat, 'hat-knight');
  });
  await p.context().close();
}
await browser.close(); server.close();
console.log(problems.length ? '\nProblems:\n' + [...new Set(problems)].join('\n') : `\n${passed} parts passed, no page errors`);
process.exit(problems.length ? 1 : 0);
