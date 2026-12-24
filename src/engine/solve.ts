/* El cuerpo en números, sin dibujar: dónde queda cada articulación y dónde cae el peso.
   Ejes: X = adelante, Y = arriba, Z = lado derecho; piso en y = 0; 1 unidad ≈ 1 cm. */
import type { Pose } from './freepose';

export type V = [number, number, number];
export const RAD = Math.PI / 180, HIP = 8.64, SHO = 18.33, SHX = -2.2;
/** Largos: muslo, canilla, brazo y antebrazo hasta la muñeca. La palma toma la barra a 6,77 de la muñeca y 1,88 hacia la palma. */
export const LEN = { th: 42, sh: 40, ua: 29, wr: 24.2 }, PALM = [6.77, 1.88];
export const v = (x = 0, y = 0, z = 0): V => [x, y, z];
export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V) => Math.hypot(a[0], a[1], a[2]);
export const nrm = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Quita de `a` lo que va en la dirección `n` (unitaria). */
export const flat = (a: V, n: V): V => add(a, n, -dot(a, n));
/** Gira `a` alrededor de `n` (unitario), en grados. */
export const turn = (a: V, n: V, deg: number): V => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), x = cross(n, a), d = dot(n, a) * (1 - c); return [a[0] * c + x[0] * s + n[0] * d, a[1] * c + x[1] * s + n[1] * d, a[2] * c + x[2] * s + n[2] * d]; };
/** Dirección por ángulos: 0 = adelante, 90 = al costado de `s`; altura sobre el horizonte. */
export const dir = (az: number, el = 0, s = 1): V => [Math.cos(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), s * Math.sin(az * RAD) * Math.cos(el * RAD)];

type Q = [number, number, number, number];
const qx = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qe = (a: number[]): Q => { const h = RAD / 2, y = a[0] * h, z = -a[1] * h, x = a[2] * h; return qx(qx([0, Math.sin(y), 0, Math.cos(y)], [0, 0, Math.sin(z), Math.cos(z)]), [Math.sin(x), 0, 0, Math.cos(x)]); };
const slerp = (a: Q, b: Q, t: number): Q => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } const w = Math.acos(Math.min(1, d)), k = Math.sin(w); if (k < 1e-5) return a; const p = Math.sin((1 - t) * w) / k, q = (Math.sin(t * w) / k) * s; return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q]; };
const qv = (q: Q, a: V): V => { const u: V = [q[0], q[1], q[2]], t = mul(cross(u, a), 2); return add(add(a, t, q[3]), cross(u, t)); };

