/* Los fierros del gimnasio como datos: el visor los dibuja y la prueba de física revisa que nadie los atraviese.
   Medidas en cm, en ejes del mundo (X adelante, Y arriba, Z derecha). */
import { add, cross, dir, dot, flat, len, mix3, mul, nrm, sub, turn, v, type V } from './solve';

export type Mat = 'steel' | 'iron' | 'plate' | 'plate2' | 'pad' | 'frame' | 'cable' | 'bag' | 'rope' | 'belt';
interface Base { m: Mat; /** queda fuera del encuadre: se puede cortar en la foto */ far?: 1; /** cede al apoyarse, aunque no sea acolchado */ soft?: 1 }
export type Part = Base & (
  /** fierro redondo */ | { k: 'rod'; a: V; b: V; r: number }
  /** perfil cuadrado */ | { k: 'tube'; a: V; b: V; w: number; d: number; up: V }
  /** caja de bordes redondos: centro, eje largo, eje del grosor y medidas (largo, grosor, ancho) */ | { k: 'box'; c: V; x: V; y: V; s: V }
  /** rueda: centro, eje, radio y ancho */ | { k: 'disc'; c: V; n: V; r: number; w: number }
  /** disco de pesas */ | { k: 'plate'; c: V; n: V; r: number; w: number }
  /** barra cargada: centro, eje hacia la derecha y dirección del quiebre (solo barra Z) */ | { k: 'bar'; c: V; n: V; t: BarKind; e: V }
  /** mancuerna: centro y eje */ | { k: 'db'; c: V; n: V; r: number }
  /** pesa rusa: centro del mango, eje del mango, hacia dónde cuelga y radio de la bola */ | { k: 'kb'; c: V; n: V; d: V; r: number });
export type BarKind = 'bb' | 'bbl' | 'ez';
/** Mitad del largo útil, largo total y radio de los discos de cada barra. */
export const BAR: Record<BarKind, { inner: number; half: number; r: number }> = { bb: { inner: 50, half: 98, r: 22.5 }, bbl: { inner: 44, half: 68, r: 15.5 }, ez: { inner: 30, half: 56, r: 13.5 } };
/** Quiebres de la barra Z: distancia al centro y desvío. Las manos van en el tramo inclinado, a 18 del centro. */
export const EZ = [[0, 0], [5, 0], [13, -2.9], [23, 0.75], [30, 0.75]], EZ_AT = 18, EZ_OFF = -1.08, EZ_TILT = 0.365;
export const DB = { half: 13.4, r: 6.4 };
const UP: V = [0, 1, 0], ZA: V = [0, 0, 1];

export const rod = (a: V, b: V, r = 1.4, m: Mat = 'steel'): Part => ({ k: 'rod', a, b, r, m });
export const tube = (a: V, b: V, w = 5, m: Mat = 'frame', d = w, up?: V): Part => ({ k: 'tube', a, b, w, d, m, up: up || (Math.abs(nrm(sub(b, a))[1]) > 0.9 ? [1, 0, 0] : UP) });
export const box = (c: V, s: V, m: Mat = 'pad', x: V = [1, 0, 0], y: V = UP): Part => ({ k: 'box', c, s, x, y, m });
/** Acolchado: `a` y `b` son los extremos de su cara de apoyo, `n` hacia dónde mira esa cara. */
export const pad = (a: V, b: V, n: V, w = 28, th = 6.5, m: Mat = 'pad'): Part => { const x = nrm(sub(b, a)), y = nrm(flat(n, x)); return { k: 'box', c: add(mix3(a, b, 0.5), y, -th / 2), x, y, s: [len(sub(b, a)), th, w], m }; };
export const disc = (c: V, n: V, r: number, w: number, m: Mat = 'iron'): Part => ({ k: 'disc', c, n, r, w, m });
export const plate = (c: V, n: V, r: number, w: number, m: Mat = 'plate'): Part => ({ k: 'plate', c, n, r, w, m });
export const bar = (c: V, t: BarKind = 'bb', tilt = 0, e: V = [1, 0, 0]): Part => ({ k: 'bar', c, t, m: 'steel', n: [0, Math.sin(tilt), Math.cos(tilt)], e });
export const db = (c: V, n: V, r = DB.r): Part => ({ k: 'db', c, n: nrm(n), r, m: 'iron' });
/** Pesa rusa: el centro de la bola queda a `r + KB` del mango. */
export const KB = 6.4;
export const kb = (c: V, n: V, d: V, r = 9): Part => { const y = nrm(d); return { k: 'kb', c, d: y, n: nrm(flat(n, y)), r, m: 'iron' }; };
export const far = (l: Part[]): Part[] => l.map(p => ({ ...p, far: 1 as const }));

