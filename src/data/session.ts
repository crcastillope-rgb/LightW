/** El entreno en curso: armarlo, marcar series, descansos, superseries y cierre. */
import { advise, warmup } from '../core/coach';
import { lastSets, prOf, sameSet, score, isWork, type Best, type PR } from '../core/stats';
import { FIELDS, NEEDS, type Field, type Live, type LiveItem, type LiveSet, type Routine, type RoutineItem, type SetData, type Workout } from '../core/types';
import { soft } from '../core/exercises';
import { IDLE, IDLE_DONE, LONG } from '../core/hora';
import { fit, fromUnit, toUnit, type Unit } from '../core/units';
import { clone, fmtKg, median, MIN, uid } from '../core/util';
import type { Next } from '../games/types';
import { bodyWeight, editLive, ex, index, kgNum, live, prefs, profile, rack, removeRoutine, routines, saveRoutine, saveWorkout, setLive, setUnit, sideOf, sideText, unit } from './store';

const pick = (s: SetData | null | undefined): SetData | undefined => { if (!s) return undefined; const o: SetData = { kind: s.kind }; for (const k of ['kg', 'reps', 'secs', 'mins', 'km'] as const) if (s[k] != null) o[k] = s[k]; return Object.keys(o).length > 1 ? o : undefined; };
/** Pone a cada serie su meta: la del entrenador si está activo; si no, lo de la última vez o lo escrito en la rutina. */
export function withPlan(it: RoutineItem | LiveItem): LiveItem {
  const e = ex(it.ex), h = index.value.byEx.get(it.ex) || [], sets: SetData[] = it.sets.length ? it.sets : [{ kind: 'normal' }, { kind: 'normal' }, { kind: 'normal' }], a = profile.value.coach ? advise(e, h, sets, it.range, prefs(it.ex), undefined, unit(it.ex)) : null, prev = h[0]?.sets;
  return { ex: it.ex, ...(it.rest ? { rest: it.rest } : {}), ...(it.range ? { range: it.range } : {}), ...(it.note ? { note: it.note } : {}), ...(it.ss != null ? { ss: it.ss } : {}), sets: sets.map((s, j) => { const p = pick(a?.sets[j]) || pick(sameSet(prev, sets, j)) || pick(s); return { kind: s.kind, ...(p ? { plan: { ...p, kind: s.kind } } : {}) }; }) };
}
/** Cambia la unidad (de un ejercicio, o la general) y vuelve a proponer el peso de las series que faltan. */
export function changeUnit(id: string | undefined, u: Unit) {
  setUnit(id, u); if (live.value) editLive(l => { for (const it of l.items) { if (id && it.ex !== id) continue; const own = l.rid ? routines.value[l.rid]?.items.find(x => x.ex === it.ex)?.sets : undefined, q = withPlan({ ...it, sets: it.sets.map((s, j) => (own?.[j]?.kind === s.kind ? own[j] : s.plan || s)) }); it.sets.forEach((s, j) => { const p = q.sets[j]?.plan; if (!s.ok && s.plan && p) s.plan = p; }); } });
}
export function begin(name: string, items: (RoutineItem | LiveItem)[], rid?: string) { const l: Live = { id: uid(), name, start: Date.now(), updated: Date.now(), items: clone(items).map(withPlan), cur: 0, rest: null, ...(rid ? { rid } : {}) }; setLive(l, true); }
export const beginRoutine = (r: Routine) => begin(r.name, r.items, r.id);
export const beginAgain = (w: Workout) => begin(w.name, w.items.map(i => ({ ex: i.ex, ...(i.ss != null ? { ss: i.ss } : {}), sets: i.sets })), w.rid);

