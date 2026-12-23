/* Cuerpo libre para los juegos: el mismo maniquí anatómico del visor, movido con poses numéricas (engine/freepose) que se pueden mezclar. */
import * as THREE from 'three';
import { mirror, type Athlete } from '../engine/athlete';
import { GROUP } from '../engine/placement';
import { Poser, restOf, bi, type Rest } from '../engine/poser';
import type { Pose } from '../engine/freepose';
export { ANKLE, copy, mix, pose, type Pose } from '../engine/freepose';

export interface BodyOptions { colors?: Partial<Record<'base' | 'main' | 'help' | 'hold', string>>; shoe?: string; band?: string; maps?: number }
export class Body {
  root = new THREE.Group(); bones: THREE.Bone[]; hands: Record<string, THREE.Mesh> = {}; private socks: THREE.Mesh[] = []; private rest: Rest;
  private idx: string[]; private pal = { value: Array.from({ length: 40 }, () => new THREE.Color('#d5cede')) }; private glow = { value: new Float32Array(40) }; private gto = new Float32Array(40); /** destello blanco al chocar */ flash = { value: 0 };
  materials: THREE.Material[] = [];
  constructor(A: Athlete, o: BodyOptions = {}) {
    this.rest = restOf(A.meta); this.idx = A.meta.muscles;
    this.bones = this.rest.m.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; this.root.add(b); return b; });
    const col = { base: '#d8d1e2', main: '#ff4d5e', help: '#ff9aa6', hold: '#a98bff', ...o.colors }, mat = (c: string, r: number) => { const x = new THREE.MeshStandardMaterial({ color: c, roughness: r }); this.materials.push(x); return x; };
    this.colors = col; const body = new THREE.SkinnedMesh(A.geo.body, this.skin(A, o.maps ?? 1536)); body.castShadow = true; body.receiveShadow = true; body.frustumCulled = false; this.root.add(body); body.bind(new THREE.Skeleton(this.bones, this.rest.inv.map(x => x.clone())), new THREE.Matrix4());
    const hand = mat(col.base, 0.5), shoe = mat(o.shoe ?? '#f6effc', 0.4), sole = mat('#8f6bff', 0.5), sock = mat('#6a5296', 0.8), bandM = mat(o.band ?? '#6a47e6', 0.7), part = (g: THREE.BufferGeometry, x: THREE.Material, b: number) => { const y = new THREE.Mesh(g, x); y.castShadow = true; y.frustumCulled = false; this.bones[b].add(y); return y; };
    const band = new THREE.CylinderGeometry(3.05, 3.2, 4.2, 20, 1).translate(0, -8.6, 1.75);
    for (const s of [1, -1]) {
      const flip = (g: THREE.BufferGeometry, ax: 0 | 2) => (s > 0 ? g : mirror(g, ax)), h = bi(s, 'hand'), f = bi(s, 'foot'); for (const n of ['grip', 'open', 'loose']) { this.hands[n + s] = part(flip(A.geo['hand_' + n], 0), hand, h); this.hands[n + s].visible = n === 'loose'; }
      part(band, bandM, h); part(flip(A.geo.shoe_upper, 2), shoe, f); part(flip(A.geo.shoe_sole, 2), sole, f); const k = new THREE.Mesh(flip(A.geo.shoe_sock, 2), sock); k.castShadow = true; k.frustumCulled = false; k.matrixAutoUpdate = false; this.root.add(k); this.socks.push(k);
    }
    this.poser = new Poser(this.bones, this.rest, this.socks);
  }
  private colors: Record<string, string>;
  private skin(A: Athlete, px: number) {
    // los mapas vienen en 3072: para jugar basta con menos y gasta mucha menos memoria
    const small = (t: THREE.Texture) => { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(t.image as any, 0, 0, px, px); const n = new THREE.CanvasTexture(c); n.colorSpace = THREE.NoColorSpace; n.flipY = false; n.anisotropy = 2; return n; }, maps = small(A.maps), ids = A.ids;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.46, normalMap: maps });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uMaps: { value: maps }, uIds: { value: ids }, uPal: this.pal, uGlow: this.glow, uFlash: this.flash });
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uMaps; uniform sampler2D uIds; uniform vec3 uPal[40]; uniform float uGlow[40]; uniform float uFlash; float vAO; float vGlow;
vec4 roleAt(ivec2 p){ ivec2 s=textureSize(uIds,0); int i=int(texelFetch(uIds,clamp(p,ivec2(0),s-1),0).r*255.0+0.5); i=min(i,39); return vec4(uPal[i],uGlow[i]); }
vec4 roleTex(vec2 uv){ vec2 p=uv*vec2(textureSize(uIds,0))-0.5; ivec2 i=ivec2(floor(p)); vec2 f=smoothstep(0.0,1.0,fract(p)); return mix(mix(roleAt(i),roleAt(i+ivec2(1,0)),f.x),mix(roleAt(i+ivec2(0,1)),roleAt(i+ivec2(1,1)),f.x),f.y); }`)
        .replace('#include <map_fragment>', `vec2 tUv=vNormalMapUv*0.5; vAO=texture2D(uMaps,tUv+vec2(0.0,0.5)).r; vec4 rl=roleTex(vNormalMapUv); vGlow=rl.a; diffuseColor.rgb=rl.rgb*mix(0.36,1.0,pow(vAO,1.25));`)
        .replace('#include <normal_fragment_maps>', `vec3 mN=vec3(texture2D(uMaps,tUv).r*2.0-1.0,1.0-texture2D(uMaps,tUv+vec2(0.5,0.0)).r*2.0,0.0); mN.xy*=1.25; mN.z=sqrt(max(0.05,1.0-dot(mN.xy,mN.xy))); normal=normalize(tbn*mN);`)
        .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=vAO; reflectedLight.indirectSpecular*=vAO;`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*vGlow+vec3(uFlash);`);
    }; this.materials.push(m); return m;
  }
  /** Pinta los músculos por papel, igual que en la ficha del ejercicio. */
  paint(r: { m: string[]; m2?: string[]; m3?: string[] }) { const has = (l: string[] | undefined, k: string) => !!l && (l.includes(k) || l.includes(GROUP[k])); this.idx.forEach((k, i) => { const c = !k ? 'base' : has(r.m, k) ? 'main' : has(r.m2, k) ? 'help' : has(r.m3, k) ? 'hold' : 'base'; this.pal.value[i].set(this.colors[c]); this.role[i] = c === 'main' ? 1 : c === 'help' ? 0.5 : 0; }); }
  private role = new Float32Array(40);
  /** Guantes de boxeo en vez de manos. */
  gloves(color: string, cuff: string) {
    this.grip(''); const g = new THREE.MeshStandardMaterial({ color, roughness: 0.3 }), c = new THREE.MeshStandardMaterial({ color: cuff, roughness: 0.55 }), sp = new THREE.SphereGeometry(1, 26, 18), cy = new THREE.CylinderGeometry(1, 1.06, 1, 24); this.materials.push(g, c);
    for (const s of [1, -1]) { const add = (q: THREE.BufferGeometry, m: THREE.Material, p: number[], k: number[], r = 0) => { const x = new THREE.Mesh(q, m); x.position.set(p[0], p[1], p[2]); x.scale.set(k[0], k[1], k[2]); x.rotation.z = r; x.castShadow = true; x.frustumCulled = false; this.bones[bi(s, 'hand')].add(x); }; add(sp, g, [0.6, 2.4, s * 0.4], [8.2, 11.4, 8.4]); add(sp, g, [1.4, 6.6, s * -2.2], [7.4, 7.2, 7.6]); add(sp, g, [-7.2, 0.6, s * -2.4], [3.7, 7.4, 4.1], 0.16); add(cy, g, [0.4, -7.2, s * 0.8], [6.3, 7, 6.3]); add(cy, c, [0.3, -13.4, s * 1.2], [6.7, 7.2, 6.7]); }
  }
  /** Brillo del esfuerzo, de 0 a 1. */
  effort(k: number, dt: number) { for (let i = 0; i < 40; i++) { const to = this.role[i] * k; this.gto[i] += (to - this.gto[i]) * Math.min(1, dt * 10); this.glow.value[i] = this.gto[i]; } }
  grip(kind: 'grip' | 'open' | 'loose' | '') { for (const k in this.hands) this.hands[k].visible = kind !== '' && k.startsWith(kind); }
  private poser: Poser; /** Punto exacto al que va cada mano (golpes): posición junto a la raíz y peso 0–1. */ get aim() { return this.poser.aim; } /** Posiciones útiles después de `set`. */ get at() { return this.poser.at; }
  /** Coloca el cuerpo. La raíz (`root`) lleva la posición y el rumbo en el mundo. */
  set(P: Pose) { this.poser.set(P); }
}
