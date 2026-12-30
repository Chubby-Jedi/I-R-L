// The January playtest, replayed in a real browser: missed clicks, celebrations in the way, blank heroes and leftovers.
//   node tests/playtest.mjs clicks | loading | resets | features | living      (no argument: all)      ONLY=phone, android or desktop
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
async function slowPress(p, l, during = redraw) { await l.evaluate(e => e.scrollIntoView({ block: 'nearest' })); let b; for (let i = 0; !(b = await l.boundingBox()) && i < 20; i++) await p.waitForTimeout(50); // the page may be redrawing just then
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await during(p); await p.waitForTimeout(60); await p.mouse.up(); await p.waitForTimeout(120); }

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
    await slowPress(p, p.locator('.subnav a[href="#progress"]')); if (await p.evaluate(() => location.hash) !== '#progress') lost.push('navigation');
    assert.deepEqual(lost, []);
  });
  await test('Equip on an item page works for someone who is quick', async () => {
    await go(p, 'home'); await patch(p, { equipped: { ...(await save(p)).equipped, hat: null } }); await go(p, 'collections'); await go(p, 'avatar'); await tap(p.locator('.doll [data-act=slot][data-id=hat]')); await p.waitForTimeout(600);
    await tap(p.locator('#main [data-act=view][data-id=hat-wool]').first()); await p.waitForTimeout(300); await tap(p.locator('#sheet [data-act=equip]')); await p.waitForTimeout(100); assert.equal((await save(p)).equipped.hat, 'hat-wool');
  });
  await test('a double tap on an item in the shop still never buys it', async () => {
    await go(p, 'shop'); const n = (await save(p)).purchased.length, l = p.locator('#main [data-act=try]').nth(4); await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    for (let i = 0; i < 3; i++) { if (size[1].hasTouch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(110); } assert.equal((await save(p)).purchased.length, n);
  });
  await test('five fast taps on Buy buy once and pay once', async () => {
    await go(p, 'shop'); const a = await save(p), l = p.locator('#main [data-act=try]').nth(2); await tap(l); await p.waitForTimeout(700); await tap(p.locator('.fitting [data-act=view]')); await p.waitForTimeout(700); const id = await p.locator('#sheet [data-item]').getAttribute('data-item'), price = Number((await p.locator('#sheet [data-act=buy]').innerText()).replace(/\D/g, ''));
    await p.evaluate(() => { const b = document.querySelector('#sheet [data-act=buy]'); for (let i = 0; i < 5; i++) b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: 200, clientY: 700 })); }); const b = await save(p); assert.deepEqual([b.purchased.filter(x => x === id).length, b.spent - a.spent], [1, price], id); assert.ok(b.coins >= a.coins - price, 'paid once');
  });
  await test('a level-up never opens over the screen, takes a tap or stops an entry', async () => {
    await shut(p); await patch(p, { xp: 208, history: [], coins: 0, titles: [], catXp: { home: 100, health: 108 } }); await go(p, 'activities'); await tap(p.locator('#main [data-act=cat][data-id=home]').first()); await p.waitForTimeout(500);
    // Right after a scroll, a tap in the same place within half a second counts as a double tap.
    let n = 0, was = -99; for (const wait of [300, 500, 700, 700, 500, 500]) { const l = p.locator('#act-list [data-act=complete]'); await l.nth(n % 2).evaluate(e => e.scrollIntoView({ block: 'center' })); const b = await l.nth(n % 2).boundingBox({ timeout: 1500 }); if (Math.abs(b.y - was) < 40) await p.waitForTimeout(300); was = b.y; const had = (await save(p)).history.length; if (size[1].hasTouch) await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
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
    // Both are brought to one small size first: with motion off the picture is made at another size than while it moves.
    const print = () => p.evaluate(() => { const c = document.querySelector('.stage canvas.hero'), o = document.createElement('canvas'); o.width = 52; o.height = 38; const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, 52, 38); return [...g.getImageData(0, 0, 52, 38).data]; }), apart = (a, b) => a.reduce((n, v, k) => n + Math.abs(v - b[k]), 0) / a.length;
    await p.evaluate(() => document.documentElement.classList.add('calm')); await p.waitForTimeout(400); const a = await print(); await p.locator('[data-act=savelook]').click(); await patch(p, { settings: { calm: true, private: false } }); await go(p, 'avatar'); await p.locator('[data-act=make]').click(); await p.waitForSelector('.stage canvas[data-ready]'); await p.waitForTimeout(400); const off = apart(await print(), a); await p.evaluate(() => { document.querySelector('#maker [data-act=preset][data-id=alien]')?.click(); }); await p.waitForTimeout(1500); const other = apart(await print(), a); assert.ok(off < 7 && other > off * 2.5, `the same hero differs by ${off.toFixed(1)}, another race by ${other.toFixed(1)}`);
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
// Wishlist, chosen interests, the weekly recap and challenges, as a player meets them.
async function features(name, size) {
  const p = await open(size, { coins: 100 }), test = step(name, p), tap = l => size[1].hasTouch ? l.tap() : l.click(), one = s => p.locator(s).first();
  await test('a wish: heart on a card, featured on Home, coins still missing, granted when bought, gone from the shop', async () => {
    await go(p, 'shop'); const id = await p.locator('#main .item [data-act=wish]').first().getAttribute('data-id');
    await tap(p.locator(`#main .item [data-act=wish][data-id="${id}"]`)); await tap(p.locator('#main .item [data-act=wish]').nth(3)); let s = await save(p); assert.equal(s.wishes.ids.length, 2); assert.equal(s.wishes.main, id);
    await go(p, 'home'); const card = p.locator('#main .wishcard').first(); assert.match(await card.innerText(), /100/); assert.ok(await card.locator('canvas').count()); await p.reload(); await p.waitForTimeout(500); assert.equal((await save(p)).wishes.main, id, 'kept after a reload');
    await patch(p, { coins: 9000 }); await go(p, 'shop'); await tap(p.locator(`#main .item .pic[data-id="${id}"], #main .item [data-id="${id}"].pic`).first()); await p.waitForTimeout(700); await tap(p.locator('.fitting [data-act=view]')); await p.waitForTimeout(700); await tap(p.locator('#sheet [data-act=buy]').first()); await p.waitForTimeout(200); const sure = p.locator('#sheet [data-act=buy-yes], #sheet [data-act=buy]'); if (!(await save(p)).purchased.includes(id) && await sure.count()) await tap(sure.first()); await p.waitForTimeout(500);
    s = await save(p); assert.ok(s.purchased.includes(id)); assert.ok(!s.wishes.ids.includes(id)); await go(p, 'shop'); assert.equal(await p.locator(`#main .item [data-id="${id}"]`).count(), 0, 'owned items leave the shop');
  });
  await test('Leisure alone gives Leisure only, new suggestions keep finished work, and pins stay', async () => {
    await patch(p, { interests: ['fun'], favorites: ['dishes'] }); await go(p, 'home');
    const cats = () => p.evaluate(async () => { const { questBoard } = await import('./js/core/quests.js'), s = JSON.parse(localStorage.getItem('irl.save3')), b = questBoard(s, Date.now()); return ['daily', 'weekly', 'monthly'].flatMap(k => b[k]).map(x => x.a).filter(a => a.id !== 'dishes').map(a => a.cat); });
    await tap(one('#main [data-act=redraw]')); await p.waitForTimeout(500); const got = await cats(); assert.ok(got.length && got.every(c => c === 'fun'), got.join()); assert.ok((await save(p)).activities.find(a => a.id === 'dishes')?.pinned || (await save(p)).favorites.includes('dishes'));
    const first = one('#main .list [data-act=complete]'); await tap(first); await p.waitForTimeout(300); const { coins, history } = await save(p); for (let i = 0; i < 4; i++) { await tap(one('#main [data-act=redraw]')); await p.waitForTimeout(250); } const s = await save(p); assert.equal(s.coins, coins, 'drawing again pays nothing'); assert.equal(s.history.length, history.length);
    assert.equal(await p.locator('#main details[data-fold=done]').evaluate(d => d.open), false); await tap(p.locator('#main details[data-fold=done] summary')); assert.ok(await p.locator('#main details[data-fold=done] [data-act=undo]').count());
  });
  await test('the weekly recap adds up, compares, and goes back to earlier weeks', async () => {
    const s = await p.evaluate(async () => { const { newSave } = await import('./js/core/save.js'), { complete } = await import('./js/core/game.js'); const now = Date.now(), s = newSave(now - 20 * 864e5); s.onboarded = true; for (let d = 16; d >= 0; d--) for (const id of ['read', 'dishes', 'draw']) complete(s, id, now - d * 864e5 - 6e4); return s; }); await patch(p, s); await go(p, 'progress');
    const box = p.locator('#main .recap'), text = () => box.innerText(), now = await text(); assert.match(now, /coins/i); assert.ok(!/missed|failed|lost|behind|streak/i.test(now), now); await tap(box.locator('[data-act=week]').first()); await p.waitForTimeout(400); const before = await text(); assert.notEqual(before, now); assert.match(before, /21/);
  });
  await test('a guest can try a challenge with fictional friends, clearly marked, and gets no real reward from it', async () => {
    await go(p, 'fellowship'); await tap(p.locator('[data-act=feltab][data-id=together]')); await p.waitForTimeout(400); await tap(one('#main [data-act=chask][data-id=gather]')); assert.match(await p.locator('#sheet').innerText(), /Demo\.[^]*fictional/); assert.ok(await p.locator('#sheet [data-act=chstart]').isDisabled());
    await tap(p.locator('#sheet [data-act=chpick]').first()); await tap(p.locator('#sheet [data-act=chstart]')); await p.waitForTimeout(500); const box = p.locator('#main .challenge'); assert.equal(await box.locator('.tag').innerText(), 'Demo'); assert.equal(await box.locator('.crew li').count(), 2); assert.ok(!/Read|dishes|Draw/.test(await box.innerText())); assert.equal((await save(p)).fellowship?.wins ?? 0, 0);
    await tap(box.locator('[data-act=chleave]')); await tap(p.locator('#sheet [data-act="chleave-yes"]')); await p.waitForTimeout(400); assert.equal(await p.locator('#main .challenge').count(), 0);
  });
  await test('no screen is wider than the display', async () => { for (const r of ['home', 'activities', 'avatar', 'shop', 'progress', 'fellowship']) { await go(p, r); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), r); } });
  assert.deepEqual(p.errors, []); await p.context().close();
}
// The hero, the pet and the scene are alive, stay sharp, keep still on request and cost little.
async function living(name, size) {
  const eq = { hat: 'hat-wizard', shirt: 'shirt-linen', pants: 'pants-brown', shoes: 'shoes-worn', back: 'back-cape', pet: 'pet-cat', background: 'bg-frost' }, p = await open(size, { purchased: ['hat-wizard', 'back-cape', 'pet-cat', 'bg-frost', 'hat-wool'], equipped: eq }), test = step(name, p);
  const film = (ms, sel) => p.evaluate(async ([ms, sel]) => { const c = document.querySelector(sel), seen = new Map(), t = performance.now(); while (performance.now() - t < ms) { await new Promise(requestAnimationFrame); const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let h = 7; for (let i = 0; i < d.length; i += 4 * 61) h = (h * 31 + d[i] + d[i + 3] * 7) | 0; seen.set(h, 1); } return seen.size; }, [ms, sel]);
  await go(p, 'avatar'); await p.waitForSelector('.stage canvas[data-hero][data-ready]');
  await test('hero, pet and scene move', async () => { const hero = await film(5200, '.stage canvas[data-hero]'), air = await film(1500, '.stage canvas[data-air]'); assert.ok(hero >= 3, `hero ${hero}`); assert.ok(air >= 5, `scene ${air}`); });
  await test('the pet moves by itself while the hero stands', async () => {
    const n = await p.evaluate(async () => { const c = document.querySelector('.stage canvas[data-hero]'), seen = new Set(), t = performance.now(); while (performance.now() - t < 11500) { await new Promise(r => setTimeout(r, 30)); const d = c.getContext('2d').getImageData(Math.floor(c.width * .7), 0, Math.floor(c.width * .3), c.height).data; let h = 0; for (let i = 3; i < d.length; i += 4) h = (h * 31 + d[i]) | 0; seen.add(h); } return seen.size; }); assert.ok(n >= 4, `${n} different poses`);
  });
  await test('every item stays in view: hero whole, from hat to shoes, at every height and build', async () => {
    for (const height of ['short', 'standard', 'tall']) for (const build of ['slender', 'stocky', 'stout']) { await p.evaluate(([height, build]) => { const s = JSON.parse(localStorage.getItem('irl.save3')); s.look = { ...s.look, height, build }; localStorage.setItem('irl.save3', JSON.stringify(s)); }, [height, build]); await p.reload(); await p.waitForSelector('.stage canvas[data-hero][data-ready]');
      const ok = await p.evaluate(() => { const c = document.querySelector('.stage canvas[data-hero]'), s = c.closest('.stage').getBoundingClientRect(), b = c.getBoundingClientRect(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let edge = 0, l = 1e9, r = -1; for (let x = 0; x < c.width; x++) if (d[x * 4 + 3] > 200) edge++; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 200) { l = Math.min(l, x); r = Math.max(r, x + 1); } const k = Math.min(b.width / c.width, b.height / c.height), left = b.left + (b.width - c.width * k) / 2; /* the clear air beside the hero may reach further than the stage, the hero may not */ return [edge === 0, left + l * k >= s.left - 1 && left + r * k <= s.right + 1 && b.top >= s.top - 1 && b.bottom <= s.bottom + 1, b.height / s.height > .6]; }); assert.deepEqual(ok, [true, true, true], `${height} ${build}`); }
  });
  await test('the hero stays in view while the wardrobe scrolls', async () => { await p.locator('.doll [data-act=slot][data-id=hat]').click(); await p.waitForTimeout(300); await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(300); const [top, bottom, h] = await p.evaluate(() => { const b = document.querySelector('.two.wide .stage').getBoundingClientRect(); return [b.top, b.bottom, innerHeight]; }); assert.ok(top > 20 && bottom < h, `${top} ${bottom}`); });
  await test('drawing it all takes a small part of each second', async () => { await p.evaluate(() => scrollTo(0, 0)); const ms = await p.evaluate(async () => { const { paintAir } = await import('./js/ui/ambience.js'); const c = document.createElement('canvas'); c.width = 480; c.height = 300; let worst = 0; const { AMBIENCE } = await import('./js/data/ambience.js'); for (const id of Object.keys(AMBIENCE)) { c.dataset.air = id; const t = performance.now(); for (let i = 0; i < 100; i++) paintAir(c, i); worst = Math.max(worst, (performance.now() - t) / 100); } return worst; }); assert.ok(ms < 8, `${ms.toFixed(2)} ms a frame`); console.log(`     slowest scene: ${ms.toFixed(2)} ms a frame, 12 frames a second`); });
  await test('reduced motion keeps all of it still', async () => { await p.emulateMedia({ reducedMotion: 'reduce' }); await p.reload(); await p.waitForSelector('.stage canvas[data-hero][data-ready]'); await p.waitForTimeout(500); assert.equal(await film(3500, '.stage canvas[data-hero]'), 1); assert.equal(await film(1000, '.stage canvas[data-air]'), 1); });
  assert.deepEqual(p.errors, []); await p.context().close();
}
const parts = { clicks, loading, resets, features, living };
for (const [n, f] of Object.entries(parts)) if (part === 'all' || part === n) await Promise.all(sizes.map(([name, size]) => f(name, size).catch(e => { failed.push(`${name}: ${n}`); console.log(`FAIL ${name}: ${n}\n     ${e.message.split('\n').slice(0, 4).join('\n     ')}`); })));
await browser.close(); server.close(); console.log(`${passed} passed, ${failed.length} failed`); process.exit(failed.length ? 1 : 0);
