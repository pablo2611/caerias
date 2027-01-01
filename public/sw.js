// Offline copy + Android share target. Shared messages are handled here and never reach the network.
const V = 'caerias-3', ROOT = new URL('./', self.location).pathname;
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil((async () => {
  const c = await caches.open(V); for (const p of ['', 'en/']) { const r = await fetch(ROOT + p, { cache: 'reload' }); const html = await r.clone().text(); await c.put(ROOT + p, r); const files = [...html.matchAll(/(?:src|href)="((?:\.\.?\/)+assets\/[^"]+)"/g)].map((m) => new URL(m[1], new URL(ROOT + p, self.location)).pathname); await c.addAll(files); }
})()); });
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('caerias-') && k !== V) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (u.origin !== location.origin || !u.pathname.startsWith(ROOT)) return;
  if (e.request.method === 'POST' && u.pathname === ROOT + 'compartir') { e.respondWith((async () => {
    const f = await e.request.formData(), c = await caches.open('shared'), img = f.get('image'), text = [f.get('title'), f.get('text'), f.get('url')].filter(Boolean).join('\n');
    if (img && img.size) await c.put('image', new Response(img)); if (text) await c.put('text', new Response(text)); return Response.redirect(ROOT + (navigator.language.startsWith('es') ? '' : 'en/') + '?shared=1', 303);
  })()); return; }
  if (e.request.method !== 'GET' || u.pathname.includes('/video/')) return;
  const page = e.request.mode === 'navigate', key = page ? u.pathname : e.request;
  e.respondWith((async () => { const c = await caches.open(V), hit = await c.match(key); if (hit && !page) return hit;
    try { const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(key, r.clone()); return r; } catch (x) { return hit || Response.error(); } })());
});
