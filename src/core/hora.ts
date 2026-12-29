/** La hora de un entreno. Compara el reloj con la hora en que se marcó cada serie: si se olvidó terminarlo, si se abrió mucho antes o si unas series se anotaron después, propone la hora que corresponde. Nunca cambia nada por su cuenta. */
import type { LiveItem } from './types';
import { DAYS, daysBetween, duration, fmtDate, fmtTime, HOUR, MIN, weekday } from './util';

export interface Mark { at: number; /** lo que duró esa serie, si fue por tiempo */ took?: number }
/** `tarde`: hace rato que no marca nada. `salto`: unas series se marcaron mucho después que las demás. `largo`: da demasiado, aunque las series calcen. */
export type Why = 'tarde' | 'salto' | 'largo';
export interface Hours { start: number; end: number; /** la última serie que cuenta */ last?: number; why?: Why; /** en `salto`: cuánto pasó entre unas y otras, y cuántas fueron las de después */ gap?: number; n?: number; /** se abrió mucho antes de la primera serie, que partió a esta hora */ first?: number }

/** Al terminar, un rato así sin marcar nada ya es raro. */
export const QUIET = 25 * MIN;
/** Un entreno de gimnasio casi nunca pasa de aquí. */
export const LONG = 3 * HOUR;
/** Con un rato así sin tocarlo, se pregunta si ya terminó. Si hizo todas las series, basta con menos. */
export const IDLE = 45 * MIN, IDLE_DONE = 10 * MIN;
/** Más que esto entre una serie y otra no es un descanso. */
const BREAK = 45 * MIN;
/** Series más juntas que esto no se hicieron ahí: se anotaron todas de una vez. */
const EVEN = MIN;

export const marksOf = (items: LiveItem[]): Mark[] => items.flatMap(i => i.sets.filter(s => s.ok && s.at).map(s => ({ at: s.at!, took: (s.mins || 0) * MIN + (s.secs || 0) * 1000 }))).sort((a, b) => a.at - b.at);
export const isOdd = (h: Hours) => !!h.why || h.first != null;

/** `usual` = lo que suele durar ese entreno. `still` = cuándo dijo «sigo entrenando»: lo que marcó después sí cuenta. `quiet` = desde cuándo es raro no marcar nada. */
export function review(start: number, marks: Mark[], now: number, usual: number, still = 0, quiet = QUIET): Hours {
  usual = Math.max(usual, 10 * MIN); const l = marks.filter(m => m.at >= start && m.at <= now + MIN), end = Math.max(now, start + MIN);
  // tramos: cada vez que pasa demasiado rato sin marcar, parte otro
  const from = (m: Mark) => Math.max(start, m.at - (m.took || 0)), B: Mark[][] = []; for (const m of l) { const b = B[B.length - 1]; if (b && from(m) - b[b.length - 1].at <= BREAK) b.push(m); else B.push([m]); }
  const z = (b: Mark[]) => b[b.length - 1].at, near = !!l.length && from(l[0]) - start <= BREAK, all = l.length ? z(B[B.length - 1]) : undefined;
  // si entre serie y serie pasó el rato normal, entrenó ahí; si están todas juntas, las anotó después
  const even = (b: Mark[]) => (b.length > 2 && (z(b) - b[0].at) / (b.length - 1) >= EVEN) || b.some(m => (m.took || 0) >= 8 * MIN) || (still > 0 && b[0].at >= still);
  const size = (b: Mark[]) => (b === B[0] && (near || !even(b)) ? (even(b) || z(b) - start <= LONG ? z(b) - start : 0) : even(b) ? z(b) - from(b[0]) : 0);
  const core = B.length ? B.reduce((a, b) => (size(b) > size(a) ? b : a)) : [], i = B.indexOf(core), after = B.slice(i + 1), late = after.filter(b => !even(b)).reduce((s, b) => s + b.length, 0);
  // no marcó nada, o marcó casi todo de una vez: no hay cómo saber a qué hora hizo cada una
  if (all == null || !size(core) || late > core.length) return end - start > LONG ? { start, end: Math.min(end, start + usual), why: 'largo' } : all != null && now - all > quiet ? { start, end: all + MIN, last: all, why: 'tarde' } : { start, end, last: all };
  const h: Hours = { start, end, last: all };
  if (after.length && (late || all - start > LONG)) { h.last = z(core); h.gap = from(after[0][0]) - h.last; h.n = after.reduce((s, b) => s + b.length, 0); h.end = h.last + MIN; h.why = 'salto'; } else if (now - all > quiet) { h.end = all + MIN; h.why = 'tarde'; }
  if ((i === 0 && !near && even(core)) || (i > 0 && h.end - start > LONG)) { h.first = from(core[0]); h.start = Math.max(start, h.first - 5 * MIN); }
  if (!isOdd(h) && h.end - h.start > LONG) h.why = 'largo';
  return h;
}

/** «a las 20:10», «ayer a las 20:10», «el lunes a las 20:10» */
export const whenText = (t: number, now: number) => { const d = daysBetween(t, now), h = `a las ${fmtTime(t)}`; return d <= 0 ? h : d === 1 ? `ayer ${h}` : d < 7 ? `el ${DAYS[weekday(t) - 1]} ${h}` : `el ${fmtDate(t, { day: 'numeric', month: 'long' })} ${h}`; };
/** Por qué se le pregunta, en una o dos frases. `usual` solo si de verdad se sabe cuánto suele demorar. */
export function whyText(h: Hours, start: number, now: number, usual?: number): string {
  const total = duration(now - start), out: string[] = []; if (h.why === 'salto') out.push(`Marcaste ${h.n === 1 ? 'una serie' : `${h.n} series`} ${duration(h.gap!)} después que las demás. Parece que terminaste ${whenText(h.last!, now)}.`); else if (h.why === 'tarde') out.push(`Tu última serie fue ${whenText(h.last!, now)}.`); else if (h.why === 'largo') out.push(h.end >= now ? `Llevas ${total}. ¿Está bien?` : usual ? `Quedaría en ${total}, y sueles demorar ${duration(usual)}.` : `Quedaría en ${total}, que es mucho para un entreno.`);
  if (h.first != null) out.push(`Lo abriste ${whenText(start, now)}, pero la primera serie fue a las ${fmtTime(h.first)}.`); return out.join(' ');
}

// ---- cambiar la hora a mano ----
const at = (day: number, hm: string) => { const [h, m] = hm.split(':').map(Number), d = new Date(day); d.setHours(h || 0, m || 0, 0, 0); return d.getTime(); }, next = (t: number, n: number) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
/** Esa hora, después del inicio: si ya pasó, es la del día siguiente. */
export const endAt = (start: number, hm: string) => { const t = at(start, hm); return t > start ? t : at(next(start, 1), hm); };
/** Esa hora, antes del término y lo más cerca posible de la que había. */
export const startAt = (start: number, end: number, hm: string) => [-1, 0, 1].map(n => at(next(start, n), hm)).filter(t => t < end).sort((a, b) => Math.abs(a - start) - Math.abs(b - start))[0] ?? start;
/** De a cinco minutos y en números redondos: de 20:11 sube a 20:15 o baja a 20:10. */
export const nudge = (t: number, d: 1 | -1) => { const k = 5 * MIN; return d > 0 ? (Math.floor(t / k) + 1) * k : (Math.ceil(t / k) - 1) * k; };
