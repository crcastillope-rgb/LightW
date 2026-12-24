/* Hombros: presses sobre la cabeza, elevaciones, encogimientos y tirones a la cara. */
import { add, ANKLE, arc, balance, bar, box, cable, cos, db, dir, far, handle, hipY, lr, mid, mul, neutral, nrm, on, onBar, pad, plant, pose, prone, pulley, ramp, rod, rope, shoulders, sin, split, stand, sub, theBar, tower, trunk, tube, two, type Env, type Part, type Pose, type Rig, type V } from './base';

/** Banco con respaldo casi vertical: `a` = grados respecto del piso. */
export function chair(a = 82, y = 47, x = -11.5): Part[] { const u: V = [-cos(a), sin(a), 0], n: V = [sin(a), cos(a), 0], b: V = [x, y + 2, 0]; return [pad([x + 1, y, 0], [x + 41, y, 0], [0, 1, 0], 32, 7), pad(add(b, u, 3), add(b, u, 66), n, 29, 7), tube(add(add(b, u, 6), n, -9.3), add(add(b, u, 58), n, -9.3), 5), tube([x + 18, y - 7, 0], [x + 18, 3, 0], 6.5), tube([x - 14, 2.8, 0], [x + 44, 2.8, 0], 5.5), tube([x + 18, y - 9.5, 0], add(add(b, u, 6), n, -9.3), 5), tube([x - 14, 2.6, -23], [x - 14, 2.6, 23], 5.2), tube([x + 44, 2.6, -19], [x + 44, 2.6, 19], 5.2)]; }
/** Sentado derecho con la espalda apoyada. */
export const sit = (lean = -7, o: Partial<Pose> = {}, y = 47): Pose => pose({ p: [0, y + 9.4, 0], r: [0, lean, 0], c: [0, 1, 0], h: [0, 4, 0], ...plant(19, 16, 41), kd: two(s => [1, 1, s * 0.35]), ...o });

/** Bajo la barra, de pie o sentado: la barra sube derecho y la cabeza se corre para dejarla pasar. */
function overhead(P: Pose, e: Env, u: number, x0: number, y0: number, g: number, up: number): { P: Pose; c: V } {
  const sh = mid(...(shoulders(P) as [V, V])), c: V = [lr(x0, sh[0] + 1, ramp(u, 0.42, 1)), lr(y0, sh[1] + Math.sqrt(58.4 ** 2 - (g - 17.3) ** 2) - up, u), 0]; return { c, P: { ...P, hw: onBar(c, g, e.tilt), g: prone(lr(24, 12, u)), ed: two(s => [lr(0.55, 0.35, u), -1, s * lr(0.35, 0.75, u)]) } };
}

