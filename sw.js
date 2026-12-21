const CACHE='ayo-baca-kei-v13';
const FILES=['./','./index.html','./roket-huruf.webp','./planet-huruf.png','./planet-vokal.png','./planet-suku-kata.png','./planet-kata.png','./planet-kalimat.png','./planet-cerita.png','./roket-maskot.png','./huruf.html','./vokal.html','./suku-kata.html','./kata.html','./kalimat.html','./cerita.html','./kei.css','./kei.js','./mic-check.js','./manifest.webmanifest','./kei-icon-192.png','./kei-icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ayo-baca-kei-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==location.origin||!url.href.startsWith(self.registration.scope))return;
 const local='./'+url.href.slice(self.registration.scope.length).split(/[?#]/)[0];
 if(!FILES.includes(local))return;
 e.respondWith(fetch(req).then(res=>{if(res.ok){const clone=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(new URL(local,self.registration.scope),clone)).catch(()=>{}));}return res;}).catch(async()=> (await caches.match(new URL(local,self.registration.scope)))||(await caches.match(new URL('./',self.registration.scope)))||Response.error()));
});

