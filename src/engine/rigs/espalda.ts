/* Espalda: dominadas, jalones, remos, peso muerto y extensiones. */
import { add, ANKLE, balance, bar, bench, box, cable, cl, cos, cross, db, dir, disc, elbow, far, fist, flatFoot, handle, HIP, hipY, horn, leg, legs, lr, mid, mul, neutral, nrm, on, onBar, pad, plant, plate, pose, prone, pulley, ramp, rod, roller, shortBar, shoulders, sin, solve, stack, stand, sub, supine, theBar, tip, toward, tower, trunk, tube, two, type Part, type Pose, type Rig, type V } from './base';
import { reclined } from './pecho';

// ---- colgado de la barra ----
export const TOP = 224;
const frame = (x = 0, z = 66): Part[] => [rod([x, TOP, -z], [x, TOP, z], 1.7), ...far(two(s => [tube([x, 0, s * z], [x, TOP + 5, s * z], 7), tube([x - 34, 2.8, s * z], [x + 34, 2.8, s * z], 6), tube([x, 34, s * z], [x - 28, 5, s * z], 4.6), tube([x, 34, s * z], [x + 28, 5, s * z], 4.6)]).flat())];
/** Colgado: el peso queda siempre justo debajo de la barra, así que la cadera se corre sola. `drop` = altura de los hombros bajo la barra; negativo = largo del brazo estirado. */
export const hang = (grip: number, body: (P: Pose) => Partial<Pose>, drop: number, lim: (P: Pose) => { an: V; kd: V; toe: V }[], kg: (P: Pose) => number[][] = () => []): Pose => balance(x => { const q0 = pose({ p: [x, 0, 0] }), q1 = { ...q0, ...body(q0) }, s0 = shoulders(q1)[0], y = TOP - (drop > 0 ? drop : Math.sqrt(drop * drop - s0[0] ** 2 - (grip - s0[2]) ** 2)) - s0[1], q2: Pose = { ...q1, p: [x, y, 0], hw: two(s => [0, TOP, s * grip]) }; return { ...q2, ...legs(lim(q2)) }; }, 0, kg);
function pull(u: number, kg: (P: Pose) => number[][] = () => []): Pose {
  // sube el pecho hacia la barra: el cuerpo se inclina un poco atrás y los codos bajan al costado
  const g = 33, lean = lr(-3, -19, ramp(u, 0.05, 0.95));
  return hang(g, () => ({ r: [0, lean, 0], c: [0, lr(-1, -5, u), 0], h: [0, lr(-2, -4, u), 0], s: two(() => [lr(0, -2.5, u), lr(5, -2.5, u), lr(-1.5, -1.5, u)]), g: prone(lr(0, 6, u)), ed: two(s => [lr(0.25, -0.35, u), -1, s * lr(0.5, 0.42, u)]) }), lr(Math.sqrt(58.2 ** 2 - (g - 16.8) ** 2), 9.5, u), P => two((s, i) => leg(trunk(P).hip[i], lr(6, 13, u), lr(38, 52, u), s, 3, 28)), kg);
}
/** Disco que cuelga del cinturón. */
const belt = (P: Pose): Part[] => { const p = P.p as V, a: V = [p[0] + 5, p[1] - 36, 0]; return [rod([p[0] + 9, p[1] + 7, 8], [a[0], a[1] + 13, 1], 0.75, 'steel'), rod([p[0] + 9, p[1] + 7, -8], [a[0], a[1] + 13, -1], 0.75, 'steel'), plate(a, [0, 0, 1], 12, 3.4)]; };

// ---- jalones ----
const latSeat = (x: number, y = 50): Part[] => [pad([x - 17, y, 0], [x + 17, y, 0], [0, 1, 0], 34, 7), roller([x + 21, y + 22.6, 0], 24, 6), tube([x + 44, 0, 0], [x + 44, y + 30, 0], 7), tube([x + 44, y + 25.5, 0], [x + 24, y + 23, 0], 4.4), tube([x, y - 7, 0], [x, 4, 0], 6.5), tube([x - 16, 2.8, 0], [x + 48, 2.8, 0], 6), tube([x - 14, 2.6, -24], [x - 14, 2.6, 24], 5.2)];
const pulldown = (u: number, lean: [number, number], o: { x: number; y: number }): Pose => pose({ p: [o.x, o.y + 9.6, 0], r: [0, lr(lean[0], lean[1], u) * 0.7, 0], c: [0, lr(lean[0], lean[1], u) * 0.3 - 3 * u, 0], h: [0, lr(-8, 2, u), 0], ...plant(15, 10, o.x + 36), kd: two(s => [1, 1, s * 0.2]), s: two(() => [lr(0, -2.5, u), lr(5.5, -2.5, u), lr(-1.5, -1, u)]) });
/** Barra larga de jalón, con las puntas dobladas hacia abajo. */
const latBar = (c: V, to: V): Part[] => { const P = (z: number, y: number): V => [c[0], c[1] + y, z], l = [P(-54, -8.5), P(-30, 0), P(30, 0), P(54, -8.5)]; return [rod(l[0], l[1], 1.5), rod(l[1], l[2], 1.5), rod(l[2], l[3], 1.5), rod(c, [c[0], c[1] + 8, 0], 1), cable([c[0], c[1] + 8, 0], to)]; };

