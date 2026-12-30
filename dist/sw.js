// Cache the public app shell only. Device preferences and notes never enter Cache Storage.
const cacheName='waypoint-shell-v8'
const files=['./','./index.html','./style.css','./voice.js','./terrain.js','./campus.js','./map.js','./model.js','./spaces.js','./search.js','./routes.js','./app.js','./campus.svg','./mark.svg','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png']
const urls=files.map(s=>new URL(s,self.registration.scope).href)
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files))))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('waypoint-shell-')&&k!==cacheName).map(k=>caches.delete(k))))))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!urls.includes(req.url))return
 event.respondWith(fetch(req).catch(async()=> (await caches.open(cacheName)).match(req)))
})
