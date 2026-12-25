/** Agua: cuánto conviene, cuánto llevas y cuándo recordarlo. Todo en mililitros y en minutos del día. Las fuentes están en la guía (screens/agua).
    Reglas de la casa: tomar de más no da nada (no hay premios ni rachas), los avisos se callan al cumplir la meta y si alguien anota demasiado en poco rato se le dice. */
import type { WaterDay, WaterLog, WaterPrefs } from './types';

export const WATER: WaterPrefs = { on: true, train: true, cup: 250, every: 120, from: 9 * 60, to: 21 * 60, gym: 15 };
/** Lo que conviene beber en un día normal (EFSA: 2,5 L un hombre y 2 L una mujer contando la comida, que pone cerca del 20 %) y lo extra si entrenas. */
export const BASE = 2000, EXTRA = 500, /** unos sorbos entre series */ SIP = 150, /** tope que se puede anotar en un día */ DAY_CAP = 10000, /** nunca más que esto en una hora (NIOSH) */ HOUR_MAX = 1400, /** desde aquí ya no se recuerda */ HOUR_SOFT = 900, /** días con el detalle por hora */ KEEP = 40;

export const minuteOf = (t: number) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
export const clockOf = (m: number) => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`;
export const goalOf = (p: WaterPrefs, trains: boolean, base = BASE) => (p.goal ?? base) + (p.train && trains ? EXTRA : 0);
/** «1,25 L» o «250 ml». */
export const litres = (ml: number) => (Math.round(ml / 10) / 100).toLocaleString('es-CL', { maximumFractionDigits: 2 });
export const amount = (ml: number) => (ml < 1000 ? `${Math.round(ml)} ml` : `${litres(ml)} L`);

const total = (l: [number, number][]) => l.reduce((a, x) => a + x[1], 0);
/** Suma (o resta, si es negativo) en un día. Devuelve un registro nuevo. */
export function pour(log: WaterLog, day: string, ml: number, minute: number): WaterLog {
  const d = log[day] || { ml: 0 }, to = Math.min(DAY_CAP, Math.max(0, Math.round(d.ml + ml))), real = to - d.ml; if (!real) return log; let l: [number, number][] = [...(d.l || [])];
  if (real > 0) l.push([minute, real]); else for (let left = -real; left > 0 && l.length; ) { const e = l[l.length - 1], k = Math.min(left, e[1]); left -= k; if (k >= e[1]) l = l.slice(0, -1); else l[l.length - 1] = [e[0], e[1] - k]; }
  return trim(put(log, day, { ml: to, l }), day);
}
/** Quita una anotación por su lugar en la lista. */
export function drop(log: WaterLog, day: string, i: number): WaterLog { const d = log[day], e = d?.l?.[i]; if (!d || !e) return log; return put(log, day, { ml: Math.max(0, d.ml - e[1]), l: d.l!.filter((_, k) => k !== i) }); }
const put = (log: WaterLog, day: string, d: WaterDay): WaterLog => { const o = { ...log }; if (d.ml <= 0) delete o[day]; else o[day] = { ml: d.ml, ...(d.l?.length ? { l: d.l } : {}) }; return o; };
/** De los días viejos queda solo el total. */
function trim(log: WaterLog, day: string): WaterLog { const keys = Object.keys(log).sort(), old = keys.slice(0, Math.max(0, keys.length - KEEP)).filter(k => k !== day && log[k].l); if (!old.length) return log; const o = { ...log }; for (const k of old) o[k] = { ml: o[k].ml }; return o; }

export const lastHour = (d: WaterDay | undefined, minute: number) => total((d?.l || []).filter(e => e[0] > minute - 60 && e[0] <= minute));
/** ¿Anotar esto sería pasarse de lo que el cuerpo alcanza a botar en una hora? */
export const tooFast = (d: WaterDay | undefined, minute: number, ml: number) => ml > 0 && lastHour(d, minute) + ml > HOUR_MAX;
export const lastSip = (d: WaterDay | undefined): number | null => (d?.l?.length ? d.l[d.l.length - 1][0] : null);
/** Cuánto convendría llevar a esta hora, repartido parejo entre la primera y la última. */
export const pace = (goal: number, p: WaterPrefs, minute: number) => goal * Math.min(1, Math.max(0, (minute - p.from) / Math.max(60, p.to - p.from)));
export type State = 'cero' | 'atras' | 'bien' | 'lista' | 'mucha';
export function stateOf(ml: number, goal: number, p: WaterPrefs, minute: number): State { return ml >= goal * 1.75 && ml > goal + 1000 ? 'mucha' : ml >= goal ? 'lista' : ml < pace(goal, p, minute) - p.cup ? 'atras' : ml > 0 ? 'bien' : 'cero'; }
/** Vasos que faltan para ir al día. */
export const behind = (ml: number, goal: number, p: WaterPrefs, minute: number) => Math.max(0, Math.ceil((pace(goal, p, minute) - ml) / p.cup));

/** Minuto del próximo aviso de hoy, o null si ya no toca. */
export function nextNudge(d: WaterDay | undefined, goal: number, p: WaterPrefs): number | null {
  if (!p.on || !p.every || (d?.ml || 0) >= goal) return null; const s = lastSip(d), n = s == null ? p.from : Math.max(p.from, s + p.every); return n > p.to ? null : n;
}
/** ¿Toca un aviso ahora? `said` = minuto del último aviso que ya se dio. */
export const nudgeDue = (d: WaterDay | undefined, goal: number, p: WaterPrefs, minute: number, said: number | null) => { const n = nextNudge(d, goal, p); return n != null && minute >= n && minute <= p.to && (said == null || minute - said >= p.every) && lastHour(d, minute) < HOUR_SOFT; };
/** Entre series: un sorbo cada tantos minutos de entreno, mientras no se haya pasado de la meta. */
export function sipDue(o: { d: WaterDay | undefined; goal: number; p: WaterPrefs; start: number; now: number }): boolean {
  const { d, goal, p, start, now } = o; if (!p.on || !p.gym || (d?.ml || 0) >= goal + EXTRA) return false; const m = minuteOf(now), s0 = minuteOf(start), begun = now - start > 864e5 / 2 ? 0 : s0, s = lastSip(d), from = s == null || s < begun ? (now - start) / 6e4 : m - s; return from >= p.gym && lastHour(d, m) < HOUR_SOFT;
}
/** Lo anotado mientras duró un entreno. */
export function during(log: WaterLog, start: number, end: number, key: (t: number) => string): number { const a = minuteOf(start), b = minuteOf(end), k = key(start); return key(end) === k ? total((log[k]?.l || []).filter(e => e[0] >= a && e[0] <= b)) : 0; }

/** Calendario con un aviso diario por cada hora: es la única forma de que suene con la app cerrada. */
export function calendar(p: WaterPrefs, now: number): string {
  const d = new Date(now), z = (n: number) => String(n).padStart(2, '0'), day = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}`, at = (m: number) => `${day}T${z(Math.floor(m / 60))}${z(m % 60)}00`, stamp = new Date(now).toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LightW//Agua//ES', 'CALSCALE:GREGORIAN'];
  for (let m = p.from; m <= p.to; m += p.every || 120) L.push('BEGIN:VEVENT', `UID:agua-${m}@lightw`, `DTSTAMP:${stamp}`, `DTSTART:${at(m)}`, `DTEND:${at(m + 5)}`, 'RRULE:FREQ=DAILY', 'SUMMARY:Toma un vaso de agua', 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Toma un vaso de agua', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  return [...L, 'END:VCALENDAR', ''].join('\r\n');
}

