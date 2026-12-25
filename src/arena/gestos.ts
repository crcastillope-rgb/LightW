/* Gestos de los juegos nuevos: trampolín, penales y quemadas. Son poses por momentos (cuadros clave) que se mezclan suave.
   Ejes: X = adelante, Y = arriba, Z = lado derecho. En las listas de a dos va primero el lado derecho. */
import { ANKLE, copy, mix, pose, type Pose } from './rig';

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); }, S = Math.sin, C = Math.cos;
export const ramp = (x: number, a: number, b: number) => sm((x - a) / (b - a));
const T0 = () => ({ b: [0, 0] });
/** Mezcla cuadros clave: [momento, pose], …; entre uno y otro pasa suave. */
export function keys(x: number, L: [number, Pose][]): Pose { if (x <= L[0][0]) return copy(L[0][1]); for (let i = 1; i < L.length; i++) if (x <= L[i][0]) return mix(copy(L[i - 1][1]), L[i][1], sm((x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))); return copy(L[L.length - 1][1]); }

// ---- trampolín ----
/** Recogido: rodillas al pecho y manos en las canillas. */
export const tuck = (): Pose => pose({ ...T0(), p: [-4, 90, 0], r: [0, 30, 0], c: [0, 44, 0], h: [0, 22, 0], f: [[22, 66, 9], [22, 66, 9]], t: [[-38, 6], [-38, 6]], k: [0.12, 0.12], a: [[37, -30, -5, 60], [37, -30, -5, 60]], e: [[-0.2, -0.4, 1], [-0.2, -0.4, 1]] });
/** Estirado en el aire: brazos abiertos y piernas juntas; `v` = qué tan rápido sube (1) o baja (−1). */
export const layout = (w: number, v: number): Pose => { const u = 0.5 + 0.5 * v, q = 1.6 * S(w * 5); return pose({ ...T0(), p: [0, 88, 0], r: [0, -3 - 3 * u, 0], c: [0, -7 * u + 2, 0], h: [0, -6 + 16 * (1 - u), 0], f: [[-3 - 4 * u + q, 9.5, 5.4], [-1 - 2 * u - q, 9.5, 5.4]], t: [[-46, 3], [-46, 3]], k: [0.06, 0.06], a: [[6 + 8 * (1 - u), 34 * u + 4 + q, 44 - 12 * u, 60], [6 + 8 * (1 - u), 34 * u + 4 - q, 44 - 12 * u, 60]], e: [[-0.4, -0.4, 1], [-0.4, -0.4, 1]] }); };
/** Pirueta: brazos cruzados y pegado al eje. */
export const spin = (): Pose => pose({ ...T0(), p: [0, 88, 0], r: [0, 0, 0], c: [0, 2, 0], h: [0, 4, 0], f: [[0, 9.5, 4.6], [0, 9.5, 4.6]], t: [[-46, 2], [-46, 2]], k: [0.04, 0.04], a: [[21, -10, -24, 60], [24, -17, -24, 60]], e: [[0.3, -0.8, 0.9], [0.3, -0.8, 0.9]] });
/** Listo para tocar la lona: rodillas sueltas y brazos adelante. */
const prep = pose({ ...T0(), p: [-2, 85, 0], r: [0, 7, 0], c: [0, 5, 0], h: [0, 4, 0], f: [[5, 7.6, 9], [5, 7.6, 9]], t: [[-4, 6], [-4, 6]], k: [0.16, 0.16], a: [[34, -26, 16, 60], [34, -26, 16, 60]], e: [[-0.6, -0.7, 0.7], [-0.6, -0.7, 0.7]] }), deep = pose({ ...T0(), p: [-13, 62, 0], r: [0, 26, 0], c: [0, 12, 0], h: [0, -22, 0], f: [[3, ANKLE, 13], [3, ANKLE, 13]], t: [[0, 12], [0, 12]], k: [0.35, 0.35], a: [[-10, -50, 19, 40], [-10, -50, 19, 40]], e: [[-0.9, 0, 0.4], [-0.9, 0, 0.4]] }), push = pose({ b: [34, 34], p: [2, 90, 0], r: [0, -2, 0], c: [0, -6, 0], h: [0, -14, 0], f: [[-1, 13, 10], [-1, 13, 10]], t: [[-34, 6], [-34, 6]], k: [0.12, 0.12], a: [[18, 50, 15, 40], [18, 50, 15, 40]], e: [[0.4, 0.1, 1], [0.4, 0.1, 1]] });
/** De vuelta: los brazos pasan por delante, no a través del hombro. */
const rise = ((P: Pose) => { P.a = [[34, 0, 17, 50], [34, 0, 17, 50]] as Pose['a']; P.e = [[-0.3, -0.6, 0.9], [-0.3, -0.6, 0.9]] as Pose['e']; return P; })(mix(copy(deep), push, 0.42));
export const land = (): Pose => copy(prep);
/** Apoyo en la lona: se hunde y sale disparado. `x` de 0 a 1. */
export const absorb = (x: number): Pose => keys(x, [[0, prep], [0.4, deep], [0.52, deep], [0.76, rise], [1, push]]);
/** Guatazo: brazos y piernas en equis. */
export const splat = (w: number, k = 1): Pose => { const q = S(w * 21) * 5 * k; return pose({ ...T0(), p: [0, 88, 0], r: [0, -4, 0], c: [0, -8, 0], h: [0, -16, 0], f: [[-6 + q, 16, 34], [-6 - q, 16, 34]], t: [[-30, 20], [-30, 20]], k: [0.35, 0.35], a: [[8 + q, 26, 46, 40], [8 - q, 26, 46, 40]], e: [[-0.3, 0.2, 1], [-0.3, 0.2, 1]] }); };

