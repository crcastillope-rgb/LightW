/* La tía: corre detrás del personaje para darle un beso. Es grande, elegante y más rápida que cualquiera: la gracia es que siempre alcanza.
   Usa el mismo cuerpo de los juegos con otra figura (arena/wear), y encima un vestido con falda que se mueve, peinado, lentes, labios y cartera. */
import * as THREE from 'three';
import type { Athlete } from '../engine/athlete';
import type { Skin } from '../core/skins';
import * as MV from './moves';
import { ANKLE, Body, copy, mix, pose, type Pose } from './rig';
import { skull } from './props';
import { M4, merge } from './stage';

const H = Math.PI / 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SP = (a = 18, b = 12) => new THREE.SphereGeometry(1, a, b), sm = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, ramp = (x: number, a: number, b: number) => sm((x - a) / (b - a));
type Bit = [THREE.BufferGeometry, string, THREE.Matrix4?];
const HAIR = '#5c2413', DRESS = '#ff3f62', LIP = '#e01237', PEARL = '#fff4e6';
const SKIN: Skin = { body: 'tono1', top: 'polera', low: 'short', pat: 'liso', c: [0, 0, 2], shoe: 'blancas', head: 'nada', back: 'nada', trail: 'polvo', name: 'La tía' };

/** Correr con los brazos estirados hacia adelante, listos para abrazar. `reach` = cuánto los estira. */
export function chase(u: number, v: number, w: number, reach: number): Pose {
  const P = MV.runner({ u, v, w, fat: 0.72, jump: 0, slide: 0, joy: 0, jx: 1, sx: 1, tx: 0, y: 0, side: 1 }), k = 0.35 + 0.65 * reach, q = Math.sin(w * 15), A = pose({ a: [[42 + 6 * k, -6 + 8 * k + 3 * q, 13 + 6 * Math.sin(w * 7), 40], [42 + 6 * k, -4 + 8 * k - 3 * q, 13 + 6 * Math.sin(w * 7 + 2), 40]], e: [[-0.1, -1, 0.7], [-0.1, -1, 0.7]] });
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { P.a[i][j] += (A.a[i][j] - P.a[i][j]) * k; if (j < 3) P.e[i][j] += (A.e[i][j] - P.e[i][j]) * k; } P.r[1] += 3 * reach; P.h[1] -= 6 * reach; return P;
}
/** Una esfera llevada a otra forma punto por punto: así el peinado sale de una sola pieza, con mechones y no con bolitas. */
function clay(f: (d: THREE.Vector3) => THREE.Vector3, a = 64, b = 44): THREE.BufferGeometry { const g = new THREE.SphereGeometry(1, a, b), p = g.attributes.position, d = V(); for (let i = 0; i < p.count; i++) { const q = f(d.fromBufferAttribute(p, i)); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); const n = g.attributes.normal, w = a + 1; for (let r = 0; r <= b; r++) { d.fromBufferAttribute(n, r * w).add(D3.fromBufferAttribute(n, r * w + a)).normalize(); n.setXYZ(r * w, d.x, d.y, d.z); n.setXYZ(r * w + a, d.x, d.y, d.z); } return g; }
const D1 = V(), D2 = V(), D3 = V(), /** falda: columnas, filas y largo de cada fila */ COL = 60, ROW = 9, DROP = 5.9;
export class Tia {
  body: Body; private fall!: { r: Float32Array; v: Float32Array }; private belt: number[] = []; private mesh!: THREE.Mesh; private pos!: Float32Array; private bag = new THREE.Group(); private bagA = [0, 0]; private bagV = [0, 0]; private lips = new THREE.Group(); private bun = new THREE.Group(); private bn = [0, 0, 0, 0]; private eyes: THREE.Mesh[][] = [[], []]; private mats: THREE.Material[] = []; /** 0 normal, 1 trompa lista para el beso */ kiss = 0; /** ojos de corazón */ love = false; private t = 0;
  constructor(A: Athlete, scene: THREE.Object3D) { this.measure(A.geo.body); this.body = new Body(A, { skin: SKIN, maps: 1024, tia: true }); this.body.shoes_(DRESS, PEARL, '#ffffff'); this.body.paint({ m: [] }); this.body.grip('open'); this.head(); this.dress(); scene.add(this.body.root); }
  private std(o: any = {}) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, ...o }); this.mats.push(m); return m; }
  private put(p: number | THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, sh = true) { const x = new THREE.Mesh(g, m); x.castShadow = sh; x.frustumCulled = false; (typeof p === 'number' ? this.body.bones[p] : p).add(x); return x; }
  private head() {
    // peinado: todo tirado hacia arriba con mechones que se juntan en un tomate en espiral, y un jopo adelante
    const hair = this.std({ roughness: 0.38 }), sx = V(0.93, 0.36, 0), sz = V(0, 0, 1);
    const cap = clay(d => { const a = Math.atan2(d.z, d.x), y = 11.5 + 14 * d.y, open = sm((1.42 - Math.abs(a)) / 0.34) * sm((19.4 - y) / 2.4), yy = Math.min(25, Math.max(0.6, y)), base = skull(yy, a, 0), out = V(base.x, 0, base.z), l = out.length() || 1, ph = Math.atan2(d.dot(sz), d.dot(sx)), fall = sm((y + 3) / 7), th = (2.9 + 1.5 * sm((-d.x + 0.2) / 0.9)) * fall + 0.42 * Math.sin(ph * 19 + d.y * 1.4) * fall, r = (l + th * (1 - open) - 2.6 * open); return V((out.x / l) * r, y > 25 ? 25 + (y - 25) * 1.2 + th * 0.55 : yy + (y < 0.6 ? 0 : 0) + th * 0.18, (out.z / l) * r); }, 96, 48);
    const jopo = clay(d => { const k = 1 + 0.045 * Math.sin(d.z * 24 + d.y * 3); return V(5.6 + d.x * 5.2 * k, 22.6 + d.y * 4.4 * k - 1.7 * d.z * d.z, d.z * 8.6); }, 40, 44);
    this.put(2, merge([[cap, HAIR], [jopo, HAIR]]), hair);
    const ball = clay(d => { const ph = Math.atan2(d.z, d.x), th = Math.acos(Math.min(1, Math.max(-1, d.y))), k = 1 + 0.042 * Math.sin(ph * 3 + th * 7.5); return V(d.x * 8.6 * k, 7.4 + d.y * 8.2 * k, d.z * 8.8 * k); }, 64, 48); this.bun.position.set(-3.4, 24.6, 0); this.body.bones[2].add(this.bun);
    this.put(this.bun, merge([[ball, HAIR], [new THREE.TorusGeometry(6.2, 1.15, 10, 34).rotateX(H), DRESS, M4(0, 0.6, 0)]]), hair);
    const F: Bit[] = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; F.push([SP(12, 8), i % 2 ? '#fff4e6' : '#ffe0ea', M4(Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0, 0, 0, a, 2.3, 1.5, 0.8)]); } F.push([SP(12, 8), '#ff8a1f', M4(0, 0, 0.7, 0, 0, 0, 1.5, 1.5, 0.9)]); const f = this.put(2, merge(F), this.std({ roughness: 0.6 })), q = skull(19.5, 1.02, 4.6); f.position.copy(q); f.rotation.set(-0.3, 0.62, 0); f.scale.setScalar(1.35);
    // lentes de gata con ojos contentos (o de corazón), cachetes y aros
    const G: Bit[] = [], K: Bit[] = [], heart = new THREE.Shape(); heart.moveTo(0, -1.5); heart.bezierCurveTo(-2.6, 0.2, -1.5, 2, 0, 0.75); heart.bezierCurveTo(1.5, 2, 2.6, 0.2, 0, -1.5);
    for (const s of [1, -1]) {
      const e = skull(12.4, s * 0.45, 1.15), ry = H - s * 0.36; G.push([new THREE.TorusGeometry(3.3, 0.6, 8, 28), '#b0123a', M4(e.x, e.y, e.z, 0, ry, 0, 1.12, 0.92, 1)]); K.push([new THREE.CylinderGeometry(3.2, 3.2, 0.3, 26).rotateX(H), '#fff2f4', M4(e.x - 0.15, e.y, e.z, 0, ry, 0, 1.12, 0.92, 1)]);
      const t = skull(15, s * 0.9, 1.3); G.push([new THREE.ConeGeometry(1.05, 4.8, 8), '#b0123a', M4(t.x, t.y + 0.3, t.z, s * 0.9, 0, -0.3)]); const b = skull(12.8, s * 1.38, 0.8); G.push([new THREE.BoxGeometry(7.5, 0.9, 0.6), '#b0123a', M4(b.x - 1, b.y + 0.5, b.z, 0, s * 0.12, 0)]);
      const g = new THREE.Group(); g.position.copy(e).add(V(0.34, 0, s * 0.12)); g.rotation.set(0, ry, 0); this.body.bones[2].add(g); const L: Bit[] = [[new THREE.TorusGeometry(1.75, 0.36, 8, 18, Math.PI * 0.86).rotateZ(Math.PI * 0.07), '#1a0f26', M4(0, -0.85, 0)]]; for (const a of [0.42, 0.86, 1.3]) { const k = s > 0 ? Math.PI - a : a; L.push([new THREE.CylinderGeometry(0.16, 0.26, 1.35, 6), '#1a0f26', M4(Math.cos(k) * 2.4, -0.85 + Math.sin(k) * 2.4, 0, 0, 0, k - H)]); }
      this.eyes[0].push(this.put(g, merge(L), this.std({ roughness: 0.3 }), false)); const h = this.put(g, merge([[new THREE.ExtrudeGeometry(heart, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 2, curveSegments: 10 }), LIP]]), this.std({ roughness: 0.25, emissive: new THREE.Color(LIP), emissiveIntensity: 0.35 }), false); h.visible = false; this.eyes[1].push(h);
    }
    G.push([new THREE.BoxGeometry(0.8, 0.8, 2.2), '#b0123a', M4(skull(13, 0, 1.3).x, 13, 0)]); this.put(2, merge(G), this.std({ roughness: 0.18 })); this.put(2, merge(K), this.std({ roughness: 0.1 }), false);
    const E: Bit[] = []; for (const s of [1, -1]) { const e = skull(5.6, s * 1.62, 1.6); E.push([new THREE.TorusGeometry(2.7, 0.5, 8, 26), '#ffc83d', M4(e.x, e.y - 3, e.z + s * 0.5, 0, 0.25, 0)], [SP(10, 8), PEARL, M4(e.x, e.y, e.z, 0, 0, 0, 1)], [SP(10, 8), PEARL, M4(e.x, e.y - 5.8, e.z + s * 0.5, 0, 0, 0, 1.1)]); } this.put(2, merge(E), this.std({ roughness: 0.2 }));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d')!, gr = x.createRadialGradient(16, 16, 1, 16, 16, 16); gr.addColorStop(0, 'rgba(255,70,105,.75)'); gr.addColorStop(0.55, 'rgba(255,70,105,.45)'); gr.addColorStop(1, 'rgba(255,70,105,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); const ch = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); this.mats.push(ch); for (const s of [1, -1]) { const b = skull(7.2, s * 0.78, 1.9), m = this.put(2, new THREE.PlaneGeometry(6, 6), ch, false); m.position.copy(b); m.rotation.y = H - s * 0.72; }
    // labios: se juntan y salen adelante para el beso
    const heartLip = clay(d => { const w = d.z, top = d.y > 0; return V(0.2 + d.x * (1.25 - 0.35 * w * w), d.y * (top ? 1.15 - 0.36 * Math.exp(-((w / 0.2) ** 2)) + 0.1 * Math.cos(w * 5) : 1.3) * Math.sqrt(Math.max(0.05, 1 - 0.55 * w * w)) - 0.1, w * 3.2); }, 40, 24), line = new THREE.BoxGeometry(0.3, 0.18, 4.6);
    this.put(this.lips, merge([[heartLip, LIP], [line, '#7d0a22', M4(1.34, 0.02, 0)]]), this.std({ roughness: 0.2 }), false); this.lips.position.set(skull(5.6, 0, 0.35).x, 5.5, 0); this.body.bones[2].add(this.lips);
    // collar de perlas y cartera
    const N: Bit[] = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, fr = Math.cos(a) > 0 ? Math.cos(a) : 0; N.push([SP(10, 8), PEARL, M4(-2.4 + 9.4 * Math.cos(a) + 2.6 * fr, 28 - 5.6 * fr, 10.2 * Math.sin(a), 0, 0, 0, 1.35)]); } this.put(1, merge(N), this.std({ roughness: 0.2 }));
    this.put(this.bag, merge([[new THREE.BoxGeometry(15, 11, 6, 2, 2, 2), '#ffb22e', M4(0, -20, 0)], [new THREE.BoxGeometry(15.4, 5, 6.5), '#ff8a1f', M4(0, -16.6, 0)], [SP(10, 8), PEARL, M4(0, -19, 3.4, 0, 0, 0, 1.2)], [new THREE.TorusGeometry(6.4, 0.7, 8, 24, Math.PI), '#ff8a1f', M4(0, -14.4, 0, 0, 0, 0, 1, 2.1, 1)]]), this.std({ roughness: 0.4 })); this.body.root.add(this.bag);
  }
  /** Contorno de la cintura medido en el cuerpo ya con su figura (misma cuenta que arena/wear), para que el cinturón calce. */
  private measure(g: THREE.BufferGeometry) {
    const p = g.attributes.position, N = 48, y0 = 101, B = Array<number>(N).fill(0), ell = (c: number, s: number, cx: number, ax: number, az: number) => { const qx = -cx / ax, ex = c / ax, ez = s / az, A = ex * ex + ez * ez, b = qx * ex, D = b * b - A * (qx * qx - 1); return D > 0 ? (-b + Math.sqrt(D)) / A : 0; }, f = 0.72 + 0.28 * 0; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.abs(y - y0) > 2.6 || Math.hypot(x, z) > 24) continue; const k = Math.round(((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1) * N) % N; B[k] = Math.max(B[k], Math.hypot(x, z)); }
    for (let k = 0; k < N; k++) if (!B[k]) B[k] = B[(k + N - 1) % N] || 14; const q = 0.4 + 0.6 * f; for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), h = (y0 - 98) / 27, w = Math.sqrt(1 - h * h) * q, h2 = (y0 - 95.5) / 11.5, w2 = Math.sqrt(1 - h2 * h2) * q, h3 = (y0 - 115) / 21, w3 = Math.sqrt(1 - h3 * h3); B[k] = Math.max(B[k], ell(c, s, 5.5, 23 * w, 23.5 * w), ell(c, s, -2, 16 * w2, 25 * w2), ell(c, s, 0.6, 16.2 * w3, 19.6 * w3)) + 1.9; } this.belt = B.map((_, k) => { let t = 0; for (let j = -2; j <= 2; j++) t += B[(k + j + N) % N]; return t / 5; });
  }
  private waist(a: number, g: number) { const N = this.belt.length, u = (((a / (Math.PI * 2)) % 1) + 1) % 1 * N, i = Math.floor(u) % N, r = this.belt[i] + (this.belt[(i + 1) % N] - this.belt[i]) * (u - Math.floor(u)) + g; return V(Math.cos(a) * r, 0, Math.sin(a) * r); }
  private dress() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d')!; g.fillStyle = DRESS; g.fillRect(0, 0, 512, 256); g.fillStyle = PEARL; for (let j = 0; j < 7; j++) for (let i = 0; i < 16; i++) for (const o of [0, -512]) { g.beginPath(); g.ellipse(16 + i * 32 + (j % 2) * 16 + o, 20 + j * 32, 7.4, 9.4, 0, 0, 7); g.fill(); } g.fillRect(0, 238, 512, 18);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide }); this.mats.push(m);
    const geo = new THREE.BufferGeometry(), n = (COL + 1) * ROW, uv = new Float32Array(n * 2), I: number[] = []; this.pos = new Float32Array(n * 3); this.fall = { r: new Float32Array(COL * ROW), v: new Float32Array(COL * ROW) }; for (let r = 0; r < ROW; r++) for (let k = 0; k <= COL; k++) { const i = r * (COL + 1) + k; uv[2 * i] = (k / COL) * 2; uv[2 * i + 1] = 1 - r / (ROW - 1); if (r && k) I.push(i, i - COL - 1, i - 1, i - 1, i - COL - 1, i - COL - 2); } geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(I);
    this.mesh = new THREE.Mesh(geo, m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.body.root.add(this.mesh);
    // cinturón ancho con moño atrás
    const P: number[] = [], J: number[] = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; for (const [y, e] of [[18.2, -1.4], [17.8, 0.1], [15.4, 0.5], [13, 0.3], [12.4, -1.2]]) { const w = this.waist(a, e); P.push(w.x, y, w.z); } } for (let i = 0; i < 48; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; J.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(J); b.computeVertexNormals(); const bk = this.waist(Math.PI, 1), B: Bit[] = [[b, PEARL], [SP(10, 8), PEARL, M4(bk.x, 15.4, 0, 0, 0, 0, 1.6, 2, 2)]];
    for (const s of [1, -1]) B.push([clay(d => V(bk.x - 0.6 + d.x * 1.5, 16.4 + d.y * (2 + 2.6 * (0.5 + 0.5 * d.z)), s * (5.6 + d.z * 5.2)), 18, 14), PEARL], [clay(d => V(bk.x - 1.4 + d.x * 0.7, 9 - 6 * d.y, s * (3.6 - 2.6 * d.y + d.z * 1.9)), 14, 12), PEARL]); this.put(0, merge(B), this.std({ roughness: 0.55, side: THREE.DoubleSide }));
  }
  /** La falda no es una tela suelta: cada punto está a cierta distancia del centro, nunca menos que las caderas y las piernas (así jamás las atraviesa), y esa distancia tiene inercia. Lo que empuja una rodilla arriba sigue colgando hacia abajo. */
  private skirt(dt: number, f: number) {
    const bones = this.body.bones, e = bones[0].matrix.elements, { r: R, v } = this.fall, L: number[][] = [], t = this.t; for (const o of [3, 16]) { const h = D1.setFromMatrixPosition(bones[o + 9].matrix), k = D2.setFromMatrixPosition(bones[o + 11].matrix), a = D3.setFromMatrixPosition(bones[o + 12].matrix); for (let i = 0; i <= 5; i++) { const q = i / 5; L.push([h.x + (k.x - h.x) * q, h.y + (k.y - h.y) * q, h.z + (k.z - h.z) * q, 14.4 - 3.6 * q]); } for (let i = 1; i <= 4; i++) { const q = i / 5; L.push([k.x + (a.x - k.x) * q, k.y + (a.y - k.y) * q, k.z + (a.z - k.z) * q, 10.4 - 2 * q]); } }
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, up = [0, 0, 0]; for (let c = 0; c < COL; c++) {
      const a = (c / COL) * Math.PI * 2, w = this.waist(a, 0.2), px = e[0] * w.x + e[4] * 13 + e[8] * w.z + e[12], py = e[1] * w.x + e[5] * 13 + e[9] * w.z + e[13], pz = e[2] * w.x + e[6] * 13 + e[10] * w.z + e[14], cx = e[12] + e[4] * 13, cz = e[14] + e[6] * 13, r0 = Math.hypot(px - cx, pz - cz), dx = (px - cx) / r0, dz = (pz - cz) / r0, back = Math.max(0, -dx), front = Math.max(0, dx); let y = py, last = r0, hull = r0, i0 = c * 3; up[0] = px; up[1] = py; up[2] = pz; this.pos.set(up, i0);
      for (let r = 1; r < ROW; r++) {
        const i = r * COL + c, q = r / (ROW - 1), yy = y - DROP * 0.93; let s = 0; for (const l of L) if (l[1] > yy - 8) { const g = 1 - Math.max(0, yy - l[1]) / 9; if (g > 0) s = Math.max(s, (l[0] - cx) * dx + (l[2] - cz) * dz + l[3] * Math.min(1, 0.4 + g)); } hull = Math.max(hull * (1 - 0.012 * r), s + 1.6);
        // forma en reposo: campana con pliegues; corriendo, adelante se pega y atrás se vuela
        const bell = r0 + (19 - 11 * f * front + 13 * f * back) * q ** 0.85 + (1.1 + 1.5 * q) * q * Math.cos(a * 10) + f * q * (2.5 + 5 * back) * Math.sin(t * 12 - r * 0.85 + Math.sin(a) * 1.4), to = Math.max(bell, hull);
        if (!R[i]) R[i] = to; for (let j = 0; j < n; j++) { v[i] += ((to - R[i]) * 210 - v[i] * 13) * h; R[i] += v[i] * h; } if (R[i] < hull) { R[i] = hull; v[i] = Math.max(0, v[i]); } const d = Math.max(-DROP * 0.9, Math.min(DROP * 0.9, R[i] - last)); y -= Math.sqrt(DROP * DROP - d * d); last = R[i]; const j = (r * (COL + 1) + c) * 3; this.pos[j] = cx + dx * R[i]; this.pos[j + 1] = Math.max(3, y); this.pos[j + 2] = cz + dz * R[i];
      }
    }
    for (let r = 0; r < ROW; r++) for (let k = 0; k < 3; k++) this.pos[(r * (COL + 1) + COL) * 3 + k] = this.pos[r * (COL + 1) * 3 + k];
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); const nn = g.attributes.normal; for (let r = 0; r < ROW; r++) { const a = r * (COL + 1), b = a + COL; D1.fromBufferAttribute(nn, a).add(D2.fromBufferAttribute(nn, b)).normalize(); nn.setXYZ(a, D1.x, D1.y, D1.z); nn.setXYZ(b, D1.x, D1.y, D1.z); }
  }
  /** Coloca el cuerpo y mueve lo que cuelga. `run` = velocidad a la que corre el mundo. */
  set(P: Pose, dt: number, run = 0) {
    const B = this.body; B.set(P); B.live(dt, 0.72, run); this.t += dt; this.eyes[0].forEach(x => (x.visible = !this.love)); this.eyes[1].forEach(x => { x.visible = this.love; x.scale.setScalar(1.12 + 0.16 * Math.sin(this.t * 9)); }); if (dt <= 0) return;
    const q0 = this.kiss, f = Math.min(1.4, run / 1100); this.lips.scale.set(1 + 1.5 * q0, 1 + 0.35 * q0, 1 - 0.4 * q0); this.skirt(dt, f);
    // la cartera cuelga del antebrazo izquierdo y el tomate se menea
    const el = B.at.elbow[1], ha = B.at.hand[1], n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; this.bag.position.copy(el).lerp(ha, 0.42); const hy = B.at.head.y; if (!this.bn[2]) this.bn[3] = hy; const vy = (hy - this.bn[3]) / dt; this.bn[2] = 1; this.bn[3] = hy;
    for (let i = 0; i < n; i++) { for (let j = 0; j < 2; j++) { this.bagV[j] += (-(this.bagA[j] - (j ? 0.15 * Math.sin(this.t * 6) : 0.35 * f + 0.3 * f * Math.sin(this.t * 13))) * 70 - this.bagV[j] * 5) * h; this.bagA[j] += this.bagV[j] * h; } this.bn[1] += (-this.bn[0] * 210 - this.bn[1] * 7 + vy * 0.11) * h; this.bn[0] = Math.max(-0.3, Math.min(0.3, this.bn[0] + this.bn[1] * h)); }
    this.bag.rotation.set(this.bagA[1], 0.3, -this.bagA[0]); this.bun.rotation.set(this.bn[0] * 0.5, 0, 0.12 + this.bn[0]); this.bun.scale.set(1 - this.bn[0] * 0.3, 1 + this.bn[0] * 0.5, 1 - this.bn[0] * 0.3);
  }
  dispose() { this.body.root.traverse(o => { const g = (o as THREE.Mesh).geometry; if (g && !(o as any).isSkinnedMesh && (o as any).__own) g.dispose(); }); for (const m of this.mats) m.dispose(); }
}


