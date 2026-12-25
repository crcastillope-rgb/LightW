/* El tiempo de cada ejercicio: cuánto dura subir, bajar y aguantar, y qué indicación va en cada momento.
   El movimiento en sí (cuerpo y máquinas) está en rigs/. */
export interface Anim {
  /** indicaciones, una por fase */ c: string[];
  /** segundos de cada fase */ d: number[];
  /** pausas: al partir y al llegar */ hold?: [number, number];
  /** la primera fase baja el peso (se hace lento y parejo) */ dn?: 1;
  /** más de dos fases seguidas */ seq?: 1;
  /** ciclo continuo: pedalear, trotar */ cyc?: 1;
  /** momento de la foto fija, de 0 a 1 */ kp?: number;
  _tl?: { S: Seg[]; T: number };
}
export interface Seg { a: number; b: number; dur: number; cue?: string; /** 1 = va, -1 = vuelve, 0 = aguanta */ dir?: number }
export function timeline(A: Anim): { S: Seg[]; T: number } {
  if (A._tl) return A._tl; const d = A.d, h = A.hold || [0.5, 0.25], c = A.c; let S: Seg[];
  if (A.cyc) S = [{ a: 0, b: 1, dur: d[0], cue: c[0] }]; else if (A.seq) S = d.map((x, i) => ({ a: i, b: i + 1, dur: x, cue: c[i] })); else S = [{ a: 0, b: 1, dur: d[0], cue: c[0], dir: 1 }, { a: 1, b: 1, dur: h[1], cue: c[0], dir: 0 }, { a: 1, b: 0, dur: d[1], cue: c[1], dir: -1 }, { a: 0, b: 0, dur: h[0], cue: c[1], dir: 0 }];
  S = S.filter(s => s.dur > 0); const tl = { S, T: S.reduce((s, x) => s + x.dur, 0) }; Object.defineProperty(A, '_tl', { value: tl, enumerable: false }); return tl;
}
/** Empujar un peso: parte suave, acelera y frena (tirón mínimo). */
const lift = (x: number) => x * x * x * (10 - 15 * x + 6 * x * x);
/** Bajarlo: velocidad pareja, sin dejarlo caer. */
const lower = (x: number) => { const r = 0.32, k = (y: number) => (y < r ? y / 2 - (r / (2 * Math.PI)) * Math.sin((Math.PI * y) / r) : y - r / 2) / (1 - r); return x <= 0.5 ? k(x) : 1 - k(1 - x); };
/** Dónde va el movimiento en la fase 0–1. `u`: 0 = partida, 1 = llegada; en secuencias, número de fase + avance; en ciclos, la fase misma. */
export function phaseAt(A: Anim, ph: number): { u: number; seg: number; cue?: string } {
  const L = timeline(A); ph = ((ph % 1) + 1) % 1; if (A.cyc) return { u: ph, seg: 0, cue: A.c[0] }; let t = ph * L.T;
  for (let i = 0; i < L.S.length; i++) { const s = L.S[i]; if (t <= s.dur || i === L.S.length - 1) { const x = Math.min(1, t / s.dur), down = s.dir ? (s.dir > 0) === !!A.dn : false; return { u: s.a + (s.b - s.a) * (down ? lower(x) : lift(x)), seg: i, cue: s.cue }; } t -= s.dur; }
  return { u: 0, seg: 0 };
}
/** Fase con más esfuerzo (para la foto fija de cada ejercicio). */
export function keyPhase(A: Anim): number { if (A.kp != null) return A.kp; if (A.cyc || A.seq) return 0.12; const L = timeline(A); return ((L.S[0].dur + (L.S[1]?.dir === 0 ? L.S[1].dur / 2 : 0)) / L.T); }
