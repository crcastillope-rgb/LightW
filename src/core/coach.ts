/** Entrenador: qué peso y cuántas repeticiones intentar hoy, y qué está pasando con tu progreso.
    Regla base: doble progresión. Primero subes repeticiones dentro del rango; al llegar arriba, subes el peso. */
import type { ExercisePrefs, SetData } from './types';
import { increment, soft, usesBar, zoneOf, type Exercise } from './exercises';
import { e1rm, isWork, muscleSets, sameSet, between, type Entry, type Index, type Resolve } from './stats';
import { fit, fromUnit, toUnit, type Unit } from './units';
import { addDays, clamp, daysBetween, fmtKg, median, plural, round, startOfWeek } from './util';

export type Move = 'up' | 'rep' | 'same' | 'back' | 'new';
export interface Target extends SetData { move: Move }
export interface Advice { move: Move; title: string; why: string; sets: (Target | null)[] }

/** «8–12», «6 a 8», «10 por pierna» → [mínimo, máximo] */
export function parseRange(s?: string): [number, number] | null { const m = String(s || '').match(/\d+/g); if (!m) return null; const a = +m[0], b = m[1] ? +m[1] : a; return a <= b ? [a, b] : [b, a]; }
/** El salto de peso que de verdad usa la persona en ese ejercicio, en la unidad en que lo anota. */
export function stepOf(e: Exercise, h: Entry[], p?: ExercisePrefs, u: Unit = 'kg'): number {
  if (p?.step) return toUnit(p.step, u); const lb = u === 'lb', k = [...new Set(h.slice(0, 14).flatMap(x => x.sets.filter(isWork).map(s => toUnit(fit(s.kg || 0, u), u))))].filter(Boolean).sort((a, b) => a - b), d: Record<string, number> = {};
  for (let i = 1; i < k.length; i++) { const x = round(k[i] - k[i - 1], 0.25); if (x >= (lb ? 2 : 1) && x <= (lb ? 25 : 10)) d[x] = (d[x] || 0) + 1; } const b = lb ? (increment(e) >= 5 ? 10 : increment(e) < 2 ? 2.5 : 5) : increment(e), l = Object.entries(d).sort((x, y) => y[1] - x[1] || +x[0] - +y[0])[0]; return l && l[1] >= 2 ? Math.min(+l[0], e.group === 'cuello' ? b * 2 : Math.max(b, lb ? 10 : 5)) : b;
}
const topKg = (sets: SetData[]) => Math.max(0, ...sets.filter(isWork).map(s => s.kg || 0));
const strip = (s: SetData): SetData => { const o: SetData = { kind: s.kind }; for (const k of ['kg', 'reps', 'secs', 'mins', 'km'] as const) if (s[k] != null) o[k] = s[k]; return o; };

