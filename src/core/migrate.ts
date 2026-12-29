/** Limpieza de datos, paso de la versión 1 a la 2 y respaldos. Nada de lo que venga mal puede romper la app. */
import { cleanWater, cleanWaterPrefs, joinWater } from './agua';
import { cleanLeague, cleanPersona, joinLeague, joinPersona } from './motiva';
import { DEFAULT_GAMES, DEFAULT_PROFILE, emptyData, GAME_IDS, type Access, type AnyGame, type AppData, type BodyEntry, type CustomExercise, type GameId, type GamePrefs, type Goal, type Live, type LiveSet, type Metric, type Profile, type RestLog, type RoutePrefs, type Routine, type SetData, type SetKind, type Workout } from './types';
import { SPORTS, type Route, type Sport } from '../ruta/calc';
import type { Unit } from './units';
import { uid } from './util';

const num = (x: any, lo = 0, hi = 1e15): number | undefined => { const n = typeof x === 'string' ? parseFloat(x.replace(',', '.')) : x; return typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi ? n : undefined; };
const str = (x: any, max = 2000): string | undefined => (typeof x === 'string' && x.trim() ? x.slice(0, max) : undefined);
const obj = (x: any): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x);
const arr = (x: any): any[] => (Array.isArray(x) ? x : []);
const tidy = <T extends object>(o: T): T => { for (const k in o) if (o[k] === undefined) delete o[k]; return o; };
const KIND: Record<string, SetKind> = { n: 'normal', w: 'warmup', f: 'failure', d: 'drop', normal: 'normal', warmup: 'warmup', failure: 'failure', drop: 'drop' }, METRIC: Record<string, Metric> = { w: 'weight', bw: 'body', t: 'time', c: 'cardio', weight: 'weight', body: 'body', time: 'time', cardio: 'cardio' };

