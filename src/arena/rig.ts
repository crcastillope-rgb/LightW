/* Cuerpo libre para los juegos: el mismo maniquí anatómico del visor, movido con poses numéricas (engine/freepose) que se pueden mezclar,
   y vestido con la skin que elija la persona (core/skins dice qué lleva; arena/wear pinta la ropa y arena/props arma lo que va encima). */
import * as THREE from 'three';
import { lookOf, type Look, type Skin } from '../core/skins';
import { mirror, type Athlete } from '../engine/athlete';
import { GROUP } from '../engine/muscles';
import { Poser, restOf, bi, SPINE, spined, type Rest } from '../engine/poser';
import { copy, mix, type Pose } from '../engine/freepose';
import { bend, bendable } from '../engine/shoe';
import { Props } from './props';
import { patchBody, setSuit, shadowOf, wear } from './wear';
export { ANKLE, copy, mix, pose, type Pose } from '../engine/freepose';

/** Mapas reducidos, uno por tamaño: los comparten todos los personajes que haya en pantalla. */
const SMALL = new WeakMap<THREE.Texture, Map<number, THREE.CanvasTexture>>();
function small(t: THREE.Texture, px: number): THREE.CanvasTexture { const M = SMALL.get(t) || new Map<number, THREE.CanvasTexture>(); SMALL.set(t, M); const old = M.get(px); if (old) return old; const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(t.image as any, 0, 0, px, px); const n = new THREE.CanvasTexture(c); n.colorSpace = THREE.NoColorSpace; n.flipY = false; n.anisotropy = 2; M.set(px, n); return n; }

const SPINED = new WeakMap<Athlete, THREE.BufferGeometry>();
type Roles = { m: string[]; m2?: string[]; m3?: string[] };
export class Body {
  root = new THREE.Group(); bones: THREE.Bone[]; hands: Record<string, THREE.Mesh> = {}; private socks: THREE.Mesh[] = []; private shoes: THREE.Mesh[][] = [[], []]; private rest: Rest;
  private idx: string[]; private pal = { value: Array.from({ length: 40 }, () => new THREE.Color('#d5cede')) }; private glow = { value: new Float32Array(40) }; private gto = new Float32Array(40); /** destello blanco al chocar */ flash = { value: 0 };
  materials: THREE.Material[] = []; look!: Look; props: Props; private wear = wear(); private M!: Record<'hand' | 'shoe' | 'sole' | 'sock' | 'band', THREE.MeshStandardMaterial>; private roles: Roles = { m: [] };
  constructor(A: Athlete, o: { skin?: Skin; maps?: number; tia?: boolean } = {}) {
    if (o.tia) this.wear.uTia.value = 1;
    this.rest = restOf(A.meta, true); this.idx = A.meta.muscles;
    this.bones = Array.from({ length: SPINE + 2 }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; this.root.add(b); return b; });
    const mat = (r: number) => { const x = new THREE.MeshStandardMaterial({ roughness: r }); this.materials.push(x); return x; };
    let geo = SPINED.get(A); if (!geo) SPINED.set(A, (geo = spined(A.geo.body)));
    const body = new THREE.SkinnedMesh(geo, this.skinMaterial(A, o.maps ?? 1536)); body.castShadow = true; body.receiveShadow = true; body.frustumCulled = false; body.customDepthMaterial = shadowOf(this.wear); this.root.add(body); body.bind(new THREE.Skeleton(this.bones, this.rest.inv.map(x => x.clone())), new THREE.Matrix4());
    const M = (this.M = { hand: mat(0.5), shoe: mat(0.4), sole: mat(0.5), sock: mat(0.8), band: mat(0.7) }), part = (g: THREE.BufferGeometry, x: THREE.Material, b: number) => { const y = new THREE.Mesh(g, x); y.castShadow = true; y.frustumCulled = false; this.bones[b].add(y); return y; };
    const band = new THREE.CylinderGeometry(3.05, 3.2, 4.2, 20, 1).translate(0, -8.6, 1.75);
    [1, -1].forEach((s, i) => {
      const flip = (g: THREE.BufferGeometry, ax: 0 | 2) => (s > 0 ? g : mirror(g, ax)), h = bi(s, 'hand'), f = bi(s, 'foot'); for (const n of ['grip', 'open', 'loose']) { this.hands[n + s] = part(flip(A.geo['hand_' + n], 0), M.hand, h); this.hands[n + s].visible = n === 'loose'; }
      part(band, M.band, h); this.shoes[i] = [part(bendable(flip(A.geo.shoe_upper, 2)), M.shoe, f), part(bendable(flip(A.geo.shoe_sole, 2)), M.sole, f)]; const k = new THREE.Mesh(flip(A.geo.shoe_sock, 2), M.sock); k.castShadow = true; k.frustumCulled = false; k.matrixAutoUpdate = false; this.root.add(k); this.socks.push(k);
    });
    this.poser = new Poser(this.bones, this.rest, this.socks); this.props = new Props(this.bones, this.rest); this.dress(o.skin);
  }
  /** Cambia la skin en vivo. */
  dress(skin?: Skin) {
    const L = (this.look = lookOf(skin)), set = (m: THREE.MeshStandardMaterial, c: string, g = 0) => { m.color.set(c); m.emissive.set(c); m.emissiveIntensity = g; }; setSuit(this.wear, L.suit); set(this.M.hand, L.gloves || L.body.base); this.M.hand.metalness = L.gloves ? 0 : L.body.metal; this.M.hand.roughness = L.gloves ? 0.6 : Math.max(0.2, L.body.rough); set(this.M.shoe, L.shoe.upper); set(this.M.sole, L.shoe.sole, L.shoe.glow); set(this.M.sock, L.shoe.sock); set(this.M.band, L.band); this.props.wear(L); this.paint(this.roles);
  }
  /** Pinta los zapatos aparte de la skin. */
  shoes_(u: string, s: string, k: string) { this.M.shoe.color.set(u); this.M.sole.color.set(s); this.M.sock.color.set(k); this.M.band.visible = false; }
  private skinMaterial(A: Athlete, px: number) {
    // los mapas vienen en 3072: para jugar basta con menos y gasta mucha menos memoria
    const maps = small(A.maps, px), ids = A.ids;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.46, normalMap: maps });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uMaps: { value: maps }, uIds: { value: ids }, uPal: this.pal, uGlow: this.glow, uFlash: this.flash });
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uMaps; uniform sampler2D uIds; uniform vec3 uPal[40]; uniform float uGlow[40]; uniform float uFlash; float vAO; float vGlow;
vec4 roleAt(ivec2 p){ ivec2 s=textureSize(uIds,0); int i=int(texelFetch(uIds,clamp(p,ivec2(0),s-1),0).r*255.0+0.5); i=min(i,39); return vec4(uPal[i],uGlow[i]); }
vec4 roleTex(vec2 uv){ vec2 p=uv*vec2(textureSize(uIds,0))-0.5; ivec2 i=ivec2(floor(p)); vec2 f=smoothstep(0.0,1.0,fract(p)); return mix(mix(roleAt(i),roleAt(i+ivec2(1,0)),f.x),mix(roleAt(i+ivec2(0,1)),roleAt(i+ivec2(1,1)),f.x),f.y); }`)
        .replace('#include <map_fragment>', `vec2 tUv=vNormalMapUv*0.5; vAO=mix(texture2D(uMaps,tUv+vec2(0.0,0.5)).r,1.0,vSoft*0.92); vec4 rl=roleTex(vNormalMapUv); vGlow=rl.a; diffuseColor.rgb=rl.rgb; dress(diffuseColor.rgb); vAO=mix(vAO,1.0,gCloth*0.45); vGlow*=1.0-gCloth;