// ---- penales: el que patea ----
/** Esperando el pitazo, con las manos en la cintura. */
export const wait = (w: number): Pose => { const q = S(w * 2.6); return pose({ ...T0(), p: [0, 82.6 + 0.5 * q, 0.8 * S(w * 1.3)], r: [0, 1, 0], c: [0, 1 + q, 0], h: [0, 2, 0], f: [[-5, ANKLE, 13], [4, ANKLE, 13]], t: [[0, 16], [0, 14]], k: [0.2, 0.2], a: [[-1, -42, 13, -40], [-1, -42, 13, -40]], e: [[-0.7, -0.1, 1], [-0.7, -0.1, 1]] }); };
/** Patada con la derecha. `x`: 0 planta el pie izquierdo al lado de la pelota, 0.36 le pega, 1 termina el gesto. `lift` = qué tan alto va el tiro. */
export function kick(x: number, lift: number): Pose {
  const back = pose({ b: [40, 0], p: [-6, 80, -4], r: [-20, 10, -8], c: [26, 4, 6], h: [-6, 16, 2], f: [[-52, 44, 6], [18, ANKLE, 9]], t: [[-62, 10], [2, 6]], k: [0.3, 0.1], a: [[-28, -40, 30, 30], [40, -8, 38, 30]], e: [[-0.8, -0.3, 0.8], [-0.2, -0.6, 1]] });
  const hit = pose({ ...T0(), p: [6, 79.5, -5], r: [10, 2 - 8 * lift, -9], c: [-14, 12, 8], h: [4, 14, 2], f: [[26, 14.5, 3], [3, ANKLE, 9]], t: [[-34, 6], [0, 6]], k: [0.12, 0.12], a: [[6, -46, 30, 30], [12, -20, 48, 30]], e: [[-0.6, -0.5, 0.8], [-0.4, -0.5, 1]] });
  const thru = pose({ b: [0, 26], p: [16, 83, -5], r: [26, -9 - 8 * lift, -8], c: [-30, 16, 8], h: [4, 6, 0], f: [[74, 62 + 34 * lift, -4], [-2, 11, 9]], t: [[-8, 0], [-22, 6]], k: [0.1, 0.12], a: [[36, -22, 26, 30], [-30, -26, 42, 30]], e: [[-0.3, -0.7, 0.8], [-0.8, -0.2, 0.9]] });
  const end = pose({ ...T0(), p: [22, 81, -2], r: [8, 4, 0], c: [-6, 5, 0], h: [0, -4, 0], f: [[38, ANKLE, 8], [2, ANKLE + 3, 10]], t: [[4, 6], [-14, 10]], k: [0.12, 0.16], a: [[12, -46, 20, 20], [-4, -48, 22, 20]], e: [[-0.8, -0.4, 0.5], [-0.8, -0.4, 0.5]] });
  return keys(x, [[0, back], [0.36, hit], [0.62, thru], [1, end]]);
}
/** Festejo: puños arriba y saltitos; `n` cambia el gesto. */
export function party(w: number, n: number): Pose {
  const b = Math.abs(S(w * 8)), s = S(w * 8); if (n % 3 === 1) return pose({ ...T0(), p: [0, 80 + 7 * b, 5 * S(w * 4)], r: [16 * S(w * 4), 4, 5 * S(w * 4)], c: [-20 * S(w * 4), -2, 0], h: [0, -8, 0], f: [[4, ANKLE + 6 * b, 12], [-4, ANKLE + 6 * b, 12]], t: [[-14 * b, 10], [-14 * b, 10]], k: [0.3, 0.3], a: [[30 + 9 * s, 8, 14, 60], [30 - 9 * s, 8, 14, 60]], e: [[-0.3, -0.8, 0.9], [-0.3, -0.8, 0.9]] });
  if (n % 3 === 2) return pose({ ...T0(), p: [0, 68 + 3 * b, 0], r: [0, 16, 0], c: [0, -20, 0], h: [0, -14, 0], f: [[-22, ANKLE + 3, 15], [20, ANKLE, 13]], t: [[-18, 12], [0, 12]], k: [0.35, 0.3], a: [[-14, 8 + 5 * b, 34, 60], [-14, 8 + 5 * b, 34, 60]], e: [[-0.7, -0.7, 0.7], [-0.7, -0.7, 0.7]] });
  return pose({ ...T0(), p: [0, 83 + 9 * b, 0], r: [0, -2, 0], c: [0, -9, 4 * S(w * 4)], h: [0, -14, 0], f: [[2, ANKLE + 8 * b, 12], [-2, ANKLE + 8 * b, 12]], t: [[-26 * b, 9], [-26 * b, 9]], k: [0.2, 0.2], a: [[8, 48 + 5 * b, 20, 40], [8, 48 + 5 * b, 20, 40]], e: [[0.2, 0.1, 1], [0.2, 0.1, 1]] });
}
/** No fue gol: manos a la cabeza. */
export const lament = (w: number): Pose => pose({ ...T0(), p: [-2, 80, 0], r: [0, 8, 0], c: [0, 10 + 2 * S(w * 3), 5 * S(w * 2.2)], h: [10 * S(w * 2.2), 20, 0], f: [[-6, ANKLE, 14], [6, ANKLE, 13]], t: [[0, 16], [0, 14]], k: [0.3, 0.3], a: [[13, 24, -6, 60], [13, 24, -6, 60]], e: [[0.4, 0.1, 1], [0.4, 0.1, 1]] });

