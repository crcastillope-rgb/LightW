/** Todo lo que se calcula a partir de los entrenos: historial por ejercicio, récords, volumen y series por músculo. */
import type { BodyEntry, Metric, SetData, Workout } from './types';
import { GROUP } from '../engine/placement';
import { soft, zoneOf, type Exercise } from './exercises';
import { addDays, dayKey, startOfWeek, sum } from './util';

export type Resolve = (id: string) => Exercise;
export const isWork = (s: SetData) => s.kind !== 'warmup';
/** 1RM estimado (Epley, con tope de 30 repeticiones). */
export const e1rm = (kg = 0, reps = 0) => (kg > 0 && reps > 0 ? (reps === 1 ? kg : kg * (1 + Math.min(reps, 30) / 30)) : 0);
/** Un número comparable entre sesiones según lo que registra el ejercicio. */
export function score(m: Metric, s: SetData, bw = 75): number {
  if (m === 'weight') return e1rm(s.kg, s.reps); if (m === 'body') return e1rm(bw + (s.kg || 0), s.reps); if (m === 'time') return s.secs || 0; return (s.mins || 0) + (s.km || 0) * 10;
}
export const setVolume = (m: Metric, s: SetData) => (m === 'weight' && isWork(s) ? (s.kg || 0) * (s.reps || 0) : 0);
export const volumeOf = (w: Pick<Workout, 'items'>, r: Resolve) => sum(w.items.map(it => { const m = r(it.ex).metric; return sum(it.sets.map(s => setVolume(m, s))); }));
export const workSets = (w: Pick<Workout, 'items'>) => sum(w.items.map(it => it.sets.filter(isWork).length));

export interface Entry { w: Workout; t: number; sets: SetData[]; best: SetData | null; score: number; volume: number }
export interface Best { score: number; set: SetData | null; t: number; kg: number; reps: number; secs: number; volume: number; count: number }
export type PRKind = 'kg' | '1rm' | 'reps' | 'time';
export interface PR { ex: string; kind: PRKind; set: SetData; now: number; before: number; beforeSet: SetData | null }
export interface Index { list: Workout[]; byEx: Map<string, Entry[]>; best: Map<string, Best>; prs: Map<string, PR[]>; lastOf: Map<string, number>; volume: Map<string, number>; days: Map<string, Workout[]> }

/** Récord de una serie contra lo mejor hasta ahora (null si no lo es). */
export function prOf(m: Metric, ex: string, s: SetData, b: Best | undefined, bw: number): PR | null {
  if (!b || !b.count || !isWork(s) || m === 'cardio') return null; const v = score(m, s, bw), mk = (kind: PRKind, now: number, before: number): PR => ({ ex, kind, set: s, now, before, beforeSet: b.set });
  if (m === 'time') return v > b.secs && b.secs > 0 ? mk('time', v, b.secs) : null;
  if ((s.reps || 0) > 0 && (s.kg || 0) > b.kg && (m === 'weight' || b.kg > 0)) return mk('kg', s.kg!, b.kg);
  if (v > b.score * 1.0005 && b.score > 0) return m === 'body' && !(s.kg || b.kg) ? mk('reps', s.reps!, b.reps) : mk('1rm', v, b.score); return null;
}
export function buildIndex(workouts: Record<string, Workout>, r: Resolve, bw = 75): Index {
  const list = Object.values(workouts).sort((a, b) => b.start - a.start), byEx: Index['byEx'] = new Map(), best: Index['best'] = new Map(), prs: Index['prs'] = new Map(), lastOf: Index['lastOf'] = new Map(), volume: Index['volume'] = new Map(), days: Index['days'] = new Map();
  for (let i = list.length - 1; i >= 0; i--) {
    const w = list[i], seen = new Map<string, Entry>(), found: PR[] = []; if (w.rid) lastOf.set(w.rid, w.start); volume.set(w.id, volumeOf(w, r)); const dk = dayKey(w.start); days.set(dk, [...(days.get(dk) || []), w]);
    for (const it of w.items) {
      const m = r(it.ex).metric; let e = seen.get(it.ex); if (!e) { e = { w, t: w.start, sets: [], best: null, score: 0, volume: 0 }; seen.set(it.ex, e); }
      for (const s of it.sets) { e.sets.push(s); if (!isWork(s)) continue; const v = score(m, s, bw); if (v > e.score || !e.best) { e.score = v; e.best = s; } e.volume += setVolume(m, s); }
    }
    for (const [ex, e] of seen) {
      const m = r(ex).metric, b = best.get(ex); let top: PR | null = null;
      if (!soft(r(ex))) for (const s of e.sets) { const p = prOf(m, ex, s, b, bw); if (p && (!top || (p.kind === 'kg' && top.kind !== 'kg') || (p.kind === top.kind && p.now > top.now))) top = p; } if (top) found.push(top);
      const n: Best = b ? { ...b } : { score: 0, set: null, t: 0, kg: 0, reps: 0, secs: 0, volume: 0, count: 0 }; n.count++;
      for (const s of e.sets) { if (!isWork(s)) continue; const v = score(m, s, bw); if (v > n.score) { n.score = v; n.set = s; n.t = e.t; } if ((s.reps || 0) > 0) n.kg = Math.max(n.kg, s.kg || 0); n.reps = Math.max(n.reps, s.reps || 0); n.secs = Math.max(n.secs, s.secs || 0); } n.volume = Math.max(n.volume, e.volume); best.set(ex, n);
      const l = byEx.get(ex); if (l) l.unshift(e); else byEx.set(ex, [e]);
    }
    if (found.length) prs.set(w.id, found);
  }
  return { list, byEx, best, prs, lastOf, volume, days };
}
export const between = (list: Workout[], a: number, b: number) => list.filter(w => w.start >= a && w.start < b);