/** `u`: la unidad en que se anota. En libras el consejo se piensa en libras, para proponer pesos que existan, y se devuelve en kilos. */
export function advise(e: Exercise, h: Entry[], plan: SetData[], range?: string, prefs?: ExercisePrefs, now = Date.now(), u: Unit = 'kg'): Advice {
  const step = stepOf(e, h, prefs, u); if (u === 'lb') { const F = new Map<number, number>(), f = <T extends SetData>(s: T): T => { if (s.kg == null) return s; const v = toUnit(s.kg, 'lb'); F.set(v, toUnit(fit(s.kg, 'lb'), 'lb')); return { ...s, kg: v }; }, a = think(e, h.slice(0, 14).map(x => ({ ...x, sets: x.sets.map(f) })), plan.map(f), range, now, u, step, n => F.get(n) ?? n); return { ...a, sets: a.sets.map(s => (s && s.kg != null ? { ...s, kg: fromUnit(s.kg, 'lb') } : s)) }; }
  return think(e, h, plan, range, now, u, step);
}
function think(e: Exercise, h: Entry[], plan: SetData[], range: string | undefined, now: number, u: Unit, step: number, /** lo que se hizo en kilos se propone en un peso que exista en libras */ real = (n: number) => n): Advice {
  const last = h[0], base = plan.map((s, j) => { const p = last ? sameSet(last.sets, plan, j) : null, v = p || (s.kg != null || s.reps != null || s.secs != null || s.mins != null ? s : null); return v ? ({ ...strip(v), ...(v.kg != null ? { kg: real(v.kg) } : {}), kind: s.kind, move: 'same' } as Target) : null; });
  if (soft(e)) return { move: 'same', title: 'Lento y sin dolor', why: `Aquí no hay que superarse: basta con hacerlo bien.${e.side ? ' Haz un lado y después el otro.' : ''}`, sets: base };
  if ((!last || !last.best) && e.group === 'cuello' && e.metric === 'weight') return { move: 'new', title: 'Parte sin disco o con el más chico', why: 'El cuello se adapta más lento que el resto. Haz las primeras sesiones livianas y sube de a poco.', sets: base };
  if (!last || !last.best) return { move: 'new', title: 'Primera vez con este ejercicio', why: { weight: 'Elige un peso con el que te queden 2 o 3 repeticiones de sobra. Desde la próxima vez te digo cuánto subir.', body: 'Haz las que puedas con buena técnica y para cuando te quede una de sobra. La próxima vez te propongo cuántas intentar.', time: 'Aguanta mientras mantengas la postura y anota los segundos. La próxima vez te propongo cuánto sumar.', cardio: 'Anota los minutos y, si la máquina lo muestra, la distancia.' }[e.metric], sets: base };
  if (e.metric === 'cardio') return { move: 'same', title: 'Repite lo de la última vez o suma un minuto', why: '', sets: base };
  if (e.metric === 'time') { const b = last.best.secs || 0, sets = base.map(s => (s && isWork(s) && s.secs ? { ...s, secs: s.secs + 5, move: 'rep' as Move } : s)); return { move: 'rep', title: `Intenta ${b + 5} segundos`, why: `La última vez aguantaste ${b} s.`, sets }; }
  const away = daysBetween(last.t, now), kg0 = topKg(last.sets), weighted = kg0 > 0, heavy = (s: SetData) => isWork(s) && (weighted ? (s.kg || 0) >= kg0 * 0.97 : true), key = last.sets.filter(heavy), r0 = Math.min(...key.map(s => s.reps || 0)), rBest = Math.max(...key.map(s => s.reps || 0));
  // rango: el de la rutina o el que la persona suele hacer con su peso más alto
  const typical = Math.round(median(h.slice(0, 8).map(x => { const k = topKg(x.sets); return Math.min(...x.sets.filter(s => isWork(s) && (s.kg || 0) >= k * 0.97).map(s => s.reps || 0)); }).filter(x => x > 0))) || r0 || 8;
  const pr = parseRange(range), lo = pr ? pr[0] : Math.max(1, typical - 1), hi = pr ? (pr[1] > pr[0] ? pr[1] : pr[0] + 2) : typical + (typical >= 10 ? 3 : 2);
  const kgs = (n: number) => `${fmtKg(n)} ${u}`, apply = (f: (s: Target) => Target): (Target | null)[] => base.map(s => (s && heavy(s) ? f(s) : s));
  const ref = `${weighted ? kgs(kg0) + ' × ' : ''}${key.map(s => s.reps ?? '–').join(', ')}${weighted ? '' : ' repeticiones'}`;
  if (weighted && away > 20) { const kg = round(kg0 * 0.9, step) || kg0; return { move: 'back', title: `Vuelve suave: ${kgs(kg)}`, why: `Llevas ${plural(Math.round(away / 7), 'semana', 'semanas')} sin este ejercicio. Parte con un 10 % menos.`, sets: apply(s => ({ ...s, kg: round((s.kg || 0) * 0.9, step) || s.kg, move: 'back' })) }; }
  const s3 = h.slice(0, 4).map(x => x.score); if (weighted && s3.length === 4 && s3[0] < s3[1] * 0.985 && s3[1] < s3[2] * 0.995 && s3[2] <= s3[3] && s3[0] < s3[3] * 0.94) { const kg = round(kg0 * 0.92, step); return { move: 'back', title: `Descarga: ${kgs(kg)}`, why: 'Llevas varias sesiones bajando. Una semana más liviana te ayuda a volver a subir.', sets: apply(s => ({ ...s, kg: round((s.kg || 0) * 0.92, step), move: 'back' })) }; }
  if (!weighted) { return { move: 'rep', title: `Intenta ${plural(rBest + 1, 'repetición', 'repeticiones')}`, why: `La última vez hiciste ${ref}.`, sets: apply(s => ({ ...s, reps: (s.reps || 0) + 1, move: 'rep' })) }; }
  if (r0 >= hi) {
    const kg = round(real(kg0) + step, 0.25), need = Math.ceil(30 * (e1rm(kg0, r0) / kg - 1)), reps = clamp(need, Math.min(lo, r0), r0);
    return { move: 'up', title: `Sube a ${kgs(kg)}`, why: `La última vez hiciste ${ref}: ya llegaste arriba de tu rango (${lo}–${hi}).`, sets: apply(s => ({ ...s, kg: round((s.kg || 0) + step, 0.25), reps: Math.min(s.reps || reps, reps), move: 'up' })) };
  }
  const goal = Math.min(hi, r0 + 1); return { move: 'rep', title: `Intenta ${kgs(real(kg0))} × ${goal}`, why: `La última vez hiciste ${ref}. Suma una repetición${goal < hi ? '' : ' y la próxima subes a ' + kgs(round(real(kg0) + step, 0.25))}.`, sets: apply(s => { const n = Math.min(Math.max(hi, s.reps || 0), (s.reps || 0) + 1); return { ...s, reps: n, move: n > (s.reps || 0) ? 'rep' : 'same' }; }) };
}

