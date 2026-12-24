/* Pecho: presses en banco, aperturas, cruce de poleas, fondos y flexiones. */
import { add, ANKLE, arc, balance, bench, box, cos, db, dir, far, flatFoot, handle, hipY, incline, leg, legs, lr, mid, neutral, on, onBar, pad, plant, pose, prone, pulley, rod, shoulders, sin, solve, split, stack, sub, theBar, tip, tower, trunk, tube, two, type Env, type Part, type Pose, type Rig, type V } from './base';

const BY = 43;
/** Boca arriba en un banco plano, con la cabeza hacia atrás, un arco suave y los pies firmes en el piso. */
export const lying = (o: Partial<Pose> = {}, y = BY): Pose => pose({ p: [2, y + 10.4, 0], r: [0, -85, 0], c: [0, -9, 0], h: [0, 9, 0], fw: two(s => [35, ANKLE, s * 27]), td: two(s => flatFoot(18, s)), kd: two(s => [0.4, 1, s * 0.35]), ...o });
/** Boca arriba en un banco inclinado `a` grados. */
export function reclined(a: number, o: Partial<Pose> = {}, y = 45): { P: Pose; G: Part[]; u: V; n: V } {
  const u: V = [-cos(a), sin(a), 0], n: V = [sin(a), cos(a), 0], hip: V = [0, y, 0], p = add(add(hip, n, 10.3), u, 3.2); return { u, n, G: incline(hip, a), P: pose({ p, r: [0, a - 90 + 3, 0], c: [0, -6, 0], h: [0, 8, 0], fw: two(s => [47, ANKLE, s * 25]), td: two(s => flatFoot(16, s)), kd: two(s => [0.6, 1, s * 0.3]), ...o }) };
}
/** Soportes del banco para la barra. */
const rack = (x: number, y: number): Part[] => two(s => [tube([x, 0, s * 44], [x, y + 3, s * 44], 6), tube([x - 26, 2.6, s * 44], [x + 22, 2.6, s * 44], 5.2), box([x + 5.5, y - 7.5, s * 44], [9, 2.4, 5], 'iron'), box([x + 9.4, y - 4.5, s * 44], [1.8, 6, 5], 'iron')]).flat().concat(tube([x - 12, 2.6, -44], [x - 12, 2.6, 44], 5.2));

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
const flySeat = (lift: number): Part[] => [pad([-11, 48, 0], [33, 48, 0], [0, 1, 0], 34, 7), pad([-12.4, 56, 0], [-14.6, 122, 0], [1, 0.03, 0], 27, 7), tube([16, 41, 0], [16, 3, 0], 7), ...far([tube([-26, 0, 0], [-26, 186, 0], 8), tube([-26, 182, -24], [-26, 182, 24], 7), ...two(s => tube([-26, 182, s * 20], [2, 182, s * 20], 6)), tube([-52, 2.8, 0], [30, 2.8, 0], 6), tube([-26, 2.8, -34], [-26, 2.8, 34], 6), tube([24, 2.8, -24], [24, 2.8, 24], 6), ...stack(-44, 0, lift, [1, 0, 0], 6, 180)])];
const seated = (o: Partial<Pose> = {}): Pose => pose({ p: [0, 57.6, 0], r: [0, -4, 0], c: [0, 1, 0], h: [0, 2, 0], ...plant(17, 14, 40), kd: two(s => [1, 1, s * 0.3]), ...o });

