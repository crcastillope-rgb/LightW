/** El mapa 3D. Va en su propio archivo (app/mapa.js) y se carga solo cuando se abre uno. Los cuadritos los pide a teselas.ts, que los guarda en el teléfono. */
import { addProtocol, clearPrewarmedResources, LngLatBounds, Map as Gl, Marker, prewarm, setWorkerUrl, type GeoJSONSource, type LngLatLike } from 'maplibre-gl';
import { bearing, meters, move, segments, type Pt } from './calc';
import { PAL, PINS, style, type Look } from './estilo';
import type { Kind } from './zona';

export type LL = { lat: number; lon: number };
export interface Opts { base: string; tile: (k: Kind, z: number, x: number, y: number, s?: AbortSignal) => Promise<ArrayBuffer>; look: Look; at?: LL; zoom?: number; deep?: boolean; /** sin gestos: es una foto */ still?: boolean; calm?: boolean; /** puntos de imagen por punto de pantalla */ ratio?: number; onMove?: () => void; onLook?: (ok: boolean) => void }
const ll = (p: LL): [number, number] => [p.lon, p.lat], fc = (features: any[]) => ({ type: 'FeatureCollection', features }) as any, ls = (l: LL[]) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: l.map(ll) } });
let tileOf: Opts['tile'], ready = false, pics = 0, open = 0, warm = false, cold = 0 as unknown as ReturnType<typeof setTimeout>;
/** Los hilos del mapa se guardan un rato al cerrarlo: así la foto del resumen y el recorrido en 3D abren al tiro. */
function setup(o: Opts) { tileOf = o.tile; clearTimeout(cold); open++; if (ready) { if (!warm) { prewarm(); warm = true; } return; } ready = true; setWorkerUrl(o.base + 'mapa-gl.js'); addProtocol('lw', async (q, a) => { const [k, z, x, y] = q.url.replace('lw://', '').split('/'); const data = await tileOf(k as Kind, +z, +x, +y, a.signal); if (k === 'f') pics++; return { data }; }); prewarm(); warm = true; }
const rest = () => { if (--open < 1) cold = setTimeout(() => { if (open < 1 && warm) { clearPrewarmedResources(); warm = false; } }, 9e4); };
/** Diferencia más corta entre dos rumbos. */
const turn = (a: number, b: number) => ((b - a + 540) % 360) - 180;

