/* Brazos: curls, extensiones de tríceps y muñeca. En casi todos el codo se queda quieto y solo gira el antebrazo. */
import { add, balance, bar, bench, box, cable, cos, cross, db, dir, disc, elbow, EZ_OFF, EZ_TILT, far, fist, flatFoot, handle, hipY, lr, mid, mul, neutral, nrm, on, onBar, pad, plant, pose, prone, pulley, ramp, rod, rope, shortBar, shoulders, sin, split, stand, sub, supine, theBar, tip, toward, tower, trunk, tube, two, type Env, type Part, type Pose, type Rig, type V } from './base';
import { prop } from './espalda';
import { lying, rack, reclined } from './pecho';

/** Antebrazo a `a` grados desde abajo: 0 = estirado hacia el piso, 90 = al frente, 150 = arriba. */
const fore = (a: number, z = 0): V => [sin(a), -cos(a), z];
/** De pie con los codos quietos al costado: `up` = cuánto se adelanta el brazo, `z` = apertura de las manos respecto del codo. */
function curl(o: { a: number[]; up: number; out: number; z: number; g: (i: number, a: number) => number[]; lean?: number; kg?: number; st?: number; at?: number }): { P: Pose; el: V[] } {
  let el: V[] = []; const P = stand({ st: o.st ?? 12, at: o.at ?? 5 }, q => { const b: Pose = { ...q, r: [0, o.lean ?? 1, 0], c: [0, 1, 0], h: [0, 1, 0], s: two(() => [-0.5, -0.4, 0]) }, sh = shoulders(b); el = two((s, i) => elbow(sh[i], s, o.up, o.out)); const hw = two((s, i) => fist(el[i], fore(o.a[i], s * o.z))); return { ...b, hw, g: two((s, i) => o.g(i, o.a[i])), ed: toward(sh, el, hw) }; }, q => q.hw!.map(h => [...(h as V), o.kg ?? 10])); return { P, el };
}
/** Tríceps en polea alta: codos pegados, un poco inclinado hacia adelante. */
function push(u: number, z: number, g: (a: number) => number[][], out = 5, top = 118, end = 9): { P: Pose; a: number } {
  const a = lr(top, end, u), P = stand({ st: 14, at: 6 }, q => { const b: Pose = { ...q, r: [0, 8, 0], c: [0, 7, 0], h: [0, -6, 0], s: two(() => [1.5, -1.6, 0]) }, sh = shoulders(b), el = two((s, i) => elbow(sh[i], s, 13, out)); const hw = two((s, i) => add(el[i], nrm(fore(a, s * z)), lr(30.8, 30, u))); return { ...b, hw, g: g(a), ed: toward(sh, el, hw) }; }); return { P, a };
}
const HIGH: V = [35, 194, 0], highTower = (lift: number): Part[] => [...far(pulley(HIGH)), far([tube([46, 203, 0], [58, 203, 0], 6)])[0], ...tower(60, 0, lift, [-1, 0, 0])];
/** Barra Z tomada por la parte inclinada: `e` = hacia dónde quiebra. */
const ezHands = (c: V, e: V, tilt = 0): V[] => two(s => add(add(c, e, EZ_OFF), [0, Math.sin(tilt), Math.cos(tilt)], s * 18)), ezGrip = (e: V, k: number, w = 0) => two(s => [...nrm([k * e[0] * EZ_TILT, k * e[1] * EZ_TILT, k * s]), w]);

