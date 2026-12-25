/* Lo que anima a seguir: puntos de la semana, misiones, premios para el personaje y el ranking con amigos.
   Reglas de la casa:
   - todo se calcula desde los entrenos guardados, así que no se pierde, no se duplica y vuelve entero con un respaldo;
   - nada castiga por faltar ni quita lo ganado, y la semana suma por TU meta: el que entrena 3 de 3 vale lo mismo que el que entrena 5 de 5;
   - pasarse de la meta no da más puntos (el descanso también es parte del plan), y entrenar dos veces en un día no cuenta doble;
   - el premio se elige entre tres piezas a la vista: no hay sorteos ni nada que comprar. */
import type { Exercise } from './exercises';
import { soft, ZONES } from './exercises';
import { between, isWork, muscleSets, streak, workSets, type Index, type Resolve } from './stats';
import { cleanSkin, CLASSIC, decode, encode, LOCKED, nameFor, sameSkin, seeded, type Skin } from './skins';
import { GAME_IDS, type AnyGame, type GameId, type RestLog, type Workout } from './types';
import { addDays, dayKey, keyDate, startOfWeek, sum } from './util';

/** Hasta cuánto después del aviso se cuenta como volver a tiempo, en segundos. */
export const GRACE = 15;
/** Discos que sumas al volver a tiempo: un par por descanso, dos si además cumpliste el reto. */
export const platesOf = (l: RestLog[] = []) => l.reduce((n, r) => n + (r.late <= GRACE ? (r.reto ? 2 : 1) : 0), 0);
export const onTime = (l: RestLog[] = []) => l.filter(r => r.late <= GRACE).length;

// ---- la semana en números ----
export interface Raw { start: number; list: Workout[]; days: number; on: number; rests: number; retos: number; marks: number; plates: number }
/** Un entreno cuenta con tres series hechas o diez minutos de cardio: abrir y cerrar la app no suma. */
export const counts = (w: Workout) => workSets(w) >= 3 || w.items.some(i => sum(i.sets.map(s => s.mins || 0)) >= 10);
export function weekRaw(ix: Index, now: number, live: RestLog[] = []): Raw {
  const start = startOfWeek(now), list = between(ix.list, start, addDays(start, 7)).filter(counts), rests = [...list.flatMap(w => w.rests || []), ...live];
  return { start, list, days: new Set(list.map(w => dayKey(w.start))).size, on: onTime(rests), rests: rests.length, retos: rests.filter(r => r.reto).length, marks: sum(list.map(w => ix.prs.get(w.id)?.length || 0)), plates: platesOf(rests) };
}

