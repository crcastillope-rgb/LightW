/** Los mapas llegan en cuadritos (teselas). Esto corre en un hilo aparte para no trabar la pantalla: los baja, los guarda en el teléfono, saca las curvas de nivel y las alturas, y descarga zonas para usar sin señal.
    Calles y senderos: OpenFreeMap (datos de OpenStreetMap). Relieve y foto satelital: Mapterhorn (Copernicus). Ninguno pide cuenta ni recibe datos del dueño: solo qué cuadrito se quiere ver. */
import { VectorTile } from '@mapbox/vector-tile';
import mlcontour from 'maplibre-contour';
import { PbfReader } from 'pbf';
import { CAP, cover, MAXZ, type Zone } from './zona';

const LIST = 'https://tiles.openfreemap.org/planet', URLS = { r: 'https://tiles.mapterhorn.com/', f: 'https://tiles.mapterhorn.com/imagery/' }, SEEN = 90e6;
interface Tile { b: ArrayBuffer; at: number; z?: string[] }

let db: Promise<IDBDatabase> | null = null;
const open = () => (db ||= new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('lightw-mapas', 1); r.onupgradeneeded = () => { r.result.createObjectStore('t'); r.result.createObjectStore('zonas'); r.result.createObjectStore('meta'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(e => { db = null; throw e; }));
const get = async <T>(st: string, k: string): Promise<T | undefined> => { try { const d = await open(); return await new Promise((ok, no) => { const r = d.transaction(st).objectStore(st).get(k); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } catch { return undefined; } };
const put = async (st: string, k: string, v: unknown) => { const d = await open(); await new Promise<void>((ok, no) => { const t = d.transaction(st, 'readwrite'); t.objectStore(st).put(v, k); t.oncomplete = () => ok(); t.onabort = () => no(t.error); }); };
const del = async (st: string, k: string) => { const d = await open(); await new Promise<void>(ok => { const t = d.transaction(st, 'readwrite'); t.objectStore(st).delete(k); t.oncomplete = t.onabort = () => ok(); }); };

/** La dirección de las calles cambia cada semana con los datos nuevos: se pregunta una vez al día y se recuerda. */
let tpl: Promise<string> | null = null;
const template = () => (tpl ||= (async () => { const m = await get<{ u: string; at: number }>('meta', 'calles'); if (m && Date.now() - m.at < 864e5) return m.u; try { const j = await (await fetch(LIST)).json(), u = String(j.tiles[0]); void put('meta', 'calles', { u, at: Date.now() }).catch(() => {}); return u; } catch (e) { if (m) return m.u; throw e; } })().catch(e => { tpl = null; throw e; }));
const url = async (k: 'o' | 'r' | 'f', z: number, x: number, y: number) => (k === 'o' ? (await template()).replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)) : `${URLS[k]}${z}/${x}/${y}.webp`);

class Http extends Error { constructor(public code: number) { super('http ' + code); } }
const hot = new Map<string, Promise<ArrayBuffer>>(); let fresh = 0, off = false;
/** Un cuadrito: del teléfono si ya está; si no, de internet, y queda guardado. `net: false` = solo lo guardado. */
async function tile(k: 'o' | 'r' | 'f', z: number, x: number, y: number, o: { net?: boolean; signal?: AbortSignal; zone?: string } = {}): Promise<ArrayBuffer> {
  const key = `${k}/${z}/${x}/${y}`, s = await get<Tile>('t', key); if (s) { if (o.zone && !s.z?.includes(o.zone)) await put('t', key, { ...s, z: [...(s.z || []), o.zone] }); if (k === 'o' && o.net !== false && Date.now() - s.at > 30 * 864e5) void renew(z, x, y, key); return s.b; } if (o.net === false) throw new Http(0); const now = hot.get(key); if (now && !o.zone) return now;
  const p = (async () => { const r = await fetch(await url(k, z, x, y), { signal: o.signal }); if (!r.ok) { if (r.status === 404 || r.status === 204) { if (k === 'o') return new ArrayBuffer(0); } throw new Http(r.status); } const b = await r.arrayBuffer(); off = false; await put('t', key, { b, at: Date.now(), ...(o.zone ? { z: [o.zone] } : {}) } satisfies Tile).catch(() => {}); if (!o.zone && (fresh += b.byteLength) > 12e6) { fresh = 0; void trim(); } return b; })(); hot.set(key, p); try { return await p; } catch (e) { if (!(e instanceof Http) && (e as Error).name !== 'AbortError') off = true; throw e; } finally { hot.delete(key); }
}
/** Los senderos cambian: lo que tiene más de un mes se muestra igual y se pide de nuevo para la próxima vez. */
const asked = new Set<string>(); async function renew(z: number, x: number, y: number, key: string) { if (asked.has(key)) return; asked.add(key); try { const r = await fetch(await url('o', z, x, y)); if (!r.ok) return; const b = await r.arrayBuffer(), s = await get<Tile>('t', key); await put('t', key, { ...s, b, at: Date.now() }); } catch { asked.delete(key); } }
/** Lo mirado se guarda hasta unos 90 MB: después se va lo más viejo. Las zonas que la persona guardó no se tocan. */
async function trim() { try { const d = await open(), l: { k: IDBValidKey; n: number; at: number }[] = []; let sum = 0; await new Promise<void>(ok => { const r = d.transaction('t').objectStore('t').openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(); const v = c.value as Tile; if (!v.z?.length) { l.push({ k: c.key, n: v.b.byteLength, at: v.at }); sum += v.b.byteLength; } c.continue(); }; r.onerror = () => ok(); }); if (sum < SEEN) return; l.sort((a, b) => a.at - b.at); const t = d.transaction('t', 'readwrite').objectStore('t'); for (const q of l) { if (sum < SEEN * 0.7) break; t.delete(q.k); sum -= q.n; } } catch { /* otro día */ } }

// ---- relieve: curvas de nivel y alturas ----
const dem = new mlcontour.LocalDemManager({ demUrlPattern: '{z}/{x}/{y}', cacheSize: 40, encoding: 'terrarium', maxzoom: MAXZ.r, minzoom: 0, sparse: false, timeoutMs: 20000, getTile: async (u: string, a: AbortController) => { const [z, x, y] = u.split('/').map(Number); return { data: new Blob([await tile('r', z, x, y, { signal: a.signal })]) }; } });
const LEVELS: [number, number[]][] = [[14, [20, 100]], [13, [50, 250]], [12, [100, 500]], [0, [200, 1000]]];
const curves = async (z: number, x: number, y: number, a: AbortController) => (await dem.fetchContourTile(z, x, y, { levels: LEVELS.find(l => z >= l[0])![1], overzoom: 1, extent: 4096, buffer: 1, contourLayer: 'c', elevationKey: 'h', levelKey: 'n' }, a)).arrayBuffer;
/** Altura sobre el mar de cada lugar, en metros; NaN si no está ese pedazo de relieve. */
async function heights(ll: Float64Array, useNet: boolean): Promise<Float32Array> {
  const n = ll.length / 2, out = new Float32Array(n).fill(NaN), z = MAXZ.r, W = 2 ** z, need = new Map<string, { w: number; h: number; data: Float32Array } | null>(), P: [number, number][] = [];
  for (let i = 0; i < n; i++) { const s = Math.min(0.9999, Math.max(-0.9999, Math.sin((ll[2 * i + 1] * Math.PI) / 180))); P.push([((ll[2 * i] + 180) / 360) * W, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * W]); }
  const load = async (k: string) => { if (need.has(k)) return; need.set(k, null); const [x, y] = k.split('/').map(Number); try { await tile('r', z, x, y, { net: useNet }); const t = await dem.fetchAndParseTile(z, x, y, new AbortController()); need.set(k, { w: t.width, h: t.height, data: t.data }); } catch { /* sin ese pedazo */ } }; for (const [x, y] of P) await load(`${Math.floor(x)}/${Math.floor(y)}`);
  P.forEach(([X, Y], i) => { const t = need.get(`${Math.floor(X)}/${Math.floor(Y)}`); if (!t) return; const u = (X - Math.floor(X)) * t.w - 0.5, v = (Y - Math.floor(Y)) * t.h - 0.5, x0 = Math.max(0, Math.min(t.w - 2, Math.floor(u))), y0 = Math.max(0, Math.min(t.h - 2, Math.floor(v))), a = Math.max(0, Math.min(1, u - x0)), b = Math.max(0, Math.min(1, v - y0)), g = (x: number, y: number) => t.data[y * t.w + x], q = (g(x0, y0) * (1 - a) + g(x0 + 1, y0) * a) * (1 - b) + (g(x0, y0 + 1) * (1 - a) + g(x0 + 1, y0 + 1) * a) * b; if (q > -500 && q < 9000) out[i] = q; }); return out;
}

// ---- nombres: cumbres por donde pasó y el lugar más cercano ----
const D = 111195, near = (a: number, b: number, c: number, d: number) => Math.hypot((c - a) * D, (d - b) * D * Math.cos((a * Math.PI) / 180));
async function names(ll: Float64Array, useNet: boolean): Promise<{ peaks: { name: string; h?: number }[]; place: string | null; ok: boolean }> {
  let ok = true; const miss = (e: unknown) => { if (!(e instanceof Http) || e.code === 0) ok = false; }, W = 2 ** 14, keys = new Map<string, number[]>(); for (let i = 0; i < ll.length / 2; i += 1) { const X = ((ll[2 * i] + 180) / 360) * W, s = Math.sin((ll[2 * i + 1] * Math.PI) / 180), Y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * W, k = `${Math.floor(X)}/${Math.floor(Y)}`; keys.set(k, [...(keys.get(k) || []), i]); } if (keys.size > 60) keys.clear();
  const peaks = new Map<string, { name: string; h?: number; at: number }>(); let place: { name: string; d: number } | null = null; const lat0 = ll[1], lon0 = ll[0];
  const read = async (z: number, x: number, y: number) => { const b = await tile('o', z, x, y, { net: useNet }); return b.byteLength ? new VectorTile(new PbfReader(new Uint8Array(b))) : null; }, spot = (z: number, x: number, y: number, e: number, g: { x: number; y: number }) => { const N = 2 ** z; return [(Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + g.y / e)) / N))) * 180) / Math.PI, ((x + g.x / e) / N) * 360 - 180]; };
  for (const [k, idx] of keys) { const [x, y] = k.split('/').map(Number); let t: VectorTile | null = null; try { t = await read(14, x, y); } catch (e) { miss(e); continue; } const L = t?.layers.mountain_peak; if (L) for (let i = 0; i < L.length; i++) { const f = L.feature(i), n = f.properties['name:es'] || f.properties.name; if (!n || f.properties.class === 'cliff') continue; const [a, o] = spot(14, x, y, L.extent, f.loadGeometry()[0][0]), j = idx.find(q => near(a, o, ll[2 * q + 1], ll[2 * q]) < 90); if (j != null) peaks.set(String(n), { name: String(n), at: j, ...(+(f.properties.ele || 0) > 0 ? { h: Math.round(+f.properties.ele!) } : {}) }); } }
  for (const z of [14, 12, 10]) { if (place && z < 12) break; const N = 2 ** z, X = Math.floor(((lon0 + 180) / 360) * N), s = Math.sin((lat0 * Math.PI) / 180), Y = Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N); try { const L = (await read(z, X, Y))?.layers.place; if (L) for (let i = 0; i < L.length; i++) { const f = L.feature(i), c = String(f.properties.class), n = f.properties['name:es'] || f.properties.name, w = { city: 0.35, town: 0.5, village: 0.8, suburb: 1, hamlet: 1.2, neighbourhood: 1.6, isolated_dwelling: 3 }[c]; if (!n || !w) continue; const [a, o] = spot(z, X, Y, L.extent, f.loadGeometry()[0][0]), d = near(lat0, lon0, a, o) * w; if (d < 9000 && (!place || d < place.d)) place = { name: String(n), d }; } } catch (e) { miss(e); } }
  return { peaks: [...peaks.values()].sort((a, b) => a.at - b.at).map(({ name, h }) => ({ name, ...(h ? { h } : {}) })), place: (place as { name: string } | null)?.name || null, ok };
}

