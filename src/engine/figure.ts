/* Visor 3D de LightW: un maniquí anatómico real (sin rostro) que sigue la coreografía de cada ejercicio.
   Ejes: X = adelante, Y = arriba, Z = lado derecho. 1 unidad ≈ 1 cm.
   Los músculos se pintan por rol y se encienden cuando trabajan. */
import * as THREE from 'three';
import { poseAt, skeletonAt, skeleton0, timeline, type Anim, type Skeleton, type P } from './pose';
import { PLACE, DEF, GROUP, FRONT, BACK, type Place } from './placement';
import { loadAthlete, mirror, type Athlete } from './athlete';
import { bi, Poser, restOf, SPINE, spined, type Rest } from './poser';
import type { Pose } from './freepose';

export interface Roles { m: string[]; m2?: string[]; m3?: string[] }
export interface FigureExercise { id: string; a: Anim; roles: Roles }
export interface FigureOptions { base: string; onReady?: (e?: unknown) => void; maxDpr?: number; colors?: Partial<typeof COLORS>; /** colores de zapatillas, muñequeras y máquinas */ mats?: Record<string, string>; floor?: boolean }
export const COLORS = { base: '#d5cede', main: '#ff4d5e', help: '#ff9aa6', hold: '#a98bff' };

const FLOOR = 186, OF: P = [3, -2], HIP = 8.64, SHO = 18.33, SHX = -2.2, L = { th: 42, sh: 40, ua: 29, fa: 30.5, wr: 24.2 };
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const XA = v3(1, 0, 0), YA = v3(0, 1, 0), ZA = v3(0, 0, 1);
const SOCK = v3(1.05, 1, 1.05);
const B = { pelvis: 0, chest: 1, head: 2 };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const proj = (a: THREE.Vector3, n: THREE.Vector3) => a.clone().addScaledVector(n, -a.dot(n));

