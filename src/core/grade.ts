/** Nota del entreno, de 1,0 a 7,0: 4,0 por ir + hasta 1,5 por completar + hasta 1,0 por superarte (en proporción a lo que completaste) + hasta 0,5 por récords. */
import type { Workout } from './types';
import { score, isWork, lastSets, type Index, type Resolve } from './stats';
import { soft } from './exercises';
import { clamp, joinY, plural } from './util';
export interface Grade { q: number; done: number; known: boolean; up: number; same: number; total: number; prs: number }
export function gradeOf(w: Workout, ix: Index, r: Resolve, bw = 75): Grade {
  const done = clamp(w.done ?? 1, 0, 1), prs = ix.prs.get(w.id)?.length || 0; let up = 0, same = 0, down = 0;
  for (const ex of new Set(w.items.map(i => i.ex))) { if (soft(r(ex))) continue; const m = r(ex).metric, top = (l: any[]) => Math.max(0, ...l.filter(isWork).map(s => score(m, s, bw))), a = top(w.items.filter(i => i.ex === ex).flatMap(i => i.sets)), p = lastSets(ix, ex, w.id, w.start), b = p ? top(p.sets) : 0; if (!a || !b) continue; if (a > b * 1.005) up++; else if (a >= b * 0.995) same++; else down++; }
  const n = up + same + down, k = n ? (up + same * 0.5) / n : 0.5; return { q: Math.min(7, Math.round((4 + (1.5 + k) * done + Math.min(0.5, 0.25 * prs)) * 10) / 10), done, known: w.done != null, up, same, total: n, prs };
}
export const gradeText = (q: number) => q.toFixed(1).replace('.', ',');
export const gradeWord = (q: number) => (q >= 7 ? 'Nota máxima' : q >= 6 ? 'Muy bueno' : q >= 5 ? 'Bueno' : 'Suficiente');
export function gradeWhy(g: Grade): string {
  const p: string[] = []; if (g.known) p.push(g.done >= 1 ? 'hiciste todas las series' : `hiciste el ${Math.round(g.done * 100)} % de las series`);
  if (g.total) p.push(g.up ? `superaste tu última vez en ${g.up} de ${plural(g.total, 'ejercicio', 'ejercicios')}` : g.same ? `igualaste tu última vez en ${g.same} de ${plural(g.total, 'ejercicio', 'ejercicios')}` : 'no superaste tu última vez'); if (g.prs) p.push(`lograste ${plural(g.prs, 'récord', 'récords')}`); return joinY(p);
}