/** Cuerpo de tabla sobre las puntas de los pies: `h` = altura a la que tiene que quedar el hombro. */
export function planche(h: number, ball: V, o: Partial<Pose> = {}): Pose {
  const at = (b: number): Pose => { const f = two(s => tip([ball[0], 0.05, s * ball[2]], 70 - b, 0, s)), an = f[0].an, p: V = [an[0] + 81.6 * cos(b), an[1] + 81.6 * sin(b), 0]; return pose({ p, r: [0, 90 - b, 0], c: [0, 0, 0], h: [0, -10, 0], fw: f.map(x => x.an), td: f.map(x => x.toe), b: f.map(x => x.bend), kd: two(() => [sin(b), -cos(b), 0]), ...o }); };
  return at(solve(b => shoulders(at(b))[0][1] - h, -6, 40));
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
  cable_cross: { cam: [66, 74], kg: s => s.P.hw!.map(h => [...(h as V), 9]), at(u) {
    const st = split(16, -20, 11, 38, -1), arms = (P: Pose): Partial<Pose> => { const sh = shoulders(P), a = two((s, i) => arc(dir(96, 14, s), sub([sh[i][0] + 31, sh[i][1] - 37, s * 5.5], sh[i]))); return { hw: a.map((x, i) => add(sh[i], x.at(u), lr(55.5, 49.5, u))), g: a.map((x, i) => { const n = x.n; return i ? [-n[0], -n[1], -n[2]] : [...n]; }), ed: two(s => [lr(-1, -0.45, u), lr(0.05, 0.2, u), s * lr(0.05, 1, u)]) }; };
    const P = balance(x => { const q = pose({ ...st, p: [x, Math.min(hipY(x, 81, st.fw![1] as number[]), hipY(x, 81.4, st.fw![0] as number[])), 0], r: [0, 9, 0], c: [0, 9, 0], h: [0, -9, 0], s: two(() => [lr(-3, 4, u), lr(1, -2, u), lr(-1, 0, u)]) }); return { ...q, ...arms(q) }; }, 4, q => q.hw!.map(h => [...(h as V), 4]));
    const pu = two(s => [-6, 190, s * 104] as V), G = two((s, i) => handle(P.hw![i] as V, P.g![i]!.slice(0, 3) as V, pu[i])).flat(); return { P, G: [...G, ...two((s, i) => [...far(pulley(pu[i], [1, 0, 0], [0, 0, s])), ...tower(-6, s * 118, lr(2, 62, u), [0, 0, -s])]).flat()] };
  } },
  dips: { cam: [48, 76], at(u) {
    const y = 112, arms = two(s => [0, y, s * 27.5] as V), lean = lr(9, 27, u), sh0 = lr(y + 57, y + 30.5, u);
    const P = balance(x => { const q = pose({ p: [x, 0, 0], r: [0, lean, 0], c: [0, 4, 0], h: [0, -lean * 0.8, 0], s: two(() => [lr(-1, 2, u), lr(-2.5, 1, u), 0]) }), py = sh0 - shoulders(q)[0][1], p: V = [x, py, 0], q2 = { ...q, p }; return { ...q2, ...legs(two((s, i) => leg(trunk(q2).hip[i], lr(4, 10, u), 84, s, 3, 35))), hw: arms, g: neutral([1, 0, 0], 30), ed: two(s => [-1, 0.25, s * 0.32]) }; }, 0);
    return { P, G: two(s => [rod([-34, y, s * 27.5], [44, y, s * 27.5], 2.1), tube([40, 0, s * 27.5], [40, y - 1, s * 27.5], 6), tube([-22, 0, s * 34], [-22, y - 14, s * 34], 5), tube([-22, y - 14, s * 34], [-22, y - 2, s * 27.5], 4.4), tube([-38, 2.6, s * 34], [48, 2.6, s * 34], 5.2)]).flat().concat(tube([40, y - 34, -27.5], [40, y - 34, 27.5], 5), tube([40, 2.6, -36], [40, 2.6, 36], 5.2)) };
  } },
  pushup: { cam: [28, 72], hand: 'open', at(u) {
    const ball: V = [-86, 0, 8], P = planche(lr(57.6, 21.5, u), ball, { s: two(() => [lr(3, -4, u), 0, lr(0.5, -1.5, u)]) }); return { P: { ...P, hw: two(s => [37, 4.4, s * 28]), ho: two(s => [1, 0, s * 0.1, 0, 1, 0]), ed: two(s => [-1, 0.3, s * 0.95]) }, G: [] };
  } },
};