export function createMap(el: HTMLElement, o: Opts) {
  setup(o); pics = 0; let noPic = 0, look = o.look, deep = !!o.deep, dead = false, follow: 'no' | 'norte' | 'rumbo' = 'no', me: LL | null = null, brg = 0, hands = 0, /** acercamiento e inclinación pedidos, hasta que la cámara llegue */ aim: { zoom?: number; pitch?: number; bearing?: number } | null = null; const data: Record<string, any> = {};
  const map = new Gl({ container: el, style: style(look), center: o.at ? ll(o.at) : [-71.5, -36.8], zoom: o.zoom ?? 13, pitch: deep && (o.zoom ?? 13) > 8 ? 58 : 0, maxPitch: 80, minZoom: 3, maxZoom: 18.5, attributionControl: false, pixelRatio: o.ratio || Math.min(2, devicePixelRatio || 1), fadeDuration: o.calm ? 0 : 180, interactive: !o.still, dragRotate: true, touchPitch: true, canvasContextAttributes: { antialias: false, powerPreference: 'low-power' }, refreshExpiredTiles: false, maxTileCacheSize: 60 });
  map.keyboard.disable(); map.on('error', e => { const m = String((e as any).error?.message || ''); if (!/http|abort|Failed|fetch|mapas/i.test(m)) console.warn('mapa', m); if ((e as any).sourceId === 'f' && !/abort/i.test(m) && !pics && ++noPic === 3) o.onLook?.(false); });
  const icons = () => { for (const [k, d] of Object.entries(PINS)) { if (map.hasImage(k)) continue; const c = document.createElement('canvas'), s = 64; c.width = c.height = s; const g = c.getContext('2d')!, p = PAL[look], P = new Path2D(d); g.scale(s / 28, s / 28); g.translate(2, 2); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = p.halo; g.stroke(P); g.fillStyle = k === 'cumbre' ? p.peak : k === 'gota' ? p.blue : p.text; g.fill(P, 'evenodd'); map.addImage(k, g.getImageData(0, 0, s, s), { pixelRatio: 2 }); } };
  map.setMissingStyleImageResolver(async id => { icons(); if (!map.hasImage(id)) map.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) }); });
  const fresh = () => { icons(); for (const k in data) (map.getSource(k) as GeoJSONSource | undefined)?.setData(data[k]); relief(); }, relief = () => map.setTerrain(deep ? { source: 'r', exaggeration: 1.15 } : null), up = new Promise<void>(ok => map.once('load', () => { fresh(); ok(); }));
  const set = (k: string, v: any) => { data[k] = v; if (map.isStyleLoaded() || map.getSource(k)) (map.getSource(k) as GeoJSONSource | undefined)?.setData(v); };
  // el dedo manda: si corres el mapa, deja de seguirte hasta que lo pidas; con dos dedos (acercar, girar, inclinar) te sigue igual y respeta cómo lo dejaste
  const box = map.getCanvasContainer(), touch = (e: TouchEvent) => { hands = e.touches.length; if (hands > 1) aim = null; }; for (const t of ['touchstart', 'touchend', 'touchcancel'] as const) box.addEventListener(t, touch, { passive: true }); map.on('dragstart', (e: any) => { if (e.originalEvent && follow !== 'no' && hands < 2) { follow = 'no'; aim = null; o.onMove?.(); } }); map.on('moveend', () => { if (aim && Math.abs(map.getZoom() - (aim.zoom ?? map.getZoom())) < 0.02 && Math.abs(map.getPitch() - (aim.pitch ?? map.getPitch())) < 0.6) aim = null; });

  const dot = document.createElement('div'); dot.className = 'mpa-yo'; dot.innerHTML = '<svg viewBox="-20 -20 40 40" width="40" height="40"><path d="M0-18L7.7-4.5A8.9 8.9 0 1 1-7.7-4.5z"/><circle r="8.9"/></svg>'; const mk = new Marker({ element: dot, rotationAlignment: 'map', pitchAlignment: 'viewport', opacityWhenCovered: '0.55' }); let shown = false;
  const pins: Marker[] = [], flag = (p: LL, c: string, t: string) => { const e = document.createElement('div'); e.className = 'mpa-pin ' + c; e.textContent = t; const m = new Marker({ element: e, anchor: 'center', opacityWhenCovered: '0.4' }).setLngLat(ll(p)).addTo(map); pins.push(m); return m; };
  const cam = (ms = 900) => { if (!me || follow === 'no' || hands) return; map.easeTo({ center: ll(me), ...aim, ...(follow === 'rumbo' ? { bearing: brg } : {}), duration: o.calm ? 0 : aim ? 700 : ms, ...(aim ? {} : { easing: (t: number) => t }), essential: true }); };

  let pose = { bearing: 0, raf: 0 };
  const api = {
    map, up, get look() { return look; }, get deep() { return deep; }, get follow() { return follow; },
    /** Tu posición, con su margen de error y hacia dónde vas. */
    me(p: (LL & { acc?: number; brg?: number | null }) | null, ms = 950) { if (!p) { mk.remove(); shown = false; me = null; set('yo', fc([])); return; } me = p; if (p.brg != null) { brg = p.brg; mk.setRotation(p.brg); } dot.classList.toggle('va', p.brg != null); mk.setLngLat(ll(p)); if (!shown) { mk.addTo(map); shown = true; } const r = Math.min(120, p.acc || 0); set('yo', fc(r > 7 ? [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [Array.from({ length: 37 }, (_, i) => ll(move(p, i * 10, r)))] } }] : [])); cam(ms); },
    /** El trazo medido. */
    trace(pts: Pt[]) { const s = segments(pts); set('traza', fc(s.solid.map(ls))); set('hueco', fc(s.dashed.map(ls))); },
    /** La ruta que se sigue; `done` = metros ya hechos. */
    guide(l: LL[], done = 0) { if (l.length < 2) { set('guia', fc([])); set('hecho', fc([])); return; } let m = 0, i = 1; const a: LL[] = [l[0]]; for (; i < l.length && m < done; i++) { m += meters(l[i - 1], l[i]); a.push(l[i]); } set('guia', fc([ls(l)])); set('hecho', fc(a.length > 1 && done > 0 ? [ls(a)] : [])); },
    ends(a: LL | null, b: LL | null) { while (pins.length) pins.pop()!.remove(); if (a) flag(a, 'ini', ''); if (b) flag(b, 'fin', ''); }, flag, clearFlags() { while (pins.length) pins.pop()!.remove(); },
    /** Partida y llegada dibujadas en el mapa mismo, para que salgan en la foto. */
    dots(a: LL, b: LL) { const f = (p: LL, k: string) => ({ type: 'Feature', properties: { k }, geometry: { type: 'Point', coordinates: ll(p) } }); if (!map.getSource('puntas')) { map.addSource('puntas', { type: 'geojson', data: fc([]) }); map.addLayer({ id: 'puntas', type: 'circle', source: 'puntas', paint: { 'circle-radius': 6.5, 'circle-color': ['match', ['get', 'k'], 'b', '#ff3f55', '#ffffff'], 'circle-stroke-width': 3.5, 'circle-stroke-color': ['match', ['get', 'k'], 'b', '#ffffff', '#1a0a16'] } }); } (map.getSource('puntas') as GeoJSONSource).setData(fc([f(a, 'a'), f(b, 'b')])); },
    /** ¿Alcanzó a llegar algo del mapa? Sin internet ni zona guardada, no. */
    painted: async () => map.querySourceFeatures('o', { sourceLayer: 'transportation' }).length + map.querySourceFeatures('o', { sourceLayer: 'landcover' }).length + map.querySourceFeatures('o', { sourceLayer: 'water' }).length > 0,
    /** Que la cámara te siga: mirando al norte o hacia donde vas. */
    track(m: 'no' | 'norte' | 'rumbo', zoom?: number) { follow = m; if (m === 'no') return; aim = { zoom: zoom ?? Math.max(15, map.getZoom()), pitch: deep ? 60 : 0, bearing: 0 }; cam(); },
    to3d(v: boolean) { deep = v; relief(); const to = { pitch: v ? 60 : 0, ...(v ? {} : { bearing: 0 }) }; if (follow !== 'no' && me) { aim = { ...aim, ...to }; cam(); } else map.easeTo({ ...to, duration: o.calm ? 0 : 700, essential: true }); },
    async dress(l: Look) { if (l === look) return; look = l; for (const k in PINS) if (map.hasImage(k)) map.removeImage(k); map.setStyle(style(l), { diff: false }); await new Promise<void>(ok => map.once('style.load', () => { fresh(); ok(); })); },
    /** Muestra entero un recorrido. */
    fit(l: LL[], pad: number | { top: number; bottom: number; left: number; right: number } = 40, ms = 0, more: { pitch?: number; bearing?: number } = {}) {
      if (!l.length) return; follow = 'no'; aim = null; const P = typeof pad === 'number' ? { top: pad, bottom: pad, left: pad, right: pad } : pad, now = () => ({ center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() }), was = now(), b = new LngLatBounds(ll(l[0]), ll(l[0])); for (const p of l) b.extend(ll(p)); map.fitBounds(b, { padding: P, duration: 0, maxZoom: 16.5, pitch: deep ? 50 : 0, ...more });
      // con el mapa inclinado, lo que está cerca se agranda: se mide en la pantalla y se corrige
      if (map.getPitch() > 5) { const n = Math.max(1, Math.floor(l.length / 160)), Q = l.filter((_, i) => i % n === 0 || i === l.length - 1), w = Math.max(60, el.clientWidth - P.left - P.right), h = Math.max(60, el.clientHeight - P.top - P.bottom); for (let i = 0; i < 5; i++) { const q = Q.map(p => map.project(ll(p))), X = q.map(p => p.x), Y = q.map(p => p.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), k = Math.max((x1 - x0) / w, (y1 - y0) / h, 0.02); if (![x0, x1, y0, y1].every(Number.isFinite)) break; map.jumpTo({ center: map.unproject([(x0 + x1 + P.right - P.left) / 2, (y0 + y1 + P.bottom - P.top) / 2]), zoom: Math.min(16.5, map.getZoom() - Math.log2(k) * 0.9) }); } }
      if (ms && !o.calm) { const to = now(); map.jumpTo(was); map.easeTo({ ...to, duration: ms, essential: true }); }
    },
    go(p: LL, zoom?: number, ms = 600) { follow = 'no'; aim = null; map.easeTo({ center: ll(p), ...(zoom ? { zoom } : {}), duration: o.calm ? 0 : ms, essential: true }); },
    box(): [number, number, number, number] { const b = map.getBounds(); return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]; }, center(): LL { const c = map.getCenter(); return { lat: c.lat, lon: c.lng }; },
    /** Lugar bajo un punto de la pantalla. */
    under(x: number, y: number): LL { const c = map.unproject([x, y]); return { lat: c.lat, lon: c.lng }; },
    /** Dónde poner la cámara para mirar el tramo que va en `d` metros. */
    look_(l: Pt[], d: number, k = 0) { const p = near(l, d), a = near(l, d - 60), b = near(l, d + 220), t = meters(a, b) > 8 ? bearing(a, b) : pose.bearing; pose.bearing += turn(pose.bearing, t) * (k || 1); return { center: ll(p) as LngLatLike, bearing: pose.bearing }; },
    /** Sobrevuela la ruta. `on` avisa por dónde va (0 a 1). Devuelve cómo pararlo y cómo saltar. */
    fly(l: Pt[], o2: { ms: number; from?: number; on: (k: number, p: Pt) => void; end?: () => void; zoom?: number }) {
      follow = 'no'; aim = null; const T = l[l.length - 1].d, zoom = o2.zoom ?? Math.max(13.2, Math.min(15.8, 16.6 - Math.log2(Math.max(1, T / 1500)))); let k = o2.from || 0, last = 0, on = true; cancelAnimationFrame(pose.raf); const c0 = near(l, k * T), c1 = near(l, k * T + 260); pose.bearing = bearing(c0, c1);
      const draw = (q: number, w: number) => { const v = api.look_(l, q * T, w); map.jumpTo({ ...v, pitch: 66, zoom }); o2.on(q, near(l, q * T)); }, step = (t: number) => { if (!on || dead) return; const dt = last ? Math.min(80, t - last) : 0; last = t; k = Math.min(1, k + dt / o2.ms); draw(k, Math.min(1, dt / 900)); if (k >= 1) { on = false; o2.end?.(); return; } pose.raf = requestAnimationFrame(step); };
      map.flyTo({ center: ll(c0), bearing: pose.bearing, pitch: 66, zoom, duration: 1300, essential: true }); map.once('moveend', () => { if (on) pose.raf = requestAnimationFrame(step); }); return { stop() { on = false; cancelAnimationFrame(pose.raf); map.stop(); }, seek(q: number) { k = q; draw(q, 1); }, at: () => k };
    },
    /** Foto del mapa tal como está. */
    async photo(type = 'image/jpeg', q = 0.86): Promise<Blob | null> { await up; if (!map.loaded()) await Promise.race([new Promise(ok => map.once('idle', ok)), new Promise(ok => setTimeout(ok, 7000))]); if (dead) return null; return new Promise(ok => { map.once('render', () => map.getCanvas().toBlob(b => ok(b), type, q)); map.triggerRepaint(); }); },
    idle: (ms = 7000) => Promise.race([new Promise<void>(ok => (map.loaded() ? ok() : map.once('idle', () => ok()))), new Promise<void>(ok => setTimeout(ok, ms))]),
    size() { map.resize(); }, destroy() { if (dead) return; dead = true; cancelAnimationFrame(pose.raf); map.remove(); rest(); },
  };
  return api;
}
/** Punto a `d` metros, entre los medidos. */
function near(l: Pt[], d: number): Pt { let a = 0, b = l.length - 1; if (d <= l[0].d) return l[0]; if (d >= l[b].d) return l[b]; while (b - a > 1) { const m = (a + b) >> 1; if (l[m].d <= d) a = m; else b = m; } const p = l[a], q = l[b], u = q.d > p.d ? (d - p.d) / (q.d - p.d) : 0; return { t: p.t + (q.t - p.t) * u, lat: p.lat + (q.lat - p.lat) * u, lon: p.lon + (q.lon - p.lon) * u, d, ...(p.h != null && q.h != null ? { h: p.h + (q.h - p.h) * u } : {}) }; }
export type Api = ReturnType<typeof createMap>;
