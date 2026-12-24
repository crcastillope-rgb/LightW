/* Con qué se arma cada ejercicio: apoyos fijos, equilibrio, agarres y las piezas del gimnasio.
   Nada se dibuja a ojo: se fijan pies, manos y fierros, y el cuerpo se calcula para que calce. */
import { ANKLE, pose, type Pose } from '../freepose';
import { bar, type BarKind, type Part } from '../gear';
import { add, balance, cross, dir, dot, flat, HIP, joints, len, mix3, mul, nrm, RAD, sub, trunk, turn, type Trunk, type V } from '../solve';
export * from '../gear';
export { ANKLE, balance, HIP, joints, pose, RAD, trunk, type Pose, type Trunk };

export interface Env { /** discos por lado que pide el juego */ load: number[] | null; /** inclinación de la barra, en radianes */ tilt: number }
export interface Shot { P: Pose; G: Part[] }
export type Hand = 'grip' | 'open' | 'loose';
export interface Rig {
  /** cámara: ángulo (0 = de lado, 90 = de frente, 180 = del otro lado, -90 = de espalda) y altura (90 = a la altura del cuerpo, 0 = desde arriba) */ cam: [number, number];
  /** cómo van las manos: [derecha, izquierda] */ hand?: Hand | [Hand, Hand];
  /** cuánto se levanta el piso por la colchoneta */ mat?: number;
  /** cuerpo y piezas en el momento `u` (ver phaseAt) */ at(u: number, e: Env): Shot;
  /** para la prueba de física: peso que mueve, en kilos y dónde; y si está de pie sin apoyo */ kg?: (s: Shot) => number[][]; stand?: 1; /** revisiones que no aplican: mano, cuerpo, quieto, peso, pista (el piso se mueve con el pie) */ skip?: string[];
}
export const STILL: Env = { load: null, tilt: 0 };
/** Derecha e izquierda a la vez: `s` = 1 a la derecha, -1 a la izquierda. */
export const two = <T>(f: (s: number, i: number) => T): T[] => [f(1, 0), f(-1, 1)];
export const lr = (a: number, b: number, u: number) => a + (b - a) * u;
export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
/** 0 antes de `a`, 1 después de `b`, suave entremedio. */
export const ramp = (u: number, a: number, b: number) => sm((u - a) / (b - a));
export const sin = (d: number) => Math.sin(d * RAD), cos = (d: number) => Math.cos(d * RAD);
/** Busca `x` entre a y b tal que f(x) = 0 (f crece o decrece sin devolverse). */
export function solve(f: (x: number) => number, a: number, b: number): number { let fa = f(a); for (let k = 0; k < 26; k++) { const m = (a + b) / 2, fm = f(m); if (fm > 0 === fa > 0) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }

/** De una pose a otra: `b` dice solo lo que cambia. */
export function blend(a: Pose, b: Partial<Pose>, u: number): Pose { const m = (x: any, y: any): any => (typeof x === 'number' && typeof y === 'number' ? x + (y - x) * u : Array.isArray(x) && Array.isArray(y) ? x.map((q, i) => (i < y.length ? m(q, y[i]) : q)) : x), o: any = { ...a }; for (const k in b) o[k] = m((a as any)[k], (b as any)[k]); return o; }

// ---- pies ----
/** Punta del pie plano, con el empeine derecho hacia arriba. */
export const flatFoot = (out: number, s: number): number[] => [...dir(out, 0, s), 0, 1, 0];
/** Pies planos y fijos: mitad del ancho, punta hacia afuera y posición. */
export const plant = (st = 12, out = 12, x = 0, y = ANKLE): Pick<Pose, 'fw' | 'td' | 'kd'> => ({ fw: two(s => [x, y, s * st]), td: two(s => flatFoot(out, s)), kd: two(s => dir(out + 6, 8, s)) });
/** Pie apoyado en la punta: `ball` = donde apoya, `p` = grados que baja la punta respecto del talón (negativo = talón más abajo). */
export function tip(ball: V, p: number, out = 0, s = 1, az = 0): { an: V; toe: V; bend: number } { const h = dir(az + out * s, 0), t: V = [h[0] * cos(p), -sin(p), h[2] * cos(p)], n: V = [h[0] * sin(p), cos(p), h[2] * sin(p)]; return { an: add(add(ball, t, -10.5), n, 7.05), toe: t, bend: Math.min(66, p) }; }
/** Pierna por ángulos desde la cadera: muslo (0 = abajo, 90 = adelante), rodilla doblada, apertura y punta estirada (0 = pie en 90° con la canilla). */
export function leg(hip: V, th: number, kn: number, s: number, out = 5, pf = 0): { an: V; kd: V; toe: V; knee: V } {
  const h = dir(out, 0, s), at = (a: number): V => [h[0] * sin(a), -cos(a), h[2] * sin(a)], fr = (a: number): V => [h[0] * cos(a), sin(a), h[2] * cos(a)], knee = add(hip, at(th), 42), an = add(knee, at(th - kn), 40); return { an, knee, kd: fr(th), toe: add(mul(fr(th - kn), cos(pf)), at(th - kn), sin(pf)) };
}
export const legs = (l: { an: V; kd: V; toe: V }[]): Pick<Pose, 'fw' | 'td' | 'kd'> => ({ fw: l.map(x => x.an), td: l.map(x => x.toe), kd: l.map(x => x.kd) });
/** Altura de la cadera para que la pierna mida `d` de cadera a tobillo. */
export const hipY = (x: number, d: number, an: number[], z = HIP) => an[1] + Math.sqrt(Math.max(0, d * d - (x - an[0]) ** 2 - (Math.abs(an[2]) - z) ** 2));
/** De pie con los dos pies fijos: la cadera se corre hasta que el peso, con lo que carga, cae en la mitad del pie. */
export function stand(o: { st?: number; out?: number; d?: number; at?: number }, body: (P: Pose) => Partial<Pose>, kg: (P: Pose) => number[][] = () => []): Pose {
  const f = plant(o.st ?? 12, o.out ?? 12), an = f.fw![0] as number[]; return balance(x => { const P = pose({ ...f, p: [x, hipY(x, o.d ?? 81.4, an), 0] }); return { ...P, ...body(P) }; }, o.at ?? 5, kg);
}

/** Un pie adelante y otro atrás, apoyado en la punta: posición de cada uno, `heel` = cuánto levanta el talón de atrás. `f` = qué lado va adelante. */
export function split(front: number, back: number, st: number, heel: number, f = 1, out = 6): Pick<Pose, 'fw' | 'td' | 'kd' | 'b'> {
  const l = two(s => (s === f ? { an: [front, ANKLE, s * st] as V, toe: flatFoot(out, s), bend: 0 } : tip([back, 0.05, s * st], heel, out, s))); return { fw: l.map(x => x.an), td: l.map(x => x.toe), kd: two(s => dir(out + 4, 8, s)), b: l.map(x => x.bend) };
}
/** Arco de un brazo o de una máquina: gira de `d0` a `d1` sin acortarse. `n` = eje del giro; en un vuelo es hacia donde apunta el pulgar derecho. */
export function arc(d0: V, d1: V): { n: V; at: (u: number) => V; deg: number } { const a = nrm(d0), b = nrm(d1), n = nrm(cross(a, b)), deg = Math.acos(cl(dot(a, b), -1, 1)) / RAD; return { n, deg, at: u => turn(a, n, deg * u) }; }

// ---- manos ----
/** Hacia dónde apunta el pulgar en una barra que va de lado a lado: prono (palma hacia abajo o adelante), supino o neutro. `w` = muñeca hacia atrás, en grados. */
export const prone = (w = 0) => two(s => [0, 0, -s, w]);
export const supine = (w = 0) => two(s => [0, 0, s, w]);
export const neutral = (T: V = [1, 0, 0], w = 0) => two(() => [...T, w]);
/** Manos en una barra centrada en `c`, a `g` del centro, con la barra inclinada `tilt`. */
export const onBar = (c: V, g: number, tilt = 0): V[] => two(s => [c[0], c[1] + s * g * Math.sin(tilt), c[2] + s * g * Math.cos(tilt)]) as V[];
export const theBar = (c: V, e: Env, t: BarKind = 'bb', camber?: V): Part => bar(c, t, e.tilt, camber);
export const mid = (a: V, b: V) => mix3(a, b, 0.5);
/** Punto en ejes del pecho o de la pelvis: adelante, arriba, a la derecha. */
export const on = (o: V, F: { f: V; u: V; z: V }, f: number, u: number, z = 0): V => add(add(add(o, F.f, f), F.u, u), F.z, z);
/** Hombros de una pose que todavía no tiene brazos. */
export const shoulders = (P: Pose): V[] => trunk(P).sh;
/** Dónde queda el codo si el brazo cuelga a `a` grados hacia adelante y `o` hacia afuera. */
export const elbow = (sh: V, s: number, a = 0, o = 6): V => add(sh, [sin(a) * cos(o), -cos(a) * cos(o), s * sin(o)], 29);
/** Mano al final de un antebrazo que sale del codo hacia `d`. */
export const fist = (el: V, d: V): V => add(el, nrm(d), 30.8);
/** Hacia dónde sale el codo para que quede justo en `el`. Con el brazo estirado eso no dice nada, y ahí manda `hint` (por defecto, hacia atrás). */
export const toward = (sh: V[], el: V[], hw: V[], hint: V | V[] = [-1, 0, 0]): V[] => el.map((e, i) => { const n = nrm(sub(hw[i], sh[i])), o = flat(sub(e, sh[i]), n), h = (Array.isArray(hint[0]) ? hint[i] : hint) as V; return add(o, h, Math.max(0, 5 - len(o))); });
export { flat };
