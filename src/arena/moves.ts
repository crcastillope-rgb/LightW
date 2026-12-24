/* Movimientos del personaje de los juegos. La carrera no es un dibujo: sale de la velocidad. Con la cadencia, lo que avanza el pie
   apoyado y el tiempo que pasa en el piso, el pie retrocede justo lo mismo que la pista, así que nunca resbala. */
import { spline } from '../engine/gait';
import { tip } from '../engine/rigs/base';
import { ANKLE, copy, mix, pose, type Pose } from './rig';

const TAU = Math.PI * 2, R = Math.PI / 180, lr = (a: number, b: number, k: number) => a + (b - a) * k, cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); }, ramp = (x: number, a: number, b: number) => sm((x - a) / (b - a));

export interface Gait { /** 0 trote, 1 a fondo */ k: number; /** ciclos por segundo (un ciclo son dos pasos) */ cad: number; /** cuánto retrocede el pie apoyado */ S: number; /** parte del ciclo que pasa en el piso */ duty: number; /** 0 liviano, 1 con la guata puesta */ fat: number }
/** Cómo se corre a `v` cm/s. */
export function gait(v: number, fat = 0): Gait { const k = cl((v - 350) / 1150), cad = (1.85 + v / 1450) * (1 + 0.07 * fat), S = Math.min(lr(46, 70.5, k) * (1 - 0.14 * fat), (0.46 * v) / cad); return { k, cad, S, duty: cl((S * cad) / Math.max(60, v), 0.075, 0.46), fat }; }
/** Un pie en el momento `u` de su ciclo (0 = toca el piso): tobillo respecto de la cadera (adelante) y del piso (alto), cuánto baja la punta y cuánto se doblan los dedos. */
export function foot(u: number, G: Gait): number[] {
  u -= Math.floor(u); const { k, S, duty: D, fat } = G, X0 = S * 0.45, dn = (t: number) => lr(-8, 5, k) * (1 - sm(t / 0.2)) + lr(44, 54, k) * (1 - 0.25 * fat) * ramp(t, 0.42, 1), down = (t: number) => { const p = dn(t), f = tip([X0 - S * t, 0.05, 0], p); return [f.an[0], f.an[1] + (p < 0 ? -0.27 * p : 0), p, p > 0 ? (60 * Math.sin(p * R)) / 0.866 : 0]; };
  if (u <= D) return down(u / D); const e = 1e-3, a = down(1), b = down(0), va = down(1 - e).map((x, i) => (a[i] - x) / (e * D)), vb = down(e).map((x, i) => (x - b[i]) / (e * D)), q = (t: number) => D + (1 - D) * t, up = 1 - 0.34 * fat, Y = (j: number, f: number) => ANKLE + (lr(j, f, k) - ANKLE) * up, X = (j: number, f: number) => lr(j, f, k) * (1 - 0.12 * fat) * Math.min(1, S / lr(46, 70.5, k));
  return spline([[D, ...a], [q(0.11), a[0] - lr(6, 10, k), Y(20, 25), lr(64, 74, k), 16], [q(0.27), X(-36, -46), Y(34, 51), lr(66, 88, k), 0], [q(0.45), X(-9, -13), Y(37, 60), lr(42, 60, k), 0], [q(0.65), X(17, 25), Y(27, 45), lr(12, 18, k), 0], [q(0.83), X(26, 39), Y(14, 23), lr(-8, -4, k), 0], [1, ...b]], va, vb)(u);
}
/** Brazo por ángulos: hombro (0 = cuelga, + = adelante), codo doblado, apertura hacia afuera y cuánto cruza la mano hacia adentro. */
function arm(th: number, fl: number, out: number, inn: number, tw = 18): { a: number[]; e: number[] } { const U = [Math.sin(th * R) * Math.cos(out * R), -Math.cos(th * R) * Math.cos(out * R), Math.sin(out * R)], q = (th + fl) * R, F = [Math.sin(q) * Math.cos(inn * R), -Math.cos(q) * Math.cos(inn * R), -Math.sin(inn * R)]; return { a: [0, 1, 2].map(i => 29 * U[i] + 30 * F[i]).concat(tw), e: U }; }
const both = (f: (s: number, i: number) => { a: number[]; e: number[] }): Pick<Pose, 'a' | 'e'> => { const l = [f(1, 0), f(-1, 1)]; return { a: l.map(x => x.a), e: l.map(x => x.e) }; };
/** El mismo gesto con el otro lado. */
export function flip(P: Pose): Pose { const o = copy(P); for (const k of ['a', 'e', 'f', 't', 's'] as const) if (o[k]) (o as any)[k] = [o[k]![1], o[k]![0]]; for (const k of ['k', 'b'] as const) if (o[k]) (o as any)[k] = [o[k]![1], o[k]![0]]; for (const k of ['r', 'c', 'h'] as const) o[k] = [-o[k][0], o[k][1], -o[k][2]]; o.p = [o.p[0], o.p[1], -o.p[2]]; return o; }

