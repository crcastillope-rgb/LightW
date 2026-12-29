/* Service worker de LightW: deja la app completa guardada para usarla sin internet, baja solo lo que cambió
   entre versiones y lleva la cuenta del descanso en las notificaciones. Lo genera build.mjs: no editar a mano. */
const V = 'lightw-__VERSION__', F = __FILES__, SC = self.registration.scope;
const key = p => new URL(p + '?h=' + F[p][0], SC).href;
async function store(c, p) {
  const k = key(p), old = await caches.match(k); if (old) return c.put(k, old);
  const r = await fetch(new Request(new URL(p, SC), { cache: 'reload' })); if (!r.ok) throw new Error(p); return c.put(k, r);
}
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(V), l = Object.keys(F); await Promise.all(l.filter(p => F[p][1]).map(p => store(c, p))); await Promise.all(l.filter(p => !F[p][1]).map(p => store(c, p).catch(() => {}))); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== V && k !== 'lightw-fotos-red') await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || !u.href.startsWith(SC)) return; const p = r.mode === 'navigate' ? 'index.html' : u.pathname.slice(new URL(SC).pathname.length); if (!F[p]) return;
  e.respondWith((async () => { const c = await caches.open(V), m = await c.match(key(p)); if (m) return m; const x = await fetch(r); if (x.ok && x.status === 200 && r.mode !== 'navigate') c.put(key(p), x.clone()); return x; })());
});
/* ---- descanso en las notificaciones ---- */
const N = { tag: 'rest', icon: 'icon-192.png', badge: 'badge-96.png' }; let R = null, G = 0, Q = Promise.resolve();
const q = f => { const p = Q.then(f); Q = p.catch(() => {}); return p.catch(() => -1); }, sleep = ms => new Promise(r => setTimeout(r, ms)), mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return ((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0'); };
const wins = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.filter(c => c.url.startsWith(SC))), shut = () => self.registration.getNotifications({ tag: 'rest' }).then(l => l.forEach(n => n.close()));
async function step(g) {
  if (g !== G || !R) return -1; const seen = (await wins()).some(c => c.visibilityState === 'visible'); if (g !== G || !R) return -1; const left = R.end - Date.now(), body = (R.tip ? R.tip + ' ' : '') + (R.nx ? 'Sigue: ' + R.nx : 'Toca para volver a la app');
  if (left <= 0) { R = null; if (seen || left < -6e4) await shut(); else await self.registration.showNotification('¡Terminó el descanso!', { ...N, body, renotify: true, vibrate: [300, 150, 300] }); return -1; }
  if (seen) await shut(); else await self.registration.showNotification('Descanso: ' + mmss(left), { ...N, body, silent: true }); const d = Math.round(left / 1000); return d > 0 ? left - (d - 0.5) * 1000 + 30 : left + 30;
}
async function loop(g) { for (;;) { const w = await q(() => step(g)); if (!(w >= 0)) return; await sleep(w); } }
self.addEventListener('message', e => { const d = e.data; if (d === 'skip') { self.skipWaiting(); return; } if (d && d.t === 'agua') { e.waitUntil(thirst(d)); return; } if (d && d.t === 'ruta') { e.waitUntil(lost(d)); return; } if (d && d.t === 'abierto') { e.waitUntil(left(d)); return; } if (!d || d.t !== 'rest') return; const g = ++G, end = +d.end || 0; R = end > Date.now() - 6e4 ? { end, nx: String(d.nx || '').slice(0, 120), tip: String(d.tip || '').slice(0, 60) } : null; e.waitUntil(R ? loop(g) : q(shut)); });
/* ---- ruta: el navegador deja de medir si la app no está a la vista ---- */
let T = 0;
async function lost(d) { const g = ++T; if (!d.text) { (await self.registration.getNotifications({ tag: 'ruta' })).forEach(n => n.close()); return; } await sleep(2500); if (g !== T || (await wins()).some(c => c.visibilityState === 'visible')) return; await self.registration.showNotification('Tu ruta no se está midiendo', { tag: 'ruta', icon: 'icon-192.png', badge: 'badge-96.png', body: String(d.text).slice(0, 90), vibrate: [250, 120, 250] }); }
/* ---- entreno abierto: hizo todas las series y salió sin terminarlo ---- */
let O = 0;
async function left(d) { const g = ++O; if (!d.text) { (await self.registration.getNotifications({ tag: 'abierto' })).forEach(n => n.close()); return; } await sleep(Math.min(+d.wait || 0, 12e4)); if (g !== O || (await wins()).some(c => c.visibilityState === 'visible')) return; await self.registration.showNotification('Te falta terminar el entreno', { tag: 'abierto', icon: 'icon-192.png', badge: 'badge-96.png', body: String(d.text).slice(0, 140) }); }
/* ---- agua ---- */
let W = 0;
async function thirst(d) {
  const g = ++W; if (!(d.at > 0)) return; const w = d.at - Date.now(); if (w > 0) await sleep(Math.min(w, 9e5)); if (g !== W || (await wins()).some(c => c.visibilityState === 'visible')) return;
  await self.registration.showNotification('Toma un vaso de agua', { tag: 'agua', icon: 'icon-192.png', badge: 'badge-96.png', body: String(d.text || '').slice(0, 80), data: { ml: +d.ml || 250 }, actions: [{ action: 'agua', title: 'Ya lo tomé' }] });
}
/* Anota el vaso sin abrir la app: escribe en el mismo lugar y avisa a las ventanas abiertas. */
async function drink(ml) {
  const q1 = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), db = await q1(indexedDB.open('lightw')); if (!db.objectStoreNames.contains('kv')) { db.close(); return; }
  const n = new Date(), z = x => String(x).padStart(2, '0'), k = n.getFullYear() + '-' + z(n.getMonth() + 1) + '-' + z(n.getDate()), t = db.transaction('kv', 'readwrite'), o = t.objectStore('kv'), a = (await q1(o.get('water'))) || {}, d = a[k] || { ml: 0 }; a[k] = { ml: d.ml + ml, l: [...(d.l || []), [n.getHours() * 60 + n.getMinutes(), ml]] }; o.put(a, 'water'); await new Promise(ok => { t.oncomplete = ok; t.onabort = ok; }); db.close(); if ('BroadcastChannel' in self) new BroadcastChannel('lightw').postMessage(1);
}
self.addEventListener('notificationclick', e => { e.notification.close(); if (e.action === 'agua') { e.waitUntil(drink((e.notification.data || {}).ml || 250)); return; } e.waitUntil((async () => { for (const c of await wins()) if (c.focus) try { return await c.focus(); } catch { /* sigue */ } if (self.clients.openWindow) return self.clients.openWindow(SC); })()); });
