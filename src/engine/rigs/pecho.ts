/* Pecho: presses en banco, aperturas, cruce de poleas, fondos y flexiones. */
import { add, ANKLE, arc, balance, bar, bench, box, cos, db, dir, disc, far, flatFoot, handle, hipY, horn, incline, leg, legs, lr, mid, mul, neutral, nrm, on, onBar, pad, plant, pose, prone, pulley, rod, roller, shoulders, sin, solve, split, stack, sub, theBar, tip, toward, tower, trunk, tube, turn, two, type Env, type Part, type Pose, type Rig, type V } from './base';

const BY = 43;
/** Boca arriba en un banco plano, con la cabeza hacia atrás, un arco suave y los pies firmes en el piso. */
export const lying = (o: Partial<Pose> = {}, y = BY): Pose => pose({ p: [2, y + 10.4, 0], r: [0, -85, 0], c: [0, -9, 0], h: [0, 9, 0], fw: two(s => [35, ANKLE, s * 27]), td: two(s => flatFoot(18, s)), kd: two(s => [0.4, 1, s * 0.35]), ...o });
/** Boca arriba en un banco inclinado `a` grados. */
export function reclined(a: number, o: Partial<Pose> = {}, y = 45): { P: Pose; G: Part[]; u: V; n: V } {
  const u: V = [-cos(a), sin(a), 0], n: V = [sin(a), cos(a), 0], hip: V = [0, y, 0], p = add(add(hip, n, 10.3), u, 3.2); return { u, n, G: incline(hip, a), P: pose({ p, r: [0, a - 90 + 3, 0], c: [0, -6, 0], h: [0, 8, 0], fw: two(s => [47, ANKLE, s * 25]), td: two(s => flatFoot(16, s)), kd: two(s => [0.6, 1, s * 0.3]), ...o }) };
}
/** Soportes del banco para la barra. */
export const rack = (x: number, y: number): Part[] => two(s => [tube([x, 0, s * 44], [x, y + 3, s * 44], 6), tube([x - 26, 2.6, s * 44], [x + 22, 2.6, s * 44], 5.2), box([x + 5.5, y - 7.5, s * 44], [9, 2.4, 5], 'iron'), box([x + 9.4, y - 4.5, s * 44], [1.8, 6, 5], 'iron')]).flat().concat(tube([x - 12, 2.6, -44], [x - 12, 2.6, 44], 5.2));

/** Press con barra: del pecho a los brazos estirados, con la barra que vuelve un poco hacia los hombros. */
function press(P: Pose, e: Env, u: number, touch: V, g: number, back = 0, ed: V = [0.42, -1, 0.72]): { P: Pose; c: V } {
  const sh = mid(...(shoulders(P) as [V, V])), top: V = [sh[0] + back, sh[1] + Math.sqrt(58.6 ** 2 - (g - 18.3) ** 2 - back * back), 0], c: V = [lr(top[0], touch[0], 0.35 * u + 0.65 * u * u), lr(top[1], touch[1], u), 0];
  return { c, P: { ...P, hw: onBar(c, g, e.tilt), g: prone(12), ed: two(s => [ed[0], ed[1], s * ed[2]]) } };
}
/** Press con mancuernas: abajo quedan a los lados del pecho y arriba casi se juntan. */
function dbPress(P: Pose, u: number, low: V, back: number): { P: Pose; G: Part[] } {
  const [R] = shoulders(P), hs = two(s => { const top: V = [R[0] + back, R[1] + 57.2, s * 15.6], z = lr(top[2], s * low[2], Math.sin(u * Math.PI / 2)); return [lr(top[0], R[0] + low[0], u), lr(top[1], R[1] + low[1], u), z] as V; }), a = lr(14, 34, u), Ts = two(s => [-sin(a), 0, -s * cos(a)] as V);
  return { P: { ...P, hw: hs, g: Ts.map(t => [...t, 8]), ed: two(s => [0.5, -1, s * 0.8]) }, G: hs.map((h, i) => db(h, Ts[i])) };
}

