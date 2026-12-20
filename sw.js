const C='ds-v2';
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon.svg'])));self.skipWaiting();
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request,u=new URL(req.url);
  if(u.pathname.endsWith('.mp4'))return;
  const netFirst=req.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html')||u.pathname.endsWith('data.json');
  if(netFirst){
    e.respondWith(fetch(req).then(res=>{const cl=res.clone();caches.open(C).then(c=>c.put(req,cl));return res;}).catch(()=>caches.match(req)));
  }else{
    e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>{const cl=res.clone();caches.open(C).then(c=>c.put(req,cl));return res;})));
  }
});
