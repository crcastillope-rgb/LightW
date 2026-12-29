/** Las rutas que ya hiciste y las marcas que lograste en cada una. */
import { fmt0 } from '../core/util';
import type { Workout } from '../core/types';
import { index } from '../data/store';
import type { Route } from './calc';
import { clock, kmText, MARK } from './texto';

export type Trip = Workout & { route: Route };
export const trips = (): Trip[] => index.value.list.filter((w): w is Trip => !!w.route);
export interface Mark { t: string; v: string; was: string }
/** Marcas que esta ruta le ganó a todas las anteriores de la misma actividad. */
export function marksOf(w: Trip): Mark[] {
  const old = trips().filter(x => x.route.sport === w.route.sport && x.start < w.start && x.id !== w.id), o: Mark[] = [], r = w.route; if (!old.length) return o; const max = (f: (q: Route) => number | undefined) => Math.max(0, ...old.map(x => f(x.route) || 0)), top = (t: string, f: (q: Route) => number | undefined, show: (n: number) => string, least: number) => { const a = f(r) || 0, b = max(f); if (b > 0 && a > b * 1.005 && a >= least) o.push({ t, v: show(a), was: show(b) }); };
  top('Tu ruta más larga', q => q.m, n => `${kmText(n)} km`, 1500); if (r.sport !== 'correr') { top('La vez que más subiste', q => q.up, n => `${fmt0(n)} m`, 100); top('Lo más alto que has llegado', q => q.hi, n => `${fmt0(n)} m`, 300); }
  for (const [m, s] of r.top || []) { const b = old.flatMap(x => x.route.top || []).filter(x => x[0] === m).map(x => x[1]); if (b.length && s < Math.min(...b)) o.push({ t: `Tu mejor ${MARK[m] || `${kmText(m, 0)} km`}`, v: clock(s), was: clock(Math.min(...b)) }); } return o;
}