// ---- remos sentados ----
const rowSeat = (x: number, y: number, len = 40): Part[] => [pad([x - 17, y, 0], [x - 17 + len, y, 0], [0, 1, 0], 32, 7), tube([x, y - 7, 0], [x, 4, 0], 6.5)];
/** Máquina de palanca con apoyo de pecho: cada brazo gira en `pv` y lleva la manilla en la punta. `arm` = dónde van los discos respecto del eje; suben al tirar. */
function lever(u: number, o: { pv: V; from: V; to: number; grip: V; arm: V; seat: number; lean: number; out: number; pole: V }): { P: Pose; G: Part[] } {
  const P0 = pose({ p: [0, o.seat + 9.6, 0], r: [0, o.lean, 0], c: [0, lr(2, -3, u), 0], h: [0, 0, 0], ...plant(14, 10, 36), kd: two(s => [1, 1, s * 0.2]), s: two(() => [lr(5, -4, u), lr(0.5, -1.2, u), lr(0.5, -1.4, u)]) }), t = trunk(P0), a = lr(0, o.to, u), rot = (q: V): V => { const d = sub(q, o.pv), c = cos(a), n = sin(a); return [o.pv[0] + d[0] * c - d[1] * n, o.pv[1] + d[0] * n + d[1] * c, q[2]]; }, hw = two(s => { const q = rot([o.from[0], o.from[1], 0]); return [q[0], q[1], s * lr(o.from[2], o.out, u)] as V; }), T = nrm(sub(rot(add(o.from, o.grip)), rot(o.from))), wt = rot(add(o.pv, o.arm)), S = on(t.nk, t.C, 13.2, -16), S2 = on(t.pel, t.P, 13, 14);
  const G: Part[] = [pad(add(S2, [0, 0, 0]), add(S, t.C.u, 6), mul(t.P.f, -1), 24, 7), tube(add(mid(S, S2), t.P.f, 8), [o.pv[0] + 4, o.seat + 24, 0], 5), tube([o.pv[0] + 4, 0, 0], [o.pv[0] + 4, Math.max(o.pv[1], o.seat + 26), 0], 7.5), ...rowSeat(0, o.seat, 33), tube([-18, 2.8, 0], [o.pv[0] + 8, 2.8, 0], 6), tube([-14, 2.6, -26], [-14, 2.6, 26], 5.2), tube([o.pv[0] + 4, 2.6, -34], [o.pv[0] + 4, 2.6, 34], 6), tube([o.pv[0], o.pv[1], -28], [o.pv[0], o.pv[1], 28], 5.4)];
  hw.forEach((h, i) => { const s = i ? -1 : 1, z = s * 30, k: V = [h[0], h[1], z], r = h; G.push(disc([o.pv[0], o.pv[1], z], [0, 0, 1], 5, 6, 'iron'), tube([o.pv[0], o.pv[1], z], add(k, nrm(sub(k, o.pv)), 2), 5), rod(add(r, T, 6.6), add(r, T, -6.6), 1.7, 'iron'), rod(add(r, T, -6.6), add(k, T, -6.6), 1.5), rod(add(r, T, 6.6), add(k, T, 6.6), 1.5), tube(add(k, T, 7), add(k, T, -7), 3.6), tube([o.pv[0], o.pv[1], z], [wt[0], wt[1], z], 5), ...horn([wt[0], wt[1], z + s * 3], [0, 0, s], 19)); });
  return { P: { ...P0, hw, g: neutral(T, 0), ed: two(s => [o.pole[0], o.pole[1], s * o.pole[2]]) }, G };
}
/** Boca abajo en un banco inclinado `a` grados: el pecho no se despega. */
export function prop(a: number, y: number, s: number[][]): { P: Pose; u: V; n: V; pel: V } { const uu: V = [cos(a), sin(a), 0], n: V = [-sin(a), cos(a), 0], pel: V = [0, y, 0]; return { u: uu, n, pel, P: pose({ p: pel, r: [0, 90 - a, 0], c: [0, -4, 0], h: [0, -14, 0], s }) }; }