// ---- zonas para usar sin señal ----
const stop = new Map<string, AbortController>();
async function saveZone(q: { id: string; name: string; box: Zone['box']; photo?: boolean }, say: (m: object) => void): Promise<Zone> {
  const l = cover(q.box, q.photo), a = new AbortController(); if (l.filter(t => t[0] === 'o').length > CAP.tiles) throw new Error('grande'); stop.set(q.id, a); let done = 0, bytes = 0, streets = 0, fail = 0, part = false, i = 0;
  const one = async () => { while (i < l.length && !a.signal.aborted) { const [k, z, x, y] = l[i++]; if (k === 'o' && streets > CAP.bytes) { part = true; done++; continue; } try { const b = await tile(k, z, x, y, { zone: q.id, signal: a.signal }); bytes += b.byteLength; if (k === 'o') streets += b.byteLength; } catch (e) { if (a.signal.aborted) return; if (!(e instanceof Http) || (e.code !== 404 && e.code !== 204)) { if (++fail > 12) throw new Error('red'); part = true; } } if (++done % 4 === 0 || done === l.length) say({ done, all: l.length, bytes }); } };
  try { await Promise.all([one(), one(), one(), one()]); if (a.signal.aborted) throw new Error('parar'); const z: Zone = { id: q.id, name: q.name, box: q.box, at: Date.now(), n: l.length, bytes, ...(q.photo ? { photo: true } : {}), ...(part ? { part: true } : {}) }; await put('zonas', q.id, z); return z; } catch (e) { a.abort(); await dropZone(q.id); throw e; } finally { stop.delete(q.id); }
}
async function dropZone(id: string) { try { const d = await open(), t = d.transaction('t', 'readwrite'), s = t.objectStore('t'), r = s.openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return; const v = c.value as Tile; if (v.z?.includes(id)) { const z = v.z.filter(q => q !== id); if (z.length) c.update({ ...v, z }); else c.delete(); } c.continue(); }; await new Promise<void>(ok => { t.oncomplete = t.onabort = () => ok(); }); await del('zonas', id); } catch { /* ya no estaba */ } }
const zones = async (): Promise<Zone[]> => { const d = await open(); return new Promise((ok, no) => { const r = d.transaction('zonas').objectStore('zonas').getAll(); r.onsuccess = () => ok((r.result as Zone[]).sort((a, b) => b.at - a.at)); r.onerror = () => no(r.error); }); };

