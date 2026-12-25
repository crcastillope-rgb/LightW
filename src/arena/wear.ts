/* Lo que el cuerpo del juego lleva encima, calculado en la tarjeta gráfica sobre la malla en reposo: la guata que sale al perder
   velocidad (y rebota) y la ropa de las skins. Nada es una textura: cortes y estampados salen de la posición de cada punto del cuerpo,
   así que calzan con cualquier pose y no pesan nada al bajar la app. */
import * as THREE from 'three';

/** Datos de la ropa, ya resueltos a colores y números (salen de core/skins). */
export interface Suit { /** corte de arriba: 0 nada, 1 musculosa, 2 polera, 3 manga larga */ top: number; /** corte de abajo: 0 nada, 1 short, 2 calza a la rodilla, 3 calza larga */ low: number; pat: number; /** principal, segundo y detalle */ c: [string, string, string]; /** cuánto brillan los detalles */ neon: number; /** acabado del cuerpo */ rough: number; metal: number }
export interface Wear { /** figura de la tía: caderas, busto y piernas anchas, piel lisa */ uTia: { value: number }; uFat: { value: number }; uJig: { value: THREE.Vector3 }; uCut: { value: THREE.Vector4 }; uC: { value: THREE.Color[] }; uFin: { value: THREE.Vector2 }; uT: { value: number } }
export const wear = (): Wear => ({ uTia: { value: 0 }, uFat: { value: 0 }, uJig: { value: new THREE.Vector3() }, uCut: { value: new THREE.Vector4() }, uC: { value: [0, 1, 2].map(() => new THREE.Color('#ffffff')) }, uFin: { value: new THREE.Vector2(0.46, 0) }, uT: { value: 0 } });
export function setSuit(w: Wear, s: Suit) { w.uCut.value.set(s.top, s.low, s.pat, s.neon); s.c.forEach((c, i) => w.uC.value[i].set(c)); w.uFin.value.set(s.rough, s.metal); }

