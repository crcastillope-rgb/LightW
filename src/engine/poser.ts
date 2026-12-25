/* De una pose libre a los huesos del maniquí. Lo comparten los juegos y el visor de ejercicios. */
import * as THREE from 'three';
import type { AthleteMeta } from './athlete';
import type { Pose } from './freepose';

type V3 = THREE.Vector3;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), XA = v3(1, 0, 0), YA = v3(0, 1, 0), clamp = THREE.MathUtils.clamp;
const HIP = 8.64, SHO = 18.33, SHX = -2.2, L = { th: 42, sh: 40, ua: 29, fa: 30.5, wr: 24.2 }, TL = 24, TU = 30;
const SIDE = ['clav', 'delt', 'uarm', 'elbow', 'farm', 'farmH', 'farmT', 'hand', 'hipH', 'thigh', 'kneeH', 'shin', 'foot'] as const;
type SideBone = (typeof SIDE)[number];
export const bi = (s: number, k: SideBone) => (s > 0 ? 3 : 3 + SIDE.length) + SIDE.indexOf(k);

/** Dos vértebras de más: solo las usan las poses libres, para que la espalda se curve en vez de quebrarse en la cintura. */
export const SPINE = 3 + 2 * SIDE.length, CUT = [100, 112, 124];
export interface Rest { m: THREE.Matrix4[]; inv: THREE.Matrix4[]; q: THREE.Quaternion[]; j: Record<string, V3> }
export function restOf(meta: AthleteMeta, spine = false): Rest {
  const J = (k: string, s: number) => { const p = meta.joints[k]; return v3(p[0], p[1], p[2] * s); }, m: THREE.Matrix4[] = [], j: Record<string, V3> = {};
    m[0] = new THREE.Matrix4().makeTranslation(0, 86, 0); m[1] = new THREE.Matrix4().makeTranslation(0, 110, 0); m[2] = new THREE.Matrix4().makeTranslation(0, 140, 0);
    for (const s of [1, -1]) {
      for (const k of ['hip', 'knee', 'ankle', 'shoulder', 'elbow', 'wrist', 'grip', 'clav']) j[k + s] = J(k, s);
      const set = (k: SideBone, a: string, b: string, f: V3) => { const p = j[a + s], q = j[b + s]; m[bi(s, k)] = frame(new THREE.Matrix4(), p, q, p.distanceTo(q), f); };
      set('clav', 'clav', 'shoulder', YA); set('delt', 'shoulder', 'elbow', XA); set('uarm', 'shoulder', 'elbow', XA); for (const k of ['elbow', 'farm', 'farmH', 'farmT'] as const) set(k, 'elbow', 'wrist', XA);
      set('hipH', 'hip', 'knee', XA); set('thigh', 'hip', 'knee', XA); set('kneeH', 'knee', 'ankle', XA); set('shin', 'knee', 'ankle', XA); m[bi(s, 'hand')] = new THREE.Matrix4(); m[bi(s, 'foot')] = new THREE.Matrix4();
    }
  if (spine) { m[SPINE] = new THREE.Matrix4().makeTranslation(0, CUT[0], 0); m[SPINE + 1] = new THREE.Matrix4().makeTranslation(0, CUT[1], 0); }
  return { m, inv: m.map(x => x.clone().invert()), q: m.map(x => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(x))), j };
}
/** La misma malla con el peso del tronco repartido entre pelvis, dos vértebras y pecho según la altura. */
export function spined(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.attributes.position, bi0 = g.attributes.skinIndex, bw0 = g.attributes.skinWeight, n = p.count, I = new Uint8Array(n * 4), W = new Float32Array(n * 4), up = (y: number, c: number) => { const x = clamp((y - c + 6) / 12, 0, 1); return x * x * (3 - 2 * x); };
  for (let i = 0; i < n; i++) {
    const y = p.getY(i), a = up(y, CUT[0]), b = up(y, CUT[1]), c = up(y, CUT[2]), part: [number, number][] = [[0, 1 - a], [SPINE, a - b], [SPINE + 1, b - c], [1, c]], all: [number, number][] = []; let trunk = 0;
    for (let k = 0; k < 4; k++) { const w = bw0.getComponent(i, k), b0 = bi0.getComponent(i, k); if (w <= 0) continue; if (b0 < 2) trunk += w; else all.push([b0, w]); } if (trunk > 0) for (const [b0, w] of part) if (w > 1e-3) all.push([b0, w * trunk]);
    all.sort((x, z) => z[1] - x[1]); const top = all.slice(0, 4), s = top.reduce((x, z) => x + z[1], 0) || 1; top.forEach(([b0, w], k) => { I[4 * i + k] = b0; W[4 * i + k] = w / s; });
  }
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) if (!k.startsWith('skin')) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); o.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); return o;
}

