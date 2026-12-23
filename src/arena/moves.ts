/* Movimientos del maniquí para los juegos: ciclo de carrera, salto, barrida, tropiezo y boxeo. */
import { ANKLE, pose, type Pose } from './rig';

const TAU = Math.PI * 2;
/** Curva cerrada que pasa por los puntos: [tiempo 0–1, valores…]. */
function loop(K: number[][]) {
  const n = K.length, d = K[0].length - 1, t = K.map(k => k[0]), at = (i: number) => K[((i % n) + n) % n], tm = (i: number) => t[((i % n) + n) % n] + Math.floor(i / n), S = K.map((_, i) => Array.from({ length: d }, (_, j) => (at(i + 1)[j + 1] - at(i - 1)[j + 1]) / (tm(i + 1) - tm(i - 1))));
  return (u: number) => { u -= Math.floor(u); let i = n - 1; while (i > 0 && t[i] > u) i--; if (t[i] > u) { i = n - 1; u += 1; } const h = tm(i + 1) - t[i], x = (u - t[i]) / h, x2 = x * x, x3 = x2 * x, a = K[i], b = at(i + 1), sa = S[i], sb = S[(i + 1) % n]; return Array.from({ length: d }, (_, j) => (2 * x3 - 3 * x2 + 1) * a[j + 1] + (x3 - 2 * x2 + x) * h * sa[j] + (-2 * x3 + 3 * x2) * b[j + 1] + (x3 - x2) * h * sb[j]); };
}
/** Tobillo y punta del pie en una zancada; 0 = el pie toca el piso. */
const FOOT = loop([[0, 30, 8.5, 10], [0.1, 6, 7.1, 0], [0.2, -24, 9, -14], [0.28, -46, 19, -50], [0.38, -62, 43, -88], [0.5, -52, 66, -100], [0.62, -14, 63, -62], [0.74, 30, 45, -20], [0.86, 54, 25, 6], [0.94, 46, 13, 14]]);
const arc = (a: number[], b: number[], c: number[], s: number) => b.map((v, i) => v + ((c[i] - a[i]) / 2) * s + ((c[i] + a[i] - 2 * v) / 2) * s * s);
/** Carrera. `u` = avance del ciclo (dos zancadas), `k` = 0 trote, 1 a fondo. */
export function run(u: number, k: number): Pose {
  const A = 0.86 + 0.14 * k, leg = (v: number) => { const q = FOOT(v); return { f: [q[0] * A, ANKLE + (q[1] - ANKLE) * (0.72 + 0.28 * k), 7.5], t: [q[2], 5] }; }, r = leg(u), l = leg(u + 0.5), yaw = Math.cos(TAU * (u - 0.86)), hand = (v: number) => arc([-4, -38, 3, 14], [27, -33, -1, 22], [37, -7, -9, 34], Math.cos(TAU * (v - 0.4)) * (0.8 + 0.2 * k));
  return pose({ p: [0, 86.5 + (3 + 1.4 * k) * Math.cos(2 * TAU * (u - 0.36)), 0], r: [8 * yaw, 8 + 9 * k, 3.5 * Math.cos(TAU * (u - 0.12))], c: [-17 * yaw, 5, -3 * Math.cos(TAU * (u - 0.12))], h: [9 * yaw, -9 - 7 * k, 0], a: [hand(u), hand(u + 0.5)], e: [[-1, -0.35, 0.35], [-1, -0.35, 0.35]], f: [r.f, l.f], t: [r.t, l.t], k: [0.05, 0.05] });
}
/** Salto: `h` = altura sobre el piso, `x` = 0 despegue … 1 aterrizaje. */
export function jump(h: number, x: number): Pose {
  const y = 88 + h, s = Math.sin(Math.PI * x);
  return pose({ p: [0, y, 0], r: [0, 14 - 10 * x, 0], c: [0, 8, 0], h: [0, -14, 0], a: [[30 - 14 * x, 16 + 10 * s, 16, 20], [22 - 6 * x, 24 + 6 * s, 20, 20]], e: [[-0.5, -0.8, 0.9], [-0.5, -0.8, 0.9]], f: [[26 + 8 * x, y - 82 + 34 * s, 9], [-30 + 44 * x, y - 80 + 40 * s, 9]], t: [[-20 + 26 * x, 5], [-78 + 80 * x, 5]], k: [0.12, 0.16] });
}
/** Barrida por el piso. */
export const slide = (w: number): Pose => pose({ p: [0, 25, 0], r: [-14, -50, 6], c: [10, 20, 0], h: [0, 24, 0], a: [[30, -2 + 2 * Math.sin(w * 40), 16, 40], [-30, -42, 20, 60]], e: [[-0.4, -0.8, 0.7], [-0.2, 0.2, 1]], f: [[74, 10, 8], [20, 9, 12]], t: [[48, 8], [4, 10]], k: [0.1, 0.55] });
/** Tropiezo: se mezcla sobre la carrera. */
export const stumble = (w: number): Pose => pose({ p: [0, 78, 0], r: [10 * Math.sin(w * 17), 34, 8 * Math.sin(w * 13)], c: [-8, 16, 0], h: [0, -26, 0], a: [[34, 2 + 16 * Math.sin(w * 19), 30, 60], [30, 6 + 16 * Math.cos(w * 17), 32, 60]], e: [[-0.3, -0.5, 1], [-0.3, -0.5, 1]], f: [[34, 14, 10], [-38, 24, 10]], t: [[8, 5], [-60, 5]], k: [0.2, 0.2] });
/** De pie, listo para salir. */
export const ready = (w: number): Pose => pose({ p: [0, 84 + 0.8 * Math.sin(w * 3), 0], r: [0, 10, 0], c: [0, 8 + Math.sin(w * 3), 0], h: [0, -14, 0], a: [[20, -34, 6, 25], [20, -34, 6, 25]], f: [[14, ANKLE, 11], [-20, ANKLE + 5, 11]], t: [[0, 8], [-22, 8]] });

