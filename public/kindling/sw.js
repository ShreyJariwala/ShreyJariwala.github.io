const cacheName = 'kindling-v1'
const files = [
  './',
  'index.html',
  'style.css',
  'icons.js',
  'library.js',
  'app.js',
  'icon.png',
  'app.webmanifest',
  'covers.png',
]
self.addEventListener('install', (e) =>
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(files))),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('kindling-') && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
)
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (
    !url.href.startsWith(self.registration.scope) ||
    e.request.method !== 'GET'
  )
    return
  e.respondWith(
    caches
      .open(cacheName)
      .then(
        async (c) =>
          (await c.match(e.request, { ignoreSearch: true })) ||
          fetch(e.request),
      ),
  )
})
