/* Zapatilla que dobla en los dedos: sin esto, apoyarse en la punta deja al cuerpo parado sobre la nariz del zapato. */
import * as THREE from 'three';
/** Donde dobla: adelante del tobillo y a la altura de la suela. */
export const BALL = [10.5, -7], FULL = 60;
export function bendable(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (g.morphAttributes.position) return g; const p = g.attributes.position, n = g.attributes.normal, P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), k = Math.min(1, Math.max(0, (x - BALL[0] + 2.5) / 5)), a = (k * k * (3 - 2 * k) * FULL * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), dx = x - BALL[0], dy = y - BALL[1], nx = n.getX(i), ny = n.getY(i);
    P.set([BALL[0] + dx * c - dy * s, BALL[1] + dx * s + dy * c, p.getZ(i)], 3 * i); N.set([nx * c - ny * s, nx * s + ny * c, n.getZ(i)], 3 * i);
  }
  g.morphAttributes.position = [new THREE.BufferAttribute(P, 3)]; g.morphAttributes.normal = [new THREE.BufferAttribute(N, 3)]; return g;
}
export const bend = (m: THREE.Mesh, deg: number) => { if (m.morphTargetInfluences) m.morphTargetInfluences[0] = Math.min(1.1, Math.max(0, deg / FULL)); };
