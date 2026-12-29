// The January playtest, replayed in a real browser: missed clicks, celebrations in the way, blank heroes and leftovers.
//   node tests/playtest.mjs clicks | loading | resets | screens      (no argument: all)      ONLY=phone, android or desktop
// APP=folder runs it against another copy of the app, for example the release before, to see the bugs themselves. SHOTS=folder saves screenshots.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright'), root = process.env.APP ?? new URL('..', import.meta.url).pathname, part = process.argv[2] ?? 'all', shots = process.env.SHOTS;
if (shots) await mkdir(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer(async (q, r) => { const path = new URL(q.url, 'http://x').pathname; try { const b = await readFile(join(root, normalize(path === '/' ? '/index.html' : path))); r.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(b); } catch { r.writeHead(404).end(); } }).listen(0);
await new Promise(r => server.once('listening', r)); const url = `http://localhost:${server.address().port}/`, browser = await chromium.launch(); let passed = 0; const failed = [];
const SIZES = { desktop: [{ width: 1366, height: 860 }, {}], phone: [{ width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], android: [{ width: 360, height: 740 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }] };
const sizes = Object.entries(SIZES).filter(([n]) => !process.env.ONLY || process.env.ONLY === n);
const save = p => p.evaluate(() => JSON.parse(localStorage.getItem('irl.save3')));
async function open([viewport, extra], change = {}) {
  const c = await browser.newContext({ viewport, ...extra }); c.setDefaultTimeout(6000); const p = await c.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
  await p.goto(url); await p.locator('[data-act=local]').click(); await p.getByRole('button', { name: 'Begin the journey' }).click(); await p.waitForTimeout(300); await patch(p, change); return p;
}
const patch = async (p, o) => { await p.evaluate(o => { const s = JSON.parse(localStorage.getItem('irl.save3')); localStorage.setItem('irl.save3', JSON.stringify({ ...s, ...o })); }, o); await p.reload(); await p.waitForFunction(() => document.querySelector('.stage canvas[data-ready], #main canvas[data-ready], #main .page')); };
const step = (name, p, size) => async (what, fn) => { try { await fn(); passed++; console.log(`ok   ${name}: ${what}`); } catch (e) { failed.push(`${name}: ${what}`); if (shots) await p.screenshot({ path: `${shots}/fail-${name}-${failed.length}.png` }).catch(() => {}); console.log(`FAIL ${name}: ${what}\n     ${e.message.split('\n').slice(0, 4).join('\n     ')}`); } };
const shut = p => p.evaluate(() => document.querySelector('#sheet').open && document.querySelector('#sheet').close());
const go = async (p, hash) => { await shut(p); await p.evaluate(h => { location.hash = h; }, hash); await p.waitForTimeout(650); };
// Presses a button, lets the page redraw itself while the finger is down, then lets go in the same place.
const redraw = p => p.evaluate(() => dispatchEvent(new StorageEvent('storage', { key: 'irl.save3' })));
async function slowPress(p, l, during = redraw) { await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await during(p); await p.waitForTimeout(60); await p.mouse.up(); await p.waitForTimeout(120); }

async function clicks(name, size) {
  const p = await open(size, { coins: 5000, purchased: ['hat-wizard', 'hat-wool', 'face-round'].filter(Boolean) }), test = step(name, p), tap = l => size[1].hasTouch ? l.tap() : l.click();
  await test('a press survives the page redrawing under it: complete, pins, tabs, filters, Equip, Undo', async () => {
    const lost = [];
    await slowPress(p, p.locator('#main [data-act=complete]').first()); if ((await save(p)).history.length !== 1) lost.push('complete');
    await slowPress(p, p.locator('.toast button', { hasText: 'Undo' }).first()); if ((await save(p)).history.length !== 0) lost.push('undo'); await p.waitForTimeout(600);
    await slowPress(p, p.locator('#main [data-act=hometab][data-id=weekly]')); if (await p.locator('#main [data-act=hometab][data-id=weekly]').getAttribute('aria-pressed') !== 'true' && !await p.locator('#main [data-act=hometab][data-id=weekly][aria-selected=true]').count()) lost.push('quest filter');
    await go(p, 'activities'); await slowPress(p, p.locator('#main [data-act=pinsheet]').first()); if (!await p.locator('#sheet').evaluate(d => d.open)) lost.push('pin'); await shut(p); await p.waitForTimeout(600);
    await slowPress(p, p.locator('#main [data-act=cat][data-id=health]').first()); if (await p.locator('#main [data-act=cat][data-id=health][aria-pressed=true]').count() !== 1) lost.push('category');
    await go(p, 'avatar'); await slowPress(p, p.locator('.doll [data-act=slot][data-id=hat]')); await p.waitForTimeout(600); await slowPress(p, p.locator('#main [data-act=equip][data-id=hat-wizard]')); if ((await save(p)).equipped.hat !== 'hat-wizard') lost.push('equip');
    await slowPress(p, p.locator('#nav a[href="#progress"]')); if (await p.evaluate(() => location.hash) !== '#progress') lost.push('navigation');
    assert.deepEqual(lost, []);
  });
  await test('Equip on an item page works for someone who is quick', async () => {
    await go(p, 'home'); await patch(p, { equipped: { ...(await save(p)).equipped, hat: null } }); await go(p, 'collections'); await go(p, 'avatar'); await tap(p.locator('.doll [data-act=slot][data-id=hat]')); await p.waitForTimeout(600);
    await tap(p.locator('#main [data-act=view][data-id=hat-wool]').first()); await tap(p.locator('#sheet [data-act=equip]')); await p.waitForTimeout(100); assert.equal((await save(p)).equipped.hat, 'hat-wool');
  });
  await test('a double tap on an item in the shop still never buys it', async () => {
    await go(p, 'shop'); const n = (await save(p)).purchased.length, l = p.locator('#main [data-act=view]').nth(4); await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    for (let i = 0; i < 3; i++) { if (size[1].hasTouch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(110); } assert.equal((await save(p)).purchased.length, n);
  });
  await test('five fast taps on Buy buy once and pay once', async () => {
    await go(p, 'shop'); const a = await save(p), l = p.locator('#main [data-act=view]').nth(2); await tap(l); await p.waitForTimeout(700); const id = await p.locator('#sheet [data-item]').getAttribute('data-item'), price = Number((await p.locator('#sheet [data-act=buy]').innerText()).replace(/\D/g, ''));
    await p.evaluate(() => { const b = document.querySelector('#sheet [data-act=buy]'); for (let i = 0; i < 5; i++) b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: 200, clientY: 700 })); }); const b = await save(p); assert.deepEqual([b.purchased.filter(x => x === id).length, b.spent - a.spent], [1, price], id); assert.ok(b.coins >= a.coins - price, 'paid once');
  });
  await test('a level-up never opens over the screen, takes a tap or stops an entry', async () => {
    await shut(p); await patch(p, { xp: 208, history: [], coins: 0, titles: [], catXp: { home: 100, health: 108 } }); await go(p, 'activities'); await tap(p.locator('#main [data-act=cat][data-id=home]').first()); await p.waitForTimeout(500);
    let n = 0; for (const wait of [300, 500, 700, 700, 500, 500]) { const l = p.locator('#act-list [data-act=complete]'); await l.nth(0).scrollIntoViewIfNeeded(); const b = await l.nth(n % 2).boundingBox({ timeout: 1500 }); const had = (await save(p)).history.length; if (size[1].hasTouch) await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await p.waitForTimeout(wait); assert.equal((await save(p)).history.length, had + 1, `tap ${n + 1} did not count`); assert.equal(await p.locator('#sheet').evaluate(d => d.open), false, 'something opened by itself'); n++; }
  });
  assert.deepEqual(p.errors, []); await p.context().close();
}

