const V='mis-rutinas-1.5.0',RT='mis-rutinas-extra';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','favicon-32.png'],OPT=['badge-96.png','m3d.js','three.module.min.js','body.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'}))).then(()=>Promise.all(OPT.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{}))))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==RT).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin){e.respondWith((async()=>{const c=await caches.open(V);let m=await c.match(r,{ignoreSearch:true});if(!m&&r.mode==='navigate')m=await c.match('index.html');return m||fetch(r).then(x=>{if(x&&x.ok&&/\.js$/.test(u.pathname))c.put(r,x.clone());return x})})());return}
  if(/^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)$/.test(u.hostname))e.respondWith((async()=>{const c=await caches.open(RT),m=await c.match(r),n=fetch(r).then(x=>{if(x&&(x.ok||x.type==='opaque'))c.put(r,x.clone());return x}).catch(()=>m);return m||n})());
});
/* Descanso en las notificaciones: la app avisa cuándo termina el descanso y aquí se lleva la cuenta,
   aunque la app quede en segundo plano o con la pantalla bloqueada. */
const SC=self.registration.scope,NO={tag:'rest',icon:'icon-192.png',badge:'badge-96.png',data:{u:SC}};
let RS=null,G=0,Q=Promise.resolve();
const q=f=>{const p=Q.then(f);Q=p.catch(()=>{});return p.catch(()=>-1)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const mmss=ms=>{const s=Math.max(0,Math.round(ms/1000));return(s/60|0)+':'+String(s%60).padStart(2,'0')};
const wins=()=>self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.filter(c=>c.url.startsWith(SC)));
const shut=()=>self.registration.getNotifications({tag:'rest'}).then(l=>l.forEach(n=>n.close()));
async function step(g){if(g!==G||!RS)return -1;
  const seen=(await wins()).some(c=>c.visibilityState==='visible');if(g!==G||!RS)return -1;
  const left=RS.end-Date.now(),body=RS.nx?'Sigue: '+RS.nx:'Toca para volver a la app';
  if(left<=0){RS=null;if(seen||left<-6e4)await shut();else await self.registration.showNotification('¡Terminó el descanso!',{...NO,body,renotify:true,vibrate:[300,150,300]});return -1}
  if(seen)await shut();else await self.registration.showNotification('Descanso: '+mmss(left),{...NO,body,silent:true});
  const d=Math.round(left/1000);return d>0?left-(d-.5)*1000+30:left+30}
async function loop(g){for(;;){const w=await q(()=>step(g));if(!(w>=0))return;await sleep(w)}}
self.addEventListener('message',e=>{const d=e.data;if(d==='skip'){self.skipWaiting();return}
  if(!d||d.t!=='rest')return;const g=++G,end=+d.end||0;
  RS=end>Date.now()-6e4?{end,nx:String(d.nx||'').slice(0,120)}:null;
  e.waitUntil(RS?loop(g):q(shut))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{for(const c of await wins())if(c.focus)try{return await c.focus()}catch(x){}if(self.clients.openWindow)return self.clients.openWindow(SC)})())});