// ---- penales: el arquero ----
/** Agazapado, con los brazos abiertos y pasitos cortos. */
export const keeper = (w: number, bounce = 1): Pose => { const b = S(w * 7) * bounce; return pose({ ...T0(), p: [0, 69 + 1.8 * b, 2.6 * S(w * 3.5) * bounce], r: [0, 22, 0], c: [0, 8, 0], h: [0, -26, 0], f: [[-3, ANKLE + 1.6 * Math.max(0, b), 22], [3, ANKLE + 1.6 * Math.max(0, -b), 22]], t: [[0, 20], [0, 20]], k: [0.55, 0.55], a: [[26, -22 + 2 * b, 26, 70], [26, -22 - 2 * b, 26, 70]], e: [[-0.4, -0.6, 1], [-0.4, -0.6, 1]] }); };
/** Estirada hacia `s` (1 derecha, −1 izquierda). `x` 0–1; `deg` = cuánto se acuesta (0 parado, 90 tendido) y `py` = altura de la pelvis: con eso las manos llegan a cualquier punto del arco. */
export function dive(s: number, x: number, deg: number, py: number): Pose {
  const j = s > 0 ? 0 : 1, two = (a: number[], b: number[]) => (j ? [b, a] : [a, b]), th = deg * (Math.PI / 180), air = pose({ ...T0(), p: [4, py, 0], r: [-s * 6, 4, s * deg], c: [0, -4, s * 8], h: [0, -12, -s * 14], f: two([-10, Math.max(8, py - 80 * C(th)), -80 * S(th) + 6], [2, Math.max(10, py - 74 * C(th) + 14), 74 * S(th) - 2]), t: two([-40, 6], [-46, 10]), k: [0.2, 0.2], a: two([7, 58, -2, 40], [10, 57, -9, 40]), e: [[0.3, 0.2, 1], [0.3, 0.2, 1]] });
  const load = pose({ ...T0(), p: [2, 60, s * 12], r: [0, 24, s * 12], c: [0, 6, s * 6], h: [0, -24, -s * 6], f: two([0, ANKLE, 24], [0, ANKLE + 2, 26]), t: two([0, 24], [-12, 16]), k: [0.6, 0.4], a: [[24, -10, 30, 60], [24, -10, 30, 60]], e: [[-0.3, -0.6, 1], [-0.3, -0.6, 1]] });
  return keys(x, [[0, keeper(0, 0)], [0.26, load], [0.72, air], [1, air]]);
}

