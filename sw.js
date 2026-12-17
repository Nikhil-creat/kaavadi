const C="kaavadi-v5",A=["./","index.html","studio.html","verify.html","assets/site.css","assets/site.js","assets/ai.js","assets/ai-ui.js","assets/chat-widget.js","backend/data/policies.md","config.js","manifest.webmanifest","assets/app.js","assets/idcore.js","assets/qrcode.min.js","assets/logo-tile.jpg","assets/logo-key.png","assets/photo.jpg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.endsWith("keys.json"))return;
e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request)))});
