/** Lo que depende del teléfono: descanso con sonido y aviso, pantalla encendida, instalar, actualizar y archivos. */
import { toast } from './kit';
import { signal, effect } from '@preact/signals';
import { live, editLive, flush, profile, setLive, ex } from '../data/store';
import { nudgeIn, sipNow, waterGoal, waterPrefs, waterToday } from '../data/agua';
import { litres } from '../core/agua';
import { nextSet, setTag } from '../data/session';
import { clone, dayKey } from '../core/util';
import { buzz } from './motion';

export const inClaude = !!(window as any).claude?.use;
const swOk = !inClaude && 'serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));
export const canNotify = swOk && 'Notification' in window;

// ---- sonido ----
let ac: AudioContext | null = null, beeps: OscillatorNode[] = [];
/** Los navegadores exigen un toque antes de dejar sonar algo. */
export function wakeAudio() { if (!profile.value.sound) return; try { ac ||= new (window.AudioContext || (window as any).webkitAudioContext)(); if (ac.state === 'suspended') void ac.resume(); } catch { /* sin audio */ } }
export function hush() { for (const o of beeps) try { o.stop(); } catch { /* ya terminó */ } beeps = []; }
export function beepIn(sec: number, notes: [number, number][] = [[0, 880], [0.17, 1175], [0.34, 1568]]) { hush(); if (!profile.value.sound) return; wakeAudio(); if (!ac) return; for (const [d, f] of notes) { const t = ac.currentTime + Math.max(0.03, sec) + d, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.25); beeps.push(o); } }

// ---- descanso ----
let endT = 0;
export function startRest(sec: number, i: number, j: number) { if (!sec) return; editLive(l => (l.rest = { end: Date.now() + sec * 1000, total: sec * 1000, i, j })); }
export function adjustRest(sec: number) { editLive(l => { if (!l.rest) return; const left = l.rest.end - Date.now(); if (left + sec * 1000 <= 0) { l.rest = null; return; } l.rest.end += sec * 1000; l.rest.total = Math.max(l.rest.total, l.rest.end - Date.now()); }); buzz('key'); }
export function skipRest() { editLive(l => (l.rest = null)); hush(); }
/** Mantiene sonido, vibración y aviso al día con el descanso guardado. */
export function setupRest() {
  let last = 0; effect(() => { const r = live.value?.rest, end = r?.end || 0; if (end === last) return; last = end; clearTimeout(endT); hush(); sync(); const left = end - Date.now(); if (left <= 0) return; beepIn(left / 1000); endT = window.setTimeout(() => { buzz('pr'); setTimeout(() => { if (live.value?.rest?.end === end) editLive(l => (l.rest = null)); }, 2500); }, left); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) sync(true); else clear(); });
}
/** Aviso de agua. Con la app a la vista es un mensaje dentro de ella; si no, una notificación con un botón que anota el vaso. */
export function tellWater(inApp: () => void) { if (!document.hidden) { inApp(); return; } if (notifyOn() && reg?.active) try { reg.active.postMessage({ t: 'agua', at: Date.now(), ...glass() }); } catch { /* sin aviso */ } }
const glass = () => ({ ml: waterPrefs.peek().cup, text: `Llevas ${litres(waterToday()?.ml || 0)} de ${litres(waterGoal())} L` });
/** Al salir de la app, si el próximo aviso está cerca se lo deja encargado al navegador; al volver, se quita. */
export function setupWater() {
  document.addEventListener('visibilitychange', () => { if (!notifyOn() || !reg?.active) return; const w = document.hidden ? nudgeIn() : null; try { reg.active.postMessage({ t: 'agua', at: w != null && w < 15 * 6e4 ? Date.now() + w : 0, ...glass() }); } catch { /* sin aviso */ } if (!document.hidden) reg.getNotifications?.({ tag: 'agua' }).then(l => l.forEach(n => n.close())).catch(() => {}); });
}

