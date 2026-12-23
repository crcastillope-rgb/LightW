/* Motor de poses: cada ejercicio es una coreografía 2D (de lado o de frente) con fotogramas clave.
   De aquí sale el esqueleto que usa el visor 3D. Unidades ≈ cm; y crece hacia abajo; piso en y = 186. */
import { pose as free } from './freepose';
export type P = [number, number];
const RAD = Math.PI / 180;
export const V = (a: number): P => [Math.sin(a * RAD), -Math.cos(a * RAD)];
export const P2 = (p: P, v: P, s: number): P => [p[0] + v[0] * s, p[1] + v[1] * s];
export const ANG = (v: P) => Math.atan2(v[0], -v[1]) / RAD;
export const SUB = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
export const NRM = (v: P): P => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
export const MIDP = (a: P, b: P, f = 0.5): P => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
/** Largos del cuerpo. `fa` va del codo al centro del agarre. */
export const LN = { ft: 13, sh: 40, th: 42, tl: 24, tu: 30, nk: 6, hr: 10.5, ua: 29, fa: 30.5 };
export const FL = 186;
export const OFF: P = [3, -2];
/** Las coreografías se dibujaron con antebrazo de 27: los alcances de mano se estiran en la misma proporción. */
const REACH = (LN.ua + LN.fa) / (29 + 27);
const HN: Record<string, P> = { f: [1, 0], b: [-1, 0], u: [0, -1], d: [0, 1] };

function ik(r: P, t: P, a: number, b: number, k: any): [P, P] {
  const dx = t[0] - r[0], dy = t[1] - r[1], d0 = Math.hypot(dx, dy) || 1e-6, d = Math.min(Math.max(d0, Math.abs(a - b) + 0.5), a + b - 0.05);
  const base = Math.atan2(dy, dx), al = Math.acos(Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))));
  const c1: P = [r[0] + a * Math.cos(base + al), r[1] + a * Math.sin(base + al)], c2: P = [r[0] + a * Math.cos(base - al), r[1] + a * Math.sin(base - al)];
  const h = typeof k === 'number' ? V(k) : HN[k] || HN.f, j = c1[0] * h[0] + c1[1] * h[1] >= c2[0] * h[0] + c2[1] * h[1] ? c1 : c2;
  const e = Math.atan2(t[1] - j[1], t[0] - j[0]);
  return [j, [j[0] + b * Math.cos(e), j[1] + b * Math.sin(e)]];
}
const merge = (a: any, b: any): any => {
  if (b === undefined) return a;
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) { const o: any = { ...a }; for (const k in b) o[k] = merge(a[k], b[k]); return o; }
  return b;
};
const lerp = (a: any, b: any, f: number): any => {
  if (typeof a === 'number') return typeof b === 'number' ? a + (b - a) * f : a;
  if (Array.isArray(a)) return a.map((x, i) => lerp(x, b && b[i], f));
  if (a && typeof a === 'object') { const o: any = {}; for (const k in a) o[k] = lerp(a[k], b && b[k], f); return o; }
  return a;
};
const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * x);