/** Cuánto mandan los brazos en molino mientras se tropieza. */
const windmill = (x: number) => (x <= 0 || x >= 1 ? 0 : ramp(x, 0, 0.3) * (1 - ramp(x, 0.6, 1)));
/** Carrera. `u` = avance del ciclo; `trip` = avance del tropiezo, si lo hay. */
export function run(u: number, G: Gait, trip = 0): Pose {
  const { k, duty, fat } = G, hip = lr(83.4, 83.7, k) - 1.4 * fat - lr(2.1, 3.3, k) * (1 + 0.35 * fat) * Math.cos(2 * TAU * (u - duty / 2)), f = [0, 0.5].map(o => { const q = foot(u + o, G), y = q[1] - hip, d = Math.hypot(q[0], y); /* en el aire la pierna nunca queda más larga de lo que es */ return d > 81.4 ? [(q[0] * 81.4) / d, hip + (y * 81.4) / d, q[2], q[3]] : q; }), c = (x: number) => Math.cos(TAU * x), sway = c(u - duty / 2), yaw = c(u - 0.88), wide = 7.4 + 3.2 * fat;
  return pose({ p: [0, hip, 2.2 * fat * sway], r: [lr(5, 8, k) * yaw, lr(7, 15, k) + 1 * fat, lr(2.5, 3.5, k) * sway * (1 - 0.2 * fat)], c: [-lr(12, 17, k) * yaw * (1 - 0.35 * fat), lr(3, 5, k) - 14 * fat, -(lr(2.5, 3.5, k) + 4.5 * fat) * sway], h: [lr(7, 9, k) * yaw * (1 - 0.4 * fat), -lr(8, 17, k) + 7 * fat, 2 * fat * sway],
    ...both((s, i) => { const q = -Math.cos(TAU * (u + 0.05 + i / 2)), m = windmill(trip), n = (70 + 430 * trip + i * 180) * R, A = [lr(-9, -10, k) + 2 * fat + lr(26, 46, k) * (1 - 0.42 * fat) * q, lr(92, 98, k) - 14 * fat + lr(8, 14, k) * q, 11 + 21 * fat, 14 + 10 * q - 22 * fat, 20], B = [80 + 88 * Math.cos(n), 40 + 24 * Math.sin(n), 40 + 10 * Math.sin(n), -6, 10], z = A.map((v, j) => lr(v, B[j], m)); return arm(z[0], z[1], z[2], z[3], z[4]); }),
    f: f.map((q, i) => [q[0], q[1], wide + 2.2 * fat * Math.sin(Math.PI * cl(((((u + i / 2) % 1) + 1) % 1 - duty) / (1 - duty)))]), t: f.map(q => [-q[2], 5 + 9 * fat]), b: f.map(q => q[3]), k: [0.05 + 0.22 * fat, 0.05 + 0.22 * fat] });
}
/** De pie, listo para salir. */
export const ready = (w: number): Pose => pose({ p: [0, 81.5 + 0.8 * Math.sin(w * 3), 0], r: [8, 15, 0], c: [-14, 9 + Math.sin(w * 3), 0], h: [6, -22, 0], ...both((s, i) => (i ? arm(26, 92, 12, 18) : arm(-38, 84, 14, 6))), f: [[-22, 12.6, 9], [15, ANKLE, 9]], t: [[-30, 6], [0, 5]], b: [30, 0], k: [0.08, 0.08] });
/** Llegada: brazos arriba. */
export const cheer = (w: number): Pose => { const b = Math.max(0, Math.sin(w * 9)); return pose({ p: [0, 82 + 3 * b, 0], r: [4 * Math.sin(w * 4.5), 0, 0], c: [0, -7, 3 * Math.sin(w * 4.5)], h: [0, -12, 0], ...both((s, i) => arm(168 + 6 * Math.sin(w * 9 + i), 22 + 14 * b, 26, -8, 0)), f: [[2, ANKLE + 2 * b, 13], [-2, ANKLE + 2 * b, 13]], t: [[-9 * b, 9], [-9 * b, 9]], b: [9 * b, 9 * b], k: [0.2, 0.2] }); };

