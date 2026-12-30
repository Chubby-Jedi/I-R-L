// The start of the game: addresses that match the files, a watchdog in the page, and a keeper of files that never touches accounts.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import vm from 'node:vm'; import { webcrypto } from 'node:crypto';
import { build } from '../tools/build-boot.mjs'; import { artUrl } from '../js/data/artwork.js';
const root = new URL('..', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
test('index.html was built after the last change: node tools/build-boot.mjs', () => { for (const [f, body] of Object.entries(build())) assert.ok(read(f) === body, `${f} is out of date. Run node tools/build-boot.mjs`); });
test('the watchdog comes first and needs no other file', () => { const h = read('index.html'); assert.ok(h.indexOf('irl.boot') < h.indexOf('importmap">') && h.indexOf('importmap">') < h.indexOf('type="module"')); assert.match(h, /id="boot-retry"[^>]*hidden/); });
test('every picture has an address that changes with the artwork', () => { assert.match(artUrl('hold/x.png'), /^assets\/pixel\/hold\/x\.png\?v=[0-9a-f]{10}$/); globalThis.IRL_ART = { 'a.png': 'data:x' }; assert.equal(artUrl('a.png'), 'data:x'); delete globalThis.IRL_ART; });
// The service worker, run in a box of its own.
function worker(net) {
  const on = {}, kept = {}, box = n => { const m = kept[n] ??= new Map(); return { match: async u => m.get(String(u.url ?? u))?.clone(), put: async (u, r) => { m.set(String(u.url ?? u), r); }, keys: async () => [...m.keys()].map(url => ({ url })), delete: async r => m.delete(r.url) }; };
  const scope = 'https://x.test/I-R-L/', self = { registration: { scope }, skipWaiting() {}, clients: { claim() {} } };
  vm.runInNewContext(read('sw.js'), { self, caches: { open: async n => box(n) }, crypto: webcrypto, clients: self.clients, skipWaiting() {}, addEventListener: (k, f) => { on[k] = f; }, fetch: async q => net(String(q.url ?? q)), Request, URL, AbortController, setTimeout, clearTimeout, Uint8Array });
  return { kept, ask: (url, mode = 'no-cors', method = 'GET') => { let r = null; on.fetch({ request: { url, mode, method }, respondWith: x => { r = x; } }); return r; } };
}
const hash = async t => Buffer.from(await webcrypto.subtle.digest('SHA-256', Buffer.from(t))).toString('hex').slice(0, 10);
test('accounts, other sites, posts and files without a fingerprint go straight to the network', () => { const w = worker(() => assert.fail()); for (const a of [['https://db.supabase.co/rest/v1/rpc/push_save?v=1'], ['https://x.test/other/a.js?v=1'], ['https://x.test/I-R-L/js/a.js'], ['https://x.test/I-R-L/js/a.js?v=1', 'cors', 'POST'], ['https://x.test/I-R-L/art-tests/', 'navigate']]) assert.equal(w.ask(...a), null, a[0]); });
test('a script is kept only when it is exactly the one the page asked for', async () => {
  let body = 'old'; const w = worker(() => new Response(body)), url = 'https://x.test/I-R-L/js/a.js?v=' + await hash('new'); await w.ask(url); assert.equal(w.kept['irl-code'].size, 0); body = 'new'; await w.ask(url); assert.equal(w.kept['irl-code'].size, 1); body = 'broken'; assert.equal(await (await w.ask(url)).text(), 'new');
});
test('the page is fetched fresh, and the kept one steps in without a network. What came with the address is not kept', async () => {
  let up = true, n = 0; const w = worker(() => { if (!up) throw new TypeError('offline'); return new Response('page ' + ++n); }), go = async q => (await w.ask('https://x.test/I-R-L/' + q, 'navigate')).text(); assert.equal(await go(''), 'page 1'); assert.equal(await go('?code=secret'), 'page 2'); up = false; assert.equal(await go(''), 'page 2'); assert.deepEqual([...w.kept['irl-page'].keys()], ['https://x.test/I-R-L/']);
});