// ---- quemadas ----
/** Parado de puntillas, listo para moverse. */
export const alert = (w: number, k = 1): Pose => { const b = Math.max(0, S(w * 9)) * k, s = S(w * 4.5) * k; return pose({ b: [16, 16], p: [0, 76 + 2.6 * b, 2 * s], r: [0, 13, 0], c: [3 * s, 4, 0], h: [0, -14, 0], f: [[-9, 9.4 + 2 * b, 16], [8, 9.4 + 2 * b, 16]], t: [[-14, 14], [-14, 12]], k: [0.4, 0.36], a: [[26, -20, 13, 50], [26, -20, 13, 50]], e: [[-0.5, -0.8, 0.8], [-0.5, -0.8, 0.8]] }); };
/** Paso rápido al lado `s`: el cuerpo se inclina hacia donde va. `x` 0–1. */
export function side(s: number, x: number, w: number): Pose { const k = S(Math.PI * cl(x)), j = s > 0 ? 0 : 1, P = alert(w, 0.3), two = (a: number[], b: number[]) => (j ? [b, a] : [a, b]); return mix(P, pose({ b: [10, 10], p: [2, 72, s * 5], r: [0, 12, s * 24], c: [0, 2, -s * 13], h: [0, -10, -s * 14], f: two([8, 17, 24], [-6, 12, 38]), t: two([-6, 26], [-30, 8]), k: [0.5, 0.4], a: two([8, -30, 40, 40], [30, -14, 4, 40]), e: [[-0.4, -0.5, 1], [-0.4, -0.5, 1]] }), k); }
/** Agacharse de golpe. */
export const duck = (w: number): Pose => pose({ b: [30, 30], p: [-8, 34, 0], r: [0, 34, 0], c: [0, 26, 0], h: [0, 10 + S(w * 20), 0], f: [[-12, 12, 16], [13, ANKLE + 2, 15]], t: [[-26, 16], [-8, 14]], k: [0.6, 0.5], a: [[13, 24, 2, 60], [13, 24, 2, 60]], e: [[0.7, -0.1, 0.9], [0.7, -0.1, 0.9]] });
/** Salto parado con las rodillas arriba; `y` = altura. */
export const hop = (y: number): Pose => pose({ ...T0(), p: [0, 84 + y, 0], r: [0, 8, 0], c: [0, 10, 0], h: [0, -8, 0], f: [[10, 46 + y, 16], [14, 50 + y, 15]], t: [[-28, 12], [-24, 12]], k: [0.35, 0.35], a: [[14, 10, 40, 40], [14, 10, 40, 40]], e: [[-0.3, -0.2, 1], [-0.3, -0.2, 1]] });
/** Lanzar con la derecha. `x`: 0–0.48 toma vuelo, 0.68 suelta, 1 termina. */
export const hurl = (x: number, w: number): Pose => keys(x, hurlKeys(w));
export function hurlKeys(w: number): [number, Pose][] {
  const A = alert(w, 0), wind = pose({ b: [0, 0], p: [-14, 80, 4], r: [-58, -6, 8], c: [-22, -6, 10], h: [66, 2, -6], f: [[-26, ANKLE, 12], [30, 22, 6]], t: [[0, 46], [12, 6]], k: [0.3, 0.2], a: [[-34, 22, 26, 20], [38, 14, 14, 20]], e: [[0.15, -0.75, 0.2], [0, -0.6, 1]] }), let_ = pose({ b: [34, 0], p: [16, 76, -2], r: [24, 16, -4], c: [26, 14, -6], h: [-36, -10, 4], f: [[-34, 14, 10], [30, ANKLE, 9]], t: [[-44, 18], [0, 6]], k: [0.3, 0.2], a: [[40, 26, 6, 20], [15, -30, 14, 20]], e: [[0.1, 0.05, 0.9], [-0.7, -0.5, 0.8]] }), fol = pose({ b: [40, 0], p: [26, 70, -4], r: [40, 34, -6], c: [34, 22, -4], h: [-40, -26, 0], f: [[-36, 24, 10], [30, ANKLE, 9]], t: [[-60, 14], [0, 6]], k: [0.3, 0.25], a: [[24, -44, -16, 20], [-26, -36, 16, 20]], e: [[-0.3, -0.1, 1], [-0.8, -0.2, 0.8]] });
  // el brazo se abre al lado antes de irse atrás: si pasa por el hombro, el codo se da vuelta de golpe
  const low = mix(copy(A), wind, 0.45); low.a[0] = [23, -22, 41, 40] as Pose['a'][0]; low.e[0] = [-0.95, 0.1, 0.3] as Pose['e'][0];
  return [[0, A], [0.2, low], [0.4, wind], [0.48, wind], [0.68, let_], [0.82, fol], [1, A]];
}
/** Le pegaron: `x` 0–1 en el lugar, y vuelve. */
export const ouch = (x: number, w: number): Pose => { const k = ramp(x, 0, 0.12) * (1 - ramp(x, 0.55, 1)); return mix(alert(w, 0.2), pose({ ...T0(), p: [-16, 74, 3], r: [6, -20, 5], c: [-6, -14, -8], h: [8, 26, 6], f: [[-26, 12, 14], [14, 10, 14]], t: [[-10, 14], [16, 12]], k: [0.35, 0.3], a: [[20, 6, 42, 40], [26, 2, 42, 40]], e: [[-0.2, -0.3, 1], [-0.2, -0.3, 1]] }), k); };
/** Rival quemado: gira, se va de espaldas y queda sentado viendo estrellas. */
export function out(x: number, w: number, s: number): Pose {
  const hit = pose({ ...T0(), p: [-10, 78, 0], r: [s * 26, -24, s * 10], c: [s * 14, -18, 0], h: [0, 24, 0], f: [[8, 26, 14], [4, 14, 14]], t: [[20, 10], [16, 10]], k: [0.3, 0.3], a: [[22, 30, 36, 40], [22, 30, 36, 40]], e: [[-0.2, 0, 1], [-0.2, 0, 1]] }), sit = pose({ ...T0(), p: [-34, 15, 0], r: [s * 8, -14, 3 * S(w * 5)], c: [0, 14, 5 * S(w * 5)], h: [12 * S(w * 5), 14, 10 * C(w * 5)], f: [[34, 11, 20], [28, 11, 20]], t: [[48, 16], [48, 16]], k: [0.5, 0.5], a: [[-14, -42, 24, 60], [-14, -42, 24, 60]], e: [[-0.7, 0, 0.8], [-0.7, 0, 0.8]] });
  return keys(x, [[0, alert(w, 0)], [0.16, hit], [0.52, sit], [1, sit]]);
}
