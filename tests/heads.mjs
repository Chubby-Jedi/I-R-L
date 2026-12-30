// Every race on every screen that shows a hero, pixel by pixel, in browsers that misbehave:
//   node tests/heads.mjs late      copies from canvas to canvas arrive late, as on some iPhones
//   node tests/heads.mjs lost      the artwork cannot be fetched, then can again
//   node tests/heads.mjs blank     pictures say they are ready and draw nothing
//   node tests/heads.mjs slow      artwork never answers
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
import { PRESETS } from '../js/data/character.js';
const { chromium } = createRequire(import.meta.url)('playwright'), root = process.env.APP ?? new URL('..', import.meta.url).pathname, shots = process.env.SHOTS, parts = process.argv[2] ? [process.argv[2]] : ['late', 'lost', 'blank', 'slow'];
if (shots) await mkdir(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer(async (q, r) => { const path = new URL(q.url, 'http://x').pathname; try { const b = await readFile(join(root, normalize(path === '/' ? '/index.html' : path))); r.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(b); } catch { r.writeHead(404).end(); } }).listen(0);
await new Promise(r => server.once('listening', r)); const url = `http://localhost:${server.address().port}/`, browser = await chromium.launch(); let failed = 0;
const LATE = () => {
  const P = CanvasRenderingContext2D.prototype, draw = P.drawImage, put = P.putImageData, due = new Map(); window.late = 0;
  const flush = src => { const l = due.get(src); if (l) { due.delete(src); for (const f of l) f(); } };
  P.drawImage = function (src, ...a) { if (!(src instanceof HTMLCanvasElement)) return draw.call(this, src, ...a); flush(this.canvas); late++; if (!due.has(src)) due.set(src, []); const how = ['globalAlpha', 'globalCompositeOperation', 'imageSmoothingEnabled'].map(k => [k, this[k]]), at = this.getTransform(); // a late copy still lands where it was asked to
    due.get(src).push(() => { if (!src.width) return; this.save(); this.setTransform(at); for (const [k, v] of how) this[k] = v; draw.call(this, src, ...a); this.restore(); }); setTimeout(flush, 30, src); };
  P.putImageData = function (...a) { put.apply(this, a); flush(this.canvas); };
};
const BLANK = () => { const draw = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (src, ...a) { if (!(src instanceof HTMLImageElement)) draw.call(this, src, ...a); }; };
// Works out what every hero on screen should look like, from the picture files alone, and compares. Returns what is wrong.
const check = page => page.evaluate(async () => {
  const at = document.baseURI, [{ createComposer, filesOf, layersOf, trim }, { unpack }, { resize }, { ART, CANVAS, WIDE, HEADROOM, frameWidth }, { relight }, { LIGHT }] = await Promise.all(['js/core/avatar.js', 'js/core/png.js', 'js/core/shrink.js', 'js/data/artwork.js', 'js/ui/relight.js', 'js/data/light.js'].map(f => import(new URL(f, at).href)));
  const files = window.__files ??= new Map(), compose = window.__compose ??= createComposer(400), wrong = []; let seen = 0;
  for (const c of document.querySelectorAll('canvas[data-hero]')) {
    const b = c.getBoundingClientRect(); if (!b.height || b.bottom < 0 || b.top > innerHeight) continue;
    const { who, eq, view: v, solo, tuck, light } = JSON.parse(c.dataset.hero), alone = l => (!solo || (l.slot === solo && !l.tint)) && l.slot !== 'aura', paths = filesOf(layersOf(who, eq).filter(alone)); seen++;
    if (c.dataset.ready !== '') { wrong.push('not painted'); continue; } if ('missing' in c.dataset) wrong.push('marked as missing');
    for (const p of paths) if (!files.has(p)) files.set(p, await unpack(ART + p));
    const px = compose(who, eq, p => files.get(p), { room: HEADROOM, pick: alone }), W = CANVAS.w;
    if (tuck) for (let row = 0; row < px.length; row += W) { const m = CANVAS.center, a = px.slice(row, row + m), b = px.slice(row + m, row + W); px.fill(0, row, row + W); for (let i = 0; i < m - tuck; i++) if (a[i]) px[row + i + tuck] = a[i]; for (let i = tuck; i < b.length; i++) if (b[i]) px[row + m + i - tuck] = b[i]; } // a pair of gloves is shown closer together
    const z = c.width / v[2], small = Math.min(1, z), w = Math.round(v[2] * small), h = Math.round(v[3] * small), got = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let want = resize(px, W, v[0], v[1] + HEADROOM, v[2], v[3], z > 1 && light ? w : c.width, z > 1 && light ? h : c.height);
    if (light && LIGHT[light]) { want = relight(new Uint32Array(want.buffer), z > 1 ? w : c.width, z > 1 ? h : c.height, LIGHT[light], { far: Math.max(5, 14 * small), through: /wing/.test(eq.back ?? '') ? .12 : 0 }); if (z > 1) { const big = new Uint32Array(c.width * c.height); for (let i = 0; i < big.length; i++) big[i] = want[Math.floor(Math.floor(i / c.width) / z) * w + Math.floor(i % c.width / z)]; want = big; } } // lit at the size it was drawn, then enlarged
    const exp = new Uint8Array(want.buffer);
    let solid = 0, off = 0; for (let i = 0; i < exp.length; i += 4) if (exp[i + 3] === 255) { solid++; if (Math.abs(exp[i] - got[i]) + Math.abs(exp[i + 1] - got[i + 1]) + Math.abs(exp[i + 2] - got[i + 2]) > 60 || got[i + 3] < 250) off++; }
    if (off > solid * .02) wrong.push(`${who.shape} ${solo ?? ''} ${v}: ${off} of ${solid} pixels are wrong`);
  }
  return { seen, wrong };
});
// Without artwork there is nothing to compare with, so it looks for a face: skin, all of it filled in.
const face = page => page.evaluate(async () => {
  const { lift } = await import(new URL('js/core/avatar.js', document.baseURI).href), out = [];
  for (const c of document.querySelectorAll('.stage canvas[data-hero], .preview canvas[data-hero]')) {
    const { who, view: v } = JSON.parse(c.dataset.hero), z = c.width / v[2], g = c.getContext('2d'), box = [250, 150 - lift(who), 76, 60].map((n, i) => Math.round((i === 0 ? n - v[0] : i === 1 ? n - v[1] : n) * z)), d = g.getImageData(...box).data; let full = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 250) full++;
    out.push({ filled: full / (d.length / 4), missing: 'missing' in c.dataset, ready: c.dataset.ready === '' });
  }
  return out;
});
const looks = Object.entries(PRESETS);
async function device(init) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); c.setDefaultTimeout(5000); if (init) await c.addInitScript(init); const p = await c.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto(url); await p.locator('[data-act=local]').click(); await p.waitForTimeout(700); await p.getByRole('button', { name: 'Begin the journey' }).click(); await p.waitForTimeout(300); return { c, p, errors };
}
const become = (p, look, hat, hash) => p.evaluate(([look, hat, hash]) => { const s = JSON.parse(localStorage.getItem('irl.save3')); s.look = look; s.settings.calm = true; if (hat) { s.purchased.push('hat-wizard'); s.equipped.hat = 'hat-wizard'; } else s.equipped.hat = null; localStorage.setItem('irl.save3', JSON.stringify(s)); history.replaceState(null, '', location.pathname + hash); location.reload(); }, [look, hat, hash]);
const painted = p => p.waitForFunction(() => { const l = [...document.querySelectorAll('canvas[data-hero]')].filter(c => { const b = c.getBoundingClientRect(); return b.height && b.bottom > 0 && b.top < innerHeight; }); return l.length && l.every(c => c.dataset.ready === ''); }).then(() => p.waitForTimeout(120));
async function tour(init, label) {
  let heroes = 0; const bad = [];
  await Promise.all([0, 1, 2, 3].map(async lane => {
    const { c, p, errors } = await device(init), look_ = async (id, where) => { try { await painted(p); } catch { bad.push(`${id} ${where}: never painted`); return; } const r = await check(p); heroes += r.seen; for (const w of r.wrong) bad.push(`${id} ${where}: ${w}`); if (shots && ['wolf', 'orc', 'celestial', 'human'].includes(id)) await p.screenshot({ path: `${shots}/${label}-${id}-${where}.png` }); };
    for (const [n, [id, { look }]] of looks.entries()) if (n % 4 === lane) {
      await become(p, look, n % 2, '#home'); await p.waitForLoadState(); await look_(id, 'home');
      for (const [where, go] of [['avatar', () => p.evaluate(() => { location.hash = 'avatar'; })], ['slot', async () => { await p.locator('.doll [data-act=slot][data-id=hat]').click(); }], ['back', () => p.locator('.doll [data-act=slot][data-id=shirt]').click()],
        ['creator', async () => { await p.evaluate(() => scrollTo(0, 0)); await p.locator('[data-act=make]').first().click(); }], ['creator-face', () => p.locator('[data-act=section][data-id=face]').click()],
        ['shop', () => p.evaluate(() => { location.hash = 'shop'; })], ['preview', async () => { await p.locator('#shop-list [data-act=try]').first().click(); await p.locator('.fitting [data-act=view]').click(); }],
        ['fellowship', async () => { await p.evaluate(() => { document.querySelector('#sheet [data-act=close]')?.click(); location.hash = 'fellowship'; }); }], ['profile', () => p.locator('[data-act=feltab][data-id=me]').click()]]) { await p.waitForTimeout(150); try { await go(); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60))))); /* the new screen, not the one before it */ } catch (e) { bad.push(`${id} ${where}: ${e.message.split('\n')[0]}`); continue; } await look_(id, where); }
    }
    bad.push(...errors.map(e => 'page error: ' + e)); await c.close();
  }));
  console.log(`${label}: ${looks.length} races, ${heroes} heroes compared, ${bad.length} wrong`); for (const b of bad.slice(0, 12)) console.log('   ' + b); if (bad.length || heroes < 300) failed++;
}
async function lost(slow) {
  const { c, p } = await device(); let out = true; const held = []; await p.route('**/assets/pixel/look/**', r => !out ? r.continue() : slow ? held.push(r) : r.abort()); const bad = [];
  for (const [id, { look }] of slow ? looks.slice(7, 8) : looks.filter((_, n) => n % 3 === 0)) {
    out = true; await become(p, look, id === 'human', '#avatar'); await p.waitForLoadState(); await p.waitForFunction(() => document.querySelector('.stage canvas[data-hero][data-missing][data-ready=""]'), null, { timeout: 25000 }).catch(() => bad.push(id + ': nothing was shown'));
    await p.waitForTimeout(100); for (const f of await face(p)) if (f.filled < .98 || !f.missing) bad.push(`${id}: ${JSON.stringify(f)}`); if (shots) await p.screenshot({ path: `${shots}/${slow ? 'slow' : 'lost'}-${id}.png` });
    out = false; for (const r of held.splice(0)) await r.abort().catch(() => {}); for (let i = 0; i < 40 && await p.locator('.stage canvas[data-missing]').count(); i++) { await p.evaluate(() => dispatchEvent(new Event('online'))); await p.waitForTimeout(250); }
    await painted(p).catch(() => bad.push(id + ': not painted again')); const r = await check(p); for (const w of r.wrong) bad.push(`${id} once it is back: ${w}`);
  }
  console.log(`${slow ? 'slow' : 'lost'}: ${bad.length} wrong`); for (const b of bad.slice(0, 12)) console.log('   ' + b); if (bad.length) failed++; await c.close();
}
await Promise.all(parts.map(x => x === 'late' ? tour(LATE, 'late') : x === 'blank' ? tour(BLANK, 'blank') : lost(x === 'slow')));
await browser.close(); server.close(); process.exit(failed ? 1 : 0);
