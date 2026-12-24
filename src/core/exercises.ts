/** Biblioteca de ejercicios + los que crea la persona. */
// @ts-ignore: la biblioteca es JavaScript
import { EX, MUS, GRP } from '../engine/library';
import { GROUP } from '../engine/muscles';
import { FIELDS, type CustomExercise, type Field, type Metric } from './types';
import { norm } from './util';

export interface Exercise { id: string; name: string; group: string; gear: string; metric: Metric; /** músculos finos o zonas, por rol */ main: string[]; help: string[]; hold: string[]; anim: any | null; /** ejercicio de la biblioteca cuya imagen usa */ pic: string | null; steps: string[]; errors: string[]; alias: string[]; custom?: boolean; gone?: boolean; note?: string; /** se hace un lado y después el otro */ side?: boolean }
/** Movilidad y postura: se registra, pero no busca récords ni suma series de músculo. */
export const soft = (e: Pick<Exercise, 'group'>) => e.group === 'movilidad';
/** Lo que se anota en cada serie. En movilidad no hay peso. */
export const fieldsOf = (e: Exercise): Field[] => (soft(e) ? FIELDS[e.metric].filter(f => f !== 'kg') : FIELDS[e.metric]);
const METRIC: Record<string, Metric> = { w: 'weight', bw: 'body', t: 'time', c: 'cardio' };
export const GROUPS: Record<string, string> = GRP;
export const ZONES: Record<string, string> = MUS;
export const MUSCLE_NAMES: Record<string, string> = {
  pecho_sup: 'Pecho superior', pecho_med: 'Pecho medio', serrato: 'Serrato', recto_abd: 'Recto abdominal', oblicuos: 'Oblicuos', dorsal: 'Dorsales', espalda_media: 'Espalda media', trap_sup: 'Trapecio superior', trap_med: 'Trapecio medio', trap_inf: 'Trapecio inferior', lumbar: 'Lumbares',
  gluteo_mayor: 'Glúteo mayor', gluteo_medio: 'Glúteo medio', tfl: 'Tensor de la fascia lata', delt_ant: 'Hombro anterior', delt_lat: 'Hombro lateral', delt_post: 'Hombro posterior', braquial: 'Braquial', tri_larga: 'Tríceps, cabeza larga', tri_lat: 'Tríceps, cabeza lateral', braquiorradial: 'Braquiorradial',
  flexores: 'Flexores del antebrazo', extensores: 'Extensores del antebrazo', recto_fem: 'Recto femoral', vasto_ext: 'Cuádriceps externo', vasto_int: 'Cuádriceps interno', aductores: 'Aductores', isquio_lat: 'Isquiotibial externo', isquio_med: 'Isquiotibial interno', gemelos: 'Gemelos', soleo: 'Sóleo', tibial: 'Tibial anterior', cuello_ant: 'Cuello anterior', cuello_post: 'Cuello posterior',
};
export const muscleName = (k: string) => MUSCLE_NAMES[k] || ZONES[k] || k;
export const zoneOf = (k: string) => GROUP[k] || k;
export const LIBRARY: Exercise[] = EX.map((e: any): Exercise => ({ id: e.id, name: e.n, group: e.g, gear: e.q || '', metric: METRIC[e.ty || 'w'], main: e.r3?.m || e.m || [], help: e.r3?.m2 || e.m2 || [], hold: e.r3?.m3 || [], anim: e.a, pic: e.id, steps: e.s || [], errors: e.e || [], alias: e.al || [], ...(e.one ? { side: true } : {}) }));
export const BY_ID = new Map(LIBRARY.map(e => [e.id, e]));
export const ALIAS = new Map<string, string>();
for (const e of LIBRARY) for (const a of [e.name, ...e.alias]) { const k = norm(a); if (k && !ALIAS.has(k)) ALIAS.set(k, e.id); }