export const BRAZOS: Record<string, Rig> = {
  bb_curl: { cam: [46, 78], stand: 1, kg: s => [[...(mid(s.P.hw![0] as V, s.P.hw![1] as V)), 28]], at(u, e) { const q = curl({ a: two(() => lr(19, 138, u)), up: lr(2, 9, u), out: 6, z: 0, g: i => [0, 0, i ? -1 : 1, lr(4, -14, u)], lean: lr(1, -2, u), kg: 14 }), c = mid(q.P.hw![0] as V, q.P.hw![1] as V), g = Math.abs((q.P.hw![0] as V)[2]); q.P.hw = two(s => [c[0], c[1] + s * g * Math.sin(e.tilt), s * g]); return { P: q.P, G: [theBar(c, e, 'bbl')] }; } },
  db_curl: { cam: [44, 78], stand: 1, kg: s => s.P.hw!.map(h => [...(h as V), 12]), at(u) {
    const k = [u < 1 ? u : u < 2 ? 2 - u : 0, u < 2 ? 0 : u < 3 ? u - 2 : 4 - u], T = (i: number, a: number): V => { const s = i ? -1 : 1, t = Math.min(1, k[i] / 0.92); return nrm([cos(a) * (1 - t) + 0.12 * t, sin(a) * (1 - t) + 0.1 * t, s * (0.02 + t)]); }, q = curl({ a: k.map(x => lr(4, 136, x)), up: 3, out: 11, z: 0.16, g: (i, a) => [...T(i, a), 0], kg: 12 }); return { P: q.P, G: q.P.hw!.map((h, i) => db(h as V, q.P.g![i]!.slice(0, 3) as V)) };
  } },
  hammer: { cam: [40, 78], stand: 1, kg: s => s.P.hw!.map(h => [...(h as V), 12]), at(u) { const q = curl({ a: two(() => lr(4, 132, u)), up: lr(2, 6, u), out: 9, z: 0.08, g: (_, a) => [cos(a), sin(a), 0, 0], lean: lr(1, -1, u), kg: 12 }); return { P: q.P, G: q.P.hw!.map((h, i) => db(h as V, q.P.g![i]!.slice(0, 3) as V)) }; } },
  incline_curl: { cam: [38, 74], at(u) {
    // el brazo cuelga detrás del tronco y ahí se queda: el bíceps parte estirado
    const b = reclined(52, { c: [0, -4, 0], h: [0, 3, 0], s: two(() => [-1.5, 0.5, 0]) }), sh = shoulders(b.P), el = two((s, i) => elbow(sh[i], s, lr(-4, 5, u), 13)), a = lr(5, 141, u), t = ramp(u, 0, 0.35), hw = two((s, i) => fist(el[i], fore(a, s * (0.12 + 0.3 * sin(Math.min(180, a * 1.4)))))), T = two(s => nrm([lr(0.42, 0.1, t) * cos(a), lr(0.42, 0.1, t) * sin(a), s]));
    return { P: { ...b.P, hw, g: T.map(x => [...x, 0]), ed: toward(sh, el, hw) }, G: [...hw.map((h, i) => db(h, T[i])), ...b.G] };
  } },
  preacher: { cam: [42, 70], at(u, e) {
    // brazo entero apoyado en el atril: solo gira el antebrazo
    const sl = 47, P0 = pose({ p: [0, 52.5, 0], r: [0, 9, 0], c: [0, 9, 0], h: [0, 6, 0], ...plant(20, 16, 30), kd: two(s => [1, 1, s * 0.4]), s: two(() => [6, 1.5, -1.5]) }), sh = shoulders(P0), d: V = [cos(sl), -sin(sl), 0], n: V = [sin(sl), cos(sl), 0], el = sh.map((q, i) => add(add(q, d, 28.8), [0, 0, 1], (i ? 1 : -1) * 1.6)), a = lr(66, 176, u), f = fore(a), E: V = [cos(a), sin(a), 0], c0 = mid(fist(el[0], f), fist(el[1], f)), c = add(c0, E, -EZ_OFF), S = add(add(mid(sh[0], sh[1]), n, -5.6), d, 5);
    const hw = ezHands(c, E, e.tilt); return { P: { ...P0, hw, g: ezGrip(E, 1), ed: toward(sh, el, hw) }, G: [theBar(c, e, 'ez', E), pad(add(S, d, -4), add(S, d, 33), n, 58, 7), tube(add(add(S, d, 16), n, -9), [S[0] + 14, 4, 0], 6.5), pad([-14, 43, 0], [14, 43, 0], [0, 1, 0], 34, 7), tube([0, 36, 0], [0, 4, 0], 6.5), tube([-20, 2.8, 0], [S[0] + 26, 2.8, 0], 6), tube([-16, 2.6, -22], [-16, 2.6, 22], 5.2), tube([S[0] + 22, 2.6, -24], [S[0] + 22, 2.6, 24], 5.2)] };
  } },
  cable_curl: { cam: [40, 78], stand: 1, at(u) { const pu: V = [62, 13, 0], q = curl({ a: two(() => lr(24, 134, u)), up: lr(3, 9, u), out: 6, z: -0.12, g: i => [0, 0, i ? -1 : 1, lr(4, -10, u)], lean: -2, st: 13, at: 3 }), h = q.P.hw as V[], T: V = [0, 0, 1]; return { P: q.P, G: [...shortBar(add(h[0], T, 9), add(h[1], T, -9), pu), ...far(pulley(pu)), ...tower(74, 0, lr(2, 46, u), [-1, 0, 0])] }; } },
  cable_curl1: { cam: [40, 78], stand: 1, at(u) {
    const pu: V = [62, 13, 24], q = curl({ a: [lr(18, 136, u), 4], up: 4, out: 7, z: 0.04, g: (i, a) => (i ? [cos(a), sin(a), 0, 0] : [0.05, 0.1, 1, lr(4, -8, u)]), lean: -2, st: 13, at: 3 }); q.P.hw = [q.P.hw![0], null]; q.P.a = [q.P.a[0], [1.5, -57.6, 7, 20]]; q.P.g = [q.P.g![0], null]; q.P.ed = [q.P.ed![0], [-1, 0, 0.2]];
    return { P: q.P, G: [...handle(q.P.hw![0] as V, q.P.g![0]!.slice(0, 3) as V, pu), ...far(pulley(pu)), ...tower(74, 24, lr(2, 48, u), [-1, 0, 0])] };
  }, hand: ['grip', 'loose'] },
  pushdown: { cam: [40, 78], stand: 1, at(u) { const q = push(u, -0.16, () => prone(lr(10, 2, u))), h = q.P.hw as V[]; return { P: q.P, G: [...shortBar(add(h[0], [0, 0, 1], 9), add(h[1], [0, 0, 1], -9), HIGH), ...highTower(lr(2, 52, u))] }; } },
  rev_pushdown: { cam: [40, 78], stand: 1, at(u) { const q = push(u, -0.12, () => supine(lr(-6, 0, u))), h = q.P.hw as V[]; return { P: q.P, G: [...shortBar(add(h[0], [0, 0, 1], 9), add(h[1], [0, 0, 1], -9), HIGH), ...highTower(lr(2, 52, u))] }; } },
  rope_pushdown: { cam: [40, 78], stand: 1, at(u) {
    const o = ramp(u, 0.35, 1), q = push(u, lr(-0.44, 0.02, o), a => two(s => [...nrm([cos(a + 24), sin(a + 24), -s * lr(0.05, 0.3, o)]), 0]), lr(4, 7, o), 118, 8), h = q.P.hw as V[], T = q.P.g!.map(g => g!.slice(0, 3) as V), m = mid(add(h[0], T[0], 5.5), add(h[1], T[1], 5.5)), w = Math.abs(add(h[0], T[0], 5.5)[2]), knot = add(m, nrm(sub(HIGH, m)), Math.sqrt(Math.max(25, 25 * 25 - w * w)));
    return { P: q.P, G: [...rope(h, T, HIGH, knot), ...highTower(lr(2, 50, u))] };
  } },
  skull: { cam: [48, 62], at(u, e) {
    // el brazo queda quieto, un poco inclinado hacia atrás; la barra baja justo detrás de la frente
    const P0 = lying({ s: two(() => [1, 1, -2]) }), sh = shoulders(P0), t = lr(14, 21, u), el = sh.map((q, i) => add(q, [-sin(t), cos(t), (i ? -1 : 1) * 0.02], 29)), a = lr(t + 4, 128, u), f: V = [-sin(a), cos(a), 0], E: V = [cos(a), sin(a), 0], c = add(mid(fist(el[0], f), fist(el[1], f)), E, -EZ_OFF);
    const hw = ezHands(c, E, e.tilt); return { P: { ...P0, hw, g: ezGrip(E, -1, lr(8, 14, u)), ed: toward(sh, el, hw, [1, 0, 0]) }, G: [theBar(c, e, 'ez', E), ...bench(-66, 8)] };
  } },
  overhead_ext: { cam: [36, 78], hand: 'open', stand: 1, kg: s => [[...(mid(s.P.hw![0] as V, s.P.hw![1] as V)), 14]], at(u) {
    // las palmas sostienen la cabeza de arriba de la mancuerna, que cuelga detrás de la nuca
    let G: Part[] = []; const P = stand({ st: 13 }, q => {
      const b: Pose = { ...q, r: [0, -1, 0], c: [0, lr(-3, 0, u), 0], h: [0, lr(6, 2, u), 0], s: two(() => [0, 5, -2.5]) }, sh = shoulders(b), el = two((s, i) => add(sh[i], nrm([lr(0.24, 0.1, u), 1, s * lr(0.14, 0, u)]), 29)), f = fore(lr(286, 183, u)), ax: V = nrm([lr(0.4, 0.04, u), 1, 0]), w: V = [-ax[1], ax[0], 0];
      const Y = two(s => nrm(add(mul(w, 0.8), [0, 0, 1], -s * 0.6))), hw = two((s, i) => { const wz = 9.6 - Math.abs(el[i][2]), r = Math.sqrt(24.2 ** 2 - wz * wz), wr = add(add(el[i], f, r), [0, 0, 1], s * wz); return add(add(wr, Y[i], 6.77), ax, 1.88); }), c = mid(hw[0], hw[1]); G = [db(add(c, ax, -4.4), ax, 7.4)];
      return { ...b, hw, ho: Y.map(y => [...y, ...mul(ax, -1)]), ed: toward(sh, el, hw, [1, 0, 0]) };
    }, q => [[...(mid(q.hw![0] as V, q.hw![1] as V)), 14]]); return { P, G };
  } },
  wrist_ext: { cam: [40, 62], at(u) {
    // antebrazos quietos sobre los muslos: solo se mueve la muñeca
    const P0 = pose({ p: [0, 52.6, 0], r: [0, 22, 0], c: [0, 22, 0], h: [0, -8, 0], ...plant(15, 8, 40), kd: two(s => [1, 1, s * 0.15]), s: two(() => [3, -1, 0]) }), sh = shoulders(P0), w = lr(-50, 48, u), f = nrm([0.985, -0.17, 0]), wr = two(s => [49.5, 60.8, s * 15] as V), z0 = nrm(cross(f, [0, 0, -1])), Y = add(mul(f, cos(w)), z0, sin(w)), Z = add(mul(z0, cos(w)), f, -sin(w)), hw = wr.map(q => add(add(q, Y, 6.77), Z, -1.88)), c = mid(hw[0], hw[1]);
    return { P: { ...P0, hw, ho: two(() => [...Y, ...Z]), ed: two((s, i) => { const k = sub(add(wr[i], f, -24.2), sh[i]); return [k[0], k[1], k[2] + s * 0.5]; }) }, G: [bar(c, 'bbl'), pad([-16, 43, 0], [20, 43, 0], [0, 1, 0], 34, 7), tube([2, 36, 0], [2, 4, 0], 6.5), tube([-16, 2.6, 0], [20, 2.6, 0], 5.4), tube([-14, 2.6, -20], [-14, 2.6, 20], 5.2), tube([18, 2.6, -12], [18, 2.6, 12], 5.2)] };
  } },
  wrist_curl: { cam: [40, 62], at(u) {
    // palmas hacia arriba y antebrazos sobre los muslos
    const P0 = pose({ p: [0, 52.6, 0], r: [0, 22, 0], c: [0, 22, 0], h: [0, -8, 0], ...plant(15, 8, 40), kd: two(s => [1, 1, s * 0.15]), s: two(() => [3, -1, 0]) }), sh = shoulders(P0), w = lr(-42, 46, u), f = nrm([0.985, -0.17, 0]), k = nrm(cross(f, [0, 0, -1])), Y = add(mul(f, cos(w)), k, sin(w)), Z = add(mul(k, -cos(w)), f, sin(w)), wr = two(s => [49.5, 61.6, s * 14] as V), hw = wr.map(q => add(add(q, Y, 6.77), Z, -1.88)), c = mid(hw[0], hw[1]);
    return { P: { ...P0, hw, ho: two(() => [...Y, ...Z]), ed: two((s, i) => { const q = sub(add(wr[i], f, -24.2), sh[i]); return [q[0], q[1], q[2] + s * 0.5]; }) }, G: [bar(c, 'bbl'), pad([-16, 43, 0], [20, 43, 0], [0, 1, 0], 34, 7), tube([2, 36, 0], [2, 4, 0], 6.5), tube([-16, 2.6, 0], [20, 2.6, 0], 5.4), tube([-14, 2.6, -20], [-14, 2.6, 20], 5.2), tube([18, 2.6, -12], [18, 2.6, 12], 5.2)] };
  } },
  rev_curl: { cam: [46, 78], stand: 1, kg: s => [[...(mid(s.P.hw![0] as V, s.P.hw![1] as V)), 18]], at(u, e) { const q = curl({ a: two(() => lr(19, 124, u)), up: lr(2, 8, u), out: 7, z: 0, g: i => [0, 0, i ? 1 : -1, lr(4, 8, u)], lean: lr(1, -2, u), kg: 9 }), c = mid(q.P.hw![0] as V, q.P.hw![1] as V), g = Math.abs((q.P.hw![0] as V)[2]); q.P.hw = two(s => [c[0], c[1] + s * g * Math.sin(e.tilt), s * g]); return { P: q.P, G: [theBar(c, e, 'bbl')] }; } },
  ez_curl: { cam: [44, 78], stand: 1, kg: s => [[...(mid(s.P.hw![0] as V, s.P.hw![1] as V)), 24]], at(u, e) { const a = lr(19, 137, u), E: V = [cos(a), sin(a), 0], q = curl({ a: two(() => a), up: lr(2, 9, u), out: 5, z: 0, g: i => ezGrip(E, 1)[i], lean: lr(1, -2, u), kg: 12 }), c = add(mid(q.P.hw![0] as V, q.P.hw![1] as V), E, -EZ_OFF); q.P.hw = ezHands(c, E, e.tilt); q.P.ed = toward(shoulders(q.P), q.el, q.P.hw as V[]); return { P: q.P, G: [theBar(c, e, 'ez', E)] }; } },
  rope_hammer: { cam: [40, 78], stand: 1, at(u) {
    const pu: V = [62, 13, 0], q = curl({ a: two(() => lr(24, 132, u)), up: lr(3, 8, u), out: 6, z: -0.24, g: (_, a) => [cos(a), sin(a), 0, 0], lean: -2, st: 13, at: 3 }), h = q.P.hw as V[], T = q.P.g!.map(g => mul(g!.slice(0, 3) as V, -1)), m = mid(add(h[0], T[0], 5.5), add(h[1], T[1], 5.5)), w = Math.abs(add(h[0], T[0], 5.5)[2]), knot = add(m, nrm(sub(pu, m)), Math.sqrt(Math.max(36, 24 * 24 - w * w)));
    return { P: q.P, G: [...rope(h, T, pu, knot), ...far(pulley(pu)), ...tower(74, 0, lr(2, 46, u), [-1, 0, 0])] };
  } },
  bayesian_curl: { cam: [36, 78], stand: 1, hand: ['grip', 'loose'], at(u) {
    // de espalda a la polea: el codo queda detrás del cuerpo y no se mueve
    const pu: V = [-62, 13, 26]; let el: V = [0, 0, 0]; const P = stand({ st: 12, at: 6 }, q => { const b: Pose = { ...q, r: [0, 5, 0], c: [0, 3, 0], h: [0, -4, 0], s: [[-2, 0, 0], [0, 0, 0]] }, sh = shoulders(b); el = elbow(sh[0], 1, lr(-27, -20, u), 9); const a = lr(-20, 112, u), hw = fist(el, fore(a, 0.05)); return { ...b, hw: [hw, null], g: [[cos(a) * lr(0.2, 0.05, u), sin(a) * lr(0.2, 0.05, u), 1, 0], null], a: [[2, -56, 6, 20], [2, -57, 7, 20]], ed: [toward(sh, [el, el], [hw, hw])[0], [-1, 0, -0.2]] }; });
    return { P, G: [...handle(P.hw![0] as V, P.g![0]!.slice(0, 3) as V, pu), ...far(pulley(pu, [0, 0, 1], [-1, 0, 0])), ...tower(-74, 26, lr(2, 50, u), [1, 0, 0])] };
  } },
  conc_curl: { cam: [34, 74], hand: ['grip', 'open'], at(u) {
    // el codo se apoya en la cara interna del muslo
    const P0 = pose({ p: [0, 52.6, 0], r: [0, 33, 0], c: [-6, 22, 5], h: [0, -6, 0], ...plant(33, 26, 32), kd: two(s => [1, 1, s * 0.75]), s: [[3, -2, 0], [2, 0, 0]] }), sh = shoulders(P0), el = add(sh[0], nrm([0.05, -1, -0.17]), 29), a = lr(6, 132, u), k = ramp(u, 0.05, 0.7), hw = add(el, nrm([sin(a), -cos(a), lr(-0.1, -0.26, u)]), 30.8), T = nrm([lr(1, 0.06, k) * cos(a), lr(1, 0.06, k) * sin(a), lr(0.1, 1, k)]);
    return { P: { ...P0, hw: [hw, [35, 63, -30]], g: [[...T, 0], null], ho: [null, [0.85, -0.2, 0.5, 0.2, 1, 0]], ed: [toward(sh, [el, el], [hw, hw])[0], [-0.3, 0.2, -1]] }, G: [db(hw, T), pad([-16, 43, 0], [18, 43, 0], [0, 1, 0], 34, 7), tube([2, 36, 0], [2, 4, 0], 6.5), tube([-16, 2.6, 0], [18, 2.6, 0], 5.4), tube([-14, 2.6, -20], [-14, 2.6, 20], 5.2), tube([16, 2.6, -12], [16, 2.6, 12], 5.2)] };
  } },
  spider_curl: { cam: [-28, 70], at(u) {
    // boca abajo en el banco inclinado: el brazo cuelga derecho y no se puede ayudar con el cuerpo
    const b = prop(46, 77, two(() => [3, 0, -0.5])), sh = shoulders(b.P), el = two((s, i) => elbow(sh[i], s, 2, 2)), a = lr(6, 134, u), hw = el.map(q => fist(q, fore(a))), T = two(s => nrm([lr(0.35, 0.05, u) * cos(a), lr(0.35, 0.05, u) * sin(a), s])), S = add(add(b.pel, b.n, -11.4), b.u, 7), E = add(add(b.pel, b.n, -12.6), b.u, 50), f = two(s => tip([-42, 0.05, s * 16], 48, 4, s));
    return { P: { ...b.P, hw, g: T.map(t => [...t, 0]), ed: toward(sh, el, hw), fw: f.map(x => x.an), td: f.map(x => x.toe), b: f.map(x => x.bend), kd: two(s => [0.7, -0.7, s * 0.1]) }, G: [...hw.map((h, i) => db(h, T[i])), pad(S, E, b.n, 27, 7), pad(add(add(b.pel, b.n, -10.4), b.u, -24), add(add(b.pel, b.n, -10.4), b.u, 4), b.n, 27, 7), tube(add(add(S, b.u, -20), b.n, -9.5), add(add(E, b.u, -8), b.n, -9.5), 5), tube(add(add(S, b.u, 24), b.n, -9), [30, 4, 0], 5.5), tube(add(add(S, b.u, -12), b.n, -10), [-6, 4, 0], 6), tube([-14, 2.8, 0], [38, 2.8, 0], 5.5), tube([34, 2.6, -23], [34, 2.6, 23], 5.2), tube([-12, 2.6, -14], [-12, 2.6, 14], 5.2)] };
  } },
  close_bench: { cam: [54, 58], at(u, e) {
    // manos al ancho de los hombros y codos cerca del cuerpo
    const P0 = lying({ s: [[-2, -1, -1], [-2, -1, -1]] }), t = trunk(P0), sh = shoulders(P0)[0], g = 19.5, touch = add(on(t.nk, t.C, 14.1, -22), [0, 1.2, 0]), top: V = [sh[0] + 3, sh[1] + 58.2, 0], c: V = [lr(top[0], touch[0], 0.35 * u + 0.65 * u * u), lr(top[1], touch[1], u), 0];
    return { P: { ...P0, hw: onBar(c, g, e.tilt), g: prone(12), ed: two(s => [0.85, -1, s * 0.42]) }, G: [theBar(c, e), ...bench(-66, 8), ...rack(sh[0] - 21, 101)] };
  } },
  kickback: { cam: [30, 70], hand: ['grip', 'open'], at(u) {
    // el brazo queda pegado al cuerpo, paralelo al piso: solo se estira el codo
    const y = 44.5, pel: V = [-18, 86.2, 1], P0 = pose({ p: pel, r: [0, 74, 0], c: [2, 3, 0], h: [0, -20, 0], s: [[-2.5, -0.5, 0.5], [0, 2, 0]] }), t = trunk(P0), zb = -13, kn: V = [pel[0] + 1, y + 5.4, zb], sh = t.sh, el = add(sh[0], nrm([-1, 0.06, 0.22]), 29), a = lr(4, 88, u), hw = add(el, nrm([-sin(a), -cos(a), 0.14]), lr(30.8, 30, u)), T: V = [cos(a), -sin(a), 0];
    return { P: { ...P0, hw: [hw, [sh[1][0] + 7, y + 4.3, zb - 3]], g: [[...T, 0], null], ho: [null, [1, 0, 0.12, 0, 1, 0]], ed: [toward(sh, [el, el], [hw, hw], [0, 1, 0])[0], [-0.5, 0, -1]], fw: [[-31, 7.1, 18], [kn[0] - 39.6, y + 9.6, zb]], td: [flatFoot(14, 1), [-1, -0.25, 0, -0.25, -1, 0]], kd: [[1, 0.2, 0.3], [0.5, -1, 0]] }, G: [db(hw, T), ...bench(-62, 58, y, 30, zb)] };
  } },
  cable_overhead: { cam: [32, 78], at(u) {
    // de espalda a la polea baja: el cable sube por detrás y los codos quedan apuntando al techo
    const pu: V = [-60, 14, 0], f = split(24, -20, 11, 34, -1), a = lr(214, 98, u); let el: V[] = [];
    const P = balance(x => { const b = pose({ ...f, p: [x, Math.min(hipY(x, 81, f.fw![1] as number[]), hipY(x, 81.4, f.fw![0] as number[])), 0], r: [0, 5, 0], c: [0, lr(1, 3, u), 0], h: [0, 9, 0], s: two(() => [-1, 5.5, -2.5]) }), sh = shoulders(b); el = two((s, i) => add(sh[i], nrm([lr(0.2, -0.04, u), 1, -s * lr(0.02, 0.06, u)]), 29)); const hw = el.map((q, i) => add(q, nrm([cos(a), sin(a), (i ? 1 : -1) * lr(0.18, 0.12, u)]), 30.8)); return { ...b, hw, g: two(s => [...nrm([-sin(a), cos(a), s * -0.12]), 0]), ed: toward(sh, el, hw, [1, 0, 0]) }; }, 4), h = P.hw as V[], T = P.g!.map(g => g!.slice(0, 3) as V), m = mid(add(h[0], T[0], 5.5), add(h[1], T[1], 5.5)), w = Math.abs(add(h[0], T[0], 5.5)[2]), knot = add(m, nrm(sub(pu, m)), Math.sqrt(Math.max(36, 26 * 26 - w * w)));
    return { P, G: [...rope(h, T, pu, knot), ...far(pulley(pu, [0, 0, 1], [-1, 0, 0])), ...tower(-72, 0, lr(2, 54, u), [1, 0, 0])] };
  } },
  bench_dip: { cam: [42, 74], hand: 'open', at(u) {
    // las manos van al borde del banco y la cadera baja derecho, casi rozándolo
    const y = 43, X = -31, sh0: V = [lr(-18, -12, u), lr(y + 57.8, y + 36, u), 0], lean = lr(-15, -8, u), P0 = pose({ p: [0, 0, 0], r: [0, lean, 0], c: [0, 3, 0], h: [0, 8, 0], s: two(() => [lr(-1, 3, u), lr(-2, 4, u), lr(0, -1, u)]) }), q = shoulders(P0)[0], p: V = [sh0[0] - q[0], sh0[1] - q[1], 0];
    return { P: { ...P0, p, ...plant(11, 10, 52), kd: two(s => [0.4, 1, s * 0.1]), hw: two(s => [-18, y + 4.4, s * 24]), ho: two(s => [...dir(52, 0, s), 0, 1, 0]), ed: two(s => [-1, 0.25, s * 0.22]) }, G: [pad([X, y, -52], [X, y, 52], [0, 1, 0], 29, 7), ...two(s => [tube([X, 36.5, s * 34], [X, 4, s * 34], 6), tube([X - 18, 2.6, s * 34], [X + 16, 2.6, s * 34], 5.2)]).flat(), tube([X, 33.5, -38], [X, 33.5, 38], 5)] };
  } },
};
void box; void cable; void disc; void neutral; void on; void rod; void trunk;
export type { Env };
