const CACHE = 'bbb-static-v1';
const SHELL = ['./', './index.html', './events.html', './community-events.html', './kindness.html', './community-guidelines.html', './offline.html', './app.js', './community-events.js', './manifest.webmanifest', './icons/app-180.png', './icons/app-192.png', './icons/app-512.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('bbb-static-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/') || request.headers.has('Authorization')) return;
  const allowed = SHELL.some(path=>new URL(path,self.registration.scope).pathname===url.pathname);
  if (!allowed && request.mode !== 'navigate') return;
  // Prefer fresh pages and assets; never cache privileged API responses or user data.
  event.respondWith(fetch(request).then(response=>{
    if (response.ok && allowed && !url.search) {
      const copy=response.clone();
      event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)).catch(()=>{}));
    }
    return response;
  }).catch(async()=>{
    const cached=await caches.match(request);
    return cached || (request.mode==='navigate' ? await caches.match('./offline.html') : Response.error());
  }));
});
