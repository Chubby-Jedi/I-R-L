// Regression checks for what the beta players reported, played in Chromium the way they described it.
//   node tests/qa.mjs phone | iphone | android | desktop [parts]     parts: clicks toasts wear date cap plan. APP=folder plays another copy.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
import { SETS } from '../js/data/sets.js';
import { BY_ID } from '../js/data/cosmetics.js';
import { CATEGORIES } from '../js/data/activities.js';
import { dayKey, weekKey } from '../js/core/time.js';
const { chromium, devices } = createRequire(import.meta.url)('playwright'), root = process.env.APP ?? new URL('..', import.meta.url).pathname, shots = process.env.SHOTS, size = process.argv[2] ?? 'phone', only = process.argv[3];
if (shots) await mkdir(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer(async (q, r) => { const path = new URL(q.url, 'http://x').pathname.replace(/^\/i-r-l/, ''); try { const b = await readFile(join(root, normalize(path === '/' ? '/index.html' : path))); r.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(b); } catch { r.writeHead(404).end(); } }).listen(0);
await new Promise(r => server.once('listening', r));
const url = `http://localhost:${server.address().port}/i-r-l/`, browser = await chromium.launch(), problems = []; let passed = 0;
const iphone = devices['iPhone 13'], android = devices['Pixel 7'], VIEW = { phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, iphone: { ...iphone, defaultBrowserType: undefined }, android: { ...android, defaultBrowserType: undefined }, desktop: { viewport: { width: 1280, height: 860 } } }[size], touch = size !== 'desktop';
const save = p => p.evaluate(() => JSON.parse(localStorage.getItem('irl.save3'))), wait = (p, ms = 560) => p.waitForTimeout(ms);
async function open(change = {}, more = {}) {
  const c = await browser.newContext({ ...VIEW, ...more }); c.setDefaultTimeout(6000); const p = await c.newPage();
  p.on('pageerror', e => problems.push('page error: ' + e.message)); p.on('response', r => r.status() >= 400 && problems.push(r.status() + ' ' + r.url()));
  await p.goto(url); await p.locator('[data-act=local]').click(); await p.getByRole('button', { name: 'Begin the journey' }).click(); await wait(p);
  await p.evaluate(o => { const s = JSON.parse(localStorage.getItem('irl.save3')); for (const [k, v] of Object.entries(o)) s[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...s[k], ...v } : v; localStorage.setItem('irl.save3', JSON.stringify(s)); }, { coins: 3000, xp: 9000, ...change }); await p.reload(); await wait(p, 300); return p;
}
const go = async (p, r) => { await p.evaluate(r => { location.hash = r; }, r); await wait(p, 300); };
const act = (p, a, id, key) => p.locator(`[data-act=${a}]${id === undefined ? '' : `[data-id="${id}"]`}${key === undefined ? '' : `[data-key="${key}"]`}:visible`).first();
const press = async (p, ...a) => { await act(p, ...a).click(); await wait(p, 150); };
const shot = async (p, n) => { if (shots) { await wait(p, 350); await p.screenshot({ path: `${shots}/${size}-${n}.png` }); } };
const EMBER = { purchased: [...SETS.ember.pieces, 'pet-cat', 'hat-crownx'].filter(x => BY_ID[x]), equipped: { hat: 'set-ember-helm', jacket: 'set-ember-gambeson', gloves: 'set-ember-gauntlets', pants: 'set-ember-legs', shoes: 'set-ember-boots', held: 'set-ember-sword', pet: 'pet-cat', aura: 'set-ember-aura' }, pets: { wear: {} } };
const deed = (cat, coins, i = 0, aid = 'free-x' + cat + i) => { const t = Date.now() - 36e5 - i * 6e4; return { id: 'h' + cat + i, aid, name: 'Old deed ' + i, cat, effort: 'easy', t, day: dayKey(Date.now()), week: weekKey(Date.now()), coins, xp: coins, bonus: 0, ach: [], goals: [], titles: [], steps: [], tiers: [], shared: false }; };
const parts = {
  // Every press on a button counts, wherever on the button it lands, however short it is, and whatever moves under it.
  async clicks() {
    const p = await open({ purchased: ['pet-cat'], equipped: { pet: 'pet-cat' } }), lost = [];
    await p.evaluate(() => { window.got = []; addEventListener('click', e => { const b = e.target.closest?.('[data-act]'); got.push(b ? b.dataset.act + '|' + (b.dataset.id ?? '') : 'nothing'); }, true); });
    for (const route of (process.env.PAGES ?? 'activities,home,dressing').split(',')) for (const spot of [.5, .02, .98]) {
      await go(p, route); const n = await p.locator('main button[data-act]:visible:enabled').count();
      for (let k = 0; k < Math.min(n, 9); k++) {
        const b = p.locator('main button[data-act]:visible:enabled').nth(k); if (!await b.count()) continue; const name = await b.evaluate(x => x.dataset.act + '|' + (x.dataset.id ?? '')); if (/^(rename|make|edit|delete|export)/.test(name)) continue; await b.scrollIntoViewIfNeeded().catch(() => {}); const r = await b.boundingBox(); if (!r || r.y < 80 || r.y + r.height > p.viewportSize().height - 90) continue;
        const x = r.x + r.width / 2, y = r.y + Math.max(.6, Math.min(r.height - .6, r.height * spot)); if (!await b.evaluate((el, [x, y]) => document.elementFromPoint(x, y)?.closest('[data-act]') === el, [x, y])) continue;
        const before = await p.evaluate(() => (globalThis.IRL_DID ??= []).length); await p.mouse.move(x, y); await p.mouse.down(); await wait(p, 70); await p.mouse.up(); await wait(p, 30); const did = await p.evaluate(n => globalThis.IRL_DID.slice(n), before), got = await p.evaluate(() => got.at(-1));
        if (process.env.APP ? got !== name : !did.includes(name)) lost.push(`${route} ${name} at ${spot} (${got})`); await p.evaluate(() => document.querySelector('#sheet')?.open && document.querySelector('#sheet').close()); await wait(p, 460);
      }
    }
    assert.deepEqual(lost, []);
  },
  // A message with nothing to press never takes a press, and no message lies over the pet's button on Home.
  async toasts() {
    const p = await open({ purchased: ['pet-cat'], equipped: { pet: 'pet-cat' } }); await go(p, 'stronghold'); await press(p, 'holdedit'); await p.locator('.spot[data-id=rug]').click(); await wait(p, 300); await p.locator('[data-act=holdput]').nth(1).click(); await wait(p, 200); if (await act(p, 'holdsave').count()) await press(p, 'holdsave');
    await p.evaluate(() => { location.hash = 'home'; }); await wait(p, 700); await shot(p, 'toast-home'); const hit = await p.evaluate(() => { const r = document.querySelector('[data-act=pet]').getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('[data-act]')?.dataset.act ?? document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.className; }); assert.equal(hit, 'pet');
    const through = await p.evaluate(async () => { const { toast } = await import('./js/ui/dom.js'); toast('Room saved', 'Just so you know.'); await new Promise(r => setTimeout(r, 400)); const r = document.querySelector('#toasts .toast:last-child').getBoundingClientRect(); return !document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('#toasts'); }); assert.ok(through, 'a plain message lets a press through');
    const both = await p.evaluate(async () => { const { toast } = await import('./js/ui/dom.js'); let n = 0; toast('Something', 'With a button', { label: 'Undo', icon: 'undo', run: () => { n++; } }); await new Promise(r => setTimeout(r, 700)); const t = document.querySelector('#toasts .toast:last-child'), a = t.querySelector('div').getBoundingClientRect(), b = t.querySelector('button').getBoundingClientRect(), at = r => !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('#toasts'); return [at(a), at(b)]; }); assert.deepEqual(both, [false, true], 'only its button can be pressed');
    await go(p, 'home'); const clear = await p.evaluate(() => { const a = document.querySelector('[data-act=pet]').getBoundingClientRect(), t = document.querySelector('#toasts .toast:last-child')?.getBoundingClientRect(); return !t || t.right <= a.left || t.left >= a.right || t.top >= a.bottom || t.bottom <= a.top; }); assert.ok(clear, 'no message covers the pet button');
  },
  // Owned pieces of a set go on, and everything else the hero wears stays.
  async wear() {
    const own = SETS.frost.pieces.slice(0, 2), p = await open({ ...EMBER, purchased: [...EMBER.purchased, ...own] }), was = (await save(p)).equipped; await go(p, 'sets'); await press(p, 'setview', 'frost'); await wait(p); await press(p, 'settry', 'frost'); await wait(p); await press(p, 'fitwear'); const now = (await save(p)).equipped, want = { ...was, ...Object.fromEntries(own.map(x => [BY_ID[x].slot, x])) }; assert.deepEqual(now, want);
    await shot(p, 'wear-owned'); const q = await open(EMBER); await go(q, 'sets'); await press(q, 'setview', 'frost'); await wait(q); await press(q, 'settry', 'frost'); await wait(q); assert.equal(await q.locator('[data-act=fitwear]:enabled').count(), 0, 'nothing of it is owned, so there is nothing to put on'); const kept = (await save(q)).equipped;
    await go(p, 'sets'); await press(p, 'setview', 'frost'); await wait(p); await press(p, 'settry', 'frost'); await wait(p); await press(p, 'fitall'); await wait(p, 300); if (await act(p, 'fitall-yes').count()) { await wait(p, 300); await press(p, 'fitall-yes'); } const all = (await save(p)).equipped; for (const x of own) assert.equal(all[BY_ID[x].slot], x); assert.equal(all.pet, 'pet-cat', 'a pet is not clothing'); assert.equal(all.gloves, null); assert.deepEqual(kept.pet, 'pet-cat');
  },
  // A date that was filled in by the calendar is saved with the task.
  async date() {
    for (const timezoneId of ['America/Los_Angeles', 'Pacific/Kiritimati', 'Europe/London']) for (const how of ['plain', 'changed']) {
      const p = await open({}, { timezoneId }); await go(p, 'journal'); await press(p, 'jspan', 'month'); await press(p, 'jstep', '1'); const id = await p.locator('.cal [data-act=jday]:not(.out)').nth(9).getAttribute('data-id'); await press(p, 'jday', id); await press(p, 'edit'); await wait(p, 300); assert.equal(await p.inputValue('#ed-due'), id, 'filled in'); await p.fill('#ed-name', 'Zorbing lesson ' + how);
      if (how === 'changed') for (const [k, v] of [['cat', 'explore'], ['effort', 'moderate'], ['schedule', 'weekly'], ['plan', 'monthly']]) { const b = p.locator(`#sheet [data-act=draft][data-key=${k}]`); const t = p.locator(`#sheet [data-act=draft][data-key=${k}][data-id="${v}"]`); await (await t.count() ? t : b.nth(1)).click(); await wait(p, 480); }
      await p.locator('#edit-form button[type=submit], #edit-form .btn.gold').last().click(); await wait(p, 500); const s = await save(p), a = s.activities.find(x => x.name.startsWith('Zorbing')); assert.ok(a, 'saved'); assert.equal(s.journal.due[a.id]?.day, id, `${timezoneId} ${how}: the date is kept`);
      assert.ok(await p.locator('main').getByText(a.name).count(), 'the Journal lists it that day'); await p.reload(); await go(p, 'activities'); await p.evaluate(() => 0); await p.fill('#act-q', 'Zorbing'); await wait(p, 300); await p.locator(`[data-act=edit][data-id="${a.id}"]`).first().click(); await wait(p, 300); assert.equal(await p.inputValue('#ed-due'), id, 'the editor agrees'); await p.context().close();
    }
  },
  // The promised reward is the reward, everywhere, also when a category is nearly or completely full.
  async cap() {
    const cap = CATEGORIES.health.dailyCoins, task = { id: 'cqa1', name: 'Climb the big hill', cat: 'health', flavor: '', icon: CATEGORIES.health.icon, effort: 'moderate', schedule: 'monthly', cooldown: 60, max: 1, pinned: false, private: false }; assert.ok(task.icon);
    for (const left of [0, 3]) {
      const h = []; let sum = cap - left; for (let i = 0; sum > 0; i++) { const n = Math.min(5, sum); h.unshift(deed('health', n, i)); sum -= n; } const p = await open({ history: h, purchased: [], journal: { due: { cqa1: { day: dayKey(Date.now()), set: Date.now() } } } }); await p.evaluate(t => { const s = JSON.parse(localStorage.getItem('irl.save3')); s.activities.push(t); localStorage.setItem('irl.save3', JSON.stringify(s)); }, task); await p.reload(); await go(p, 'activities'); await p.fill('#act-q', 'Climb the big hill'); await wait(p, 300); await p.locator('[data-act=pinsheet][data-id=cqa1]').first().click(); await wait(p, 600); await press(p, 'setpin', 'cqa1', 'monthly'); await wait(p, 300);
      const promise = async (where, sel) => { const t = (await p.locator(sel).filter({ hasText: 'Climb the big hill' }).first().innerText()).replace(/\s+/g, ' '); if (left) assert.match(t, /(^|\D)3(\D|$)/, `${where}: ${t}`); assert.doesNotMatch(t.replace(/instead of \d+/, '').replace(/today's \d+/, ''), left ? /\+?10 ?coins/ : /\+?10 ?(coins|XP)(\D|$)/, `${left} left, ${where}: ${t}`); if (!left) assert.doesNotMatch(t, /\+[1-9]\d* ?(coins|XP)/, `${where}: ${t}`); };
      await promise('Activities', '#act-list li'); await go(p, 'home'); await press(p, 'hometab', 'monthly'); await promise('Monthly', 'main li'); await shot(p, 'cap-monthly-' + left); await go(p, 'journal'); await promise('Journal', 'main li'); await p.locator('[data-act=log]:visible').first().click(); await wait(p, 600); await p.fill('#log-q', 'Climb the big hill'); await wait(p, 400); await promise('Check In', '#log-list li, #log-free'); await p.evaluate(() => document.querySelector('#sheet').close()); await wait(p, 600);
      await go(p, 'home'); await press(p, 'hometab', 'monthly'); const b4 = await save(p); await p.locator('main [data-act=complete][data-id=cqa1], main [data-act=again][data-id=cqa1]').first().click(); await wait(p, 500); const s = await save(p), e = s.history.at(-1); assert.equal(s.history.length, b4.history.length + 1, 'it can still be written down'); assert.equal(e.coins, left); await p.context().close();
    }
  },
  // A saved plan counts the pieces of its set, and its price is the price of what is missing.
  async plan() {
    const own = SETS.frost.pieces.slice(0, 1), p = await open({ ...EMBER, purchased: [...EMBER.purchased, ...own] }); await go(p, 'sets'); await press(p, 'setview', 'frost'); await wait(p); await press(p, 'settry', 'frost'); await wait(p); await press(p, 'fitplan'); await p.fill('#plan-name', 'Winter'); await press(p, 'plansave'); await wait(p, 300); await p.locator('.plans li').first().scrollIntoViewIfNeeded(); await wait(p, 200); const t = (await p.locator('.plans li').first().innerText()).replace(/\s+/g, ' '), cost = SETS.frost.pieces.slice(1).reduce((n, x) => n + BY_ID[x].price, 0).toLocaleString('en-US'); assert.match(t, /1 (of|\/) ?6/, t); assert.ok(t.includes(cost), `${cost} in ${t}`); await shot(p, 'plan');
  },
  // A goal of any kind is set from its own page, shown on Home with what is missing, kept after a reload, and leads back to where it can be had.
  async goals() {
    const p = await open({ coins: 40, purchased: ['pet-cat'], equipped: { pet: 'pet-cat' } }); const seen = []; for (const id of ['hat-tophat', 'hold-garden', 'gear-bow', 'set:frost']) {
      await p.evaluate(async id => { const s = JSON.parse(localStorage.getItem('irl.save3')); const { saveFor, toggleWish, featureWish } = await import('./js/core/wishes.js'); if (!s.wishes.ids.includes(id)) toggleWish(s, id); featureWish(s, id); localStorage.setItem('irl.save3', JSON.stringify(s)); }, id); await p.reload(); await wait(p, 400); await go(p, 'home');
      const card = p.locator('.wishcard').first(); await card.scrollIntoViewIfNeeded(); const t = (await card.innerText()).replace(/\s+/g, ' '); assert.equal((await save(p)).wishes.main, id); assert.match(t, /coins|pieces|coin/i, `${id}: ${t}`); seen.push(await card.getAttribute('data-goal')); await shot(p, 'goal-' + id.replace(':', '-')); await card.locator('.wishpic').click(); await wait(p, 700);
      assert.ok(await p.evaluate(() => document.querySelector('#sheet').open || location.hash !== '#home'), `${id} leads somewhere`); assert.equal((await save(p)).coins, 40, 'looking costs nothing'); await p.evaluate(() => document.querySelector('#sheet').open && document.querySelector('#sheet').close());
    } assert.deepEqual(seen, ['item', 'room', 'gear', 'set']);
  },
  // The hero stands in one of the player's own rooms on Home until a scene is put on again.
  async homeroom() {
    const p = await open({ purchased: ['bg-beach'], equipped: { background: 'bg-beach' } }); await go(p, 'avatar'); await press(p, 'slot', 'background'); await wait(p, 500); await act(p, 'holdlive', 'hearth').scrollIntoViewIfNeeded(); await press(p, 'holdlive', 'hearth'); await wait(p, 600); assert.equal((await save(p)).stronghold.home, 'hearth'); await p.reload(); await go(p, 'home'); await wait(p, 500);
    assert.equal(await p.locator('.stage.inroom .roomview').count(), 1); assert.ok(await p.locator('.stage .dweller canvas.hero[data-ready=""]').count(), 'the hero is in it'); await shot(p, 'homeroom'); assert.equal((await save(p)).equipped.background, 'bg-beach', 'the scene friends see stays');
    await go(p, 'avatar'); await press(p, 'slot', 'background'); await wait(p, 600); await press(p, 'holdlive', ''); await go(p, 'home'); assert.equal(await p.locator('.stage.inroom').count(), 0);
  },
  // Logging one deed never moves the page under the next one, and the heart on a shop card can be pressed.
  async steady() {
    const p = await open({ coins: 100, xp: 0 }); await go(p, 'activities'); await wait(p, 400); const row = p.locator('#act-list [data-act=complete]:visible'); await row.first().evaluate(e => scrollBy(0, e.getBoundingClientRect().top - 170)); await wait(p, 200); const y = await p.evaluate(() => scrollY); await row.first().click(); await wait(p, 700); assert.equal(await p.evaluate(() => scrollY), y);
    await go(p, 'shop'); await wait(p, 300); const w = p.locator('#main .item [data-act=wish]').first(), id = await w.getAttribute('data-id'); await w.click(); await wait(p, 200); assert.ok((await save(p)).wishes.ids.includes(id));
  },
  // Low, Medium and High change how much moves and never what is shown. A press on the hero swings what they hold, and with reduced motion nothing does.
  async graphics() {
    const gear = { purchased: ['acc-axe', 'bg-beach', 'pet-cat'], equipped: { held: 'acc-axe', background: 'bg-beach', pet: 'pet-cat' } }, moved = p => p.evaluate(async () => { const c = document.querySelector('.stage canvas.hero'), look = () => { const d = c.getContext('2d').getImageData(...[.72, .08, .26, .36].map((k, i) => Math.round(k * (i % 2 ? c.height : c.width)))).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 200; return n; }, a = look(); c.click(); let most = 0; for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 40)); most = Math.max(most, Math.abs(look() - a)); } await new Promise(r => setTimeout(r, 400)); return [most, Math.abs(look() - a)]; });
    const p = await open(gear); await p.waitForSelector('.stage canvas.hero[data-ready=""]'); await wait(p, 500); const [far, back] = await moved(p); assert.ok(far > 200, `it swings, ${far}`); assert.ok(back < far / 3, `and comes to rest, ${back}`);
    for (const level of ['low', 'high', 'medium']) { await p.locator('[data-act=settings]').first().click(); await wait(p, 500); await press(p, 'graphics', level); assert.equal(await p.evaluate(() => document.documentElement.dataset.graphics), level); await p.evaluate(() => document.querySelector('#sheet').close()); await p.reload(); await p.waitForSelector('.stage canvas.hero[data-ready=""]'); assert.equal(await p.evaluate(() => document.documentElement.dataset.graphics), level, 'kept'); await wait(p, 400); await shot(p, 'graphics-' + level); }
    const q = await open(gear, { reducedMotion: 'reduce' }); await q.waitForSelector('.stage canvas.hero[data-ready=""]'); await wait(q, 500); assert.deepEqual(await moved(q), [0, 0]); await act(q, 'complete').click(); await wait(q, 120); assert.equal(await q.locator('#fx .fl, #fx .xpmote').count(), 0); assert.equal((await save(q)).history.length, 1);
  },
  // On a slow line every picture on every screen is either there or visibly on its way. Never an empty box, and never somebody else's hat.
  async art() {
    const slow = async (p, ms) => { await p.route('**/*.png', async r => { await new Promise(ok => setTimeout(ok, ms())); await r.continue().catch(() => {}); }); }, own = [...EMBER.purchased, 'set-frost-crown', 'jacket-frost'].filter(x => BY_ID[x]), outfits = ['one', 'two'].map((n, i) => ({ id: 'cout' + i, name: n, equipped: { ...EMBER.equipped, hat: i ? 'set-frost-crown' : 'set-ember-helm' } })), holes = [];
    const p = await open({ ...EMBER, purchased: own, outfits }); await slow(p, () => 350); const cdp = await p.context().newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const watch = () => p.evaluate(async () => {
      const seen = new Map(), t0 = performance.now(), name = el => (el.closest('[data-id]')?.dataset.id ?? '') + ' ' + (el.closest('[class]:not(img,canvas)')?.className ?? '') + ' ' + el.tagName;
      while (performance.now() - t0 < 1500) { for (const el of document.querySelectorAll('canvas.hero,main img,#sheet img')) { const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 60 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue; const there = el.tagName === 'IMG' ? el.complete && el.naturalWidth : 'ready' in el.dataset || 'stale' in el.dataset; const room = el.closest('.roomview,.roomthumb'); if (there || el.closest('main.fresh') || room && getComputedStyle(room, '::before').backgroundImage !== 'none') continue; let o = 1; for (let n = el; n; n = n.parentElement) o *= getComputedStyle(n).opacity; const c = getComputedStyle(el), marked = o > .85 && c.backgroundImage !== 'none' && c.backgroundColor !== 'rgba(0, 0, 0, 0)'; if (!marked) seen.set(name(el), (seen.get(name(el)) ?? 0) + 1); } await new Promise(requestAnimationFrame); }
      const late = [...document.querySelectorAll('canvas.hero')].filter(el => { const r = el.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 60 && !('ready' in el.dataset); }).length; return { empty: [...seen].map(([k, n]) => k + ' x' + n), late };
    });
    for (const r of (process.env.PAGES ?? 'home,avatar,shop,dressing,sets,collections,journey,fellowship,stronghold').split(',')) { await p.reload(); await p.evaluate(r => { location.hash = r; }, r); const w = await watch(); if (w.empty.length || w.late) holes.push([r, ...w.empty.slice(0, 6), w.late ? w.late + ' still loading' : '']); if (r === 'shop') { await p.evaluate(() => scrollTo(0, 1600)); const x = await watch(); if (x.empty.length) holes.push(['shop, scrolled', ...x.empty.slice(0, 4)]); } }
    await shot(p, 'art-last'); assert.deepEqual(holes, []);
    // Many choices in a row, answered by the network in any order.
    const q = await open({ ...EMBER, purchased: own }, { reducedMotion: 'reduce' }); let n = 0; await slow(q, () => [500, 60, 320, 20, 420, 120][n++ % 6]); await go(q, 'dressing'); await wait(q, 900); const ids = await q.locator('[data-act=fiton]').evaluateAll(l => l.slice(0, 7).map(b => b.dataset.id)); for (const id of ids) { await act(q, 'fiton', id).evaluate(b => b.click()); await q.waitForTimeout(40); } await wait(q, 1600);
    const pic = () => q.evaluate(() => { const c = document.querySelector('.stage canvas.hero'); return [JSON.parse(c.dataset.hero).eq.hat, 'ready' in c.dataset, 'stale' in c.dataset, c.toDataURL()]; }), a = await pic(); assert.deepEqual(a.slice(0, 3), [ids.at(-1), true, false]); await q.evaluate(() => { const c = document.querySelector('.stage canvas.hero'), d = c.cloneNode(); delete d.dataset.seen; delete d.dataset.ready; c.replaceWith(d); }); await wait(q, 700); assert.equal((await pic())[3], a[3], 'the same picture as a fresh drawing of the last choice');
  },
};
for (const [n, fn] of Object.entries(parts)) { if (only && !only.split(',').includes(n)) continue; try { await fn(); passed++; console.log(`ok   ${size} ${n}`); } catch (e) { problems.push(n); console.log(`FAIL ${size} ${n}\n     ${String(e.message).slice(0, 1500).replace(/\n/g, '\n     ')}\n     ${(e.stack.match(/qa\.mjs:\d+:\d+/g) ?? []).slice(0, 2)}`); } }
await browser.close(); server.close(); console.log(problems.length ? 'Problems:\n' + [...new Set(problems)].join('\n') : `${passed} parts passed, no page errors`); process.exit(problems.length ? 1 : 0);
