/** Puente con el hilo de los mapas (teselas.ts). Parte recién cuando alguien abre un mapa o mide una ruta. */
import { signal } from '@preact/signals';
import { inClaude } from '../ui/device';
import { asset } from '../ui/pic';
import type { Kind, Zone } from './zona';
export type { Kind, Zone };

let w: Worker | null = null, seq = 1; const wait = new Map<number, { ok: (r: any) => void; no: (e: Error) => void; say?: (p: any) => void }>();
/** Sin conexión con el servidor de mapas: se usa lo guardado. */
export const offline = signal(false);
function worker(): Worker {
  if (w) return w; w = new Worker(asset('mapa-datos.js'), { type: 'module' }); w.onmessage = e => { const m = e.data, q = wait.get(m.id); if (!q) return; if (m.p) { q.say?.(m.p); return; } wait.delete(m.id); if (m.ok) { q.ok(m.r); return; } if (m.off != null) offline.value = !!m.off; const x = new Error(m.e) as Error & { code?: number }; x.code = m.code; if (/abort/i.test(m.e)) x.name = 'AbortError'; q.no(x); };
  w.onerror = e => { console.error('mapas', e.message); for (const q of wait.values()) q.no(new Error('mapas')); wait.clear(); w?.terminate(); w = null; }; return w;
}
function ask<T>(m: object, o: { t?: Transferable[]; signal?: AbortSignal; say?: (p: any) => void } = {}): Promise<T> { if (inClaude) return Promise.reject(new Error('mapas')); /* ahí no van incluidos */ const id = seq++; return new Promise((ok, no) => { try { const k = worker(); wait.set(id, { ok, no, say: o.say }); o.signal?.addEventListener('abort', () => { if (!wait.has(id)) return; k.postMessage({ id, t: 'abort' }); }); k.postMessage({ ...m, id }, o.t || []); } catch (e) { no(e as Error); } }); }

export const tile = (k: Kind, z: number, x: number, y: number, signal?: AbortSignal) => ask<ArrayBuffer>({ t: 'tile', k, z, x, y }, { signal }).then(r => { offline.value = false; return r; });
const flat = (l: { lat: number; lon: number }[]) => { const a = new Float64Array(l.length * 2); l.forEach((p, i) => { a[2 * i] = p.lon; a[2 * i + 1] = p.lat; }); return a; };
/** Alturas del relieve para cada lugar (undefined donde no hay). `net: false` = solo con lo guardado en el teléfono. */
export async function heights(l: { lat: number; lon: number }[], net = true, ms = 12000): Promise<(number | undefined)[]> { if (!l.length) return []; try { const ll = flat(l), r = await Promise.race([ask<Float32Array>({ t: 'heights', ll, net }, { t: [ll.buffer] }), new Promise<null>(ok => setTimeout(() => ok(null), ms))]); return r ? Array.from(r, x => (Number.isNaN(x) ? undefined : Math.round(x * 10) / 10)) : l.map(() => undefined); } catch { return l.map(() => undefined); } }
/** Cumbres que tocó la ruta y el lugar conocido más cercano a la partida. `ok` = se alcanzó a mirar todo; si no, vale la pena preguntar de nuevo con internet. */
export async function names(l: { lat: number; lon: number }[], net = true, ms = 9000): Promise<{ peaks: { name: string; h?: number }[]; place: string | null; ok: boolean }> { const none = { peaks: [], place: null, ok: false }; if (!l.length) return none; try { const ll = flat(l); return (await Promise.race([ask<typeof none>({ t: 'names', ll, net }, { t: [ll.buffer] }), new Promise<null>(ok => setTimeout(() => ok(null), ms))])) || none; } catch { return none; } }

// ---- zonas guardadas ----
export const zones = signal<Zone[] | null>(null), saving = signal<{ id: string; name: string; done: number; all: number; bytes: number } | null>(null);
export async function loadZones() { try { zones.value = await ask<Zone[]>({ t: 'zones' }); } catch { zones.value ||= []; } }
export async function saveZone(q: { id: string; name: string; box: Zone['box']; photo?: boolean }): Promise<Zone> { saving.value = { id: q.id, name: q.name, done: 0, all: 0, bytes: 0 }; try { const z = await ask<Zone>({ t: 'save', zone: q }, { say: p => { saving.value = { id: q.id, name: q.name, ...p }; } }); await loadZones(); return z; } finally { saving.value = null; } }
export const stopZone = (id: string) => { w?.postMessage({ id: 0, t: 'stop', zone: id }); };
export async function dropZone(id: string) { zones.value = (zones.peek() || []).filter(z => z.id !== id); await ask({ t: 'drop', zone: id }); }
export async function renameZone(id: string, name: string) { zones.value = (zones.peek() || []).map(z => (z.id === id ? { ...z, name } : z)); await ask({ t: 'rename', zone: id, name }); }
/** ¿Hay una zona guardada que cubra este lugar? */
export const covered = (p: { lat: number; lon: number }) => (zones.value || []).find(z => p.lon >= z.box[0] && p.lon <= z.box[2] && p.lat >= z.box[1] && p.lat <= z.box[3]);
