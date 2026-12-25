/* Revisión física de un ejercicio: arma el maniquí de verdad (la misma malla del visor) y mide si algo no podría pasar en un gimnasio.
   La usan tests/fisica.test.ts y, para mirar los números, node tools/render/fisica.mjs [ids…] */
import * as THREE from 'three';
import { decode, geometry, mirror } from '../src/engine/athlete';
import { BAR, DB, KB, type Part } from '../src/engine/gear';
import type { Pose } from '../src/engine/freepose';
import type { Anim } from '../src/engine/pose';
import { phaseAt } from '../src/engine/pose';
import { bi, Poser, restOf, SPINE, spined } from '../src/engine/poser';
import { RIGS, STILL, type Shot } from '../src/engine/rigs';
import { bendable, FULL } from '../src/engine/shoe';
import { com, cross, dot, joints, len, LEN, nrm, sub, type V } from '../src/engine/solve';

const SOFT = new Set(['pad', 'bag', 'rope', 'belt']);
/** Distancia con signo de un punto a un cuerpo simple; negativa = adentro. */
type Solid = { soft: boolean; name: string; i: number; c: V; ax: V[]; h: V; round: boolean; r: number };
export function solids(p: Part, i: number): Solid[] {
  const soft = !!p.soft || SOFT.has(p.m), S = (name: string, c: V, y: V, half: number, r: number): Solid => ({ soft, name, i, c, ax: [y], h: [half, 0, 0], round: true, r }), mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], off = (c: V, n: V, k: number): V => [c[0] + n[0] * k, c[1] + n[1] * k, c[2] + n[2] * k];
  if (p.k === 'rod') return p.r < 0.7 ? [] : [S('fierro', mid(p.a, p.b), nrm(sub(p.b, p.a)), len(sub(p.b, p.a)) / 2, p.r)];
  if (p.k === 'disc' || p.k === 'plate') return [S(p.k === 'disc' ? 'rueda' : 'disco', p.c, nrm(p.n), p.w / 2, p.r)];
  if (p.k === 'db') return [S('mancuerna', off(p.c, p.n, 9.6), p.n, 3.8, p.r), S('mancuerna', off(p.c, p.n, -9.6), p.n, 3.8, p.r)];
  if (p.k === 'kb') return [S('pesa rusa', off(p.c, p.d, p.r + KB), p.d, p.r * 0.78, p.r * 0.84)];
  if (p.k === 'bar') { const b = BAR[p.t]; return [S('barra', p.c, p.n, b.inner, 1.4), ...[1, -1].map(s => S('disco de la barra', off(p.c, p.n, s * (b.inner + 6.5)), p.n, 5.2, b.r))]; }
  if (p.k === 'tube') { const y = nrm(sub(p.b, p.a)), z = nrm(off(p.up, y, -dot(p.up, y))), x = cross(y, z); return [{ soft, name: 'tubo', i, c: mid(p.a, p.b), ax: [x, y, z], h: [p.w / 2, len(sub(p.b, p.a)) / 2, p.d / 2], round: false, r: 0 }]; }
  const z = cross(p.x, p.y); return [{ soft, name: 'cojín o caja', i, c: p.c, ax: [p.x, p.y, z], h: [p.s[0] / 2, p.s[1] / 2, p.s[2] / 2], round: false, r: 0 }];
}
function dist(s: Solid, x: number, y: number, z: number): number {
  const a = x - s.c[0], b = y - s.c[1], c = z - s.c[2];
  if (s.round) { const n = s.ax[0], t = a * n[0] + b * n[1] + c * n[2], d = Math.sqrt(Math.max(0, a * a + b * b + c * c - t * t)) - s.r, e = Math.abs(t) - s.h[0]; return d > 0 && e > 0 ? Math.hypot(d, e) : Math.max(d, e); }
  let m = -1e9, o = 0; for (let k = 0; k < 3; k++) { const n = s.ax[k], q = Math.abs(a * n[0] + b * n[1] + c * n[2]) - s.h[k]; if (q > 0) o += q * q; if (q > m) m = q; } return o > 0 ? Math.sqrt(o) : m;
}
export interface Report { id: string; /** giro más brusco entre dos cuadros (1/180 del ciclo), en grados */ giro: number; giroEn: string; /** cuánto le falta al brazo o a la pierna para llegar, en cm */ corto: number; cortoEn: string; /** cuánto se mete en fierros y en cojines, en cm */ duro: number; duroEn: string; blando: number; blandoEn: string; /** punto más bajo del cuerpo y de las suelas */ piso: number; suela: number; /** manos que no tienen nada en el puño */ mano: number; manoEn: string; /** centro de gravedad respecto del pie: [mínimo, máximo] y de lado */ peso: number[]; /** brazo dentro del tronco, en cm */ cuerpo: number; cuerpoEn: string; /** recorrido de manos y pies */ mueve: number; /** qué cojines toca y a qué distancia queda cada uno */ toca: Record<string, number>; /** muñeca más doblada, codo y rodilla más cerrados */ ang: { muneca: number; codo: number; rodilla: number }; /** pie plantado que resbala, en cm */ resbala: number; pasa: number }
export interface Probe { /** punto más bajo del cuerpo y de cada suela */ piso: number; suela: number[]; q: THREE.Quaternion[] }
export interface Lab { audit(id: string, A: Anim, opt?: { fast?: boolean }): Report; /** una pose suelta (los juegos) */ probe(P: Pose): Probe; /** el giro más brusco entre dos cuadros y en qué hueso */ turn(a: THREE.Quaternion[], b: THREE.Quaternion[]): [number, string] }
export function lab(mod: { meta: any; data: string }): Lab {
  const buf = decode(mod.data), g = (n: string) => geometry(mod.meta, buf, n), body = spined(g('body')), rest = restOf(mod.meta, true), bones = rest.m.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }), P = new Poser(bones, rest, [new THREE.Mesh(), new THREE.Mesh()]);
  const pos = body.attributes.position, I = body.attributes.skinIndex, W = body.attributes.skinWeight, N = pos.count, X = new Float32Array(N * 3), solesR = bendable(g('shoe_sole')), solesL = bendable(mirror(g('shoe_sole'), 2)), dom = new Uint8Array(N); for (let i = 0; i < N; i++) { let m = -1; for (let j = 0; j < 4; j++) if (W.getComponent(i, j) > m) { m = W.getComponent(i, j); dom[i] = I.getComponent(i, j); } }
  const trunkV: number[] = [], armB = new Set([1, -1].flatMap(s => (['delt', 'uarm', 'elbow', 'farm', 'farmH', 'farmT', 'hand', 'clav'] as const).map(k => bi(s, k)))); for (let i = 0; i < N; i += 2) if (!armB.has(dom[i])) trunkV.push(i);
  const skin = () => { const M = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrix, rest.inv[i]).elements); for (let i = 0; i < N; i += 2) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); let a = 0, b = 0, c = 0; for (let j = 0; j < 4; j++) { const w = W.getComponent(i, j); if (!w) continue; const e = M[I.getComponent(i, j)]; a += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); b += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); c += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); } X[3 * i] = a; X[3 * i + 1] = b; X[3 * i + 2] = c; } };
  const quat = (m: THREE.Matrix4) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m)), NAME: Record<number, string> = { 0: 'pelvis', 1: 'pecho', 2: 'cabeza', [SPINE]: 'espalda', [SPINE + 1]: 'espalda' }; for (const s of [1, -1]) for (const k of ['clav', 'delt', 'uarm', 'elbow', 'farm', 'farmH', 'farmT', 'hand', 'hipH', 'thigh', 'kneeH', 'shin', 'foot'] as const) NAME[bi(s, k)] = k + (s > 0 ? ' der' : ' izq');
  const soleY = (g0: THREE.BufferGeometry, i: number): number => { const p = g0.attributes.position, m = g0.morphAttributes.position[0], w = Math.max(-0.35, Math.min(1.1, P.at.bend[i] / FULL)), M = bones[bi(i ? -1 : 1, 'foot')].matrix, q0 = new THREE.Vector3(); let y = 1e9; for (let j = 0; j < p.count; j += 2) { q0.set(p.getX(j) + (m.getX(j) - p.getX(j)) * w, p.getY(j) + (m.getY(j) - p.getY(j)) * w, p.getZ(j)).applyMatrix4(M); y = Math.min(y, q0.y); } return y; };
  return {
    probe(p) { P.set(p); skin(); let piso = 99; for (let i = 0; i < N; i += 2) piso = Math.min(piso, X[3 * i + 1]); return { piso, suela: [soleY(solesR, 0), soleY(solesL, 1)], q: bones.map(b => quat(b.matrix)) }; },
    turn(a, b) { let m = 0, n = ''; a.forEach((x, i) => { const d = 2 * Math.acos(Math.min(1, Math.abs(x.dot(b[i])))) * 57.2958; if (d > m) { m = d; n = NAME[i] || String(i); } }); return [m, n]; },
    audit(id, A, opt = {}) {
      const rig = RIGS[id], R: Report = { id, giro: 0, giroEn: '', corto: 0, cortoEn: '', duro: 0, duroEn: '', blando: 0, blandoEn: '', piso: 99, suela: 99, mano: 0, manoEn: '', peso: [99, -99, 0], cuerpo: 0, cuerpoEn: '', mueve: 0, toca: {}, ang: { muneca: 0, codo: 180, rodilla: 180 }, resbala: 0, pasa: 0 }, at = (ph: number): Shot => rig.at(phaseAt(A, ph).u, STILL);
      let last: THREE.Quaternion[] | null = null, first: V[] | null = null; const K = 180, planted: (V | null)[] = [null, null], hand = rig.hand || 'grip', kind = (i: number) => (Array.isArray(hand) ? hand[i] : hand);
      for (let k = 0; k <= K; k++) {
        const ph = (k % K) / K, s = at(ph), J = joints(s.P), t = ph.toFixed(2); P.set(s.P); const q = bones.map(b => quat(b.matrix)); if (last) q.forEach((x, i) => { const a = 2 * Math.acos(Math.min(1, Math.abs(x.dot(last![i])))) * 57.2958; if (a > R.giro) { R.giro = a; R.giroEn = `${NAME[i]} en ${t}`; } }); last = q;
        J.arm.forEach((a, i) => { const d = len(sub(a.wr, a.sh)) - (LEN.ua + LEN.wr); if (d > R.corto) { R.corto = d; R.cortoEn = `brazo ${i ? 'izq' : 'der'} en ${t}`; } const fa = nrm(sub(a.wr, a.el)); R.ang.muneca = Math.max(R.ang.muneca, Math.acos(Math.min(1, dot(fa, a.Y))) * 57.3); R.ang.codo = Math.min(R.ang.codo, 180 - Math.acos(Math.max(-1, Math.min(1, dot(nrm(sub(a.el, a.sh)), fa)))) * 57.3); });
        J.leg.forEach((l, i) => { const d = len(sub(l.an, l.hip)) - (LEN.th + LEN.sh); if (d > R.corto) { R.corto = d; R.cortoEn = `pierna ${i ? 'izq' : 'der'} en ${t}`; } R.ang.rodilla = Math.min(R.ang.rodilla, 180 - Math.acos(Math.max(-1, Math.min(1, dot(nrm(sub(l.kn, l.hip)), nrm(sub(l.an, l.kn)))))) * 57.3); });
        const pts = [...J.arm.map(a => a.ha), ...J.leg.map(l => l.an), J.nk, J.pel]; first ||= pts; pts.forEach((p, i) => (R.mueve = Math.max(R.mueve, len(sub(p, first![i])))));
        // cada puño con algo adentro
        for (let i = 0; i < 2; i++) if (kind(i) === 'grip') { const h = J.arm[i].ha, T: V = [P.at.thumb[i].x, P.at.thumb[i].y, P.at.thumb[i].z]; let best = 99; for (const p of s.G) for (const z of p.k === 'db' || p.k === 'kb' ? [{ c: p.c, n: p.n, h: 7, r: 1.5 }] : p.k === 'bar' ? [{ c: p.c, n: p.n, h: BAR[p.t].inner, r: 1.4 }] : p.k === 'rod' && p.r > 0.7 && p.r < 2.6 ? [{ c: [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2] as V, n: nrm(sub(p.b, p.a)), h: len(sub(p.b, p.a)) / 2, r: p.r }] : []) { const d = sub(h, z.c), a = dot(d, z.n), off = Math.sqrt(Math.max(0, dot(d, d) - a * a)), al = Math.acos(Math.min(1, Math.abs(dot(T, z.n)))) * 57.3; if (Math.abs(a) < z.h + 1) best = Math.min(best, off + Math.max(0, al - (p.k === 'bar' && p.t === 'ez' ? 24 : 12)) * 0.12); } if (best > R.mano) { R.mano = best; R.manoEn = `mano ${i ? 'izq' : 'der'} en ${t}`; } }
        if (rig.stand) { const c = com(J, rig.kg?.(s) || []), fx = (J.leg[0].an[0] + J.leg[1].an[0]) / 2; R.peso[0] = Math.min(R.peso[0], c[0] - fx); R.peso[1] = Math.max(R.peso[1], c[0] - fx); R.peso[2] = Math.max(R.peso[2], Math.abs(c[2] - (J.leg[0].an[2] + J.leg[1].an[2]) / 2)); }
        if (k % (opt.fast ? 15 : 6)) continue;
        // malla contra fierros, cojines y piso
        skin(); const S = s.G.flatMap(solids), low = rig.mat ? -rig.mat : 0; for (let i = 0; i < N; i += 2) R.piso = Math.min(R.piso, X[3 * i + 1]);
        for (const b of S) { const rr = b.round ? Math.hypot(b.h[0], b.r) : Math.hypot(b.h[0], b.h[1], b.h[2]); let near = 99, nb = 0; for (let i = 0; i < N; i += 2) { const x = X[3 * i], y = X[3 * i + 1], z = X[3 * i + 2]; if ((x - b.c[0]) ** 2 + (y - b.c[1]) ** 2 + (z - b.c[2]) ** 2 > (rr + 6) ** 2) continue; const d = dist(b, x, y, z); if (d < near) { near = d; nb = dom[i]; } } if (near > 90) continue; const key = `${b.name} ${b.i}`; if (b.soft) R.toca[key] = Math.min(R.toca[key] ?? 99, near); const e = `${NAME[nb]} con ${key} en ${t}`; if (b.soft ? -near > R.blando : -near > R.duro) { if (b.soft) { R.blando = -near; R.blandoEn = e; } else { R.duro = -near; R.duroEn = e; } } }
        [solesR, solesL].forEach((g0, i) => { const p = g0.attributes.position, m = g0.morphAttributes.position[0], w = Math.max(-0.35, Math.min(1.1, P.at.bend[i] / FULL)), M = bones[bi(i ? -1 : 1, 'foot')].matrix, q0 = new THREE.Vector3(); let y = 99; for (let j = 0; j < p.count; j += 2) { q0.set(p.getX(j) + (m.getX(j) - p.getX(j)) * w, p.getY(j) + (m.getY(j) - p.getY(j)) * w, p.getZ(j)).applyMatrix4(M); y = Math.min(y, q0.y); } R.suela = Math.min(R.suela, y); const an = J.leg[i].an; if (y < 0.6 && an[1] < 7.6) { if (planted[i]) R.resbala = Math.max(R.resbala, Math.hypot(an[0] - planted[i]![0], an[2] - planted[i]![2])); else planted[i] = an; } else planted[i] = null; });
        // brazo contra tronco y cabeza
        J.arm.forEach((a, i) => { for (const [u, v0, r, n, t0] of [[a.sh, a.el, 3.6, 'brazo', 0.45], [a.el, a.wr, 3.1, 'antebrazo', 0], [a.wr, a.ha, 2.4, 'mano', 0.2]] as [V, V, number, string, number][]) { const d = sub(v0, u), L = dot(d, d); for (const j of trunkV) { const x: V = [X[3 * j] - u[0], X[3 * j + 1] - u[1], X[3 * j + 2] - u[2]], h = Math.max(t0, Math.min(1, dot(x, d) / L)), e = r - Math.hypot(x[0] - d[0] * h, x[1] - d[1] * h, x[2] - d[2] * h); if (e > R.cuerpo) { R.cuerpo = e; R.cuerpoEn = `${n} ${i ? 'izq' : 'der'} con ${NAME[dom[j]]} en ${t}`; } } } }); void low;
      }
      return R;
    },
  };
}
