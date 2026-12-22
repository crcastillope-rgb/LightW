/** Dónde se guardan los datos: en este teléfono (IndexedDB) o en la cuenta de Claude cuando corre como artefacto. */
import { toData } from '../core/migrate';
import type { AppData } from '../core/types';
import { monthKey } from '../core/util';

export type Store = 'routines' | 'customs' | 'workouts' | 'kv';
export interface Op { store: Store; id: string; value: unknown | null }
export interface Snapshot { id: string; at: number; workouts: number; routines: number; size: number }
export interface Persist { kind: 'device' | 'cloud' | 'memory'; load(): Promise<unknown | null>; write(ops: Op[]): Promise<void>; onChange?(f: () => void): void; snapshots?: { list(): Promise<Snapshot[]>; save(id: string, text: string, n: { workouts: number; routines: number }): Promise<void>; read(id: string): Promise<string | null> } }

const STORES: Store[] = ['routines', 'customs', 'workouts', 'kv'];
const req = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = () => no(t.error); t.onabort = () => no(t.error || new Error('abort')); });

/** Datos de la versión 1 (localStorage). Se leen, nunca se borran: sirven de resguardo. */
export function readV1(): unknown | null {
  try { const g = (k: string) => JSON.parse(localStorage.getItem('mis-rutinas.v1' + k) || 'null'), s = g('.s'), a = g('.a'); return s || a ? { ...(s || { rt: {}, ex: {}, wo: {}, prof: {} }), act: a } : null; } catch { return null; }
}
const gz = async (t: string) => ('CompressionStream' in window ? new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).blob() : new Blob([t]));
const ungz = async (b: Blob) => { const h = new Uint8Array(await b.slice(0, 2).arrayBuffer()); return h[0] === 0x1f && h[1] === 0x8b ? new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).text() : b.text(); };

export async function openDevice(name = 'lightw'): Promise<Persist> {
  const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => { for (const s of [...STORES, 'snaps']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('bloqueada')); });
  let db = await open(); db.onclose = () => { db = null as any; }; const get = async () => (db ||= await open()), bc = 'BroadcastChannel' in window ? new BroadcastChannel(name) : null;
  return {
    kind: 'device',
    async load() {
      const t = (await get()).transaction(STORES), out: any = { routines: {}, customs: {}, workouts: {} }; let n = 0;
      await Promise.all(STORES.map(async s => { const o = t.objectStore(s), [k, v] = await Promise.all([req(o.getAllKeys()), req(o.getAll())]); k.forEach((id, i) => { n++; if (s === 'kv') out[String(id)] = v[i]; else out[s][String(id)] = v[i]; }); })); if (n) return out; return readV1();
    },
    async write(ops) { const d = await get(), t = d.transaction([...new Set(ops.map(o => o.store))], 'readwrite', { durability: 'strict' } as any); for (const o of ops) { const s = t.objectStore(o.store); if (o.value == null) s.delete(o.id); else s.put(o.value, o.id); } await done(t); bc?.postMessage(1); },
    onChange(f) { if (bc) bc.onmessage = () => f(); },
    snapshots: {
      async list() { const o = (await get()).transaction('snaps').objectStore('snaps'); return ((await req(o.getAll())) as any[]).map(({ blob, ...m }) => ({ ...m, size: blob?.size || 0 })).sort((a, b) => b.at - a.at); },
      async save(id, text, n) { const blob = await gz(text), d = await get(), t = d.transaction('snaps', 'readwrite'), o = t.objectStore('snaps'); o.put({ id, at: Date.now(), ...n, blob }, id); const k = (await req(o.getAllKeys())).map(String).sort(); for (const x of k.slice(0, Math.max(0, k.length - 10))) o.delete(x); await done(t); },
      async read(id) { const v: any = await req((await get()).transaction('snaps').objectStore('snaps').get(id)); return v?.blob ? ungz(v.blob) : null; },
    },
  };
}
/** Último recurso si el navegador no deja usar IndexedDB: localStorage o solo memoria. */
export function openFallback(): Persist {
  const K = 'lightw.v2'; let mem: any = null; try { mem = JSON.parse(localStorage.getItem(K) || 'null'); } catch { /* sin acceso */ }
  return { kind: 'memory', async load() { return mem || readV1(); }, async write(ops) { mem ||= { routines: {}, customs: {}, workouts: {} }; for (const o of ops) { const t = o.store === 'kv' ? mem : (mem[o.store] ||= {}); if (o.value == null) delete t[o.id]; else t[o.id] = o.value; } localStorage.setItem(K, JSON.stringify(mem)); } };
}
/** Cuenta de Claude. Los entrenos van agrupados por mes. Los datos de la versión 1 no se tocan: la 2 escribe aparte.
    Una lectura vacía que viene del caché no prueba que no haya datos: en ese caso se reintenta y, si sigue igual, se avisa en vez de partir de cero. */