// ---- series ----
/** «C» calentamiento, «F» al fallo, «D» drop set o el número de la serie. */
export function setTag(sets: SetData[], j: number, long = false): string { const k = sets[j]?.kind; if (k === 'warmup') return long ? 'calentamiento' : 'C'; if (k === 'failure') return long ? 'serie al fallo' : 'F'; if (k === 'drop') return long ? 'drop set' : 'D'; let n = 0; for (let i = 0; i <= j; i++) if (sets[i].kind === 'normal' || sets[i].kind === 'failure') n++; return (long ? 'serie ' : '') + n; }
/** Valor que se muestra en gris: lo que se anotará si marcas la serie sin escribir nada. */
export function ghost(it: LiveItem, j: number, f: Field): number | undefined { const s = it.sets[j], p = s.plan?.[f], k = (n: number) => (f === 'kg' ? fit(n, unit(it.ex)) : n); if (p != null) return k(p); for (let i = j - 1; i >= 0; i--) { const q = it.sets[i]; const v = q.kind === s.kind ? q[f] ?? q.plan?.[f] : undefined; if (v != null) return k(v); } return undefined; }
/** La última vez esta serie se hizo sin peso (solo repeticiones), así que no hay que volver a pedirlo. */
const bare = (it: LiveItem, j: number): boolean => { const s = it.sets[j]; if (s.plan?.reps == null || s.plan.kg != null) return false; const p = sameSet(index.value.byEx.get(it.ex)?.[0]?.sets, it.sets, j); return s.kind === 'warmup' || (!!p && p.reps != null && p.kg == null); };
export const missing = (it: LiveItem, j: number): Field | null => { for (const f of NEEDS[ex(it.ex).metric]) if (it.sets[j][f] == null && ghost(it, j, f) == null && !(f === 'kg' && bare(it, j))) return f; return null; };
export const pending = (it: LiveItem) => it.sets.findIndex(s => !s.ok);
export const doneCount = (it: LiveItem) => it.sets.filter(s => s.ok).length;
const group = (l: Live, i: number) => { const s = l.items[i]?.ss; return s == null ? [i] : l.items.map((x, k) => (x.ss === s ? k : -1)).filter(k => k >= 0); };
/** La serie que sigue después de [i, j]. En una superserie se alterna entre los ejercicios del grupo. */
export function nextSet(l: Live, i: number, j: number): [number, number] | null {
  const g = group(l, i); if (g.length > 1) { const at = g.indexOf(i), order = [...g.slice(at + 1), ...g.slice(0, at + 1)]; let best: [number, number] | null = null; for (const k of order) { const p = pending(l.items[k]); if (p < 0) continue; if (!best || p < best[1]) best = [k, p]; } if (best) return best; }
  const own = l.items[i]?.sets.findIndex((s, k) => !s.ok && k > j) ?? -1; if (own >= 0) return [i, own]; const n = l.items.length; for (let k = 1; k <= n; k++) { const q = (i + k) % n, p = pending(l.items[q]); if (p >= 0) return [q, p]; } return null;
}
export function restFor(l: Live, i: number, j: number): number {
  const it = l.items[i], base = it.rest ?? prefs(it.ex).rest ?? profile.value.rest, g = group(l, i); if (g.length > 1) { const n = nextSet(l, i, j); if (n && n[0] !== i && g.indexOf(n[0]) > g.indexOf(i)) return 0; } if (it.sets[j + 1]?.kind === 'drop' && !it.sets[j + 1].ok) return 0; return it.sets[j].kind === 'warmup' ? Math.min(base, 60) : base;
}
/** Récord en vivo: contra tu historial y contra lo que ya hiciste hoy. */
export function livePR(l: Live, i: number, j: number): PR | null {
  const it = l.items[i], s = it.sets[j]; if (!s?.ok || soft(ex(it.ex))) return null; const m = ex(it.ex).metric, h = index.value.best.get(it.ex); if (!h) return null; const b: Best = { ...h }, bw = bodyWeight.value; for (let a = 0; a <= i; a++) if (l.items[a].ex === it.ex) for (const [k, q] of l.items[a].sets.entries()) { if (a === i && k >= j) break; if (!q.ok || !isWork(q)) continue; const v = score(m, q, bw); if (v > b.score) { b.score = v; b.set = q; } if ((q.reps || 0) > 0) b.kg = Math.max(b.kg, q.kg || 0); b.reps = Math.max(b.reps, q.reps || 0); b.secs = Math.max(b.secs, q.secs || 0); } return prOf(m, it.ex, s, b, bw);
}
/** Marca o desmarca. Al marcar, completa lo que falte con la meta. Devuelve el descanso que toca. */
export function toggleSet(i: number, j: number): { ok: boolean; rest: number } {
  let out = { ok: false, rest: 0 }; editLive(l => { const it = l.items[i], s = it.sets[j]; if (s.ok) { delete s.ok; delete s.at; if (l.rest?.i === i && l.rest.j === j) l.rest = null; return; } for (const f of FIELDS[ex(it.ex).metric]) if (s[f] == null) { const g = ghost(it, j, f); if (g != null) s[f] = g; } s.ok = true; s.at = l.last = Date.now(); out = { ok: true, rest: nextSet(l, i, j) ? restFor(l, i, j) : 0 }; }); return out;
}
export const setField = (i: number, j: number, f: Field | 'rir', v: number | undefined) => editLive(l => { const s = l.items[i].sets[j]; if (v == null) delete s[f]; else s[f] = v; });
export function addSet(i: number) { editLive(l => { const s = l.items[i].sets, p = s[s.length - 1]; s.push({ kind: p?.kind === 'warmup' ? 'normal' : p?.kind === 'failure' ? 'normal' : p?.kind || 'normal', ...(p ? { plan: pick({ ...p.plan, ...pick(p), kind: 'normal' } as SetData) } : {}) }); }); }
export const removeSet = (i: number, j: number) => { const c = clone(live.value!); editLive(l => { l.items[i].sets.splice(j, 1); }); return () => setLive(c); };
/** Series con las que parte un ejercicio nuevo. */
export const freshSets = (id: string): SetData[] => { const e = ex(id); return Array.from({ length: e.metric === 'cardio' ? 1 : soft(e) ? 2 : 3 }, () => ({ kind: 'normal' as const, ...(soft(e) ? (e.metric === 'time' ? { secs: 20 } : { reps: 10 }) : {}) })); };
export function addExercises(ids: string[], at?: number) { editLive(l => { const h = index.value; l.items.splice(at ?? l.items.length, 0, ...ids.map(id => { const last = lastSets(h, id); return withPlan({ ex: id, sets: last ? last.sets.map(s => ({ ...s })) : freshSets(id) }); })); }); }
export const removeItem = (i: number) => { const c = clone(live.value!); editLive(l => { l.items.splice(i, 1); l.cur = Math.max(0, Math.min(l.cur || 0, l.items.length - 1)); l.rest = null; }); return () => setLive(c); };
export function replaceItem(i: number, id: string) { editLive(l => { const o = l.items[i], done = o.sets.filter(s => s.ok), last = lastSets(index.value, id), n: RoutineItem = { ex: id, rest: o.rest, range: undefined, ss: o.ss, sets: last ? last.sets.map(s => ({ ...s })) : Array.from({ length: Math.max(1, o.sets.filter(isWork).length - done.length) }, () => ({ kind: 'normal' as const })) }; if (done.length) { o.sets = done; l.items.splice(i + 1, 0, withPlan(n)); } else l.items[i] = withPlan(n); }); }
export function moveItem(a: number, b: number) { editLive(l => { const [x] = l.items.splice(a, 1); l.items.splice(b, 0, x); if (l.cur === a) l.cur = b; else if (l.cur != null) { if (a < l.cur && b >= l.cur) l.cur--; else if (a > l.cur && b <= l.cur) l.cur++; } l.rest = null; }); }
/** Agrega series de aproximación antes de la primera serie de trabajo pendiente. */
export function addWarmup(i: number): number { let n = 0; editLive(l => { const it = l.items[i], e = ex(it.ex), k = it.sets.findIndex(s => s.kind !== 'warmup' && !s.ok); if (k < 0) return; const top = Math.max(0, ...it.sets.map((_, j) => (it.sets[j].kind === 'warmup' ? 0 : it.sets[j].kg ?? ghost(it, j, 'kg') ?? 0))), { u, bar } = rack(e), w = warmup(toUnit(top, u), bar, u === 'lb' ? 5 : 2.5).map(s => ({ ...s, kg: fromUnit(s.kg!, u) })); n = w.length; it.sets.splice(k, 0, ...w.map(s => ({ kind: 'warmup' as const, plan: s }))); }); return n; }

