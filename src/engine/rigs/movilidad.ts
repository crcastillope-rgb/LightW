/* Movilidad y postura: de pie, en el piso, de lado y en cuatro apoyos. */
import { ANKLE, blend, box, cos, flatFoot, lr, pose, rod, shoulders, sin, trunk, two, add, type Part, type Pose, type Rig, type V } from './base';

/** Colchoneta: su cara de arriba queda en y = 0. */
const mat = (x = 0, len = 176, w = 64): Part => box([x, -1, 0], [len, 2, w], 'pad');
const KNEE = 46.8, PALM = 4.4, HX = 31, DOWN = [1, 0, 0, 0, 1, 0];
/** Pie estirado con el empeine en el piso, y pie en el aire con la punta hacia abajo. */
const KN = [-1, -0.12, 0, 0, -1, 0];
const four = (o: Partial<Pose> = {}): Pose => pose({ p: [-20, KNEE, 0], r: [0, 77.5, 0], c: [0, 1, 0], h: [0, -6, 0], hw: two(s => [HX, PALM, s * 17]), ho: [DOWN, DOWN], ed: two(s => [-0.4, 0, s]), fw: two(s => [-60, 3.6, s * 9]), td: [KN, KN], kd: two(() => [1, -1, 0]), ...o });
const both = (v: number[]) => [v, v];