const LEAD = spline([[0, 14, -62, -18], [0.2, 27, -45, -12], [0.5, 33, -39, -6], [0.78, 31, -60, 2], [1, 23, -72.4, 0]], [60, 90, 20], [-50, -40, -8]), TRAIL = spline([[0, -43, -67.4, 56], [0.2, -45, -43, 74], [0.5, -19, -32, 48], [0.78, 0, -43, 24], [1, -16, -58, 40]], [-30, 160, 120], [-90, -80, 90]);
/** Salto: `h` = altura sobre el piso, `x` = 0 despegue … 1 aterrizaje. Va primero la pierna derecha. */
export function jump(h: number, x: number): Pose {
  const y = 83 + h - 2.5 * sm(1 - x * 5) - 3 * ramp(x, 0.82, 1), l = LEAD(x), t = TRAIL(x), air = Math.sin(Math.PI * cl(x)), a = pose({ p: [0, y, 0], r: [-9 * (1 - x), lr(12, 7, x) + 9 * air, 4 * air], c: [16 * (1 - x) - 5, 6 + 8 * air, -3 * air], h: [-6, -16 - 6 * air, 0], f: [[l[0], y + l[1], 8.4], [t[0], y + t[1], 9 + 4 * air]], t: [[-l[2], 5], [-t[2], 8]], k: [0.08, 0.08 + 0.35 * air] });
  // el brazo contrario acompaña a la pierna que va adelante, y los dos se abren para el equilibrio
  return { ...a, ...both((s, i) => (i ? arm(lr(58, 24, x) + 14 * air, 76 - 34 * air, 16 + 34 * air, 14 - 18 * air) : arm(lr(-46, -22, x) + 10 * air, 74 - 30 * air, 18 + 38 * air, -8 * air))), b: [0, 56 * sm(1 - x * 7)] };
}
/** Barrida: la pierna derecha estirada, la izquierda doblada debajo, una mano al piso. `x` = 0 al tirarse … 1 al levantarse. */
export function slide(w: number, x = 0.5): Pose {
  const up = ramp(x, 0.8, 1), sh = Math.sin(w * 46) * 0.5; return pose({ p: [0, 11.6 + 9 * up + sh * 0.4, 0], r: [-12, -44 + 12 * up, 7], c: [8, 15, 3], h: [0, 26, 0], ...both((s, i) => (i ? arm(-48, 6, 24, -6, 60) : arm(74 + 10 * Math.sin(w * 9), 52, 34, 4, 30))), f: [[69 - 8 * up, 9.6 + sh, 7], [21, 12.4, 6]], t: [[52, 8], [-16, 40]], k: [0.12, 1.5], b: [0, 0] });
}
/** Tropiezo sobre la carrera: el cuerpo se va de boca, los brazos hacen molino (van en `run`) y los pasos siguientes lo salvan. `x` va de 0 a 1. */
export function stumble(P: Pose, x: number): Pose {
  if (x <= 0 || x >= 1) return P; const e = ramp(x, 0, 0.16) * (1 - ramp(x, 0.42, 1)), m = windmill(x), wob = Math.sin(x * TAU * 1.6) * (1 - x); P.p[1] -= 8.5 * e; P.p[0] += 7 * e; P.r[1] += 19 * e; P.c[1] += 13 * e; P.h[1] -= 26 * e; P.r[2] += 6 * wob * m; P.c[2] += 9 * wob * m; return P;
}

