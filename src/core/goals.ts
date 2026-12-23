/** Objetivos: cuánto falta y cuándo se cumplió. Se calcula siempre desde los entrenos, así que corregir uno lo pone al día solo. */
import type { Exercise } from './exercises';
import { isWork, type Entry, type Index, type Resolve } from './stats';
import type { Goal, SetData } from './types';
import { fmtKg, startOfDay } from './util';

export const meets = (g: Goal, s: SetData) => isWork(s) && (g.secs ? (s.secs || 0) >= g.secs : (s.kg || 0) >= (g.kg || 0) && (s.reps || 0) >= (g.reps || 1));
/** «100 kg × 5», «12 repeticiones» o «90 s». */
export const goalText = (g: Goal, e: Exercise): string => (g.secs ? `${g.secs} s` : e.metric === 'body' && !g.kg ? `${g.reps} ${g.reps === 1 ? 'repetición' : 'repeticiones'}` : `${e.metric === 'body' ? '+' : ''}${fmtKg(g.kg || 0)} kg${(g.reps || 1) > 1 ? ` × ${g.reps}` : ''}`);
/** Lo mejor que has hecho en la misma medida del objetivo. */
export function bestToward(g: Goal, h: Entry[]): number { let b = 0; for (const e of h) for (const s of e.sets) { if (!isWork(s)) continue; if (g.secs) b = Math.max(b, s.secs || 0); else if (g.kg) { if ((s.reps || 0) >= (g.reps || 1)) b = Math.max(b, s.kg || 0); } else b = Math.max(b, s.reps || 0); } return b; }
export interface GoalState { g: Goal; e: Exercise; now: number; to: number; k: number; /** entreno en que se cumplió */ done: Entry | null; text: string; left: string }
export function goalState(g: Goal, ix: Index, r: Resolve): GoalState {
  const h = ix.byEx.get(g.ex) || [], e = r(g.ex), since = startOfDay(g.created); let done: Entry | null = null; for (let i = h.length - 1; i >= 0; i--) if (h[i].t >= since && h[i].sets.some(s => meets(g, s))) { done = h[i]; break; }
  const now = bestToward(g, h), to = g.secs || g.kg || g.reps || 1, u = g.secs ? ' s' : g.kg ? ' kg' : '', d = Math.max(0, to - now); return { g, e, now, to, k: done ? 1 : Math.min(0.99, now / to), done, text: goalText(g, e), left: done ? 'Cumplido' : now ? `Vas en ${fmtKg(now)}${u}${u ? '' : ' repeticiones'}, ${d === 1 && !u ? 'falta' : 'faltan'} ${fmtKg(d)}${u}` : 'Todavía no lo pruebas con esas repeticiones' };
}
/** Objetivos que se cumplieron justo en ese entreno. */
export const goalsOf = (wid: string, goals: Goal[] | undefined, ix: Index, r: Resolve): GoalState[] => (goals || []).map(g => goalState(g, ix, r)).filter(x => x.done?.w.id === wid);