export const ESPALDA: Record<string, Rig> = {
  pullup: { cam: [214, 80], at: u => ({ P: pull(u), G: frame() }) },
  pullup_w: { cam: [146, 80], at(u) { const kg = (P: Pose) => [[P.p[0] + 5, P.p[1] - 36, 0, 20]], P = pull(u, kg); return { P, G: [...frame(), ...belt(P)] }; } },
  latpull: { cam: [224, 74], at(u) {
    const P = pulldown(u, [-9, -20], { x: 0, y: 50 }), t = trunk(P), pu: V = [21, 212, 0], end = on(t.nk, t.C, 12.6, -9), c: V = [lr(20.5, end[0], ramp(u, 0, 0.9)), lr(shoulders(P)[0][1] + 50, end[1], u), 0], z = 38, tl = 8.5 / 24, h = two(s => [c[0], c[1] - (z - 30) * tl, s * z] as V);
    return { P: { ...P, hw: h, g: two(s => [0, tl, -s, lr(0, 4, u)]), ed: two(s => [lr(0.2, -0.45, u), -1, s * lr(0.5, 0.28, u)]) }, G: [...latBar(c, pu), ...latSeat(0), ...far([...pulley(pu, [0, 0, 1], [0, 1, 0]), tube([pu[0] - 6, 222, 0], [66, 222, 0], 7)]), ...tower(60, 0, lr(2, 58, u), [-1, 0, 0], 220)] };
  } },
  latpull_close: { cam: [216, 74], at(u) {
    const P = pulldown(u, [-9, -24], { x: 0, y: 50 }), t = trunk(P), pu: V = [21, 212, 0], end = on(t.nk, t.C, 17.5, -12), c: V = [lr(20.5, end[0], ramp(u, 0, 0.9)), lr(shoulders(P)[0][1] + 50, end[1], u), 0], T: V = nrm([-1, 0.12, 0]), h = two(s => [c[0], c[1], s * 6.5] as V), k: V = [c[0], c[1] + 12, 0];
    return { P: { ...P, hw: h, g: neutral(T, 0), ed: two(s => [lr(0.3, -0.6, u), -1, s * lr(0.7, 0.62, u)]) }, G: [...h.flatMap(q => [rod(add(q, T, 6.6), add(q, T, -6.6), 1.6, 'iron'), rod(add(q, T, 6.4), k, 0.9), rod(add(q, T, -6.4), k, 0.9)]), rod(k, add(k, [0, 1, 0], 6), 0.9), cable(add(k, [0, 1, 0], 6), pu), ...latSeat(0), ...far([...pulley(pu, [0, 0, 1], [0, 1, 0]), tube([pu[0] - 6, 222, 0], [66, 222, 0], 7)]), ...tower(60, 0, lr(2, 58, u), [-1, 0, 0], 220)] };
  } },
  latpull_m: { cam: [48, 74], at(u) {
    // máquina de palanca: cada brazo baja girando sobre un eje alto, atrás de los hombros
    const P = pulldown(u, [-4, -10], { x: 0, y: 50 }), pv: V = [-46, 150, 0], a = lr(8, -43, u), R = 72, k: V = [cos(a), sin(a), 0], n: V = [-sin(a), cos(a), 0], hw = two(s => add(add(pv, k, R), [0, 0, 1], s * lr(36, 33, u))), T = two(s => nrm(add(mul([0, 0, 1], -s), k, 0.12)));
    const G: Part[] = [...latSeat(0), pad([-13.2, 66, 0], [-15.5, 104, 0], [1, 0.05, 0], 24, 6), tube([-24, 0, 0], [-46, 158, 0], 8), tube([-20, 86, 0], [-36, 88, 0], 5), tube([-52, 2.8, 0], [4, 2.8, 0], 6), tube([-46, 150, -40], [-46, 150, 40], 6.5), tube([-46, 2.6, -32], [-46, 2.6, 32], 6)];
    hw.forEach((h, i) => { const s = i ? -1 : 1, z = s * 49, e = add(add(pv, k, R), [0, 0, 1], z), w = add(add(pv, k, 40), [0, 0, 1], z + s * 3), tt = T[i]; G.push(disc([pv[0], pv[1], s * 43], [0, 0, 1], 5.5, 7, 'iron'), tube([pv[0], pv[1], z], add(e, k, 2), 5), rod(add(h, tt, 7), add(e, k, 0), 1.7, 'iron'), ...horn(add(w, n, 0), [0, 0, s], 18)); });
    return { P: { ...P, hw, g: T.map(t => [...t, 2]), ed: two(s => [lr(0.1, -0.5, u), -1, s * lr(0.45, 0.32, u)]) }, G };
  } },
  bb_row: { cam: [-32, 70], stand: 1, kg: s => [[...(mid(s.P.hw![0] as V, s.P.hw![1] as V)), 50]], at(u, e) {
    let c: V = [0, 0, 0]; const P = stand({ st: 14, out: 12, d: 77 }, q => { const b: Pose = { ...q, r: [0, 54, 0], c: [0, lr(4, -1, u), 0], h: [0, -26, 0], s: two(() => [lr(3.5, -4, u), lr(0, -1, u), lr(0, -1.4, u)]) }, t = trunk(b), sh = mid(...(shoulders(b) as [V, V])), end = on(t.pel, t.C, 15.2, 21); c = [lr(sh[0] - 1, end[0], 0.45 * u + 0.55 * u * u), lr(sh[1] - 57.6, end[1], u), 0]; return { ...b, hw: onBar(c, 26, e.tilt), g: prone(lr(0, -6, u)), ed: two(s => [-0.8, 0.9, s * lr(0.55, 0.5, u)]) }; }, () => [[...c, 50]]); return { P, G: [theBar(c, e)] };
  } },
  db_row: { cam: [30, 68], hand: ['grip', 'open'], at(u) {
    // rodilla y mano izquierdas sobre el banco, pierna derecha en el piso
    const y = 44.5, pel: V = [-18, 86.2, 1], P0 = pose({ p: pel, r: [0, 74, lr(0, -3, u)], c: [lr(-3, 9, u), 3, 0], h: [0, -20, 0], s: [[lr(3, -4, u), lr(1, -1, u), lr(0, -1, u)], [0, 2, 0]] }), t = trunk(P0), zb = -13, kn: V = [pel[0] + 1, y + 5.4, zb], sh = t.sh[0], hw: V = [lr(sh[0] - 1, sh[0] - 25, 0.5 * u + 0.5 * u * u), lr(sh[1] - 58, sh[1] - 13, u), sh[2] + lr(2, 5.5, u)];
    return { P: { ...P0, hw: [hw, [t.sh[1][0] + 7, y + 4.3, zb - 3]], g: [[1, 0, 0, 0], null], ho: [null, [1, 0, 0.12, 0, 1, 0]], ed: [[-1, 0.6, 0.25], [-0.5, 0, -1]], fw: [[-31, ANKLE, 25], [kn[0] - 39.6, y + 9.6, zb]], td: [flatFoot(14, 1), [-1, -0.25, 0, -0.25, -1, 0]], kd: [[1, 0.2, 0.3], [0.5, -1, 0]] }, G: [db(hw, [1, 0, 0], 7.4), ...bench(-62, 58, y, 30, zb)] };
  } },
  cable_row: { cam: [212, 72], at(u) {
    const lean = lr(13, -6, u), P0 = pose({ p: [0, 51.4, 0], r: [0, lean * 0.7, 0], c: [0, lean * 0.3 + lr(3, -3, u), 0], h: [0, -lean * 0.6, 0], s: two(() => [lr(5, -4.2, u), lr(0, -1.2, u), lr(0, -1.4, u)]), fw: two(s => [70, 33, s * 13]), td: two(s => [sin(20), cos(20), s * 0.12]), kd: two(s => [0.2, 1, s * 0.15]) }), t = trunk(P0), pu: V = [113, 62, 0], end = on(t.pel, t.C, 20.5, 21), m: V = [lr(shoulders(P0)[0][0] + 50, end[0], u), lr(75, end[1], u), 0], d = nrm(sub(pu, m)), T: V = nrm([0.1, 1, 0]), hw = two(s => [m[0], m[1], s * 6] as V), k = add(m, d, 13);
    const G: Part[] = [...rowSeat(-1, 42, 42), tube([-20, 2.8, 0], [112, 2.8, 0], 6), tube([0, 30, 0], [70, 30, 0], 6), tube([68, 30, 0], [68, 4, 0], 5.5), tube([-18, 2.6, -24], [-18, 2.6, 24], 5.2), ...two(s => { const f: V = [sin(20), cos(20), 0], n: V = [-cos(20), sin(20), 0], c = add(add([70, 33, s * 13] as V, n, -7.3), f, 5); return [pad(add(c, f, -15), add(c, f, 15), n, 14, 3, 'iron'), tube(add(c, n, -4), [74, 30, s * 4], 4)]; }).flat(), ...hw.flatMap(q => [rod(add(q, T, 6.6), add(q, T, -6.6), 1.6, 'iron'), rod(add(q, T, 6.4), k, 0.9), rod(add(q, T, -6.4), k, 0.9)]), rod(k, add(k, d, 5), 0.9), cable(add(k, d, 5), pu), ...far(pulley(pu)), ...tower(124, 0, lr(2, 48, u), [-1, 0, 0])];
    return { P: { ...P0, hw, g: neutral(T), ed: two(s => [-1, -0.4, s * lr(0.35, 0.62, u)]) }, G };
  } },
  deadlift: { cam: [44, 74], stand: 1, kg: s => [[...(mid(s.P.hw![0] as V, s.P.hw![1] as V)), 90]], at(u, e) {
    // la barra sube derecho sobre la mitad del pie; el tronco no se endereza hasta que pasa las rodillas
    const h = lr(22.8, 77.2, u), k = cl((h - 45) / 32.2), th = lr(57, -1.5, k * k * (3 - 2 * k) * 0.45 + k * 0.55), bx = lr(9.4, 13.6, ramp(u, 0.45, 0.85)), sx = lr(1.6, -13.6, ramp(u, 0.42, 0.95)), s = two(() => [lr(2, -1.4, ramp(u, 0.5, 1)), lr(-1.2, -1, u), 0]), f = plant(12, 10);
    const at = (p: V): Pose => pose({ ...f, p, r: [0, th, 0], c: [0, lr(2, 0, u), 0], h: [0, lr(-24, 0, ramp(u, 0.2, 1)), 0], s }), sh = shoulders(at([0, 0, 0]))[0], r = Math.sqrt(58.9 ** 2 - (27 - sh[2]) ** 2 - sx * sx), P0 = at([bx + sx - sh[0], h + r - sh[1], 0]), c: V = [bx, h, 0];
    return { P: { ...P0, hw: onBar(c, 27, e.tilt), g: prone(0), ed: two(q => [-0.6, 0.1, q * 0.8]) }, G: [theBar(c, e)] };
  } },
  cs_row: { cam: [-34, 66], at(u) {
    const b = prop(38, 74, two(() => [lr(4, -4, u), lr(0, -1, u), lr(0, -1.5, u)])), sh = shoulders(b.P), hw = two((s, i) => [lr(sh[i][0], sh[i][0] - 17, 0.4 * u + 0.6 * u * u), lr(sh[i][1] - 58.4, sh[i][1] - 15, u), s * lr(20, 27, u)] as V), T = two(s => nrm([1, 0, -s * lr(0.5, 0.15, u)])), a = add(b.pel, b.n, -11.6), S = add(a, b.u, 6), E = add(add(b.pel, b.n, -13), b.u, 52), f = two(s => tip([-49, 0.05, s * 17], 52, 4, s));
    return { P: { ...b.P, hw, g: T.map(t => [...t, 0]), ed: two(s => [-0.75, 0.9, s * 0.4]), fw: f.map(x => x.an), td: f.map(x => x.toe), b: f.map(x => x.bend), kd: two(s => [0.7, -0.7, s * 0.1]) }, G: [...hw.map((h, i) => db(h, T[i], 7)), pad(S, E, b.n, 27, 7), pad(add(add(b.pel, b.n, -10.5), b.u, -26), add(add(b.pel, b.n, -10.5), b.u, 3), b.n, 27, 7), tube(add(add(S, b.u, -24), b.n, -9.5), add(add(E, b.u, -8), b.n, -9.5), 5), tube(add(add(S, b.u, 26), b.n, -9), [30, 4, 0], 5.5), tube(add(add(S, b.u, -14), b.n, -10), [-6, 4, 0], 6), tube([-14, 2.8, 0], [38, 2.8, 0], 5.5), tube([34, 2.6, -23], [34, 2.6, 23], 5.2), tube([-12, 2.6, -14], [-12, 2.6, 14], 5.2)] };
  } },
  tbar_cs: { cam: [-34, 66], at(u) {
    // palanca con el eje atrás, bajo los pies: las manillas suben en arco por los lados del apoyo
    const b = prop(40, 84, two(() => [lr(4, -4, u), lr(0, -1, u), lr(0, -1.5, u)])), sh = shoulders(b.P), pv: V = [-62, 24, 0], R = Math.hypot(sh[0][0] - 2 - pv[0], sh[0][1] - 58 - pv[1]), a0 = Math.atan2(sh[0][1] - 58 - pv[1], sh[0][0] - 2 - pv[0]) * 57.2958, a = lr(a0, a0 + 22, u), k: V = [cos(a), sin(a), 0], n: V = [-sin(a), cos(a), 0], g0 = add(pv, k, R), hw = two(s => add(g0, [0, 0, 1], s * 20)), low = add(g0, n, -19), bow = add(add(pv, n, -19), k, R + 16), tail = add(add(bow, k, 34), n, -24), root = add(pv, n, -19);
    const G: Part[] = [pad(add(add(b.pel, b.n, -13), b.u, 12), add(add(b.pel, b.n, -13), b.u, 50), b.n, 24, 7), tube(add(add(b.pel, b.n, -22), b.u, 32), [40, 8, 34], 5), tube(add(add(b.pel, b.n, -22), b.u, 32), [40, 8, -34], 5), tube([-70, 2.8, -34], [46, 2.8, -34], 6), tube([-70, 2.8, 34], [46, 2.8, 34], 6), tube([42, 2.8, -34], [42, 2.8, 34], 6), box([-39, 14, 0], [40, 4, 52], 'iron', nrm([1, 0.02, 0]), [0, 1, 0]), tube([-52, 3, 0], [-52, 12, 0], 6), tube([-66, 2.8, -34], [-66, 2.8, 34], 6), disc(root, [0, 0, 1], 4.4, 20, 'iron'), ...two(s => tube([root[0], root[1] + 1, s * 13], [root[0], 3, s * 13], 5)), tube(root, bow, 6), tube(bow, tail, 6), tube(add(low, [0, 0, 1], -20), add(low, [0, 0, 1], 20), 4.4)];
    hw.forEach(h => { const l = add(h, n, -19); G.push(tube(l, add(h, n, -1), 3.4), rod(add(h, k, 6.8), add(h, k, -6.8), 1.7, 'iron')); }); const w = add(tail, nrm(sub(bow, tail)), 6); for (const s of [1, -1]) G.push(...horn(add(w, [0, 0, s], 4), [0, 0, s], 16.5));
    return { P: { ...b.P, hw, g: two(() => [...k, 0]), ed: two(s => [-0.75, 0.9, s * 0.35]), fw: two(s => [-39, 16 + ANKLE, s * 14]), td: two(s => flatFoot(10, s)), kd: two(s => dir(12, 0, s)) }, G };
  } },
  iso_row: { cam: [222, 72], at: u => lever(u, { pv: [48, 15, 0], from: [57, 84, 17], to: 31, grip: [0, 1, 0], arm: [33, 10, 0], seat: 46, lean: 7, out: 22, pole: [-1, 0.05, 0.55] }) },
  iso_low_row: { cam: [222, 72], at: u => lever(u, { pv: [66, 158, 0], from: [50, 74, 17], to: -24, grip: [0.35, 1, 0], arm: [-10, -52, 0], seat: 46, lean: 7, out: 20, pole: [-1, -0.3, 0.45] }) },
  hyperext: { cam: [-30, 70], hand: 'loose', at(u) {
    // el cojín sostiene los muslos y el rodillo los tobillos: el tronco dobla en la cadera
    const L: V = nrm([0.74, 0.67, 0]), F: V = [L[1], -L[0], 0], an: V = [-46, 26, 0], hip = add(an, L, 81.8), lean = lr(46, 126, u), P0 = pose({ p: hip, r: [0, lr(46, 118, u), 0], c: [0, lr(-2, 16, u), 0], h: [0, lr(-4, 6, u), 0], fw: two(s => [an[0], an[1], s * 11]), td: two(s => { const p = nrm(add(mul(F, 1), L, -0.12)); return [p[0], p[1], s * 0.1]; }), kd: two(() => F), s: two(() => [4, 0, -2]) }); void lean; const t = trunk(P0), T = add(hip, L, -5), n: V = mul(F, -1), hw = two((s) => on(t.nk, t.C, 15.5, -13, -s * 7)), Y = two(s => nrm(add(mul(t.C.z, -s), t.C.u, 0.55)));
    return { P: { ...P0, hw, ho: two((s, i) => [...Y[i], ...t.C.f]), ed: two(s => add(add(mul(t.C.z, s * 0.9), t.C.u, -0.9), t.C.f, 0.25)) }, G: [pad(add(add(T, F, 8.6), L, -27), add(add(T, F, 8.6), L, -1), n, 34, 8), tube(add(add(T, F, 17), L, -14), [T[0] - 6, 6, 0], 6.5), tube([an[0] - 8, 2.8, 0], [T[0] + 12, 2.8, 0], 6), tube([an[0] - 6, 2.6, -26], [an[0] - 6, 2.6, 26], 5.4), tube([T[0] + 8, 2.6, -26], [T[0] + 8, 2.6, 26], 5.4), ...two(s => roller(add(add([an[0], an[1], s * 12] as V, F, -14.6), L, 7), 8, 5)), rod(add(add([an[0], an[1], -22] as V, F, -14.6), L, 7), add(add([an[0], an[1], 22] as V, F, -14.6), L, 7), 1.5), tube(add(add(an, F, -14.6), L, 7), [an[0] - 5, 4, 0], 5), box(add(an, L, -9.2), [30, 2.4, 42], 'iron', F, L), tube(add(an, L, -10), [an[0] - 5, 5, 0], 5)] };
  } },
  dead_hang: { cam: [150, 80], skip: ['quieto'], at(u) {
    // de colgar suelto a colgar firme: los hombros bajan y se alejan de las orejas
    const g = 27, P = hang(g, () => ({ r: [0, -2, 0], c: [0, lr(0, -3, u), 0], h: [0, lr(4, -2, u), 0], s: two(() => [lr(0.5, -0.5, u), lr(6.4, 2.6, u), -1.5]), g: prone(0), ed: two(s => [0.3, -0.6, s]) }), -58.4, P => two((s, i) => leg(trunk(P).hip[i], lr(4, 7, u), lr(8, 12, u), s, 2, 28))); return { P, G: frame(0, 60) };
  } },
  chinup: { cam: [146, 80], at(u) {
    // palmas hacia ti, manos al ancho de los hombros: los codos bajan por delante
    const g = 19, lean = lr(-3, -16, ramp(u, 0.05, 0.95)), P = hang(g, () => ({ r: [0, lean, 0], c: [0, lr(-1, -4, u), 0], h: [0, lr(-2, -6, u), 0], s: two(() => [lr(0, -1.5, u), lr(5, -2, u), lr(-1.5, -1, u)]), g: supine(lr(0, -4, u)), ed: two(s => [lr(0.7, 0.35, u), -1, s * lr(0.35, 0.3, u)]) }), lr(Math.sqrt(58.2 ** 2 - (g - 16.8) ** 2), 11, u), P => two((s, i) => leg(trunk(P).hip[i], lr(6, 14, u), lr(38, 54, u), s, 3, 28))); return { P, G: frame() };
  } },
  assisted_pullup: { cam: [150, 80], at(u) {
    // las rodillas van en la plataforma, que empuja hacia arriba y sube contigo
    const g = 31, lean = lr(-3, -19, ramp(u, 0.05, 0.95)), P = hang(g, () => ({ r: [0, lean, 0], c: [0, lr(-1, -4, u), 0], h: [0, lr(-2, -4, u), 0], s: two(() => [lr(0, -2.5, u), lr(5, -2.5, u), lr(-1.5, -1.5, u)]), g: prone(lr(0, 6, u)), ed: two(s => [lr(0.25, -0.35, u), -1, s * lr(0.5, 0.42, u)]) }), lr(Math.sqrt(58.2 ** 2 - (g - 16.8) ** 2), 9.5, u), P => two((s, i) => leg(trunk(P).hip[i], lr(4, 8, u), lr(88, 92, u), s, 2, 30))), h = trunk(P).hip[0], y = P.fw![0]![1] - 6.4, kx = h[0] + 42 * sin(lr(4, 8, u)), y0 = 62;
    return { P, G: [...frame(0, 62), pad([kx - 40, y, 0], [kx + 9, y, 0], [0, 1, 0], 38, 7), tube([kx - 16, y - 8, 0], [kx - 44, y - 13, 0], 5.4), tube([kx - 44, y - 13, 0], [-74, y0 + 8 + (y - 74) * 0.98, 0], 5.4), ...far([tube([-80, 0, 0], [-80, 214, 0], 8), tube([-80, 211, -30], [-80, 211, 30], 7), tube([-104, 2.8, 0], [34, 2.8, 0], 6), tube([-80, 2.8, -66], [-80, 2.8, 66], 6), ...stack(-96, 0, lr(44, 2, u), [1, 0, 0], 6, 200)]), box([-74, y0 + 8 + (y - 74) * 0.98, 0], [8, 16, 14], 'iron')] };
  } },
  latpull_rev: { cam: [216, 74], at(u) {
    const P = pulldown(u, [-9, -22], { x: 0, y: 50 }), t = trunk(P), pu: V = [21, 212, 0], end = on(t.nk, t.C, 13.6, -11), c: V = [lr(20.5, end[0], ramp(u, 0, 0.9)), lr(shoulders(P)[0][1] + 48, end[1], u), 0], h = two(s => [c[0], c[1], s * 18] as V);
    return { P: { ...P, hw: h, g: supine(lr(0, -6, u)), ed: two(s => [lr(0.6, -0.1, u), -1, s * lr(0.35, 0.3, u)]) }, G: [...latBar(c, pu), ...latSeat(0), ...far([...pulley(pu, [0, 0, 1], [0, 1, 0]), tube([pu[0] - 6, 222, 0], [66, 222, 0], 7)]), ...tower(60, 0, lr(2, 58, u), [-1, 0, 0], 220)] };
  } },
  straight_pull: { cam: [38, 76], stand: 1, at(u) {
    // los codos no cambian: solo giran los hombros
    const pu: V = [78, 198, 0], P = stand({ st: 14, at: 3, d: 80.4 }, q => { const b: Pose = { ...q, r: [0, lr(24, 14, u), 0], c: [0, lr(8, 2, u), 0], h: [0, lr(-22, -10, u), 0], s: two(() => [lr(2, -1.5, u), lr(4.5, -2, u), lr(-0.5, 0, u)]) }, sh = shoulders(b), a = lr(36, -76, u), d: V = [cos(a), sin(a), 0]; return { ...b, hw: sh.map((q0, i) => add([q0[0], q0[1], (i ? -1 : 1) * 19], d, 56.6)), g: prone(lr(-6, 4, u)), ed: two(s => add(mul([-d[1], d[0], 0], -0.35), [0, 0, 1], s)) }; }), h = P.hw as V[];
    return { P, G: [...shortBar(add(h[0], [0, 0, 1], 8), add(h[1], [0, 0, 1], -8), pu), ...far(pulley(pu)), ...tower(90, 0, lr(2, 60, u), [-1, 0, 0])] };
  } },
  tbar: { cam: [36, 72], stand: 1, kg: s => [[...(mid(s.P.hw![0] as V, s.P.hw![1] as V)), 40]], at(u) {
    // un extremo de la barra queda fijo en el piso y el otro sube en arco entre las piernas
    const pv: V = [-112, 6, 0]; let a = 0, G0: V = [0, 0, 0], k: V = [1, 0, 0]; const P = stand({ st: 19, out: 14, d: 75 }, q => { const b: Pose = { ...q, r: [0, 50, 0], c: [0, lr(4, -2, u), 0], h: [0, -24, 0], s: two(() => [lr(4, -4, u), lr(0, -1, u), lr(0, -1.4, u)]) }, t = trunk(b), sh = mid(...(shoulders(b) as [V, V])), low: V = [sh[0] + 1, sh[1] - 57.4, 0], end = on(t.nk, t.C, 16.4, -30), R = Math.hypot(low[0] - pv[0], low[1] - pv[1]), a0 = Math.atan2(low[1] - pv[1], low[0] - pv[0]) * 57.2958, a1 = Math.atan2(end[1] - pv[1], end[0] - pv[0]) * 57.2958; a = lr(a0, a1, u); k = [cos(a), sin(a), 0]; G0 = add(pv, k, R); return { ...b, hw: two(s => [G0[0], G0[1], s * 7.5]), g: neutral(k, 0), ed: two(s => [-0.85, 0.7, s * lr(0.4, 0.62, u)]) }; }, () => [[...G0, 40]]), n: V = [-k[1], k[0], 0], h = P.hw as V[], ax = (d: number): V => add(add(pv, k, d), n, -3.6), R = len3(sub(G0, pv));
    return { P, G: [rod(ax(0), ax(R + 30), 1.5), rod(ax(R + 30), ax(R + 66), 2.5), plate(ax(R + 38), k, 16, 5), plate(ax(R + 44), k, 16, 5, 'plate2'), disc(ax(R + 30), k, 3.6, 2.2, 'steel'), ...h.map(q => rod(add(q, k, 6.8), add(q, k, -6.8), 1.6, 'iron')), ...h.flatMap(q => [rod(add(q, k, 6.4), add(ax(R + 6.4), n, -2.6), 0.9), rod(add(q, k, -6.4), add(ax(R - 6.4), n, -2.6), 0.9)]), disc([pv[0], 5, 0], [0, 0, 1], 4.6, 7, 'iron'), box([pv[0] - 1, 1.4, 0], [26, 2.8, 26], 'iron')] };
  } },
  db_row2: { cam: [-34, 70], stand: 1, kg: s => s.P.hw!.map(h => [...(h as V), 18]), at(u) {
    const P = stand({ st: 13, out: 10, d: 77 }, q => { const b: Pose = { ...q, r: [0, 52, 0], c: [0, lr(4, -1, u), 0], h: [0, -26, 0], s: two(() => [lr(3.5, -4, u), lr(0, -1, u), lr(0, -1.2, u)]) }, sh = shoulders(b); return { ...b, hw: two((s, i) => [lr(sh[i][0] + 6, sh[i][0] - 23, 0.45 * u + 0.55 * u * u), lr(sh[i][1] - 57.6, sh[i][1] - 21, u), s * lr(21, 24.5, u)]), g: two(s => [...nrm([1, 0, -s * lr(0.35, 0.1, u)]), 0]), ed: two(s => [-0.85, 0.85, s * lr(0.35, 0.3, u)]) }; }, q => q.hw!.map(h => [...(h as V), 18])); return { P, G: P.hw!.map((h, i) => db(h as V, P.g![i]!.slice(0, 3) as V, 7)) };
  } },
  rack_pull: { cam: [44, 74], stand: 1, kg: s => [[...(mid(s.P.hw![0] as V, s.P.hw![1] as V)), 110]], at(u, e) {
    // la barra parte apoyada en los topes, a la altura de las rodillas
    const h = lr(53, 77.2, u), th = lr(43, -1.5, u * u * (3 - 2 * u) * 0.35 + u * 0.65), bx = lr(12.6, 13.6, u), sx = lr(1.2, -13.6, ramp(u, 0, 0.95)), s = two(() => [lr(1.4, -1.4, u), lr(-1.2, -1, u), 0]), f = plant(12, 10);
    const at = (p: V): Pose => pose({ ...f, p, r: [0, th, 0], c: [0, lr(2, 0, u), 0], h: [0, lr(-20, 0, u), 0], s }), sh = shoulders(at([0, 0, 0]))[0], r = Math.sqrt(58.9 ** 2 - (27 - sh[2]) ** 2 - sx * sx), P0 = at([bx + sx - sh[0], h + r - sh[1], 0]), c: V = [bx, h, 0];
    return { P: { ...P0, hw: onBar(c, 27, e.tilt), g: prone(0), ed: two(q => [-0.6, 0.1, q * 0.8]) }, G: [theBar(c, e), ...two(q => [tube([-26, 49.2, q * 42], [44, 49.2, q * 42], 4.6), tube([-26, 0, q * 42], [-26, 118, q * 42], 6), tube([44, 0, q * 42], [44, 118, q * 42], 6), tube([-34, 2.8, q * 42], [52, 2.8, q * 42], 6)]).flat(), tube([-26, 115, -42], [-26, 115, 42], 5)] };
  } },
  inverted_row: { cam: [32, 72], at(u, e) {
    // cuerpo recto como una tabla: gira sobre los talones
    const A: V = [84, 10.4, 0], B: V = [-19, 88, 0], g = 31, at = (b: number): Pose => { const d: V = [-cos(b), sin(b), 0]; return pose({ p: add(A, d, 81.7), r: [0, b - 90, 0], c: [0, lr(1, -3, u), 0], h: [0, lr(6, 2, u), 0], s: two(() => [lr(3, -4, u), lr(0, -1, u), lr(0, -1.5, u)]), fw: two(s => [A[0], A[1], s * 8]), td: two(s => nrm([sin(b) + 0.25, cos(b), s * 0.12])), kd: two(() => [sin(b), cos(b), 0]) }); };
    const b = solve(q => { const h = shoulders(at(q))[0]; return Math.hypot(h[0] - B[0], h[1] - B[1], h[2] - g) - lr(57.4, 22, u); }, 4, 38), P = at(b); return { P: { ...P, hw: onBar(B, g, e.tilt), g: prone(lr(0, 8, u)), ed: two(s => [-0.35, -0.8, s * 0.5]) }, G: [bar(B, 'bb'), ...two(s => [tube([B[0] + 6, 0, s * 47], [B[0] + 6, 150, s * 47], 6), box([B[0] + 0.5, B[1] - 3, s * 47], [9, 3, 5], 'iron'), tube([B[0] - 34, 2.8, s * 47], [B[0] + 40, 2.8, s * 47], 6)]).flat(), tube([B[0] + 6, 147, -47], [B[0] + 6, 147, 47], 5)] };
  } },
  superman: { cam: [16, 70], hand: 'loose', mat: 2, at(u) {
    // se levantan a la vez pecho, brazos y piernas; la cara sigue mirando al piso
    const P0 = pose({ p: [0, lr(13.4, 11.9, u), 0], r: [0, lr(91, 86, u), 0], c: [0, lr(-1, -19, u), 0], h: [0, lr(-6, -2, u), 0], s: two(() => [lr(1, 0, u), 6, -3]) }), t = trunk(P0), l = two((s, i) => { const a = lr(0, 14, u), h = t.hip[i], k = add(h, [-cos(a), sin(a) + lr(-0.05, 0, u), s * 0.05], 42), an = add(k, nrm([-cos(a + 2), sin(a + 2) + lr(-0.03, 0, u), s * 0.05]), 39.8); return { an, kd: [0, -1, 0] as V, toe: nrm([-1, lr(-0.12, 0.05, u), s * 0.04]) }; }), sh = t.sh, d = nrm(add(mul(t.C.u, 1), t.C.f, lr(0.1, 0.02, u)));
    return { P: { ...P0, ...legs(l), hw: two((s, i) => { const h = add(sh[i], d, 55.5); return [h[0], Math.max(7.4, h[1]), s * 21]; }), ho: two(s => [...nrm([1, lr(0, 0.12, u), s * -0.05]), 0, lr(0.2, 0.2, u), s]), ed: two(s => [0, 0.4, s]) }, G: [box([4, -1, 0], [214, 2, 66], 'pad')] };
  } },
};
const len3 = (a: V) => Math.hypot(a[0], a[1], a[2]);
void balance; void cross; void db; void elbow; void fist; void handle; void HIP; void hipY; void solve; void stack; void toward; void reclined;