/** Todo lo que está pasando en la carrera, para armar el cuerpo de este cuadro. */
export interface Runner { u: number; v: number; w: number; fat: number; /** cuánto manda cada gesto, de 0 a 1 */ jump: number; slide: number; /** avance del salto, de la barrida y del tropiezo (0–1) */ jx: number; sx: number; tx: number; /** altura del salto */ y: number; /** qué pierna va adelante en el salto */ side: number; /** cuánto festeja */ joy: number }
export function runner(o: Runner): Pose {
  const G = gait(Math.max(160, o.v), o.fat); let P = run(o.u, G, o.tx); if (o.v < 420) mix(P, ready(o.w), 1 - ramp(o.v, 120, 420)); if (o.tx > 0) P = stumble(P, o.tx); if (o.jump > 0.01) { const j = jump(o.y, o.jx); mix(P, o.side < 0 ? flip(j) : j, o.jump); } if (o.slide > 0.01) mix(P, slide(o.w, o.sx), o.slide); if (o.joy > 0.01) mix(P, cheer(o.w), o.joy); return P;
}

/** Guardia de boxeo. `w` = tiempo, `k` = [golpe derecho, golpe izquierdo] de 0 a 1, `lean` = esquive hacia un lado (-1 izquierda, 1 derecha). */
export function guard(w: number, k: number[], hook: number[], upper: number[], lean: number, hurt: number): Pose {
  const b = Math.sin(w * 6.2), R = k[0], L = k[1], yaw = -30 + R * 34 - L * 8, up = upper[0] * R + upper[1] * L;
  const P = pose({ p: [-3 + R * 7 + L * 3 - hurt * 16, 80 + b * 1.1 - Math.abs(lean) * 13 + up * 5, Math.sin(w * 3.1) * 1.6 + lean * 17], r: [yaw, 6 + R * 7 + L * 3 - hurt * 16, lean * 9], c: [-6 + R * 26 - L * 26 + lean * 10, 11 - up * 9 - hurt * 12, lean * 26 + Math.sin(w * 3.1) * 2], h: [32 - R * 46 + L * 28 - lean * 8, -6 + hurt * 20, -lean * 18],
    a: [[21, 9, -11, 40], [28, 8, -9, 40]], e: [[-0.25, -1, 0.3], [-0.2, -1, 0.3]], f: [[-25, ANKLE + 4 + R * 6, 13], [21, ANKLE + Math.max(0, -b) * 1.2, 8]], t: [[-16 - R * 26, 42 - R * 34], [0, 12]], k: [0.35, 0.15] });
  // gancho: codo afuera y a la altura del hombro; uppercut: palma hacia uno
  for (let i = 0; i < 2; i++) { const h = hook[i] * k[i], u = upper[i] * k[i]; P.e[i][1] += h * 1.15; P.e[i][2] += h * 1.3; P.a[i][3] += (k[i] - u) * 45 - u * 105 - h * 30; } return P;
}
