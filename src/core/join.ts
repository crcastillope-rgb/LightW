/** Juntar ejercicios propios con el de la biblioteca que es el mismo. Nada se pierde: cambia a cuál pertenece cada registro. */
import { BY_ID } from './exercises';
import type { AppData, Metric, SetData } from './types';

/** El cardio se anota en minutos y lo que se aguanta, en segundos. */
const conv = <T extends SetData>(s: T, to: Metric): T => {
  if (to === 'cardio' && s.secs && !s.mins) { const { secs, ...r } = s; return { ...r, mins: Math.round(secs / 6) / 10 } as T; }
  if (to === 'time' && s.mins && !s.secs) { const { mins, ...r } = s; return { ...r, secs: Math.round(mins * 60) } as T; } return s;
};
/** `pairs`: del ejercicio propio al de la biblioteca. Lo que no cambia queda siendo el mismo objeto. */
export function joinInto(d: AppData, pairs: Record<string, string>): AppData {
  const P = new Map(Object.entries(pairs).filter(([k, v]) => d.customs[k] && BY_ID.has(v)).map(([k, v]) => [k, BY_ID.get(v)!])); if (!P.size) return d;
  const move = <T extends { items: { ex: string; sets: (SetData & { plan?: SetData })[] }[] }>(x: T): T => (x.items.some(i => P.has(i.ex)) ? { ...x, items: x.items.map(i => { const e = P.get(i.ex); return e ? { ...i, ex: e.id, sets: i.sets.map(s => { const n = conv(s, e.metric); return n.plan ? { ...n, plan: conv(n.plan, e.metric) } : n; }) } : i; }) } : x);
  const each = <T extends Parameters<typeof move>[0]>(m: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(m).map(([k, x]) => [k, move(x)]));
  const ex = { ...d.profile.ex }, customs = { ...d.customs }; for (const [k, e] of P) { delete customs[k]; if (ex[k]) { ex[e.id] = { ...ex[k], ...ex[e.id] }; delete ex[k]; } }
  const goals = d.profile.goals?.filter(g => !(g.secs && P.get(g.ex)?.metric === 'cardio')).map(g => (P.has(g.ex) ? { ...g, ex: P.get(g.ex)!.id } : g));
  return { ...d, routines: each(d.routines), workouts: each(d.workouts), customs, live: d.live && move(d.live), profile: { ...d.profile, ex, ...(goals ? { goals } : {}) } };
}