/** Máquina de aperturas: brazos que giran sobre un eje a la altura de cada hombro. */
function flyMachine(sh: V[], az: number, end: V[], extra: Part[]): Part[] {
  const G: Part[] = []; two((s, i) => { const x: V = [sh[i][0], 171, s * 20], k = dir(az, 0, s), r = Math.hypot(end[i][0] - x[0], end[i][2] - x[2]) + 7, o: V = [x[0] + k[0] * r, 171, x[2] + k[2] * r]; G.push(rod([x[0], 160, x[2]], [x[0], 182, x[2]], 3.4, 'iron'), tube(x, o, 5), tube(add(o, [0, 2, 0]), [o[0], end[i][1] - 4, o[2]], 4.4)); });
  return [...G, ...extra];
}
/** Cruce de poleas: los brazos van en arco desde `d0` hasta `end` (medido desde el hombro derecho); `y` = altura de las poleas. */
function crossover(u: number, o: { d0: (s: number) => V; end: V; r: [number, number]; y: number; ed: (s: number) => number[] }): { P: Pose; G: Part[] } {
  const st = split(16, -20, 11, 38, -1), arms = (P: Pose): Partial<Pose> => { const sh = shoulders(P), a = two((s, i) => arc(o.d0(s), sub([sh[i][0] + o.end[0], sh[i][1] + o.end[1], s * o.end[2]], sh[i]))); return { hw: a.map((x, i) => add(sh[i], x.at(u), lr(o.r[0], o.r[1], u))), g: a.map((x, i) => { const n = x.n; return i ? [-n[0], -n[1], -n[2]] : [...n]; }), ed: two(o.ed) }; };
  const P = balance(x => { const q = pose({ ...st, p: [x, Math.min(hipY(x, 81, st.fw![1] as number[]), hipY(x, 81.4, st.fw![0] as number[])), 0], r: [0, 9, 0], c: [0, 9, 0], h: [0, -9, 0], s: two(() => [lr(-3, 4, u), lr(1, -2, u), lr(-1, 0, u)]) }); return { ...q, ...arms(q) }; }, 4, q => q.hw!.map(h => [...(h as V), 4]));
  const pu = two(s => [-6, o.y, s * 104] as V), G = two((s, i) => handle(P.hw![i] as V, P.g![i]!.slice(0, 3) as V, pu[i])).flat(); return { P, G: [...G, ...two((s, i) => [...far(pulley(pu[i], [1, 0, 0], [0, 0, s])), ...tower(-6, s * 118, lr(2, 62, u), [0, 0, -s])]).flat()] };
}
const flySeat = (lift: number): Part[] => [pad([-11, 48, 0], [33, 48, 0], [0, 1, 0], 34, 7), pad([-12.4, 56, 0], [-14.6, 122, 0], [1, 0.03, 0], 27, 7), tube([16, 41, 0], [16, 3, 0], 7), ...far([tube([-26, 0, 0], [-26, 186, 0], 8), tube([-26, 182, -24], [-26, 182, 24], 7), ...two(s => tube([-26, 182, s * 20], [2, 182, s * 20], 6)), tube([-52, 2.8, 0], [30, 2.8, 0], 6), tube([-26, 2.8, -34], [-26, 2.8, 34], 6), tube([24, 2.8, -24], [24, 2.8, 24], 6), ...stack(-44, 0, lift, [1, 0, 0], 6, 180)])];
const seated = (o: Partial<Pose> = {}): Pose => pose({ p: [0, 57.6, 0], r: [0, -4, 0], c: [0, 1, 0], h: [0, 2, 0], ...plant(17, 14, 40), kd: two(s => [1, 1, s * 0.3]), ...o });

/** Cuerpo de tabla sobre las puntas de los pies: `h` = altura a la que tiene que quedar el hombro. */
export function planche(h: number, ball: V, o: Partial<Pose> = {}): Pose {
  const at = (b: number): Pose => { const f = two(s => tip([ball[0], 0.05, s * ball[2]], 70 - b, 0, s)), an = f[0].an, p: V = [an[0] + 81.6 * cos(b), an[1] + 81.6 * sin(b), 0]; return pose({ p, r: [0, 90 - b, 0], c: [0, 0, 0], h: [0, -10, 0], fw: f.map(x => x.an), td: f.map(x => x.toe), b: f.map(x => x.bend), kd: two(() => [sin(b), -cos(b), 0]), ...o }); };
  return at(solve(b => shoulders(at(b))[0][1] - h, -6, 40));
}

