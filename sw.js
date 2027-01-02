/* Network first, so updates show at once; the saved copy is for playing offline. */
const C='mastoor-71',F=["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-180.png", "fonts/lalezar-arabic-400-normal.woff2", "fonts/lalezar-latin-400-normal.woff2", "fonts/readex-pro-arabic-400-normal.woff2", "fonts/readex-pro-arabic-600-normal.woff2", "fonts/readex-pro-arabic-700-normal.woff2", "fonts/readex-pro-latin-400-normal.woff2", "fonts/readex-pro-latin-600-normal.woff2", "fonts/readex-pro-latin-700-normal.woff2"];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||e.request.headers.get('range')||e.request.url.endsWith('.mp4')||new URL(e.request.url).origin!==location.origin||e.request.url.includes('version.txt'))return;
  e.respondWith(fetch(e.request,e.request.mode==='navigate'?{cache:'no-store'}:{}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))));
});