/** `v`: vista de lado (s), de frente (f) o pose libre en 3D (x, con las poses de freepose.ts). */
export interface Anim { v: 's' | 'f' | 'x'; [k: string]: any }
interface Seg { a?: any; b?: any; dur: number; cue?: string; dir?: number }
export function timeline(A: Anim): { S: Seg[]; T: number } {
  if (A._tl) return A._tl;
  const K = [A.k ? (A.v === 'x' ? free(A.k[0]) : A.k[0]) : null];
  if (A.k) for (let i = 1; i < A.k.length; i++) K.push(merge(K[i - 1], A.k[i]));
  // el codo dobla siempre hacia el mismo lado: manda el último fotograma que lo dice
  if (!A.seq) for (const l of ['a1', 'a2', 'l1', 'l2']) { const k = K.map(x => x && x[l] && x[l].k).filter(x => x !== undefined); if (k.length > 1 && k.some(x => x !== k[0])) for (const x of K) if (x[l]) x[l] = { ...x[l], k: k[k.length - 1] }; }
  const d = A.d || [1.2, 1.2], h = A.hold || [0.5, 0.25], c = A.c || [];
  let S: Seg[];
  if (A.fn) S = [{ dur: d[0], cue: c[0] }];
  else if (A.seq) S = K.map((x, i) => ({ a: x, b: K[(i + 1) % K.length], dur: d[i] ?? 1, cue: c[i] }));
  else S = [{ a: K[0], b: K[1], dur: d[0], cue: c[0], dir: 1 }, { a: K[1], b: K[1], dur: h[1], cue: c[0], dir: 0 }, { a: K[1], b: K[0], dur: d[1], cue: c[1], dir: -1 }, { a: K[0], b: K[0], dur: h[0], cue: c[1], dir: 0 }];
  return (A._tl = { S, T: S.reduce((s, x) => s + x.dur, 0) });
}
export function poseAt(A: Anim, ph: number): { P: any; cue?: string; seg: number } {
  const L = timeline(A);
  ph = ((ph % 1) + 1) % 1;
  if (A.fn) return { P: A.fn(ph), cue: L.S[0].cue, seg: 0 };
  let t = ph * L.T;
  for (let i = 0; i < L.S.length; i++) {
    const s = L.S[i];
    if (t <= s.dur || i === L.S.length - 1) { const f = s.dur ? Math.min(1, t / s.dur) : 0; return { P: s.a === s.b ? s.a : lerp(s.a, s.b, ease(f)), cue: s.cue, seg: i }; }
    t -= s.dur;
  }
  return { P: null, seg: 0 };
}
function limb(sp: any, root: P, a: number, b: number, FS: any, FP: any, far: boolean, reach = 1): [P, P] {
  const s = sp.s == null ? [1, 1] : typeof sp.s === 'number' ? [sp.s, sp.s] : sp.s;
  let tg: P | null = null;
  if (sp.h) tg = sp.h;
  else if (sp.hr || sp.hp) { const F = sp.hr ? FS : FP, q = sp.hr || sp.hp; tg = [F.o[0] + F.fw[0] * q[0] + F.up[0] * q[1], F.o[1] + F.fw[1] * q[0] + F.up[1] * q[1]]; }
  if (tg) {
    if (far && !sp.nf) tg = P2(tg, OFF, 1);
    if (reach !== 1) tg = [root[0] + (tg[0] - root[0]) * reach, root[1] + (tg[1] - root[1]) * reach];
    return ik(root, tg, a * Math.abs(s[0]), b * Math.abs(s[1]), sp.k);
  }
  const m = P2(root, V(sp.u), a * s[0]);
  return [m, P2(m, V(sp.f), b * s[1])];
}
export interface Skeleton { side: 0 | 1; pel: P; mid: P; nk: P; hd: P; sh?: P; u1: P; u2: P; f1: P; f2: P; u?: P; r?: P; a1: P[]; a2: P[]; l1: P[]; l2: P[]; cue?: string }
function sideView(A: Anim, q: any): Skeleton {
  const R = A.cc ? 1 : REACH;
  let an: P | null = null;
  if (q.to) an = P2(q.to, V(q.fa1), -LN.ft); else if (q.an) an = q.an;
  let pel: P;
  if (an) { const kn = P2(an, V(q.l1.f), -LN.sh); pel = P2(kn, V(q.l1.u), -LN.th); } else pel = q.p;
  const t1 = q.t, t2 = q.t2 ?? q.t, u1 = V(t1), u2 = V(t2), f1: P = [-u1[1], u1[0]], f2: P = [-u2[1], u2[0]];
  const mid = P2(pel, u1, LN.tl), nk = P2(mid, u2, LN.tu), hd = P2(nk, V(t2 + (q.hd || 0)), LN.nk + LN.hr), sh = P2(nk, u2, -6 + (q.se || 0));
  const FS = { o: sh, fw: f2, up: u2 }, FP = { o: pel, fw: f1, up: u1 }, shF = P2(sh, OFF, 1), pF = P2(pel, OFF, 1);
  const A1 = limb(q.a1, sh, LN.ua, LN.fa, FS, FP, false, R), A2 = limb(q.a2 || q.a1, shF, LN.ua, LN.fa, FS, FP, true, R), HW = q.hw != null;
  const L1: [P, P] = an ? [P2(an, V(q.l1.f), -LN.sh), an] : limb(q.l1, pel, LN.th, LN.sh, FS, FP, false), L2 = limb(q.l2 || q.l1, pF, LN.th, LN.sh, FS, FP, true);
  const ft = (L: [P, P], fa?: number): P => P2(L[1], V(fa ?? (A.flat ? 90 : ANG(SUB(L[1], L[0])) + (A.fr ?? -90))), LN.ft);
  return { side: 1, pel, mid, nk, hd, sh, u1, u2, f1, f2,
    a1: HW ? [sh, A1[0], A1[1], P2(A1[1], V(q.hw), 7)] : [sh, A1[0], A1[1]], a2: HW ? [shF, A2[0], A2[1], P2(A2[1], V(q.hw), 7)] : [shF, A2[0], A2[1]],
    l1: [pel, L1[0], L1[1], ft(L1, q.fa1)], l2: [pF, L2[0], L2[1], ft(L2, q.fa2 ?? (q.to ? q.fa1 : undefined))] };
}
function frontView(A: Anim, q: any): Skeleton {
  const R = A.cc ? 1 : REACH, pel: P = q.p, u = V(q.t || 0), r: P = [-u[1], u[0]], mid = P2(pel, u, LN.tl), nk = P2(mid, u, LN.tu), hd = P2(nk, u, LN.nk + LN.hr);
  const sA = P2(P2(nk, r, 20), u, -5 + (q.se || 0)), hA = P2(pel, r, 9);
  const aA = limb(q.a1, sA, LN.ua, LN.fa, null, null, false, R), aB = q.a2 ? limb(q.a2, sA, LN.ua, LN.fa, null, null, false, R) : aA;
  const lA = limb(q.l1, hA, LN.th, LN.sh, null, null, false), lB = q.l2 ? limb(q.l2, hA, LN.th, LN.sh, null, null, false) : lA, M = (p: P): P => [2 * pel[0] - p[0], p[1]];
  return { side: 0, pel, mid, nk, hd, u, r, u1: u, u2: u, f1: r, f2: r, a1: [sA, aA[0], aA[1]], a2: [M(sA), M(aB[0]), M(aB[1])],
    l1: [hA, lA[0], lA[1], P2(lA[1], V(122), 7)], l2: [M(hA), M(lB[0]), M(lB[1]), P2(M(lB[1]), V(238), 7)] };
}
export function skeletonAt(A: Anim, ph: number): Skeleton { const { P: q, cue } = poseAt(A, ph), s = A.v === 'f' ? frontView(A, q) : sideView(A, q); s.cue = cue; return s; }
export const skeleton0 = (A: Anim): Skeleton => A._s0 || (A._s0 = skeletonAt(A, 0));
/** Fase con más esfuerzo (para la foto fija de cada ejercicio). */
export function keyPhase(A: Anim): number { if (A.kp != null) return A.kp; if (A.fn || A.seq) return 0.12; const L = timeline(A); return (L.S[0].dur / L.T) * 0.98; }
