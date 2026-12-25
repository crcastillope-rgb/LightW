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
  if (g !== G || !R) return -1; const seen = (await wins()).some(c => c.visibilityState === 'visible'); if (g !== G || !R) return -1; const left = R.end - Date.now(), body = R.nx ? 'Sigue: ' + R.nx : 'Toca para volver a la app';
  if (left <= 0) { R = null; if (seen || left < -6e4) await shut(); else await self.registration.showNotification('¡Terminó el descanso!', { ...N, body, renotify: true, vibrate: [300, 150, 300] }); return -1; }
  if (seen) await shut(); else await self.registration.showNotification('Descanso: ' + mmss(left), { ...N, body, silent: true }); const d = Math.round(left / 1000); return d > 0 ? left - (d - 0.5) * 1000 + 30 : left + 30;
}
async function loop(g) { for (;;) { const w = await q(() => step(g)); if (!(w >= 0)) return; await sleep(w); } }
self.addEventListener('message', e => { const d = e.data; if (d === 'skip') { self.skipWaiting(); return; } if (!d || d.t !== 'rest') return; const g = ++G, end = +d.end || 0; R = end > Date.now() - 6e4 ? { end, nx: String(d.nx || '').slice(0, 120) } : null; e.waitUntil(R ? loop(g) : q(shut)); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => { for (const c of await wins()) if (c.focus) try { return await c.focus(); } catch { /* sigue */ } if (self.clients.openWindow) return self.clients.openWindow(SC); })()); });