export async function openCloud(claude: any, wait = 1500): Promise<Persist | null> {
  const lim = <T>(p: Promise<T>, ms: number) => { let t: any; return Promise.race([p, new Promise<null>(r => (t = setTimeout(() => r(null), ms)))]).finally(() => clearTimeout(t)); }, [db, user] = (await lim(Promise.all([claude.use('db'), claude.use('user')]), 60000)) || [null, null]; const id = db && user ? await user.id() : null; if (!db || !id) return null;
  const V1 = 'data/users/' + id, V2 = V1 + '/v2', plain = (x: any) => JSON.parse(JSON.stringify(x)); let unsure = false, months: Record<string, Record<string, any>> = {}, ping: (() => void) | null = null; const gone = new Set<string>();
  const seen = (s: any) => { if (s.metadata?.fromCache) unsure = true; return s; }, all = async (c: string) => seen(await db.collection(c).get()).docs.map((d: any) => [d.id, plain(d.data())] as [string, any]), one = async (p: string) => { const s = seen(await db.doc(p).get()); return s.exists ? plain(s.data()) : null; }, put = (w: any) => { (months[monthKey(w.start)] ||= {})[w.id] = w; };
  const read = async () => {
    const [rt, cu, wm, kv] = await Promise.all([all(V2 + '/routines'), all(V2 + '/customs'), all(V2 + '/months'), all(V2 + '/kv')]); months = {};
    if (rt.length || cu.length || wm.length || kv.length) { const out: any = { routines: Object.fromEntries(rt), customs: Object.fromEntries(cu), workouts: {} }; for (const [, d] of wm) for (const w of Object.values(d.w || {}) as any[]) { out.workouts[w.id] = w; put(w); } for (const [k, d] of kv) out[k] = d.v; return out; }
    const [prof, body, act, r1, e1, w1] = await Promise.all([one(V1 + '/profile'), one(V1 + '/body'), one(V1 + '/active'), all(V1 + '/profile/routines'), all(V1 + '/profile/exercises'), all(V1 + '/profile/wmonths')]); const wo: any = {}; for (const [, d] of w1) Object.assign(wo, d.w || {}); return prof || r1.length || w1.length ? { rt: Object.fromEntries(r1), ex: Object.fromEntries(e1), wo, prof, body, act } : null;
  };
  return {
    kind: 'cloud',
    async load() { for (let i = 0; i < 6; i++) { unsure = false; const r = await read(); if (r || !unsure) return r; await new Promise(ok => setTimeout(ok, wait)); } throw new Error('sin conexión con la cuenta'); },
    async write(ops) {
      const dirty = new Set<string>(), jobs: (() => Promise<unknown>)[] = []; for (const o of ops) {
        if (o.store === 'workouts') { for (const m in months) if (months[m][o.id]) { delete months[m][o.id]; dirty.add(m); } if (o.value) { gone.delete(o.id); put(o.value); dirty.add(monthKey((o.value as any).start)); } else gone.add(o.id); }
        else { const r = db.doc(`${V2}/${o.store}/${o.id}`); jobs.push(() => (o.value == null ? r.delete() : r.set(plain(o.store === 'kv' ? { v: o.value } : o.value)))); }
      }
      // antes de reescribir un mes se suma lo que otro aparato haya guardado en él
      for (const m of dirty) jobs.push(async () => { const p = `${V2}/months/${m}`, cur = await one(p); let more = false; for (const w of Object.values(cur?.w || {}) as any[]) if (!gone.has(w.id) && !Object.values(months).some(x => x[w.id])) { put(w); more = true; } const w = months[m]; await (w && Object.keys(w).length ? db.doc(p).set(plain({ w })) : db.doc(p).delete()); if (more) ping?.(); });
      for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(f => f()));
    },
    onChange(f) { ping = f; let t: any = 0; for (const c of ['routines', 'customs', 'months', 'kv']) { let first = true; try { db.collection(`${V2}/${c}`).onSnapshot((s: any) => { if (s.metadata?.fromCache) return; if (first) { first = false; return; } clearTimeout(t); t = setTimeout(f, 400); }, () => {}); } catch { /* sin avisos en vivo */ } } },
  };
}
export async function openPersist(): Promise<Persist> {
  const c = (window as any).claude; if (c?.use) { const p = await openCloud(c); if (p) return p; } try { return await openDevice(); } catch { return openFallback(); }
}
export const parse = (raw: unknown): AppData => toData(raw);
