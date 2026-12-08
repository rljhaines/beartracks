/* BearTracks service worker: web push only (no caching, no fetch handler).
 * A push always shows a notification: iOS withdraws a site's push permission if pushes are received without one.
 * When the app is open and on screen the notice is quiet and goes away by itself; otherwise the icon gets a dot. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { try { d = { b: e.data.text() }; } catch (y) {} }
  var title = d.t || 'BearTracks', body = d.b || '', gid = d.g || '', kind = d.k === 'bm' || d.k === 'ib' || d.k === 'ab' || d.k === 'dn' || d.k === 'bb' ? d.k : '';
  var tag = d.e ? 'ev-' + d.e : (gid ? (kind ? kind + '-' : 'gw-') + gid : 'bt'); // a finished card sent from two of your groups carries the same tag, so it shows once
  e.waitUntil((async function () {
    var wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    var seen = wins.some(function (c) { return c.visibilityState === 'visible'; });
    await self.registration.showNotification(title, { body: body, tag: tag, renotify: !d.e, silent: seen, data: { g: gid, k: kind } });
    if (seen) {
      await new Promise(function (r) { setTimeout(r, 4000); });
      var list = await self.registration.getNotifications({ tag: tag });
      list.forEach(function (n) { n.close(); });
    } else if (self.navigator && self.navigator.setAppBadge) {
      try { await self.navigator.setAppBadge(555); } catch (x) {}
    }
  })());
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var gid = (e.notification.data && e.notification.data.g) || '', kind = (e.notification.data && e.notification.data.k) || '';
  var url = self.registration.scope + (gid ? (kind === 'ib' ? '?kind=inebear8&push=1&ib=' : kind === 'ab' ? '?kind=addabear&push=1&ab=' : kind === 'dn' ? '?kind=beardance&push=1&dn=' : kind === 'bb' ? '?kind=bearbattle&push=1&bb=' : kind ? '?kind=bearmaze&push=1&bm=' : '?kind=groupwords&push=1&gw=') + encodeURIComponent(gid) : '');
  e.waitUntil((async function () {
    var wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (var i = 0; i < wins.length; i++) {
      if (wins[i].url.indexOf(self.registration.scope) === 0) { try { var w = await wins[i].focus(); (w || wins[i]).postMessage({ t: 'open', g: gid, k: kind }); return; } catch (x) {} }
    }
    if (self.clients.openWindow) await self.clients.openWindow(url);
  })());
});
