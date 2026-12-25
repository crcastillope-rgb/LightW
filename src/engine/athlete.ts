/* Carga del maniquí anatómico: geometría empaquetada (athlete.js) y mapas de relieve, sombra y músculos. */
import * as THREE from 'three';

export interface AthleteMeta { bones: string[]; joints: Record<string, [number, number, number]>; ground: number; footyaw: number; muscles: string[]; layout: Record<string, { n: number; c: number; t: string; o: number; lo?: number[]; hi?: number[] }> }
export interface Athlete { meta: AthleteMeta; geo: Record<string, THREE.BufferGeometry>; maps: THREE.Texture; ids: THREE.Texture }

const TYPES: Record<string, any> = { uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array, uint32: Uint32Array };
export function decode(b64: string): ArrayBuffer {
  const u8 = (Uint8Array as any).fromBase64; if (u8) return u8.call(Uint8Array, b64).buffer;
  const t = atob(b64), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer;
}
function image(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error('imagen ' + url)); i.src = url; });
}
export function geometry(meta: AthleteMeta, buf: ArrayBuffer, name: string): THREE.BufferGeometry {
  const L = meta.layout, at = (k: string) => { const l = L[name + '.' + k]; return l && new TYPES[l.t](buf, l.o, l.n * l.c); };
  const g = new THREE.BufferGeometry(), p = L[name + '.pos'], q = at('pos')!, pos = new Float32Array(p.n * 3);
  for (let i = 0; i < pos.length; i++) { const k = i % 3; pos[i] = p.lo![k] + (q[i] / 65535) * (p.hi![k] - p.lo![k]); }
  const o = at('nor')!, nor = new Float32Array(p.n * 3);
  for (let i = 0; i < p.n; i++) { let x = o[2 * i] / 32767, y = o[2 * i + 1] / 32767; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * Math.sign(x || 1), b = (1 - Math.abs(x)) * Math.sign(y || 1); x = a; y = b; } const l = Math.hypot(x, y, z) || 1; nor[3 * i] = x / l; nor[3 * i + 1] = y / l; nor[3 * i + 2] = z / l; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const uv = at('uv'), bi = at('bi'), bw = at('bw');
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
  if (bi && bw) { g.setAttribute('skinIndex', new THREE.BufferAttribute(bi, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(bw, 4, true)); }
  g.setIndex(new THREE.BufferAttribute(at('idx')!, 1)); return g;
}
/** Copia en espejo (mano y zapatilla izquierdas). */
export function mirror(g: THREE.BufferGeometry, axis: 0 | 2): THREE.BufferGeometry {
  // también se da vuelta la forma doblada (la zapatilla en puntas), o el pie izquierdo se deforma al doblar los dedos
  const m = g.clone(); for (const k of ['position', 'normal']) for (const t of [m.attributes[k], ...(m.morphAttributes[k] || [])]) { const a = (t as THREE.BufferAttribute).array as Float32Array; for (let i = axis; i < a.length; i += 3) a[i] = -a[i]; }
  const x = (m.index!.array as Uint16Array).slice(); for (let i = 0; i < x.length; i += 3) { const t = x[i + 1]; x[i + 1] = x[i + 2]; x[i + 2] = t; } m.setIndex(new THREE.BufferAttribute(x, 1)); return m;
}
let cache: Promise<Athlete> | null = null;
export function loadAthlete(base: string): Promise<Athlete> {
  return (cache ||= (async () => {
    const url = (f: string) => new URL(f, base).href;
    const [mod, a, b] = await Promise.all([import(/* @vite-ignore */ url('athlete.js')), image(url('athlete-maps.webp')), image(url('athlete-id.png'))]);
    const buf = decode(mod.data), meta = mod.meta as AthleteMeta, geo: Athlete['geo'] = {};
    for (const n of new Set(Object.keys(meta.layout).map(k => k.split('.')[0]))) geo[n] = geometry(meta, buf, n);
    const maps = new THREE.Texture(a); maps.colorSpace = THREE.NoColorSpace; maps.flipY = false; maps.anisotropy = 4; maps.generateMipmaps = true; maps.needsUpdate = true;
    const ids = new THREE.Texture(b); ids.colorSpace = THREE.NoColorSpace; ids.flipY = false; ids.magFilter = ids.minFilter = THREE.NearestFilter; ids.generateMipmaps = false; ids.needsUpdate = true;
    return { meta, geo, maps, ids };
  })().catch(e => { cache = null; throw e; }));
}
