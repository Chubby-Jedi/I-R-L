// Plays the real app in Chromium. Two independent parts: `play` and `layout` (default: both).
// Needs Playwright: npm i --no-save playwright
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('..', import.meta.url).pathname, shots = process.env.SHOTS;
if (shots) await mkdir(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// Served under a subfolder, the way GitHub Pages serves a project site.
const server = createServer(async (q, r) => {
  const path = new URL(q.url, 'http://x').pathname.replace(/^\/i-r-l/, '');
  try { const b = await readFile(join(root, normalize(path === '/' ? '/index.html' : path))); r.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(b); } catch { r.writeHead(404).end(); }
}).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/i-r-l/`;
const browser = await chromium.launch(), problems = [];
let passed = 0;
const part = process.argv[2] ?? 'all';
// The playthrough is one story, so later steps mean nothing once one fails.
const step = async (name, fn) => { if (part === 'play' && problems.length) return console.log('skip ' + name); try { await fn(); passed++; console.log('ok   ' + name); } catch (e) { problems.push(name); console.log('FAIL ' + name + '\n     ' + e.message.split('\n').slice(0, 6).join('\n     ')); } };
const watch = p => { p.on('pageerror', e => problems.push('page error: ' + e.message)); p.on('console', m => m.type() === 'error' && problems.push('console: ' + m.text())); p.on('response', r => r.status() >= 400 && problems.push(r.status() + ' ' + r.url())); };
const save = p => p.evaluate(() => JSON.parse(localStorage.getItem('irl.save')));
const patch = async (p, o) => { await p.evaluate(o => localStorage.setItem('irl.save', JSON.stringify({ ...JSON.parse(localStorage.getItem('irl.save')), ...o })), o); await p.reload(); };
const shot = async (p, n) => { if (shots) { await p.waitForTimeout(80); await p.screenshot({ path: `${shots}/${n}.png` }); } };
const nav = (p, n) => p.locator('#nav').getByRole('link', { name: n }).click();

const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, acceptDownloads: true });
ctx.setDefaultTimeout(4000);
const p = await ctx.newPage(); watch(p);
await p.clock.install({ time: new Date(2026, 5, 3, 9, 0) });
await p.goto(url);

if (part !== 'layout') {
await step('first run creates a hero', async () => {
  await shot(p, '01-welcome');
  await p.fill('#hero-name', '<b>Rhea</b>'); await p.click('dialog .sw[data-key=skin] >> nth=4'); await p.getByRole('button', { name: 'Curls' }).click();
  assert.equal(await p.inputValue('#hero-name'), '<b>Rhea</b>');
  await p.getByRole('button', { name: 'Begin the journey' }).click();
  assert.equal(await p.textContent('.who b'), '<b>Rhea</b>'); await shot(p, '02-home');
});
await step('six rapid clicks on one activity pay once', async () => {
  await p.evaluate(() => { const b = document.querySelector('.do[data-id=read]'); for (let i = 0; i < 6; i++) b.click(); });
  const s = await save(p); assert.equal(s.history.length, 1); assert.equal(s.history[0].coins, 15); assert.equal(s.coins, 25);
  if (shots) { await p.clock.runFor(300); await shot(p, '03-reward'); }
  await p.clock.runFor(1500); assert.equal(await p.textContent('#coins'), '25');
});
await step('undo returns the activity', async () => {
  await p.locator('.toast button').first().click(); let s = await save(p); assert.equal(s.coins, 0); assert.equal(s.xp, 0);
  await p.click('.do[data-id=read]'); s = await save(p); assert.equal(s.history.length, 1);
});
await step('cooldown blocks, then reopens', async () => {
  await p.click('.do[data-id=water]'); assert.equal(await p.locator('button.do[data-id=water]').count(), 0);
  await p.clock.fastForward(46 * 60000); assert.equal(await p.locator('button.do[data-id=water]').count(), 1);
});
await step('quick log and level-up celebration', async () => {
  await p.getByRole('button', { name: 'Log activity' }).click(); await p.fill('#log-q', 'exer'); assert.equal(await p.locator('#log-list .row').count(), 1); await shot(p, '04-log');
  await p.click('#log-list .do'); await p.clock.runFor(1900); assert.match(await p.textContent('dialog'), /Level 2/); await shot(p, '05-level'); await p.getByRole('button', { name: 'Onward' }).click();
});
await step('custom activity: create, validate, complete, edit, delete', async () => {
  await nav(p, 'Activities'); await p.getByRole('button', { name: 'New activity' }).click(); await p.click('#edit-form .btn.gold'); assert.match(await p.textContent('#ed-err'), /name/);
  await p.fill('#ed-name', 'Feed <img src=x onerror=alert(1)>'); await p.click('dialog [data-id=moderate]'); await p.click('dialog [data-id=repeat]'); await p.fill('#ed-cool', '1'); await p.click('#edit-form .btn.gold'); assert.match(await p.textContent('#ed-err'), /Cooldown/);
  await p.fill('#ed-cool', '30'); await shot(p, '06-editor'); await p.click('#edit-form .btn.gold');
  let a = (await save(p)).activities.at(-1); assert.equal(a.effort, 'moderate'); assert.equal(a.cooldown, 30); assert.equal(await p.locator('main img').count(), 0);
  await shot(p, '07-activities'); await p.click(`.do[data-id=${a.id}]`); assert.equal((await save(p)).history.at(-1).coins, 10);
  await p.click(`[data-act=edit][data-id=${a.id}]`); await p.fill('#ed-name', 'Feed the cat'); await p.click('#edit-form .btn.gold'); assert.equal((await save(p)).activities.at(-1).name, 'Feed the cat');
  const coins = (await save(p)).coins; await p.click(`[data-act=edit][data-id=${a.id}]`); await p.getByRole('button', { name: 'Delete' }).click(); await p.getByRole('button', { name: 'Delete activity' }).click();
  const s = await save(p); assert.ok(!s.activities.some(x => x.id === a.id)); assert.equal(s.coins, coins);
});
await step('shop: too poor, then buy, wear, persist, take off', async () => {
  await nav(p, 'Shop'); await shot(p, '08-shop'); await p.click('[data-act=view][data-id=back-cape].btn'); assert.match(await p.textContent('dialog'), /You need \d+ more coin/); assert.equal(await p.locator('dialog [data-act=buy]').count(), 0); await p.getByRole('button', { name: 'Close' }).click();
  await patch(p, { coins: 400 }); await p.click('.btn[data-id=back-cape]'); await shot(p, '09-buy');
  await p.evaluate(() => { const b = document.querySelector('[data-act=buy]'); b.click(); b.click(); });
  let s = await save(p); assert.equal(s.coins, 400 - 160 + 10); assert.equal(s.equipped.back, 'back-cape');
  await p.reload(); assert.equal(await p.textContent('#coins'), '250'); s = await save(p); assert.equal(s.equipped.back, 'back-cape');
  await nav(p, 'Avatar'); await p.getByRole('button', { name: 'Back', exact: true }).click(); await shot(p, '10-avatar'); await p.getByRole('button', { name: 'Take off' }).click(); assert.equal((await save(p)).equipped.back, null);
  await p.click('.btn[data-act=equip][data-id=back-cape]'); assert.equal((await save(p)).equipped.back, 'back-cape');
});
await step('locked items cannot be bought', async () => { await nav(p, 'Shop'); await p.click('.pic[data-id=back-phoenix]'); assert.match(await p.textContent('dialog'), /Reach level 12/); assert.equal(await p.locator('[data-act=buy]').count(), 0); await p.keyboard.press('Escape'); });
await step('refresh keeps everything', async () => { const a = await save(p); await p.reload(); await nav(p, 'Home'); assert.deepEqual(await save(p), a); });
await step('export, reject bad import, start over, import, restore', async () => {
  const a = await save(p); await p.click('[data-act=settings]'); const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Download file' }).click()]);
  const text = await readFile(await d.path(), 'utf8'); assert.deepEqual(JSON.parse(text), a);
  await p.fill('#import-text', '{"app":"nope"}'); await p.getByRole('button', { name: 'Check this save' }).click(); assert.match(await p.textContent('#import-err'), /not an I-R-L save/); await shot(p, '11-settings'); assert.deepEqual(await save(p), a);
  await p.getByRole('button', { name: 'Start over' }).click(); await p.locator('[data-act=reset-yes]').click(); assert.equal((await save(p)).coins, 0); await p.getByRole('button', { name: 'Begin the journey' }).click();
  await p.click('[data-act=settings]'); await p.setInputFiles('#import-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(text) }); await p.getByRole('button', { name: 'Restore save' }).click(); assert.deepEqual(await save(p), a);
});
await step('midnight reopens dailies without a refresh', async () => {
  assert.equal(await p.locator('button.do[data-id=read]').count(), 0); await p.clock.fastForward(15 * 3600000); assert.equal(await p.locator('button.do[data-id=read]').count(), 1);
});
await step('two open tabs stay in step', async () => {
  const q = await ctx.newPage(); watch(q); await q.clock.install({ time: new Date(2026, 5, 4, 9) }); await q.goto(url); await q.click('.do[data-id=walk]');
  await p.waitForFunction(() => !document.querySelector('button.do[data-id=walk]'), null, { timeout: 3000, polling: 100 }).catch(async () => { await p.clock.runFor(1000); }); assert.equal(await p.locator('button.do[data-id=walk]').count(), 0); await q.close();
});
}
if (part !== 'play') {
if (part === 'layout') await p.getByRole('button', { name: 'Begin the journey' }).click();
// A well-played save, for looking at full screens.
await p.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('irl.save')), cats = ['home', 'health', 'growth', 'work', 'self', 'social'], pad = n => String(n).padStart(2, '0');
  s.name = 'Rhea'; s.xp = 1700; s.coins = 1340; s.catXp = { home: 420, health: 510, growth: 260, work: 180, self: 200, social: 130 }; s.titles = ['wanderer', 'home', 'home+health'];
  s.purchased = ['hat-wizard', 'jacket-star', 'pants-moon', 'shoes-red', 'acc-drake', 'bg-peak', 'back-cape', 'hair-braids'];
  s.equipped = { ...s.equipped, hat: 'hat-wizard', jacket: 'jacket-star', pants: 'pants-moon', shoes: 'shoes-red', accessory: 'acc-drake', back: null, hair: 'hair-braids', background: 'bg-meadow' };
  let n = 0; const old = [];
  for (let d = 20; d <= 34; d++) for (let k = 0; k < (d * 7) % 5; k++) { const t = new Date(2026, 4, d, 9 + k), w = new Date(2026, 4, d - (t.getDay() + 6) % 7), f = x => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; old.push({ id: 'h' + n++, aid: 'read', name: 'Read for 30 minutes', cat: cats[(d + k) % 6], effort: 'demanding', t: +t, day: f(t), week: f(w), coins: 15, xp: 30, bonus: 0, ach: [], goals: [], titles: [] }); }
  s.history = [...old, ...s.history]; localStorage.setItem('irl.save', JSON.stringify(s));
});
for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1280, 800]]) await step(`layout at ${w}px: no sideways scroll, targets at least 44px`, async () => {
  await p.setViewportSize({ width: w, height: h }); await p.reload();
  for (const t of ['Home', 'Activities', 'Avatar', 'Shop', 'Progress']) {
    await nav(p, t); const bad = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('button,a,input,select')].filter(e => { const r = e.getBoundingClientRect(); return r.width && e.type !== 'checkbox' && (r.height < 43.5 || r.width < 43.5); }).map(e => e.outerHTML.slice(0, 80)), cut: [...document.querySelectorAll('.item b,.txt b,.btn,.opt,.facts b')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent) }));
    assert.ok(bad.over <= 0, `${t} scrolls sideways by ${bad.over}`); assert.deepEqual(bad.small, [], t); assert.deepEqual(bad.cut, [], t); await shot(p, `w${w}-${t}`);
  }
});
await step('reduced motion switches animation off', async () => {
  await p.emulateMedia({ reducedMotion: 'reduce' }); await nav(p, 'Home'); await p.waitForSelector('.stage .hero'); assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.stage .hero')).animationName), 'none');
  await p.locator('.homegrid button.do').first().click(); assert.equal(await p.locator('#fx > *').count(), 0);
});
await step('keyboard can complete an activity', async () => { const n = (await save(p)).history.length; await p.locator('.homegrid button.do').first().focus(); await p.keyboard.press('Enter'); assert.equal((await save(p)).history.length, n + 1); });
}
await browser.close(); server.close();
console.log(`\n${passed} steps passed, ${problems.length} problems`); problems.forEach(x => console.log(' - ' + x)); process.exit(problems.length ? 1 : 0);
