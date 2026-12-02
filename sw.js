/* Service worker di Lio: SOLO notifiche push. Nessuna cache, nessun fetch intercettato. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { testo: event.data ? event.data.text() : '' }; }
  const titolo = String(d.titolo || 'Lio').slice(0, 120);
  event.waitUntil(self.registration.showNotification(titolo, {
    body: String(d.testo || '').slice(0, 300),
    tag: d.tag || undefined,
    icon: 'icon-180.png',
    data: { url: d.url || './' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil((async () => {
    const schede = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of schede) {
      if ('focus' in c) { try { return await c.focus(); } catch (e) { /* prova la successiva */ } }
    }
    if (self.clients.openWindow) return self.clients.openWindow(url);
  })());
});