/** Dos huesos en 3D: codo o rodilla hacia `pole`. */
function ik3(a: THREE.Vector3, c: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) {
  const d = c.clone().sub(a), D = d.length() || 1e-3; d.divideScalar(D);
  if (D >= l1 + l2 - 1e-3) return a.clone().addScaledVector(d, (D * l1) / (l1 + l2));
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = proj(pole, d);
  if (p.lengthSq() < 1e-8) p.copy(proj(v3(0, -1, 0.01), d)); p.normalize();
  return a.clone().addScaledVector(d, x).addScaledVector(p, h);
}
/** Marco de un hueso: Y a lo largo (con su estiramiento), Z hacia `front`. */
function frame(m: THREE.Matrix4, a: THREE.Vector3, b: THREE.Vector3, len: number, front: THREE.Vector3) {
  const y = b.clone().sub(a), d = y.length() || 1e-3; y.divideScalar(d); const z = proj(front, y); if (z.lengthSq() < 1e-6) z.copy(proj(Math.abs(y.x) < 0.9 ? XA : YA, y)); z.normalize();
  return m.makeBasis(y.clone().cross(z), y.multiplyScalar(d / len), z).setPosition(a);
}
const bend2 = (a: P, m: P, c: P) => { const ux = c[0] - a[0], uy = a[1] - c[1], l = Math.hypot(ux, uy) || 1, nx = ux / l, ny = uy / l, mx = m[0] - a[0], my = a[1] - m[1], d = mx * nx + my * ny; return [mx - nx * d, my - ny * d]; };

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
  const M = { shoe: mat('#efeaf5', 0.42), sole: mat('#6a5296', 0.5), sock: mat('#6a5296', 0.8), band: mat('#6a5296', 0.7), hand: mat(opt.colors?.base ?? COLORS.base, 0.5, 0, { clearcoat: 0.2, clearcoatRoughness: 0.5 }), steel: mat('#e8e4f0', 0.24, 0.95), iron: mat('#241c2e', 0.5, 0.2, { clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    plate: mat('#7547f5', 0.42, 0, { clearcoat: 0.5, clearcoatRoughness: 0.3 }), plate2: mat('#b7a1ff', 0.42, 0, { clearcoat: 0.5, clearcoatRoughness: 0.3 }), pad: mat('#33244a', 0.62, 0, { sheen: 0.4, sheenColor: new THREE.Color('#8b6bff'), sheenRoughness: 0.5 }), frame: mat('#a79dbb', 0.34, 0.75), cable: mat('#0f0a16', 0.6), bag: mat('#33244a', 0.7), rope: mat('#1c1426', 0.85) }; for (const k in opt.mats) (M as any)[k]?.color.set(opt.mats[k]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({ opacity: 0.5, color: '#07030b' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.visible = opt.floor !== false; S.add(floor);

  // ---- maniquí ----
  const fig = new THREE.Group(); fig.visible = false; S.add(fig);
  const bones = Array.from({ length: SPINE + 2 }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; fig.add(b); return b; }), BM = (i: number) => bones[i].matrix;
  let body: THREE.SkinnedMesh, flat: THREE.BufferGeometry, curved: THREE.BufferGeometry | null = null, poser: Poser, rest: Rest, ground = -3.05, hands: Record<string, THREE.Mesh> = {}, socks: Record<number, THREE.Mesh> = {}, idx: string[] = [];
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
    rest = restOf(A.meta, true); ground = 4 + A.meta.ground; floor.position.y = ground; idx = A.meta.muscles;
    body = new THREE.SkinnedMesh(A.geo.body, bodyMaterial(A)); flat = A.geo.body; body.castShadow = body.receiveShadow = true; body.frustumCulled = false; fig.add(body); body.bind(new THREE.Skeleton(bones, rest.inv.map(m => m.clone())), new THREE.Matrix4());
    const part = (g: THREE.BufferGeometry, m: THREE.Material, bone: number) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; bones[bone].add(x); return x; };
    const band = new THREE.CylinderGeometry(3.05, 3.2, 4.2, 36, 1).translate(0, -8.6, 1.75); { const p = band.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getZ(i) - 1.75) * 0.8 + 1.75); band.computeVertexNormals(); }
    for (const s of [1, -1]) {
      const flip = (g: THREE.BufferGeometry, ax: 0 | 2) => (s > 0 ? g : mirror(g, ax)), h = bi(s, 'hand'), f = bi(s, 'foot');
      for (const n of ['grip', 'open', 'loose']) hands[n + s] = part(flip(A.geo['hand_' + n], 0), M.hand, h);
      part(band, M.band, h); part(flip(A.geo.shoe_upper, 2), M.shoe, f); part(flip(A.geo.shoe_sole, 2), M.sole, f);
      const sock = (socks[s] = new THREE.Mesh(flip(A.geo.shoe_sock, 2), M.sock)); sock.castShadow = sock.receiveShadow = true; sock.frustumCulled = false; sock.matrixAutoUpdate = false; fig.add(sock);
    }
    poser = new Poser(bones, rest, [socks[1], socks[-1]]); fig.visible = true;
  }

  // ---- estado del ejercicio ----
  let A: Anim | null = null, EXID = '', PL: Place & typeof DEF = DEF, front = false, free = false, fIK = false, cx = 120, grE = 24, th = 0.6, ph = 1.2, th0 = 0.6, ph0 = 1.2, dist = 420, goal = 420, vth = 0;
  let tilt = 0, load: number[] | null = null, discs: THREE.Object3D[] = [], restack: (() => void) | null = null;
  let gear = new THREE.Group(), props = new THREE.Group(), bar: THREE.Group | null = null, dbs: THREE.Group[] = [], cables: { m: THREE.Mesh; from: () => THREE.Vector3; to: () => THREE.Vector3; r: number }[] = [], lat: any = null, dyn: ((sk: Skeleton) => void) | null = null, PTS: THREE.Vector3[] = [];
  const HA: Record<number, THREE.Vector3> = { 1: v3(), [-1]: v3() }, EL: Record<number, THREE.Vector3> = { 1: v3(), [-1]: v3() }, TH: Record<number, THREE.Vector3> = { 1: v3(0, 0, -1), [-1]: v3(0, 0, 1) }, target = v3(0, 90, 0);
  const pt = (p: P, z: number, far: boolean) => v3((far ? p[0] - OF[0] : p[0]) - cx, FLOOR - (far ? p[1] - OF[1] : p[1]), z), pf = (p: P, dep = 0) => v3(dep, FLOOR - p[1], -(p[0] - cx));
  const delta = (i: number) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(BM(i))).multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(rest.m[i])).invert());

  function trunk(sk: Skeleton) {
    const U1 = front ? v3(0, -sk.u1[1], -sk.u1[0]).normalize() : v3(sk.u1[0], -sk.u1[1], 0), U2 = front ? U1.clone() : v3(sk.u2[0], -sk.u2[1], 0), F1 = front ? XA.clone() : v3(sk.f1[0], -sk.f1[1], 0), F2 = front ? XA.clone() : v3(sk.f2[0], -sk.f2[1], 0);
    const at = (p: P) => (front ? pf(p) : pt(p, 0, false)), set = (i: number, o: THREE.Vector3, u: THREE.Vector3, f: THREE.Vector3) => BM(i).makeBasis(f, u, f.clone().cross(u)).setPosition(o);
    set(B.pelvis, at(sk.pel), U1, F1); set(B.chest, at(sk.mid), U2, F2); const N = at(sk.nk), hu = at(sk.hd).sub(N).normalize(); set(B.head, N, hu, proj(F2, hu).normalize()); return { U1, U2, F1, F2 };
  }
  function arm(s: number, sh: THREE.Vector3, el: THREE.Vector3, ha: THREE.Vector3, pole: THREE.Vector3, U: THREE.Vector3, F: THREE.Vector3) {
    HA[s].copy(ha); EL[s].copy(el);
    const g = (s < 0 && PL.g2) || PL.g, ua = el.clone().sub(sh).normalize(), fa = ha.clone().sub(el).normalize(), out = v3(0, 0, s);
    // la mano toma la barra: T = hacia dónde apunta el pulgar
    let T: THREE.Vector3; const e = A!.eq;
    if (g === 'n' || g === 'l') { T = front ? proj(XA, fa) : fa.clone().cross(ZA); if (T.lengthSq() < 0.02) T = proj(YA, fa); const w = F.clone().addScaledVector(U, front ? 0.9 : 0.55); if (T.dot(w) * (PL.tb ? -1 : 1) < 0) T.negate(); }
    else { T = out.clone().multiplyScalar(g === 's' ? 1 : -1); if (e === 'latbar' || e === 'bb' || e === 'bbl' || e === 'ez') T.set(0, 0, g === 's' ? s : -s); }
    T.normalize(); let Y = proj(fa, T); if (Y.lengthSq() < 0.05) Y = proj(F, T); Y.normalize(); let Z = s > 0 ? Y.clone().cross(T) : T.clone().cross(Y);
    if (g === 'o') { Y = F.clone().multiplyScalar(0).add(v3(U.x, 0, U.z)).normalize(); if (!isFinite(Y.x) || Y.lengthSq() < 0.1) Y.copy(XA); Z = YA.clone(); T = s > 0 ? Z.clone().cross(Y).negate() : Z.clone().cross(Y); T = s > 0 ? Y.clone().cross(Z).negate() : Y.clone().cross(Z); }
    TH[s].copy(T); const X = Y.clone().cross(Z); BM(bi(s, 'hand')).makeBasis(X, Y, Z).setPosition(ha);
    const wr = ha.clone().addScaledVector(Y, -6.77).addScaledVector(Z, 1.88), f = wr.clone().sub(el).normalize();
    // lado de flexión: bíceps hacia la mano, antebrazo hacia el hombro
    const bend = Math.sqrt(Math.max(0, 1 - ua.dot(fa) ** 2)), w = clamp((bend - 0.06) / 0.2, 0, 1), fb = proj(pole.clone().negate(), ua); if (fb.lengthSq() < 1e-4) fb.copy(proj(F, ua)); fb.normalize();
    const zu = proj(fa, ua); if (zu.lengthSq() > 1e-6) zu.normalize(); zu.multiplyScalar(w).addScaledVector(fb, 1 - w).normalize(); const zf = proj(ua.clone().negate(), f); if (zf.lengthSq() > 1e-6) zf.normalize(); zf.multiplyScalar(w).addScaledVector(proj(zu, f).normalize(), 1 - w).normalize();
    const cl = v3().setFromMatrixPosition(rest.m[bi(s, 'clav')]).applyMatrix4(rest.inv[B.chest]).applyMatrix4(BM(B.chest));
    frame(BM(bi(s, 'clav')), cl, sh, rest.j['clav' + s].distanceTo(rest.j['shoulder' + s]), U); frame(BM(bi(s, 'uarm')), sh, el, L.ua, zu); frame(BM(bi(s, 'farm')), el, wr, L.wr, zf);
    // pronación: cuánto gira la mano respecto del antebrazo
    const dn = zf.clone().negate(), dz = proj(Z, f).normalize(); let a = Math.atan2(dn.clone().cross(dz).dot(f), dn.dot(dz)) * -s; if (a < -0.7) a += Math.PI * 2; if (a > 3.6) a = 3.6; const tw = (k: number) => zf.clone().applyAxisAngle(f, -s * a * k);
    frame(BM(bi(s, 'farmH')), el, wr, L.wr, tw(0.5)); frame(BM(bi(s, 'farmT')), el, wr, L.wr, tw(1));
    // medio giro del hombro y del codo
    const d0 = rest.j['elbow' + s].clone().sub(rest.j['shoulder' + s]).normalize().applyQuaternion(delta(B.chest)), hd = d0.clone().add(ua), am = 1 - clamp(hd.length() / 1.2, 0, 1); hd.addScaledVector(out, 0.9 * am).addScaledVector(F, 0.5 * am).normalize();
    const zd = proj(F, hd).normalize().add(proj(zu, hd).normalize()); if (zd.lengthSq() < 0.05) zd.copy(proj(F, hd)); frame(BM(bi(s, 'delt')), sh, sh.clone().addScaledVector(hd, L.ua), L.ua, zd);
    half(bi(s, 'elbow'), bi(s, 'uarm'), bi(s, 'farm'), rest.j['elbow' + s], el);
  }
  function half(i: number, a: number, b: number, j0: THREE.Vector3, j1: THREE.Vector3) {
    const q = delta(a).slerp(delta(b), 0.5), r = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(rest.m[i])), o = v3().setFromMatrixPosition(rest.m[i]).sub(j0).applyQuaternion(q).add(j1); BM(i).compose(o, q.multiply(r), v3(1, 1, 1));
  }
  function leg(s: number, hip: THREE.Vector3, kn: THREE.Vector3, an: THREE.Vector3, toe: THREE.Vector3, F: THREE.Vector3, pole: THREE.Vector3) {
    const t = kn.clone().sub(hip).normalize(), c = an.clone().sub(kn).normalize(), w = clamp((Math.sqrt(Math.max(0, 1 - t.dot(c) ** 2)) - 0.08) / 0.25, 0, 1), fb = proj(pole.lengthSq() > 0.01 ? pole : F, t).normalize();
    const zt = proj(c.clone().negate(), t); if (zt.lengthSq() > 1e-6) zt.normalize(); zt.multiplyScalar(w).addScaledVector(fb, 1 - w).normalize(); const zs = proj(t, c); if (zs.lengthSq() > 1e-6) zs.normalize(); zs.multiplyScalar(w).addScaledVector(proj(zt, c).normalize(), 1 - w).normalize();
    frame(BM(bi(s, 'thigh')), hip, kn, L.th, zt); frame(BM(bi(s, 'shin')), kn, an, L.sh, zs); half(bi(s, 'kneeH'), bi(s, 'thigh'), bi(s, 'shin'), rest.j['knee' + s], kn); half(bi(s, 'hipH'), B.pelvis, bi(s, 'thigh'), rest.j['hip' + s], hip);
    const up = proj(Math.abs(toe.y) > 0.9 ? F : YA, toe).normalize(); if (up.dot(c) > 0.2) up.negate(); BM(bi(s, 'foot')).makeBasis(toe, up, toe.clone().cross(up)).setPosition(an);
    // la calceta gira a medias entre la canilla y la zapatilla
    const shinUp = c.clone().negate(), fz = proj(toe, shinUp), q = new THREE.Quaternion().setFromRotationMatrix(BM(bi(s, 'foot'))); if (fz.lengthSq() > 0.05) { fz.normalize(); q.slerp(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(fz, shinUp, fz.clone().cross(shinUp))), 0.6); } socks[s].matrix.compose(an, q, SOCK); socks[s].matrixWorldNeedsUpdate = true;
  }
  function poseSide(sk: Skeleton) {
    const { U2, F1, F2 } = trunk(sk), cT = Math.cos(PL.to), sT = Math.sin(PL.to);
    for (const s of [1, -1]) {
      const far = s < 0, Lg = far ? sk.l2 : sk.l1, Ar = far ? sk.a2 : sk.a1, hip = pt(Lg[0], s * HIP, far), an = pt(Lg[2], s * PL.st, far), [px, py] = bend2(Lg[0], Lg[1], Lg[2]), pn = Math.hypot(px, py), pole = pn > 0.5 ? v3(px * cT, py, s * px * sT) : v3(F1.x * cT, F1.y + 0.02, s * sT), kn = ik3(hip, an, L.th, L.sh, pole);
      const dx = Lg[3][0] - Lg[2][0], dy = Lg[2][1] - Lg[3][1]; leg(s, hip, kn, an, v3(dx * cT, dy, s * Math.abs(dx) * sT).normalize(), F1, pn > 0.5 ? pole.normalize() : F1);
      const sh = pt(Ar[0], s * SHO, far).addScaledVector(F2, SHX), ha = pt(Ar[2], s * grE, far), [qx, qy] = bend2(Ar[0], Ar[1], Ar[2]), qn = Math.hypot(qx, qy); ha.y += s * tilt * grE; if ((far && PL.g2 ? PL.g2 : PL.g) === 'o') ha.y = (PL.gy ? PL.gy : ground) + 1.5; if (PL.ho) ha.addScaledVector(F2, PL.ho[0]).addScaledVector(U2, PL.ho[1]);
      const pl = PL.ep ? F2.clone().multiplyScalar(PL.ep[0]).addScaledVector(U2, PL.ep[1]).addScaledVector(ZA, s * PL.ep[2]) : qn > 0.5 ? v3(qx, qy, s * PL.fl * qn) : F2.clone().multiplyScalar(-1).addScaledVector(ZA, s * PL.fl); arm(s, sh, ik3(sh, ha, L.ua, L.fa, pl), ha, pl, U2, F2);
    }
  }
  function poseFront(sk: Skeleton) {
    const { U2: U, F2: F } = trunk(sk), cT = Math.cos(PL.to), sT = Math.sin(PL.to), dd = (a: P, b: P, l: number) => Math.sqrt(Math.max(0, l * l - ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)));
    for (const [Lg, Ar] of [[sk.l1, sk.a1], [sk.l2, sk.a2]]) {
      const s = Ar[0][0] > cx ? -1 : 1, hip = pf(Lg[0]), zs = s * HIP - hip.z; hip.z += zs; const kd = dd(Lg[0], Lg[1], L.th), sd = dd(Lg[1], Lg[2], L.sh), kn = pf(Lg[1], kd); kn.z += zs; const an = pf(Lg[2], kd + (PL.back ? -sd : sd)); an.z += zs;
      const sd3 = an.clone().sub(kn).normalize(), fd = proj(F, sd3).normalize(); fd.set(fd.x * cT, fd.y, fd.x * s * sT + fd.z).normalize(); leg(s, hip, kn, an, fd, F, F);
      const sh = pf(Ar[0], SHX), zz = s * SHO - sh.z; sh.z += zz; let el: THREE.Vector3, ha: THREE.Vector3, pole = v3(-0.5, -0.7, s * 0.7);
      if (fIK) { ha = pf(Ar[2]); ha.z += zz; const d2 = Math.hypot(ha.y - sh.y, ha.z - sh.z), Rr = (L.ua + L.fa) * 0.93; ha.x = Math.sqrt(Math.max(0, Rr * Rr - d2 * d2)) * (PL.reach ?? 1); el = ik3(sh, ha, L.ua, L.fa, pole); }
      else { const ed = dd(Ar[0], Ar[1], L.ua), hd2 = dd(Ar[1], Ar[2], L.fa); el = pf(Ar[1], ed + SHX); el.z += zz; ha = pf(Ar[2], ed + hd2 + SHX); ha.z += zz; const mid = sh.clone().lerp(ha, 0.5); pole = el.clone().sub(mid); if (pole.lengthSq() < 1) pole = v3(-1, -0.2, s * 0.3); }
      arm(s, sh, el, ha, pole, U, F);
    }
  }
  const span = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number | [number, number], box = false) => { const d = b.clone().sub(a), l = d.length() || 1e-3; m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(box ? XA : YA, d.divideScalar(l)); if (Array.isArray(r)) m.scale.set(l, r[0], r[1]); else m.scale.set(r, l, r); };
  /** Coloca el cuerpo y los implementos en la fase 0–1. */
  function pose(phase: number) {
    let sk: Skeleton | null = null; if (free) { poser.set(poseAt(A!, phase).P as Pose); [1, -1].forEach((s, i) => { HA[s].copy(poser.at.hand[i]); EL[s].copy(poser.at.elbow[i]); TH[s].copy(poser.at.thumb[i]); }); } else (front ? poseFront : poseSide)((sk = skeletonAt(A!, phase)));
    for (const b of bones) b.matrixWorldNeedsUpdate = true;
    if (bar) { bar.position.copy(HA[1]).lerp(HA[-1], 0.5); if (!front) { bar.position.z = 0; bar.rotation.x = -tilt; } else { const d = HA[1].clone().sub(HA[-1]); bar.quaternion.setFromUnitVectors(ZA, d.normalize()); } }
    dbs.forEach((g, i) => { const s = i ? -1 : 1, e = A!.eq; g.visible = !((e === 'db1' || e === 'dbv') && s < 0); g.position.copy(HA[s]); if (e === 'dbv') { const f = HA[s].clone().sub(EL[s]).normalize(); g.position.copy(HA[1]).lerp(HA[-1], 0.5).addScaledVector(f, -1); g.quaternion.setFromUnitVectors(YA, f); } else g.quaternion.setFromUnitVectors(YA, TH[s]); });
    for (const c of cables) span(c.m, c.from(), c.to(), c.r);
    if (lat) { const a = HA[1], b = HA[-1], d = a.clone().sub(b).normalize(); span(lat.bar, a.clone().addScaledVector(d, 15), b.clone().addScaledVector(d, -15), 1.4); span(lat.cab, a.clone().lerp(b, 0.5), lat.top, 0.45); }
    if (sk) dyn?.(sk);
  }

  // ---- implementos ----
  const CYL = new THREE.CylinderGeometry(1, 1, 1, 40), C12 = new THREE.CylinderGeometry(1, 1, 1, 14), TOR = new THREE.TorusGeometry(1, 0.1, 12, 56);
  const RBOX = (() => { const g = new THREE.BoxGeometry(1, 1, 1, 8, 8, 8), p = g.attributes.position, v = v3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).multiplyScalar(2); const k = 0.16, s = v3(...(['x', 'y', 'z'] as const).map(c => Math.sign(v[c]) * Math.min(Math.abs(v[c]), 1 - k)) as [number, number, number]), d = v.clone().sub(s); if (d.length() > 1e-6) d.setLength(k); v.copy(s.add(d).multiplyScalar(0.5)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })();
  const lathe = (pts: number[][]) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 64).rotateX(Math.PI / 2);
  // disco: borde grueso, cara hundida y centro metálico (radio 1, grosor 1)
  const PLATE = lathe([[0.16, -0.5], [0.2, -0.5], [0.3, -0.28], [0.74, -0.28], [0.8, -0.5], [0.95, -0.5], [1, -0.36], [1, 0.36], [0.95, 0.5], [0.8, 0.5], [0.74, 0.28], [0.3, 0.28], [0.2, 0.5], [0.16, 0.5]]), HUB = lathe([[0.02, -0.56], [0.17, -0.56], [0.19, -0.5], [0.19, 0.5], [0.17, 0.56], [0.02, 0.56]]);
  const HEX = (() => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.93, Math.sin(a) * 0.93); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.86, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3 }).translate(0, 0, -0.43).rotateX(Math.PI / 2); })();
  const add = (g: THREE.BufferGeometry, m: THREE.Material, par: THREE.Object3D) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; par.add(x); return x; };
  const onFloor = (y: number) => (y >= 180 ? FLOOR - ground : y);
  function piece(p: any[], o: any): void {
    const t = p[0], dy = o.dy ?? 0, Q = (x: number, y: number, z = 0) => (front ? pf([x, y]).setZ(-(x - cx)) : pt([x, y], z, false)).add(v3(0, -dy, 0)), mk = (g: THREE.BufferGeometry, m: THREE.Material) => add(g, m, props);
    if (t === 'r') {
      const w = p[3]; let y = p[2], h = p[4]; if (y >= 176) y += -ground; else if (y + h >= 183) h += -ground;
      if (o.cyl) { const m = mk(CYL, M.bag); m.position.copy(Q(p[1] + w / 2, y + h / 2)); m.scale.set(o.cyl, h, o.cyl); return; }
      const m = mk(RBOX, M.pad); if (front) { const back = h > w * 1.3; m.position.copy(pf([p[1] + w / 2, y + h / 2], back ? -14 : 12)).y -= dy; m.scale.set(o.d ?? (back ? 8 : 40), h, w); } else { m.position.copy(Q(p[1] + w / 2, y + h / 2)); m.scale.set(w, h, o.d ?? (h <= 4 && y + h >= 178 ? 60 : 28)); } return;
    }
    if (t === 'q' || t === 'pl') {
      let a: P, b: P; if (t === 'q') { const d = [Math.sin((p[3] * Math.PI) / 180), -Math.cos((p[3] * Math.PI) / 180)], hh = p[4] / 2; a = [p[1] - d[0] * hh, p[2] - d[1] * hh]; b = [p[1] + d[0] * hh, p[2] + d[1] * hh]; } else { a = [p[1], p[2]]; b = [p[3], p[4]]; }
      if (front && t === 'pl') return; const qa = Q(...a), qb = Q(...b); if (o.n) { const u = qb.clone().sub(qa).normalize(), n = v3(u.y, -u.x, 0).multiplyScalar(o.n); qa.add(n); qb.add(n); } span(mk(RBOX, M.pad), qa, qb, [p[5], o.d ?? 28], true); return;
    }
    if (t === 'm' || t === 'c') {
      const y0 = onFloor(p[2]), y1 = onFloor(p[4]), len = Math.hypot(p[3] - p[1], p[4] - p[2]), legs = Math.max(p[2], p[4]) >= 180 && len < 75, r = t === 'c' ? 0.45 : (p[5] || 4) / 2, m = t === 'c' ? M.cable : M.frame;
      if (front) { const dep = o.d ?? (EXID.startsWith('pullup') ? -4 : -22); span(mk(C12, m), pf([p[1], y0], dep), pf([p[3], y1], dep), r); return; }
      for (const z of o.z || (t === 'c' ? [0] : legs ? [-(PL.mz || 11), PL.mz || 11] : [0])) span(mk(C12, m), Q(p[1], y0, z), Q(p[3], y1, z), r); return;
    }
    if (t === 'o' || t === 'k' || t === 'oo') {
      const c = front ? pf([p[1], p[2]], o.d ?? (t === 'k' ? 16 : -4)) : Q(p[1], p[2]); if (t === 'oo') { const m = mk(TOR, M.iron); m.position.copy(c); m.scale.setScalar(p[3]); return; }
      const m = mk(CYL, t === 'o' ? M.steel : M.pad); m.position.copy(c); if (front && t === 'k') { m.rotation.z = Math.PI / 2; m.scale.set(p[3], o.len ?? 18, p[3]); } else { m.rotation.x = Math.PI / 2; m.scale.set(p[3], o.len ?? (t === 'o' ? 4 : 34), p[3]); }
    }
  }
  const list = (F: any, sk: Skeleton) => (!F ? [] : typeof F === 'function' ? F(sk, skeleton0(A!)) || [] : F);
  function buildGear() {
    S.remove(gear, props); gear = new THREE.Group(); props = new THREE.Group(); S.add(gear, props); bar = null; dbs = []; cables = []; lat = null; dyn = null; discs = []; restack = null; const e = A!.eq;
    if (free) {
      // colchoneta, cojín o piso para sentarse: [x, alto donde termina, z, largo, grosor, ancho, material]
      for (const p of A!.pr || []) { const m = add(RBOX, (M as any)[p[6]] || M.pad, props); m.position.set(p[0], p[1] - p[4] / 2, p[2]); m.scale.set(p[3], p[4], p[5]); }
      if (e === 'band') { const b = add(C12, M.plate, gear); cables.push({ m: b, r: 1, from: () => HA[1], to: () => HA[-1] }); for (const s of [1, -1]) cables.push({ m: add(C12, M.plate, gear), r: 1.25, from: () => HA[s].clone().addScaledVector(TH[s], 5.6), to: () => HA[s].clone().addScaledVector(TH[s], -5.6) }); }
      return;
    }
    const s0 = skeleton0(A!);
    if (e === 'bb' || e === 'bbl' || e === 'ez') {
      let low = 1e9; for (let i = 0; i < 24; i++) { const s = skeletonAt(A!, i / 24); low = Math.min(low, FLOOR - (s.a1[2][1] + s.a2[2][1] - (front ? 0 : OF[1])) / 2 - ground); }
      bar = new THREE.Group(); const big = e === 'bb', r = Math.min((A!.pr2 || (big ? 17 : e === 'bbl' ? 12 : 10.5)) * 1.3, low), rod = (m: THREE.Material, rad: number, len: number, z: number) => { const x = add(CYL, m, bar!); x.rotation.x = Math.PI / 2; x.scale.set(rad, len, rad); x.position.z = z; };
      const h = big ? 100 : e === 'ez' ? 60 : 72, inner = e === 'ez' ? 30 : big ? 50 : 46, disc = (m: THREE.Material, rad: number, w: number, z: number) => { const g = add(PLATE, m, bar!), c = add(HUB, M.steel, bar!); g.scale.set(rad, rad, w); c.scale.set(Math.min(rad, 17), Math.min(rad, 17), w); g.position.z = c.position.z = z; };
      rod(M.steel, 1.4, inner * 2, 0); for (const s of [-1, 1]) { rod(M.steel, 2.5, h - inner, s * (inner + (h - inner) / 2)); rod(M.steel, 3.6, 2.2, s * inner); }
      // discos de siempre, o los que pida quien juega (kg por lado, del más grande al más chico)
      restack = () => { for (const d of discs) bar!.remove(d); discs = []; const n0 = bar!.children.length; for (const s of [-1, 1]) { let z = inner + 1.5; if (!load) { disc(M.plate, r, 5.4, s * (inner + 4.2)); disc(M.plate2, r * (big ? 0.8 : 0.78), 4, s * (inner + 9.2)); z = inner + 11.5; } else load.forEach((k, i) => { const w = k >= 15 ? 5 : k >= 5 ? 3.6 : 2.6; disc(i % 2 ? M.plate2 : M.plate, r * (k >= 20 ? 1 : k >= 15 ? 0.88 : k >= 10 ? 0.74 : k >= 5 ? 0.58 : 0.44), w, s * (z + w / 2)); z += w + 0.3; }); rod(M.iron, 3.7, 3, s * (z + 1.5)); } discs = bar!.children.slice(n0); }; restack(); gear.add(bar);
    }
    if (['dbs', 'db', 'dbv', 'db1', 'dbh'].includes(e)) for (let i = 0; i < 2; i++) { const g = new THREE.Group(), k = e === 'dbv' ? 7.4 : 6.4, x = add(CYL, M.steel, g); x.scale.set(1.45, 14, 1.45); for (const s of [-1, 1]) { const q = add(HEX, M.iron, g); q.scale.set(k, 7.2, k); q.position.y = s * 9.6; const c = add(CYL, s > 0 ? M.plate2 : M.plate2, g); c.scale.set(k * 0.45, 0.3, k * 0.45); c.position.y = s * 13.35; } gear.add(g); dbs.push(g); }
    if (e === 'cab' || e === 'cabn' || e === 'cab1') {
      const pul = A!.pul as P, s1 = front && s0.a1[0][0] > cx ? -1 : 1;
      for (const s of e === 'cab' ? [1, -1] : [s1]) {
        let to: () => THREE.Vector3; if (front) { const z = -(pul[0] - cx), p = pf(pul, PL.pd ?? -6); p.z = e === 'cab1' ? z : s * Math.abs(z); to = () => p; const w = add(CYL, M.steel, gear); w.position.copy(p); w.rotation.z = Math.PI / 2; w.scale.set(4, 3, 4); } else { const p = pt(pul, 0, false); to = e === 'cabn' ? () => p.clone().setZ(HA[1].z) : () => p; }
        const grip = add(CYL, M.steel, gear), rope = add(C12, M.cable, gear); grip.visible = PL.g !== 'n' || EXID !== 'rope_pushdown'; cables.push({ m: rope, r: 0.5, from: () => HA[s], to }); const g0 = grip; cables.push({ m: g0, r: 1.35, from: () => HA[s].clone().addScaledVector(TH[s], 6.5), to: () => HA[s].clone().addScaledVector(TH[s], -6.5) });
      }
    }
    if (e === 'latbar') lat = { bar: add(CYL, M.steel, gear), cab: add(C12, M.cable, gear), top: pf([cx, 2], 0) };
    const pz = PL.pz || {}, lists = [A!.pr, A!.pf], make = (sk: Skeleton) => { let i = 0; for (const F of lists) for (const p of list(F, sk)) piece(p, pz[i++] || {}); }; make(s0);
    if (lists.some(F => typeof F === 'function')) dyn = sk => { props.clear(); make(sk); };
    if (front && (EXID === 'pecdeck' || EXID === 'machine_fly')) { const pads = [1, -1].map(() => add(RBOX, M.pad, gear)), prev = dyn; dyn = sk => { prev?.(sk); [1, -1].forEach((s, i) => { span(pads[i], EL[s], HA[s], [9, 6], true); pads[i].position.addScaledVector(XA, 6); }); }; }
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
  function scan() {
    PTS = []; const box = new THREE.Box3(), q = v3();
    for (let i = 0; i < 10; i++) {
      pose(i / 10); S.updateMatrixWorld(true);
      { const n = body.geometry.attributes.position.count; for (let k = 0; k < n; k += 97) { body.getVertexPosition(k, q); PTS.push(q.clone()); box.expandByPoint(q); } }
      for (const g of [gear, props, bones[bi(1, 'foot')], bones[bi(-1, 'foot')], bones[bi(1, 'hand')], bones[bi(-1, 'hand')]]) g.traverseVisible(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!, tall = m.parent === props && m.scale.y > 130; for (let k = 0; k < 8; k++) { q.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld); if (tall && q.y > 175) continue; PTS.push(q.clone()); box.expandByPoint(q); } });
    }
    box.getCenter(target);
  }
  let drag: { x: number; y: number; t: number } | null = null; canvas.style.touchAction = 'pan-y';
  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; vth = 0; canvas.setPointerCapture(e.pointerId); }, move = (e: PointerEvent) => { if (!drag) return; const dx = e.clientX - drag.x; vth = -dx * 0.009; th += vth; ph = clamp(ph - (e.clientY - drag.y) * 0.006, 0.4, 1.52); drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; goal = need(); }, up = () => { drag = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false; const p = R.getPixelRatio(); if (canvas.width === Math.floor(w * p) && canvas.height === Math.floor(h * p)) return false; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); return true; }

  // ---- colores ----
  function paint(r: Roles) {
    const has = (l: string[] | undefined, k: string) => !!l && (l.includes(k) || l.includes(GROUP[k])), c = { ...COLORS, ...opt.colors };
    idx.forEach((k, i) => { const role = !k ? 0 : has(r.m, k) ? 1 : has(r.m2, k) ? 2 : has(r.m3, k) ? 3 : 0; roleOf[i] = role; palTo[i].set([c.base, c.main, c.help, c.hold][role]); });
  }
  let cur: FigureExercise | null = null, ready = false, act = 0, dead = false;
  function apply() {
    const ex = cur!; A = ex.a; EXID = ex.id; front = A.v === 'f'; free = A.v === 'x'; body.geometry = free ? (curved ||= spined(flat)) : flat; floor.position.y = free ? -(A.mat || 0) : ground; PL = { ...DEF, ...(front ? { st: 11, to: 0.1 } : {}), ...(PLACE[ex.id] || {}) }; const k0 = A.k && A.k[0] && A.k[0].a1; fIK = front && !!(k0 && (k0.h || k0.hr || k0.hp));
    if (free) { cx = 0; th0 = 0.6; ph0 = 1.2; }
    else {
    let x0 = 1e9, x1 = -1e9, dm = 0; for (let i = 0; i < 24; i++) { const s = skeletonAt(A, i / 24); for (const q of [s.hd, s.pel, ...s.a1, ...s.a2, ...s.l1, ...s.l2]) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); } dm = Math.max(dm, Math.hypot(s.a1[2][0] - s.a1[0][0], s.a1[2][1] - s.a1[0][1])); }
    cx = front ? skeleton0(A).pel[0] : (x0 + x1) / 2; const l2 = L.ua + L.fa; grE = Math.min(PL.gr, SHO + Math.max(8, Math.sqrt(Math.max(0, l2 * l2 - dm * dm)) * 0.97));
    let sc = 0; const zn = (k: string) => GROUP[k] || k, sg = (k: string) => (FRONT.has(zn(k)) ? 1 : BACK.has(zn(k)) ? -1 : 0); for (const k of ex.roles.m) sc += sg(k); for (const k of ex.roles.m2 || []) sc += sg(k) * 0.5;
    const s0 = skeleton0(A), lying = !front && Math.abs(s0.u1[1]) < 0.5; if (front) { th0 = sc < 0 ? Math.PI + 0.5 : Math.PI / 2 - 0.45; ph0 = 1.25; } else { th0 = lying ? 1.05 : clamp(0.3 + 0.45 * sc, -0.8, 0.75); if (!lying && ['bb', 'bbl', 'ez'].includes(A.eq)) th0 = (th0 < -0.05 ? -1 : 1) * Math.max(Math.abs(th0), 0.95); ph0 = lying ? 0.95 : 1.24; }
    }
    if (PL.th != null) th0 = PL.th; if (PL.ph != null) ph0 = PL.ph; th = th0; ph = ph0; vth = 0;
    const kind = (g?: string) => (g === 'o' ? 'open' : g === 'l' ? 'loose' : 'grip'); for (const k in hands) hands[k].visible = k === kind(k.endsWith('-1') ? PL.g2 || PL.g : PL.g) + (k.endsWith('-1') ? '-1' : '1');
    paint(ex.roles); pal.value.forEach((c, i) => c.copy(palTo[i])); pose(0); buildGear(); size(); scan(); dist = goal = need(); place();
  }
  loadAthlete(opt.base).then(a => { if (dead) return; build(a); ready = true; if (cur) apply(); opt.onReady?.(); }).catch(e => opt.onReady?.(e));

  return {
    set(ex: FigureExercise) { cur = ex; if (ready) apply(); },
    /** Dibuja la fase 0–1. `t` en segundos (para el brillo de los músculos). */
    draw(phase: number, dt = 0.033) {
      if (!ready || !A) return; if (size()) dist = goal = need(); if (!drag && Math.abs(vth) > 1e-4) { th += vth; vth *= Math.exp(-dt * 4.5); goal = need(); } dist += (goal - dist) * Math.min(1, dt * 8);
      const T = timeline(A); let q = (((phase % 1) + 1) % 1) * T.T, d = 0.4; for (const s of T.S) { if (q <= s.dur) { d = s.dir == null ? 0.6 : s.dir !== 0 ? 0.45 + 0.55 * Math.sin((q / s.dur) * Math.PI) : 0.5; break; } q -= s.dur; } act += (d - act) * Math.min(1, dt * 6);
      for (let i = 0; i < idx.length; i++) { pal.value[i].lerp(palTo[i], Math.min(1, dt * 7)); glow.value[i] = roleOf[i] === 1 ? 0.12 + act * 0.3 : roleOf[i] === 2 ? 0.05 + act * 0.1 : 0; }
      place(); pose(phase); R.render(S, cam);
    },
    /** Para los juegos: discos por lado (null = los de siempre) e inclinación de la barra en radianes. */
    load(side: number[] | null) { load = side; restack?.(); },
    tilt(a: number) { tilt = a; },
    roles(r: Roles) { if (ready) paint(r); },
    reset() { const w = (a: number) => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; th = th0 + w(th - th0); vth = 0; const a = th, b = ph, t0 = performance.now(), go = (n: number) => { const k = clamp((n - t0) / 420, 0, 1), e = 1 - (1 - k) ** 3; th = a + (th0 - a) * e; ph = b + (ph0 - b) * e; goal = need(); if (k < 1 && !dead && !drag) requestAnimationFrame(go); }; requestAnimationFrame(go); },
    view(a: number, p?: number) { th = th0 + a; ph = p ?? ph0; if (A) dist = goal = need(); },
    get ready() { return ready; },
    dispose() { dead = true; canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); S.environment?.dispose(); R.dispose(); R.forceContextLoss?.(); },
    /** Para los renders de estudio: matrices de huesos, piezas y cámara. */
    dump() {
      S.updateMatrixWorld(true); const out: any[] = [], q = v3(), nm = new Map(Object.entries(M).map(([k, m]) => [m as THREE.Material, k]));
      S.traverseVisible(o => { const m = o as THREE.Mesh; if (!m.isMesh || m === floor || (m as any).isSkinnedMesh) return; const g = m.geometry, p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p as any, i).applyMatrix4(m.matrixWorld); a.set([q.x, q.y, q.z], 3 * i); } out.push({ mat: nm.get(m.material as THREE.Material) || 'x', P: Array.from(a, x => +x.toFixed(3)), I: g.index ? Array.from(g.index.array) : null }); });
      return { bones: bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrix, rest.inv[i]).toArray()), roles: Array.from(roleOf), ground, cam: { p: cam.position.toArray(), t: target.toArray(), fov: cam.fov }, meshes: out };
    },
  };
}
export type FigureView = ReturnType<typeof createFigure>;
