// Servis çalışanına eklenir (vite.config.js → importScripts): gelen bildirimi gösterir, dokununca uygulamayı açar.
self.addEventListener('push', (e) => {
  let n = {};
  try { n = e.data.json().notification ?? {}; } catch { /* boş bildirim */ }
  e.waitUntil(self.registration.showNotification(n.title || 'Evimiz', {
    body: n.body || '',
    lang: 'tr',
    icon: '/ev/ikon-192.png',
    tag: n.tag || 'fatura',
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const acik = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const ev = acik.find((c) => new URL(c.url).pathname.startsWith('/ev/'));
    return ev ? ev.focus() : self.clients.openWindow('/ev/');
  })());
});