// Slow artwork: every picture takes a while. The hero on screen must never go blank once it has been drawn, and must end up as the last thing chosen.
async function loading(name, size) {
  const p = await open(size, {}), test = step(name, p); let delay = 0; await p.route('**/assets/pixel/**', async r => { if (delay) await new Promise(ok => setTimeout(ok, delay * (.4 + Math.random()))); await r.continue().catch(() => {}); });
  const watch = sel => p.evaluate(sel => { window.blank = 0; window.frames = 0; window.watching = true; (function look() { if (!window.watching) return; const c = document.querySelector(sel); if (c) { window.frames++; const d = c.width > 2 ? c.getContext('2d').getImageData(0, Math.round(c.height * .4), c.width, 8).data : []; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; if (!n) window.blank++; } requestAnimationFrame(look); })(); }, sel), seen = () => p.evaluate(() => { window.watching = false; return [window.blank, window.frames]; });
  await test('changing equipment quickly over a slow line never blanks the hero, and ends on the last choice', async () => {
    const all = ['hat-wizard', 'hat-horned', 'hat-tophat', 'hat-pirate', 'hat-witch', 'hat-kraken']; await patch(p, { purchased: all, coins: 0 }); await go(p, 'avatar'); await p.waitForSelector('.stage canvas[data-ready]'); await p.locator('.doll [data-act=slot][data-id=hat]').click(); await p.waitForTimeout(700); delay = 500;
    await p.evaluate(() => 0); await watch('.stage canvas.hero'); for (const id of all) { await p.evaluate(id => document.querySelector(`#main [data-act=equip][data-id=${id}]`).click(), id); await p.waitForTimeout(90); }
    await p.waitForTimeout(1800); const [blank, frames] = await seen(); assert.ok(frames > 20); assert.equal(blank, 0, `${blank} of ${frames} frames were blank`); await p.waitForSelector('.stage canvas[data-ready]:not([data-stale])'); assert.equal(await p.evaluate(() => JSON.parse(document.querySelector('.stage canvas.hero').dataset.hero).eq.hat), 'hat-kraken'); delay = 0;
  });
  await test('changing race, hair, skin and horns quickly never blanks the hero', async () => {
    await patch(p, {}); await go(p, 'avatar'); await p.locator('[data-act=make]').click(); await p.waitForSelector('.stage canvas[data-ready]'); delay = 500; await watch('.stage canvas.hero');
    const click = async q => { await p.evaluate(q => document.querySelector(q)?.click(), q); await p.waitForTimeout(80); };
    for (const r of ['orc', 'elf', 'dragon', 'alien', 'wolf', 'demon']) await click(`[data-act=preset][data-id=${r}]`); await click('[data-act=section][data-id=hair]'); for (const h of ['hair-locs', 'hair-braids', 'hair-mohawk']) await click(`#maker [data-key=hair][data-id=${h}]`); await click('[data-act=section][data-id=extra]'); await click('[data-act=part][data-id=horns]'); for (const h of ['antlers', 'ram', 'none']) await click(`#maker [data-key=horns][data-id=${h}]`);
    await p.waitForTimeout(2500); const [blank, frames] = await seen(); assert.equal(blank, 0, `${blank} of ${frames} frames were blank`); await p.waitForSelector('.stage canvas[data-ready]:not([data-stale])'); delay = 0;
    // The finished picture is the same one a fresh page draws, so no late picture slipped over it.
    const print = () => p.evaluate(() => { const c = document.querySelector('.stage canvas.hero'), d = c.getContext('2d').getImageData(0, 0, c.width, Math.round(c.height * .55)).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3]) | 0; return h; });
    await p.evaluate(() => document.documentElement.classList.add('calm')); await p.waitForTimeout(400); const a = await print(); await p.locator('[data-act=savelook]').click(); await patch(p, { settings: { calm: true, private: false } }); await go(p, 'avatar'); await p.locator('[data-act=make]').click(); await p.waitForSelector('.stage canvas[data-ready]'); await p.waitForTimeout(400); assert.equal(await print(), a);
  });
  await test('every item preview in the shop arrives over a slow line', async () => {
    delay = 500; await go(p, 'shop'); for (let i = 0; i < 8; i++) { await p.evaluate(() => scrollBy(0, innerHeight * .8)); await p.waitForTimeout(150); } await p.waitForFunction(() => [...document.querySelectorAll('#main canvas[data-hero]')].filter(c => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).every(c => c.dataset.ready === '' && c.width > 2)); delay = 0;
  });
  assert.deepEqual(p.errors, []); await p.context().close();
}

