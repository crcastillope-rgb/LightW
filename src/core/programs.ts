/** Planes listos para empezar. Cada ejercicio: [id, series, rango, descanso en segundos]. */
import type { Routine } from './types';
import { parseRange } from './coach';
import { uid } from './util';
type Row = [string, number, string, number, /** segundos, si se aguanta */ number?];
export interface Program { id: string; name: string; days: number; text: string; /** se suma a lo que ya haces, no lo reemplaza */ extra?: true; plan: { name: string; days: number[]; rows: Row[] }[] }
const push: Row[] = [['bench', 4, '6–8', 150], ['incline_db', 3, '8–10', 120], ['ohp', 3, '6–8', 120], ['lateral', 4, '12–15', 60], ['rope_pushdown', 3, '10–12', 60], ['overhead_ext', 3, '10–12', 60]];
const pull: Row[] = [['pullup', 4, '6–10', 120], ['bb_row', 4, '6–8', 120], ['latpull', 3, '10–12', 90], ['face_pull', 3, '12–15', 60], ['bb_curl', 3, '8–10', 60], ['hammer', 3, '10–12', 60]];
const legA: Row[] = [['squat', 4, '6–8', 150], ['legpress', 3, '10–12', 120], ['rdl', 3, '8–10', 120], ['legext', 3, '12–15', 60], ['calf', 4, '12–15', 60], ['knee_raise', 3, '12–15', 60]];
const legB: Row[] = [['deadlift', 3, '5–6', 180], ['hack', 3, '8–10', 120], ['hipthrust', 4, '8–10', 120], ['legcurl', 3, '10–12', 90], ['abductor', 3, '15–20', 60], ['calf', 4, '12–15', 60]];
export const PROGRAMS: Program[] = [
  { id: 'full3', name: 'Cuerpo completo', days: 3, text: 'Tres días. Ideal para partir o si tienes poco tiempo.', plan: [
    { name: 'Cuerpo completo A', days: [1], rows: [['squat', 3, '6–8', 150], ['bench', 3, '6–8', 150], ['cable_row', 3, '10–12', 90], ['lateral', 3, '12–15', 60], ['bb_curl', 2, '10–12', 60], ['plank', 3, '', 60]] },
    { name: 'Cuerpo completo B', days: [3], rows: [['rdl', 3, '8–10', 120], ['ohp', 3, '6–8', 120], ['latpull', 3, '8–10', 90], ['legpress', 3, '10–12', 120], ['pushdown', 2, '10–12', 60], ['calf', 3, '12–15', 60]] },
    { name: 'Cuerpo completo C', days: [5], rows: [['hack', 3, '8–10', 120], ['incline_db', 3, '8–10', 120], ['bb_row', 3, '8–10', 120], ['legcurl', 3, '10–12', 90], ['face_pull', 3, '12–15', 60], ['knee_raise', 3, '10–15', 60]] }] },
  { id: 'ul4', name: 'Torso y pierna', days: 4, text: 'Cuatro días. Cada músculo dos veces por semana.', plan: [
    { name: 'Torso A', days: [1], rows: [['bench', 4, '6–8', 150], ['bb_row', 4, '6–8', 120], ['db_shoulder', 3, '8–10', 90], ['latpull', 3, '10–12', 90], ['lateral', 3, '12–15', 60], ['bb_curl', 3, '8–10', 60], ['pushdown', 3, '10–12', 60]] }, { name: 'Pierna A', days: [2], rows: legA },
    { name: 'Torso B', days: [4], rows: [['incline_bar', 4, '6–8', 150], ['pullup', 4, '6–10', 120], ['cable_cross', 3, '12–15', 60], ['cable_row', 3, '10–12', 90], ['face_pull', 3, '12–15', 60], ['hammer', 3, '10–12', 60], ['skull', 3, '8–10', 60]] }, { name: 'Pierna B', days: [5], rows: legB }] },
  { id: 'split5', name: 'Pierna, pecho y espalda', days: 5, text: 'Cinco días. Un grupo grande por sesión y pierna dos veces.', plan: [
    { name: 'Pierna A', days: [1], rows: legA }, { name: 'Pecho, hombro y tríceps', days: [2], rows: [['bench', 4, '6–8', 150], ['incline_db', 3, '8–10', 120], ['pecdeck', 3, '12–15', 90], ['ohp', 3, '6–8', 120], ['lateral', 4, '12–15', 60], ['pushdown', 3, '10–12', 60]] }, { name: 'Espalda y bíceps', days: [3], rows: pull }, { name: 'Pierna B', days: [4], rows: legB }, { name: 'Torso', days: [5], rows: [['incline_bar', 4, '6–8', 150], ['cs_row', 4, '8–10', 120], ['dips', 3, '8–12', 90], ['latpull_close', 3, '10–12', 90], ['lateral_cable', 3, '12–15', 60], ['cable_curl', 3, '10–12', 60]] }] },
  { id: 'ppl6', name: 'Empuje, tirón y pierna', days: 6, text: 'Seis días. Mucho volumen: para quien ya lleva tiempo entrenando.', plan: [
    { name: 'Empuje A', days: [1], rows: push }, { name: 'Tirón A', days: [2], rows: pull }, { name: 'Pierna A', days: [3], rows: legA }, { name: 'Empuje B', days: [4], rows: [['incline_bar', 4, '6–8', 150], ['db_bench', 3, '8–10', 120], ['cable_cross', 3, '12–15', 60], ['db_shoulder', 3, '8–10', 90], ['lateral_cable', 4, '12–15', 60], ['skull', 3, '8–10', 60]] }, { name: 'Tirón B', days: [5], rows: [['deadlift', 3, '5–6', 180], ['latpull', 4, '8–10', 90], ['cs_row', 3, '8–10', 90], ['rear_fly', 3, '12–15', 60], ['cable_curl', 3, '10–12', 60], ['wrist_ext', 3, '12–15', 60]] }, { name: 'Pierna B', days: [6], rows: legB }] },
  { id: 'espalda', name: 'Espalda y postura', days: 3, extra: true, text: 'Unos 20 minutos para mover la espalda y fortalecer lo que sostiene los hombros. En tu casa, con una colchoneta y una banda elástica.', plan: [
    { name: 'Espalda y postura', days: [1, 3, 5], rows: [['pelvic_tilt', 2, '10', 20], ['cat_camel', 2, '10', 20], ['bird_dog', 2, '8–10', 30], ['open_book', 1, '8–10', 30], ['side_stretch', 3, '', 15, 20], ['scap_squeeze', 2, '10', 20], ['band_er', 2, '10–12', 30]] }] },
];
export function programRoutines(p: Program, order: number, metric: (id: string) => string): Routine[] {
  const now = Date.now(); return p.plan.map((r, i) => ({ id: 'r' + uid() + i, name: r.name, folder: p.name, days: r.days, order: order + i + 1, created: now, updated: now, items: r.rows.map(([ex, n, range, rest, secs]) => ({ ex, rest, ...(range ? { range } : {}), sets: Array.from({ length: n }, () => ({ kind: 'normal' as const, ...(metric(ex) === 'time' ? { secs: secs ?? 40 } : { reps: parseRange(range)?.[0] }) })) })) }));
}