// ---- el beso ----
/** Cuánto dura todo, en segundos, y en qué momentos caen los besos (0–1). */
export const KISS = 3.1, MUA = [0.36, 0.47, 0.56];
/** Cuánto aprieta el beso en cada momento: sube en cada «mua». */
const press = (x: number) => MUA.reduce((a, m, i) => Math.max(a, Math.max(0, 1 - Math.abs(x - m) / (i ? 0.05 : 0.075))), 0);
export interface Scene { /** ella y él */ her: Pose; him: Pose; /** dónde queda ella respecto de él, y hacia dónde mira */ x: number; z: number; yaw: number; /** trompa 0–1 */ pout: number; /** cuánto está dentro de la escena: 0 corriendo, 1 abrazados */ in: number; /** él mareado, 0–1 */ dizzy: number }
/** Todo el abrazo según el avance `x` (0–1). Ella llega por el lado `s` (−1 izquierda, 1 derecha), lo levanta, le da tres besos en la cara y se despide. */
export function smooch(x: number, w: number, s: number): Scene {
  const come = ramp(x, 0, 0.13), lift = ramp(x, 0.1, 0.24) * (1 - ramp(x, 0.63, 0.71)), near = ramp(x, 0.2, 0.33) * (1 - ramp(x, 0.6, 0.68)), k = press(x), bye = ramp(x, 0.7, 0.8), dz = ramp(x, 0.68, 0.78), sw = Math.sin(w * 7) * lift, kick = Math.sin(w * 19) * lift, u = 0.55 + 0.45 * k;
  // ella, mirándolo de lado
  const her = pose({ p: [1.5 * k, 81 + 2.5 * k, 2 * Math.sin(w * 3)], r: [0, 2 * come + 3 * near + 1.5 * k, 0], c: [0, 2 * come + 8 * near + 4 * k, 0], h: [0, -9 * near + 3 * k, -s * 5 * near], f: [[-7, ANKLE, 15], [6, ANKLE, 15]], t: [[0, 20], [0, 16]], k: [0.3, 0.3], a: [[45, -3 + 2 * sw, -11, 70], [43, -19 - 2 * sw, -12, 70]], e: [[0.1, -0.2, 1], [0.1, -0.4, 1]] });
  if (come < 1) mix(her, pose({ p: [0, 82, 0], r: [0, 4, 0], c: [0, 2, 0], h: [0, 0, 0], f: [[-7, ANKLE, 15], [9, ANKLE, 15]], t: [[0, 20], [0, 16]], k: [0.3, 0.3], a: [[40, 6, 28, 40], [40, 4, 28, 40]], e: [[-0.1, -0.6, 1], [-0.1, -0.6, 1]] }), 1 - come);
  if (bye > 0) { const q = Math.sin(w * 13); mix(her, pose({ p: [-2, 82, 0], r: [0, 1, 0], c: [0, -3, 3 * Math.sin(w * 6)], h: [0, 2, 8 * Math.sin(w * 6)], f: [[-4, ANKLE, 14], [5, ANKLE, 14]], t: [[0, 18], [0, 14]], k: [0.3, 0.3], a: [[22, 30 + 3 * q, 22 + 11 * q, 0], [20, -10, -2, 60]], e: [[0, -1, 0.8], [-0.1, -0.7, 0.9]] }), bye); }
  // él: tieso, con los pies en el aire y la cara apretada para el otro lado
  const him = pose({ p: [0, 81.5 + 13 * lift, 0], r: [0, -2 * lift, s * (3 * lift + 2 * sw)], c: [0, -3 * lift, -s * (3 * near + 3 * k)], h: [s * 10 * near * (1 - k), -4 * near, -s * (9 * near + 17 * k)], f: [[1 + 9 * kick, ANKLE + 16 * lift + 5 * Math.max(0, kick), 9], [1 - 9 * kick, ANKLE + 16 * lift + 5 * Math.max(0, -kick), 9]], t: [[-30 * lift, 8], [-30 * lift, 8]], k: [0.2, 0.2], b: [0, 0], a: [[6, -50, 6 + 7 * u * lift, 10], [6, -50, 6 + 7 * u * lift, 10]], e: [[-0.8, -0.2, 0.7], [-0.8, -0.2, 0.7]] });
  if (dz > 0) { const d = w * 6; mix(him, pose({ p: [2.4 * Math.sin(d), 79, 3.4 * Math.cos(d)], r: [0, 4, 6 * Math.cos(d)], c: [0, 4, -7 * Math.cos(d)], h: [18 * Math.sin(d), 6, 13 * Math.cos(d)], f: [[-7, ANKLE, 14], [8, ANKLE, 14]], t: [[0, 14], [0, 10]], k: [0.35, 0.35], a: [[14, -44, 22, 10], [14, -44, 22, 10]], e: [[-0.7, -0.4, 0.8], [-0.7, -0.4, 0.8]] }), dz); }
  const gap = 44 - 6 * near - 2 * k + 30 * bye; return { her, him, x: -60 * (1 - come) + 3, z: s * (gap + 26 * (1 - come)), yaw: s * H * come, pout: Math.max(ramp(x, 0.16, 0.3) * (1 - ramp(x, 0.6, 0.68)), 0), in: come * (1 - ramp(x, 0.9, 1)), dizzy: dz };
}
export { copy };
