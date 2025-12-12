self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  console.log('[SW] Push event received', event);
  if (!event.data) {
    console.log('[SW] Push event has no data');
    return;
  }

  let data = {};
  try {
    data = event.data.json();
    console.log('[SW] Parsed push data:', data);
  } catch (e) {
    console.error('[SW] Error parsing push data:', e);
    data = {
      title: 'Pesan Baru',
      body: event.data.text()
    };
  }

  const { title, body, icon, badge, tag, data: notificationData } = data;

  const options = {
    body: body || 'Ada notifikasi baru masuk',
    icon: icon || '/assets/nimonspedia.png',
    badge: badge || undefined,
    tag: tag || 'default',
    data: notificationData || {},
    requireInteraction: false,
    renotify: true,
    vibrate: [200, 100, 200],
    actions: notificationData?.type === 'chat' ? [
      { action: 'open', title: 'Buka Chat' },
      { action: 'close', title: 'Tutup' }
    ] : []
  };

  console.log('[SW] Showing notification with options:', options);

  event.waitUntil(
    self.registration.showNotification(title || 'Nimonspedia', options)
      .then(() => console.log('[SW] Notification shown successfully'))
      .catch(err => console.error('[SW] Error showing notification:', err))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const notificationData = event.notification.data || {};
  const url = notificationData.url || '/';

  if (event.action === 'close') {
    return;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            return client.focus().then(() => {
              client.postMessage({
                type: 'NOTIFICATION_CLICK',
                url: url
              });
            });
          }
        }

        if (self.clients.openWindow) {
          return self.clients.openWindow(url);
        }
      })
  );
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-messages') {
    event.waitUntil(
      Promise.resolve()
    );
  }
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
