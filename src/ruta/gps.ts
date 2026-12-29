/** De dónde sale la ubicación. Hoy, del navegador, que solo mide con la app a la vista. En la APK, del GPS del teléfono, que sigue con la pantalla apagada.
    El resto de la app usa `source()` y no sabe cuál es: para estrenar la APK no hay que tocar nada más (ver apk/LEEME.md). */
import { bridge, has, inShell, type Bridge } from '../ui/apk';
import type { Fix } from './calc';

/** `denied` = no hay permiso; `off` = la ubicación del teléfono está apagada; `lost` = todavía no hay señal. */
export type Fail = 'denied' | 'off' | 'lost';
export interface Source {
  kind: 'web' | 'app'; /** sigue midiendo con la pantalla apagada o con otra app abierta */ always: boolean;
  /** Empieza a entregar medidas. `rec` = se está grabando una ruta (en la APK deja el aviso fijo). Devuelve cómo parar. */
  watch(on: (f: Fix) => void, fail: (e: Fail) => void, rec: boolean): () => void;
  /** Lo que el teléfono midió mientras la app dormía. */
  missed?(): Promise<Fix[]>; /** borra lo anterior al empezar una ruta */ fresh?(): void; /** abre los permisos del teléfono */ settings?(): void;
}
const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined), when = (t: unknown) => (typeof t === 'number' && Math.abs(t - Date.now()) < 3 * 864e5 ? t : Date.now());
const tidy = (f: Fix): Fix => { for (const k in f) if (f[k as keyof Fix] === undefined) delete f[k as keyof Fix]; return f; };

const web: Source = {
  kind: 'web', always: false,
  watch(on, fail) { const id = navigator.geolocation.watchPosition(p => { const c = p.coords; on(tidy({ t: when(p.timestamp), lat: c.latitude, lon: c.longitude, acc: c.accuracy, alt: num(c.altitude), vacc: num(c.altitudeAccuracy), spd: num(c.speed), brg: num(c.heading) })); }, e => fail(e.code === 1 ? 'denied' : e.code === 2 ? 'off' : 'lost'), { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }); return () => navigator.geolocation.clearWatch(id); },
};

// ---- APK: complemento @capgo/background-geolocation, por el puente que Capacitor deja en la página ----
const PLUGIN = 'BackgroundGeolocation';
/** Está corriendo dentro de la APK, con el GPS nativo a mano. */
export const inApk = () => inShell() && !!bridge()!.nativeCallback && has(PLUGIN);
const fixOf = (p: any): Fix => tidy({ t: when(p.time), lat: p.latitude, lon: p.longitude, acc: num(p.accuracy) ?? 50, alt: num(p.altitude), vacc: num(p.altitudeAccuracy), spd: num(p.speed), brg: num(p.bearing) });
function app(c: Bridge): Source {
  let last = 0; return {
    kind: 'app', always: true,
    watch(on, fail, rec) { let off = false; c.nativeCallback(PLUGIN, 'start', { requestPermissions: true, stale: false, distanceFilter: 0, ...(rec ? { backgroundTitle: 'LightW está midiendo tu ruta', backgroundMessage: 'Sigue con la pantalla apagada. Toca para volver.', locationLog: true } : {}) }, (p, e) => { if (off) return; if (e) fail(e.code === 'NOT_AUTHORIZED' ? 'denied' : 'off'); else if (p) on(fixOf(p)); }); return () => { off = true; void c.nativePromise(PLUGIN, 'stop', {}).catch(() => {}); }; },
    // el teléfono también anota cada medida en un archivo: si la app se durmió, lo que falta sale de ahí
    async missed() { const l: Fix[] = []; for (let i = 0; i < 40; i++) { const { entries = [] } = await c.nativePromise(PLUGIN, 'getLocationLog', { afterId: last, limit: 5000 }); for (const x of entries) { l.push(fixOf(x)); last = Math.max(last, x.id); } if (entries.length < 5000) break; } return l; },
    fresh() { void c.nativePromise(PLUGIN, 'clearLocationLog', {}).catch(() => {}); }, settings() { void c.nativePromise(PLUGIN, 'openSettings', {}).catch(() => {}); },
  };
}
let src: Source | null = null;
export const source = (): Source => (src ||= inApk() ? app(bridge()!) : web);
export const hasGps = () => inApk() || 'geolocation' in navigator;
/** 'granted' | 'prompt' | 'denied', o null si el teléfono no lo dice. */
export async function permission(): Promise<string | null> { if (inApk()) return null; try { return (await navigator.permissions.query({ name: 'geolocation' })).state; } catch { return null; } }
/** Solo para las pruebas: usa otra fuente. */
export const useSource = (s: Source | null) => { src = s; };