// ---- misiones ----
export interface Mission { id: string; text: string; /** por qué vale la pena */ tip: string; goal: number; now: number; done: boolean }
type Rule = { id: string; make: (c: Ctx, r: () => number) => { text: string; tip: string; goal: number; read: (w: Raw) => number } | null };
interface Ctx { goal: number; ix: Index; ex: Resolve; /** cuatro semanas antes de esta */ past: Workout[]; start: number }
const n_ = (n: number, a: string, b: string) => `${n} ${n === 1 ? a : b}`;
const FOCUS: Rule[] = [
  { id: 'tiempo', make: c => { const l = c.past.flatMap(w => w.rests || []), g = Math.min(30, Math.max(8, Math.round((l.length / 4) * 0.6))); return { text: `Vuelve a tiempo en ${g} descansos`, tip: 'Empieza la serie apenas suena el aviso', goal: g, read: w => w.on }; } },
  { id: 'reto', make: c => (c.past.some(w => w.rests?.some(r => r.g)) ? { text: 'Cumple 5 retos en los descansos', tip: 'Cada juego trae uno distinto', goal: 5, read: w => w.retos } : null) },
  { id: 'completo', make: () => ({ text: 'Termina 2 entrenos con todas sus series', tip: 'Si te falta tiempo, quita series antes de partir', goal: 2, read: w => w.list.filter(x => (x.done ?? 1) >= 0.999 && workSets(x) >= 6).length }) },
  { id: 'marca', make: () => ({ text: 'Supera tu marca en un ejercicio', tip: 'Una repetición más ya cuenta', goal: 1, read: w => w.marks }) },
];
const CARE: Rule[] = [
  { id: 'foto', make: () => ({ text: 'Saca la foto de antes y después en 2 entrenos', tip: 'Se toma en cinco segundos', goal: 2, read: w => w.list.filter(x => x.pre && x.post).length }) },
  { id: 'calienta', make: () => ({ text: 'Anota el calentamiento en 2 entrenos', tip: 'Una serie liviana antes de la pesada', goal: 2, read: w => w.list.filter(x => x.items.some(i => i.sets.some(s => s.kind === 'warmup'))).length }) },
  { id: 'atras', make: c => { const z = muscleSets(c.past, c.ex).zone, k = ['pecho', 'espalda', 'hombro', 'biceps', 'triceps', 'cuadriceps', 'femoral', 'gluteo', 'pantorrilla', 'abdomen'].filter(q => (z[q] || 0) > 0).sort((a, b) => (z[a] || 0) - (z[b] || 0))[0]; return k ? { text: `Haz 6 series de ${ZONES[k].toLowerCase()}`, tip: 'Es lo que menos has trabajado este mes', goal: 6, read: w => Math.floor(muscleSets(w.list, c.ex).zone[k] || 0) } : null; } },
  { id: 'suave', make: () => ({ text: 'Suma 3 ejercicios de estiramiento o postura', tip: 'Hay una rutina corta en los planes listos', goal: 3, read: () => 0 }) },
  { id: 'nuevo', make: () => ({ text: 'Haz un ejercicio que no hacías hace un mes', tip: 'Cambiar uno de vez en cuando también ayuda', goal: 1, read: () => 0 }) },
];
/** Las tres misiones de una semana. Dependen solo de la semana y de lo que hiciste antes: no cambian a mitad de camino. */
export function missionsOf(ix: Index, ex: Resolve, goal: number, now: number, live: RestLog[] = []): Mission[] {
  const raw = weekRaw(ix, now, live), past = between(ix.list, addDays(raw.start, -28), raw.start), c: Ctx = { goal, ix, ex, past, start: raw.start }, r = seeded('m' + dayKey(raw.start)), G = Math.min(6, Math.max(2, goal));
  const read: Record<string, (w: Raw) => number> = { suave: w => sum(w.list.map(x => x.items.filter(i => soft(ex(i.ex)) && i.sets.length).length)), nuevo: w => { const old = new Set(past.flatMap(x => x.items.map(i => i.ex))); return past.length ? new Set(w.list.flatMap(x => x.items.filter(i => i.sets.some(isWork) && !old.has(i.ex)).map(i => i.ex))).size : 0; } };
  const one = (l: Rule[], skip = ''): { id: string; m: NonNullable<ReturnType<Rule['make']>> } => { const o = l.filter(x => x.id !== skip), k = Math.floor(r() * o.length); for (let i = 0; i < o.length; i++) { const q = o[(k + i) % o.length], m = q.make(c, r); if (m) return { id: q.id, m }; } return { id: l[0].id, m: l[0].make(c, r)! }; };
  const list = [{ id: 'dias', m: { text: `Entrena ${n_(G, 'día', 'días')}`, tip: 'Es tu meta de la semana; se cambia en Ajustes', goal: G, read: (w: Raw) => w.days } }, one(FOCUS), one(CARE, past.length ? '' : 'nuevo')];
  return list.map(({ id, m }) => { const v = (read[id] || m.read)(raw); return { id, text: m.text, tip: m.tip, goal: m.goal, now: Math.min(m.goal, v), done: v >= m.goal }; });
}