diffuseColor.rgb*=mix(0.36,1.0,pow(vAO,1.25)); if(uFat>0.05&&vPart.x>0.5){ float nv=length(vec2(vRest.y-96.2,vRest.z)); if(vRest.x>0.0) diffuseColor.rgb*=mix(1.0,0.45,smoothstep(1.35,0.5,nv)*uFat*(1.0-gCloth)); }`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(uFin.x,0.66,gCloth);`).replace('#include <metalnessmap_fragment>', `float metalnessFactor=uFin.y*(1.0-gCloth);`)
        .replace('#include <normal_fragment_maps>', `vec3 mN=vec3(texture2D(uMaps,tUv).r*2.0-1.0,1.0-texture2D(uMaps,tUv+vec2(0.5,0.0)).r*2.0,0.0); mN.xy*=1.25*(1.0-0.6*gCloth)*(1.0-0.9*vSoft); mN.z=sqrt(max(0.05,1.0-dot(mN.xy,mN.xy))); normal=normalize(tbn*mN);`)
        .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=vAO; reflectedLight.indirectSpecular*=vAO;`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*(vGlow+gGlow)+vec3(uFlash);`); patchBody(s, this.wear);
    }; this.materials.push(m); return m;
  }
  /** Pinta los músculos por papel, igual que en la ficha del ejercicio (si la skin los deja a la vista). */
  paint(r: Roles) { this.roles = r; const b = this.look.body, has = (l: string[] | undefined, k: string) => !!l && (l.includes(k) || l.includes(GROUP[k])); this.idx.forEach((k, i) => { const c = !k ? 'base' : has(r.m, k) ? 'main' : has(r.m2, k) ? 'help' : has(r.m3, k) ? 'hold' : 'base'; this.pal.value[i].set(b[c]); this.role[i] = c === 'main' ? 1 : c === 'help' ? 0.5 : 0; }); }
  private role = new Float32Array(40);
  /** Guantes de boxeo en vez de manos. */
  gloves(color: string, cuff: string) {
    this.grip(''); const g = new THREE.MeshStandardMaterial({ color, roughness: 0.3 }), c = new THREE.MeshStandardMaterial({ color: cuff, roughness: 0.55 }), sp = new THREE.SphereGeometry(1, 26, 18), cy = new THREE.CylinderGeometry(1, 1.06, 1, 24); this.materials.push(g, c);
    for (const s of [1, -1]) { const add = (q: THREE.BufferGeometry, m: THREE.Material, p: number[], k: number[], r = 0) => { const x = new THREE.Mesh(q, m); x.position.set(p[0], p[1], p[2]); x.scale.set(k[0], k[1], k[2]); x.rotation.z = r; x.castShadow = true; x.frustumCulled = false; this.bones[bi(s, 'hand')].add(x); }; add(sp, g, [0.6, 2.4, s * 0.4], [8.2, 11.4, 8.4]); add(sp, g, [1.4, 6.6, s * -2.2], [7.4, 7.2, 7.6]); add(sp, g, [-7.2, 0.6, s * -2.4], [3.7, 7.4, 4.1], 0.16); add(cy, g, [0.4, -7.2, s * 0.8], [6.3, 7, 6.3]); add(cy, c, [0.3, -13.4, s * 1.2], [6.7, 7.2, 6.7]); }
  }
  /** Guantes de arquero: las mismas manos, más grandes y de otro color. */
  mitts(color: string, k: number) { this.M.hand = this.M.hand.clone(); this.materials.push(this.M.hand); this.M.hand.color.set(color); for (const h in this.hands) { this.hands[h].material = this.M.hand; this.hands[h].scale.setScalar(k); } }
  /** Brillo del esfuerzo, de 0 a 1. */
  effort(k: number, dt: number) { for (let i = 0; i < 40; i++) { const to = this.role[i] * k * this.look.body.glow; this.gto[i] += (to - this.gto[i]) * Math.min(1, dt * 10); this.glow.value[i] = this.gto[i]; } }
  grip(kind: 'grip' | 'open' | 'loose' | '') { for (const k in this.hands) this.hands[k].visible = kind !== '' && k.startsWith(kind); }
  private poser: Poser; /** Punto exacto al que va cada mano (golpes): posición junto a la raíz y peso 0–1. */ get aim() { return this.poser.aim; } /** Posiciones útiles después de `set`. */ get at() { return this.poser.at; }
  /** Coloca el cuerpo. La raíz (`root`) lleva la posición y el rumbo en el mundo. */
  private dt = 0; private tag = ''; private was: Pose | null = null; private now: Pose | null = null; private ek = 1;
  /** Cambio de gesto sin salto: al cambiar `tag`, la pose en que venía se va mezclando con la nueva durante `T` segundos. */
  ease(tag: string, P: Pose, T = 0.12): Pose { if (tag !== this.tag) { this.tag = tag; this.was = this.now; this.ek = 0; } this.ek += this.dt / T; if (this.was && this.ek < 1) { const R = copy(this.was), k = this.ek; if (P.b && !R.b) R.b = [0, 0]; P = mix(R, P, k * k * (3 - 2 * k)); } return (this.now = P); }
  /** Un corte: la pose que viene no tiene que seguir de la anterior. */
  cut() { this.poser.cut(); this.now = this.was = null; }
  set(P: Pose) { this.poser.dt = this.dt; this.poser.set(P); this.shoes.forEach((l, i) => l.forEach(m => bend(m, this.poser.at.bend[i]))); }

  // ---- guata y lo que cuelga: resortes, para que reboten con el paso ----
  /** Cuánta guata, de 0 a 1. */ fat = 0; private jig = new THREE.Vector3(); private jv = new THREE.Vector3(); private last: number[] | null = null; private lv = [0, 0, 0]; private fv = 0;
  /** Avanza lo que se mueve solo. `run` = velocidad a la que corre el mundo, para capas y colas. */
  live(dt: number, fat = 0, run = 0) {
    this.dt = Math.max(0, dt); if (dt <= 0) return; dt = Math.min(dt, 0.05); const n = Math.ceil(dt / 0.01), h = dt / n, p = [0, 1, 2].map(i => this.bones[0].matrix.elements[12 + i]), v = this.last ? p.map((x, i) => (x - this.last![i]) / dt) : [0, 0, 0], a = v.map((x, i) => (x - this.lv[i]) / dt); this.last = p; this.lv = v;
    for (let i = 0; i < n; i++) { this.fv += ((fat - this.fat) * 190 - this.fv * 15) * h; this.fat = Math.max(0, this.fat + this.fv * h); this.jv.x += (-this.jig.x * 420 - this.jv.x * 9 - a[0] * 0.55) * h; this.jv.y += (-this.jig.y * 420 - this.jv.y * 9 - a[1] * 0.75) * h; this.jv.z += (-this.jig.z * 420 - this.jv.z * 9 - a[2] * 0.8) * h; this.jig.addScaledVector(this.jv, h); }
    this.jig.clampLength(0, 7); this.wear.uFat.value = this.fat < 0.004 ? 0 : Math.min(1.16, this.fat); this.wear.uJig.value.copy(this.jig); this.wear.uT.value += dt; this.props.live(dt, run, a, this.fat);
  }
}