const T = Array.from({ length: 24 }, () => v3()), Q = Array.from({ length: 6 }, () => new THREE.Quaternion()), MT = Array.from({ length: 3 }, () => new THREE.Matrix4());
const proj = (o: V3, a: V3, n: V3) => o.copy(a).addScaledVector(n, -a.dot(n));
/** Marco de un hueso: Y a lo largo (con su estiramiento), Z hacia `front`. */
function frame(m: THREE.Matrix4, a: V3, b: V3, len: number, front: V3) {
  const y = T[0].copy(b).sub(a), d = y.length() || 1e-3; y.divideScalar(d); const z = proj(T[1], front, y); if (z.lengthSq() < 1e-6) proj(z, Math.abs(y.x) < 0.9 ? XA : YA, y); z.normalize();
  const x = T[2].copy(y).cross(z); return m.makeBasis(x, y.multiplyScalar(d / len), z).setPosition(a);
}
/** Dos huesos: codo o rodilla hacia `pole`. */
function ik(o: V3, a: V3, c: V3, l1: number, l2: number, pole: V3) {
  const d = T[3].copy(c).sub(a), D = d.length() || 1e-3; d.divideScalar(D); if (D >= l1 + l2 - 1e-3) return o.copy(a).addScaledVector(d, (D * l1) / (l1 + l2));
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = proj(T[4], pole, d); if (p.lengthSq() < 1e-8) proj(p, YA, d).negate(); p.normalize(); return o.copy(a).addScaledVector(d, x).addScaledVector(p, h);
}

