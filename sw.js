const C='suivi-cours-v4',F=['./','index.html','config.js','manifest.webmanifest','icon-192.png','icon-512.png'];
const FONT_HOSTS=['fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});
/* app : réseau d'abord (3 s max), sinon la copie gardée en mémoire */
function netFirst(req){
  return new Promise(res=>{
    let done=false;
    const serve=r=>{if(!done){done=true;res(r)}};
    const fromCache=()=>caches.match(req,{ignoreSearch:true}).then(m=>m||(req.mode==='navigate'?caches.match('./'):null));
    const t=setTimeout(()=>fromCache().then(m=>{if(m)serve(m)}),3000);
    fetch(req).then(r=>{
      clearTimeout(t);serve(r);
      if(r.ok&&!new URL(req.url).search){const c=r.clone();caches.open(C).then(x=>x.put(req,c))}
    }).catch(()=>{clearTimeout(t);fromCache().then(m=>serve(m||Response.error()))});
  });
}
/* polices : copie gardée d'abord, mise à jour en arrière-plan */
function fontFirst(req){
  return caches.open(C).then(c=>c.match(req).then(m=>{
    const n=fetch(req).then(r=>{if(r.ok)c.put(req,r.clone());return r}).catch(()=>m);
    return m||n;
  }));
}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(u.origin===location.origin)e.respondWith(netFirst(req));
  else if(FONT_HOSTS.includes(u.hostname))e.respondWith(fontFirst(req));
});