// ---- service worker: aviso del descanso y actualizaciones ----
export const updateReady = signal(false), installer = signal<any>(null); let reg: ServiceWorkerRegistration | null = null, sig = '';
export const notifyOn = () => canNotify && Notification.permission === 'granted' && profile.value.notify;
function sync(force = false) { if (!canNotify || !reg?.active) return; const l = live.value, end = notifyOn() && l?.rest ? l.rest.end : 0; let nx = ''; if (end && l) { const n = nextSet(l, l.rest!.i, l.rest!.j); if (n) nx = ex(l.items[n[0]].ex).name + ', ' + setTag(l.items[n[0]].sets, n[1], true); } const tip = end && sipNow() ? 'Toma unos sorbos de agua.' : '', s = end + '|' + nx + '|' + tip; if (!force && s === sig) return; sig = s; try { reg.active.postMessage({ t: 'rest', end, nx, tip }); } catch { /* sin aviso */ } }
function clear() { reg?.getNotifications?.({ tag: 'rest' }).then(l => l.forEach(n => n.close())).catch(() => {}); }
export async function askNotify(): Promise<boolean> { if (!canNotify) return false; try { return (await Notification.requestPermission()) === 'granted'; } catch { return false; } }
export function setupApp() {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer.value = e; }); addEventListener('appinstalled', () => (installer.value = null)); try { void navigator.storage?.persist?.(); } catch { /* opcional */ }
  if (!swOk) return; navigator.serviceWorker.register('sw.js').then(r => { reg = r; sync(); const ready = () => { if (navigator.serviceWorker.controller) updateReady.value = true; }; if (r.waiting) ready(); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') ready(); }); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); setInterval(() => r.update().catch(() => {}), 36e5); }).catch(() => {});
  let once = false; navigator.serviceWorker.addEventListener('controllerchange', async () => { if (once || !had) { had = true; return; } once = true; await flush(); location.reload(); });
}
let had = !!(swOk && navigator.serviceWorker.controller);
export async function applyUpdate() { await flush(); if (reg?.waiting) reg.waiting.postMessage('skip'); else location.reload(); }
/** 'new' | 'same' | 'offline' | 'none' */
export async function checkUpdate() { if (!reg) return 'none'; try { await reg.update(); if (reg.waiting || reg.installing) { updateReady.value = true; return 'new'; } return 'same'; } catch { return 'offline'; } }
export async function install() { const p = installer.value; if (!p) return false; p.prompt(); try { await p.userChoice; } catch { /* cerró */ } installer.value = null; return true; }
export const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;

// ---- pantalla encendida mientras entrenas ----
let lock: any = null, want = false; const grab = async () => { if (!want || lock || document.hidden || inClaude) return; try { lock = await (navigator as any).wakeLock?.request('screen'); lock?.addEventListener('release', () => (lock = null)); } catch { lock = null; } };
export function keepAwake(on: boolean) { want = on && profile.value.awake; if (want) void grab(); else { lock?.release?.().catch(() => {}); lock = null; } } document.addEventListener('visibilitychange', () => void grab());

/** Dirección pública de la app, para armar enlaces: dentro de Claude no sirve la de la página. */
export const appUrl = () => (inClaude ? 'https://crcastillope-rgb.github.io/LightW/' : location.origin + location.pathname.replace(/index\.html$/, ''));

// ---- texto ----
/** Copia un texto; si el teléfono no deja, lo intenta a la antigua. */
export async function copyText(t: string): Promise<boolean> { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* bloqueado */ } a.remove(); return ok; } }
/** Lee lo copiado; null si no se puede (entonces se pega a mano). */
export async function pasteText(): Promise<string | null> { try { return await navigator.clipboard.readText(); } catch { return null; } }
/** Abre el menú de compartir del teléfono con un texto; si no hay, lo copia. */
export async function shareText(text: string, copied = 'Copiado: pégalo donde quieras'): Promise<boolean> { if ((navigator as any).share && !inClaude) try { await navigator.share({ text }); return true; } catch (e: any) { if (e?.name === 'AbortError') return false; } if (await copyText(text)) { toast(copied); return true; } toast('No pude copiar. Mantén apretado el código para copiarlo.'); return false; }

// ---- archivos ----
export async function saveFile(name: string, data: Blob): Promise<boolean> {
  const c = (window as any).claude; if (c?.use) try { const d = await c.use('downloads'); await d.save({ filename: name, data }); return true; } catch (e: any) { if (/cancel|declin|abort/i.test(String(e?.message || e))) return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}
export async function shareFile(name: string, data: Blob, title: string): Promise<'shared' | 'saved' | 'no'> { const f = new File([data], name, { type: data.type }); if ((navigator as any).canShare?.({ files: [f] })) try { await navigator.share({ files: [f], title }); return 'shared'; } catch (e: any) { if (e?.name === 'AbortError') return 'no'; } return (await saveFile(name, data)) ? 'saved' : 'no'; }
export function pickFile(accept: string): Promise<File | null> { return new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'; i.onchange = () => { ok(i.files?.[0] || null); i.remove(); }; i.oncancel = () => { ok(null); i.remove(); }; document.body.append(i); i.click(); }); }
export const backupName = () => `lightw-respaldo-${dayKey(Date.now())}.json`;
export { clone, setLive };
