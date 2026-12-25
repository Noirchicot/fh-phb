/* Fate's Hand — Destiny Tracker service worker. Scope: /destiny/ only.
   Keeps the tracker usable offline; refreshes files in the background.
   Bump VERSION when the shell changes. */
var VERSION = "fh-destiny-11";
var SHELL = ["./", "./index.html", "./destiny-data.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png",
  "../fonts/Cinzel%20Decorative%20Bold.woff2", "../javascripts/fh-static-dice.js"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("fh-destiny-") === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