/** Huesos por grupo: tronco (pelvis, pecho y las dos vértebras), brazo, pierna y cabeza. */
const FAT = `
uniform float uFat; uniform float uTia; uniform vec3 uJig; varying vec3 vRest; varying vec4 vPart; varying float vSoft;
vec4 partsOf() { vec4 o = vec4(0.0); for (int k = 0; k < 4; k++) { float i = skinIndex[k], w = skinWeight[k]; if (i < 1.5 || i > 28.5) o.x += w; else if (i < 2.5) o.w += w; else { float r = mod(i - 3.0, 13.0); if (r < 0.5) o.x += w; else if (r < 7.5) o.y += w; else o.z += w; } } return o; }
float ell(vec2 d, vec2 c, vec2 ax) { vec2 q = -c / ax, e = d / ax; float A = dot(e, e), B = dot(q, e), D = B * B - A * (dot(q, q) - 1.0); return D > 0.0 ? (-B + sqrt(D)) / A : 0.0; }
/** Deja un brazo o una pierna como un huso liso: los músculos se borran y queda el largo y el grosor que se pida en cada tramo. */
vec3 tube(vec3 p, vec3 a, vec3 b, vec3 c, vec3 up, vec3 lo, float back) {
  vec3 u = b - a, v = c - b; float s = clamp(dot(p - a, u) / dot(u, u), 0.0, 1.0), t = clamp(dot(p - b, v) / dot(v, v), 0.0, 1.0); bool hi = dot(p - a - u * s, p - a - u * s) < dot(p - b - v * t, p - b - v * t); float q = hi ? s : t;
  vec3 ax = hi ? a + u * s : b + v * t, r3 = hi ? up : lo; ax.x -= hi ? 0.0 : back * sin(3.14159 * t); float r = q < 0.5 ? mix(r3.x, r3.y, smoothstep(0.0, 0.5, q)) : mix(r3.y, r3.z, smoothstep(0.5, 1.0, q)); vec3 d = p - ax; return ax + d * (r / max(length(d), 0.6));
}
float smx(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return max(a, b) + h * h * k * 0.25; }
vec3 fatAt(vec3 p, vec3 n, vec4 g) {
  float f = uFat, on = smoothstep(0.0, 0.14, f), r = length(p.xz), R = r; vec2 d = p.xz / max(r, 1e-3); vec3 o = p;
  // la guata: larga hacia arriba y redonda abajo, para que cuelgue; y los rollitos a los costados
  float y = p.y - 98.0, h = y > 0.0 ? y / 27.0 : y / 15.5, s = 1.0 - h * h; if (s > 0.0) R = smx(R, ell(d, vec2(5.5, 0.0), vec2(23.0, 23.5) * sqrt(s) * mix(0.4, 1.0, f)), 5.0);
  float h2 = (p.y - 95.5) / 11.5, s2 = 1.0 - h2 * h2; if (s2 > 0.0) R = smx(R, ell(d, vec2(-2.0, 0.0), vec2(16.0, 25.0) * sqrt(s2) * mix(0.4, 1.0, f)), 4.0);
  float body = g.x + 0.75 * g.z * smoothstep(74.0, 90.0, p.y); o.xz += d * (R - r) * on * body; float w = clamp((R - r) * body / 11.0, 0.0, 1.0) * on;
  // poto, pechuga, muslos, brazos y papada
  o += n * f * ((g.x + 0.8 * g.z * smoothstep(70.0, 84.0, p.y)) * 5.4 * smoothstep(4.0, -8.0, p.x) * exp(-pow((p.y - 87.0) / 9.0, 2.0)) + g.x * 3.0 * smoothstep(2.0, 9.0, p.x) * exp(-(pow(p.y - 119.0, 2.0) + pow(abs(p.z) - 8.0, 2.0)) / 34.0) + g.z * 3.9 * smoothstep(48.0, 78.0, p.y) * smoothstep(-0.75, 0.1, n.z * sign(p.z)) + g.y * 2.3 * smoothstep(94.0, 122.0, p.y) + g.w * 1.5 * exp(-pow((p.y - 142.0) / 4.5, 2.0)));
  if (uTia > 0.5) {
    // la tía: brazos y piernas lisos y llenos, busto y caderas redondos, cachetes. Debajo de la falda el cuerpo va más angosto: el volumen lo da la tela
    float sz = sign(p.z); vec3 m = vec3(p.x, p.y, abs(p.z));
    vec3 A1 = tube(m, vec3(-2.2, 134.0, 17.4), vec3(-3.06, 105.1, 20.8), vec3(1.68, 82.1, 26.5), vec3(9.0, 8.7, 6.0), vec3(6.0, 6.1, 3.7), 0.0), L1 = tube(m, vec3(0.0, 86.0, 9.4), vec3(-2.34, 44.1, 7.87), vec3(-3.1, 4.1, 7.8), vec3(13.0, 11.6, 8.0), vec3(8.0, 8.1, 4.7), 1.6);
    o = mix(o, vec3(A1.x, A1.y, A1.z * sz), g.y * smoothstep(131.0, 118.0, p.y)); o = mix(o, vec3(L1.x, L1.y, L1.z * sz), g.z * smoothstep(78.0, 62.0, p.y) * smoothstep(13.0, 24.0, p.y)); w *= 1.0 - g.y;
    float h3 = (p.y - 115.0) / 21.0, s3 = 1.0 - h3 * h3; if (s3 > 0.0) { float r0 = length(o.xz), r1 = smx(r0, ell(d, vec2(0.6, 0.0), vec2(16.2, 19.6) * sqrt(s3)), 5.0); o.xz += d * (r1 - r0) * g.x; }
    float az = abs(p.z), bu = exp(-(pow((p.y - 119.0) / 8.6, 2.0) + pow((az - 8.4) / 7.6, 2.0))) * smoothstep(0.0, 7.0, p.x) * g.x; o += vec3(0.95, -0.2, 0.25 * sz) * 8.2 * bu; w = max(w, bu * 0.8);
    o += n * g.x * 1.8 * smoothstep(128.0, 108.0, p.y); o += n * g.w * vec3(1.5, 0.9, 1.7) * exp(-pow((p.y - 146.0) / 5.0, 2.0));
  }
  return o + uJig * w * f;
}`;
const VERT = `vec4 gp = partsOf(); vec3 wPos = position; vPart = gp; vRest = position; vSoft = 0.0;
if (uFat > 0.004) { wPos = fatAt(position, normal, gp); vec3 t1 = normalize(cross(normal, abs(normal.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), t2 = cross(normal, t1); objectNormal = normalize(cross(fatAt(position + t1 * 0.6, normal, gp) - wPos, fatAt(position + t2 * 0.6, normal, gp) - wPos)); vSoft = max(uTia, clamp(length(wPos - position) / 3.5, 0.0, 1.0)); }`;

