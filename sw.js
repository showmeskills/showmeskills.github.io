const scope = new URL(self.registration.scope)
const prefix = 'terry-studio:' + scope.pathname + ':'
const cacheName = prefix + 'v8'
const offline = new URL('offline.html', scope).href

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    await cache.add(offline)
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})
function isPublicPage(path) {
  return /^(?:(?:en|zh)\/)?(?:$|(?:projects|films|about|privacy|writing(?:\/[a-z0-9-]+)?)\/?)$/.test(path)
}
function save(event, cache, request, response) {
  if (/(?:^|,)\s*no-(?:cache|store)\b/i.test(response.headers.get('cache-control') ?? '')) return
  if (response.ok && response.type !== 'opaque' && !response.redirected) {
    const copy = response.clone()
    event.waitUntil((async () => {
      await cache.put(request, copy)
      const keys = await cache.keys()
      const removable = keys.filter(key => key.url !== offline)
      await Promise.all(removable.slice(0, Math.max(0, removable.length - 100)).map(key => cache.delete(key)))
    })().catch(() => {}))
  }
}
self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname) || url.search) return
  const path = url.pathname.slice(scope.pathname.length)
  if (path === 'admin' || path.startsWith('admin/')) return
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      const eligible = isPublicPage(path)
      try {
        const response = await fetch(request)
        if (eligible && response.headers.get('content-type')?.includes('text/html')) save(event, cache, request, response)
        return response
      } catch {
        return (eligible && await cache.match(request)) || await cache.match(offline) || Response.error()
      }
    })())
    return
  }
  const versioned = path.startsWith('_next/static/')
  const image = /^(?:architecture|project|film)\.webp$|^(?:icons|igaming|with-u)\/[a-z0-9-]+\.(?:webp|png)$/.test(path)
  if (!versioned && !image) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    if (versioned) {
      const stored = await cache.match(request)
      if (stored) return stored
    }
    try {
      const response = await fetch(request)
      save(event, cache, request, response)
      return response
    } catch { return await cache.match(request) || Response.error() }
  })())
})
