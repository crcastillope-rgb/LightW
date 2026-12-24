/* Escenario común de los juegos 3D: luces, calidad que se ajusta sola, sacudida de cámara, mundo curvo y partículas. */
import * as THREE from 'three';

export const PAL = { ink: '#1a0a16', night: '#160c1f', plum: '#24134d', violet: '#3a2273', mid: '#6a47e6', lila: '#8f6bff', pale: '#b7a1ff', paper: '#f6effc', coral: '#ff5263', rose: '#ff9aa6', gold: '#ffc83d' };
export const lin = (c: string) => new THREE.Color(c);
/** Curva del mundo: x = hacia el lado, y = hacia abajo; z = posición de la cámara. */
export const BEND = { value: new THREE.Vector3(0, 0, 0) };
/** Material con la curva del mundo. Sirve para piezas sueltas y repetidas. */
export function curved<T extends THREE.Material>(m: T, extra?: (s: any) => void): T {
  m.onBeforeCompile = s => {
    s.uniforms.uBend = BEND; s.vertexShader = 'uniform vec3 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
mvPosition = instanceMatrix * mvPosition;
#endif
vec4 wq = modelMatrix * mvPosition; float bd = max(0.0, wq.x - uBend.z); wq.y -= uBend.y * bd * bd; wq.z += uBend.x * bd * bd; mvPosition = viewMatrix * wq; gl_Position = projectionMatrix * mvPosition;`); extra?.(s);
  }; m.customProgramCacheKey = () => 'curva' + (extra ? extra.toString().length : ''); return m;
}
/** Une piezas en una sola malla con color por vértice: [geometría, color, matriz]. */
export function merge(list: [THREE.BufferGeometry, string, THREE.Matrix4?][]): THREE.BufferGeometry {
  let n = 0, k = 0; const G = list.map(([g, c, m]) => { const q = g.index ? g : g.clone(); if (!q.index) q.setIndex(Array.from({ length: q.attributes.position.count }, (_, i) => i)); const r = q.clone(); if (m) r.applyMatrix4(m); n += r.attributes.position.count; k += r.index!.count; return [r, lin(c)] as const; });
  const p = new Float32Array(n * 3), o = new Float32Array(n * 3), c = new Float32Array(n * 3), x = new Uint32Array(k); let a = 0, b = 0;
  for (const [g, col] of G) { const m = g.attributes.position.count; p.set(g.attributes.position.array as any, a * 3); o.set(g.attributes.normal.array as any, a * 3); for (let i = 0; i < m; i++) c.set([col.r, col.g, col.b], (a + i) * 3); const I = g.index!.array; for (let i = 0; i < I.length; i++) x[b + i] = I[i] + a; a += m; b += I.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(o, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(x, 1)); return g;
}
export const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
export const lathe = (p: number[][], n = 28) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n);
/** Disco de canto grueso y cara hundida, eje Y, radio 1 y grosor 1. */
/** Disco liviano, para lo que se repite mucho o queda lejos. */
export const disc0 = (n = 16) => lathe([[0.001, -0.5], [0.95, -0.5], [1, -0.36], [1, 0.36], [0.95, 0.5], [0.001, 0.5]], n);
export const disc = (n = 28) => lathe([[0.001, -0.3], [0.3, -0.3], [0.72, -0.3], [0.8, -0.5], [0.95, -0.5], [1, -0.36], [1, 0.36], [0.95, 0.5], [0.8, 0.5], [0.72, 0.3], [0.3, 0.3], [0.001, 0.3]], n);

export class Stage {
  R: THREE.WebGLRenderer; scene = new THREE.Scene(); cam: THREE.PerspectiveCamera; key: THREE.DirectionalLight; private shake = 0; private ms = 16; private level = 0; private dpr: number; private n = 0; base = new THREE.Vector3(); look = new THREE.Vector3(); roll = 0; /** cuánto sube la escena en pantalla (0–1), para dejar sitio a los textos de abajo */ lift = 0;
  constructor(public canvas: HTMLCanvasElement, o: { fov?: number; dpr?: number; alpha?: boolean } = {}) {
    this.R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !!o.alpha, powerPreference: 'high-performance' }); this.dpr = Math.min(devicePixelRatio || 1, o.dpr ?? 2); this.R.setPixelRatio(this.dpr); this.R.shadowMap.enabled = true; this.R.shadowMap.type = THREE.PCFSoftShadowMap; this.R.toneMapping = THREE.NeutralToneMapping; this.R.toneMappingExposure = 1; this.cam = new THREE.PerspectiveCamera(o.fov ?? 60, 1, 20, 12000);
    const e = new THREE.Scene(), box = (c: string, i: number, w: number, h: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: lin(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.background = lin('#2b1f3d'); box('#ffffff', 8, 9, 6, -5, 8, 4); box('#ff8a90', 5, 10, 5, 9, 1, 0); box('#8f6bff', 6, 4, 9, -4, 1, -9); box('#c9b8ff', 4, 4, 9, -4, 2, 9); box('#3a2a50', 1, 20, 20, 0, -7, 0); const g = new THREE.PMREMGenerator(this.R); this.scene.environment = g.fromScene(e, 0.03).texture; this.scene.environmentIntensity = 0.7; g.dispose();
    this.key = new THREE.DirectionalLight('#fff3ea', 2.6); this.key.castShadow = true; this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.bias = -0.0006; this.key.shadow.normalBias = 1.2; this.key.shadow.radius = 4; Object.assign(this.key.shadow.camera, { left: -170, right: 170, top: 190, bottom: -150, near: 10, far: 1100 }); this.scene.add(this.key, this.key.target);
  }
  light(c: string, i: number, x: number, y: number, z: number) { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); this.scene.add(l, l.target); return l; }
  size() { const c = this.canvas, w = c.clientWidth, h = c.clientHeight, p = this.R.getPixelRatio(); if (!w || !h || (c.width === Math.floor(w * p) && c.height === Math.floor(h * p))) return; this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /** Sacudida de cámara; con «reducir movimiento» activado en el teléfono, no se mueve. */
  bump(k: number) { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.shake = Math.min(1, Math.max(this.shake, k)); }
  render(t: number, dt: number) {
    this.size(); this.shake *= Math.exp(-dt * 7); const s = this.shake * this.shake * 26, c = this.cam; c.position.copy(this.base).add(V.set(Math.sin(t * 71) * s, Math.sin(t * 83 + 1) * s, Math.sin(t * 97 + 2) * s)); c.up.set(0, 1, 0); c.lookAt(this.look); if (this.roll) c.rotateZ(this.roll); const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (this.lift > 0.001) c.setViewOffset(w, h, 0, h * this.lift, w, h); else if (c.view?.enabled) c.clearViewOffset(); this.R.render(this.scene, c);
  }
  /** Si el teléfono no alcanza a dibujar fluido, baja la resolución y después las sombras. */
  pace(dt: number) { this.ms += (Math.min(80, dt * 1000) - this.ms) * 0.05; if (++this.n < 70 || this.ms < 21 || this.level > 3) return; this.n = 0; this.level++; if (this.level === 3) { this.key.castShadow = false; } else this.R.setPixelRatio(Math.max(1, this.dpr * [1, 0.78, 0.6, 0.6, 0.5][this.level])); }
  dispose() { this.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); for (const x of Array.isArray(m.material) ? m.material : [m.material]) x.dispose(); } }); this.scene.environment?.dispose(); this.R.dispose(); this.R.forceContextLoss?.(); }
}
const V = new THREE.Vector3(), Qx = new THREE.Quaternion(), Ex = new THREE.Euler(), Mx = new THREE.Matrix4(), Sx = new THREE.Vector3();
/** Partículas simples: trocitos con peso, giro y color. */
export class Bits {
  mesh: THREE.InstancedMesh; private P: { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; w: number; s: number; t: number; T: number; g: number }[] = []; private i = 0;
  constructor(scene: THREE.Scene, public n = 160, geo: THREE.BufferGeometry = new THREE.BoxGeometry(1, 1, 0.35)) { this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff' }), n); this.mesh.frustumCulled = false; this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); for (let i = 0; i < n; i++) { this.P.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, r: 0, w: 0, s: 0, t: 1, T: 1, g: 0 }); this.mesh.setMatrixAt(i, Mx.makeScale(0, 0, 0)); } scene.add(this.mesh); }
  burst(n: number, x: number, y: number, z: number, o: { v?: number; up?: number; s?: number; T?: number; g?: number; colors?: string[]; vx?: number; spread?: number } = {}) { const { v = 260, up = 200, s = 7, T = 0.8, g = 900, colors = [PAL.paper], vx = 0, spread = 10 } = o; for (let k = 0; k < n; k++) { const i = (this.i = (this.i + 1) % this.n), p = this.P[i], a = Math.random() * 6.283, b = Math.random(); Object.assign(p, { x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread, z: z + (Math.random() - 0.5) * spread, vx: vx + Math.cos(a) * v * b, vy: up * (0.4 + Math.random()), vz: Math.sin(a) * v * b, r: Math.random() * 6, w: (Math.random() - 0.5) * 20, s: s * (0.5 + Math.random()), t: 0, T: T * (0.6 + Math.random() * 0.8), g }); this.mesh.setColorAt(i, C.set(colors[(Math.random() * colors.length) | 0])); } this.mesh.instanceColor!.needsUpdate = true; }
  step(dt: number, dx = 0) { this.P.forEach((p, i) => { if (p.t >= p.T) { if (p.s) { p.s = 0; this.mesh.setMatrixAt(i, Mx.makeScale(0, 0, 0)); } return; } p.t += dt; p.vy -= p.g * dt; p.x += (p.vx - dx) * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 1.5 && p.g > 0) { p.y = 1.5; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; } p.r += p.w * dt; const k = p.s * Math.min(1, (p.T - p.t) / (p.T * 0.4)); this.mesh.setMatrixAt(i, Mx.compose(V.set(p.x, p.y, p.z), Qx.setFromEuler(Ex.set(p.r, p.r * 0.7, p.r * 1.3)), Sx.set(k, k, k))); }); this.mesh.instanceMatrix.needsUpdate = true; }
}
const C = new THREE.Color();
