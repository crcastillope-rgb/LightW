"""Arma LightW a partir de src/ y deja en la raíz lo que publica GitHub Pages.
  python3 build.py            → index.html, sw.js, manifest.webmanifest y copias del 3D en la raíz
  python3 build.py artefacto  → además artefacto.html (versión para un artefacto de Claude; no se sube)
No edites a mano los archivos de la raíz: se pisan en cada build."""
import json,os,re,shutil,sys
VER='1.5.0'  # súbela en cada cambio que se note: el caché del teléfono lleva este número
os.chdir(os.path.dirname(os.path.abspath(__file__)))
rd=lambda p:open(p,encoding='utf-8').read()
def wr(p,s):
    with open(p,'w',encoding='utf-8') as f:f.write(s)
src=rd('src/index.src.html')
rig=rd('src/rig.js'); app=rd('src/app.js')
for name,code in (('rig',rig),('app',app)):
    assert '</script' not in code.lower(), name+' contains </script'
    assert '<!--' not in code, name+' contains <!--'
body=src.replace('/*RIG*/',rig).replace('/*APP*/',app)
# versión web instalable (la que publica GitHub Pages)
head=('<link rel="manifest" href="manifest.webmanifest">\n'
 '<meta name="theme-color" content="#140d1b">\n'
 '<link rel="icon" href="favicon-32.png" type="image/png" sizes="32x32">\n'
 '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n'
 '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="LightW">\n'
 "<script>window.APPV='"+VER+"'</script>\n")
web=re.sub(r'<meta name="claude:search"[^>]*>\n','',body).replace('<!--WEBHEAD-->\n',head)
wr('index.html',web)
man={"id":"./","name":"LightW","short_name":"LightW","description":"Tu registro de gimnasio: rutinas sin límite, series, progreso y un modelo 3D de cada ejercicio.","lang":"es","start_url":"./","scope":"./","display":"standalone","background_color":"#140d1b","theme_color":"#140d1b",
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}
wr('manifest.webmanifest',json.dumps(man,ensure_ascii=False,indent=1))
sw=r"""const V='mis-rutinas-__VER__',RT='mis-rutinas-extra';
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
""".replace('__VER__',VER)
wr('sw.js',sw)
# modelo 3D: se copia junto a la app
for f in ('m3d.js','three.module.min.js','body.js'):
    shutil.copyfile('src/'+f,f)
if 'artefacto' in sys.argv[1:]:
    wr('artefacto.html',body.replace('<!--WEBHEAD-->\n',''))
print('LightW',VER,'listo:',len(web)//1024,'KB')
