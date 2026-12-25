/* La persecución de Corre: cuánto se acerca la tía con cada choque, dónde se ve (en un espejo retrovisor cuando viene lejos, en pantalla cuando ya está encima)
   y la escena en que por fin lo alcanza, lo abraza y le llena la cara de besos. No es un castigo: cuesta el multiplicador y tres segundos. */
import * as THREE from 'three';
import type { Athlete } from '../engine/athlete';
import type { Body } from './rig';
import { mix, type Pose } from './rig';
import { skull } from './props';
import { chase, KISS, MUA, smooch, Tia, type Scene } from './tia';
import type { Stage } from './stage';

/** Reglas: cuánto se acerca en cada choque y cuánto se aleja por segundo corriendo bien, con cada disco y con turbo. */
export const RULE = { crash: 0.42, rest: 0.042, disc: 0.007, turbo: 0.75, start: 0.3, /** no lo pilla si queda menos que esto de juego */ late: KISS + 3 };
export const calmDown = (n: number, dt: number, turbo: boolean, stun: boolean) => Math.max(0, n - dt * (turbo ? RULE.turbo : stun ? 0 : RULE.rest));
/** Distancia en centímetros según la cercanía (0 lejos, 1 encima). */
export const gapOf = (n: number) => 60 + 1240 * (1 - Math.min(1, Math.max(0, n))) ** 1.25;
export const SAYS = ['¡Un besito!', '¡Ven con la tía!', '¡No te arranques!', '¡Mi niño lindo!', '¡Uno chiquitito!', '¡Qué grande estás!', '¡Ya casi!', '¡Dame la carita!'];
const sm = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/** Espejo retrovisor: se dibuja en el mismo lienzo, en un rincón, con la cámara mirando hacia atrás. */
class Mirror {
  cam = new THREE.PerspectiveCamera(25, 2.4, 20, 5000); /** 0 guardado arriba, 1 a la vista */ on = 0; private v = 0; private front = new THREE.Scene(); private o = new THREE.OrthographicCamera(0, 1, 0, -1, -1, 1); private g = new THREE.Group(); private rim: THREE.MeshBasicMaterial; private A = new THREE.Color('#8f6bff'); private B = new THREE.Color('#ff5263');
  static W = 186; static H = 76;
  constructor() {
    const rr = (w: number, h: number, r: number, S: THREE.Path) => { S.moveTo(-w + r, -h); S.lineTo(w - r, -h); S.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false); S.lineTo(w, h - r); S.absarc(w - r, h - r, r, 0, Math.PI / 2, false); S.lineTo(-w + r, h); S.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false); S.lineTo(-w, -h + r); S.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false); return S; }, a = Mirror.W / 2, b = Mirror.H / 2, basic = (c: string, o = 1) => new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, toneMapped: false, transparent: o < 1, opacity: o }), ring = (e: number, t: number, r: number, m: THREE.Material) => { const S = rr(a + t, b + t, r + t, new THREE.Shape()) as THREE.Shape; S.holes.push(rr(a - e, b - e, r - e, new THREE.Path())); const x = new THREE.Mesh(new THREE.ShapeGeometry(S, 10), m); this.g.add(x); return x; };
    const arm = new THREE.Mesh(new THREE.PlaneGeometry(13, 26), basic('#1a0a16')); arm.position.y = b + 18; this.g.add(arm); ring(1, 12, 16, basic('#1a0a16')).renderOrder = 1; ring(1, 8, 16, (this.rim = basic('#8f6bff'))).renderOrder = 2;
    // brillo en diagonal, para que se lea como un vidrio
    const S = new THREE.Shape([[-a + 18, -b + 1], [-a + 40, -b + 1], [-a + 74, b - 1], [-a + 52, b - 1]].map(p => new THREE.Vector2(p[0], p[1]))), s = new THREE.Mesh(new THREE.ShapeGeometry(S), basic('#ffffff', 0.13)); s.renderOrder = 3; this.g.add(s); this.front.add(this.g);
  }
  step(dt: number, want: boolean) { const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (((want ? 1 : 0) - this.on) * 150 - this.v * 15) * h; this.on += this.v * h; } if (!want && this.on < 0.01) { this.on = 0; this.v = 0; } }
  /** `top` = dónde queda el borde de arriba, en píxeles; `near` tiñe el marco. */
  draw(st: Stage, top: number, near: number, t: number, hide: THREE.Object3D[], before: () => void) {
    if (this.on < 0.02) return; const R = st.R, w = st.canvas.clientWidth, h = st.canvas.clientHeight, W = Mirror.W, H = Mirror.H, x = (w - W) / 2, y = top - (1 - this.on) * (top + H + 40), yb = h - y - H; if (yb >= h) return; const was = hide.map(o => o.visible); hide.forEach(o => (o.visible = false)); before();
    R.shadowMap.autoUpdate = false; R.setScissorTest(true); R.setScissor(x, yb, W, H); R.setViewport(x, yb, W, H); this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); R.render(st.scene, this.cam); R.setScissorTest(false); R.setViewport(0, 0, w, h); hide.forEach((o, i) => (o.visible = was[i]));
    this.rim.color.copy(this.A).lerp(this.B, sm((near - 0.3) / 0.4) * (0.75 + 0.25 * Math.sin(t * 12))); this.o.right = w; this.o.bottom = -h; this.o.updateProjectionMatrix(); this.g.position.set(w / 2, -(y + H / 2), 0); const a = R.autoClear; R.autoClear = false; R.render(this.front, this.o); R.autoClear = a; R.shadowMap.autoUpdate = true;
  }
  dispose() { this.g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
}