/** Máquina Smith: la barra solo sube y baja por los rieles. */
export const smith = (x: number, y: number): Part[] => [bar([x, y, 0]), ...two(s => box([x, y, s * 46], [6, 9, 5], 'iron')), ...far([...two(s => [rod([x, 8, s * 46], [x, 200, s * 46], 1.7), tube([x - 14, 0, s * 47], [x - 14, 206, s * 47], 7), tube([x - 48, 2.8, s * 47], [x + 26, 2.8, s * 47], 6), tube([x - 14, 203, s * 47], [x + 4, 203, s * 47], 5), tube([x - 14, 5, s * 47], [x + 4, 7, s * 47], 5)]).flat(), tube([x - 14, 203, -47], [x - 14, 203, 47], 7), tube([x - 46, 2.8, -47], [x - 46, 2.8, 47], 6)])];
/** Press en Smith: del pecho a los brazos estirados, siempre en la misma vertical. */
function smithPress(P: Pose, u: number, touch: V, g: number, ed: V): { P: Pose; G: Part[] } { const [R] = shoulders(P), top = R[1] + Math.sqrt(58.4 ** 2 - (g - R[2]) ** 2 - (touch[0] - R[0]) ** 2), c: V = [touch[0], lr(top, touch[1], u), 0]; return { P: { ...P, hw: onBar(c, g), g: prone(12), ed: two(s => [ed[0], ed[1], s * ed[2]]) }, G: smith(c[0], c[1]) }; }
/** Brazo de una máquina de press: gira en `pv` y lleva la manilla en la punta. */
export function pressArm(h: V[], pv: V, z = 35): Part[] { return h.flatMap((q, i) => { const s = i ? -1 : 1, e: V = [q[0], q[1], s * z], d = nrm(sub(e, [pv[0], pv[1], s * z])); return [disc([pv[0], pv[1], s * z], [0, 0, 1], 5.5, 7, 'iron'), tube([pv[0], pv[1], s * z], add(e, d, 2.5), 5.4), rod([q[0], q[1], s * z], [q[0], q[1], q[2] - s * 9], 1.7, 'iron')]; }); }

/** Las dos palmas sostienen la cabeza de arriba de una mancuerna que cuelga: codos, hacia dónde va el antebrazo y eje (hacia las manos). */
export function cup(el: V[], f: V, ax: V): { hw: V[]; ho: number[][]; c: V; ax: V } {
  const w = nrm(add(f, ax, -(f[0] * ax[0] + f[1] * ax[1]))), Y = two(s => nrm(add(mul(w, 0.8), [0, 0, 1], -s * 0.6))), hw = two((s, i) => { const wz = 9.6 - Math.abs(el[i][2]), wr = add(add(el[i], f, Math.sqrt(24.2 ** 2 - wz * wz)), [0, 0, 1], s * wz); return add(add(wr, Y[i], 6.77), ax, 1.88); }); return { hw, ho: Y.map(y => [...y, ...mul(ax, -1)]), c: add(mid(hw[0], hw[1]), ax, -4.4), ax };
}

