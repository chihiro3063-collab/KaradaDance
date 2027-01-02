// からだダンス PWA — 音のいろ
const CACHE = "karada-dance-v2-oto-no-iro";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];
const CORE_URLS = new Set(CORE.map(path => new URL(path, self.registration.scope).href));
const INDEX = new URL("./index.html", self.registration.scope).href;
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(path => new Request(path, {cache:"reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  // GitHub Pages shares an origin across repos. Never clear other games' caches.
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("karada-dance-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if(e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  const modelResource = u.hostname === "cdn.jsdelivr.net" || u.hostname === "storage.googleapis.com";
  if(modelResource){
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(e.request);
      if(hit) return hit;
      const res = await fetch(e.request);
      if(res.ok || res.type === "opaque") await c.put(e.request,res.clone()).catch(()=>{});
      return res;
    }));
    return;
  }
  if(u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return;
  if(e.request.mode === "navigate"){
    // Prefer the newest published revision, keep the offline shell as fallback.
    e.respondWith(fetch(e.request,{cache:"no-cache"}).catch(()=>caches.open(CACHE).then(c=>c.match(INDEX))));
    return;
  }
  if(CORE_URLS.has(u.href)){
    e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request)));
  }
});
