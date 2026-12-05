/* Web D Ghazwet Push Notification Service Worker Extension */

self.addEventListener('push', function (event) {
  var payload = {
    title: 'Web D Ghazwet',
    body: 'New update on your learning platform',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: 'tswebo-push',
    data: {tab: 'lessons'},
  };

  if (event.data) {
    try {
      var parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload.title = parsed.title || payload.title;
        payload.body = parsed.body || payload.body;
        payload.icon = parsed.icon || payload.icon;
        payload.badge = parsed.badge || payload.badge;
        payload.tag = parsed.tag || payload.tag;
        payload.data = parsed.data || payload.data;
      }
    } catch (_err) {
      try {
        var text = event.data.text();
        if (text) payload.body = text;
      } catch (_e) {
        // fallback to defaults
      }
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon,
      badge: payload.badge,
      tag: payload.tag,
      renotify: false,
      data: payload.data,
    }),
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var data = (event.notification && event.notification.data) || {};
  var tab = data.tab || 'lessons';
  var targetId = data.targetId ? '&targetId=' + encodeURIComponent(data.targetId) : '';
  var targetUrl = '/?tab=' + encodeURIComponent(tab) + targetId;

  event.waitUntil(
    self.clients
      .matchAll({type: 'window', includeUncontrolled: true})
      .then(function (clientList) {
        for (var i = 0; i < clientList.length; i++) {
          var client = clientList[i];
          if (client.url && client.url.indexOf(self.location.origin) === 0 && 'focus' in client) {
            client.focus();
            client.postMessage({
              type: 'OPEN_NOTIFICATION',
              data: data,
            });
            return;
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      }),
  );
});
