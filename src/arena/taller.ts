/* Vestidor y podio: el personaje con su skin sobre un disco, para mirarlo por todos lados, y los tres primeros de la semana juntos. */
import * as THREE from 'three';
import type { Slot, Skin } from '../core/skins';
import type { Athlete } from '../engine/athlete';
import * as MV from './moves';
import { Body, copy, mix, pose, type Pose } from './rig';
import { Bits, disc, lathe, M4, merge, PAL, Stage } from './stage';

const H = Math.PI / 2, sm = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
/** Cómo se para cada uno: respira, cambia el peso y mira alrededor. `n` hace que no se muevan todos igual. */
export function idle(w: number, n = 0): Pose {
  const t = w + n * 7.3, b = Math.sin(t * 1.9), sh = Math.sin(t * 0.55) * 2.6, look = 16 * Math.sin(t * 0.43 + 1) * sm(Math.sin(t * 0.31) * 2);
  return pose({ p: [0.4, 82.9 + 0.35 * b, sh], r: [0, 1.5, sh * 0.9], c: [sh * 0.6, 1.5 - b, -sh * 1.5], h: [look, -3 + b, sh * 0.5], a: [[5, -53 + 0.6 * b, 13, 32], [5, -53 + 0.6 * b, 13, 32]], e: [[-1, -0.2, 0.55], [-1, -0.2, 0.55]], f: [[-1, 7.1, 13], [2, 7.1, 13]], t: [[0, 14], [0, 12]], k: [0.16, 0.16] });
}
/** Gestos para celebrar una pieza nueva o el primer lugar. */
const GESTS: ((x: number, w: number) => Pose)[] = [
  (x, w) => MV.cheer(w),
  // bíceps
  (x, w) => { const b = 0.5 + 0.5 * Math.sin(w * 7); return pose({ p: [0, 82 + 0.8 * b, 0], r: [0, 0, 0], c: [0, -4, 2 * Math.sin(w * 3.5)], h: [18 * Math.sin(w * 1.8), 0, 0], a: [[4, 21 + 3 * b, 33, 105], [4, 21 + 3 * b, 33, 105]], e: [[0, -0.2, 1], [0, -0.2, 1]], f: [[0, 7.1, 15], [0, 7.1, 15]], t: [[0, 16], [0, 16]], k: [0.2, 0.2] }); },
  // brazos cruzados atrás y pecho afuera
  (x, w) => pose({ p: [0, 83, 0], r: [0, -2, 0], c: [6 * Math.sin(w * 1.5), -6, 0], h: [10 * Math.sin(w * 1.1), 6, 0], a: [[-6, -44, 24, 60], [-6, -44, 24, 60]], e: [[-0.7, 0, 1], [-0.7, 0, 1]], f: [[0, 7.1, 15], [0, 7.1, 15]], t: [[0, 15], [0, 15]], k: [0.16, 0.16] }),
];
interface Guy { B: Body; w: number; n: number; gest: number; gt: number; mood: number }
/** Desde dónde se mira cada parte: ángulo (0 = de frente), altura de la cámara, a qué altura mira y qué tan cerca. */
const EYE: Record<Slot | 'todo', [number, number, number, number]> = { todo: [0.5, 104, 88, 1], body: [0.45, 108, 92, 0.94], top: [0.5, 122, 112, 0.62], pat: [0.55, 118, 104, 0.68], low: [0.6, 76, 62, 0.66], shoe: [0.85, 40, 14, 0.42], head: [0.55, 160, 156, 0.4], back: [2.65, 128, 108, 0.74], trail: [1.75, 84, 78, 1.05] };