// ---- puntos ----
export interface Points { total: number; parts: { id: 'dias' | 'foco' | 'marcas' | 'retos' | 'misiones'; name: string; pts: number; max: number; text: string }[] }
/** Puntos de la semana, de 0 a 1.000. Lo que más pesa es cumplir tu propia meta; después, volver a tiempo de los descansos. */
export function pointsOf(w: Raw, goal: number, M: Mission[]): Points {
  const G = Math.min(6, Math.max(3, goal)), d = Math.min(w.days, G), done = M.filter(m => m.done).length, foco = w.rests ? Math.round((250 * w.on) / w.rests * Math.min(1, w.rests / 12)) : 0, P: Points['parts'] = [
    { id: 'dias', name: 'Días', pts: Math.round((400 * d) / G), max: 400, text: `${w.days} de ${G}` }, { id: 'foco', name: 'Foco', pts: foco, max: 250, text: w.rests ? `${w.on} de ${n_(w.rests, 'descanso', 'descansos')} a tiempo` : 'Usa el descanso de la app' }, { id: 'misiones', name: 'Misiones', pts: done * 50, max: 150, text: `${done} de ${M.length}` },
    { id: 'marcas', name: 'Marcas', pts: Math.min(3, w.marks) * 40, max: 120, text: w.marks ? n_(w.marks, 'marca superada', 'marcas superadas') : 'Ninguna todavía' }, { id: 'retos', name: 'Retos', pts: Math.min(8, w.retos) * 10, max: 80, text: n_(w.retos, 'reto de los juegos', 'retos de los juegos') } ]; return { total: sum(P.map(x => x.pts)), parts: P };
}

// ---- premios ----
/** Tu personaje: la skin puesta, las guardadas, las piezas que ganaste (en el orden en que las elegiste) y desde cuándo juntas premios. */
export interface Persona { skin: Skin; closet: Skin[]; own: string[]; since: number; /** regalo de bienvenida */ gift: number }
export const newPersona = (ix: Index, now = Date.now()): Persona => ({ skin: CLASSIC, closet: [], own: [], since: startOfWeek(now), gift: ix.list.length >= 5 ? 3 : 1 });
/** Cuántas piezas has ganado en total: una por día entrenado (hasta tu meta), otra al cumplir la semana y otra con las tres misiones. */
export function earned(ix: Index, ex: Resolve, goal: number, p: Persona, now = Date.now()): number {
  let n = p.gift; for (let t = startOfWeek(p.since), k = 0; t <= now && k < 520; t = addDays(t, 7), k++) { const w = weekRaw(ix, t + 36e5), G = Math.min(6, Math.max(2, goal)); if (!w.days) continue; n += Math.min(w.days, G) + (w.days >= G ? 1 : 0) + (missionsOf(ix, ex, goal, t + 36e5).every(m => m.done) ? 1 : 0); } return n;
}
export const pendingOf = (total: number, p: Persona) => Math.max(0, Math.min(LOCKED.length - p.own.length, total - p.own.length));
/** Tres piezas a elección. Con las mismas piezas ganadas salen siempre las mismas tres: cerrar y abrir no cambia nada. */
export function offer(own: string[], seed: number): string[] {
  const left = LOCKED.filter(x => !own.includes(x.key)); if (left.length <= 3) return left.map(x => x.key); const r = seeded(`p${seed}.${own.length}`), n = own.length, W = (lv = 1) => (lv === 1 ? 1 : lv === 2 ? (n < 5 ? 0.12 : 0.9) : n < 12 ? 0.03 : 0.8), out: typeof left = [];
  while (out.length < 3) { const l = left.filter(x => !out.includes(x) && (out.length === 0 ? x.slot === 'head' || x.slot === 'back' : !out.some(o => o.slot === x.slot))), pool = l.length ? l : left.filter(x => !out.includes(x)); let q = r() * sum(pool.map(x => W(x.piece.lv))); out.push(pool.find(x => (q -= W(x.piece.lv)) <= 0) || pool[0]); } return out.map(x => x.key).sort((a, b) => (r() < 0.5 ? -1 : a < b ? -1 : 1));
}
export function cleanPersona(x: any): Persona | undefined { if (!x || typeof x !== 'object') return undefined; const keys = new Set(LOCKED.map(l => l.key)), closet: Skin[] = []; for (const k of Array.isArray(x.closet) ? x.closet : []) { const s = cleanSkin(k); if (s && closet.length < 24 && !closet.some(q => sameSkin(q, s))) closet.push(s); } return { skin: cleanSkin(x.skin) || CLASSIC, closet, own: [...new Set((Array.isArray(x.own) ? x.own : []).filter((k: any) => keys.has(k)))] as string[], since: Number.isFinite(x.since) && x.since > 0 ? x.since : Date.now(), gift: Math.min(5, Math.max(0, Math.round(x.gift) || 0)) }; }
/** Dos copias del personaje (otro teléfono, un respaldo): se suman las piezas y las skins guardadas. */
export function joinPersona(a?: Persona, b?: Persona): Persona | undefined { if (!a || !b) return a || b; const closet = [...a.closet]; for (const s of b.closet) if (closet.length < 24 && !closet.some(q => sameSkin(q, s))) closet.push(s); return { skin: sameSkin(a.skin, CLASSIC) ? b.skin : a.skin, closet, own: [...new Set([...a.own, ...b.own])], since: Math.min(a.since, b.since), gift: Math.max(a.gift, b.gift) }; }

