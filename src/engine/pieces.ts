/* Dibuja los fierros de gear.ts: guarda las mallas y solo las mueve de un cuadro a otro. */
import * as THREE from 'three';
import { BAR, EZ, KB, type BarKind, type Mat, type Part } from './gear';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YA = v3(0, 1, 0);
const A = v3(), B = v3(), C = v3(), M = new THREE.Matrix4();
const cache = new Map<string, THREE.BufferGeometry>(), memo = (k: string, f: () => THREE.BufferGeometry) => { let g = cache.get(k); if (!g) cache.set(k, (g = f())); return g; };
const ROD = new THREE.CylinderGeometry(1, 1, 1, 22), THIN = new THREE.CylinderGeometry(1, 1, 1, 8);
/** Perfil cuadrado de esquinas redondas, de largo 1. */
const TUBE = (() => { const s = new THREE.Shape(), r = 0.16, h = 0.5; s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.absarc(h - r, -h + r, r, -Math.PI / 2, 0, false); s.lineTo(h, h - r); s.absarc(h - r, h - r, r, 0, Math.PI / 2, false); s.lineTo(-h + r, h); s.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-h, -h + r); s.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5, false); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -0.5).rotateX(Math.PI / 2); })();
const lathe = (p: number[][], n = 56) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n);
/** Caja con el mismo radio en todas sus esquinas, sea del tamaño que sea. */
function rounded(sx: number, sy: number, sz: number) {
  const k = 4, n = 2 * k + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, r = Math.min(2.6, 0.42 * Math.min(sx, sy, sz)), S = [sx, sy, sz], q = [0, 0, 0], c = [0, 0, 0];
  for (let i = 0; i < p.count; i++) { let l = 0; for (let j = 0; j < 3; j++) { const t = Math.round((p.getComponent(i, j) + 0.5) * n), h = S[j] / 2; q[j] = t <= k ? -h + r * (t / k) : h - r * ((n - t) / k); c[j] = Math.max(-h + r, Math.min(h - r, q[j])); q[j] -= c[j]; l += q[j] * q[j]; } l = Math.sqrt(l) || 1; p.setXYZ(i, c[0] + (q[0] / l) * r, c[1] + (q[1] / l) * r, c[2] + (q[2] / l) * r); }
  g.deleteAttribute('uv'); g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { for (let j = 0; j < 3; j++) { const h = S[j] / 2; q[j] = p.getComponent(i, j) - Math.max(-h + r, Math.min(h - r, p.getComponent(i, j))); } const l = Math.hypot(q[0], q[1], q[2]) || 1; nn.setXYZ(i, q[0] / l, q[1] / l, q[2] / l); } return g;
}
/** Rueda o rodillo de canto suave (eje en Y). */
const wheel = (r: number, w: number, soft: boolean) => { const b = Math.min(soft ? 2.2 : 0.6, w * 0.4, r * 0.45), a: number[][] = [[0.01, -w / 2]]; for (let i = 0; i <= 5; i++) { const t = (i / 5) * Math.PI / 2; a.push([r - b + b * Math.sin(t), -w / 2 + b - b * Math.cos(t)]); } for (let i = 0; i <= 5; i++) { const t = (i / 5) * Math.PI / 2; a.push([r - b + b * Math.cos(t), w / 2 - b + b * Math.sin(t)]); } a.push([0.01, w / 2]); return lathe(a, r < 3 ? 20 : 44); };
// disco: borde grueso, cara hundida y centro metálico (radio 1, grosor 1)
const PLATE = lathe([[0.16, -0.5], [0.2, -0.5], [0.3, -0.28], [0.74, -0.28], [0.8, -0.5], [0.95, -0.5], [1, -0.36], [1, 0.36], [0.95, 0.5], [0.8, 0.5], [0.74, 0.28], [0.3, 0.28], [0.2, 0.5], [0.16, 0.5]], 64), HUB = lathe([[0.02, -0.56], [0.17, -0.56], [0.19, -0.5], [0.19, 0.5], [0.17, 0.56], [0.02, 0.56]], 40);
const HEX = (() => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.93, Math.sin(a) * 0.93); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.86, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3 }).translate(0, 0, -0.43).rotateX(Math.PI / 2); })();