export const cleanSet = (s: any): SetData => tidy({ kind: KIND[s?.kind ?? s?.t] || 'normal', kg: num(s?.kg, 0, 2000), reps: num(s?.reps ?? s?.r, 0, 1000), secs: num(s?.secs ?? s?.s, 0, 36000), mins: num(s?.mins ?? s?.min, 0, 1440), km: num(s?.km, 0, 1000), rir: num(s?.rir, 0, 10) });
const cleanItem = (it: any) => tidy({ ex: String(it?.ex ?? ''), note: str(it?.note), ss: num(it?.ss, 0, 99), sets: arr(it?.sets).map(cleanSet) });
const NOW_ = GAME_IDS as readonly string[], GAME: string[] = [...NOW_, 'ritmo'], game = (x: any): AnyGame | undefined => (GAME.includes(x) ? x : undefined);
const cleanRests = (l: any): RestLog[] | undefined => { const o = arr(l).filter(obj).slice(0, 200).map(r => tidy({ late: num(r.late, 0, 86400) ?? 0, g: game(r.g), pts: num(r.pts, 0, 1e7), reto: r.reto ? true : undefined })); return o.length ? o : undefined; };
export const cleanGoals = (l: any): Goal[] => arr(l).filter(g => obj(g) && g.ex).slice(0, 60).map(g => tidy({ id: String(g.id || uid()), ex: String(g.ex), kg: num(g.kg, 0, 2000), reps: num(g.reps, 1, 1000), secs: num(g.secs, 1, 36000), created: num(g.created, 1) || Date.now() })).filter(g => g.kg || g.reps || g.secs);
export function cleanGames(g: any): GamePrefs { const d = DEFAULT_GAMES; if (!obj(g)) return { ...d, best: {}, seen: [] }; const best: GamePrefs['best'] = {}; if (obj(g.best)) for (const k of GAME) { const v = num(g.best[k], 1, 1e7); if (v) best[k as AnyGame] = v; } return tidy({ on: g.on == null ? d.on : !!g.on, auto: !!g.auto, sound: g.sound == null ? d.sound : !!g.sound, last: NOW_.includes(g.last) ? (g.last as GameId) : undefined, best, seen: [...new Set(arr(g.seen).filter(x => GAME.includes(x)))] as AnyGame[] }); }
const sport = (x: any): Sport | undefined => (SPORTS.includes(x) ? x : undefined), secs = (l: any) => arr(l).map(x => num(x, 0, 864e2)).filter((x): x is number => x != null);
/** Resumen de una ruta. Si viene sin actividad o sin distancia, el entreno sigue siendo un entreno normal. */
export function cleanRoute(r: any): Route | undefined { const s = obj(r) ? sport(r.sport) : undefined, m = num(r?.m, 0, 2e6); if (!s || m == null) return undefined; const top = arr(r.top).filter(x => Array.isArray(x) && num(x[0], 100) && num(x[1], 1)).slice(0, 8).map((x): [number, number] => [x[0], x[1]]), km = secs(r.km).slice(0, 500); return tidy({ sport: s, m, mv: num(r.mv, 0, 6e5) ?? 0, up: num(r.up, 0, 3e4), dn: num(r.dn, 0, 3e4), hi: num(r.hi, -500, 9000), lo: num(r.lo, -500, 9000), line: str(r.line, 4000), km: km.length ? km : undefined, top: top.length ? top : undefined, blind: num(r.blind, 1, 1e6), guide: str(r.guide, 40), src: r.src === 'app' || r.src === 'gpx' ? r.src : r.src === 'web' ? 'web' : undefined }) as Route; }
const cleanRoutePrefs = (p: any): RoutePrefs | undefined => { if (!obj(p)) return undefined; const v: RoutePrefs['voice'] = {}; if (obj(p.voice)) for (const s of SPORTS) if (typeof p.voice[s] === 'boolean') v[s] = p.voice[s]; const o = tidy({ voice: Object.keys(v).length ? v : undefined, look: ['dia', 'noche', 'foto'].includes(p.look) ? p.look : undefined, flat: p.flat ? true : undefined, whole: typeof p.whole === 'boolean' ? p.whole : undefined, last: sport(p.last) }) as RoutePrefs; return Object.keys(o).length ? o : undefined; };
export function cleanWorkout(w: any): Workout | null {
  if (!obj(w)) return null; const start = num(w.start, 1); if (!start) return null; const items = arr(w.items).map(cleanItem).filter(i => i.ex && i.sets.length), end = num(w.end, 1);
  return tidy({ id: String(w.id || uid()), name: str(w.name, 120) || 'Entreno', rid: str(w.rid), start, end: end && end > start ? end : start + 36e5, last: num(w.last ?? w.ls, 1), note: str(w.note), items, done: num(w.done ?? w.cp, 0, 1), rests: cleanRests(w.rests), photo: str(w.photo, 60), pre: str(w.pre, 60), post: str(w.post, 60), route: cleanRoute(w.route), sure: w.sure === true ? true : undefined });
}
export function cleanRoutine(r: any): Routine | null {
  if (!obj(r)) return null; const now = Date.now(); return tidy({ id: String(r.id || uid()), name: str(r.name, 120) || 'Rutina', folder: str(r.folder ?? r.f, 80), days: [...new Set(arr(r.days).map(Number).filter(d => d >= 1 && d <= 7))].sort(), order: num(r.order ?? r.o) ?? 0, note: str(r.note), created: num(r.created, 1) || now, updated: num(r.updated ?? r.upd, 1) || now,
    items: arr(r.items).filter(i => i?.ex).map(i => tidy({ ...cleanItem(i), rest: num(i.rest, 0, 3600) || undefined, range: str(i.range ?? i.rr, 40) })) });
}
export function cleanCustom(c: any): CustomExercise | null { if (!obj(c)) return null; return tidy({ id: String(c.id || 'c' + uid()), name: str(c.name ?? c.n, 120) || 'Ejercicio', group: str(c.group ?? c.g, 20) || 'otro', metric: METRIC[c.metric ?? c.ty] || 'weight', gear: str(c.gear ?? c.q, 80), muscles: arr(c.muscles ?? c.m).filter(x => typeof x === 'string'), like: str(c.like ?? c.base, 40), note: str(c.note), apart: c.apart === true || undefined }); }
export function cleanBody(l: any): BodyEntry[] {
  const by = new Map<string, BodyEntry>(); for (const e of arr(l)) if (obj(e) && /^\d{4}-\d{2}-\d{2}$/.test(e.d)) { const v = tidy({ d: e.d, kg: num(e.kg, 20, 400), fat: num(e.fat, 1, 75), muscle: num(e.muscle, 1, 90), waist: num(e.waist, 30, 250), chest: num(e.chest, 30, 250), arm: num(e.arm, 10, 90), thigh: num(e.thigh, 20, 130), hip: num(e.hip, 30, 250) }); if (Object.keys(v).length > 1) by.set(e.d, { ...by.get(e.d), ...v }); } return [...by.values()].sort((a, b) => (a.d < b.d ? -1 : 1));
}
const level = (x: any): 1 | 2 | undefined => (x === 1 || x === 2 ? x : undefined), yes = (x: any): true | undefined => (x === true ? true : undefined);
export const cleanAccess = (a: any): Access | undefined => { if (!obj(a)) return undefined; const o = tidy({ size: level(a.size), contrast: yes(a.contrast), long: yes(a.long), voice: yes(a.voice), flash: yes(a.flash), pace: level(a.pace), keys: yes(a.keys) }) as Access; return Object.keys(o).length ? o : undefined; };
const unit = (x: any): Unit | undefined => (x === 'lb' || x === 'kg' ? x : undefined);
export function cleanProfile(p: any): Profile {
  const d = DEFAULT_PROFILE, b = (x: any, y: boolean) => (x == null ? y : !!x); if (!obj(p)) return { ...d, ex: {}, games: cleanGames(null) }; const ex: Profile['ex'] = {}, goals = cleanGoals(p.goals); if (obj(p.ex)) for (const k in p.ex) { const e = p.ex[k]; if (obj(e)) { const v = tidy({ note: str(e.note), bar: num(e.bar, 0, 100), step: num(e.step, 0.25, 50), fav: e.fav ? true : undefined, rest: num(e.rest, 0, 3600), unit: unit(e.unit) }); if (Object.keys(v).length) ex[k] = v; } }
  return tidy({ rest: num(p.rest, 0, 3600) ?? d.rest, goal: num(p.goal, 1, 7) ?? d.goal, sound: b(p.sound, d.sound), haptics: b(p.haptics, d.haptics), notify: b(p.notify ?? p.nt, d.notify), awake: b(p.awake, d.awake), coach: b(p.coach, d.coach), rir: b(p.rir, d.rir), motion: p.motion === 'less' ? 'less' : 'auto', bar: num(p.bar, 0, 60) ?? d.bar, plates: arr(p.plates).map(Number).filter(x => x > 0 && x <= 50).length ? arr(p.plates).map(Number).filter(x => x > 0 && x <= 50) : d.plates, unit: unit(p.unit), platesLb: arr(p.platesLb).map(Number).filter(x => x > 0 && x <= 100).length ? arr(p.platesLb).map(Number).filter(x => x > 0 && x <= 100) : undefined, backup: num(p.backup ?? p.bk, 1), ex, imported: str(p.imported ?? p.imp, 80), seen: str(p.seen, 20), name: str(p.name, 60), goals: goals.length ? goals : undefined, games: cleanGames(p.games), water: cleanWaterPrefs(p.water), me: cleanPersona(p.me), league: cleanLeague(p.league), noDuo: p.noDuo ? true : undefined, route: cleanRoutePrefs(p.route), access: cleanAccess(p.access) }) as Profile;
}
export function cleanLive(a: any): Live | null {
  if (!obj(a) || !Array.isArray(a.items)) return null; const start = num(a.start, 1); if (!start) return null; const plan = (s: any): SetData | undefined => { if (obj(s.plan)) return cleanSet(s.plan); const p = cleanSet({ t: s.t, kg: s.tk, r: s.tr, s: s.ts, min: s.tmin, km: s.tkm }); return Object.keys(p).length > 1 ? p : undefined; };
  return tidy({ id: String(a.id || uid()), name: str(a.name, 120) || 'Entreno', rid: str(a.rid), start, updated: num(a.updated ?? a.upd, 1) || start, note: str(a.note), last: num(a.last ?? a.la, 1), cur: num(a.cur, 0, 200), rest: obj(a.rest) && num(a.rest.end, 1) ? { end: a.rest.end, total: num(a.rest.total, 0) || 0, i: num(a.rest.i, 0) || 0, j: num(a.rest.j, 0) || 0 } : null, rests: cleanRests(a.rests), photo: str(a.photo, 60), pre: str(a.pre, 60), noPre: a.noPre ? true : undefined, still: num(a.still, 1),
    items: a.items.filter((i: any) => i?.ex).map((i: any) => tidy({ ex: String(i.ex), rest: num(i.rest, 0, 3600) || undefined, range: str(i.range ?? i.rr, 40), note: str(i.note), ss: num(i.ss, 0, 99), sets: arr(i.sets).map((s: any): LiveSet => tidy({ ...cleanSet(s), ok: s.ok ?? s.d ? true : undefined, at: num(s.at, 1), plan: plan(s) })) })) });
}
const index = <T extends { id: string }>(src: any, f: (x: any) => T | null): Record<string, T> => { const o: Record<string, T> = {}; for (const [k, v] of Array.isArray(src) ? src.map(x => [x?.id, x] as const) : obj(src) ? Object.entries(src) : []) { const c = f(obj(v) ? { ...v, id: v.id ?? k } : v); if (c) o[c.id] = c; } return o; };