/** Series por músculo: principales cuentan 1 y los que ayudan, media. Devuelve músculos finos y zonas. */
export function muscleSets(ws: Pick<Workout, 'items'>[], r: Resolve, /** cuenta también la movilidad */ all = false) {
  const fine: Record<string, number> = {}, zone: Record<string, number> = {}, kids = (k: string) => { const l = Object.keys(GROUP).filter(f => GROUP[f] === k); return l.length && !GROUP[k] ? l : [k]; };
  for (const w of ws) for (const it of w.items) {
    const n = it.sets.filter(isWork).length; const e = r(it.ex); if (!n || (soft(e) && !all)) continue; const f: Record<string, number> = {}, z: Record<string, number> = {};
    for (const [l, v] of [[e.help, 0.5], [e.main, 1]] as const) for (const k of l) { for (const q of kids(k)) f[q] = v; z[zoneOf(k)] = Math.max(z[zoneOf(k)] || 0, v); }
    for (const k in f) fine[k] = (fine[k] || 0) + f[k] * n; for (const k in z) zone[k] = (zone[k] || 0) + z[k] * n;
  }
  return { fine, zone };
}
export interface Week { start: number; days: number; volume: number; sets: number }
export function weeks(ix: Index, n: number, now = Date.now()): Week[] {
  const w0 = startOfWeek(now), out: Week[] = []; for (let i = n - 1; i >= 0; i--) { const a = addDays(w0, -7 * i), b = addDays(a, 7), l = between(ix.list, a, b); out.push({ start: a, days: new Set(l.map(w => dayKey(w.start))).size, volume: sum(l.map(w => ix.volume.get(w.id) || 0)), sets: sum(l.map(workSets)) }); } return out;
}
/** Semanas seguidas entrenando (la actual no corta la racha). */
export function streak(ix: Index, now = Date.now()) { let n = 0; for (let i = 0; i < 520; i++) { const a = addDays(startOfWeek(now), -7 * i); if (ix.list.some(w => w.start >= a && w.start < addDays(a, 7))) n++; else if (i) break; } return n; }
/** La racha más larga que has tenido, en semanas. */
export function bestStreak(ix: Index) { const w = [...new Set(ix.list.map(x => startOfWeek(x.start)))].sort((a, b) => a - b); let best = 0, n = 0; w.forEach((t, i) => { n = i && startOfWeek(addDays(w[i - 1] + 432e5, 7)) === t ? n + 1 : 1; best = Math.max(best, n); }); return best; }
export const latestWeight = (b: BodyEntry[]) => { const l = b.filter(x => x.kg).sort((x, y) => (x.d < y.d ? 1 : -1)); return l[0]?.kg; };
/** Lo que se hizo la vez anterior, serie por serie (calentamientos aparte). */
export function lastSets(ix: Index, ex: string, skip?: string, before = Infinity): Entry | null { return ix.byEx.get(ex)?.find(e => e.w.id !== skip && e.t < before) || null; }
export function sameSet<T extends SetData>(prev: SetData[] | undefined, sets: T[], j: number): SetData | null { if (!prev) return null; const wu = sets[j].kind === 'warmup'; let n = 0; for (let i = 0; i < j; i++) if ((sets[i].kind === 'warmup') === wu) n++; return prev.filter(s => (s.kind === 'warmup') === wu)[n] || null; }