export interface Frame3 { f: V; u: V; z: V }
export interface Trunk { pel: V; nk: V; hd: V; /** pelvis, pecho y cabeza */ P: Frame3; C: Frame3; H: Frame3; /** hombros y caderas: [derecho, izquierdo] */ sh: V[]; hip: V[] }
/** Tronco, cabeza, hombros y caderas de una pose. */
export function trunk(p: Pose): Trunk {
  const q1 = qe(p.r), q2 = qx(q1, qe(p.c)), q3 = qx(q2, qe(p.h)), fr = (q: Q): Frame3 => ({ f: qv(q, [1, 0, 0]), u: qv(q, [0, 1, 0]), z: qv(q, [0, 0, 1]) }), P = fr(q1), C = fr(q2), H = fr(q3), pel = p.p as V;
  let nk = add(pel, P.u, 14); for (let k = 1; k < 3; k++) nk = add(nk, qv(slerp(q1, q2, k / 3), [0, 1, 0]), 12); nk = add(nk, C.u, 16);
  const sh = [1, -1].map((s, i) => { const o = p.s?.[i] || [0, 0, 0]; return add(add(add(nk, C.u, o[1] - 6), C.f, SHX + o[0]), C.z, s * (SHO + o[2])); });
  return { pel, nk, hd: add(nk, H.u, 14), P, C, H, sh, hip: [add(pel, P.z, HIP), add(pel, P.z, -HIP)] };
}
/** Dos huesos: codo o rodilla hacia `pole`. */
export function ik(a: V, c: V, l1: number, l2: number, pole: V): V {
  const d = sub(c, a), D = len(d) || 1e-3, n = mul(d, 1 / D); if (D >= l1 + l2 - 1e-3) return add(a, n, (D * l1) / (l1 + l2));
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let p = flat(pole, n); if (len(p) < 1e-4) p = flat([0.01, -1, 0], n); return add(add(a, n, x), nrm(p), h);
}
/** Cómo queda la mano: hacia dónde van los dedos (Y) y el dorso (Z). `g` = pulgar y quiebre de muñeca; `ho` = fija en el mundo. */
export function handOf(s: number, fa: V, g?: number[] | null, ho?: number[] | null, F: V = [1, 0, 0]): { Y: V; Z: V } {
  if (ho) { const Y = nrm([ho[0], ho[1], ho[2]]); return { Y, Z: nrm(flat([ho[3], ho[4], ho[5]], Y)) }; }
  const T = nrm([g![0], g![1], g![2]]); let Y = flat(fa, T); if (len(Y) < 0.05) Y = flat(F, T); Y = nrm(Y); let Z = s > 0 ? cross(Y, T) : cross(T, Y); const b = g![3] || 0; if (b) { const c = Math.cos(b * RAD), k = Math.sin(b * RAD), y = add(mul(Y, c), Z, k); Z = add(mul(Z, c), Y, -k); Y = y; } return { Y, Z };
}
export interface Arm { sh: V; el: V; wr: V; ha: V; Y: V; Z: V }
export interface Leg { hip: V; kn: V; an: V; toe: V }
export function armOf(p: Pose, t: Trunk, i: number): Arm {
  const s = i ? -1 : 1, sh = t.sh[i], a = p.a[i], C = t.C, ap = p.ap?.[i], ha: V = p.hw?.[i] ? (p.hw[i] as V) : ap ? add(sh, add(add(mul(C.f, Math.cos(ap[0] * RAD) * Math.cos(ap[1] * RAD)), C.u, Math.sin(ap[1] * RAD)), C.z, s * Math.sin(ap[0] * RAD) * Math.cos(ap[1] * RAD)), ap[2]) : add(add(add(sh, C.f, a[0]), C.u, a[1]), C.z, s * a[2]);
  const e = p.e[i], pole: V = p.ed?.[i] ? (p.ed[i] as V) : add(add(mul(C.f, e[0]), C.u, e[1]), C.z, s * e[2]), tw = ap ? ap[3] : a[3];
  let el = ik(sh, ha, LEN.ua, 30.5, pole), wr = ha, H = { Y: v(1), Z: v(0, 1) };
  for (let k = 0; k < 3; k++) { const fa = nrm(sub(ha, k ? el : el)); if (p.g?.[i] || p.ho?.[i]) H = handOf(s, fa, p.g?.[i], p.ho?.[i], C.f); else { let th = flat(C.u, fa); if (len(th) < 0.17) th = flat(C.f, fa); th = turn(nrm(th), fa, -s * tw); H = { Y: fa, Z: s > 0 ? cross(fa, th) : cross(th, fa) }; } wr = add(add(ha, H.Y, -PALM[0]), H.Z, PALM[1]); el = ik(sh, wr, LEN.ua, LEN.wr, pole); }
  return { sh, el, wr, ha, ...H };
}
export function legOf(p: Pose, t: Trunk, i: number): Leg {
  const s = i ? -1 : 1, hip = t.hip[i], f = p.f[i], an: V = p.fw?.[i] ? (p.fw[i] as V) : [p.p[0] + f[0], f[1], p.p[2] + s * f[2]], a = p.t[i], c = Math.cos(a[0] * RAD), toe: V = p.td?.[i] ? nrm([p.td[i]![0], p.td[i]![1], p.td[i]![2]]) : [c * Math.cos(a[1] * RAD), Math.sin(a[0] * RAD), s * c * Math.sin(a[1] * RAD)];
  return { hip, kn: ik(hip, an, LEN.th, LEN.sh, p.kd?.[i] ? (p.kd[i] as V) : add(add(t.P.f, t.P.z, s * p.k[i]), t.P.u, 0.15)), an, toe };
}
export interface Joints extends Trunk { arm: Arm[]; leg: Leg[] }
export const joints = (p: Pose): Joints => { const t = trunk(p); return { ...t, arm: [armOf(p, t, 0), armOf(p, t, 1)], leg: [legOf(p, t, 0), legOf(p, t, 1)] }; };
/** Centro de gravedad del cuerpo más las cargas `[x, y, z, kilos]`, con un cuerpo de 78 kg. */
export function com(j: Joints, loads: number[][] = []): V {
  let m = 0, c = v(); const w = (q: V, k: number) => { m += k; c = add(c, q, k); };
  w(j.hd, 5.4); w(add(j.nk, j.C.u, -11), 14); w(add(j.pel, j.P.u, 22), 11); w(add(j.pel, j.P.u, 4), 9.4);
  for (const a of j.arm) { w(mix3(a.sh, a.el, 0.5), 2.1); w(mix3(a.el, a.wr, 0.45), 1.3); w(a.ha, 0.5); } for (const l of j.leg) { w(mix3(l.hip, l.kn, 0.42), 11); w(mix3(l.kn, l.an, 0.44), 3.4); w(add(l.an, l.toe, 6), 1.1); }
  for (const l of loads) w([l[0], l[1], l[2]], l[3]); return mul(c, 1 / m);
}
/** Corre la pelvis hasta que el peso caiga sobre `x0`: así se equilibra una persona de verdad. `f` arma la pose para cada posición de la pelvis. */
export function balance(f: (px: number) => Pose, x0: number, loads: (p: Pose) => number[][] = () => [], px = 0): Pose {
  let p = f(px); for (let k = 0; k < 5; k++) { const e = com(joints(p), loads(p))[0] - x0; if (Math.abs(e) < 0.05) break; px -= e * 1.15; p = f(px); } return p;
}