/** Rodillo acolchado a lo ancho. */
export const roller = (c: V, half: number, r = 5): Part => ({ k: 'disc', c, n: ZA, r, w: half * 2, m: 'pad' });
/** Banco plano: de x0 a x1, con la cara de arriba en y. */
export function bench(x0: number, x1: number, y = 43, w = 29, z = 0): Part[] {
  const f = (x: number): Part[] => [tube([x, y - 7, z], [x, 4.5, z], 6), tube([x, 2.6, z - 21], [x, 2.6, z + 21], 5.2)]; return [pad([x0, y, z], [x1, y, z], UP, w, 7), tube([x0 + 14, y - 9.4, z], [x1 - 12, y - 9.4, z], 5), ...f(x0 + 18), ...f(x1 - 15)];
}
/** Banco con respaldo: `hip` = donde quiebra, respaldo a `ang` grados del piso (hacia atrás), asiento inclinado `seat` grados. */
export function incline(hip: V, ang: number, back = 78, seat = 34, tip = 12): Part[] {
  const u: V = [-Math.cos(ang * Math.PI / 180), Math.sin(ang * Math.PI / 180), 0], n: V = [u[1], -u[0], 0], q: V = [Math.cos(tip * Math.PI / 180), Math.sin(tip * Math.PI / 180), 0], m: V = [-q[1], q[0], 0], top = add(hip, u, back), mid = add(add(hip, u, back * 0.6), n, -9.5), h2 = add(hip, m, -9);
  return [pad(add(hip, u, 2), top, n, 29, 7), pad(add(hip, q, 1), add(hip, q, seat), m, 31, 7), tube(add(add(hip, u, 8), n, -9.2), add(add(hip, u, back - 9), n, -9.2), 5), tube(mid, [mid[0] + 2, 4, 0], 5.5), tube([h2[0] + 16, h2[1] + 2, 0], [h2[0] + 18, 4, 0], 6), tube([mid[0] + 2, 3, 0], [h2[0] + 18, 3, 0], 5.5), tube([mid[0] + 2, 2.6, -24], [mid[0] + 2, 2.6, 24], 5.2), tube([h2[0] + 18, 2.6, -18], [h2[0] + 18, 2.6, 18], 5.2)];
}
/** Polea: rueda con su soporte. `n` = eje de la rueda, `back` = de dónde cuelga. */
export const pulley = (c: V, n: V = ZA, back: V = [1, 0, 0], r = 5): Part[] => [disc(c, n, r, 2.4, 'iron'), disc(c, n, 1.6, 4.4, 'steel'), tube(add(add(c, back, 0.5), n, 2.6), add(add(c, back, r + 5), n, 2.6), 1, 'frame', 4.5, n), tube(add(add(c, back, 0.5), n, -2.6), add(add(c, back, r + 5), n, -2.6), 1, 'frame', 4.5, n)];
/** Cable desde la polea hasta donde se toma; sale por el borde de la rueda. */
export const cable = (from: V, to: V): Part => rod(from, to, 0.42, 'cable');
/** Pila de pesas: `lift` = cuánto subió, `n` = placas que se levantan. */
export function stack(x: number, z: number, lift: number, face: V = [1, 0, 0], n = 6, H = 196): Part[] {
  const side = nrm(cross(face, UP)), l: Part[] = [], up = Math.max(0, lift); for (const s of [1, -1]) l.push(rod(add([x, 6, z], side, s * 8.5), add([x, H, z], side, s * 8.5), 1.1)); for (let i = 0; i < 13; i++) l.push(box([x, 9 + i * 4.7 + (i >= 13 - n ? up : 0), z], [10, 4.2, 25], i === 13 - n ? 'plate2' : 'iron', face)); l.push(rod([x, 9 + 13 * 4.7 + up - 3, z], [x, H, z], 0.42, 'cable')); return l;
}
/** Torre de polea: columna, base y pila. La columna queda en (x, z) y mira hacia `face`. */
export function tower(x: number, z: number, lift: number, face: V, H = 206): Part[] {
  const b = mul(face, -1), side = nrm(cross(face, UP)), at = (k: number, s: number, y: number): V => add(add([x, y, z], b, k), side, s); return far([tube([x, 0, z], [x, H, z], 7), tube(at(26, 0, 0), at(26, 0, H), 7), tube(at(-3, 0, H), at(29, 0, H), 7), tube(at(-6, 0, 3), at(34, 0, 3), 6), tube(at(0, -24, 2.6), at(0, 24, 2.6), 5.2), tube(at(26, -24, 2.6), at(26, 24, 2.6), 5.2), ...stack(at(13, 0, 0)[0], at(13, 0, 0)[2], lift, face, 6, H - 4)]);
}
/** Manilla de una mano: tubo, cinta y mosquetón; el cable sigue hasta `to`. */
export function handle(h: V, T: V, to: V): Part[] { const t = nrm(T), d = nrm(sub(to, h)), k = add(h, d, 15); return [rod(add(h, t, 6.8), add(h, t, -6.8), 1.6), rod(add(h, t, 6.2), k, 0.55, 'rope'), rod(add(h, t, -6.2), k, 0.55, 'rope'), rod(k, add(k, d, 3), 0.9), cable(add(k, d, 3), to)]; }
/** Cuerda de tríceps: del nudo central a cada puño, con el tope en la punta. `T` = pulgar de cada mano. */
export function rope(hs: V[], Ts: V[], to: V, knot: V): Part[] { const l: Part[] = [disc(knot, nrm(sub(to, knot)), 1.9, 3.4, 'steel'), cable(knot, to)]; hs.forEach((h, i) => { const t = nrm(Ts[i]), a = add(h, t, 5.5), b = add(h, t, -7.6); l.push(rod(knot, a, 1.25, 'rope'), rod(a, b, 1.25, 'rope'), disc(b, t, 2.5, 3.2, 'iron')); }); return l; }
/** Barra corta de polea con su gancho al centro. */
export const shortBar = (a: V, b: V, to: V, r = 1.5): Part[] => { const c = mix3(a, b, 0.5), d = nrm(sub(to, c)); return [rod(a, b, r), rod(c, add(c, d, 7), 0.9), cable(add(c, d, 7), to)]; };
/** Discos cargados en un fierro lateral: centro, eje y radios. */
export const horn = (c: V, n: V, r = 20, k = 2): Part[] => [rod(add(c, n, -4), add(c, n, 6 + k * 5), 2.4), ...Array.from({ length: k }, (_, i) => plate(add(c, n, 3 + i * 5), n, r - i * 3, 4.4, i % 2 ? 'plate2' : 'plate'))];
export { add, cross, dir, dot, flat, len, mix3, mul, nrm, sub, turn, v, type V };
