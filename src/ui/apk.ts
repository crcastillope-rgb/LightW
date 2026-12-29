/** La app dentro de la APK. El visor de Android no trae varias cosas que Chrome sí: compartir, bajar archivos, avisos, voz y dejar la pantalla encendida.
    Aquí se piden a los complementos de Capacitor, por el puente que él mismo deja en la página. En el navegador nada de esto se usa. Cómo se arma la APK: apk/LEEME.md. */
export interface Bridge { isNativePlatform?(): boolean; PluginHeaders?: { name: string }[]; nativePromise(p: string, m: string, o: object): Promise<any>; nativeCallback(p: string, m: string, o: object, f: (d: any, e?: any) => void): void }
export const bridge = (): Bridge | undefined => (globalThis as any).Capacitor, inShell = () => !!bridge()?.isNativePlatform?.();
/** ¿Estamos en la APK y viene ese complemento? */
export const has = (name: string) => { const c = bridge(); return inShell() && !!c!.nativePromise && !!c!.PluginHeaders?.some(h => h.name === name); };
export const call = <T = any>(p: string, m: string, o: object = {}): Promise<T> => bridge()!.nativePromise(p, m, o);

// ---- compartir y guardar. Devuelven null si aquí no se puede: entonces lo hace el navegador ----
const b64 = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(b); });
export async function apkShare(o: { title?: string; text?: string; name?: string; data?: Blob }): Promise<boolean | null> { if (!has('Share') || (o.data && !has('Filesystem'))) return null; try { const files = o.data ? [(await call('Filesystem', 'writeFile', { path: o.name || 'lightw', data: await b64(o.data), directory: 'CACHE' })).uri] : null; await call('Share', 'share', { dialogTitle: 'Compartir', ...(o.title ? { title: o.title } : {}), ...(o.text ? { text: o.text } : {}), ...(files ? { files } : {}) }); return true; } catch (e: any) { return /cancel/i.test(String(e?.message || e)) ? false : null; } }
/** En la carpeta LightW de Documentos; si el teléfono no deja, abre el menú de compartir para elegir dónde. */
export async function apkSave(name: string, data: Blob): Promise<boolean | null> { if (!has('Filesystem')) return null; try { await call('Filesystem', 'writeFile', { path: `LightW/${name}`, data: await b64(data), directory: 'DOCUMENTS', recursive: true }); return true; } catch { return apkShare({ name, data }); } }

// ---- avisos: uno por tema, y el nuevo reemplaza al anterior ----
export const NOTE = { rest: 1, water: 2, open: 3 }; let allowed = false;
export const canNote = () => has('LocalNotifications'), noteOk = () => allowed;
export async function askNote(ask = false): Promise<boolean> { if (!canNote()) return false; try { allowed = (await call('LocalNotifications', ask ? 'requestPermissions' : 'checkPermissions')).display === 'granted'; } catch { allowed = false; } return allowed; }
/** Deja un aviso para una hora; con `at` en 0, lo quita. */
export function note(id: number, at: number, title = '', body = '') { if (!canNote()) return; const quit = () => call('LocalNotifications', 'cancel', { notifications: [{ id }] }).catch(() => {}); if (!(at > Date.now())) { void quit(); return; } if (allowed) void quit().then(() => call('LocalNotifications', 'schedule', { notifications: [{ id, title, body, schedule: { at: new Date(at).toISOString(), allowWhileIdle: true }, smallIcon: 'ic_stat_lightw', iconColor: '#ff5364' }] })).catch(() => {}); }

// ---- voz y pantalla encendida ----
export function apkSay(text: string): boolean { if (!has('TextToSpeech')) return false; const say = (lang: string) => call('TextToSpeech', 'speak', { text, lang, rate: 1, queueStrategy: 1 }); void say('es-US').catch(() => say('es-ES')).catch(() => {}); return true; }
export function apkAwake(on: boolean): boolean { if (!has('KeepAwake')) return false; void call('KeepAwake', on ? 'keepAwake' : 'allowSleep').catch(() => {}); return true; }
