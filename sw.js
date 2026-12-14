/* Caches the app shell so launches are instant; updates in the background. */
var V = 'wp-v14', SHELL = ['./', 'index.html', 'shim.js', 'boost.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'favicon-32.png', 'grandhotel.woff2'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(function (c) {
    return c.match(q, { ignoreSearch: true }).then(function (hit) {
      var net = /\.(html|js)$|\/$/.test(u.pathname) ? null : fetch(q).then(function (r) { if (r && r.ok) c.put(q, r.clone()); return r; }).catch(function () { return hit; });
      /* Pages and scripts: newest first, so updates show at once. Saved copy when offline. */
      if (q.mode === 'navigate' || /\.(html|js)$/.test(u.pathname)) return fetch(q.url, { cache: 'no-cache' }).then(function (r) { if (r && r.ok) c.put(q, r.clone()); return r; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
