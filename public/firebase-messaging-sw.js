/*
 * Dedicated Web Push Service Worker for FCM HTTP v1 notifications.
 * Registered under scope `/firebase-cloud-messaging-push-scope` so it never
 * conflicts with Angular's `ngsw-worker.js` at `/`.
 */

self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { notification: { title: 'Nueva notificación', body: event.data.text() } };
    }
  }

  const notification = payload.notification || {};
  const data = payload.data || {};
  const title = notification.title || data.title || 'Nueva indicación';
  const body =
    notification.body ||
    data.body ||
    'Tienes una nueva notificación. Ábrela en la app para ver el detalle.';
  const rawLink = (payload.fcmOptions && payload.fcmOptions.link) || data.link || '/';
  const safeLink =
    typeof rawLink === 'string' && rawLink.startsWith('/') && !rawLink.startsWith('//')
      ? rawLink
      : '/';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-192x192.png',
      tag: data.notificationId || data.type || 'tinya-notification',
      data: { link: safeLink },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawLink = event.notification && event.notification.data && event.notification.data.link;
  const safePath =
    typeof rawLink === 'string' && rawLink.startsWith('/') && !rawLink.startsWith('//')
      ? rawLink
      : '/';
  const targetUrl = new URL(safePath, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          if ('navigate' in client) {
            return client.navigate(targetUrl).then((navClient) => (navClient || client).focus());
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});