export const HOMBROS: Record<string, Rig> = {
  ohp: { cam: [54, 76], stand: 1, kg: s => [[...(mid(s.P.hw![0] as V, s.P.hw![1] as V)), 40]], at(u, e) {
    let c: V = [0, 0, 0]; const back = lr(-9, 0, ramp(u, 0.45, 1)), P = stand({ st: 14, out: 14 }, q => { const b: Pose = { ...q, r: [0, back * 0.45, 0], c: [0, back * 0.55 - 1, 0], h: [0, lr(-7, 3, ramp(u, 0.4, 0.95)), 0], s: two(() => [lr(1, 0, u), lr(1, 5, u), lr(0, -2, u)]) }, k = trunk(b), start = on(k.nk, k.C, 10.6, -4.5), r = overhead(b, e, u, start[0] + 0.6 * u, start[1], 26, 0); c = r.c; return r.P; }, () => [[...c, 40]]); return { P, G: [theBar(c, e)] };
  } },
  smith_ohp: { cam: [52, 74], at(u) {
    const P = sit(-8, { s: two(() => [lr(0, -1, u), lr(0, 4, u), lr(0, -2, u)]) }), sh = mid(...(shoulders(P) as [V, V])), x = sh[0] + 13.5, c: V = [x, lr(sh[1] + 15, sh[1] + 54.5, u), 0];
    return { P: { ...P, hw: onBar(c, 28, 0), g: prone(16), ed: two(s => [0.1, -1, s * 0.6]) }, G: [bar(c), ...two(s => [rod([x, 8, s * 46], [x, 200, s * 46], 1.7), box([x, c[1], s * 46], [6, 9, 5], 'iron')]).flat(), ...chair(80), ...far(two(s => [tube([x - 14, 0, s * 47], [x - 14, 206, s * 47], 7), tube([x - 48, 2.8, s * 47], [x + 26, 2.8, s * 47], 6), tube([x - 14, 203, s * 47], [x + 4, 203, s * 47], 5), tube([x - 14, 5, s * 47], [x + 4, 7, s * 47], 5)]).flat()), ...far([tube([x - 14, 203, -47], [x - 14, 203, 47], 7), tube([x - 46, 2.8, -47], [x - 46, 2.8, 47], 6)])] };
  } },
  db_shoulder: { cam: [58, 76], at(u) {
    const P = sit(-6, { s: two(() => [lr(0, -1, u), lr(0, 5, u), lr(0, -2, u)]) }), sh = shoulders(P), z = lr(46, 16, Math.sin((u * Math.PI) / 2) ** 1.25), hw = two((s, i) => [sh[i][0] + lr(6, 3, u), sh[i][1] + lr(23, 58, u), s * z] as V), a = lr(18, 8, u), Ts = two(s => [-sin(a), 0, -s * cos(a)] as V);
    return { P: { ...P, hw, g: Ts.map(t => [...t, 6]), ed: two(s => [0.28, -1, s * 1.1]) }, G: [...hw.map((h, i) => db(h, Ts[i])), ...chair(84)] };
  } },
  lateral: { cam: [66, 78], stand: 1, kg: s => s.P.hw!.map(h => [...(h as V), 9]), at(u) {
    const a = two(s => arc([sin(13) * cos(78), -cos(13), s * sin(13)], dir(72, -3, s))), T = two((s): V => nrm([1, lr(0.05, -0.12, u), -s * lr(0.12, 0.22, u)])), P = stand({ st: 13 }, q => { const b: Pose = { ...q, r: [0, 5, 0], c: [0, 3, 0], h: [0, -5, 0], s: two(() => [0, lr(0, 3.6, u), lr(0, -1, u)]) }, sh = shoulders(b); return { ...b, hw: two((s, i) => add(sh[i], a[i].at(u), 56.4)), g: T.map(t => [...t, 0]), ed: two(s => [-1, lr(0, 0.35, u), s * lr(0.12, 0, u)]) }; }, q => q.hw!.map(h => [...(h as V), 9])); return { P, G: P.hw!.map((h, i) => db(h as V, T[i])) };
  } },
  front_raise: { cam: [40, 80], stand: 1, kg: s => s.P.hw!.map(h => [...(h as V), 8]), at(u) {
    const A = lr(17, 91, u), P = stand({ st: 13 }, q => { const b: Pose = { ...q, r: [0, lr(1, -2, u), 0], c: [0, 1, 0], h: [0, 0, 0], s: two(() => [lr(1, 3, u), lr(0, 2.6, u), lr(0, -1, u)]) }, sh = shoulders(b); return { ...b, hw: sh.map((q0, i) => [q0[0] + 57 * sin(A), q0[1] - 57 * cos(A), (i ? -1 : 1) * 16.4]), g: prone(-4), ed: two(s => [-cos(A), -sin(A), s * 0.9]) }; }, q => q.hw!.map(h => [...(h as V), 8])); return { P, G: P.hw!.map(h => db(h as V, [0, 0, 1])) };
  } },
  face_pull: { cam: [222, 74], stand: 1, at(u) {
    const pu: V = [104, 163, 0], P = stand({ st: 15, at: 3 }, q => { const b: Pose = { ...q, r: [0, -5, 0], c: [0, -1, 0], h: [0, 4, 0], s: two(() => [lr(5, -4, u), lr(1, 0.5, u), lr(0, -1, u)]) }, sh = shoulders(b); return { ...b, hw: two((s, i) => { const e0 = u * u * 0.5 + u * 0.5; return [sh[i][0] + lr(54, 13, u), sh[i][1] + lr(13, 21, e0), s * lr(6, 25, e0)]; }), g: two(s => [...nrm([lr(-0.35, -0.72, u), lr(1, 0.72, u), s * lr(0.12, 0.2, u)]), 0]), ed: two(s => [lr(-0.4, -0.8, u), lr(-0.55, -0.1, u), s * lr(1, 1.25, u)]) }; });
    const h = P.hw as V[], T = P.g!.map(g => mul(g!.slice(0, 3) as V, -1)), m = mid(h[0], h[1]), w = Math.abs(h[0][2]) - 1, d = nrm(sub(pu, m)), knot = add(m, d, Math.sqrt(Math.max(30, 29 * 29 - w * w))); return { P, G: [...rope(h, T, pu, knot), ...far(pulley(pu)), ...tower(114, 0, lr(2, 43, u), [-1, 0, 0])] };
  } },
  shrug: { cam: [238, 78], stand: 1, kg: s => s.P.hw!.map(h => [...(h as V), 20]), at(u) {
    const P = stand({ st: 11 }, q => { const b: Pose = { ...q, r: [0, 1, 0], c: [0, 3, 0], h: [0, lr(0, 3, u), 0], s: two(() => [lr(0.5, -1.2, u), lr(-1, 6.8, u), lr(0.5, -1.4, u)]) }, sh = shoulders(b); return { ...b, hw: two((s, i) => [sh[i][0] + 2.2, sh[i][1] - 58.8, s * 26.6]), g: neutral([1, 0, 0]), ed: two(s => [-1, 0, s * 0.3]) }; }, q => q.hw!.map(h => [...(h as V), 20])); return { P, G: P.hw!.map(h => db(h as V, [1, 0, 0], 7.6)) };
  } },
  lateral_cable: { cam: [68, 78], stand: 1, at(u) {
    const pu: V = [11, 14, -56], P = stand({ st: 13 }, q => { const b: Pose = { ...q, p: [q.p[0], q.p[1], 0], r: [0, 3, 0], c: [0, 3, 0], h: [0, -3, 0], s: [[1, lr(0, 3.6, u), lr(0, -1, u)], [0, 1, 0]] }, sh = shoulders(b), a = arc([0.46, -0.9, -0.1], dir(74, -3)); return { ...b, hw: [add(sh[0], a.at(u), lr(54.5, 56, u)), [-6, 108, -52]], g: [[...a.n, 0], [0, 1, 0, 0]], ed: [[-1, 0.2, 0.3 - 0.3 * u], [-0.6, -1, -0.5]] }; });
    return { P, G: [...handle(P.hw![0] as V, P.g![0]!.slice(0, 3) as V, pu), ...far(pulley(pu, [1, 0, 0], [0, 0, -1])), ...tower(11, -69, lr(2, 58, u), [0, 0, 1]), rod([-6, 60, -52], [-6, 150, -52], 1.9), far([rod([-6, 146, -52], [8, 146, -66], 1.6), rod([-6, 64, -52], [8, 64, -66], 1.6)])].flat() };
  } },
  rear_fly: { cam: [226, 72], stand: 1, at(u) {
    const pu = two(s => [62, 158, -s * 62] as V), P = stand({ st: 14 }, q => { const b: Pose = { ...q, r: [0, 2, 0], c: [0, 2, 0], h: [0, -2, 0], s: two(() => [lr(5, -4.5, u), 0, lr(0.5, -1.5, u)]) }, sh = shoulders(b); return { ...b, hw: two((s, i) => { const az = lr(-33, 88, u), k = add(sh[i], dir(az, lr(i ? 5 : -4, -1, u), s), 56); return k; }), g: two(() => [0, 1, 0, 0]), ed: two(s => { const az = lr(-33, 88, u); return [-0.25 - sin(az) * 0.4, -0.75, s * cos(az)]; }) }; });
    return { P, G: [...two((s, i) => handle(P.hw![i] as V, [0, 1, 0], pu[i])).flat(), ...two((s, i) => [...far(pulley(pu[i], [0, 0, 1], [1, 0, 0])), ...tower(72, -s * 62, lr(2, 66, u), [-1, 0, 0])]).flat()] };
  } },
};
void ANKLE; void balance; void bar; void cable; void hipY; void split;
