/* Abdomen: en el piso y colgado. */
import { add, ANKLE, box, cable, cl, cos, disc, flat, flatFoot, handle, leg, legs, lr, mid, mul, neutral, nrm, on, pad, plate, pose, prone, pulley, ramp, rod, rope, shoulders, sin, solve, stand, sub, tip, tower, trunk, turn, two, type Pose, type Rig, type Trunk, type V } from './base';
import { hang, TOP } from './espalda';
import { planche } from './pecho';
import { tube, far, type Part } from './base';

const posts = (): Part[] => [rod([0, TOP, -58], [0, TOP, 58], 1.7), ...far(two(s => [tube([0, 0, s * 58], [0, TOP + 5, s * 58], 7), tube([-34, 2.8, s * 58], [34, 2.8, s * 58], 6), tube([0, 34, s * 58], [-28, 5, s * 58], 4.6), tube([0, 34, s * 58], [28, 5, s * 58], 4.6)]).flat())];
/** Colgado con los brazos estirados: al subir las piernas la cadera se va atrás, para que el peso siga bajo la barra. */
const raise = (u: number, th: [number, number], kn: [number, number], curl: number): Pose => { const g = 27, t = ramp(u, 0.1, 1); return hang(g, () => ({ r: [0, lr(-2, -curl, t), 0], c: [0, lr(-1, curl * 0.72, t), 0], h: [0, lr(-2, 6, t), 0], s: two(() => [0, 4.2, -1.5]), g: prone(0), ed: two(s => [0.3, -0.6, s]) }), -58.4, P => two((s, i) => leg(trunk(P).hip[i], lr(th[0], th[1], u), lr(kn[0], kn[1], u), s, 2, lr(24, 14, u)))); };

/** Manos en las sienes, con los codos abiertos. */
const temples = (t: Trunk): Pick<Pose, 'hw' | 'ho' | 'ed'> => { const Y = two(s => nrm(add(add(mul(t.H.u, 0.42), t.H.f, -0.62), t.H.z, -s * 0.5))); return { hw: two(s => on(t.nk, t.H, 0.5, 15.5, s * 12.2)), ho: two((s, i) => [...Y[i], ...add(mul(t.H.z, s), t.H.f, -0.35)]), ed: two(s => add(add(mul(t.C.z, s), t.C.f, 0.42), t.C.u, 0.12)) }; };
/** Las dos manos en la misma manilla, una sobre otra: `c` = centro, `T` = eje. */
const joined = (c: V, T: V, d = 4.3): Pick<Pose, 'hw' | 'g'> => ({ hw: two(s => add(c, T, s * d)), g: neutral(T, 0) });
const mat = (x = 0, len = 176, w = 64): Part => box([x, -1, 0], [len, 2, w], 'pad');
/** De rodillas: canillas en el piso, `a` = cuánto se va la cadera adelante. */
const knees = (a: number, x = 0): Partial<Pose> => ({ p: [x + 42 * sin(a), 5 + 42 * cos(a), 0], fw: two(s => [x - 40, 3.8, s * 9]), td: two(() => [-1, -0.12, 0, 0, -1, 0]), kd: two(() => [1, -0.6, 0]) });

