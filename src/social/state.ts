/** Estado de la comunidad: sesión, muro y avisos. Los cambios se ven al tiro y se deshacen si el servidor los rechaza. */
import { signal } from '@preact/signals';
import { weeks } from '../core/stats';
import { dayKey, startOfWeek, addDays } from '../core/util';
import { index, live, profile, workouts } from '../data/store';
import { platesOf } from '../core/motiva';
import { inClaude } from '../ui/device';
import { SERVER } from './config';
import { openDemo } from './demo';
import { openSupa } from './supa';
import { SocialError, type Me, type Person, type Post, type Rel, type Social } from './types';

let demoOn = false; try { demoOn = localStorage.getItem('lightw.comunidad') === 'prueba'; } catch { /* sin memoria */ }
/** Hay comunidad si existe un servidor; dentro de Claude se muestra la de prueba. */
export const socialOn = () => !!SERVER.url && !inClaude || inClaude || demoOn;
let api: Social | null = null; export const social = (): Social => (api ||= SERVER.url && !inClaude ? openSupa(SERVER) : openDemo());
export const me = signal<Me | null | undefined>(undefined), wall = signal<Post[] | null>(null), wallEnd = signal(false), unread = signal(0), wallErr = signal('');
export const errText = (e: any) => (e instanceof SocialError ? e.message : navigator.onLine === false ? 'Sin conexión. Prueba de nuevo cuando vuelva.' : 'No se pudo. Prueba de nuevo en un momento.');
export async function loadMe() { if (me.value !== undefined) return me.value; try { me.value = await social().me(); } catch { me.value = null; } if (me.value) { void ping(); void pushWeek(); } return me.value; }
export async function ping() { if (!me.value) return; try { unread.value = await social().unread(); } catch { /* después */ } }
export async function loadWall(more = false) { if (!me.value) return; try { const l = await social().feed(more ? wall.value?.at(-1)?.at : undefined); wall.value = more ? [...(wall.value || []), ...l.filter(p => !wall.value?.some(x => x.id === p.id))] : l; wallEnd.value = l.length < 10; wallErr.value = ''; } catch (e) { wallErr.value = errText(e); if (!wall.value) wall.value = []; } }
export const patchPost = (id: string, f: (p: Post) => Post) => { if (wall.value) wall.value = wall.value.map(p => (p.id === id ? f(p) : p)); };
export const patchPerson = (id: string, rel: Rel) => { if (wall.value) wall.value = wall.value.map(p => (p.by.id === id ? { ...p, by: { ...p.by, rel } } : p)); };
export function enter(m: Me) { me.value = m; wall.value = null; void loadWall(); void ping(); void pushWeek(); }
export function leave() { me.value = null; wall.value = null; unread.value = 0; }
/** Lo tuyo para el ranking: días que fuiste, discos por volver a tiempo y récords de los juegos. */
export const myWeek = () => { const a = startOfWeek(Date.now()), l = index.value.list.filter(w => w.start >= a && w.start < addDays(a, 7)); return { week: dayKey(a), days: weeks(index.value, 1)[0].days, plates: l.reduce((n, w) => n + platesOf(w.rests), 0) + platesOf(live.value?.rests), best: profile.value.games.best }; };
export async function pushWeek() { if (!me.value) return; try { await social().pushWeek(myWeek()); } catch { /* se manda la próxima vez */ } }
let t = 0; workouts.subscribe(() => { clearTimeout(t); t = window.setTimeout(() => void pushWeek(), 4000); }); if (typeof addEventListener === 'function') addEventListener('lw-aviso', () => void ping());
export type { Person };