/** Pesa rusa colgada del origen: bola con la base plana y mango redondo. */
const bell = (r: number) => { const a: number[][] = [[0.01, -0.93 * r], [0.52 * r, -0.93 * r]]; for (let i = 0; i <= 22; i++) { const t = -1.05 + (i / 22) * (Math.PI / 2 + 1.05); a.push([r * Math.cos(t), Math.max(-0.93 * r, r * Math.sin(t))]); } a[a.length - 1][0] = 0.01; return lathe(a, 44).translate(0, -r - KB, 0); };
const handleOf = (r: number) => { const w = r * 0.78, b = -KB - 0.32 * r, p = [[-w * 0.72, b], [-w * 0.98, -KB * 0.72], [-w * 0.86, -1.4], [-w * 0.52, 0], [0, 0], [w * 0.52, 0], [w * 0.86, -1.4], [w * 0.98, -KB * 0.72], [w * 0.72, b]].map(q => v3(q[0], q[1], 0)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'centripetal'), 40, 1.6, 14); };

export type Mats = Record<Mat, THREE.Material>;
export class Pieces {
  root = new THREE.Group(); private pool: { sig: string; o: THREE.Object3D; far: boolean }[] = []; /** kilos por lado que pide el juego; null = los discos de siempre */ load: number[] | null = null; /** esconde lo que queda fuera del encuadre (para recortar las miniaturas) */ bare = false;
  constructor(private mats: Mats) {}
  private mesh(g: THREE.BufferGeometry, m: THREE.Material, par?: THREE.Object3D) { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; par?.add(x); return x; }
  private sig(p: Part): string { const n = (x: number) => x.toFixed(1); return p.k + p.m + (p.k === 'box' ? p.s.map(n).join() : p.k === 'disc' ? n(p.r) + ',' + n(p.w) : p.k === 'bar' ? p.t + (this.load ? this.load.join() : '') : p.k === 'db' || p.k === 'kb' ? n(p.r) : ''); }
  private make(p: Part): THREE.Object3D {
    const m = this.mats[p.m]; if (p.k === 'rod') return this.mesh(p.r < 0.7 ? THIN : ROD, m); if (p.k === 'tube') return this.mesh(TUBE, m); if (p.k === 'box') return this.mesh(memo('b' + p.s.map(x => x.toFixed(1)).join(), () => rounded(p.s[0], p.s[1], p.s[2])), m); if (p.k === 'disc') return this.mesh(memo(`w${p.r.toFixed(1)},${p.w.toFixed(1)}${p.m === 'pad'}`, () => wheel(p.r, p.w, p.m === 'pad' || p.m === 'bag')), m);
    const g = new THREE.Group();
    if (p.k === 'plate') { const a = this.mesh(PLATE, m, g), b = this.mesh(HUB, this.mats.steel, g); a.scale.set(p.r, p.w, p.r); b.scale.set(Math.min(p.r, 15), p.w, Math.min(p.r, 15)); }
    if (p.k === 'db') { this.mesh(ROD, this.mats.steel, g).scale.set(1.5, 14, 1.5); for (const s of [-1, 1]) { const q = this.mesh(HEX, m, g); q.scale.set(p.r, 7.2, p.r); q.position.y = s * 9.6; const c = this.mesh(ROD, this.mats.plate2, g); c.scale.set(p.r * 0.45, 0.3, p.r * 0.45); c.position.y = s * 13.35; } }
    if (p.k === 'kb') { this.mesh(memo('kb' + p.r.toFixed(1), () => bell(p.r)), m, g); this.mesh(memo('kh' + p.r.toFixed(1), () => handleOf(p.r)), this.mats.steel, g); const c = this.mesh(ROD, this.mats.plate, g); c.scale.set(p.r * 0.55, p.r * 2.02, p.r * 0.55); c.rotation.x = Math.PI / 2; c.position.y = -p.r - KB; }
    if (p.k === 'bar') this.barbell(g, p.t);
    return g;
  }
  /** Barra con el eje en Z; el quiebre de la barra Z va hacia X. */
  private barbell(g: THREE.Group, t: BarKind) {
    const { inner, half, r } = BAR[t], M = this.mats, across = (geo: THREE.BufferGeometry, m: THREE.Material, rad: number, w: number, z: number) => { const x = this.mesh(geo, m, g); x.rotation.x = Math.PI / 2; x.scale.set(rad, w, rad); x.position.z = z; };
    if (t === 'ez') for (const s of [-1, 1]) for (let i = 1; i < EZ.length; i++) { const a = v3(EZ[i - 1][1], 0, s * EZ[i - 1][0]), b = v3(EZ[i][1], 0, s * EZ[i][0]), x = this.mesh(ROD, M.steel, g), d = b.clone().sub(a), l = d.length(); x.position.copy(a).addScaledVector(d, 0.5); x.quaternion.setFromUnitVectors(YA, d.divideScalar(l)); x.scale.set(1.4, l + 1.1, 1.4); } else across(ROD, M.steel, 1.4, inner * 2, 0);
    const off = t === 'ez' ? EZ[4][1] : 0, n0 = g.children.length;
    for (const s of [-1, 1]) {
      across(ROD, M.steel, 2.5, half - inner, s * (inner + (half - inner) / 2)); across(ROD, M.steel, 3.6, 2.2, s * inner); let z = inner + 1.5;
      const disc = (m: THREE.Material, rad: number, w: number) => { across(PLATE, m, rad, w, s * (z + w / 2)); across(HUB, M.steel, Math.min(rad, 15), w, s * (z + w / 2)); z += w + 0.4; };
      if (!this.load) { disc(M.plate, r, 5.4); disc(M.plate2, r * 0.78, 4); } else this.load.forEach((k, i) => disc(i % 2 ? M.plate2 : M.plate, r * (k >= 20 ? 1 : k >= 15 ? 0.88 : k >= 10 ? 0.74 : k >= 5 ? 0.58 : 0.44), k >= 15 ? 5 : k >= 5 ? 3.6 : 2.6));
      across(ROD, M.iron, 3.7, 3, s * (z + 1.5));
    }
    if (off) for (const c of g.children.slice(n0)) c.position.x += off;
  }
  /** Pone cada pieza en su lugar. */
  set(list: Part[]) {
    list.forEach((p, i) => {
      const sig = this.sig(p); let q = this.pool[i]; if (!q || q.sig !== sig) { if (q) this.root.remove(q.o); q = this.pool[i] = { sig, o: this.make(p), far: !!p.far }; this.root.add(q.o); } q.far = !!p.far; const o = q.o; o.visible = !(this.bare && q.far);
      if (p.k === 'rod' || p.k === 'tube') { A.fromArray(p.a); B.fromArray(p.b).sub(A); const l = B.length() || 1e-3; o.position.copy(A).addScaledVector(B, 0.5); B.divideScalar(l); if (p.k === 'rod') { o.quaternion.setFromUnitVectors(YA, B); o.scale.set(p.r, l, p.r); } else { C.fromArray(p.up).addScaledVector(B, -C.dot(B)).normalize(); o.quaternion.setFromRotationMatrix(M.makeBasis(A.crossVectors(B, C), B, C)); o.scale.set(p.w, l, p.d); } return; }
      o.position.fromArray(p.c); if (p.k === 'box') { A.fromArray(p.x); C.fromArray(p.y); o.quaternion.setFromRotationMatrix(M.makeBasis(A, C, B.crossVectors(A, C))); } else if (p.k === 'bar') { B.fromArray(p.n); C.fromArray(p.e).addScaledVector(B, -C.dot(B)).normalize(); o.quaternion.setFromRotationMatrix(M.makeBasis(C, A.crossVectors(B, C), B)); } else if (p.k === 'kb') { A.fromArray(p.n); C.fromArray(p.d).negate(); o.quaternion.setFromRotationMatrix(M.makeBasis(A, C, B.crossVectors(A, C))); } else o.quaternion.setFromUnitVectors(YA, B.fromArray(p.n));
    });
    for (let i = list.length; i < this.pool.length; i++) this.pool[i].o.visible = false;
  }
  /** Lo que cuenta para el encuadre. */
  get near() { return this.pool.filter(q => q.o.visible && !q.far).map(q => q.o); }
  clear() { for (const q of this.pool) this.root.remove(q.o); this.pool = []; }
}