/** Series de aproximación hasta el peso de trabajo. */
export function warmup(kg: number, bar: number, step = 2.5): SetData[] {
  const out: SetData[] = []; for (const [f, reps] of [[0.45, 10], [0.65, 6], [0.82, 3]] as const) { const k = Math.max(bar, round(kg * f, step)); if (k < kg * 0.92 && (!out.length || k > out[out.length - 1].kg!)) out.push({ kind: 'warmup', kg: k, reps }); } return out;
}
/** Discos por lado. `rest` es lo que no se puede armar con los discos disponibles. */
export function platesFor(total: number, bar: number, plates: number[]) {
  let side = (total - bar) / 2; const out: number[] = []; if (side < 0) return { side: out, rest: round(total - bar, 0.01) }; for (const p of [...plates].sort((a, b) => b - a)) while (side >= p - 1e-6 && out.length < 12) { out.push(p); side -= p; } return { side: out, rest: round(side * 2, 0.01) };
}
export const barOf = (e: Exercise, p: ExercisePrefs | undefined, def: number) => (p?.bar != null ? p.bar : usesBar(e) ? (/z/i.test(e.gear.replace(/barra/i, '')) ? 10 : def) : 0);

export interface Insight { kind: 'up' | 'stall' | 'gap' | 'habit' | 'pr'; title: string; text: string; ex?: string; zone?: string }
/** Lo más útil que dicen tus últimas 8 semanas. */
export function insights(ix: Index, r: Resolve, goal: number, now = Date.now()): Insight[] {
  const out: Insight[] = [], from = addDays(startOfWeek(now), -56), moves: { ex: string; d: number; n: number; since: number }[] = [];
  for (const [ex, all] of ix.byEx) {
    const e = r(ex); if (e.metric !== 'weight' || e.gone) continue; const l = all.filter(x => x.t >= from && x.score > 0); if (l.length < 4) continue; const h = Math.max(2, Math.floor(l.length / 3)), a = Math.max(...l.slice(-h).map(x => x.score)), b = Math.max(...l.slice(0, h).map(x => x.score)); moves.push({ ex, d: b / a - 1, n: l.length, since: l.filter(x => x.t > ix.best.get(ex)!.t).length });
  }
  const up = moves.filter(m => m.d > 0.02).sort((a, b) => b.d - a.d)[0]; if (up) out.push({ kind: 'up', ex: up.ex, title: `${r(up.ex).name}: +${Math.round(up.d * 100)} %`, text: 'Es lo que más subió en las últimas 8 semanas.' });
  /* al cuello no se le apura */ const st = moves.filter(m => m.d < 0.01 && m.n >= 5 && m.since >= 4 && r(m.ex).group !== 'cuello').sort((a, b) => b.n - a.n)[0]; if (st) out.push({ kind: 'stall', ex: st.ex, title: `${r(st.ex).name} está estancado`, text: `Llevas ${plural(st.since, 'sesión', 'sesiones')} sin superar tu mejor marca. Prueba más repeticiones con menos peso o cámbialo por 4 semanas.` });
  const l4 = between(ix.list, addDays(startOfWeek(now), -28), now); if (l4.length >= 4) {
    const z = muscleSets(l4, r).zone, wk = Math.max(1, Math.min(4, Math.ceil(daysBetween(l4[l4.length - 1].start, now) / 7))), low = ['pecho', 'espalda', 'hombro', 'cuadriceps', 'femoral', 'gluteo', 'biceps', 'triceps', 'pantorrilla', 'abdomen'].map(k => ({ k, n: (z[k] || 0) / wk })).sort((a, b) => a.n - b.n)[0];
    if (low.n < 6) out.push({ kind: 'gap', zone: low.k, title: `Falta trabajo de ${({ pecho: 'pecho', espalda: 'espalda', hombro: 'hombros', cuadriceps: 'cuádriceps', femoral: 'femorales', gluteo: 'glúteos', biceps: 'bíceps', triceps: 'tríceps', pantorrilla: 'pantorrillas', abdomen: 'abdomen' } as Record<string, string>)[low.k]}`, text: `${Math.round(low.n) < 1 ? 'No haces casi ninguna serie' : Math.round(low.n) === 1 ? 'Haces cerca de una serie' : `Haces unas ${Math.round(low.n)} series`} por semana. Para crecer se suele recomendar entre 10 y 20.` });
    const d = new Set(l4.map(w => new Date(w.start).toDateString())).size / wk; if (d >= goal - 0.3) out.push({ kind: 'habit', title: 'Vas cumpliendo tu meta', text: `Promedias ${fmtKg(Math.round(d * 10) / 10)} días por semana en el último mes.` });
  }
  return out;
}
export const zonesOf = (e: Exercise) => [...new Set(e.main.map(zoneOf))];
