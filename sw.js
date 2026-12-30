// Keeps the game on the device, so that coming back is quick and one lost file cannot stop it. It only ever answers for three things:
//   scripts and styles with ?v=    the address carries the content's own fingerprint, checked before anything is kept. So what is kept is always right
//   pictures with ?v=              the address changes whenever any artwork does
//   the page itself                always fetched fresh. The kept copy only steps in when the network does not answer
// Everything else, above all accounts and saves, goes straight to the network. Nothing about a player is stored here.
const CODE = 'irl-code', ART = 'irl-art', PAGE = 'irl-page', SLOW = 9000, FRESH = 4000;
const inTime = (request, ms) => { const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms); return fetch(request, { signal: stop.signal }).finally(() => clearTimeout(t)); };
const twice = async (request, options) => { try { return await inTime(new Request(request, options), SLOW); } catch { return inTime(new Request(request, { ...options, cache: 'reload' }), SLOW); } }; // a request that hangs is let go and asked for once more
const print = async body => [...new Uint8Array(await crypto.subtle.digest('SHA-256', body))].slice(0, 5).map(b => b.toString(16).padStart(2, '0')).join('');
async function code(url) {
  const box = await caches.open(CODE), hit = await box.match(url); if (hit) return hit;
  let r = await twice(url); const right = async x => x.ok && await print(await x.clone().arrayBuffer()) === new URL(url).searchParams.get('v');
  if (!await right(r)) r = await twice(url, { cache: 'reload' }); if (await right(r)) await box.put(url, r.clone()).catch(() => {}); return r;
}
async function art(url) { const box = await caches.open(ART), hit = await box.match(url); if (hit) return hit; const r = await twice(url); if (r.ok) await box.put(url, r.clone()).catch(() => {}); return r; }
async function page(request) {
  const box = await caches.open(PAGE), key = self.registration.scope;
  try { const r = await inTime(new Request(request.url, { cache: 'no-cache' }), FRESH); if (r.ok) await box.put(key, r.clone()).catch(() => {}); return r; } catch (e) { const kept = await box.match(key); if (kept) return kept; return fetch(request.url); }
}
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const q = e.request, url = new URL(q.url); if (q.method !== 'GET' || !q.url.startsWith(self.registration.scope)) return;
  if (q.mode === 'navigate') { if (url.origin + url.pathname === self.registration.scope) e.respondWith(page(q)); return; }
  if (!url.searchParams.has('v')) return;
  if (/\.(js|css)$/.test(url.pathname)) e.respondWith(code(q.url)); else if (url.pathname.endsWith('.png')) e.respondWith(art(q.url));
});
// The page says what it is made of: that is fetched in peace and everything older goes.
addEventListener('message', e => { const { files, artwork } = e.data ?? {}; if (!Array.isArray(files)) return; e.waitUntil((async () => {
  const box = await caches.open(CODE), want = new Set(files.map(f => new URL(f, self.registration.scope).href)); for (const f of want) await code(f).catch(() => {});
  for (const r of await box.keys()) if (!want.has(r.url)) await box.delete(r); const pics = await caches.open(ART); for (const r of await pics.keys()) if (new URL(r.url).searchParams.get('v') !== artwork) await pics.delete(r);
})()); });