async function resets(name, size) {
  const p = await open(size, { coins: 90, purchased: ['hat-wizard'] }), test = step(name, p), tap = l => size[1].hasTouch ? l.tap() : l.click();
  await test('Reset my character keeps the progress, says so first, and Cancel changes nothing', async () => {
    const a = await save(p); await p.locator('[data-act=settings]').click(); await tap(p.locator('[data-act=resetlook1]')); const said = await p.locator('#sheet').innerText(); assert.match(said, /Kept[^]*90 coins, level 1/); await tap(p.locator('#sheet .acts [data-act=close]')); assert.deepEqual(await save(p), a);
    await p.locator('[data-act=settings]').click(); await tap(p.locator('[data-act=resetlook1]')); await p.waitForTimeout(650); await tap(p.locator('[data-act=resetlook-yes]')); const b = await save(p); assert.deepEqual([b.coins, b.purchased, b.name], [a.coins, a.purchased, a.name]); await p.locator('[data-act=leavemaker]').first().click();
  });
  await test('Erase all progress leaves nothing of the last hero behind', async () => {
    await go(p, 'fellowship'); await p.waitForSelector('.post'); await p.evaluate(async () => { const k = 'irl.social.demo', x = JSON.parse(localStorage.getItem(k)); x.blocked = x.friends.splice(0, 2); x.friends.push(...x.incoming.splice(0)); localStorage.setItem(k, JSON.stringify(x)); }); await patch(p, { interests: ['fun'], favorites: ['dishes'], coins: 90 });
    await go(p, 'shop'); await p.locator('[data-act=afford]').click(); await p.locator('[data-act=settings]').click(); await tap(p.locator('[data-act=reset]')); assert.match(await p.locator('#sheet').innerText(), /Erased[^]*90 coins[^]*Demo friends[^]*Kept/); await tap(p.locator('#sheet [data-act=reset-yes]')); await p.getByRole('button', { name: 'Begin the journey' }).click();
    const s = await save(p), social = await p.evaluate(() => JSON.parse(localStorage.getItem('irl.social.demo'))); assert.deepEqual([s.coins, s.interests, s.favorites, s.history, social.blocked], [0, [], [], [], []]); assert.ok(social.incoming.length); await go(p, 'shop'); assert.equal(await p.locator('[data-act=afford][aria-pressed=true]').count(), 0);
    await p.locator('[data-act=settings]').click(); await tap(p.locator('[data-act=restore]')); assert.equal((await save(p)).coins, 90, 'the old save can come back');
  });
  assert.deepEqual(p.errors, []); await p.context().close();
}
const parts = { clicks, loading, resets };
for (const [n, f] of Object.entries(parts)) if (part === 'all' || part === n) await Promise.all(sizes.map(([name, size]) => f(name, size).catch(e => { failed.push(`${name}: ${n}`); console.log(`FAIL ${name}: ${n}\n     ${e.message.split('\n').slice(0, 4).join('\n     ')}`); })));
await browser.close(); server.close(); console.log(`${passed} passed, ${failed.length} failed`); process.exit(failed.length ? 1 : 0);