export class Taller {
  st: Stage; private guys: Guy[] = []; private bits: Bits; private spin = 0; private vs = 0; private to: number | null = null; private eye = [...EYE.todo]; private goal = [...EYE.todo]; private t = 0; private run = 0; private runTo = 0; private stand = new THREE.Group(); private u = 0; private drop = 0;
  constructor(canvas: HTMLCanvasElement, private A: Athlete, private mode: 'vestidor' | 'podio' = 'vestidor') {
    this.st = new Stage(canvas, { fov: mode === 'podio' ? 30 : 32, alpha: true }); const S = this.st.scene; S.fog = null; this.st.R.setClearColor(0x000000, 0); this.st.key.position.set(210, 380, 170); this.st.key.intensity = 2.7; Object.assign(this.st.key.shadow.camera, { left: -230, right: 230, top: 260, bottom: -120 }); this.st.light('#ff7a88', 2.1, -160, 170, -260); this.st.light('#8f6bff', 1.7, -220, 130, 240); S.add(this.stand); this.bits = new Bits(S, 150);
  }
  /** Gira con el dedo. */
  drag(dx: number) { this.spin += dx * 0.011; this.vs = dx * 0.011; this.to = null; }
  /** Acerca la cámara a una parte del cuerpo. */
  focus(s: Slot | 'todo') { this.goal = [...EYE[s]]; this.to = 0; this.runTo = s === 'trail' ? 1100 : 0; }
  /** `all` = quiénes se ven, del primero al último. */
  show(all: Skin[]) {
    const S = this.st.scene; if (all.length !== this.guys.length) { this.guys.forEach(g => S.remove(g.B.root)); this.guys = all.map((k, i) => { const B = new Body(this.A, { skin: k, maps: this.mode === 'podio' ? 1024 : 2048 }); B.paint({ m: ['cuadriceps', 'pecho', 'delt_ant', 'biceps'], m2: ['gluteo_mayor', 'delt_lat', 'dorsal', 'gemelos'], m3: ['abdomen', 'oblicuos'] }); S.add(B.root); return { B, w: 0, n: i, gest: this.mode === 'podio' && i === 0 ? 1 : -1, gt: 0, mood: 0 }; }); this.floor(); } else all.forEach((k, i) => this.guys[i].B.dress(k)); this.guys.forEach((g, i) => this.place(g, i));
  }
  private spots(): [number, number, number][] { return this.mode !== 'podio' ? [[0, 7, 0]] : this.guys.length === 2 ? [[53, 46, 0], [-53, 28, 14]] : [[0, 46, 0], [-94, 28, 14], [94, 15, 14]]; }
  private place(g: Guy, i: number) { const [x, y, z] = this.spots()[i]; g.B.root.position.set(z, y, -x); g.B.root.rotation.y = this.mode === 'podio' ? (x / 94) * 0.24 : 0; }
  /** El piso son discos: uno para el vestidor y una torre por puesto en el podio. */
  private floor() {
    this.stand.traverse(o => (o as THREE.Mesh).geometry?.dispose()); this.stand.clear(); const D = disc(48), L: [THREE.BufferGeometry, string, THREE.Matrix4?][] = [], m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
    this.spots().slice(0, this.guys.length).forEach(([x, y, z], i) => { const n = Math.max(1, Math.round(y / 15)), h = y / n; for (let k = 0; k < n; k++) L.push([D, this.mode === 'podio' ? [PAL.coral, PAL.lila, PAL.mid][i] : k % 2 ? PAL.mid : PAL.lila, M4(z, h * (k + 0.5), -x, 0, k * 0.6, 0, this.mode === 'podio' ? 44 : 62, h * 0.97, this.mode === 'podio' ? 44 : 62)]); L.push([lathe([[0.01, 0], [1, 0], [1, -0.02], [0.01, -0.02]], 40), this.mode === 'podio' ? ['#ff6f7d', '#a489ff', '#7f5cf0'][i] : '#a489ff', M4(z, y, -x, 0, 0, 0, this.mode === 'podio' ? 33 : 47, 1, this.mode === 'podio' ? 33 : 47)]); });
    const x = new THREE.Mesh(merge(L), m); x.receiveShadow = x.castShadow = true; this.stand.add(x); const sh = new THREE.Mesh(new THREE.CircleGeometry(230, 40).rotateX(-H), new THREE.ShadowMaterial({ opacity: 0.42, color: '#0c0416' })); sh.receiveShadow = true; this.stand.add(sh);
  }
  /** Festejo con papel picado: al ganar una pieza. */
  party(i = 0) { const g = this.guys[i]; if (!g) return; g.gest = [1, 0, 1, 2][(Math.random() * 4) | 0]; g.gt = 1.9; this.drop = 1; const p = g.B.root.position; this.bits.burst(70, p.x, p.y + 120, p.z, { v: 210, up: 360, s: 6.5, T: 1.6, g: 520, spread: 60, colors: [PAL.gold, PAL.paper, PAL.coral, PAL.lila, ...g.B.look.c] }); }
  step(dt: number) {
    this.t += dt; if (Math.abs(this.vs) > 1e-4 && this.to == null) { this.spin += this.vs * Math.min(1, dt * 60) * 0.9; this.vs *= Math.exp(-dt * 4); } if (this.to != null) { const w = Math.PI * 2, d = ((((this.to - this.spin) % w) + w * 1.5) % w) - w / 2; this.spin += d * Math.min(1, dt * 7); } for (let k = 0; k < 4; k++) this.eye[k] += (this.goal[k] - this.eye[k]) * Math.min(1, dt * 6); this.run += (this.runTo - this.run) * Math.min(1, dt * 3); if (this.drop > 0) this.drop = Math.max(0, this.drop - dt * 2.2); this.bits.step(dt);
    for (const g of this.guys) {
      g.w += dt; if (g.gt > 0) g.gt -= dt; else if (this.mode === 'vestidor') g.gest = -1; const on = g.gest >= 0 && (this.mode === 'podio' || g.gt > 0) ? 1 : 0; g.mood += (on - g.mood) * Math.min(1, dt * 8); let P = idle(g.w, g.n); if (g.mood > 0.01 && g.gest >= 0) mix(P, GESTS[g.gest](g.gt, g.w), g.mood);
      if (this.run > 40) { const G = MV.gait(this.run); this.u += dt * G.cad; const R = copy(MV.run(this.u, G)); P = mix(P, R, Math.min(1, this.run / 420)); const T = g.B.look.trail, p = g.B.root.position; if (T.n && this.run > 500 && Math.random() < T.n * dt) this.bits.burst(1, p.x - 26, p.y + 8 + Math.random() * 14, p.z + (Math.random() - 0.5) * 26, { v: T.v, up: T.up, s: T.s * 0.85, T: T.T, g: T.g, colors: T.colors, vx: -420 }); }
      g.B.set(P); g.B.root.updateMatrixWorld(true); g.B.live(dt, 0, this.run); g.B.effort(0.28 + 0.4 * g.mood, dt);
    }
  }
  draw(dt: number) {
    const S = this.st; S.size(); const a = S.cam.aspect; if (this.mode === 'podio') { const d = Math.max(470, 560 / Math.min(1.5, Math.max(0.6, a)) * (this.guys.length > 1 ? 1 : 0.86)); S.base.set(d, 158 + d * 0.05, 0); S.look.set(0, this.guys.length > 1 ? 84 : 92, 0); } else { const [an, y, ly, near] = this.eye, d = (395 / Math.min(1, Math.max(0.62, a * 1.18))) * near, q = an + this.spin + 0; S.base.set(Math.cos(q) * d, y + 6 + d * 0.06, Math.sin(q) * d); S.look.set(0, ly + 7, 0); } S.key.target.position.set(0, 70, 0); S.render(this.t, dt);
  }
  dispose() { this.st.dispose(); }
}