/** Guardia de boxeo. `w` = tiempo, `k` = [golpe derecho, golpe izquierdo] de 0 a 1, `lean` = esquive hacia un lado (-1 izquierda, 1 derecha). */
export function guard(w: number, k: number[], hook: number[], upper: number[], lean: number, hurt: number): Pose {
  const b = Math.sin(w * 6.2), R = k[0], L = k[1], yaw = -30 + R * 34 - L * 8, up = upper[0] * R + upper[1] * L;
  const P = pose({ p: [-3 + R * 7 + L * 3 - hurt * 16, 80 + b * 1.1 - Math.abs(lean) * 13 + up * 5, Math.sin(w * 3.1) * 1.6 + lean * 17], r: [yaw, 6 + R * 7 + L * 3 - hurt * 16, lean * 9], c: [-6 + R * 26 - L * 26 + lean * 10, 11 - up * 9 - hurt * 12, lean * 26 + Math.sin(w * 3.1) * 2], h: [32 - R * 46 + L * 28 - lean * 8, -6 + hurt * 20, -lean * 18],
    a: [[21, 9, -11, 40], [28, 8, -9, 40]], e: [[-0.25, -1, 0.3], [-0.2, -1, 0.3]], f: [[-25, ANKLE + 4 + R * 6, 13], [21, ANKLE + Math.max(0, -b) * 1.2, 8]], t: [[-16 - R * 26, 42 - R * 34], [0, 12]], k: [0.35, 0.15] });
  // gancho: codo afuera y a la altura del hombro; uppercut: palma hacia uno
  for (let i = 0; i < 2; i++) { const h = hook[i] * k[i], u = upper[i] * k[i]; P.e[i][1] += h * 1.15; P.e[i][2] += h * 1.3; P.a[i][3] += (k[i] - u) * 45 - u * 105 - h * 30; } return P;
}
