/** Estado de la app. Todo cambio pasa por aquí: actualiza la pantalla al tiro y guarda en segundo plano. */
import { batch, computed, signal } from '@preact/signals';
import { barOf, platesFor } from '../core/coach';
import { fromCustom, LIBRARY, resolve, soft, twinOf, usesBar, type Exercise } from '../core/exercises';
import { joinInto } from '../core/join';
import { cleanLive, isEmpty, makeBackup, toData } from '../core/migrate';
import { buildIndex, latestWeight } from '../core/stats';
import { emptyData, type AppData, type GamePrefs, type BodyEntry, type CustomExercise, type ExercisePrefs, type Live, type Profile, type Routine, type WaterLog, type Workout } from '../core/types';
import { barIn, LB_PLATES, plateKg, showKg, showVol, toUnit, withUnit, type Unit } from '../core/units';
import { dayKey, fmtKg } from '../core/util';
import { sweepPhotos } from './photos';
import { sweepTracks } from './rutas';
import { openPersist, type Op, type Persist, type Snapshot, type Store } from './persist';

export const routines = signal<Record<string, Routine>>({}), customs = signal<Record<string, CustomExercise>>({}), workouts = signal<Record<string, Workout>>({}), body = signal<BodyEntry[]>([]), profile = signal<Profile>(emptyData().profile), live = signal<Live | null>(null), water = signal<WaterLog>({});
export const status = signal<'loading' | 'ready' | 'saving' | 'error'>('loading'), place = signal<Persist['kind']>('device'), snaps = signal<Snapshot[]>([]);

