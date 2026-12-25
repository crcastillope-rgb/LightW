/** Agua: lo que llevas hoy, la meta del día y los avisos. Un solo contador para toda la app: Comida y el botón de Hoy suman en el mismo lugar. */
import { computed, effect, signal, untracked } from '@preact/signals';
import { BASE, DAY_CAP, drop, goalOf, minuteOf, nextNudge, nudgeDue, pour, sipDue, WATER } from '../core/agua';
import type { WaterLog, WaterPrefs } from '../core/types';
import { dayKey, weekday } from '../core/util';
import { index, isSoft, live, patchProfile, profile, routineList, setWater, water } from './store';

export const waterPrefs = computed<WaterPrefs>(() => profile.value.water || WATER);
export const patchWater = (p: Partial<WaterPrefs>) => { const n: WaterPrefs = { ...waterPrefs.peek(), ...p }; if (n.goal == null) delete n.goal; patchProfile({ water: n }); };
/** Lo que conviene beber sin entrenar: lo ajusta Comida, que sabe si eres hombre o mujer. */
export const waterBase = signal(BASE);
/** ¿Ese día se entrenó? Hoy también cuenta si estás en eso o si hay rutina para hoy. */
export function trainsOn(k: string): boolean { return (index.value.days.get(k) || []).some(w => !isSoft(w)); }
export function trainsToday(): boolean { const k = dayKey(Date.now()), l = live.value; if (l && !isSoft(l) && dayKey(l.start) === k) return true; if (trainsOn(k)) return true; const wd = weekday(Date.now()); return routineList.value.some(r => r.days.includes(wd) && r.items.length > 0 && !isSoft(r)); }
export const waterGoal = () => goalOf(waterPrefs.value, trainsToday(), waterBase.value);
/** La meta que tenía un día cualquiera, para saber si se cumplió. */
export const goalOn = (k: string) => (k === dayKey(Date.now()) ? waterGoal() : goalOf(waterPrefs.value, trainsOn(k), waterBase.value));
export const waterToday = () => water.value[dayKey(Date.now())];

/** Anota agua (o la quita, si es negativo). Devuelve cómo deshacerlo. */
export function drink(ml: number): () => void { const k = dayKey(Date.now()), old = water.peek(), was = old[k]; setWater(pour(old, k, ml, minuteOf(Date.now()))); return () => { const n = { ...water.peek() }; if (was) n[k] = was; else delete n[k]; setWater(n); }; }
export function undrink(day: string, i: number): () => void { const was = water.peek()[day]; setWater(drop(water.peek(), day, i)); return () => setWater({ ...water.peek(), [day]: was }); }
/** Entrenando: ¿tocan unos sorbos? */
export const sipNow = () => { const l = live.value; return !!l && sipDue({ d: waterToday(), goal: waterGoal(), p: waterPrefs.value, start: l.start, now: Date.now() }); };

// ---- el mismo número en Comida ----
interface Link { read: () => number | null; write: (day: string, ml: number) => void } let link: Link | null = null, met = '';
/** Comida se conecta aquí. La primera vez del día gana el que tenga más; después, el último cambio. */
export function linkWater(l: Link) { link = l; effect(() => { const k = dayKey(Date.now()), mine = water.value[k]?.ml || 0; untracked(() => { if (met !== k) return; const f = link!.read(); if (f != null && f !== mine) link!.write(k, mine); }); }); }
export function waterFromFood(ml: number, day: string) { const k = dayKey(Date.now()), mine = water.peek()[k]?.ml || 0; if (day !== k || !link) return; if (met !== k) { met = k; if (mine > ml) { link.write(k, mine); return; } } if (ml !== mine) setWater(pour(water.peek(), k, ml - mine, minuteOf(Date.now()))); }

/** Días anteriores que quedaron anotados solo en Comida: se traen, sin tocar los que aquí tienen más. */
export function waterPast(days: Record<string, unknown>) { const now = dayKey(Date.now()), old = water.peek(); let n: WaterLog | null = null; for (const k in days) { const ml = Math.min(DAY_CAP, Math.round(Number(days[k]) || 0)); if (/^\d{4}-\d{2}-\d{2}$/.test(k) && k < now && ml > (old[k]?.ml || 0)) (n ||= { ...old })[k] = { ml }; } if (n) setWater(n); }

// ---- avisos durante el día ----
const SAID = 'lightw.agua.aviso'; const said = (): number | null => { try { const [k, m] = (localStorage.getItem(SAID) || '').split(' '); return k === dayKey(Date.now()) ? +m : null; } catch { return null; } };
export const saidNow = () => { try { localStorage.setItem(SAID, `${dayKey(Date.now())} ${minuteOf(Date.now())}`); } catch { /* sin espacio */ } };
/** Llama a `tell` cuando toca un aviso. Mientras entrenas no: de eso se encargan los sorbos entre series. */
export function watchWater(tell: () => void) {
  let t = 0; const check = () => { clearTimeout(t); const p = waterPrefs.peek(), d = water.peek()[dayKey(Date.now())], g = untracked(waterGoal), m = minuteOf(Date.now()); if (!live.peek() && nudgeDue(d, g, p, m, said())) { saidNow(); tell(); } const n = nextNudge(d, g, p), s = said(), at = n == null ? null : Math.max(n, s == null ? 0 : s + p.every); if (at != null && at > m) t = window.setTimeout(check, Math.min(36e5, (at - m) * 6e4 + 1500)); };
  effect(() => { water.value; waterPrefs.value; live.value?.id; untracked(() => { clearTimeout(t); t = window.setTimeout(check, 4000); }); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { clearTimeout(t); t = window.setTimeout(check, 1500); } });
}
/** Milisegundos que faltan para el próximo aviso de hoy. */
export function nudgeIn(): number | null { const p = waterPrefs.peek(), n = nextNudge(water.peek()[dayKey(Date.now())], untracked(waterGoal), p), s = said(); if (n == null || live.peek()) return null; const d = new Date(); return Math.max(0, (Math.max(n, s == null ? 0 : s + p.every) - minuteOf(d.getTime())) * 6e4 - d.getSeconds() * 1000); }
