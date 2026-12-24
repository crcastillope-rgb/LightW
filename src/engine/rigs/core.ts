/* Abdomen: en el piso y colgado. */
import { add, ANKLE, cos, flatFoot, leg, lr, mul, nrm, on, pad, pose, prone, ramp, rod, shoulders, sin, trunk, two, type Pose, type Rig, type V } from './base';
import { hang, TOP } from './espalda';
import { planche } from './pecho';
import { tube, far, type Part } from './base';

const posts = (): Part[] => [rod([0, TOP, -58], [0, TOP, 58], 1.7), ...far(two(s => [tube([0, 0, s * 58], [0, TOP + 5, s * 58], 7), tube([-34, 2.8, s * 58], [34, 2.8, s * 58], 6), tube([0, 34, s * 58], [-28, 5, s * 58], 4.6), tube([0, 34, s * 58], [28, 5, s * 58], 4.6)]).flat())];
/** Colgado con los brazos estirados: al subir las piernas la cadera se va atrás, para que el peso siga bajo la barra. */
const raise = (u: number, th: [number, number], kn: [number, number], curl: number): Pose => { const g = 27, t = ramp(u, 0.1, 1); return hang(g, () => ({ r: [0, lr(-2, -curl, t), 0], c: [0, lr(-1, curl * 0.72, t), 0], h: [0, lr(-2, 6, t), 0], s: two(() => [0, 4.2, -1.5]), g: prone(0), ed: two(s => [0.3, -0.6, s]) }), -58.4, P => two((s, i) => leg(trunk(P).hip[i], lr(th[0], th[1], u), lr(kn[0], kn[1], u), s, 2, lr(24, 14, u)))); };

export const CORE: Record<string, Rig> = {
  crunch: { cam: [34, 62], hand: 'loose', mat: 2, at(u) {
    // se despegan los hombros; la espalda baja no se mueve del piso
    const P0 = pose({ p: [18, 11.3, 0], r: [0, -89, 0], c: [0, lr(0, 38, u), 0], h: [0, lr(2, 12, u), 0], fw: two(s => [60, ANKLE, s * 13]), td: two(s => flatFoot(8, s)), kd: two(s => [0.2, 1, s * 0.12]), s: two(() => [1.5, 1, -1]) }), t = trunk(P0), hw = two(s => on(t.nk, t.H, 0.5, 15.5, s * 12.2)), Y = two(s => nrm(add(add(mul(t.H.u, 0.42), t.H.f, -0.62), t.H.z, -s * 0.5)));
    return { P: { ...P0, hw, ho: two((s, i) => [...Y[i], ...add(mul(t.H.z, s), t.H.f, -0.35)]), ed: two(s => add(add(mul(t.C.z, s), t.C.f, 0.42), t.C.u, 0.12)) }, G: [pad([-66, 0, 0], [80, 0, 0], [0, 1, 0], 66, 2)] };
  } },
  plank: { cam: [30, 74], skip: ['quieto', 'mano'], at(u) {
    // solo se respira: el cuerpo no se mueve
    const P0 = planche(33.6 + 0.7 * u, [-86, 0, 8], { s: two(() => [lr(2.4, 3.4, u), 0, 0]), h: [0, -8, 0] }), sh = shoulders(P0), x = -86 + 128.8, hw = two(s => [x + 30.6, 4.5, s * 13] as V); void sh; return { P: { ...P0, c: [0, lr(0, 1.6, u), 0], hw, g: two(() => [0, 1, 0, 0]), ed: two(() => [0.02, -1, 0]) }, G: [] };
  } },
  leg_raise: { cam: [42, 80], at: u => ({ P: raise(u, [4, 92], [6, 9], 19), G: posts() }) },
  knee_raise: { cam: [42, 80], at: u => ({ P: raise(u, [6, 116], [14, 122], 26), G: posts() }) },
};
void cos; void sin;