export const ex = (id: string): Exercise => resolve(id, customs.value);
/** Rutina o entreno que es solo movilidad: acompaña, no reemplaza a lo que toca ese día. */
export const isSoft = (r: { items: { ex: string }[] }) => r.items.length > 0 && r.items.every(i => soft(ex(i.ex)));
export const bodyWeight = computed(() => latestWeight(body.value) || 75);
export const index = computed(() => buildIndex(workouts.value, ex, bodyWeight.value));
export const exercises = computed<Exercise[]>(() => [...LIBRARY, ...Object.values(customs.value).map(fromCustom)]);
export const routineList = computed(() => Object.values(routines.value).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es')));
export const prefs = (id: string): ExercisePrefs => profile.value.ex[id] || {};
/** Unidad de los pesos: la propia del ejercicio, si tiene; si no, la general. */
export const unit = (id?: string): Unit => (id ? prefs(id).unit : undefined) || profile.value.unit || 'kg';
/** «45» y «45 lb», desde un peso guardado en kilos. */
export const kgNum = (kg: number, id?: string) => showKg(kg, unit(id));
export const kgText = (kg: number, id?: string) => withUnit(kg, unit(id));
export const volText = (kg: number) => `${showVol(kg, unit())} ${unit()}`;
/** Barra y discos del ejercicio, en su unidad. */
export function rack(e: Exercise): { u: Unit; bar: number; plates: number[] } { const u = unit(e.id); return { u, bar: barIn(barOf(e, prefs(e.id), profile.value.bar), u), plates: u === 'lb' ? profile.value.platesLb || LB_PLATES : profile.value.plates }; }
/** Discos por lado para un peso en kilos, ya convertidos a su par en kilos para dibujarlos. */
export function sideOf(e: Exercise, kg?: number | null): number[] | null { const l = sideIn(e, kg); return l.length ? l.map(x => plateKg(x, unit(e.id))) : null; }
const sideIn = (e: Exercise, kg?: number | null): number[] => { if (!kg || !usesBar(e)) return []; const { u, bar, plates } = rack(e); return platesFor(toUnit(kg, u), bar, plates).side; };
/** «20 + 5 por lado». */
export const sideText = (e: Exercise, kg?: number | null) => { const l = sideIn(e, kg); return l.length ? `${l.map(fmtKg).join(' + ')}${unit(e.id) === 'lb' ? ' lb' : ''} por lado` : ''; };
export const all = (): AppData => ({ routines: routines.value, customs: customs.value, workouts: workouts.value, body: body.value, profile: profile.value, live: live.value, water: water.value });

// ---- guardado ----
let db: Persist | null = null, timer = 0, busy: Promise<void> | null = null, fails = 0; const dirty = new Map<string, [Store, string]>(), LIVE = 'lightw.live';
const value = (s: Store, id: string): unknown => (s === 'routines' ? routines.value[id] : s === 'customs' ? customs.value[id] : s === 'workouts' ? workouts.value[id] : id === 'body' ? body.value : id === 'profile' ? profile.value : id === 'water' ? water.value : live.value) ?? null;
function mark(s: Store, id: string, ms = 250) { dirty.set(s + '/' + id, [s, id]); clearTimeout(timer); timer = window.setTimeout(flush, ms); }
/** Escribe lo pendiente en una sola transacción. Si falla, reintenta sin perder nada. */
export async function flush(): Promise<void> {
  clearTimeout(timer); if (!db || !dirty.size) return; if (busy) { await busy; return flush(); } const batchKeys = [...dirty.entries()]; dirty.clear(); status.value = 'saving'; const ops: Op[] = batchKeys.map(([, [store, id]]) => ({ store, id, value: value(store, id) }));
  busy = db.write(ops).then(() => { fails = 0; if (!dirty.size) status.value = 'ready'; }, e => { console.error('guardado', e); for (const [k, v] of batchKeys) if (!dirty.has(k)) dirty.set(k, v); status.value = 'error'; timer = window.setTimeout(flush, Math.min(30000, 1000 * 2 ** fails++)); }); await busy; busy = null;
}
function mirror() { try { if (live.value) localStorage.setItem(LIVE, JSON.stringify(live.value)); else localStorage.removeItem(LIVE); } catch { /* sin espacio: queda la copia principal */ } }

function fill(d: AppData) { batch(() => { routines.value = d.routines; customs.value = d.customs; workouts.value = d.workouts; body.value = d.body; profile.value = d.profile; live.value = d.live; water.value = d.water; }); }
export async function start(open: () => Promise<Persist> = openPersist): Promise<{ migrated: boolean }> {
  const p = await open(); place.value = p.kind; const raw: any = await p.load(); db = p; const old = !!raw && ('wo' in raw || 'rt' in raw || 'prof' in raw), d = toData(raw);
  try { const m = cleanLive(JSON.parse(localStorage.getItem(LIVE) || 'null')); if (m && (!d.live || m.updated >= d.live.updated) && !d.workouts[m.id]) d.live = m; } catch { /* espejo ilegible */ } if (d.live && d.workouts[d.live.id]) d.live = null;
  fill(d); status.value = 'ready'; if (old && !isEmpty(d)) { markAll(); await flush(); }
  db.onChange?.(async () => { if (dirty.size || busy) return; const r = await db!.load(); if (!dirty.size && r) fill(toData(r)); });
  addEventListener('visibilitychange', () => { if (document.hidden) { mirror(); flush(); } }); addEventListener('pagehide', () => { mirror(); flush(); }); void snapshot(); setTimeout(() => void sweepPhotos(new Set([...Object.values(workouts.value).flatMap(w => [w.photo, w.pre, w.post, w.route && 'm' + w.id]), live.value?.photo, live.value?.pre].filter(Boolean) as string[])), 20000); setTimeout(() => void sweepTracks(new Set(Object.values(workouts.value).filter(w => w.route).map(w => w.id))), 24000); return { migrated: old && !isEmpty(d) };
}
function markAll() { for (const id in routines.value) mark('routines', id); for (const id in customs.value) mark('customs', id); for (const id in workouts.value) mark('workouts', id); mark('kv', 'body'); mark('kv', 'profile'); mark('kv', 'live'); mark('kv', 'water'); }

// ---- copias automáticas (una por día, se guardan las últimas 10) ----
export async function snapshot(force = false) { const s = db?.snapshots; if (!s) return; try { snaps.value = await s.list(); const id = dayKey(Date.now()), n = { workouts: Object.keys(workouts.value).length, routines: Object.keys(routines.value).length }; if (!n.workouts && !n.routines) return; const t = snaps.value.find(x => x.id === id); if (t && !force && t.workouts === n.workouts && t.routines === n.routines) return; await s.save(id, makeBackup(all()), n); snaps.value = await s.list(); } catch (e) { console.error('copia', e); } }
export const readSnapshot = (id: string) => db?.snapshots?.read(id) ?? Promise.resolve(null);

// ---- cambios ----
type Map_<T> = Record<string, T>; const without = <T>(m: Map_<T>, id: string) => { const c = { ...m }; delete c[id]; return c; };
export function saveRoutine(r: Routine) { routines.value = { ...routines.value, [r.id]: { ...r, updated: Date.now() } }; mark('routines', r.id); }
export function removeRoutine(id: string) { const r = routines.value[id]; if (!r) return () => {}; routines.value = without(routines.value, id); mark('routines', id); return () => { routines.value = { ...routines.value, [id]: r }; mark('routines', id); }; }
export const nextOrder = () => Math.max(0, ...Object.values(routines.value).map(r => r.order)) + 1;
export function saveWorkout(w: Workout) { workouts.value = { ...workouts.value, [w.id]: w }; mark('workouts', w.id, 20); }
export function removeWorkout(id: string) { const w = workouts.value[id]; if (!w) return () => {}; workouts.value = without(workouts.value, id); mark('workouts', id); return () => { workouts.value = { ...workouts.value, [id]: w }; mark('workouts', id); }; }
export function saveCustom(c: CustomExercise) { customs.value = { ...customs.value, [c.id]: c }; mark('customs', c.id); }
export function removeCustom(id: string) { const c = customs.value[id]; if (!c) return () => {}; customs.value = without(customs.value, id); mark('customs', id); return () => { customs.value = { ...customs.value, [id]: c }; mark('customs', id); }; }
/** Ejercicios propios que en realidad ya vienen en la biblioteca, con cuál es cada uno. */
export const twins = computed<[CustomExercise, Exercise][]>(() => Object.values(customs.value).flatMap(c => { const e = twinOf(c); return e ? [[c, e] as [CustomExercise, Exercise]] : []; }));
/** Los que se juntaron desde que se abrió la app: una ficha abierta pasa sola a la nueva. */
export const joined = signal<Record<string, string>>({});
/** Junta ejercicios propios con los de la biblioteca: historial, rutinas, entreno en curso, objetivos y ajustes. Al deshacer, lo que se haya cambiado entre medio no se toca. */
export function joinExercises(pairs: Record<string, string>) {
  const old = all(), now = joinInto(old, pairs); if (now === old) return () => {};
  const put = (a: AppData, b: AppData) => batch(() => {
    for (const [s, sig] of [['routines', routines], ['customs', customs], ['workouts', workouts]] as [('routines' | 'customs' | 'workouts'), typeof routines][]) { const A: any = a[s], B: any = b[s], m: any = { ...sig.value }; let n = 0; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) if (A[k] !== B[k] && m[k] === A[k]) { if (B[k]) m[k] = B[k]; else delete m[k]; mark(s, k); n++; } if (n) sig.value = m; }
    profile.value = { ...profile.value, ex: b.profile.ex, goals: b.profile.goals }; mark('kv', 'profile'); if (a.live !== b.live && live.value === a.live) { live.value = b.live; mirror(); mark('kv', 'live'); }
  }); put(old, now); joined.value = { ...joined.value, ...pairs }; return () => { const j = { ...joined.value }; for (const k in pairs) delete j[k]; batch(() => { put(now, old); joined.value = j; }); };
}
export function saveBody(e: BodyEntry) { const p = body.value.find(x => x.d === e.d); body.value = [...body.value.filter(x => x.d !== e.d), { ...p, ...e }].sort((a, b) => (a.d < b.d ? -1 : 1)); mark('kv', 'body'); }
export function removeBody(d: string) { const old = body.value; body.value = old.filter(x => x.d !== d); mark('kv', 'body'); return () => { body.value = old; mark('kv', 'body'); }; }
export function setWater(w: WaterLog) { water.value = w; mark('kv', 'water', 60); }
export function patchProfile(p: Partial<Profile>) { profile.value = { ...profile.value, ...p }; mark('kv', 'profile'); }
export const patchGames = (p: Partial<GamePrefs>) => patchProfile({ games: { ...profile.value.games, ...p } });
export function patchPrefs(id: string, p: Partial<ExercisePrefs>) { const e: any = { ...profile.value.ex[id], ...p }; for (const k in e) if (e[k] == null || e[k] === '' || e[k] === false) delete e[k]; const m = { ...profile.value.ex }; if (Object.keys(e).length) m[id] = e; else delete m[id]; patchProfile({ ex: m }); }
/** Cambia la unidad de un ejercicio, o la general si no se dice cuál. El salto de peso propio se olvida: 2,5 kg no sirve en libras. */
export function setUnit(id: string | undefined, u: Unit) { if (!id) { patchProfile({ unit: u === 'kg' ? undefined : u }); return; } patchPrefs(id, { unit: u === (profile.value.unit || 'kg') ? undefined : u, step: undefined }); }
/** El entreno en curso se guarda además al tiro en una copia espejo: si el teléfono se apaga, no se pierde ni una serie. */
export function setLive(l: Live | null, now = false) { live.value = l ? { ...l, updated: Date.now() } : null; mirror(); mark('kv', 'live', now ? 20 : 600); }
export function editLive(f: (l: Live) => void) { if (!live.value) return; const c = structuredClone(live.value); f(c); setLive(c); }
export function replaceAll(d: AppData) { const gone: [Store, string][] = [...Object.keys(routines.value).map(k => ['routines', k] as [Store, string]), ...Object.keys(customs.value).map(k => ['customs', k] as [Store, string]), ...Object.keys(workouts.value).map(k => ['workouts', k] as [Store, string])]; fill(d); for (const [s, k] of gone) mark(s, k); markAll(); mirror(); return flush(); }
