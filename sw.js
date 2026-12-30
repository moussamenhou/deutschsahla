/* Almaniti — offline shell + data, audio cached on demand */
const V='almaniti-v1';
const SHELL=['./','./index.html','./manifest.webmanifest','./assets/css/base.css','./assets/css/app.css','./assets/css/landing.css',
 './assets/fonts/fonts.css','./assets/js/app.js','./assets/js/core.js','./assets/js/ui.js','./assets/js/data.js',
 './assets/js/pages/home.js','./assets/js/pages/learn.js','./assets/js/pages/lesson.js','./assets/js/pages/study.js',
 './assets/js/pages/exam.js','./assets/js/pages/me.js','./assets/img/icon.svg',
 './data/course.json','./data/dict.json','./data/exams.json','./data/placement.json','./data/site.json','./data/audio.json'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>Promise.allSettled(SHELL.map(u=>c.add(u)))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);if(url.origin!==location.origin)return;
  // audio: cache-first after first play
  if(url.pathname.includes('/audio/')){
    e.respondWith(caches.open(V).then(async c=>{
      const hit=await c.match(req);if(hit)return hit;
      try{const res=await fetch(req);if(res.ok)c.put(req,res.clone());return res;}
      catch(err){return new Response('',{status:504});}
    }));return;
  }
  // data + assets: network-first with cache fallback, so updates land
  e.respondWith((async()=>{
    const c=await caches.open(V);
    try{
      const res=await fetch(req);
      if(res.ok)c.put(req,res.clone());
      return res;
    }catch(err){
      const hit=await c.match(req);
      if(hit)return hit;
      if(req.mode==='navigate'){const idx=await c.match('./index.html');if(idx)return idx;}
      return new Response('',{status:504});
    }
  })());
});
