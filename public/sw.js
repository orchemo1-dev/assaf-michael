// Service worker: receives push notifications for the agency app and opens the right page on tap.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'התראה', body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'התראה', {
    body: d.body || '', icon: '/apple-icon', badge: '/apple-icon', tag: d.tag, data: { url: d.url || '/' }, dir: 'rtl', lang: 'he'
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