// ---- limpieza y unión ----
const nat = (x: any, lo: number, hi: number): number | undefined => (typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi ? Math.round(x) : undefined);
export function cleanWater(x: any): WaterLog {
  const o: WaterLog = {}; if (!x || typeof x !== 'object' || Array.isArray(x)) return o;
  for (const k of Object.keys(x)) { if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue; const d = x[k], ml = nat(d?.ml, 1, DAY_CAP); if (!ml) continue; const l = (Array.isArray(d.l) ? d.l : []).filter((e: any) => Array.isArray(e) && nat(e[0], 0, 1439) != null && nat(e[1], 1, DAY_CAP)).map((e: any): [number, number] => [Math.round(e[0]), Math.round(e[1])]).sort((a: number[], b: number[]) => a[0] - b[0]); o[k] = { ml, ...(l.length && Math.abs(total(l) - ml) <= 1 ? { l } : {}) }; } return o;
}
export function cleanWaterPrefs(x: any): WaterPrefs | undefined {
  if (!x || typeof x !== 'object') return undefined; const w = WATER, from = nat(x.from, 0, 1380) ?? w.from, to = nat(x.to, 60, 1439) ?? w.to, goal = nat(x.goal, 500, 6000); return { on: x.on == null ? w.on : !!x.on, ...(goal ? { goal } : {}), train: x.train == null ? w.train : !!x.train, cup: nat(x.cup, 50, 1500) ?? w.cup, every: nat(x.every, 0, 480) ?? w.every, from, to: to > from + 60 ? to : Math.min(1439, from + 720), gym: nat(x.gym, 0, 60) ?? w.gym };
}
/** Dos registros del mismo día: queda el que tiene más, porque lo normal es que uno sea una copia más vieja del otro. */
export function joinWater(a: WaterLog, b: WaterLog): WaterLog { const o = { ...a }; for (const k in b) if (!o[k] || b[k].ml > o[k].ml) o[k] = b[k]; return o; }
