const key='bills-2027-v1'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','index.html','theme.css','app.js','icons.js','start.js','manifest.webmanifest','font.woff2','icon192.png','icon512.png','icon180.png'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)))}
