/* Visor 3D de LightW: un maniquí anatómico real (sin rostro) que sigue la coreografía de cada ejercicio.
   Ejes: X = adelante, Y = arriba, Z = lado derecho. 1 unidad ≈ 1 cm; el piso está en y = 0.
   Los músculos se pintan por rol y se encienden cuando trabajan. */
import * as THREE from 'three';
import { phaseAt, timeline, type Anim } from './pose';
import { GROUP } from './muscles';
import { loadAthlete, mirror, type Athlete } from './athlete';
import { bi, Poser, restOf, SPINE, spined, type Rest } from './poser';
import { Pieces, type Mats } from './pieces';
import type { Pose } from './freepose';
import { RIGS, type Env, type Hand, type Rig } from './rigs';
import { bend, bendable } from './shoe';

export interface Roles { m: string[]; m2?: string[]; m3?: string[] }
export interface FigureExercise { id: string; a: Anim; roles: Roles }
export interface FigureOptions { base: string; onReady?: (e?: unknown) => void; maxDpr?: number; colors?: Partial<typeof COLORS>; /** colores de zapatillas, muñequeras y máquinas */ mats?: Record<string, string>; floor?: boolean }
export const COLORS = { base: '#d5cede', main: '#ff4d5e', help: '#ff9aa6', hold: '#a98bff' };

