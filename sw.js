/* Expense Tracker service worker: opens offline, picks up new versions when online. */
const CACHE='expenses-v24';
const SHELL=['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/icon-32.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k.startsWith('expenses-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  /* the app's own update check always goes straight to the network */
  if(u.searchParams.has('fresh'))return;
  /* the page itself: try the network first so updates arrive, fall back to the saved copy offline */
  if(r.mode==='navigate'){
    if(!/\/(index\.html)?$/.test(u.pathname))return; /* other pages, like themes.html, are never saved as the app */
    const net=fetch(new Request(r.url,{cache:'no-store'})).then(res=>{if(res.ok&&!res.redirected){const c=res.clone();caches.open(CACHE).then(x=>x.put('index.html',c))}return res});
    const late=new Promise(ok=>setTimeout(ok,4000));
    e.respondWith(Promise.race([net,late]).then(res=>res||caches.match('index.html').then(c=>c||net)).catch(()=>caches.match('index.html')));return}
  /* icons, manifest and Google Fonts: saved copy first, refreshed in the background */
  if(u.origin===location.origin||u.host==='fonts.googleapis.com'||u.host==='fonts.gstatic.com'){
    e.respondWith(caches.open(CACHE).then(c=>c.match(r).then(hit=>{const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}).catch(()=>hit);return hit||net})))}
});
