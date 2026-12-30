// A service worker that does two jobs: it adds the headers that let the minds use more than one processor core
// (GitHub Pages can't send them), and it keeps a copy of the site so that the island opens without a connection.
const K = 'daylings-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== K && k.startsWith('daylings-')) await caches.delete(k); await self.clients.claim(); })()));
const dress = r => { if (!r || r.status === 0) return r; const h = new Headers(r.headers); h.set('Cross-Origin-Embedder-Policy', 'require-corp'); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Resource-Policy', 'cross-origin'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return;
  e.respondWith((async () => { const c = await caches.open(K); try { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(e.request, r.clone()).catch(() => {})); return dress(r); } catch (x) { const m = await c.match(e.request, { ignoreSearch: true }); if (m) return dress(m); throw x; } })());
});
