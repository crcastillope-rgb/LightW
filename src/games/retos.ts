/** Un reto distinto en cada descanso, para que el mismo juego no sea siempre igual. */
import type { GameId, Stats } from './types';

export interface Reto { text: string; goal: number; /** si es verdadero, se cumple por no pasarse */ max?: boolean; read: (s: Stats) => number }
const r = (x: number, q = 5) => Math.max(q, Math.round(x / q) * q);
const LIST: Record<GameId, ((sec: number, lv: number) => Reto)[]> = {
  // metas cerca de lo que logra una partida normal (medidas jugando miles de descansos simulados)
  corre: [(s, l) => ({ text: 'Junta # discos', goal: r(s * (2 + l * 0.2), 10), read: q => q.coins }), (s, l) => ({ text: 'Corre # metros', goal: r(s * (11.5 + l * 0.4), 50), read: q => q.m }), (_, l) => ({ text: 'Junta # discos sin chocar', goal: 30 + l * 10, read: q => q.bestStreak }), (s, l) => ({ text: 'Llega a # puntos', goal: r(s * (45 + l * 8), 100), read: q => q.score }), () => ({ text: 'Choca menos de # veces', goal: 3, max: true, read: q => q.crashes })],
  pega: [s => ({ text: s < 30 ? 'Rompe # saco' : 'Rompe # sacos', goal: Math.max(1, Math.round(s / 20)), read: q => q.bags }), s => ({ text: 'Da # golpes justos', goal: r(s * 0.55), read: q => q.perfects }), (_, l) => ({ text: 'Encadena # golpes sin fallar', goal: 14 + l * 4, read: q => q.bestStreak }), (s, l) => ({ text: 'Llega a # puntos', goal: r(s * (28 + l * 5), 100), read: q => q.score })],
  ritmo: [(s, l) => ({ text: 'Levanta # kg', goal: Math.min(340, r(60 + s * 1.4 + l * 10, 10)), read: q => q.top }), s => ({ text: 'Saca tres luces # veces', goal: Math.max(2, Math.round(s / 12)), read: q => q.three }), s => ({ text: 'Haz # repeticiones válidas', goal: Math.max(3, Math.round(s / 8.5)), read: q => q.valid }), s => ({ text: 'Levanta # kg en total', goal: r(s * 12, 50), read: q => q.total })],
};
export const retoOf = (g: GameId, turn: number, sec: number): Reto => LIST[g][turn % LIST[g].length](sec, Math.min(6, turn));
export const retoOk = (x: Reto, s: Stats | null, end: boolean) => !!s && (x.max ? end && x.read(s) < x.goal : x.read(s) >= x.goal);