export const CORE: Record<string, Rig> = {
  crunch: { cam: [34, 62], hand: 'loose', mat: 2, at(u) {
    // se despegan los hombros; la espalda baja no se mueve del piso
    const P0 = pose({ p: [18, 11.3, 0], r: [0, -89, 0], c: [0, lr(0, 38, u), 0], h: [0, lr(2, 12, u), 0], fw: two(s => [60, ANKLE, s * 13]), td: two(s => flatFoot(8, s)), kd: two(s => [0.2, 1, s * 0.12]), s: two(() => [1.5, 1, -1]) }); return { P: { ...P0, ...temples(trunk(P0)) }, G: [pad([-66, 0, 0], [80, 0, 0], [0, 1, 0], 66, 2)] };
  } },
  situp: { cam: [32, 70], hand: 'loose', mat: 2, at(u) {
    // la espalda se despega de a poco, desde los hombros hasta la cintura
    const k = ramp(u, 0.12, 1), P0 = pose({ p: [lr(18, 14, k), lr(11.3, 10.6, k), 0], r: [0, lr(-89, -16, k), 0], c: [0, lr(0, 20, u) + 26 * Math.sin(Math.PI * cl(u * 1.05)), 0], h: [0, lr(2, 6, u) + 8 * Math.sin(Math.PI * u), 0], fw: two(s => [60, ANKLE, s * 13]), td: two(s => flatFoot(8, s)), kd: two(s => [0.2, 1, s * 0.12]), s: two(() => [1.5, 1, -1]) }); return { P: { ...P0, ...temples(trunk(P0)) }, G: [mat(6, 150, 66)] };
  } },
  bicycle: { cam: [28, 64], hand: 'loose', mat: 2, at(u) {
    // codo y rodilla contrarios se acercan mientras la otra pierna se estira
    const w = Math.cos(2 * Math.PI * u), P0 = pose({ p: [14, 11.4, 0], r: [2 * w, -91, 0], c: [27 * w, 33, 0], h: [6 * w, 10, 0], s: two(() => [1.5, 1, -1]) }), t = trunk(P0), l = two((s, i) => { const k = (1 - s * w) / 2; void i; return leg(t.hip[i], lr(103, 190, k), lr(5, 104, k), s, 3, lr(30, 14, k)); }); return { P: { ...P0, ...legs(l), ...temples(t) }, G: [mat(6, 180, 66)] };
  } },
  dead_bug: { cam: [24, 68], hand: 'loose', mat: 2, at(u) {
    // brazo y pierna contrarios bajan juntos; la espalda baja sigue pegada al piso
    const k = u < 1 ? u : u < 2 ? 1 : u < 3 ? 3 - u : u < 4 ? u - 3 : u < 5 ? 1 : 6 - u, side = u < 3 ? 1 : -1, P0 = pose({ p: [8, 11.4, 0], r: [0, -88, 0], c: [0, 4, 0], h: [0, 5, 0], s: two(s => (s === side ? [lr(3, 0, k), lr(0, 5, k), -1.5] : [3, 0, -1.5])) }), t = trunk(P0), l = two((s, i) => { const q = s === side ? 0 : k; return leg(t.hip[i], lr(180, 99, q), lr(90, 5, q), s, 2, lr(6, 26, q)); });
    return { P: { ...P0, ...legs(l), hw: two((s, i) => { const a = lr(88, 170, s === side ? k : 0); return add(t.sh[i], [cos(a), sin(a), -s * 0.03], 55); }), ho: two(s => { const a = lr(88, 170, s === side ? k : 0); return [cos(a), sin(a), 0, 0, 0, s]; }), ed: two(s => { const a = lr(88, 170, s === side ? k : 0); return [sin(a) * 0.5, -cos(a) * 0.5, s]; }) }, G: [mat(0, 200, 66)] };
  } },
  lying_leg_raise: { cam: [24, 72], hand: 'open', mat: 2, at(u) {
    const P0 = pose({ p: [6, lr(11.4, 15.4, ramp(u, 0.5, 1)), 0], r: [0, lr(-88, -97, ramp(u, 0.5, 1)), 0], c: [0, lr(1, 9, ramp(u, 0.5, 1)), 0], h: [0, 5, 0], s: two(() => [0, -1, 0]) }), t = trunk(P0); return { P: { ...P0, ...legs(two((s, i) => leg(t.hip[i], lr(94, 177, u), lr(4, 7, u), s, 2, lr(28, 18, u)))), hw: two(s => [8, 4.4, s * 28]), ho: two(s => [1, 0, -s * 0.1, 0, 1, 0]), ed: two(s => [0, 0.12, s]) }, G: [mat(6, 190, 66)] };
  } },
  russian_twist: { cam: [58, 70], hand: 'open', mat: 2, at(u) {
    // gira el pecho, no solo los brazos: el disco va siempre delante del esternón
    const w = Math.sin(2 * Math.PI * u), P0 = pose({ p: [0, 11.2, 0], r: [5 * w, -38, 0], c: [40 * w, 12, 0], h: [-8 * w, 22, 0], fw: two(s => [58, ANKLE + 1.6, s * 10]), td: two(s => nrm([0.92, 0.38, s * 0.1])), kd: two(s => [0.3, 1, s * 0.1]), s: two(() => [4, -1, -1]) }), t = trunk(P0), f = turn(t.C.f, t.C.u, 10 * w), side = nrm(turn(t.C.z, t.C.u, 10 * w)), c = add(add(add(t.nk, f, 34), t.C.u, -23), [0, 1, 0], -5 * w * w), ax = f, up = nrm(flat(t.C.u, ax));
    return { P: { ...P0, hw: two(s => add(add(c, side, s * 14.2), up, -1)), ho: two(s => [...nrm(add(mul(ax, 0.72), up, 0.7)), ...mul(side, s)]), ed: two(s => add(add(mul(t.C.z, s * 0.8), t.C.u, -1), t.C.f, -0.2)) }, G: [plate(c, ax, 10.4, 3.4), mat(10, 150, 72)] };
  } },
  ab_wheel: { cam: [26, 74], mat: 2, at(u) {
    // las rodillas no se mueven: cadera y brazos avanzan juntos y la espalda no se hunde
    const P0 = pose({ ...knees(lr(2, 52, u)), r: [0, lr(62, 92, u), 0], c: [0, lr(15, 3, u), 0], h: [0, lr(-18, -12, u), 0], s: two(() => [lr(2, 0, u), lr(1, 6, u), -2]) }), sh = shoulders(P0)[0], R = 9.6, z = 13, x = sh[0] + Math.sqrt(Math.max(1, lr(58, 57.6, u) ** 2 - (sh[1] - R) ** 2 - (sh[2] - z) ** 2)), c: V = [x, R, 0];
    return { P: { ...P0, hw: two(s => [x, R, s * z]), g: prone(lr(6, 2, u)), ed: two(s => [-0.35, 0.12, s]) }, G: [disc(c, [0, 0, 1], R, 4.6, 'iron'), disc(c, [0, 0, 1], 5.4, 5, 'plate2'), rod([x, R, -21], [x, R, 21], 1.6), ...two(s => rod([x, R, s * 6.4], [x, R, s * 21], 1.85, 'iron')), mat(-6, 110, 62)] };
  } },
  cable_crunch: { cam: [34, 76], at(u) {
    // la cadera queda quieta: solo se enrolla la espalda
    const pu: V = [64, 196, 0], P0 = pose({ ...knees(lr(-9, -13, u)), r: [0, lr(8, 20, u), 0], c: [0, lr(6, 66, u), 0], h: [0, lr(2, 14, u), 0], s: two(() => [lr(3, 4, u), lr(3, 2, u), -2]) }), t = trunk(P0), T = two(s => nrm(add(add(mul(t.H.u, 0.86), t.H.f, 0.34), t.H.z, -s * 0.3))), hw = two(s => on(t.hd, t.H, 7.5, 3, s * 12.6)), m = mid(add(hw[0], T[0], 5.5), add(hw[1], T[1], 5.5)), w = Math.abs(add(hw[0], T[0], 5.5)[2]), knot = add(m, nrm(sub(pu, m)), Math.sqrt(Math.max(40, 25 * 25 - w * w)));
    return { P: { ...P0, hw, g: T.map(x => [...x, 0]), ed: two(s => add(add(mul(t.C.f, 0.75), t.C.u, -0.65), t.C.z, s * 0.4)) }, G: [...rope(hw, T, pu, knot), ...far(pulley(pu)), ...tower(76, 0, lr(2, 34, u), [-1, 0, 0]), pad([-52, 5.2, 0], [16, 5.2, 0], [0, 1, 0], 44, 5)].map(p => p) };
  } },
  side_plank: { cam: [22, 74], hand: 'loose', mat: 2, at(u) {
    // apoyado en un antebrazo y el borde del pie: la cadera sube hasta quedar en línea
    const A: V = [-128, 12, 0], E: V = [2, 4.6, 0], py = lr(26, 36.6, u), t1 = Math.asin((py - A[1]) / 81.6) * 57.2958, px = A[0] + 81.6 * cos(t1), at = (q: number): Pose => pose({ p: [px, py, 0], r: [-90, 0, -90 + t1], c: [0, 0, q], h: [0, 0, lr(-2, -4, u) - q * 0.6], s: [[0, 0, 0], [0, lr(2.5, 1, u), -1]] }), S = (q: number) => shoulders(at(q))[1], c = solve(q => Math.hypot(S(q)[0] - E[0], S(q)[1] - E[1]) - 28.8, -8, 40), P = at(c), t = trunk(P);
    return { P: { ...P, fw: [[A[0] - 1, A[1] + 5, 1.5], [A[0] + 2.2, A[1] - 4.6, -1]], td: two(() => [-0.12, -0.02, 1]), kd: two(() => [0, 0, 1]), hw: [on(t.pel, t.P, 4, 3, 21.6), [E[0], E[1], S(c)[2] + 30.6]], ho: [[...nrm(add(mul(t.P.u, -0.85), t.P.f, 0.55)), ...t.P.z], null], g: [null, [0, 1, 0, 0]], ed: [add(mul(t.C.f, -0.55), t.C.z, 1), sub([E[0], E[1], S(c)[2]], S(c))] }, G: [mat(-54, 190, 84)] };
  } },
  mountain: { cam: [26, 72], hand: 'open', at(u) {
    // una rodilla va al pecho y vuelve; la otra pierna sostiene y la cadera sube apenas para dejarla pasar
    const k = [u < 1 ? u : u < 2 ? 2 - u : 0, u < 2 ? 0 : u < 3 ? u - 2 : 4 - u], H = 56.6, Q = planche(H, [-86, 0, 8], { s: two(() => [3, 0, 0.5]), c: [0, 3, 0] }), a = Q.fw![0] as V, b1 = Math.asin((Q.p[1] - a[1]) / 81.6) * 57.2958 + 4.8 * ramp(Math.max(k[0], k[1]), 0, 0.45) + 2.8 * Math.sin(Math.PI * Math.max(k[0], k[1])), hip: V = [a[0] + 81.6 * cos(b1), a[1] + 81.6 * sin(b1), 0], at = (q: number): Pose => ({ ...Q, p: hip, r: [0, 90 - q, 0] }), P0 = at(solve(q => shoulders(at(q))[0][1] - H, -12, 32)), t = trunk(P0), fw = P0.fw!.slice() as number[][], td = P0.td!.slice() as number[][], kd = P0.kd!.slice() as number[][], b = P0.b!.slice();
    k.forEach((q, i) => { if (q < 1e-3) return; const s = i ? -1 : 1, h = t.hip[i], a0 = fw[i], bump = Math.sin(Math.PI * q), an: V = [lr(a0[0], h[0] - 16, q), lr(a0[1], 20.5, ramp(q, 0, 0.5)) + 6 * bump, s * lr(8, 9.5, q)], g = lr(52, 50, q) + 8 * bump; fw[i] = an; td[i] = nrm([cos(g), -sin(g), s * 0.04]); kd[i] = [lr(kd[i][0], 1, ramp(q, 0, 0.45)), lr(kd[i][1], -0.22, ramp(q, 0, 0.45)), 0]; b[i] = lr(b[i], 0, ramp(q, 0.05, 0.5)); });
    return { P: { ...P0, fw, td, kd, b, hw: two(s => [37, 4.4, s * 22]), ho: two(s => [1, 0, s * 0.08, 0, 1, 0]), ed: two(s => [-1, 0.3, s * 0.6]) }, G: [] };
  } },
  pallof: { cam: [62, 76], stand: 1, at(u) {
    // la polea tira hacia el lado y el cuerpo no se deja girar
    const pu: V = [14, 122, -96], P = stand({ st: 17, out: 10, d: 80.6, at: 4 }, q => { const b: Pose = { ...q, r: [0, 3, 0], c: [0, 3, 0], h: [0, -4, 0], s: two(() => [lr(1, 5, u), -1, lr(0, -2, u)]) }, sh = shoulders(b); return { ...b, ...joined([sh[0][0] + lr(19, 52, u), sh[0][1] - 13, 0], [0, 1, 0]), ed: two(s => [-0.5, -0.55, s * lr(0.9, 0.6, u)]) }; }), c = mid(P.hw![0] as V, P.hw![1] as V), d = nrm(sub(pu, c)), k = add(c, d, 15);
    return { P, G: [rod(add(c, [0, 1, 0], 10.5), add(c, [0, 1, 0], -10.5), 1.6, 'iron'), rod(add(c, [0, 1, 0], 10), k, 0.55, 'rope'), rod(add(c, [0, 1, 0], -10), k, 0.55, 'rope'), cable(k, pu), ...far(pulley(pu, [1, 0, 0], [0, 0, -1])), ...tower(14, -108, lr(8, 20, u), [0, 0, 1])] };
  } },
  woodchop: { cam: [58, 76], stand: 1, at(u) {
    // el giro sale del tronco y la cadera: los brazos van casi estirados
    const pu: V = [10, 196, -92], P = stand({ st: 23, out: 14, d: lr(80.4, 76, u), at: 4 }, q => { const b: Pose = { ...q, p: [q.p[0], q.p[1], lr(-3, 3, u)], r: [lr(15, -13, u), lr(0, 9, u), 0], c: [lr(25, -24, u), lr(-2, 12, u), 0], h: [lr(-4, 6, u), lr(-4, 0, u), 0], s: two(s => [lr(s > 0 ? 6 : 1, s > 0 ? 2.5 : 8, u), lr(3, -1, u), lr(-2, s > 0 ? 0 : -2, u)]) }, t = trunk(b), sh = mid(t.sh[0], t.sh[1]), e = lr(34, -32, u), d = nrm(add(add(mul(t.C.f, cos(e)), t.C.u, sin(e)), t.C.z, lr(0, 0.06, u))), T = nrm(add(add(mul(t.C.u, cos(e)), t.C.f, -sin(e)), t.C.z, lr(0.25, -0.2, u))); return { ...b, ...joined(add(sh, d, 53), nrm(flat(T, d))), ed: two(s => add(add(mul(t.C.z, s * 0.9), t.C.u, -0.7), t.C.f, -0.1)) }; }), T = P.g![0]!.slice(0, 3) as V, c = mid(P.hw![0] as V, P.hw![1] as V), k = add(c, nrm(sub(pu, c)), 15);
    return { P, G: [rod(add(c, T, 10.5), add(c, T, -10.5), 1.6, 'iron'), rod(add(c, T, 10), k, 0.55, 'rope'), rod(add(c, T, -10), k, 0.55, 'rope'), cable(k, pu), ...far(pulley(pu, [1, 0, 0], [0, 0, -1])), ...tower(10, -104, lr(2, 60, u), [0, 0, 1])] };
  } },
  plank: { cam: [30, 74], skip: ['quieto', 'mano'], at(u) {
    // solo se respira: el cuerpo no se mueve
    const P0 = planche(33.6 + 0.7 * u, [-86, 0, 8], { s: two(() => [lr(2.4, 3.4, u), 0, 0]), h: [0, -8, 0] }), sh = shoulders(P0), x = -86 + 128.8, hw = two(s => [x + 30.6, 4.5, s * 13] as V); void sh; return { P: { ...P0, c: [0, lr(0, 1.6, u), 0], hw, g: two(() => [0, 1, 0, 0]), ed: two(() => [0.02, -1, 0]) }, G: [] };
  } },
  leg_raise: { cam: [42, 80], at: u => ({ P: raise(u, [4, 92], [6, 9], 19), G: posts() }) },
  knee_raise: { cam: [42, 80], at: u => ({ P: raise(u, [6, 116], [14, 122], 26), G: posts() }) },
};
void handle; void tip;