/** Acepta datos de cualquier versión y devuelve siempre algo válido. */
export function toData(raw: any): AppData {
  const e = emptyData(); if (!obj(raw)) return e; const v1 = 'wo' in raw || 'rt' in raw || 'prof' in raw;
  return v1 ? { routines: index(raw.rt, cleanRoutine), customs: index(raw.ex, cleanCustom), workouts: index(raw.wo, cleanWorkout), body: cleanBody(raw.body?.e), profile: cleanProfile(raw.prof), live: cleanLive(raw.act), water: cleanWater(raw.water) }
    : { routines: index(raw.routines, cleanRoutine), customs: index(raw.customs, cleanCustom), workouts: index(raw.workouts, cleanWorkout), body: cleanBody(raw.body), profile: cleanProfile(raw.profile), live: cleanLive(raw.live), water: cleanWater(raw.water) };
}
export const counts = (d: AppData) => ({ routines: Object.keys(d.routines).length, workouts: Object.keys(d.workouts).length, customs: Object.keys(d.customs).length, body: d.body.length });
export const isEmpty = (d: AppData) => { const c = counts(d); return !c.routines && !c.workouts && !c.customs && !c.body && !d.live && !Object.keys(d.water).length; };

export const makeBackup = (d: AppData) => JSON.stringify({ app: 'lightw', v: 2, at: Date.now(), data: { ...d, live: null } });
/** Lee un respaldo de LightW 2 o de la versión 1 («mis-rutinas»). Lanza si no lo es. */
export function readBackup(text: string): { data: AppData; at?: number } {
  const j = JSON.parse(text); if (!obj(j)) throw new Error('formato'); if (j.app === 'lightw' && obj(j.data)) return { data: toData(j.data), at: num(j.at, 1) }; if (j.app === 'mis-rutinas') return { data: toData({ ...j, act: null }), at: num(j.at, 1) }; throw new Error('formato');
}
/** Objetivos de los dos lados y el mejor récord de cada juego. */
function join(a: Profile, b: Profile): Partial<Profile> { const g = new Map((a.goals || []).map(x => [x.id, x])); for (const x of b.goals || []) g.set(x.id, x); const best = { ...a.games.best }; for (const k of GAME as AnyGame[]) { const v = Math.max(best[k] || 0, b.games.best[k] || 0); if (v) best[k] = v; } const me = joinPersona(a.me, b.me), league = joinLeague(a.league, b.league); return { ...(g.size ? { goals: [...g.values()] } : {}), ...(me ? { me } : {}), ...(league ? { league } : {}), ...(b.water ? { water: b.water } : {}), games: { ...a.games, best, seen: [...new Set([...a.games.seen, ...b.games.seen])] } }; }
/** Suma un respaldo a lo que ya hay: lo del respaldo manda solo donde coincide el mismo registro. */
export function merge(a: AppData, b: AppData): AppData {
  const body = new Map(a.body.map(x => [x.d, x])); for (const x of b.body) body.set(x.d, { ...body.get(x.d), ...x });
  return { routines: { ...a.routines, ...b.routines }, customs: { ...a.customs, ...b.customs }, workouts: { ...a.workouts, ...b.workouts }, body: [...body.values()].sort((x, y) => (x.d < y.d ? -1 : 1)), profile: { ...a.profile, rest: b.profile.rest, goal: b.profile.goal, sound: b.profile.sound, bar: b.profile.bar, plates: b.profile.plates, ...(b.profile.unit ? { unit: b.profile.unit } : {}), ...(b.profile.platesLb ? { platesLb: b.profile.platesLb } : {}), coach: b.profile.coach, rir: b.profile.rir, ex: { ...a.profile.ex, ...b.profile.ex }, ...join(a.profile, b.profile) }, live: a.live, water: joinWater(a.water, b.water) };
}
/** Planilla con cada serie en una fila, para abrir en Excel. */
export function toCSV(d: AppData, name: (id: string) => string): string {
  const q = (v: any) => { const s = v == null ? '' : String(v); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }, n = (v?: number) => (v == null ? '' : String(v).replace('.', ',')), dt = (t: number) => { const x = new Date(t), p = (k: number) => String(k).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())} ${p(x.getHours())}:${p(x.getMinutes())}`; }, KN = { normal: 'normal', warmup: 'calentamiento', failure: 'al fallo', drop: 'drop set' };
  const rows = [['entreno', 'inicio', 'fin', 'ejercicio', 'serie', 'tipo', 'kg', 'repeticiones', 'segundos', 'minutos', 'km', 'nota']]; for (const w of Object.values(d.workouts).sort((a, b) => a.start - b.start)) for (const it of w.items) it.sets.forEach((s, i) => rows.push([w.name, dt(w.start), dt(w.end), name(it.ex), String(i + 1), KN[s.kind], n(s.kg), n(s.reps), n(s.secs), n(s.mins), n(s.km), it.note || '']));
  return '\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n');
}
