// The offline copy (installed app). Code (art-files.json > code) is refreshed as one whole set on each start with a connection
// (the server answers "unchanged" for files that did not change); art is kept per file and downloaded again only when its
// hash in art-files.json changes. Page side: js/core/offline.js. The build number (?v=) is ignored here.
const ROOT = new URL('./', self.location).href;
const META = 'wb-meta', ART = 'wb-art', EXT = 'wb-ext';
const WAIT = 5000;      // a slow connection starts the saved copy; the new one is used from the next start

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

let mem = null;      // { code: cache name, art: { path: hash } }
async function read(name) { const r = await (await caches.open(META)).match(ROOT + name); return r ? r.json() : null; }
async function write(name, v) { await (await caches.open(META)).put(ROOT + name, new Response(JSON.stringify(v))); }
async function live() { return mem || (mem = await read('live')); }
// a plain copy: a redirected response cannot answer a page load
async function plain(r) { return new Response(await r.blob(), { status: 200, headers: r.headers }); }

let busy = null;
function refresh() {
  return busy || (busy = (async () => {
    const name = 'wb-code-' + Date.now();
    try {
      const res = await fetch(ROOT + 'art-files.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('art-files.json ' + res.status);
      const list = await res.json(), cache = await caches.open(name);
      await Promise.all(list.code.map(async p => {
        const r = await fetch(ROOT + p, { cache: 'no-cache' });
        if (!r.ok) throw new Error(p + ' ' + r.status);
        await cache.put(ROOT + p, await plain(r));
      }));
      await write('next', { code: name, art: list.art });
    } catch (e) { await caches.delete(name); }      // no connection, or half a release: keep what there is
  })().finally(() => { busy = null; }));
}

// a finished refresh takes over only between page loads, so one page never mixes two builds
async function promote() {
  const next = await read('next');
  if (!next) return;
  await write('live', next);
  await (await caches.open(META)).delete(ROOT + 'next');
  mem = next;
  for (const k of await caches.keys()) if (k.startsWith('wb-code-') && k !== next.code) await caches.delete(k);
}

async function page(e) {
  const job = refresh();
  e.waitUntil(job);
  await Promise.race([job, new Promise(r => setTimeout(r, WAIT))]);
  await promote();
  const m = await live();
  const hit = m && await (await caches.open(m.code)).match(ROOT + 'index.html');
  return hit || fetch(e.request);
}

async function code(request, base) {
  const m = await live();
  const hit = m && await (await caches.open(m.code)).match(base);
  return hit || fetch(request);
}

async function art(base, hash) {
  const cache = await caches.open(ART), url = hash ? base + '?h=' + hash : base;
  const hit = await cache.match(url);
  if (hit) return hit;
  try {
    const r = await fetch(url, { cache: 'reload' });
    if (r.status !== 200) return r;
    const copy = await plain(r);
    try {
      for (const old of await cache.keys(base, { ignoreSearch: true })) await cache.delete(old);
      await cache.put(url, copy.clone());
    } catch (e) { /* phone full: still show it */ }
    return copy;
  } catch (e) {
    const old = await cache.match(base, { ignoreSearch: true });      // offline: the earlier picture
    if (old) return old;
    throw e;
  }
}

// songs are asked for in pieces
async function piece(request, res) {
  const m = /bytes=(\d+)-(\d*)/.exec(request.headers.get('range') || '');
  if (!m || res.status !== 200) return res;
  const all = await res.blob(), from = +m[1], to = m[2] ? Math.min(+m[2], all.size - 1) : all.size - 1;
  return new Response(all.slice(from, to + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || '', 'Content-Range': `bytes ${from}-${to}/${all.size}`, 'Content-Length': String(to - from + 1) } });
}

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET') return;
  if (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) {      // the sign-in library
    e.respondWith(caches.open(EXT).then(async c => (await c.match(req)) || fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; })));
    return;
  }
  const base = u.origin + u.pathname;
  if (!base.startsWith(ROOT)) return;
  const path = decodeURIComponent(base.slice(ROOT.length));
  if (req.mode === 'navigate' && (path === '' || path === 'index.html')) { e.respondWith(page(e)); return; }
  if (path.startsWith('assets/')) { e.respondWith(live().then(m => art(base, m && m.art[path])).then(r => piece(req, r))); return; }
  if (path === 'art-files.json' || path === 'manifest.webmanifest' || path.startsWith('js/') || path.startsWith('css/')) e.respondWith(code(req, base));
});

self.addEventListener('message', e => {      // first visit: the page loaded before this worker did
  if (e.data === 'first') e.waitUntil(live().then(m => m || refresh().then(promote)).then(() => e.source.postMessage('saved')));
});