/** Cuánto dura: lo que te demoras de verdad si ya la hiciste (`known`); si no, una estimación por series y descansos. */
export function usual(rid: string | undefined, items: { ex: string; rest?: number; sets: SetData[] }[]): { ms: number; known: boolean } { const h = rid ? index.value.list.map(w => (w.rid === rid ? w.end - w.start : 0)).filter(t => t > 10 * MIN && t < LONG).slice(0, 6) : []; if (h.length >= 2) return { ms: median(h), known: true }; let s = 0; for (const it of items) { const rest = it.rest ?? prefs(it.ex).rest ?? profile.value.rest, e = ex(it.ex), m = e.metric; for (const q of it.sets) s += (m === 'cardio' ? (q.mins || 10) * 60 : (q.secs || 42) * (e.side ? 2 : 1)) + (q.kind === 'warmup' ? Math.min(60, rest) : rest); s += 45; } return { ms: s * 1000, known: false }; }

// ---- cierre ----
export const totals = (l: Live) => { let ok = 0, all = 0; for (const it of l.items) for (const s of it.sets) if (isWork(s)) { all++; if (s.ok) ok++; } return { ok, all, any: l.items.some(i => i.sets.some(s => s.ok)) }; };
/** Hace rato que no lo toca: lo más probable es que ya terminó y se le olvidó cerrarlo. En la trotadora o la bici se espera el doble. */
export const stale = (l: Live, now = Date.now()) => { const t = totals(l), it = l.items[l.cur || 0], cardio = !!it && ex(it.ex).metric === 'cardio' && it.sets.some(s => !s.ok); return now - Math.max(l.updated, l.last || 0, l.still || 0) >= (t.any && t.ok >= t.all ? IDLE_DONE : cardio ? 2 * IDLE : IDLE); };
/** `sure` = la persona revisó la hora antes de guardar. */
export function finish(end = Date.now(), start = live.value?.start || 0, sure = false): Workout | null {
  const l = live.value; if (!l) return null; const t = totals(l), items = l.items.map(it => ({ ex: it.ex, ...(it.note ? { note: it.note } : {}), ...(it.ss != null ? { ss: it.ss } : {}), sets: it.sets.filter(s => s.ok).map(({ ok: _o, at: _a, plan: _p, ...s }) => s as SetData) })).filter(i => i.sets.length); if (!items.length) return null;
  const w: Workout = { id: l.id, name: l.name, start, end: Math.max(end, start + MIN), items, done: t.all ? t.ok / t.all : 1, ...(l.rid ? { rid: l.rid } : {}), ...(l.last ? { last: Math.min(l.last, end) } : {}), ...(sure ? { sure } : {}), ...(l.note ? { note: l.note } : {}), ...(l.rests?.length ? { rests: l.rests } : {}), ...(l.photo ? { photo: l.photo } : {}), ...(l.pre ? { pre: l.pre } : {}) }; remember(l); saveWorkout(w); setLive(null, true); return w;
}
export const discard = () => { const l = live.value; setLive(null, true); return () => { if (l && !live.value) setLive(l, true); }; };
/** Cómo quedó armado el último entreno, con lo hecho y lo que faltó: sirve para saber si cambiaste la rutina a propósito. */
let shape: { id: string; items: RoutineItem[] } | null = null;
const remember = (l: Live) => { shape = { id: l.id, items: l.items.map(i => ({ ex: i.ex, ...(i.rest ? { rest: i.rest } : {}), ...(i.range ? { range: i.range } : {}), ...(i.ss != null ? { ss: i.ss } : {}), sets: i.sets.map(s => { const { ok: _o, at: _a, plan, rir: _r, ...v } = s; return { ...plan, ...v }; }) })) }; };
/** ¿Agregaste, quitaste, cambiaste o reordenaste algo? Dejar series sin hacer no cuenta. */
export function differs(w: Workout): boolean { const r = w.rid ? routines.value[w.rid] : null; if (!r || shape?.id !== w.id) return false; const k = (l: { ex: string; ss?: number; sets: SetData[] }[]) => l.map(i => `${i.ex}:${i.sets.filter(isWork).length}`).join('|'); return k(r.items) !== k(shape.items); }
export function applyToRoutine(w: Workout) { const r = w.rid ? routines.value[w.rid] : null; if (r && shape?.id === w.id) saveRoutine({ ...r, items: clone(shape.items) }); }
export { removeRoutine };
/** «80 × 8», «12 reps», «30 s». En libras lo dice («45 lb × 10»), salvo en la tabla, que ya lo tiene arriba (`bare`); `full` lo dice siempre. */
export function setText(e: { id?: string; metric: string }, s: SetData, how?: 'bare' | 'full'): string {
  if (e.metric === 'time') return `${s.secs ?? '–'} s`; if (e.metric === 'cardio') return [s.mins != null && `${fmtKg(s.mins)} min`, s.km != null && `${fmtKg(s.km)} km`].filter(Boolean).join(', ') || '–';
  const u = unit(e.id), tail = how === 'full' || (u === 'lb' && how !== 'bare') ? ' ' + u : ''; if (s.kg) return `${e.metric === 'body' ? '+' : ''}${kgNum(s.kg, e.id)}${tail} × ${s.reps ?? '–'}`; return e.metric === 'body' || s.reps != null ? `${s.reps ?? '–'} reps` : '–';
}
/** La serie que viene después del descanso en curso. */
export function nextOf(l: Live | null): Next | null {
  const r = l?.rest; if (!l || !r) return null; const q = nextSet(l, r.i, r.j); if (!q) return null; const it = l.items[q[0]], e = ex(it.ex), s = it.sets[q[1]], v: any = { kind: s.kind }; for (const f of ['kg', 'reps', 'secs', 'mins', 'km'] as const) v[f] = s[f] ?? ghost(it, q[1], f);
  const n = it.sets.filter(x => isWork(x) && x.kind !== 'drop').length;
  return { ex: e, i: q[0], j: q[1], set: setTag(it.sets, q[1], true) + (s.kind === 'normal' ? ` de ${n}` : ''), text: missing(it, q[1]) ? '' : setText(e, v, 'full'), side: sideOf(e, v.kg), per: sideText(e, v.kg) };
}
export type { LiveSet };