export class Caza {
  her: Tia; private mir = new Mirror(); /** cercanía que se ve, suavizada */ k = 0; private z = 0; private side = -1; private blob: THREE.Mesh; private mark: THREE.Mesh; /** cuánto quedó atrás después del beso */ left = -1; private u = 0; private q: Scene | null = null; private on = false;
  constructor(A: Athlete, private st: Stage, private him: Body, blob: THREE.Mesh) {
    this.her = new Tia(A, st.scene); this.her.body.root.scale.setScalar(1.06); this.her.body.root.visible = false; this.blob = new THREE.Mesh(blob.geometry, (blob.material as THREE.Material).clone()); this.blob.visible = false; st.scene.add(this.blob);
    // la marca del labial queda en la cara hasta que termina el descanso
    const c = document.createElement('canvas'); c.width = 96; c.height = 72; const g = c.getContext('2d')!; g.fillStyle = '#e01237'; g.translate(48, 36); g.beginPath(); g.moveTo(-42, -1); g.bezierCurveTo(-28, -22, -14, -32, 0, -19); g.bezierCurveTo(14, -32, 28, -22, 42, -1); g.bezierCurveTo(24, -7, 10, -3, 0, -4); g.bezierCurveTo(-10, -3, -24, -7, -42, -1); g.fill(); g.beginPath(); g.moveTo(-38, 5); g.bezierCurveTo(-20, 1, -8, 5, 0, 4); g.bezierCurveTo(8, 5, 20, 1, 38, 5); g.bezierCurveTo(24, 32, -24, 32, -38, 5); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 1.6; for (let i = -7; i < 8; i++) { g.beginPath(); g.moveTo(i * 5.4, -26); g.lineTo(i * 4.6 + 1, 28); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.mark = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.8), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide })); this.mark.visible = false; him.bones[2].add(this.mark);
  }
  reset(near: number) { this.k = near; this.z = 0; this.left = -1; this.q = null; this.mark.visible = false; }
  /** Lado por el que viene: −1 izquierda, 1 derecha. */ get from() { return this.side; }
  /** Dónde está ella, para que vuelen los obstáculos que pasa a llevar. */ get at() { return { gap: gapOf(this.k), z: this.z, on: this.on && this.left < 0 && !this.q }; }
  stamp(s: number) { const p = skull(7.4, s * 1.02, 0.45), n = skull(7.4, s * 1.02, 3).sub(p); this.mark.position.copy(p); this.mark.rotation.set(0, Math.atan2(n.x, n.z), s * 0.25, 'YXZ'); this.mark.visible = true; }
  /** Coloca a la tía. `x` = avance de la escena del beso (−1 si no hay); devuelve cómo va él mientras dura. */
  pose(dt: number, o: { near: number; x: number; z: number; v: number; t: number; cam: number; wall: boolean; demo: boolean }): Scene | null {
    const B = this.her.body, root = B.root; if (o.x >= 0) { const q = (this.q = smooch(o.x, o.t, this.side)); this.k = 1; if (o.x > 0.78) this.left = Math.max(0, this.left) + o.v * dt; else this.left = -1; root.visible = this.on = true; this.z = o.z + q.z; root.position.set(q.x - Math.max(0, this.left), 0, this.z); root.rotation.y = q.yaw; this.her.kiss = q.pout; this.her.love = o.x > 0.12 && o.x < 0.7; this.her.set(q.her, dt, 0); this.shade(root.position.x); return q; }
    if (this.left >= 0) { // se queda despidiéndose mientras él se va
      this.left += o.v * dt; const q = smooch(0.99, o.t, this.side); root.position.x = q.x - this.left; this.her.love = false; this.her.kiss = 0; this.her.set(q.her, dt, 0); this.shade(root.position.x); if (this.left > 620) { this.left = -1; this.k = 0; this.q = null; root.visible = this.on = this.blob.visible = false; } return null;
    }
    this.q = null; this.k += (o.near - this.k) * Math.min(1, dt * (o.near > this.k ? 3.4 : 2)); if (o.near <= 0 && this.k < 0.03) { this.k = 0; root.visible = this.on = this.blob.visible = false; return null; } this.on = true;
    const to = -o.cam; if (Math.abs(this.z - o.z) < 24 || Math.sign(this.z - o.z) === to || this.k < 0.6) this.side = to; const lat = o.wall ? 0 : this.side * 70, zt = o.z * (o.wall ? 1 : 0.92) + lat; this.z += (zt - this.z) * Math.min(1, dt * 4.5); const gap = gapOf(this.k), v = Math.max(700, o.v); this.u += dt * 1.72 * Math.min(1.25, v / 1100 + 0.2);
    root.visible = true; root.position.set(-gap, 0, this.z); root.rotation.y = Math.atan2(this.z - o.z, gap + 260) * 0.7; this.her.love = this.k > 0.62; this.her.kiss = sm((this.k - 0.6) / 0.3) * (0.7 + 0.3 * Math.sin(o.t * 5)); this.her.set(chase(this.u % 1, v, o.t, sm((this.k - 0.25) / 0.5)), dt, v); this.shade(-gap); return null;
  }
  private shade(x: number) { this.blob.visible = true; this.blob.position.set(x, 1, this.z); this.blob.scale.set(150, 1, 118); }
  /** Después de dibujar la escena: el espejo, si viene lejos. `top` en píxeles. */
  after(dt: number, o: { t: number; z: number; top: number; show: boolean; sky: (cam: THREE.PerspectiveCamera, look: THREE.Vector3) => void }) {
    const want = o.show && this.on && this.left < 0 && !this.q && this.k > 0.04 && this.k < (this.mir.on > 0.5 ? 0.74 : 0.66); this.mir.step(dt, want); if (this.mir.on < 0.02) return; const gap = gapOf(this.k), c = this.mir.cam; c.position.set(-18, 166, o.z + (this.z - o.z) * 0.25); LOOK.set(-gap, 112 + 40 * sm((420 - gap) / 260), this.z); c.lookAt(LOOK); this.mir.draw(this.st, o.top, this.k, o.t, [this.him.root], () => o.sky(c, LOOK));
  }
  /** En el dibujo principal sobra cuando viene detrás de la cámara. */
  get hidden() { return this.on && this.left < 0 && !this.q && gapOf(this.k) > 640; }
  dispose() { this.mir.dispose(); this.her.dispose(); }
}
const LOOK = new THREE.Vector3();
export { KISS, MUA, mix, type Pose };