/** Otro cuerpo con las mismas medidas que ocupa el lugar del maniquí: en los juegos, el personaje con su skin. */
export interface Guest { root: THREE.Object3D; set(P: Pose): void; live(dt: number): void; grip(k: Hand): void; paint(r: Roles): void }
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YA = v3(0, 1, 0), RAD = Math.PI / 180, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function createFigure(canvas: HTMLCanvasElement, opt: FigureOptions) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, opt.maxDpr ?? 2.5)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 0.92;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 10, 4000);
  // luz de estudio: caja blanca arriba, contra coral y relleno violeta
  {
    const e = new THREE.Scene(), box = (c: string, i: number, w: number, h: number, p: THREE.Vector3) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.copy(p); m.lookAt(0, 0, 0); e.add(m); };
    e.background = new THREE.Color('#2b1f3d'); box('#ffffff', 9, 9, 6, v3(-3, 8, 6)); box('#c9b8ff', 5, 4, 9, v3(8, 2, -6)); box('#8f6bff', 6, 4, 9, v3(-9, 1, -5)); box('#d9ceff', 1.4, 12, 4, v3(5, -1, 9)); box('#3a2a50', 1, 20, 20, v3(0, -7, 0));
    const g = new THREE.PMREMGenerator(R); S.environment = g.fromScene(e, 0.03).texture; S.environmentIntensity = 0.62; g.dispose();
  }
  const sun = new THREE.DirectionalLight('#fff3ea', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.7; sun.shadow.radius = 5; Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 900 }); S.add(sun, sun.target);
  const rim = new THREE.DirectionalLight('#e6dcff', 1.5), fil = new THREE.DirectionalLight('#8f6bff', 1.5); S.add(rim, rim.target, fil, fil.target);

  const mat = (c: string, rough: number, metal = 0, o: any = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: metal, ...o });
  const M = { shoe: mat('#efeaf5', 0.42), sole: mat('#6a5296', 0.5), sock: mat('#6a5296', 0.8), band: mat('#6a5296', 0.7), hand: mat(opt.colors?.base ?? COLORS.base, 0.5, 0, { clearcoat: 0.2, clearcoatRoughness: 0.5 }), steel: mat('#e8e4f0', 0.24, 0.95), iron: mat('#3b3048', 0.46, 0.25, { clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    plate: mat('#7547f5', 0.42, 0, { clearcoat: 0.5, clearcoatRoughness: 0.3 }), plate2: mat('#b7a1ff', 0.42, 0, { clearcoat: 0.5, clearcoatRoughness: 0.3 }), pad: mat('#33244a', 0.62, 0, { sheen: 0.4, sheenColor: new THREE.Color('#8b6bff'), sheenRoughness: 0.5 }), frame: mat('#a79dbb', 0.34, 0.75), cable: mat('#b9aecb', 0.4, 0.5), bag: mat('#33244a', 0.7), rope: mat('#5d4a78', 0.85), belt: mat('#241c2e', 0.8) }; for (const k in opt.mats) (M as any)[k]?.color.set(opt.mats[k]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({ opacity: 0.5, color: '#07030b' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.visible = opt.floor !== false; S.add(floor);

  // ---- maniquí ----
  const fig = new THREE.Group(); fig.visible = false; S.add(fig);
  const bones = Array.from({ length: SPINE + 2 }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; fig.add(b); return b; });
  let body: THREE.SkinnedMesh, poser: Poser, rest: Rest, hands: Record<string, THREE.Mesh> = {}, shoes: THREE.Mesh[][] = [[], []], idx: string[] = [];
  const pal = { value: Array.from({ length: 40 }, () => new THREE.Color(COLORS.base)) }, glow = { value: new Float32Array(40) }, palTo = pal.value.map(c => c.clone()), roleOf = new Uint8Array(40);
  function bodyMaterial(A: Athlete) {
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.47, clearcoat: 0.22, clearcoatRoughness: 0.45, normalMap: A.maps });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uMaps: { value: A.maps }, uIds: { value: A.ids }, uPal: pal, uGlow: glow });
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uMaps; uniform sampler2D uIds; uniform vec3 uPal[40]; uniform float uGlow[40]; float vAO; float vGlow;
vec4 roleAt(ivec2 p){ ivec2 s=textureSize(uIds,0); int i=int(texelFetch(uIds,clamp(p,ivec2(0),s-1),0).r*255.0+0.5); i=min(i,39); return vec4(uPal[i],uGlow[i]); }
vec4 roleTex(vec2 uv){ vec2 p=uv*vec2(textureSize(uIds,0))-0.5; ivec2 i=ivec2(floor(p)); vec2 f=smoothstep(0.0,1.0,fract(p)); return mix(mix(roleAt(i),roleAt(i+ivec2(1,0)),f.x),mix(roleAt(i+ivec2(0,1)),roleAt(i+ivec2(1,1)),f.x),f.y); }`)
        .replace('#include <map_fragment>', `vec2 tUv=vNormalMapUv*0.5; vAO=texture2D(uMaps,tUv+vec2(0.0,0.5)).r; vec4 rl=roleTex(vNormalMapUv); vGlow=rl.a; float cav=mix(0.34,1.0,pow(vAO,1.25)); diffuseColor.rgb=rl.rgb*cav;`)
        .replace('#include <normal_fragment_maps>', `vec3 mN=vec3(texture2D(uMaps,tUv).r*2.0-1.0,1.0-texture2D(uMaps,tUv+vec2(0.5,0.0)).r*2.0,0.0); mN.xy*=1.25; mN.z=sqrt(max(0.05,1.0-dot(mN.xy,mN.xy))); normal=normalize(tbn*mN);`)
        .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=vAO; reflectedLight.indirectSpecular*=vAO; reflectedLight.directSpecular*=mix(0.4,1.0,vAO);`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*vGlow;`);
    };
    return m;
  }
  function build(A: Athlete) {
    rest = restOf(A.meta, true); idx = A.meta.muscles; const socks: THREE.Mesh[] = [];
    body = new THREE.SkinnedMesh(spined(A.geo.body), bodyMaterial(A)); body.castShadow = body.receiveShadow = true; body.frustumCulled = false; fig.add(body); body.bind(new THREE.Skeleton(bones, rest.inv.map(m => m.clone())), new THREE.Matrix4());
    const part = (g: THREE.BufferGeometry, m: THREE.Material, bone: number) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; bones[bone].add(x); return x; };
    const band = new THREE.CylinderGeometry(3.05, 3.2, 4.2, 36, 1).translate(0, -8.6, 1.75); { const p = band.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getZ(i) - 1.75) * 0.8 + 1.75); band.computeVertexNormals(); }
    [1, -1].forEach((s, i) => {
      const flip = (g: THREE.BufferGeometry, ax: 0 | 2) => (s > 0 ? g : mirror(g, ax)), h = bi(s, 'hand'), f = bi(s, 'foot');
      for (const n of ['grip', 'open', 'loose']) hands[n + s] = part(flip(A.geo['hand_' + n], 0), M.hand, h);
      part(band, M.band, h); shoes[i] = [part(bendable(flip(A.geo.shoe_upper, 2)), M.shoe, f), part(bendable(flip(A.geo.shoe_sole, 2)), M.sole, f)];
      const sock = new THREE.Mesh(flip(A.geo.shoe_sock, 2), M.sock); sock.castShadow = sock.receiveShadow = true; sock.frustumCulled = false; sock.matrixAutoUpdate = false; fig.add(sock); socks.push(sock);
    });
    poser = new Poser(bones, rest, socks); fig.visible = !guest;
  }

  // ---- estado del ejercicio ----
  let guest: Guest | null = null, A: Anim | null = null, rig: Rig | null = null, th = 0.6, ph = 1.2, th0 = 0.6, ph0 = 1.2, dist = 420, goal = 420, vth = 0, PTS: THREE.Vector3[] = []; const env: Env = { load: null, tilt: 0 }, target = v3(0, 90, 0), gym = new Pieces(M as unknown as Mats); S.add(gym.root);
  /** Coloca el cuerpo y los implementos en la fase 0–1. */
  function pose(phase: number) {
    const s = rig!.at(phaseAt(A!, phase).u, env); guest?.set(s.P); poser.set(s.P); gym.set(s.G); shoes.forEach((l, i) => l.forEach(m => bend(m, poser.at.bend[i]))); for (const b of bones) b.matrixWorldNeedsUpdate = true;
  }

  // ---- cámara ----
  function place() {
    const s = Math.sin(ph); cam.position.set(target.x + dist * s * Math.sin(th), target.y + dist * Math.cos(ph), target.z + dist * s * Math.cos(th)); cam.lookAt(target);
    const f = target.clone().sub(cam.position).setY(0).normalize(), r = f.clone().cross(YA), at = (l: THREE.DirectionalLight, a: number, b: number, c: number) => { l.position.copy(target).addScaledVector(f, a).addScaledVector(r, b).addScaledVector(YA, c); l.target.position.copy(target); }; at(sun, -190, -190, 330); at(rim, 230, 230, 170); at(fil, 210, -280, 110);
  }
  function need() {
    const s = Math.sin(ph), w = v3(s * Math.sin(th), Math.cos(ph), s * Math.cos(th)), X = YA.clone().cross(w).normalize(), Y = w.clone().cross(X), tv = Math.tan((cam.fov * Math.PI) / 360), t = tv * cam.aspect; let D = 80, q = v3();
    for (const p of PTS) { q.copy(p).sub(target); const x = q.dot(X), y = q.dot(Y), z = q.dot(w); D = Math.max(D, z + Math.abs(x) / (0.92 * t), z + Math.abs(y) / (0.92 * tv)); } return D;
  }
  /** Todo lo que ocupa el ejercicio de principio a fin, para que nada se salga del cuadro. */
  function scan() {
    PTS = []; const box = new THREE.Box3(), q = v3();
    for (let i = 0; i < 10; i++) {
      pose(i / 10); S.updateMatrixWorld(true); const n = body.geometry.attributes.position.count; for (let k = 0; k < n; k += 97) { body.getVertexPosition(k, q); PTS.push(q.clone()); box.expandByPoint(q); }
      for (const g of [...gym.near, ...[1, -1].flatMap(s => [bones[bi(s, 'foot')], bones[bi(s, 'hand')]])]) g.traverseVisible(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!; for (let k = 0; k < 8; k++) { q.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld); PTS.push(q.clone()); box.expandByPoint(q); } });
    }
    if (guest) for (const s of [-1, 1]) { q.set(target.x, box.max.y + 16, s * 14); PTS.push(q.clone()); box.expandByPoint(q); }
    box.getCenter(target);
  }
  let drag: { id: number; x: number; y: number; t: number } | null = null; /* gira con un dedo: el segundo no lo hace saltar */ canvas.style.touchAction = 'pan-y';
  const down = (e: PointerEvent) => { if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; vth = 0; canvas.setPointerCapture(e.pointerId); }, move = (e: PointerEvent) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x; vth = -dx * 0.009; th += vth; ph = clamp(ph - (e.clientY - drag.y) * 0.006, 0.4, 1.52); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; goal = need(); }, up = (e: PointerEvent) => { if (e.pointerId === drag?.id) drag = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false; const p = R.getPixelRatio(); if (canvas.width === Math.floor(w * p) && canvas.height === Math.floor(h * p)) return false; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); return true; }

  // ---- colores ----
  function paint(r: Roles) {
    const has = (l: string[] | undefined, k: string) => !!l && (l.includes(k) || l.includes(GROUP[k])), c = { ...COLORS, ...opt.colors };
    idx.forEach((k, i) => { const role = !k ? 0 : has(r.m, k) ? 1 : has(r.m2, k) ? 2 : has(r.m3, k) ? 3 : 0; roleOf[i] = role; palTo[i].set([c.base, c.main, c.help, c.hold][role]); });
  }
  let cur: FigureExercise | null = null, ready = false, act = 0, dead = false;
  function apply() {
    const ex = cur!; A = ex.a; rig = RIGS[ex.id] || RIGS.body; gym.clear(); floor.position.y = -(rig.mat || 0); const h = rig.hand || 'grip', kind = (i: number): Hand => (Array.isArray(h) ? h[i] : h); for (const k in hands) hands[k].visible = k === kind(k.endsWith('-1') ? 1 : 0) + (k.endsWith('-1') ? '-1' : '1');
    th = th0 = rig.cam[0] * RAD; ph = ph0 = rig.cam[1] * RAD; vth = 0; paint(ex.roles); if (guest) { guest.grip(kind(0)); guest.paint(ex.roles); } pal.value.forEach((c, i) => c.copy(palTo[i])); size(); scan(); pose(0); dist = goal = need(); place();
  }
  loadAthlete(opt.base).then(a => { if (dead) return; build(a); ready = true; if (cur) apply(); opt.onReady?.(); }).catch(e => opt.onReady?.(e));

  return {
    set(ex: FigureExercise) { cur = ex; if (ready) apply(); },
    /** Dibuja la fase 0–1; `dt` = segundos desde el cuadro anterior. */
    draw(phase: number, dt = 0.033) {
      if (!ready || !A) return; if (size()) dist = goal = need(); if (!drag && Math.abs(vth) > 1e-4) { th += vth; vth *= Math.exp(-dt * 4.5); goal = need(); } dist += (goal - dist) * Math.min(1, dt * 8);
      const T = timeline(A); let q = (((phase % 1) + 1) % 1) * T.T, d = 0.4; for (const s of T.S) { if (q <= s.dur) { d = s.dir == null ? 0.6 : s.dir !== 0 ? 0.45 + 0.55 * Math.sin((q / s.dur) * Math.PI) : 0.5; break; } q -= s.dur; } act += (d - act) * Math.min(1, dt * 6);
      for (let i = 0; i < idx.length; i++) { pal.value[i].lerp(palTo[i], Math.min(1, dt * 7)); glow.value[i] = roleOf[i] === 1 ? 0.12 + act * 0.3 : roleOf[i] === 2 ? 0.05 + act * 0.1 : 0; }
      place(); pose(phase); guest?.live(dt); R.render(S, cam);
    },
    /** Para los juegos: discos por lado (null = los de siempre) e inclinación de la barra en radianes. */
    load(side: number[] | null) { gym.load = env.load = side; },
    tilt(a: number) { env.tilt = a; },
    /** Cambia el maniquí por otro cuerpo; null = el de siempre. */
    guest(g: Guest | null) { if (g === guest) return; if (guest) S.remove(guest.root); guest = g; fig.visible = ready && !g; if (g) S.add(g.root); if (ready && cur) apply(); },
    roles(r: Roles) { if (ready) paint(r); },
    reset() { const w = (a: number) => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; th = th0 + w(th - th0); vth = 0; const a = th, b = ph, t0 = performance.now(), go = (n: number) => { const k = clamp((n - t0) / 420, 0, 1), e = 1 - (1 - k) ** 3; th = a + (th0 - a) * e; ph = b + (ph0 - b) * e; goal = need(); if (k < 1 && !dead && !drag) requestAnimationFrame(go); }; requestAnimationFrame(go); },
    /** Cámara en ángulos absolutos, para revisar y para el mapa muscular: 0 = de lado, π/2 = de frente. */
    abs(a: number, p: number) { th = a; ph = p; if (A) dist = goal = need(); },
    /** Sin columnas ni pilas de fondo, para recortar las miniaturas al cuerpo. */
    bare(on: boolean) { gym.bare = on; },
    get ready() { return ready; },
    dispose() { dead = true; canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); S.environment?.dispose(); R.dispose(); R.forceContextLoss?.(); },
  };
}
export type FigureView = ReturnType<typeof createFigure>;