const CLOTH = `
uniform vec4 uCut; uniform vec3 uC[3]; uniform vec2 uFin; uniform float uT; uniform float uFat; varying vec3 vRest; varying vec4 vPart; varying float vSoft; float gCloth; float gGlow; float gAcc;
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fb(vec3 p) { return vn(p) * 0.62 + vn(p * 2.1 + 7.0) * 0.38; }
float ed(float d) { float w = max(fwidth(d), 1e-4); return smoothstep(-w, w, d); }
float ln(float d, float k) { return ed(k - abs(d)); }
/** Distancia al borde de una celda (grietas y escamas). */
float cell(vec3 x) { vec3 n = floor(x), f = fract(x); float a = 9.0, b = 9.0; for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec3 g = vec3(i, j, k), q = n + g, r = g + vec3(h31(q), h31(q + 17.0), h31(q + 41.0)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
/** Estampado: x = mezcla hacia el segundo color, y = mezcla hacia el color de detalle, z = brillo propio. */
vec3 print(int k, vec3 p, float limb) {
  float a = atan(p.z, p.x + 1.0), y = p.y, z = p.z, s = a * 12.0, fr = p.x > 0.0 ? 1.0 : -1.0;
  if (k == 1) return vec3(ed(fract(y / 11.0) - 0.5), 0.0, 0.0);
  if (k == 2) return limb > 0.5 ? vec3(1.0, 0.0, 0.0) : vec3(ed(abs(z) - 9.4 + (y - 110.0) * 0.05), ln(abs(z) - 9.4 + (y - 110.0) * 0.05, 0.75), 0.0);
  if (k == 3) { float d = (y - 114.0) - z * fr * 1.15; return limb > 0.5 ? vec3(0.0) : vec3(ln(d, 6.2), ln(abs(d) - 7.8, 0.75), 0.0); }
  if (k == 4) { float q = y - 116.0, b = z * fr + (q > 3.5 ? (q - 3.5) * -0.55 + 2.4 : q > -3.5 ? q * 1.5 - 1.6 : (q + 3.5) * -0.55 - 3.2), in_ = ed(3.4 - 0.10 * abs(q - 8.0) - abs(b)) * ed(15.0 - abs(q + 1.0)); return limb > 0.5 ? vec3(0.0) : vec3(0.0, in_, in_ * 0.5); }
  if (k == 5) return vec3(ed(z * fr), 0.0, 0.0);
  if (k == 6) { vec2 q = floor(vec2(s / 6.2832 + 0.02, y / 6.2)); return vec3(mod(q.x + q.y, 2.0), 0.0, 0.0); }
  if (k == 7) { float r = floor(y / 7.0); vec2 q = vec2(fract(s / 7.54 + mod(r, 2.0) * 0.5) - 0.5, fract(y / 7.0) - 0.5) * 7.0; return vec3(ed(2.0 - length(q)), 0.0, 0.0); }
  if (k == 8) { float n = fb(p * 0.105), m = fb(p * 0.14 + 31.0); return vec3(ed(n - 0.52), ed(m - 0.63), 0.0); }
  if (k == 9) { float n = fb(vec3(p.x * 0.05, y * 0.05, z * 0.05) + 3.0), q = sin(y * 0.62 + n * 13.0 + abs(z) * 0.12); return vec3(ed(q - 0.42 + 0.5 * vn(p * 0.09)), 0.0, 0.0); }
  if (k == 10) { float b = 91.0 + 34.0 * vn(vec3(s * 0.17, y * 0.03 - uT * 1.3, 2.0)) + 12.0 * vn(vec3(s * 0.42, y * 0.06 - uT * 2.1, 9.0)); return vec3(ed(b - y), ed(b - 9.0 - y), ed(b - 9.0 - y) * 0.7); }
  if (k == 11) { float c = cell(p * 0.115 + 2.0), g = 0.5 + 0.5 * vn(p * 0.05 + vec3(0.0, -uT * 0.7, 0.0)); return vec3(smoothstep(0.3, 0.05, c) * 0.8, ed(0.075 - c), ed(0.075 - c) * (0.5 + 1.3 * g)); }
  if (k == 12) { float n = fb(p * 0.045 + vec3(0.0, uT * 0.05, 0.0)), t = 0.0; for (int i = 0; i < 2; i++) { vec3 q = p * (0.3 + 0.24 * float(i)) + 11.0 * float(i), c = floor(q), o = vec3(h31(c), h31(c + 5.0), h31(c + 9.0)) * 0.6 + 0.2; if (h31(c + 3.0) > 0.72) t = max(t, smoothstep(0.17, 0.05, length(fract(q) - o)) * (0.6 + 0.4 * sin(uT * 3.0 + 40.0 * h31(c)))); } return vec3(smoothstep(0.3, 0.75, n), t, t * 1.2); }
  if (k == 13) { float r = floor(y / 5.0); vec2 q = vec2(fract(s / 6.2832 + mod(r, 2.0) * 0.5) - 0.5, fract(y / 5.0)); float d = length(vec2(q.x * 6.2832, (q.y - 1.0) * 5.4)); return vec3(smoothstep(1.4, 3.4, d) * 0.55, ln(d - 3.4, 0.28), 0.0); }
  if (k == 14) { float v = limb > 0.5 ? ln(y - 112.0, 2.2) : max(max(ln(y - 104.0, 2.3), ln(y - 116.0, 2.3)), ln(abs(z) - 8.6, 2.0) * ed(y - 104.0)); return vec3(0.0, v, v * 0.55); }
  if (k == 15) { float t = clamp((y - 92.0) / 44.0, 0.0, 1.0), r = floor(y / 3.2); vec2 q = vec2(fract(s / 3.1416 + mod(r, 2.0) * 0.5) - 0.5, fract(y / 3.2) - 0.5) * 3.2; return vec3(ed(2.35 * (1.0 - t) - length(q)), 0.0, 0.0); }
  if (k == 16) { float q = y - 2.6 * abs(fract(s / 6.2832) - 0.5) * 2.0; return vec3(ed(fract(q / 9.0) - 0.5), ln(fract(q / 9.0) - 0.5, 0.07), 0.0); }
  if (k == 17) { vec2 q = vec2(fract(s / 9.4248) - 0.5, fract(y / 13.0) - 0.5); float d = 0.5 - abs(q.x) - abs(q.y); return vec3(ed(d - 0.06), ln(d, 0.03), 0.0); }
  if (k == 18) { vec2 q = abs(fract(vec2(s / 6.2832, y / 6.6)) - 0.5) * 6.4; float l = max(ed(q.x - 3.0), ed(q.y - 3.0)); return vec3(0.0, l, l * (0.8 + 0.5 * sin(y * 0.16 - uT * 5.0))); }
  if (k == 19) { float n = fb(p * 0.075 + 5.0); return vec3(ed(n - 0.55), 0.0, 0.0); }
  if (k == 20) { float r = floor(y / 8.5); vec2 q = vec2(fract(s / 9.4248 + mod(r, 2.0) * 0.5) - 0.5, fract(y / 8.5) - 0.5); q *= vec2(9.42, 8.5); q.x *= 1.9; return vec3(ed(103.0 - y), ed(1.5 - length(q)) * step(105.0, y), 0.0); }
  return vec3(0.0);
}
/** Cuánto cubre la ropa en este punto, y cuánto es ribete. */
void dress(inout vec3 col) {
  vec3 p = vRest; int top = int(uCut.x + 0.5), low = int(uCut.y + 0.5), k = int(uCut.z + 0.5); float arm = vPart.y, leg = vPart.z, S = -9.0;
  float dn = length(vec2((p.x + 2.8) * 0.92, p.z)), az = abs(p.z), arm_ = step(0.5, arm), tt = 0.0, hemT = 0.0;
  if (top > 0) {
    // cuello redondo alrededor del cuello; la musculosa lo baja y deja libres los hombros
    float neck = (top == 1 ? 121.0 : 126.6) + (top == 1 ? 1.35 : 1.3) * dn - (top == 1 ? 3.0 : 2.0) * smoothstep(0.0, 8.0, p.x) - p.y, body = min(p.y - 96.5, neck); if (top == 1) body = min(body, 12.4 + max(0.0, 119.0 - p.y) * 1.4 - az + 0.05 * (p.y - 119.0)); float slv = top == 1 ? -9.0 : p.y - (top == 2 ? 117.5 : 86.0);
    float a1 = ed(body), a2 = top == 1 ? 0.0 : ed(slv); tt = mix(a1, a2, arm_) * step(vPart.w, 0.5) * step(leg, 0.55); hemT = mix(ed(1.6 - body), top == 1 ? 0.0 : ed(1.6 - slv), arm_);
  }
  if (low > 0) { float hem = low == 1 ? 60.0 : low == 2 ? 38.0 : 4.0; S = min(98.5 - p.y, p.y - hem); }
  float t = tt, s = ed(S) * step(arm, 0.4); gCloth = max(t, s); gGlow = 0.0; gAcc = 0.0; if (gCloth < 0.004) return;
  vec3 q = t > 0.0 ? print(k, p, arm) : vec3(0.0), c = mix(uC[0], uC[1], q.x); c = mix(c, uC[2], q.y); float hem = hemT * t; c = mix(c, uC[2], hem * (k == 5 ? 0.0 : 1.0));
  // abajo manda el segundo color, con una franja al costado; la calza larga repite el estampado
  vec3 b = uC[1]; if (low == 3 || k == 5 || k == 8 || k == 9 || k == 11 || k == 12 || k == 13 || k == 18 || k == 19) { vec3 u = print(k, vec3(p.x, p.y, (abs(p.z) - 8.0) * sign(p.z)), 0.0); b = mix(mix(uC[0], uC[1], u.x), uC[2], u.y); q = mix(u, q, t); } float bar = low == 3 ? 0.0 : ln(p.x + 1.0, 1.7) * step(8.0, abs(p.z)); float hm = max(bar, max(ed(1.6 - (p.y - (low == 1 ? 60.0 : 38.0))) * step(float(low), 2.5), ed(p.y - 96.4))); b = mix(b, uC[2], hm);
  c = mix(b, c, t); col = mix(col, c, gCloth); gGlow = q.z * uCut.w * gCloth; gAcc = max(hem * t, hm * (1.0 - t)) * gCloth;
}`;
/** Agrega guata y ropa al material del cuerpo. `ao` ya calculada en `vAO` y color base en `diffuseColor`. */
export function patchBody(s: any, w: Wear) {
  Object.assign(s.uniforms, w); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FAT).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = wPos;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + CLOTH);
}
/** Sombra del cuerpo con la misma forma. */
export function shadowOf(w: Wear): THREE.MeshDepthMaterial { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { Object.assign(s.uniforms, w); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FAT).replace('#include <begin_vertex>', '#include <begin_vertex>\nif (uFat > 0.004) transformed = fatAt(position, normal, partsOf());'); }; return m; }