export const MOVILIDAD: Record<string, Rig> = {
  side_stretch: { cam: [-68, 76], hand: ['grip', 'loose'], skip: ['mano', 'cuerpo'], at(u) {
    // la mano derecha toma la muñeca izquierda y tira hacia su lado
    const P = blend(pose({ p: [0, 88, 0], c: [0, 0, 0], fw: two(s => [0, ANKLE, s * 13]), td: two(s => flatFoot(10, s)), s: [[0, 4, -3], [0, 5, -3]] }), { p: [0, 87.2, -7], r: [0, 0, 5], c: [0, 2, 27], h: [0, 0, 6], s: [[0, 2, -2], [0, 8, -4]] }, u), t = trunk(P), sh = shoulders(P), d = add([t.C.u[0], t.C.u[1], t.C.u[2]], t.C.z, -0.02), L: V = add(add(sh[1], d, 53), t.C.z, 13), wr: V = add(add(sh[1], d, 46.4), t.C.z, 11.4);
    return { P: { ...P, hw: [add(wr, t.C.f, 0.6), L], g: [[...add([t.C.u[0] * 0.9, t.C.u[1] * 0.9, t.C.u[2] * 0.9], t.C.z, 0.25), 0], [...t.C.f, 0]], ed: [add(add([0, 0, 0], t.C.z, 1), t.C.f, 0.3), add(add([0, 0, 0], t.C.z, -1), t.C.f, 0.25)] }, G: [] };
  } },
  open_book: { cam: [28, 53], hand: 'open', mat: 2, skip: ['cuerpo'], at(u) {
    const P = blend(pose({ p: [-22, 16.2, 0], r: [-90, 0, -90], c: [0, 0, 9], h: [0, -4, -4], s: [[2, 0, 0], [5, 0, -6]], fw: [[-60, 16.8, 41], [-60, 6.6, 41]], td: [[-0.45, -0.1, 0.9], [-0.45, 0, 0.9]], kd: [[1, 0, 1], [1, 0, 1]] }), { r: [-94, 0, -90], c: [-66, -10, 18], h: [-16, 14, -4], s: [[-3, 0, 0], [-3, 0, -5]] }, u), sh = shoulders(P), t = trunk(P), az = lr(-29, 103, u), el = lr(6, 5, u), k = 54, a = [cos(az) * cos(el), sin(el), sin(az) * cos(el)], h: V = add(add(add(sh[0], t.C.f, a[0] * k), t.C.u, a[1] * k), t.C.z, a[2] * k), y: V = add(add(add([0, 0, 0], t.C.f, a[0]), t.C.u, a[1]), t.C.z, a[2]), n: V = add(add([0, 0, 0], t.C.f, -sin(az)), t.C.z, cos(az));
    const lo: V = [Math.min(28, sh[1][0] + 5), 4.3, sh[1][2] + Math.sqrt(Math.max(0, 53.4 ** 2 - (sh[1][1] - 6) ** 2)) * 0.985]; return { P: { ...P, hw: [h, lo], ho: [[...y, ...n], [0.08, 0, 1, 0, -1, 0]], ed: [add(add([0, 0, 0], t.C.u, -1), t.C.f, 0.2), [-1, 0.12, 0]] }, G: [box([-4, -1, 9], [176, 2, 122], 'pad'), { ...box([48, 5.5, -3], [25, 11, 44], 'plate2'), soft: 1 }] };
  } },
  cat_camel: { cam: [18, 72], hand: 'open', mat: 2, skip: ['quieto'], at: u => ({ P: blend(four({ p: [-20, KNEE, 0], r: [0, 102, 0], c: [0, -36, 0], h: [0, -30, 0], s: both([-3, 0, 0]) }), { p: [-19, KNEE + 0.4, 0], r: [0, 50, 0], c: [0, 62, 0], h: [0, 34, 0], s: both([5, 0, 0]) }, u), G: [mat(-8, 170)] }) },
  bird_dog: { cam: [24, 69], hand: 'open', mat: 2, at(u) {
    // brazo y pierna contrarios; la cadera no gira
    const k = u < 1 ? u : u < 2 ? 1 : u < 3 ? 3 - u : u < 4 ? u - 3 : u < 5 ? 1 : 6 - u, s = u < 3 ? 1 : -1, up = Math.sin((k * Math.PI) / 2), i = s > 0 ? 0 : 1, j = 1 - i, P = four({ p: [-20, KNEE, s * 1.5 * k], h: [0, lr(-6, -12, k), 0] }), sh = shoulders(P)[i], L = trunk(P).hip[j];
    const el = lr(-86, 4, k), hw = P.hw!.slice() as number[][], ho = P.ho!.slice() as number[][], ed = P.ed!.slice() as number[][], fw = P.fw!.slice() as number[][], td = P.td!.slice() as number[][], kd = P.kd!.slice() as number[][]; hw[i] = k < 1e-4 ? hw[i] : [sh[0] + 54 * cos(el) + lr(HX - sh[0] - 54 * cos(-86), 0, up), Math.max(PALM, sh[1] + 54 * sin(el) + lr(PALM - sh[1] - 54 * sin(-86), 0, up)), s * lr(17, 15, k)]; ho[i] = [lr(1, 1, k), lr(0, 0.05, k), 0, lr(0, -0.05, k), lr(1, 0.35, k), s * k]; ed[i] = [-0.4, lr(0, -0.6, k), s];
    const a = lr(0, 92, k), kn = lr(90, 4, up), th: V = [L[0] - 42 * sin(a) + 1.5 * (1 - k), L[1] - 42 * cos(a), L[2]], sh2 = a + kn, an: V = [th[0] - 40 * sin(sh2), th[1] - 40 * cos(sh2), -s * 9]; fw[j] = k < 1e-4 ? fw[j] : [lr(-60, an[0], cl01(k * 6)), Math.max(3.6 + 15 * cl01(k * 5), lr(3.6, an[1], cl01(k * 6))), an[2]]; const w = cl01((k - 0.12) / 0.88); td[j] = [lr(-1, -0.3, w), lr(-0.12, -1, w), 0, lr(0, 1, w), lr(-1, -0.3, w), 0]; kd[j] = [lr(1, 0.05, k), -1, 0]; return { P: { ...P, hw, ho, ed, fw, td, kd }, G: [mat(6, 186)] };
  } },
  scap_squeeze: { cam: [-60, 73], hand: 'loose', skip: ['quieto'], at: u => ({ P: blend(pose({ p: [0, 88, 0], c: [0, 7, 0], h: [0, -4, 0], s: both([4, 0.6, 1]), a: both([19, -47, 3, 35]), e: both([-1, -0.2, 0.35]), fw: two(s => [0, ANKLE, s * 10]), td: two(s => flatFoot(8, s)) }), { c: [0, -3, 0], h: [0, 0, 0], s: both([-7, -1.6, -3.6]), a: both([4, -49, 9, 30]) }, u), G: [] }) },
  band_er: { cam: [66, 69], at(u) {
    // codos pegados al cuerpo: el brazo gira sobre sí mismo y la banda se estira
    const P = blend(pose({ p: [0, 88, 0], fw: two(s => [0, ANKLE, s * 10]), td: two(s => flatFoot(8, s)) }), { s: both([-3, -0.6, -1]), c: [0, -2, 0] }, u), sh = shoulders(P), az = lr(-8, 47, u), el = two((s, i) => add(sh[i], [sin(4), -cos(7), s * sin(6)], 29)), d = two(s => [cos(az), 0.03, s * sin(az)] as V), hw = two((_, i) => add(el[i], d[i], 30.8)), T = two(s => [-sin(az), 0.12, s * cos(az)] as V);
    return { P: { ...P, hw, g: T.map(t => [...t, 0]), ed: two((s, i) => [-1, -0.9, s * 0.1 + 0 * i]) }, G: [rod(hw[0], hw[1], lr(1.15, 0.8, u), 'plate'), ...hw.map((h, i) => rod(add(h, T[i], 5.6), add(h, T[i], -5.6), 1.3, 'plate'))] };
  } },
  pelvic_tilt: { cam: [9, 78], hand: 'open', mat: 2, skip: ['quieto'], at: u => ({ P: blend(pose({ p: [10, 11, 0], r: [0, -80, 0], c: [0, -18, 0], h: [0, 9, 0], fw: two(s => [56, 7.1, s * 11]), td: two(s => flatFoot(5, s)), kd: two(s => [0, 1, s * 0.05]), hw: two(s => [14, PALM, s * 31]), ho: two(s => [1, 0, s * 0.1, 0, 1, 0]), ed: two(s => [0, 0.1, s]) }), { p: [10, 13.6, 0], r: [0, -95, 0], c: [0, 8, 0], h: [0, -2, 0] }, u), G: [mat(0, 176)] }) },
};
const cl01 = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
