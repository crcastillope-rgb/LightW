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

/** Calidad a la que llegó este teléfono: el juego que sigue parte de ahí, en vez de volver a ir lento al principio. Cada semana se prueba de nuevo con un poco más. */
let LEVEL = 0; try { const [l, t] = (localStorage.getItem('lightw.calidad') || '0 0').split(' ').map(Number); LEVEL = l > 0 && l < 5 ? (Date.now() - t < 6048e5 ? l : l - 1) : 0; } catch { /* sin memoria */ }
function keepLevel(l: number) { LEVEL = l; try { localStorage.setItem('lightw.calidad', `${l} ${Date.now()}`); } catch { /* da lo mismo */ } }
export class Stage {
  R: THREE.WebGLRenderer; scene = new THREE.Scene(); cam: THREE.PerspectiveCamera; key: THREE.DirectionalLight; private shake = 0; private ms = 16; private level = 0; private dpr: number; private n = 0; private next = 0; base = new THREE.Vector3(); look = new THREE.Vector3(); roll = 0; /** cuánto sube la escena en pantalla (0–1), para dejar sitio a los textos de abajo */ lift = 0;
  constructor(public canvas: HTMLCanvasElement, o: { fov?: number; dpr?: number; alpha?: boolean } = {}) {
    this.R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !!o.alpha, powerPreference: 'high-performance' }); this.dpr = Math.min(devicePixelRatio || 1, o.dpr ?? 2); this.level = LEVEL; this.R.setPixelRatio(this.ratio()); this.R.shadowMap.enabled = true; this.R.shadowMap.type = THREE.PCFSoftShadowMap; this.R.toneMapping = THREE.NeutralToneMapping; this.R.toneMappingExposure = 1; this.cam = new THREE.PerspectiveCamera(o.fov ?? 60, 1, 20, 12000);
    this.ambient(); canvas.addEventListener('webglcontextrestored', () => this.ambient());
    this.key = new THREE.DirectionalLight('#fff3ea', 2.6); this.key.castShadow = this.level < 3; this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.bias = -0.0006; this.key.shadow.normalBias = 1.2; this.key.shadow.radius = 4; Object.assign(this.key.shadow.camera, { left: -170, right: 170, top: 190, bottom: -150, near: 10, far: 1100 }); this.scene.add(this.key, this.key.target);
  }
  /** Luz de ambiente. Vive en la memoria gráfica: si el teléfono corta el 3D y lo devuelve hay que armarla de nuevo, o los cuerpos quedan oscuros. */
  private ambient() {
    const e = new THREE.Scene(), box = (c: string, i: number, w: number, h: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: lin(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.background = lin('#2b1f3d'); box('#ffffff', 8, 9, 6, -5, 8, 4); box('#ff8a90', 5, 10, 5, 9, 1, 0); box('#8f6bff', 6, 4, 9, -4, 1, -9); box('#c9b8ff', 4, 4, 9, -4, 2, 9); box('#3a2a50', 1, 20, 20, 0, -7, 0); const g = new THREE.PMREMGenerator(this.R); this.scene.environment = g.fromScene(e, 0.03).texture; this.scene.environmentIntensity = 0.7; g.dispose();
  }
  light(c: string, i: number, x: number, y: number, z: number) { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); this.scene.add(l, l.target); return l; }
  private ratio() { return Math.max(1, this.dpr * [1, 0.78, 0.6, 0.6, 0.5][this.level]); }
  size() { if (this.next) { this.R.setPixelRatio(this.next); this.next = 0; } const c = this.canvas, w = c.clientWidth, h = c.clientHeight, p = this.R.getPixelRatio(); if (!w || !h || (c.width === Math.floor(w * p) && c.height === Math.floor(h * p))) return; this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /** «Menos movimiento», del teléfono o de Ajustes (ui/motion): sin sacudidas ni cámara ladeada. */ private still() { return document.documentElement.classList.contains('calm'); }
  /** Sacudida de cámara. */
  bump(k: number) { if (!this.still()) this.shake = Math.min(1, Math.max(this.shake, k)); }
  render(t: number, dt: number) {
    this.size(); this.shake *= Math.exp(-dt * 7); const s = this.shake * this.shake * 26, c = this.cam; c.position.copy(this.base).add(V.set(Math.sin(t * 71) * s, Math.sin(t * 83 + 1) * s, Math.sin(t * 97 + 2) * s)); c.up.set(0, 1, 0); c.lookAt(this.look); if (this.roll && !this.still()) c.rotateZ(this.roll); const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (this.lift > 0.001) c.setViewOffset(w, h, 0, h * this.lift, w, h); else if (c.view?.enabled) c.clearViewOffset(); this.R.render(this.scene, c);
  }
  /** Si el teléfono no alcanza a dibujar fluido, baja la resolución y después las sombras. Cambiar el tamaño borra el lienzo: por eso se hace en `size`, justo antes de dibujar el cuadro que sigue. */
  pace(dt: number) { this.ms += (Math.min(80, dt * 1000) - this.ms) * 0.05; if (++this.n < 70 || this.ms < 21 || this.level > 3) return; this.n = 0; keepLevel(++this.level); if (this.level === 3) this.key.castShadow = false; else this.next = this.ratio(); }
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

/** Cielo del póster: degradado, sol con anillos que baja como un reloj y, si uno sube mucho, noche con estrellas. */
export class Sky {
  u: Record<string, { value: any }>; private m: THREE.ShaderMaterial;
  constructor(scene: THREE.Scene) {
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: { uH: { value: 0.2 }, uSun: { value: new THREE.Vector3(0, 0.3, 0.2) }, uAsp: { value: 0.5 }, uC: { value: ['#150b28', '#3b2090', '#8a3fae', '#ff6f70', '#ff5263', '#ffb1a6'].map(lin) }, uGold: { value: 0 }, uAlt: { value: 0 }, uTw: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=vec4(position.xy,1.0,1.0); }',
      fragmentShader: `varying vec2 p; uniform float uH,uAsp,uGold,uAlt,uTw; uniform vec3 uSun; uniform vec3 uC[6];
float h2(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
void main(){ float y=(p.y-uH)/(1.0-min(uH,0.9)); float a=uAlt; vec3 c=mix(uC[2],uC[1],smoothstep(0.0,mix(0.42,0.2,a),y)); c=mix(c,uC[0],smoothstep(mix(0.3,0.06,a),mix(1.0,0.5,a),y)); c=mix(uC[3],c,smoothstep(-0.02,mix(0.2,0.11,a),y));
if(a>0.02){ vec2 g=vec2(p.x*uAsp,p.y-uH)*26.0, i=floor(g), f=fract(g)-0.5; float n=h2(i); vec2 o=(vec2(h2(i+3.0),h2(i+7.0))-0.5)*0.7; float s=smoothstep(0.09*(0.5+n),0.0,length(f-o))*step(0.62,n); c+=vec3(0.95,0.9,1.0)*s*a*smoothstep(0.08,0.4,y)*(0.7+0.3*sin(uTw*2.0+n*60.0)); }
vec2 q=vec2((p.x-uSun.x)*uAsp,p.y-uSun.y); float d=length(q)/uSun.z; float w=fwidth(d);
vec3 s=mix(uC[5],uC[4],smoothstep(-0.9,0.7,-q.y/uSun.z)); s=mix(s,vec3(1.0,0.78,0.24),uGold); float rg=0.0; for(int i=1;i<4;i++){ float r=1.0+0.34*float(i); rg=max(rg,(1.0-smoothstep(r-w,r+w,d))*(0.2-0.045*float(i))); } c=mix(c,uC[4],rg); c=mix(s,c,smoothstep(1.0-w,1.0+w,d));
gl_FragColor=vec4(c,1.0);
#include <colorspace_fragment>
}` }); this.u = this.m.uniforms; const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); q.frustumCulled = false; q.renderOrder = -10; scene.add(q);
  }
  /** `sun` = hacia dónde queda el sol (ángulo en el piso, 0 = adelante); `day` = cuánto falta para que se esconda (1 a 0). */
  aim(b: THREE.Vector3, l: THREE.Vector3, fov: number, aspect: number, o: { sun: number; day: number; up?: number; size?: number }) {
    const pitch = Math.atan2(b.y - l.y, Math.hypot(l.x - b.x, l.z - b.z)), tv = Math.tan((fov * Math.PI) / 360), hor = Math.tan(Math.max(-1.3, Math.min(1.3, pitch - 0.03))) / tv, up = o.up || 0; let y = Math.atan2(l.z - b.z, l.x - b.x) - o.sun; y = Math.atan2(Math.sin(y), Math.cos(y));
    this.u.uH.value = hor - 0.03 + up; this.u.uAsp.value = aspect; this.u.uSun.value.set(Math.abs(y) < 1.3 ? -Math.tan(y) / (tv * aspect) : 9, hor - 0.1 + 0.33 * o.day + up, o.size || 0.2);
  }
}
/** Cinta que sigue a un punto: la estela de un pie, una mano o una pelota. */
export class Ribbon {
  mesh: THREE.Mesh; private q: THREE.Vector3[] = []; private P: Float32Array; private C: Float32Array; private col: THREE.Color;
  constructor(scene: THREE.Scene, private n = 16, private w = 9, color = '#f6effc', opacity = 0.6) { this.P = new Float32Array(n * 6); this.C = new Float32Array(n * 6); const g = new THREE.BufferGeometry(), I: number[] = []; for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.C, 3)); g.setIndex(I); this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh); this.col = lin(color); }
  color(c: string) { this.col.set(c); }
  clear() { this.q = []; this.mesh.visible = false; }
  /** `k` = brillo 0–1; en 0 se va apagando. */
  push(p: THREE.Vector3, eye: THREE.Vector3, k = 1) {
    this.q.unshift(p.clone()); if (this.q.length > this.n) this.q.pop(); const q = this.q, d = new THREE.Vector3(), e = new THREE.Vector3(); this.mesh.visible = k > 0.02 && q.length > 2; if (!this.mesh.visible) return;
    for (let i = 0; i < this.n; i++) { const a = q[Math.min(i, q.length - 1)], b = q[Math.min(i + 1, q.length - 1)], c = q[Math.max(0, Math.min(i, q.length - 1) - 1)], t = 1 - i / (this.n - 1); d.copy(c).sub(b); e.copy(eye).sub(a).cross(d); const L = e.length() || 1; e.multiplyScalar((this.w * t) / L); a.clone().add(e).toArray(this.P, i * 6); a.clone().sub(e).toArray(this.P, i * 6 + 3); for (let j = 0; j < 2; j++) for (let m = 0; m < 3; m++) this.C[i * 6 + j * 3 + m] = [this.col.r, this.col.g, this.col.b][m] * t * t * k; }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.color.needsUpdate = true;
  }
}
/** Estrellitas que dan vueltas sobre la cabeza después de un golpe. */
export class Stars {
  g = new THREE.Group(); constructor(scene: THREE.Object3D) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 2.2 : 5; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const geo = new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: false }).center(), m = new THREE.MeshBasicMaterial({ color: PAL.paper }); for (let i = 0; i < 5; i++) this.g.add(new THREE.Mesh(geo, m)); this.g.visible = false; scene.add(this.g); }
  set(p: THREE.Vector3, k: number, t: number) { this.g.visible = k > 0.01; if (!this.g.visible) return; this.g.position.copy(p); this.g.children.forEach((c, i) => { const a = t * 5 + (i / 5) * Math.PI * 2; c.position.set(Math.cos(a) * 19, 13 + 3 * Math.sin(a * 2 + t * 3), Math.sin(a) * 19); c.rotation.set(0, -a, t * 4 + i); c.scale.setScalar(Math.min(1, k * 3)); }); }
}
/** Sombra redonda y suave para lo que no alcanza a proyectar la suya. */
export function blobShadow(scene: THREE.Object3D): THREE.Mesh { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(12,4,24,.85)'); r.addColorStop(0.55, 'rgba(12,4,24,.5)'); r.addColorStop(1, 'rgba(12,4,24,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.y = 1; scene.add(m); return m; }
/** Textura dibujada a mano que se repite. */
export function tex(w: number, h: number, f: (g: CanvasRenderingContext2D) => void, repeat = true): THREE.CanvasTexture { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
