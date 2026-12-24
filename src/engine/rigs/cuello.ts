/* Cuello: con un disco sobre el banco, con arnés y empujando contra las propias manos. Todo lento, sin tirones y con poco peso. */
import { add, bench, cl, cos, disc, flat, lr, mul, nrm, on, pad, plant, plate, pose, rod, sin, trunk, tube, two, type Part, type Pose, type Rig, type Trunk, type V } from './base';
import { lying } from './pecho';

/** Disco apoyado en la cabeza con una toalla entremedio. `f`, `z` = hacia dónde mira, en ejes de la cabeza; `lean` = cuánto se carga hacia la coronilla; `gap` = distancia del centro a la piel. */
function weight(t: Trunk, f: number, z: number, lean: number, gap: number, slide: number, r = 11): { G: Part[]; n: V; m: V; face: V } {
  const n = nrm(on([0, 0, 0], t.H, f * cos(lean), sin(lean), z * cos(lean))), m = nrm(flat(t.H.u, n)), W = 3.4, T = 1.5, c = add(add(t.hd, n, gap + T + W / 2 - 0.3), m, slide), k = add(add(t.hd, n, gap + T / 2 - 0.3), m, slide - 2);
  return { n, m, face: add(c, n, W / 2), G: [plate(c, n, r, W), { k: 'box', c: k, x: m, y: n, s: [15, T, 17], m: 'bag' }] };
}
/** Mano abierta que sostiene el disco por su cara de afuera: `y` = hacia dónde van los dedos. */
const palm = (q: { n: V; m: V; face: V }, side: V, s: number, a: number, y: V): { hw: V; ho: number[] } => ({ hw: add(add(add(q.face, q.n, 4.3), side, s * a), q.m, -1), ho: [...nrm(flat(y, q.n)), ...q.n] });

/** Asiento sin respaldo. */
const stool = (): Part[] => [pad([-16, 43, 0], [20, 43, 0], [0, 1, 0], 34, 7), tube([2, 36, 0], [2, 4, 0], 6.5), tube([-16, 2.6, 0], [20, 2.6, 0], 5.4), tube([-14, 2.6, -20], [-14, 2.6, 20], 5.2), tube([18, 2.6, -12], [18, 2.6, 12], 5.2)];