/** El de la biblioteca que se llama así, con o sin lo que va entre paréntesis. */
export const byName = (raw: string): string | undefined => ALIAS.get(norm(raw)) || ALIAS.get(norm(raw.replace(/\(.*?\)/g, '')));
const timed = (m: Metric) => m === 'time' || m === 'cardio';
/** Un ejercicio propio que en realidad ya viene en la biblioteca: se llama igual y se anota parecido. */
export function twinOf(c: CustomExercise): Exercise | undefined { const e = c.apart ? undefined : BY_ID.get(byName(c.name) || ''); return e && timed(e.metric) === timed(c.metric) ? e : undefined; }
export function fromCustom(c: CustomExercise): Exercise { const t = twinOf(c), b = c.like ? BY_ID.get(c.like) : t; return { id: c.id, name: c.name || 'Ejercicio', group: c.group && c.group !== 'otro' ? c.group : t?.group || 'otro', gear: c.gear || '', metric: c.metric, main: c.muscles.length ? c.muscles : b?.main || [], help: c.muscles.length ? [] : b?.help || [], hold: [], anim: b?.anim ?? null, pic: b?.id ?? null, steps: [], errors: [], alias: [], custom: true, note: c.note }; }
export function resolve(id: string, customs: Record<string, CustomExercise>): Exercise {
  const e = BY_ID.get(id); if (e) return e; const c = customs[id]; if (c) return fromCustom(c);
  return { id, name: 'Ejercicio borrado', group: 'otro', gear: '', metric: 'weight', main: [], help: [], hold: [], anim: null, pic: null, steps: [], errors: [], alias: [], gone: true };
}
const hay = new Map<string, string>();
export const searchText = (e: Exercise) => { let h = e.custom ? undefined : hay.get(e.id); if (!h) { h = norm([e.name, ...e.alias, e.gear, GROUPS[e.group], ...[...e.main, ...e.help].flatMap(m => [muscleName(m), ZONES[zoneOf(m)] || ''])].join(' ')); if (!e.custom) hay.set(e.id, h); } return h; };
/** Busca por palabras sueltas en cualquier orden; el nombre que parte igual va primero. */
export function search(list: Exercise[], q: string): Exercise[] {
  const t = norm(q); if (!t) return list; const w = t.split(' ');
  return list.map(e => { const h = searchText(e), n = norm(e.name); if (!w.every(x => h.includes(x))) return null; return { e, s: (n.startsWith(t) ? 0 : n.includes(t) ? 1 : w.every(x => n.includes(x)) ? 2 : 3) }; }).filter(Boolean).sort((a, b) => a!.s - b!.s).map(x => x!.e);
}
/** Alternativas si la máquina está ocupada: mismos músculos principales, distinto equipo. */
export function similar(e: Exercise, all: Exercise[], n = 6): Exercise[] {
  const z = (l: string[]) => new Set(l.map(zoneOf)), a = z(e.main), b = z(e.help);
  return all.filter(x => x.id !== e.id && x.metric !== 'cardio' && !x.gone && soft(x) === soft(e)).map(x => { const m = z(x.main); let s = 0; for (const k of m) s += a.has(k) ? 3 : b.has(k) ? 0.5 : -1.2; for (const k of e.main) if (x.main.includes(k)) s += 1; if (x.gear !== e.gear) s += 0.3; if (x.group === e.group) s += 0.4; return { x, s }; }).filter(o => o.s > 2.4).sort((p, q) => q.s - p.s).slice(0, n).map(o => o.x);
}
/** Equipo con el que se calcula el salto de peso. */
export function increment(e: Exercise): number { if (e.group === 'cuello') return 1.25; const g = norm(e.gear); if (/mancuerna/.test(g)) return 2; if (/maquina|polea|smith/.test(g)) return 5; return 2.5; }
/** Barra con discos a los dos lados: se pueden calcular los discos. */
export const usesBar = (e: Exercise) => /^barra( z| hexagonal| y (banco|soportes).*)?$/i.test(e.gear) || /smith/i.test(e.gear);
