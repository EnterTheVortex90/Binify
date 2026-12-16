const CACHE = 'my-bins-v22';
const ASSETS = ['./', './index.html', './styles.css?v=1.1.2', './schedule-data.js?v=1.1.2', './app-logic.js?v=1.1.2', './app.js?v=1.1.2', './push-config.js?v=1.1.2', './mobile-version.js?v=1.1.2', './manifest.webmanifest?v=1.1.2', './icons/icon-192.svg', './icons/icon-512.svg', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    const url = new URL(request.url);
    if (response.ok && url.origin === self.location.origin && !url.search) (await caches.open(CACHE)).put(request, response.clone());
    return response;
  } catch {
    return (await caches.match(request)) || (request.mode === 'navigate' ? await caches.match('./index.html') : Response.error());
  }
}
self.addEventListener('fetch', event => { if (event.request.method === 'GET') event.respondWith(networkFirst(event.request)); });
self.addEventListener('push', event => {
  const message = event.data?.json() || { title: 'Binify', body: 'You have a collection reminder.' };
  event.waitUntil(self.registration.showNotification(message.title, { body: message.body, icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: message.tag || 'binify-reminder', data: { url: './' } }));
});
self.addEventListener('notificationclick', event => { event.notification.close(); event.waitUntil(clients.openWindow(event.notification.data?.url || './')); });