export class Poser {
  /** posiciones útiles después de `set` */ at = { hand: [v3(), v3()], elbow: [v3(), v3()], thumb: [v3(), v3()], foot: [v3(), v3()], head: v3(), chest: v3(), /** cuánto dobla la punta de cada pie, en grados */ bend: [0, 0] };
  /** Punto exacto al que va cada mano (golpes): posición junto a la raíz y peso 0–1. */ aim = [{ p: v3(), w: 0 }, { p: v3(), w: 0 }];
  /** Continuidad para los juegos, donde las poses se mezclan al vuelo. Hay posturas en que el codo no sabe hacia dónde doblar, y ahí la solución daba media vuelta de un cuadro a otro:
      con `dt` > 0, el giro de codos, rodillas, manos y hombros alrededor de su eje tiene un tope por segundo. Hacia dónde apuntan no se toca. En 0 (el visor de ejercicios) no hace nada. */
  dt = 0; private mem = Array.from({ length: 10 }, () => ({ a: v3(), d: v3(), on: false })); private wring = [NaN, NaN];
  /** Olvida lo anterior: para cortes, donde sí se puede saltar. */
  cut() { for (const m of this.mem) m.on = false; this.wring = [NaN, NaN]; }
  /** `d` es perpendicular a `axis`; `k` = de qué hueso se acuerda. */
  private tame(k: number, axis: V3, d: V3): V3 {
    const m = this.mem[k]; if (!(this.dt > 0)) return d; if (m.on) {
      // lo anterior llevado al eje nuevo por el camino corto, y desde ahí se gira solo lo que alcanza
      const p = proj(TA, TB.copy(m.d).applyQuaternion(QT.setFromUnitVectors(m.a, axis)), axis); if (p.lengthSq() > 1e-6) { p.normalize(); const a = Math.atan2(TB.crossVectors(p, d).dot(axis), p.dot(d)), lim = RATE * this.dt; if (Math.abs(a) > lim) d.copy(p).applyAxisAngle(axis, Math.sign(a) * lim); }
    } m.a.copy(axis); m.d.copy(d); m.on = true; return d;
  }
  private F = [v3(), v3(), v3(), v3(), v3(), v3()]; private W = Array.from({ length: 16 }, () => v3());
  constructor(private bones: THREE.Bone[], private rest: Rest, private socks: THREE.Mesh[]) {}
  private delta(o: THREE.Quaternion, i: number) { return o.setFromRotationMatrix(MT[0].extractRotation(this.bones[i].matrix)).multiply(Q[5].copy(this.rest.q[i]).invert()); }
  private half(i: number, a: number, b: number, j0: V3, j1: V3) { const q = this.delta(Q[2], a).slerp(this.delta(Q[3], b), 0.5), o = T[5].setFromMatrixPosition(this.rest.m[i]).sub(j0).applyQuaternion(q).add(j1); this.bones[i].matrix.compose(o, q.multiply(this.rest.q[i]), T[6].set(1, 1, 1)); }
  /** Coloca el cuerpo. */
  set(P: Pose) {
    const D = Math.PI / 180, B = this.bones, [F1, U1, Z1, F2, U2, Z2] = this.F, W = this.W, vec = (o: V3, a: number[]) => o.set(a[0], a[1], a[2]);
    const eul = (q: THREE.Quaternion, a: number[]) => q.setFromEuler(E.set(a[2] * D, a[0] * D, -a[1] * D, 'YZX')), q1 = eul(Q[0], P.r), q2 = eul(Q[1], P.c).premultiply(q1);
    F1.copy(XA).applyQuaternion(q1); U1.copy(YA).applyQuaternion(q1); Z1.crossVectors(F1, U1); F2.copy(XA).applyQuaternion(q2); U2.copy(YA).applyQuaternion(q2); Z2.crossVectors(F2, U2);
    const pel = vec(W[0], P.p), mid = W[1].copy(pel).addScaledVector(U1, TL), nk = W[2]; B[0].matrix.makeBasis(F1, U1, Z1).setPosition(pel);
    if (B.length > SPINE) {
      // la espalda se reparte el giro: pelvis, dos vértebras y pecho
      const at = mid.copy(pel).addScaledVector(U1, CUT[0] - 86); for (let k = 0; k < 2; k++) { const q = Q[2].copy(q1).slerp(q2, (k + 1) / 3), f = T[0].copy(XA).applyQuaternion(q), u = T[1].copy(YA).applyQuaternion(q); B[SPINE + k].matrix.makeBasis(f, u, T[2].crossVectors(f, u)).setPosition(at); at.addScaledVector(u, CUT[k + 1] - CUT[k]); }
      at.addScaledVector(U2, 110 - CUT[2]);
    }
    nk.copy(mid).addScaledVector(U2, TU); B[1].matrix.makeBasis(F2, U2, Z2).setPosition(mid);
    const qh = eul(Q[4], P.h).premultiply(q2), hf = W[3].copy(XA).applyQuaternion(qh), hu = W[4].copy(YA).applyQuaternion(qh); B[2].matrix.makeBasis(hf, hu, T[7].crossVectors(hf, hu)).setPosition(nk); this.at.head.copy(nk).addScaledVector(hu, 14); this.at.chest.copy(mid).addScaledVector(U2, 16);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, sh = W[5].copy(nk).addScaledVector(U2, -6).addScaledVector(F2, SHX).addScaledVector(Z2, s * SHO), ap = P.ap?.[i], ce = ap ? Math.cos(ap[1] * D) * ap[2] : 0, a = ap ? [Math.cos(ap[0] * D) * ce, Math.sin(ap[1] * D) * ap[2], Math.sin(ap[0] * D) * ce, ap[3]] : P.a[i], o = P.s?.[i]; if (o) sh.addScaledVector(F2, o[0]).addScaledVector(U2, o[1]).addScaledVector(Z2, s * o[2]);
      const ha = W[6], fix = P.hw?.[i], mx = L.ua + L.fa - 0.4; if (fix) vec(ha, fix); else ha.copy(sh).addScaledVector(F2, a[0]).addScaledVector(U2, a[1]).addScaledVector(Z2, s * a[2]); if (this.aim[i].w > 0) ha.lerp(this.aim[i].p, this.aim[i].w); const dl = ha.distanceTo(sh); if (dl > mx) ha.sub(sh).multiplyScalar(mx / dl).add(sh);
      const e = P.e[i], ed = P.ed?.[i], pole = W[7]; if (ed) vec(pole, ed); else pole.set(0, 0, 0).addScaledVector(F2, e[0]).addScaledVector(U2, e[1]).addScaledVector(Z2, s * e[2]); if (this.dt > 0) { const x = T[5].copy(ha).sub(sh).normalize(), q = proj(T[6], pole, x); if (q.lengthSq() > 1e-6) pole.copy(this.tame(i, x, q.normalize())); } const el = ik(W[8], sh, ha, L.ua, L.fa, pole); this.arm(s, sh, el, ha, pole, a[3] * D, P.ho?.[i], P.g?.[i]); this.at.hand[i].copy(ha); this.at.elbow[i].copy(el);
      const hip = W[5].copy(pel).addScaledVector(Z1, s * HIP), f = P.f[i], an = W[6], ft = P.fw?.[i]; if (ft) vec(an, ft); else an.set(P.p[0] + f[0], f[1], P.p[2] + s * f[2]); const td = P.t[i], cp = Math.cos(td[0] * D), tw = P.td?.[i], toe = W[7]; if (tw) vec(toe, tw).normalize(); else toe.set(cp * Math.cos(td[1] * D), Math.sin(td[0] * D), s * cp * Math.sin(td[1] * D)); const lm = L.th + L.sh - 0.2, ll = an.distanceTo(hip); if (ll > lm) an.sub(hip).multiplyScalar(lm / ll).add(hip);
      const kd = P.kd?.[i], kp = W[8]; if (kd) vec(kp, kd); else kp.copy(F1).addScaledVector(Z1, s * P.k[i]).addScaledVector(U1, 0.15); if (this.dt > 0) { const x = T[5].copy(an).sub(hip).normalize(), q = proj(T[6], kp, x); if (q.lengthSq() > 1e-6) kp.copy(this.tame(6 + i, x, q.normalize())); } const kn = ik(W[9], hip, an, L.th, L.sh, kp); this.leg(s, i, hip, kn, an, toe, kp, tw && tw.length > 3 ? tw : null); this.at.foot[i].copy(an); this.at.bend[i] = P.b?.[i] || 0;
    }
    for (const b of B) b.matrixWorldNeedsUpdate = true;
  }
  private arm(s: number, sh: V3, el: V3, ha: V3, pole: V3, twist: number, own?: number[] | null, grip?: number[] | null) {
    const B = this.bones, R = this.rest, [, , , F, U, Zc] = this.F, W = this.W, fa = T[8], ua = T[9], out = T[10].copy(Zc).multiplyScalar(s), Y = T[12], Z = T[13], X = T[14], wr = W[10], th = T[11], j = s > 0 ? 0 : 1;
    // la muñeca depende de cómo queda la mano, y la mano de hacia dónde va el antebrazo: se afina en tres pasadas, sin estirar huesos
    for (let k = 0; k < 3; k++) {
      fa.copy(ha).sub(el).normalize();
      if (own) { Y.set(own[0], own[1], own[2]).normalize(); proj(Z, th.set(own[3], own[4], own[5]), Y).normalize(); }
      else if (grip) { th.set(grip[0], grip[1], grip[2]).normalize(); if (proj(Y, fa, th).lengthSq() < 0.0025) proj(Y, F, th); Y.normalize(); if (s > 0) Z.crossVectors(Y, th); else Z.crossVectors(th, Y); if (grip[3]) { const b = grip[3] * (Math.PI / 180), c = Math.cos(b), n = Math.sin(b); T[16].copy(Y); Y.multiplyScalar(c).addScaledVector(Z, n); Z.multiplyScalar(c).addScaledVector(T[16], -n); } }
      else { th.crossVectors(Zc, fa); const q = 1 - th.length(); proj(T[16], T[15].copy(th).addScaledVector(F, q * q), fa); th.copy(T[16]).normalize().applyAxisAngle(fa, -s * twist); Y.copy(fa); if (s > 0) Z.crossVectors(Y, th); else Z.crossVectors(th, Y); }
      if (k === 2) this.tame(2 + j, Y, Z); wr.copy(ha).addScaledVector(Y, -6.77).addScaledVector(Z, 1.88); ik(el, sh, wr, L.ua, L.wr, pole);
    }
    fa.copy(wr).sub(el).normalize(); ua.copy(el).sub(sh).normalize();
    X.crossVectors(Y, Z); this.at.thumb[s > 0 ? 0 : 1].copy(X).multiplyScalar(-s); B[bi(s, 'hand')].matrix.makeBasis(X, Y, Z).setPosition(ha);
    const f = W[11].copy(fa), bend = Math.sqrt(Math.max(0, 1 - ua.dot(fa) ** 2)), w = clamp((bend - 0.06) / 0.2, 0, 1), fb = proj(T[15], T[16].copy(pole).negate(), ua); if (fb.lengthSq() < 1e-4) proj(fb, F, ua); fb.normalize();
    const zu = proj(T[17], fa, ua); if (zu.lengthSq() > 1e-6) zu.normalize(); zu.multiplyScalar(w).addScaledVector(fb, 1 - w).normalize(); const zf = proj(T[18], T[16].copy(ua).negate(), f); if (zf.lengthSq() > 1e-6) zf.normalize(); zf.multiplyScalar(w).addScaledVector(proj(T[16], zu, f).normalize(), 1 - w).normalize();
    const cl = W[12].setFromMatrixPosition(R.m[bi(s, 'clav')]).applyMatrix4(R.inv[1]).applyMatrix4(B[1].matrix); frame(B[bi(s, 'clav')].matrix, cl, sh, R.j['clav' + s].distanceTo(R.j['shoulder' + s]), U); frame(B[bi(s, 'uarm')].matrix, sh, el, L.ua, zu); frame(B[bi(s, 'farm')].matrix, el, wr, L.wr, zf);
    // pronación: cuánto gira la mano respecto del antebrazo, una vez enderezada la muñeca
    const dn = T[19].copy(zf).negate(), dz = T[20].copy(Z).addScaledVector(T[21].copy(Y).add(f), -f.dot(Z) / Math.max(0.05, 1 + Y.dot(f))).normalize(); let a = Math.atan2(T[21].copy(dn).cross(dz).dot(f), dn.dot(dz)) * -s; if (a < -Math.PI / 2) a += Math.PI * 2; a = clamp(a, -1, 3.9); if (this.dt > 0) { const p = this.wring[j], l = RATE * this.dt; if (p === p) a = p + clamp(a - p, -l, l); this.wring[j] = a; } const tw = (k: number) => T[22].copy(zf).applyAxisAngle(f, -s * a * k); frame(B[bi(s, 'farmH')].matrix, el, wr, L.wr, tw(0.5)); frame(B[bi(s, 'farmT')].matrix, el, wr, L.wr, tw(1));
    const d0 = W[14].copy(R.j['elbow' + s]).sub(R.j['shoulder' + s]).normalize().applyQuaternion(this.delta(Q[2], 1)), hd = T[19].copy(d0).add(ua), am = 1 - clamp(hd.length() / 1.2, 0, 1); hd.addScaledVector(out, 0.9 * am).addScaledVector(F, 0.5 * am).normalize(); const zd = this.half0(T[20], hd, 0.5 * (this.roll(ua, zu, s) + this.roll(T[23].copy(d0), F, s)), s); this.tame(4 + j, hd, zd); frame(B[bi(s, 'delt')].matrix, sh, W[13].copy(sh).addScaledVector(hd, L.ua), L.ua, zd);
    this.half(bi(s, 'elbow'), bi(s, 'uarm'), bi(s, 'farm'), R.j['elbow' + s], el);
  }
  /** Frente del brazo sin giro propio: el que tendría llevándolo por el camino corto desde adelante y al costado, con el codo abajo. */
  private zero(o: V3, d: V3, s: number) { const [, , , F, U, Zc] = this.F, r = T[22].copy(F).multiplyScalar(0.76).addScaledVector(Zc, 0.65 * s), k = d.dot(U) / Math.max(0.02, 1 + r.dot(d)); return o.copy(U).addScaledVector(r.add(d), -k).normalize(); }
  private roll(d: V3, front: V3, s: number) { const z = this.zero(T[21], d, s), f = proj(T[15], front, d); return Math.atan2(T[16].copy(z).cross(f).dot(d), z.dot(f)); }
  private half0(o: V3, d: V3, a: number, s: number) { return this.zero(o, d, s).applyAxisAngle(d, a); }
  private leg(s: number, i: number, hip: V3, kn: V3, an: V3, toe: V3, pole: V3, top: number[] | null) {
    const B = this.bones, R = this.rest, F = this.F[0], t = T[8].copy(kn).sub(hip).normalize(), c = T[9].copy(an).sub(kn).normalize(), w = clamp((Math.sqrt(Math.max(0, 1 - t.dot(c) ** 2)) - 0.08) / 0.25, 0, 1), fb = proj(T[10], pole, t).normalize();
    const zt = proj(T[11], T[12].copy(c).negate(), t); if (zt.lengthSq() > 1e-6) zt.normalize(); zt.multiplyScalar(w).addScaledVector(fb, 1 - w).normalize(); const zs = proj(T[13], t, c); if (zs.lengthSq() > 1e-6) zs.normalize(); zs.multiplyScalar(w).addScaledVector(proj(T[12], zt, c).normalize(), 1 - w).normalize();
    frame(B[bi(s, 'thigh')].matrix, hip, kn, L.th, zt); frame(B[bi(s, 'shin')].matrix, kn, an, L.sh, zs); this.half(bi(s, 'kneeH'), bi(s, 'thigh'), bi(s, 'shin'), R.j['knee' + s], kn); this.half(bi(s, 'hipH'), 0, bi(s, 'thigh'), R.j['hip' + s], hip);
    // la punta manda, y el empeine queda mirando hacia la canilla
    const up = proj(T[14], top ? T[15].set(top[3], top[4], top[5]) : T[15].copy(c).negate(), toe); if (up.lengthSq() < 0.02) proj(up, Math.abs(toe.y) > 0.9 ? F : YA, toe); up.normalize(); this.tame(8 + i, toe, up); const side = T[16].copy(toe).cross(up); B[bi(s, 'foot')].matrix.makeBasis(toe, up, side).setPosition(an);
    const su = T[17].copy(c).negate(), fz = proj(T[18], toe, su), l = fz.length(), q = Q[2].setFromRotationMatrix(B[bi(s, 'foot')].matrix); fz.addScaledVector(T[13], Math.max(0, 0.9 - l)); if (fz.lengthSq() > 0.05) { fz.normalize(); q.slerp(Q[3].setFromRotationMatrix(MT[1].makeBasis(fz, su, T[19].copy(fz).cross(su))), 0.6 + 0.34 * clamp((0.8 - l) / 0.5, 0, 1)); } this.socks[i].matrix.compose(an, q, T[20].set(1.05, 1, 1.05)); this.socks[i].matrixWorldNeedsUpdate = true;
  }
}
const E = new THREE.Euler(), TA = v3(), TB = v3(), QT = new THREE.Quaternion(), /** tope del giro de un hueso sobre su eje, en radianes por segundo */ RATE = 17;
