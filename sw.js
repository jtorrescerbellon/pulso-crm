const k='sfmc-command-center-v2'
self.oninstall=e=>e.waitUntil(caches.open(k).then(c=>c.addAll(['./','app.js','manifest.webmanifest'])))
self.onfetch=e=>{if(e.request.url.startsWith(self.registration.scope)&&!e.request.headers.has('Authorization'))e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))}