// ---- ranking con amigos, sin servidor: cada uno manda su semana en un enlace ----
export interface Card { /** lunes de la semana */ week: string; pts: number; days: number; goal: number; on: number; rests: number; marks: number; retos: number; done: number; streak: number; plates: number; best: Partial<Record<AnyGame, number>>; /** código de su skin */ skin: string }
export interface Friend { id: string; name: string; /** sus últimas semanas, por lunes */ cards: Record<string, Card>; at: number }
export interface League { /** identificador al azar, para que tus semanas caigan siempre en la misma fila */ id: string; name: string; friends: Friend[] }
export function cardOf(ix: Index, ex: Resolve, goal: number, best: Card['best'], skin: Skin, now = Date.now(), live: RestLog[] = []): Card { const w = weekRaw(ix, now, live), M = missionsOf(ix, ex, goal, now, live); return { week: dayKey(w.start), pts: pointsOf(w, goal, M).total, days: w.days, goal: Math.min(6, Math.max(3, goal)), on: w.on, rests: w.rests, marks: w.marks, retos: w.retos, done: M.filter(m => m.done).length, streak: streak(ix, now), plates: w.plates, best, skin: encode(skin) }; }
const b64 = { to: (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), from: (s: string) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))) };
const check = (s: string) => { let h = 5381; for (const c of s) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return (h % 1048576).toString(36).padStart(4, '0').slice(-4); };
const LATE: GameId[] = ['salta', 'penal', 'quemada'], ALL: AnyGame[] = [...GAME_IDS, 'ritmo'];
/** La semana en texto corto: lleva solo nombre, puntos y skin. Nada de pesos, medidas ni fotos. */
export function packCard(l: Pick<League, 'id' | 'name'>, c: Card): string { const t = [1, l.id, l.name.replace(/[~\n]/g, ' ').slice(0, 24), c.week.replace(/-/g, ''), ...[c.pts, c.days, c.goal, c.on, c.rests, c.marks, c.retos, c.done, c.streak, c.plates, c.best.corre || 0, c.best.pega || 0, c.best.ritmo || 0].map(n => Math.round(n).toString(36)), c.skin.replace(/^LW-|-/g, ''), /* los juegos nuevos van al final: una versión anterior los pasa por alto */ ...LATE.map(g => Math.round(c.best[g] || 0).toString(36))].join('~'), b = b64.to(t); return b + check(b); }
/** Busca un código dentro de lo que pegaron (el enlace, el mensaje entero o el puro código). Null si no hay uno sano. */
export function readCard(text: string): { id: string; name: string; card: Card } | null {
  const m = String(text || '').match(/liga=([\w-]{24,})/) || String(text || '').match(/(?:^|\s)([\w-]{40,})(?:\s|$)/); if (!m) return null; const b = m[1].slice(0, -4); if (check(b) !== m[1].slice(-4)) return null;
  try { const p = b64.from(b).split('~'); if (p[0] !== '1' || p.length < 18) return null; const n = p.slice(4, 17).map(x => parseInt(x, 36)), cap = [1000, 7, 6, 2000, 2000, 200, 2000, 3, 5000, 4000, 1e7, 1e7, 1e7]; if (n.some((x, i) => !Number.isFinite(x) || x < 0 || x > cap[i]) || !/^\d{8}$/.test(p[3])) return null; const week = `${p[3].slice(0, 4)}-${p[3].slice(4, 6)}-${p[3].slice(6)}`; if (dayKey(startOfWeek(keyDate(week))) !== week || !/^[\w-]{4,20}$/.test(p[1])) return null; const skin = decode(p[17]);
    return { id: p[1], name: p[2].trim() || 'Sin nombre', card: { week, pts: n[0], days: n[1], goal: n[2], on: n[3], rests: n[4], marks: n[5], retos: n[6], done: n[7], streak: n[8], plates: n[9], best: { ...(n[10] ? { corre: n[10] } : {}), ...(n[11] ? { pega: n[11] } : {}), ...(n[12] ? { ritmo: n[12] } : {}), ...Object.fromEntries(LATE.map((g, i) => [g, parseInt(p[18 + i] || '0', 36)] as const).filter(x => x[1] > 0 && x[1] <= 1e7)) }, skin: encode(skin || CLASSIC) } }; } catch { return null; }
}
const KEEP = 8;
/** Suma la semana de un amigo. Si ya había una igual, queda la que tenga más puntos (en la semana solo se sube). */
export function putCard(l: League, x: { id: string; name: string; card: Card }, now = Date.now()): League { if (x.id === l.id) return l; const old = l.friends.find(f => f.id === x.id), c = old?.cards[x.card.week], cards = { ...old?.cards, [x.card.week]: c && c.pts > x.card.pts ? { ...c, skin: x.card.skin } : x.card }, keep = Object.keys(cards).sort().slice(-KEEP), f: Friend = { id: x.id, name: x.name, at: now, cards: Object.fromEntries(keep.map(k => [k, cards[k]])) }; return { ...l, friends: [...l.friends.filter(q => q.id !== x.id), f].slice(-60) }; }
const nat = (x: any, max: number) => (Number.isFinite(x) ? Math.min(max, Math.max(0, Math.round(x))) : 0);
export function cleanCard(c: any): Card | null { if (!c || typeof c !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(c.week)) return null; const best: Card['best'] = {}; for (const g of ALL) { const v = nat(c.best?.[g], 1e7); if (v) best[g] = v; } const k = decode(c.skin); return { week: c.week, pts: nat(c.pts, 1000), days: nat(c.days, 7), goal: nat(c.goal, 7) || 3, on: nat(c.on, 2000), rests: nat(c.rests, 2000), marks: nat(c.marks, 200), retos: nat(c.retos, 2000), done: nat(c.done, 3), streak: nat(c.streak, 5000), plates: nat(c.plates, 4000), best, skin: encode(k || CLASSIC) }; }
export function cleanLeague(x: any): League | undefined { if (!x || typeof x !== 'object' || !/^[\w-]{4,20}$/.test(String(x.id))) return undefined; const friends: Friend[] = []; for (const f of Array.isArray(x.friends) ? x.friends : []) { if (!f || !/^[\w-]{4,20}$/.test(String(f.id)) || friends.length >= 60) continue; const cards: Friend['cards'] = {}; for (const c of Object.values(f.cards || {})) { const q = cleanCard(c); if (q) cards[q.week] = q; } if (Object.keys(cards).length) friends.push({ id: String(f.id), name: String(f.name || 'Sin nombre').slice(0, 24), at: nat(f.at, 1e14), cards }); } return { id: String(x.id), name: String(x.name || '').slice(0, 24), friends }; }
export function joinLeague(a?: League, b?: League): League | undefined { if (!a || !b) return a || b; let l: League = { ...a, name: a.name || b.name }; for (const f of b.friends) for (const c of Object.values(f.cards)) l = putCard(l, { id: f.id, name: f.name, card: c }, f.at); return l; }
export const skinOf = (code: string): Skin => { const k = decode(code); return k ? { ...k, name: nameFor(k) } : CLASSIC; };
export type { Exercise };
