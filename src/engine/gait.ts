/* Trote y caminata: apoyo, despegue y vuelo de cada pie. Los usan el visor y el juego Corre. */
import { ANKLE } from './freepose';
import { tip } from './rigs/base';

const TAU = Math.PI * 2;
/** Curva suave que pasa por puntos `[t, valores…]`; `v0` y `v1` = velocidad al partir y al llegar. */
export function spline(K: number[][], v0: number[], v1: number[]) {
  const d = K[0].length - 1, V = K.map((k, i) => (i === 0 ? v0 : i === K.length - 1 ? v1 : Array.from({ length: d }, (_, j) => (K[i + 1][j + 1] - K[i - 1][j + 1]) / (K[i + 1][0] - K[i - 1][0]))));
  return (t: number): number[] => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], x = Math.min(1, Math.max(0, (t - a[0]) / h)), x2 = x * x, x3 = x2 * x; return Array.from({ length: d }, (_, j) => (2 * x3 - 3 * x2 + 1) * a[j + 1] + (x3 - 2 * x2 + x) * h * V[i][j] + (-2 * x3 + 3 * x2) * b[j + 1] + (x3 - x2) * h * V[i + 1][j]); };
}
/** Fracción del ciclo que cada pie pasa en el piso, y cuánto retrocede el piso mientras tanto. */
export const DUTY = 0.34, STRIDE = 60, TRAVEL = STRIDE / DUTY;
const sm = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
/** Pie en el piso: la planta corre junto con la cinta, sin resbalar. Devuelve tobillo (x, alto), inclinación de la punta y dedos doblados. */
function stance(t: number): number[] { const p = -8 * (1 - sm(t / 0.07)) + 50 * sm((t - 0.17) / (DUTY - 0.17)), f = tip([30 - (STRIDE * t) / DUTY, 0.05, 0], p); return [f.an[0], f.an[1] + (p < 0 ? 0.6 * (-p / 8) : 0), -p, Math.max(0, p)]; }
const v = (t: number) => { const a = stance(t - 1e-3), b = stance(t + 1e-3); return a.map((x, i) => (b[i] - x) / 2e-3); };
const swing = spline([[DUTY, ...stance(DUTY)], [0.42, -46, 27, -68, 22], [0.52, -44, 48, -84, 0], [0.63, -12, 52, -52, 0], [0.75, 23, 36, -14, 0], [0.88, 35, 17, 6, 0], [1, ...stance(0)]], v(DUTY - 2e-3), v(2e-3));
/** Pie en el momento `u` de su ciclo (0 = toca el piso): tobillo respecto de la cadera (adelante) y del piso (alto), inclinación y dedos. */
export const foot = (u: number): number[] => { u -= Math.floor(u); return u <= DUTY ? stance(u) : swing(u); };
/** Altura de la cadera: baja con el pie apoyado y sube en el vuelo. */
export const bob = (u: number) => 84 + 2.5 * Math.cos(2 * TAU * (u - 0.42));

// ---- caminata ----
/** Al caminar cada pie pasa más de la mitad del ciclo en el piso: primero el talón, después la planta y al final la punta. */
export const W_DUTY = 0.62, W_STRIDE = 66, W_TRAVEL = W_STRIDE / W_DUTY;
const D2 = Math.PI / 180;
function step(t: number): number[] {
  const x = 27 - (W_STRIDE * t) / W_DUTY, q = 20 * (1 - sm(t / 0.12)); if (t < 0.36) return [x + 4.8 * Math.cos(q * D2) - 7.05 * Math.sin(q * D2), 0.05 + 4.8 * Math.sin(q * D2) + 7.05 * Math.cos(q * D2), q, 0];
  const p = 50 * sm((t - 0.36) / (W_DUTY - 0.36)), f = tip([x + 15.3, 0.05, 0], p); return [f.an[0], f.an[1], -p, p];
}
const w = (t: number) => { const a = step(t - 1e-3), b = step(t + 1e-3); return a.map((x, i) => (b[i] - x) / 2e-3); };
const pass = spline([[W_DUTY, ...step(W_DUTY)], [0.7, -17, 20, -56, 12], [0.79, 4, 18, -30, 0], [0.9, 24, 12.5, 6, 0], [1, ...step(0)]], w(W_DUTY - 2e-3), w(2e-3));
export const walkFoot = (u: number): number[] => { u -= Math.floor(u); return u <= W_DUTY ? step(u) : pass(u); };
export const walkBob = (u: number) => 85.4 + 1.5 * Math.cos(2 * TAU * (u - 0.31));
export { ANKLE };