export const PECHO: Record<string, Rig> = {
  bench: { cam: [56, 58], at(u, e) { const P = lying({ s: [[-2.5, -1, -1.5], [-2.5, -1, -1.5]] }), t = trunk(P), touch = add(on(t.nk, t.C, 14.1, -19), [0, 1.2, 0]), q = press(P, e, u, touch, 35, 2); return { P: q.P, G: [theBar(q.c, e), ...bench(-66, 8, BY), ...rack(shoulders(P)[0][0] - 21, 101)] }; } },
  db_bench: { cam: [50, 60], at(u) { const q = dbPress(lying({ s: [[-2, -1, -1], [-2, -1, -1]] }), u, [9, 14, 42.5], 3); return { P: q.P, G: [...q.G, ...bench(-66, 8, BY)] }; } },
  incline_db: { cam: [46, 66], at(u) { const b = reclined(34, { s: [[-2, -1, -1], [-2, -1, -1]] }), q = dbPress(b.P, u, [9, 11, 42.5], 3); return { P: q.P, G: [...q.G, ...b.G] }; } },
  incline_bar: { cam: [50, 64], at(u, e) { const b = reclined(34, { s: [[-2.5, -1, -1.5], [-2.5, -1, -1.5]] }), t = trunk(b.P), q = press(b.P, e, u, add(on(t.nk, t.C, 12.4, -13), [0.4, 1.2, 0]), 34, 2, [0.5, -1, 0.62]); return { P: q.P, G: [theBar(q.c, e), ...b.G, ...rack(shoulders(b.P)[0][0] - 22, shoulders(b.P)[0][1] + 47)] }; } },
  pecdeck: { cam: [58, 72], hand: 'open', at(u) {
    const az = lr(92, 9, u), P = seated({ s: two(() => [lr(-3, 4, u), 0, lr(0, -1, u)]) }), sh = shoulders(P), el = two((s, i) => add(sh[i], dir(az, -4, s), 29)), t = two(s => [sin(az), 0, -s * cos(az)] as V), hw = el.map((q, i) => add(add(q, [0, 1, 0], 30.4), t[i], 0.6)), pads: Part[] = el.flatMap((q, i) => { const n = t[i], c = add(q, n, 4.6); return [pad(add(c, [0, 1, 0], 1), add(c, [0, 1, 0], 27), [-n[0], 0, -n[2]], 13, 6)]; });
    return { P: { ...P, hw, ho: t.map(q => [0.02 * q[0], 1, 0, -q[0], 0, -q[2]]), ed: two((s, i) => [...sub(el[i], sh[i])]) }, G: [...flyMachine(sh, az, el.map((q, i) => add(add(q, t[i], 12), [0, 1, 0], 14)), pads), ...flySeat(lr(4, 40, u))] };
  } },
  machine_fly: { cam: [62, 70], at(u) {
    const az = lr(90, 7, u), P = seated({ s: two(() => [lr(-3, 4, u), 0, lr(0, -1, u)]) }), sh = shoulders(P), hw = two((s, i) => add(sh[i], dir(az, -5, s), 55)), grips: Part[] = hw.map(h => rod(add(h, [0, 1, 0], 12), add(h, [0, 1, 0], -9), 1.7, 'iron'));
    return { P: { ...P, hw, g: neutral([0, 1, 0]), ed: two(s => [-sin(az) - 0.15, -0.75, s * cos(az) * 0.9]) }, G: [...flyMachine(sh, az, hw.map((h, i) => add(h, dir(az, 0, i ? -1 : 1), -7)).map((h, i) => [hw[i][0], hw[i][1] + 14, hw[i][2]] as V), grips), ...flySeat(lr(4, 40, u))] };
  } },
  cable_cross: { cam: [66, 74], kg: s => s.P.hw!.map(h => [...(h as V), 9]), at: u => crossover(u, { d0: s => dir(96, 14, s), end: [31, -37, 5.5], r: [55.5, 49.5], y: 190, ed: s => [lr(-1, -0.45, u), lr(0.05, 0.2, u), s * lr(0.05, 1, u)] }) },
  cable_low: { cam: [66, 76], kg: s => s.P.hw!.map(h => [...(h as V), 9]), at: u => crossover(u, { d0: s => dir(104, -47, s), end: [44, 3, 6], r: [55.8, 47], y: 14, ed: s => [lr(-0.7, -0.35, u), lr(-0.3, -1, u), s * lr(0.6, 0.75, u)] }) },
  dips: { cam: [48, 76], at(u) {
    const y = 112, arms = two(s => [0, y, s * 27.5] as V), lean = lr(9, 27, u), sh0 = lr(y + 57, y + 30.5, u);
    const P = balance(x => { const q = pose({ p: [x, 0, 0], r: [0, lean, 0], c: [0, 4, 0], h: [0, -lean * 0.8, 0], s: two(() => [lr(-1, 2, u), lr(-2.5, 1, u), 0]) }), py = sh0 - shoulders(q)[0][1], p: V = [x, py, 0], q2 = { ...q, p }; return { ...q2, ...legs(two((s, i) => leg(trunk(q2).hip[i], lr(4, 10, u), 84, s, 3, 35))), hw: arms, g: neutral([1, 0, 0], 30), ed: two(s => [-1, 0.25, s * 0.32]) }; }, 0);
    return { P, G: two(s => [rod([-34, y, s * 27.5], [44, y, s * 27.5], 2.1), tube([40, 0, s * 27.5], [40, y - 1, s * 27.5], 6), tube([-22, 0, s * 34], [-22, y - 14, s * 34], 5), tube([-22, y - 14, s * 34], [-22, y - 2, s * 27.5], 4.4), tube([-38, 2.6, s * 34], [48, 2.6, s * 34], 5.2)]).flat().concat(tube([40, y - 34, -27.5], [40, y - 34, 27.5], 5), tube([40, 2.6, -36], [40, 2.6, 36], 5.2)) };
  } },
  decline_bar: { cam: [54, 60], at(u, e) {
    // cabeza más abajo que la cadera: los rodillos sujetan las piernas
    const a = 15, U: V = [-cos(a), -sin(a), 0], N: V = [-sin(a), cos(a), 0], B: V = [2, 52, 0], hip: V = add(B, N, 10.4), P0 = lying({ p: hip, r: [0, -85 - a, 0], s: [[-2.5, -1, -1.5], [-2.5, -1, -1.5]] }), l = two((s, i) => { const h = trunk(P0).hip[i], k = add(h, nrm([cos(12), sin(12), s * 0.1]), 42), an = add(k, nrm([0.16, -1, s * 0.03]), 40); return { an, kd: [0.3, 1, 0] as V, toe: nrm([1, -0.18, s * 0.12]) }; }), kn = add(l[0].an, [-6.4, 39.4, 0]), P1: Pose = { ...P0, ...legs(l) }, t = trunk(P1), q = press(P1, e, u, add(on(t.nk, t.C, 13.8, -21), [0, 1.2, 0]), 35, 4), an = l[0].an;
    return { P: q.P, G: [theBar(q.c, e), pad(add(B, U, -16), add(B, U, 66), N, 29, 7), tube(add(add(B, U, -10), N, -9.4), add(add(B, U, 58), N, -9.4), 5), tube(add(add(B, U, 54), N, -10), [add(B, U, 54)[0], 4, 0], 6), tube([add(B, U, 54)[0], 2.6, -22], [add(B, U, 54)[0], 2.6, 22], 5.2), tube(add(add(B, U, -6), N, -10), [14, 4, 0], 6), tube([-52, 2.8, 0], [66, 2.8, 0], 5.6), tube([62, 2.6, -24], [62, 2.6, 24], 5.2), roller([kn[0] - 10.6, kn[1] - 11.2, 0], 25, 5), tube([kn[0] - 10.6, kn[1] - 11.2, 0], [kn[0] + 9, 4, 0], 5.4), roller([an[0] + 8.6, an[1] + 9, 0], 25, 5), rod([an[0] + 8.6, an[1] + 9, -25], [an[0] + 8.6, an[1] + 9, 25], 1.4), tube([kn[0] + 5, an[1] + 9, 0], [an[0] + 8.6, an[1] + 9, 0], 3.6), ...rack(shoulders(P1)[0][0] - 21, shoulders(P1)[0][1] + 50)] };
  } },
  smith_bench: { cam: [52, 62], at(u) { const P = lying({ s: [[-2.5, -1, -1.5], [-2.5, -1, -1.5]] }), t = trunk(P), q = smithPress(P, u, add(on(t.nk, t.C, 14, -14), [0, 1.2, 0]), 31, [0.45, -1, 0.5]); return { P: q.P, G: [...q.G, ...bench(-66, 8, BY)] }; } },
  smith_incline: { cam: [50, 66], at(u) { const b = reclined(34, { s: [[-2.5, -1, -1.5], [-2.5, -1, -1.5]] }), t = trunk(b.P), q = smithPress(b.P, u, add(on(t.nk, t.C, 12.4, -11), [0.4, 1.2, 0]), 31, [0.5, -1, 0.5]); return { P: q.P, G: [...q.G, ...b.G] }; } },
  chest_press: { cam: [56, 74], at(u) {
    // el brazo de la máquina gira cerca del piso, así la manilla avanza casi derecho
    const P = seated({ s: two(() => [lr(-3, 2.5, u), -1, lr(-0.5, -1, u)]) }), sh = shoulders(P), pv: V = [sh[0][0] + 35, 14, 0], x = lr(13, 56, u), y = pv[1] + Math.sqrt((sh[0][1] - 7 - pv[1]) ** 2 - (x - 35) ** 2), hw = two(s => [sh[0][0] + x, y, s * lr(29, 24, u)] as V);
    return { P: { ...P, hw, g: prone(lr(20, 8, u)), ed: two(s => [-0.35, -0.75, s * 1]) }, G: [...pressArm(hw, pv), tube([pv[0], 14, -35], [pv[0], 14, 35], 5), tube([pv[0], 12, 0], [pv[0] - 12, 4, 0], 6), ...flySeat(lr(3, 40, u))] };
  } },
  incline_press_m: { cam: [54, 74], at(u) {
    // palanca con el eje arriba y atrás: la manilla sube hacia adelante
    const b = reclined(56, { s: two(() => [lr(-3, 2, u), -1, lr(-0.5, -1, u)]) }, 47), sh = shoulders(b.P), pv: V = [sh[0][0] - 27, sh[0][1] + 71, 0], a = lr(-59, -28.5, u), R = 82.5, hw = two(s => [pv[0] + R * cos(a), pv[1] + R * sin(a), s * lr(29, 24, u)] as V);
    return { P: { ...b.P, hw, g: prone(lr(18, 6, u)), ed: two(s => [-0.2, -1, s * 0.8]) }, G: [...pressArm(hw, pv), ...b.G, tube([pv[0], pv[1], -38], [pv[0], pv[1], 38], 6), ...two(s => [tube([pv[0], pv[1], s * 24], [pv[0] - 16, 3, s * 24], 7), tube([pv[0] - 40, 2.8, s * 24], [6, 2.8, s * 24], 6), ...horn(add([pv[0], pv[1], s * 38.5], nrm([-0.75, -0.55, 0]), 30), [0, 0, s], 17), tube([pv[0], pv[1], s * 38.5], add([pv[0], pv[1], s * 38.5], nrm([-0.75, -0.55, 0]), 30), 5)]).flat()] };
  } },
  db_fly: { cam: [58, 60], at(u) {
    // el codo queda un poco doblado y siempre igual: solo gira el hombro
    const P = lying({ s: two(() => [lr(0.5, -3, u), 0, lr(-0.5, 0, u)]) }), sh = shoulders(P), a = two((s, i) => arc(sub([sh[i][0] + 3, sh[i][1] + 56, s * 9], sh[i]), [0.12, -0.03, s])), hw = a.map((x, i) => add(sh[i], x.at(u), lr(55.5, 53, u))), ed = a.map((x, i) => { const d = x.at(u), o = turn(d, x.n, 90); void i; return add(mul(o, 1), [0.35, 0, 0]); });
    return { P: { ...P, hw, g: two(() => [-1, 0, 0, 0]), ed }, G: [...hw.map(h => db(h, [1, 0, 0])), ...bench(-66, 8, BY)] };
  } },
  pullover: { cam: [18, 74], hand: 'open', at(u) {
    // la mancuerna cuelga entre las palmas; los brazos van y vuelven casi estirados
    const P0 = lying({ s: two(() => [lr(1, -2, u), lr(-1, 5, u), -2.5]) }), sh = shoulders(P0), A = lr(86, 187, u), d: V = [cos(A), sin(A), 0], el = two((s, i) => add(sh[i], nrm([d[0] + 0.1 * d[1], d[1] - 0.1 * d[0], -s * 0.18]), 29)), f: V = [cos(A + lr(8, 16, u)), sin(A + lr(8, 16, u)), 0], c = cup(el, f, nrm([lr(0.1, 0.3, u), 1, 0]));
    return { P: { ...P0, hw: c.hw, ho: c.ho, ed: toward(sh, el, c.hw, [0.6, 0.6, 0]) }, G: [db(c.c, c.ax, 7.4), ...bench(-71, 8, BY)] };
  } },
  pushup_inc: { cam: [30, 74], hand: 'open', at(u) {
    const P = planche(lr(91, 63, u), [-90, 0, 8], { s: two(() => [lr(3, -4, u), 0, lr(0.5, -1.5, u)]) }), X = 42; return { P: { ...P, hw: two(s => [X, 47.4, s * 26]), ho: two(s => [1, 0, s * 0.1, 0, 1, 0]), ed: two(s => [-1, 0.3, s * 0.95]) }, G: [pad([X, 43, -52], [X, 43, 52], [0, 1, 0], 29, 7), ...two(s => [tube([X, 36.5, s * 34], [X, 4, s * 34], 6), tube([X - 18, 2.6, s * 34], [X + 18, 2.6, s * 34], 5.2)]).flat(), tube([X, 33.5, -38], [X, 33.5, 38], 5)] };
  } },
  pushup: { cam: [28, 72], hand: 'open', at(u) {
    const ball: V = [-86, 0, 8], P = planche(lr(57.6, 21.5, u), ball, { s: two(() => [lr(3, -4, u), 0, lr(0.5, -1.5, u)]) }); return { P: { ...P, hw: two(s => [37, 4.4, s * 28]), ho: two(s => [1, 0, s * 0.1, 0, 1, 0]), ed: two(s => [-1, 0.3, s * 0.95]) }, G: [] };
  } },
};
