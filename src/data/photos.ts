/** Fotos de los entrenos. Viven solo en este teléfono, en su propia base: así nunca estorban a los datos ni a los respaldos. */
import { useEffect, useState } from 'preact/hooks';
import { uid } from '../core/util';

let db: Promise<IDBDatabase> | null = null; const mem = new Map<string, Blob>(), urls = new Map<string, string>();
const open = () => (db ||= new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('lightw-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(e => { db = null; throw e; }));
const run = async <T>(m: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => { const d = await open(); return new Promise((ok, no) => { const r = f(d.transaction('f', m).objectStore('f')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
export async function savePhoto(b: Blob, pre = 'f'): Promise<string> { const id = pre + uid(); mem.set(id, b); try { await run('readwrite', s => s.put(b, id)); } catch (e) { console.warn('foto solo en memoria', e); } return id; }
/** Con un nombre fijo: la foto del mapa de una ruta (`m` + id del entreno). */
export async function savePhotoAs(b: Blob, id: string) { mem.set(id, b); try { await run('readwrite', s => s.put(b, id)); } catch { /* solo en memoria */ } }
export async function readPhoto(id: string): Promise<Blob | null> { if (mem.has(id)) return mem.get(id)!; try { const b = await run<Blob | undefined>('readonly', s => s.get(id)); if (b) mem.set(id, b); return b || null; } catch { return null; } }
export async function dropPhoto(id: string) { mem.delete(id); const u = urls.get(id); if (u) { URL.revokeObjectURL(u); urls.delete(id); } try { await run('readwrite', s => s.delete(id)); } catch { /* ya no estaba */ } }
export async function dropPhotos() { mem.clear(); try { await run('readwrite', s => s.clear()); } catch { /* sin fotos */ } }
/** Borra las que ya no pertenecen a ningún entreno. */
export async function sweepPhotos(used: Set<string>) { try { const k = (await run('readonly', s => s.getAllKeys())).map(String); if (used.size && k.length) for (const id of k) if ((id[0] === 'f' || id[0] === 'm') && !used.has(id)) await dropPhoto(id); } catch { /* otro día */ } }
/** Dirección para mostrarla en pantalla; null mientras carga o si la foto no está en este teléfono. */
export function usePhoto(id?: string): string | null { const [u, set] = useState(id ? urls.get(id) || null : null); useEffect(() => { let off = false; if (!id) { set(null); return; } const c = urls.get(id); if (c) { set(c); return; } readPhoto(id).then(b => { if (off || !b) return; const x = URL.createObjectURL(b); urls.set(id, x); set(x); }); return () => { off = true; }; }, [id]); return u; }
/** Reduce una imagen a un tamaño razonable y la deja derecha. */
export async function shrinkImage(src: Blob, max = 1920, q = 0.86): Promise<Blob> { const b = await createImageBitmap(src, { imageOrientation: 'from-image' }), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); b.close(); return new Promise((ok, no) => c.toBlob(x => (x ? ok(x) : no(new Error('foto'))), 'image/jpeg', q)); }