// ---- conversación con la app ----
if (typeof document === 'undefined' && 'onmessage' in globalThis) {
  const going = new Map<number, AbortController>(), self_ = globalThis as unknown as { onmessage: (e: MessageEvent) => void; postMessage(m: unknown, t?: Transferable[]): void };
  self_.onmessage = async e => {
    const m = e.data as { id: number; t: string; [k: string]: any }; if (m.t === 'abort') { going.get(m.id)?.abort(); return; } if (m.t === 'stop') { stop.get(m.zone)?.abort(); return; } const a = new AbortController(); going.set(m.id, a);
    try { let r: any, tr: Transferable[] = []; if (m.t === 'tile') { r = m.k === 'c' ? await curves(m.z, m.x, m.y, a) : await tile(m.k, m.z, m.x, m.y, { signal: a.signal }); r = r.slice(0); tr = [r]; } else if (m.t === 'heights') { r = await heights(m.ll, m.net); tr = [r.buffer]; } else if (m.t === 'names') r = await names(m.ll, m.net); else if (m.t === 'zones') r = await zones(); else if (m.t === 'save') r = await saveZone(m.zone, p => self_.postMessage({ id: m.id, p })); else if (m.t === 'drop') r = await dropZone(m.zone); else if (m.t === 'rename') { const z = await get<Zone>('zonas', m.zone); if (z) await put('zonas', m.zone, { ...z, name: m.name }); } self_.postMessage({ id: m.id, ok: true, r }, tr); }
    catch (x) { self_.postMessage({ id: m.id, ok: false, e: (x as Error)?.message || String(x), code: x instanceof Http ? x.code : undefined, off }); } finally { going.delete(m.id); }
  };
}
