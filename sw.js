// The Pickle Jar service worker: the app opens with no internet.
// Every app file comes from one version's cache, so a phone never mixes old and new files.
// When this file changes (new VERSION), the new version downloads all files together, then takes over and the page reloads once.
const VERSION = "pj-v22";
const SHELL = ["./", "./index.html", "./app.js", "./print.js", "./core.js", "./config.js", "./supabase.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
const APP_FILES = /\/(index\.html|app\.js|print\.js|core\.js|config\.js|supabase\.js|manifest\.webmanifest)?$/;

self.addEventListener("install", e => {
  // all or nothing: if any file fails, this version doesn't install and the old one keeps running
  e.waitUntil(caches.open(VERSION)
    .then(c => Promise.all(SHELL.map(u => fetch(new Request(u, {cache: "reload"})).then(r => { if (!r.ok) throw new Error(u + " " + r.status); return c.put(u, r); }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function fromVersion(req, key) {
  return caches.open(VERSION).then(async cache => (await cache.match(key, {ignoreSearch: true})) || fetch(req).then(res => { if (res.ok) cache.put(key, res.clone()); return res; }));
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  const isPhoto = /\.supabase\.co$/.test(url.hostname) && url.pathname.includes("/storage/v1/object/public/photos/");
  if (!sameOrigin && !isFont && !isPhoto) return; // database calls always go straight to the network
  if (req.mode === "navigate") return e.respondWith(fromVersion(req, "./index.html"));
  if (sameOrigin && APP_FILES.test(url.pathname)) return e.respondWith(fromVersion(req, "." + url.pathname.slice(url.pathname.lastIndexOf("/"))));
  e.respondWith(caches.open(VERSION).then(async cache => {
    const cached = await cache.match(req);
    const network = fetch(req).then(res => {
      if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    return cached || network;
  }));
});