export const CUELLO: Record<string, Rig> = {
  neck_flex: { cam: [-24, 62], hand: 'open', at(u) {
    // la cabeza sale del banco: solo se dobla el cuello, el pecho no se mueve
    const P0 = lying({ h: [0, lr(-16, 44, u), 0], s: two(() => [1, 1, -1]) }), t = trunk(P0), q = weight(t, 1, 0, 14, 9.6, 5), h = two(s => palm(q, t.H.z, s, 6.4, add(mul(q.m, 0.9), t.H.z, -s * 0.45)));
    return { P: { ...P0, hw: h.map(x => x.hw), ho: h.map(x => x.ho), ed: two(s => add(add(mul(t.C.z, s * 0.6), t.C.f, 1), t.C.u, -0.1)) }, G: [...q.G, ...bench(t.nk[0] + 3.5, 27)] };
  } },
  neck_ext: { cam: [28, 70], hand: 'open', at(u) {
    // boca abajo: la cabeza baja mirando el piso y vuelve a quedar en línea con la espalda
    const y = 43, P0 = pose({ p: [0, y + 9.4, 0], r: [0, 89, 0], c: [0, -5, 0], h: [0, lr(38, -12, u), 0], fw: two(s => [-81, y + 5.6, s * 8]), td: two(s => [-0.62, -0.78, s * 0.06]), kd: two(s => [0, -1, s * 0.1]), s: two(() => [-1, 2, -1]) }), t = trunk(P0), q = weight(t, -1, 0, 10, 10.35, 4), h = two(s => palm(q, t.H.z, s, 6.6, add(mul(q.m, 0.5), t.H.z, -s)));
    return { P: { ...P0, hw: h.map(x => x.hw), ho: h.map(x => x.ho), ed: two(s => add(add(mul(t.C.z, s), t.C.f, 0.1), t.C.u, 0.35)) }, G: [...q.G, ...bench(-64, t.nk[0] - 5, y)] };
  } },
  neck_side: { cam: [26, 66], hand: ['open', 'loose'], at(u) {
    // de lado: la oreja sube hacia el hombro de arriba
    const y = 43, P0 = pose({ p: [0, y + 16.2, 0], r: [-90, 0, -90], c: [0, 0, 9], h: [0, 0, lr(-26, 24, u)], s: [[1, 0, 0], [6, 0, -6]], fw: [[-79, y + 15.4, 6], [-79.5, y + 6, 4]], td: [[-0.3, -0.05, 1], [-0.3, 0, 1]], kd: [[0.1, 0, 1], [0.1, 0, 1]] }), t = trunk(P0), sh = t.sh, q = weight(t, 0, 1, 12, 8.4, 4), h = palm(q, t.H.f, 1, -1, add(mul(q.m, 0.6), t.H.f, -0.85));
    return { P: { ...P0, hw: [h.hw, [sh[1][0] - 5, 13, 33]], ho: [h.ho, [0.05, -1, 0.05, 0.2, 0, 1]], ed: [add(mul(t.C.f, 0.75), t.C.z, 0.8), [-0.1, 0.6, 1]] }, G: [...q.G, ...bench(-66, t.nk[0] - 3, y)] };
  } },
  neck_harness: { cam: [34, 80], hand: 'open', skip: ['quieto'], at(u) {
    const P0 = pose({ p: [0, 52.6, 0], r: [0, 25, 0], c: [0, 21, 0], h: [0, lr(30, -22, u), 0], ...plant(21, 14, 40), kd: two(s => [1, 1, s * 0.3]), s: two(() => [3, 1, 0]) }), t = trunk(P0);
    return { P: { ...P0, hw: two(s => [36.5, 62.6, s * 18.5]), ho: two(s => [0.93, -0.25, -s * 0.3, 0.25, 0.97, 0]), ed: two(s => [-0.35, 0.2, s]) }, G: [...harness(t), ...stool()] };
  } },
  neck_iso: { cam: [52, 80], hand: 'open', at(u) {
    // frente, costados y atrás: las manos dan la vuelta y la cabeza empuja sin moverse
    const k = u < 1 ? 0 : u < 2 ? u - 1 : u < 3 ? 1 : u < 4 ? u - 2 : u < 5 ? 2 : 2 * (6 - u), go = u < 1 || (u >= 2 && u < 3) || (u >= 4 && u < 5) ? 0 : Math.sin(Math.PI * (u - Math.floor(u))), f = u - Math.floor(u), push = Math.sin(Math.PI * f) ** 0.5, az = k < 1 ? lr(30, 90, k) : lr(90, 154, k - 1), front = u < 1 ? push : 0, side = u >= 2 && u < 3 ? Math.sin(2 * Math.PI * f) : 0, back = u >= 4 && u < 5 ? push : 0;
    const P0 = pose({ p: [0, 52.6, 0], r: [0, 1, 0], c: [0, 1, 0], h: [0, 1.6 * front - 1.6 * back, 2.2 * side], ...plant(17, 14, 40), kd: two(s => [1, 1, s * 0.25]), s: two(() => [lr(2, -1, k / 2), lr(0, 3, k / 2), lr(-1, 0, k / 2)]) }), t = trunk(P0), R = skin(az) + 4.2 + 5 * go;
    // los dedos apuntan hacia arriba adelante, hacia atrás en los costados y se juntan en la nuca
    const at3 = (a: number, b: number, c: number) => (k < 1 ? lr(a, b, k) : lr(b, c, k - 1)), inn = at3(-12, 55, 85), n = two(s => nrm(on([0, 0, 0], t.H, cos(az), 0, s * sin(az)))), Y = two(s => nrm(on([0, 0, 0], t.H, -sin(az) * sin(inn), cos(inn), s * cos(az) * sin(inn))));
    return { P: { ...P0, hw: n.map((x, i) => add(add(add(t.hd, x, R), t.H.u, at3(4, 3, 1.5)), Y[i], -1)), ho: n.map((x, i) => [...Y[i], ...x]), ed: two(s => on([0, 0, 0], t.C, at3(0.56, 0.6, 0.33), at3(-0.5, -0.34, 0.26), s * at3(0.66, 0.72, 0.91))) }, G: stool() };
  } },
};

/** Radio de la cabeza a la altura de la frente, cada 22,5° desde adelante. */
const RING = [9.2, 9.2, 8.4, 7.7, 7.8, 8.4, 9.3, 10.1, 10.1];
const skin = (az: number) => { const x = cl(Math.abs(az), 0, 180) / 22.5, i = Math.min(7, Math.floor(x)); return lr(RING[i], RING[i + 1], x - i); };
/** Arnés: banda alrededor de la frente, dos correas por arriba y las cadenas que bajan hasta el disco. */
function harness(t: Trunk): Part[] {
  const G: Part[] = [], P = (f: number, u: number, z: number) => on(t.hd, t.H, f, u, z), strap = (l: V[], up: (i: number) => V, w = 2.6) => l.forEach((p, i) => { if (i) G.push(tube(l[i - 1], p, 0.7, 'belt', w, up(i))); }), U = 4;
  strap(Array.from({ length: 25 }, (_, i) => { const a = i * 15, r = skin(a > 180 ? 360 - a : a) + 0.5; return P(cos(a) * r, U, sin(a) * r); }), () => t.H.u);
  const over = [9.1, 9.9, 10.4, 10.6, 10.7], fb = [9.9, 10.3, 10.4, 10.5, 10.7, 11.1, 11.3, 11.2, 10.8]; strap([-1, 1].flatMap(s => { const l = over.map((r, i) => { const a = 27 + i * 15.75; return P(0, sin(a) * (r + 0.4), s * cos(a) * (r + 0.4)); }); return s < 0 ? l : l.reverse().slice(1); }), () => t.H.f); strap(fb.map((r, i) => { const a = 25 + i * 16.25; return P(cos(a) * (r + 0.4), sin(a) * (r + 0.4), 0); }), () => t.H.z);
  const w: V = add(P(3, U, 0), [0, -1, 0], 37); for (const s of [1, -1]) { const a = P(3, U - 1, s * 8.6); G.push(disc(a, t.H.z, 1.5, 1, 'steel'), rod(a, add(w, [0, 0, 1], s * 0.8), 0.55, 'steel')); } G.push(plate(add(w, [0, -1, 0], 3), [0, 0, 1], 11, 3.4)); return G;
}
export type { Pose };