/** Miniaturas de las piezas, en una sola hoja: se hace al construir la app (tools/render) y no en el teléfono. */
export class Fotos {
  private st: Stage; private B: Body;
  constructor(canvas: HTMLCanvasElement, A: Athlete, skin: Skin) { this.st = new Stage(canvas, { fov: 28, dpr: 1, alpha: true }); this.st.R.setClearColor(0x000000, 0); this.st.key.position.set(210, 380, 170); this.st.light('#ff7a88', 1.8, -160, 170, -260); this.st.light('#8f6bff', 1.7, -220, 130, 240); this.B = new Body(A, { skin, maps: 2048 }); this.B.paint({ m: ['cuadriceps', 'pecho', 'delt_ant', 'biceps'], m2: ['gluteo_mayor', 'delt_lat', 'dorsal', 'gemelos'], m3: ['abdomen', 'oblicuos'] }); this.st.scene.add(this.B.root); }
  shot(k: Skin, eye: [number, number, number, number], w = 0.4, run = 0) { this.B.dress(k); this.B.effort(0.5, 1); const G = MV.gait(run || 10), P = run ? MV.run(0.1, G) : idle(w); for (let i = 0; i < 50; i++) { this.B.set(run ? MV.run(0.1 + (i - 49) * 0.016 * G.cad, G) : P); this.B.root.updateMatrixWorld(true); this.B.live(0.016, 0, run); } const [an, y, ly, d] = eye; this.st.base.set(Math.cos(an) * d, y, Math.sin(an) * d); this.st.look.set(0, ly, 0); this.st.key.target.position.set(0, 90, 0); this.st.render(0, 0.016); return this.st.canvas; }
}

