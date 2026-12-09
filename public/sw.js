// Service Worker: app e conteúdo estático com stale-while-revalidate; dados do usuário vão sempre à rede (Supabase não é interceptado).
const V = 'yogita-v1'
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(V).then((c) => c.addAll(['./', './favicon.svg']))) })
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return
  e.respondWith(caches.open(V).then(async (c) => {
    const hit = await c.match(e.request)
    const rede = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r }).catch(() => hit)
    return hit || rede
  }))
})
