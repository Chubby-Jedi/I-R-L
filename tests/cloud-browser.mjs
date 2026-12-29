// Google sign-in and cloud saves in real browsers, against the stand-in in cloud-server.mjs. SHOTS=folder saves screenshots.
//   node tests/cloud-browser.mjs welcome | accounts | beta | tasks | challenge     (no argument: all)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
import { startCloud } from './cloud-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('..', import.meta.url).pathname, shots = process.env.SHOTS, cloud = await startCloud(); if (shots) await mkdir(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer(async (q, r) => {
  const path = new URL(q.url, 'http://x').pathname.replace(/^\/i-r-l/, '');
  if (path === '/js/data/cloud.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(`export const CLOUD = { url: '${cloud.url}', key: 'public-test-key' };`);
  try { const b = await readFile(join(root, normalize(path === '/' ? '/index.html' : path))); r.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(b); } catch { r.writeHead(404).end(); }
}).listen(0); await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/i-r-l/`, browser = await chromium.launch(), problems = []; let passed = 0;
let story = true; const part = process.argv[2] ?? 'all', step = async (name, fn) => { if (!story) return console.log('skip ' + name); try { await fn(); passed++; console.log('ok   ' + name); } catch (e) { story = false; problems.push(name); console.log('FAIL ' + name + '\n     ' + e.message.split('\n').slice(0, 5).join('\n     ')); } };
const PHONE = { width: 390, height: 844 };
const device = async (viewport = PHONE) => { const x = await browser.newContext({ viewport }); x.setDefaultTimeout(4000); const p = await x.newPage(); p.on('pageerror', e => problems.push('page error: ' + e.message)); await p.goto(url); return p; };
const shot = async (p, n) => { if (shots) { await p.waitForTimeout(700); await p.screenshot({ path: `${shots}/${n}.png` }); } };
const local = p => p.evaluate(() => { const id = localStorage.getItem('irl.account'); return JSON.parse(localStorage.getItem(id ? 'irl.save3.' + id : 'irl.save3')); });
const remote = async who => (await cloud.rpc(await cloud.user(who), 'my_account')).state;
const signIn = async (p, who) => { cloud.state.next = who; await p.locator('.google:visible').first().click(); await p.waitForFunction(() => !location.search && document.querySelector('.google') === null || document.querySelector('dialog[open]')); };
const calm = p => p.waitForSelector('#top .cloud.saved', { state: 'attached' });
const begin = async (p, name) => { await p.fill('#hero-name', name); await p.click('[data-act=begin]'); await p.waitForTimeout(550); };
const settled = async (p, who, test) => { for (let i = 0; i < 60; i++) { if (test(await remote(who))) return; await p.waitForTimeout(150); } throw new Error('the cloud never caught up'); };
const log = async (p, k = 0) => { await p.waitForTimeout(550); await p.locator('button[data-act=log]:visible').first().click(); await p.waitForTimeout(550); await p.locator('#log-cats [data-id=home]').click(); await p.locator('#log-list [data-act=complete]').nth(k).click(); await p.evaluate(() => document.querySelector('#sheet').close()); };
const settings = async p => { await p.evaluate(() => { const d = document.querySelector('#sheet'); if (d.open) d.close(); }); await p.locator('[data-act=settings]').click(); };

let a, b;
if (['all', 'welcome'].includes(part)) {
await step('the welcome page fits phones and desktops', async () => {
  for (const [w, h] of [[320, 568], [390, 844], [768, 1024], [844, 390], [1366, 768], [1920, 1080]]) {
    const p = await device({ width: w, height: h }); await p.waitForSelector('.landing canvas.hero[data-ready=""]'); await shot(p, `welcome-${w}`);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll at ' + w); const g = await p.locator('.google').boundingBox(); assert.ok(g.x >= 0 && g.x + g.width <= w && g.y + g.height <= h, `sign-in button on screen at ${w}: ${JSON.stringify(g)}`);
    if (w === 390) { const was = await p.locator('.cast b').textContent(); await p.locator('.dots button').nth(2).click(); assert.notEqual(await p.locator('.cast b').textContent(), was); await p.waitForFunction(x => document.querySelector('.cast b').textContent !== x, 'Alien, black tie', { timeout: 9000 }); }
    await p.context().close();
  }
});
await step('a guest never contacts the cloud', async () => { const p = await device(), seen = []; p.on('request', r => { if (r.url().startsWith(cloud.url) || r.url().includes('vendor/')) seen.push(r.url()); }); await p.reload(); await p.click('[data-act=local]'); await begin(p, 'Guest'); await log(p); await p.reload(); await p.waitForSelector('#top .badge'); assert.deepEqual(seen, []); await p.context().close(); });
await step('cancelling at Google changes nothing', async () => { const p = await device(); cloud.state.next = null; await p.click('.google'); await p.getByText('Sign-in is out of reach').waitFor(); assert.equal(await p.locator('.landing').count(), 1); assert.equal(new URL(p.url()).search, ''); await p.context().close(); });
}
if (['all', 'accounts'].includes(part)) {
await step('local progress moves into a new account once', async () => {
  a = await device(); await a.click('[data-act=local]'); await begin(a, 'Rhea'); await log(a); await log(a, 1); await a.locator('[data-act=claim]').first().click(); await a.waitForSelector('.reveal'); const was = await local(a);
  await settings(a); await signIn(a, 'ada'); await a.getByText('Bring your progress along?').waitFor(); await shot(a, 'move'); await a.click('[data-act=move-yes]'); await calm(a);
  const now = await remote('ada'); for (const k of ['coins', 'xp', 'name']) assert.equal(now[k], was[k], k); assert.equal(now.history.length, was.history.length); assert.equal(Object.values(now.journeys)[0].length, 1); assert.equal(await a.evaluate(() => localStorage.getItem('irl.save3')), null, 'the guest copy is set aside'); assert.ok(await a.evaluate(() => localStorage.getItem('irl.save3.moved')));
});
await step('a second device sees the same hero', async () => { b = await device({ width: 1280, height: 800 }); await signIn(b, 'ada'); await calm(b); const s = await local(b), r = await remote('ada'); assert.equal(s.name, 'Rhea'); assert.equal(s.coins, r.coins); assert.equal(s.history.length, r.history.length); await shot(b, 'second-device'); });
await step('the reward claimed on one device cannot be claimed on the other', async () => {
  const id = await cloud.user('ada'); await cloud.db.query('update public.journey_claims set day = day - 3 where user_id = $1', [id]); await cloud.db.query('update public.saves set state = (select irl.settle(user_id, state, extra_coins, extra_xp, old_spent)), revision = revision + 1 where user_id = $1', [id]);
  for (const p of [a, b]) { await p.reload(); await calm(p); await p.waitForSelector('[data-act=claim]'); }
  await Promise.all([a, b].map(p => p.evaluate(() => { const x = document.querySelector('[data-act=claim]'); x.click(); x.click(); }))); await a.waitForTimeout(1500);
  assert.equal(Number((await cloud.db.query('select count(*) from public.journey_claims where user_id = $1', [id])).rows[0].count), 2); assert.equal((await a.locator('.reveal').count()) + (await b.locator('.reveal').count()), 1); for (const p of [a, b]) await p.evaluate(() => document.querySelector('#sheet').close());
});
await step('a purchase and the new outfit reach the other device', async () => {
  const id = await cloud.user('ada'); await cloud.db.query(`update public.saves set extra_coins = extra_coins + 400, state = state || jsonb_build_object('coins', (state ->> 'coins')::int + 400), revision = revision + 1 where user_id = $1`, [id]);
  await a.reload(); await calm(a); await a.locator('#nav').getByRole('link', { name: 'Shop' }).click(); await a.fill('#shop-q', 'top hat');
  if (!await a.locator('dialog[open]').count()) await a.locator('.item [data-act=view][data-id=hat-tophat]').first().click(); const before = (await remote('ada')).coins; await a.evaluate(() => { const x = document.querySelector('dialog [data-act=buy]'); if (!x) throw new Error(document.querySelector('dialog').innerText); x.click(); x.click(); }); await a.getByText('is yours').waitFor(); await settled(a, 'ada', s => s.equipped.hat === 'hat-tophat');
  const now = await remote('ada'); assert.ok(now.purchased.includes('hat-tophat')); assert.ok(now.coins >= before - 150 && now.coins < before); await b.reload(); await calm(b); const s = await local(b); assert.equal(s.equipped.hat, 'hat-tophat'); assert.equal(s.coins, now.coins);
});
await step('a hybrid from the big creator survives a refresh and reaches the other device', async () => {
  const was = await remote('ada'), pick = async (tab, part, key, id) => { await a.click(`[data-act=section][data-id=${tab}]`); if (part) await a.click(`[data-act=part][data-id=${part}]`); await a.waitForTimeout(520); await a.click(`#maker [data-act=trait][data-key=${key}][data-id="${id}"]`); };
  await a.locator('#nav').getByRole('link', { name: 'Avatar' }).click(); await a.click('[data-act=make]'); await a.click('[data-act=preset][data-id=demon]');
  const want = { nose: 'cat', eyeColor2: '#1fae5a', scar: 'eye', paint: 'mask', paintColor: '#33478f', hair: 'hair-afro', hairMix: 'split', hairColor2: '#7fe0be', beard: 'forked', beardColor: '#f7f7fb', horns: 'crystal', marks: 'phases', detail: 'gem' };
  for (const [tab, part, key] of [['face', 'shape', 'nose'], ['face', 'eyes', 'eyeColor2'], ['face', 'skin', 'scar'], ['face', 'makeup', 'paint'], ['face', 'makeup', 'paintColor'], ['hair', 'style', 'hair'], ['hair', 'color', 'hairMix'], ['hair', 'color', 'hairColor2'], ['hair', 'beard', 'beard'], ['hair', 'beard', 'beardColor'], ['extra', 'horns', 'horns'], ['extra', 'marks', 'marks'], ['extra', 'detail', 'detail']]) await pick(tab, part, key, want[key]);
  await pick('wear', '', 'pants', 'pants-joggers'); await a.click('[data-act=savelook]'); await settled(a, 'ada', s => s.look.detail === 'gem'); await a.reload(); await calm(a); await b.reload(); await calm(b);
  for (const s of [await local(a), await local(b), await remote('ada')]) { for (const k in want) assert.equal(s.look[k], want[k], k); assert.equal(s.look.tail, 'devil'); assert.equal(s.equipped.pants, 'pants-joggers'); assert.equal(s.equipped.hat, 'hat-tophat'); assert.deepEqual([s.coins, s.xp, s.purchased, s.titles], [was.coins, was.xp, was.purchased, was.titles]); } await shot(b, 'hybrid');
});
await step('deeds done offline survive and upload later, and work from both devices is kept', async () => {
  const start = (await remote('ada')).history.length; cloud.state.down = true; await log(a, 3); await a.waitForSelector('#top .cloud.offline', { state: 'attached' }); await shot(a, 'offline'); await a.reload(); await a.waitForSelector('#top .badge'); assert.equal((await local(a)).history.length, start + 1, 'kept through a reload');
  await a.locator('#nav').getByRole('link', { name: 'Shop' }).click(); const coins = (await local(a)).coins; await a.locator('.item [data-act=view]').first().click(); const buy = a.locator('dialog [data-act=buy]'); if (await buy.count() && await buy.isEnabled()) { await a.waitForTimeout(650); await buy.click(); await a.getByText('Your progress is safe here').waitFor(); assert.equal((await local(a)).coins, coins); }
  cloud.state.down = false; await log(b, 5); await settled(b, 'ada', s => s.history.length === start + 1); await a.evaluate(() => dispatchEvent(new Event('online'))); await settled(a, 'ada', s => s.history.length === start + 2); await calm(a);
  const s = await remote('ada'); assert.equal(new Set(s.history.map(e => e.id)).size, s.history.length); assert.equal(s.coins, (await local(a)).coins);
});
await step('signing out hides the account, and another person gets their own save', async () => {
  await settings(b); await b.click('[data-act=signout]'); await b.waitForSelector('.landing'); await signIn(b, 'grace'); await b.waitForSelector('#hero-name'); await begin(b, 'Grace'); await settled(b, 'grace', s => s?.name === 'Grace'); const g = await remote('grace'); assert.equal(g.coins, 0); assert.equal(g.history.length, 0); assert.equal((await remote('ada')).name, 'Rhea');
});
await step('signing out offline keeps unsent work here and really signs out', async () => {
  const p = await device(); await signIn(p, 'linus'); await p.waitForSelector('#hero-name'); await begin(p, 'Linus'); await calm(p); cloud.state.down = true; await log(p); await p.waitForSelector('#top .cloud.offline', { state: 'attached' }); await settings(p); await p.click('[data-act=signout]'); await p.getByText('Sign out while offline?').waitFor(); await p.click('dialog [data-act=signout]'); await p.waitForSelector('.landing', { timeout: 9000 }); cloud.state.down = false;
  await p.reload(); await p.waitForSelector('.landing'); await p.waitForTimeout(500); assert.equal(await p.locator('.landing').count(), 1); await signIn(p, 'linus'); await settled(p, 'linus', s => s.history.length === 1); await p.context().close();
});
await step('friends: request, accept, feed', async () => {
  await a.evaluate(() => { const d = document.querySelector('#sheet'); if (d.open) d.close(); location.hash = 'fellowship'; }); await a.locator('[data-act=feltab][data-id=me]').click(); await a.fill('#username', 'Rhea.Oak'); await a.click('[data-act=username]'); await a.getByText('You are now @rhea.oak').waitFor(); await b.locator('#nav').getByRole('link', { name: 'Fellowship' }).click(); await b.locator('[data-act=feltab][data-id=friends]').click(); assert.equal(await b.getByText('Everyone here is fictional').count(), 0, 'no demo players for real accounts'); await b.fill('#friend-q', 'rhea'); await b.locator('#friend-results [data-act=request]').click();
  await a.reload(); await a.locator('[data-act=feltab][data-id=friends]'); await a.locator('[data-act=feltab][data-id=friends]').click(); await a.locator('[data-act=accept]').click(); await a.getByText('joined your fellowship').waitFor(); await a.locator('[data-act=feltab][data-id=me]').click(); assert.equal(await a.inputValue('#username'), 'rhea.oak'); await shot(a, 'my-profile');
  await b.reload(); await b.locator('[data-act=feltab][data-id=friends]').click(); await b.locator('.person [data-act=profile]').last().click(); await b.waitForSelector('dialog .preview canvas.hero[data-ready=""]'); assert.equal(await b.locator('dialog').getByText('@example.test').count(), 0);
});
await step('a device with its own hero is asked, and nothing is replaced', async () => {
  const p = await device(); await p.click('[data-act=local]'); await begin(p, 'Other'); await log(p); const was = await local(p); await settings(p); await signIn(p, 'ada'); await p.getByText('Two heroes found').waitFor(); await shot(p, 'two-heroes'); await p.click('[data-act=join-no]'); await p.waitForFunction(() => !document.querySelector('dialog[open]')); const now = await p.evaluate(() => JSON.parse(localStorage.getItem('irl.save3'))); assert.equal(now.name, 'Other'); assert.equal(now.coins, was.coins);
  await settings(p); await signIn(p, 'ada'); await p.click('[data-act=join-yes]'); await calm(p); assert.equal((await local(p)).name, 'Rhea'); assert.equal((await p.evaluate(() => JSON.parse(localStorage.getItem('irl.save3')))).name, 'Other', 'the guest hero is still there'); await p.context().close();
});
}
if (['all', 'beta'].includes(part)) {
story = true; let host, two, code; const shut = async p => { await p.evaluate(() => { const d = document.querySelector('#sheet'); if (d.open) d.close(); }); await p.waitForTimeout(550); }, tab = (p, n) => p.locator('#nav').getByRole('link', { name: n }).click();
const joinAs = async (p, who, name) => { await signIn(p, who); await calm(p); if (await p.locator('#hero-name').count()) await begin(p, name); await settled(p, who, s => s.onboarded); };
await step('colors and weekly pins follow the account to another device', async () => {
  host = await device(); await joinAs(host, 'hana', 'Hana'); await tab(host, 'Avatar'); await host.locator('.doll [data-act=slot][data-id=shirt]').click(); await host.locator('.wardrobe [data-act=view]').first().click(); await host.waitForTimeout(650); await host.locator('dialog [data-act=dye]').click(); await host.locator('[data-act=dyepick][data-id="#d83a40"]').click(); await host.click('[data-act=dyesave]'); await shut(host);
  await tab(host, 'Home'); await host.locator('[data-act=hometab][data-id=weekly]').click(); await host.waitForTimeout(550); await host.locator('[data-act=weekpin][data-id=goal-deeds]').click(); await settled(host, 'hana', s => Object.keys(s.colors).length === 1 && s.quests.pins.ids.length === 1); const saved = await local(host);
  two = await device({ width: 1280, height: 800 }); await signIn(two, 'hana'); await calm(two); const s = await local(two); assert.deepEqual(s.colors, saved.colors); assert.deepEqual(s.quests.pins, saved.quests.pins); await two.locator('[data-act=hometab][data-id=weekly]').click(); assert.equal(await two.locator('.pinned [data-act=weekpin]').count(), 1); await two.reload(); await calm(two); assert.deepEqual((await local(two)).colors, saved.colors);
});
await step('flame, two-tone, beard and horn colors reach another device and survive a refresh there', async () => {
  const pick = async (tab, part, key, id) => { await host.click(`[data-act=section][data-id=${tab}]`); await host.click(`[data-act=part][data-id=${part}]`); await host.click(`#maker [data-act=trait][data-key=${key}][data-id="${id}"]`); };
  await tab(host, 'Avatar'); await host.click('[data-act=make]'); for (const x of [['hair', 'style', 'hair', 'hair-flame'], ['hair', 'color', 'fireColor', '#3f78d1'], ['hair', 'color', 'hairMix', 'tips'], ['hair', 'color', 'hairColor2', '#5fae4c'], ['hair', 'beard', 'beard', 'braided'], ['hair', 'beard', 'beardColor', '#f7f7fb'], ['extra', 'horns', 'horns', 'ram'], ['extra', 'horns', 'hornColor', '#a9d8ee']]) await pick(...x);
  await host.click('[data-act=savelook]'); await settled(host, 'hana', s => s.look.fireColor === '#3f78d1' && s.colors['horns-ram']); const want = await local(host); await two.reload(); await calm(two);
  for (let i = 0; i < 2; i++) { const s = await local(two); assert.deepEqual([s.look, s.colors], [want.look, want.colors]); await two.reload(); await calm(two); } assert.equal((await cloud.rpc(await cloud.user('hana'), 'my_account')).state.look.fireColor, '#3f78d1'); await shot(two, 'flame-second');
});
await step('an invite link carries a new player in, and the reward opens after real play', async () => {
  await cloud.db.query("update public.profiles set created_at = created_at - interval '9 days' where user_id = $1", [await cloud.user('hana')]); await tab(host, 'Fellowship'); await host.locator('[data-act=feltab][data-id=invite]').first().click(); await host.locator('#invite-code').waitFor(); code = await host.locator('#invite-code').textContent(); await shot(host, 'invite-host'); assert.equal(await host.locator('[data-act=inviteclaim]').count(), 0);
  const friend = await device(); await friend.goto(`${url}?ref=${code}`); await friend.waitForSelector('.landing'); assert.equal(new URL(friend.url()).search, '', 'the code leaves the address bar'); await shot(friend, 'invite-landing'); await joinAs(friend, 'finn', 'Finn'); await friend.waitForTimeout(800); const id = await cloud.user('finn'); assert.equal((await cloud.db.query('select count(*)::int n from public.referrals where friend = $1', [id])).rows[0].n, 1);
  for (let d = 0; d < 3; d++) { for (let k = 0; k < (d < 2 ? 2 : 1); k++) await log(friend, k); const n = [2, 4, 5][d]; await settled(friend, 'finn', s => s.history.length === n); if (d < 2) await cloud.db.query('update public.referral_deeds set day = day - 1 where friend = $1', [id]); }
  await settled(friend, 'finn', s => s.referral.welcome); await friend.reload(); await calm(friend); assert.equal((await local(friend)).coins, (await remote('finn')).coins); assert.equal((await remote('finn')).history.reduce((n, e) => n + e.coins + e.bonus, 0) + 100, (await remote('finn')).coins); await friend.context().close();
  await host.reload(); await calm(host); await tab(host, 'Fellowship'); await host.locator('[data-act=feltab][data-id=invite]').first().click(); await host.locator('[data-act=inviteclaim]').first().click(); await settled(host, 'hana', s => s.referral.claimed.includes(1)); await host.waitForTimeout(700); await shot(host, 'invite-claimed'); await shut(host); assert.deepEqual((await local(host)).referral.claimed, [1]); assert.equal(await host.locator('[data-act=inviteclaim]').count(), 0);
});
await step('feedback with a screenshot arrives, and only an admin sees the reading page', async () => {
  await settings(host); assert.equal(await host.getByText('Read tester feedback').count(), 0); await host.locator('[data-act=feedback]').click(); await host.fill('#fb-text', 'The <b>hat</b> is wrong'); await host.setInputFiles('#fb-file', join(root, 'assets/pixel/items/hat/hat-wizard.png')); await host.locator('.shot img').waitFor(); await shot(host, 'feedback'); await host.click('#fb-send'); await host.waitForFunction(() => !document.querySelector('#fb-send'));
  await cloud.db.query('insert into public.admins values ($1)', [await cloud.user('hana')]); await two.reload(); await calm(two); await settings(two); await two.getByText('Read tester feedback').click(); await two.getByText('The <b>hat</b> is wrong').waitFor(); await two.locator('[data-act=fbshots]').first().click(); await two.locator('.reports img').waitFor(); await shot(two, 'feedback-admin'); await two.locator('[data-act=fbmark][data-key=done]').first().click(); await two.waitForTimeout(500); assert.equal((await cloud.db.query('select status from public.feedback')).rows[0].status, 'done');
});
}
if (['all', 'tasks'].includes(part)) {
story = true; let one, two, id; const go = async (p, n) => { await p.evaluate(() => { const d = document.querySelector('#sheet'); if (d.open) d.close(); }); await p.waitForTimeout(550); await p.locator('#nav').getByRole('link', { name: n }).click(); }, tap = async (p, q) => { await p.waitForTimeout(550); await p.locator(q).first().click(); await p.waitForTimeout(150); };
// A whole hero: painted, nothing missing, and a face where the face belongs.
const whole = async (p, where) => { await p.waitForFunction(() => { const l = [...document.querySelectorAll('.stage canvas[data-hero]')]; return l.length && l.every(c => c.dataset.ready === ''); }); const r = await p.evaluate(() => [...document.querySelectorAll('.stage canvas[data-hero]')].map(c => { const v = JSON.parse(c.dataset.hero).view, z = c.width / v[2], d = c.getContext('2d').getImageData(...[250 - v[0], 150 - v[1], 76, 60].map(n => Math.round(n * z))).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 250) n++; return [n / (d.length / 4) > .97, 'missing' in c.dataset]; })); assert.ok(r.every(x => x[0] && !x[1]), where + ' ' + JSON.stringify(r)); };
await step('the avatar is whole right after signing in, after a refresh and on a new device', async () => {
  one = await device(); cloud.state.next = 'wanda'; await one.locator('.google:visible').first().click(); await calm(one); await one.locator('#hero-name').waitFor(); await one.waitForTimeout(550); await one.click('dialog [data-act=preset][data-id=vampire]'); await begin(one, 'Wanda'); await settled(one, 'wanda', s => s.look.shape === 'diamond');
  for (const n of ['Home', 'Avatar']) { await go(one, n); await whole(one, n); for (let i = 0; i < 3; i++) { await one.reload(); await whole(one, n + ' refreshed'); } }
  two = await device({ width: 1280, height: 800 }); await signIn(two, 'wanda'); await calm(two); await whole(two, 'second device'); await go(two, 'Avatar'); await whole(two, 'second device, Avatar'); assert.equal((await local(two)).look.shape, 'diamond');
});
await step('a task and its pin reach another device, and an edit there does not make it pay again here', async () => {
  await go(one, 'Activities'); await tap(one, '.head [data-act=edit]'); await one.fill('#ed-name', 'Feed the axolotl'); await one.fill('#ed-note', 'Two pellets'); await tap(one, '#sheet [data-key=schedule][data-id=weekly]'); await tap(one, '#sheet [data-key=plan][data-id=monthly]'); await tap(one, '#edit-form button.gold'); id = (await local(one)).activities.find(a => /axolotl/.test(a.name)).id;
  await tap(one, '[data-act=cat][data-id=mine]'); await tap(one, `#act-list [data-act=complete][data-id="${id}"]`); await settled(one, 'wanda', s => s.history.length === 1 && s.quests.plan[id] === 'monthly'); const coins = (await remote('wanda')).coins;
  await two.reload(); await calm(two); await go(two, 'Home'); await tap(two, '[data-act=hometab][data-id=monthly]'); assert.match(await two.locator(`.pinned [data-row="${id}"]`).innerText(), /Done this month/); await go(two, 'Activities'); await tap(two, '[data-act=cat][data-id=mine]'); await tap(two, `#act-list [data-act=edit][data-id="${id}"]`); await two.fill('#ed-name', 'Feed Gary'); await tap(two, '#sheet [data-key=schedule][data-id=daily]'); await tap(two, '#edit-form button.gold'); await settled(two, 'wanda', s => s.activities.find(a => a.id === id).name === 'Feed Gary');
  await one.reload(); await calm(one); await go(one, 'Activities'); await tap(one, '[data-act=cat][data-id=mine]'); const row = one.locator(`#act-list [data-row="${id}"]`); assert.match(await row.innerText(), /Feed Gary[^]*Done this week/); assert.equal(await row.locator('[data-act=complete]').count(), 0); const s = await remote('wanda'); assert.deepEqual([s.coins, s.history.length, s.history[0].name], [coins, 1, 'Feed the axolotl']);
});
await step('an archived task is archived everywhere, and deleting it keeps what it earned', async () => {
  await tap(one, `#act-list [data-act=edit][data-id="${id}"]`); await tap(one, '#sheet [data-act=archive]'); await settled(one, 'wanda', s => s.activities.find(a => a.id === id).archived === true); await two.reload(); await calm(two); await go(two, 'Activities'); await tap(two, '[data-act=cat][data-id=mine]'); await tap(two, `.archived [data-act=delete][data-id="${id}"]`); await tap(two, '#sheet [data-act=delete-yes]'); await settled(two, 'wanda', s => !s.activities.some(a => a.id === id)); const s = await remote('wanda'); assert.equal(s.history.length, 1); assert.ok(s.history[0].coins > 0);
});
}
if (['all', 'challenge'].includes(part)) {
story = true; let one, two; const go = async (p, id) => { await p.evaluate(() => { const d = document.querySelector('#sheet'); if (d.open) d.close(); }); await p.waitForTimeout(550); await p.locator('#nav').getByRole('link', { name: 'Fellowship' }).click(); await p.waitForTimeout(400); await p.locator(`[data-act=feltab][data-id=${id}]`).first().click(); await p.waitForTimeout(700); }, tap = async (p, q) => { await p.waitForTimeout(550); await p.locator(q).first().click(); await p.waitForTimeout(500); };
await step('two real friends start a challenge, finish it together, and each gets the reward once', async () => {
  one = await device(); await signIn(one, 'ola'); await calm(one); await begin(one, 'Ola'); two = await device({ width: 1280, height: 860 }); await signIn(two, 'pia'); await calm(two); await begin(two, 'Pia'); await settled(two, 'pia', s => s.onboarded); await settled(one, 'ola', s => s.onboarded);
  const [o, q] = [await cloud.user('ola'), await cloud.user('pia')]; await cloud.rpc(o, 'friend_request', { p_user: q }); await cloud.rpc(q, 'friend_respond', { p_user: o, p_accept: true }); await one.reload(); await calm(one);
  await go(one, 'together'); assert.equal(await one.getByText('Demo', { exact: false }).count(), 0, 'nothing here is a demo'); await tap(one, '[data-act=chask][data-id=five]'); await tap(one, '#sheet [data-act=chpick]'); await tap(one, '#sheet [data-act=chstart]'); await one.locator('.challenge').waitFor(); await shot(one, 'challenge-started');
  await two.reload(); await calm(two); await go(two, 'together'); await two.getByText('From Ola').waitFor(); await tap(two, '[data-act=chjoin]'); await two.locator('.challenge .crew li').nth(1).waitFor();
  const deeds = async (p, who, cats) => { for (const c of cats) { await p.waitForTimeout(550); await p.locator('button[data-act=log]:visible').first().click(); await p.waitForTimeout(550); await p.locator(`#log-cats [data-id=${c}]`).click(); await p.locator('#log-list [data-act=complete]').first().click(); await p.evaluate(() => document.querySelector('#sheet').close()); } await settled(p, who, s => s.history.length === cats.length); };
  await deeds(one, 'ola', ['home', 'self', 'growth']); await deeds(two, 'pia', ['creative', 'social']); await go(two, 'together'); const text = await two.locator('.challenge').innerText(); assert.match(text, /5 of 5/); assert.match(text, /Ola[^]*3 stats/); const theirs = (await remote('ola')).history.map(e => e.name); assert.ok(theirs.every(n => !text.includes(n)), 'their activities stay theirs'); await shot(two, 'challenge-done');
  await tap(two, '[data-act=chclaim]'); await settled(two, 'pia', s => s.fellowship.wins === 1 && s.equipped.neck === 'together-ring'); assert.equal(await two.locator('[data-act=chclaim]').count(), 0); await go(one, 'together'); await tap(one, '[data-act=chclaim]'); await settled(one, 'ola', s => s.fellowship.wins === 1); await one.reload(); await calm(one); assert.equal((await local(one)).equipped.neck, 'together-ring', 'kept after a refresh');
  await one.context().close(); await two.context().close();
});
await step('with last release\'s database, everything but challenges works and says so', async () => {
  await cloud.db.query('alter function public.my_challenges() rename to my_challenges_gone'); try { const p = await device(); await signIn(p, 'quin'); await calm(p); await begin(p, 'Quin'); await go(p, 'together'); await p.getByText('Challenges could not be fetched').waitFor(); await go(p, 'friends'); assert.ok(await p.locator('#main input').count()); await log(p); await settled(p, 'quin', s => s.history.length === 1); await p.context().close(); } finally { await cloud.db.query('alter function public.my_challenges_gone() rename to my_challenges'); }
});
}
await browser.close(); server.close(); await cloud.stop();
console.log(problems.length ? '\nProblems:\n' + [...new Set(problems)].join('\n') : `\n${passed} parts passed, no page errors`); process.exit(problems.length ? 1 : 0);
