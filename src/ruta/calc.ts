/** Cuentas de una ruta: limpia lo que entrega el GPS y saca distancia, ritmo, desnivel, parciales y marcas.
    Aquí no hay pantalla ni navegador: todo se prueba con recorridos inventados y con ruido en tests/ruta.test.ts. */
import { clamp } from '../core/util';

export type Sport = 'correr' | 'senderismo' | 'trekking';
export const SPORTS: Sport[] = ['correr', 'senderismo', 'trekking'];
/** Lo que entrega el GPS en un momento. `acc` = margen de error en metros. */
export interface Fix { t: number; lat: number; lon: number; acc: number; alt?: number; vacc?: number; spd?: number; brg?: number }
/** Punto ya limpio. `d` = metros recorridos hasta aquí; `h` = altura. `cut`: parte un tramo nuevo, después de una pausa. `gap`: hasta aquí va en línea recta, porque no se pudo medir. */
export interface Pt { t: number; lat: number; lon: number; d: number; h?: number; cut?: true; gap?: true }

const RAD = Math.PI / 180, R = 6371008.8;
/** Metros entre dos lugares. */
export function meters(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number { const p = Math.sin(((b.lat - a.lat) * RAD) / 2), q = Math.sin(((b.lon - a.lon) * RAD) / 2); return 2 * R * Math.asin(Math.min(1, Math.sqrt(p * p + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * q * q))); }
/** Hacia dónde se va de `a` a `b`: 0 = norte, 90 = este. */
export function bearing(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number { const x = Math.sin((b.lon - a.lon) * RAD) * Math.cos(b.lat * RAD), y = Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos((b.lon - a.lon) * RAD); return (Math.atan2(x, y) / RAD + 360) % 360; }
/** El punto a `m` metros de `a` en la dirección `brg`. */
export const move = (a: { lat: number; lon: number }, brg: number, m: number) => ({ lat: a.lat + (m * Math.cos(brg * RAD)) / R / RAD, lon: a.lon + (m * Math.sin(brg * RAD)) / (R * Math.cos(a.lat * RAD)) / RAD });
const six = (x: number) => Math.round(x * 1e6) / 1e6;

/** Cómo se mueve cada uno. `q` = cuánto puede cambiar de velocidad; `step` = cada cuántos metros se anota un punto; `acc` = peor señal que se acepta; `vmax` = más rápido que eso es un salto del GPS; `slow` = bajo esa velocidad se está parado; `hush` = segundos así para darlo por detenido; `still` = segundos sin avanzar, si el teléfono no entrega la velocidad; `wake` = metros para darlo por andando otra vez.
    `pv` y `pn` = cuánto desconfiar de la posición con y sin velocidad: su error no cambia en cada medida, sino de a poco. */
export interface Tune { q: number; step: number; acc: number; vmax: number; slow: number; hush: number; still: number; wake: number; pv: number; pn: number }
export const TUNE: Record<Sport, Tune> = { correr: { q: 0.6, step: 4, acc: 32, vmax: 9, slow: 0.8, hush: 3, still: 9, wake: 9, pv: 2.4, pn: 1.6 }, senderismo: { q: 0.05, step: 6, acc: 42, vmax: 4.5, slow: 0.3, hush: 12, still: 24, wake: 15, pv: 4, pn: 3 }, trekking: { q: 0.03, step: 6, acc: 48, vmax: 4, slow: 0.18, hush: 18, still: 34, wake: 16, pv: 5, pn: 3.4 } };
/** Más de esto sin una medida buena y el tramo se cuenta en línea recta. */
const LOST = 25e3; export const VEL = { v: 0.3 ** 2 };

interface Kal { t: number; lat: number; lon: number; vx: number; vy: number; a: number; b: number; c: number }
/** Mide mientras avanzas. Cada dato del GPS entra por `push`; los puntos limpios quedan en `pts`. */
export class Meter {
  pts: Pt[] = []; /** milisegundos en movimiento */ mv = 0; /** detenido */ still = false; /** último dato aceptado */ at = 0; /** m/s, suavizada */ v = 0; brg = 0; pos: { lat: number; lon: number; acc: number } | null = null; /** metros medidos en línea recta por falta de señal */ blind = 0;
  private k: Kal | null = null; private T: Tune; private cutNext = true; private gapNext = false; private bad: Fix[] = []; private rest: { x: number; y: number; n: number } | null = null; private from = 0; /** velocidad promediada con más calma: dice si está parado */ private sx = 0; private sy = 0; /** cuánto se viene corriendo la posición medida respecto de la calculada */ private ix = 0; private iy = 0; private lo = 0; private hi = 0; /** el teléfono entrega la velocidad */ private dop = 0;
  constructor(public sport: Sport) { this.T = TUNE[sport]; }
  get d() { const p = this.pts[this.pts.length - 1]; return p ? p.d : 0; }
  /** Pausa hecha por la persona: lo que se mueva mientras tanto no cuenta. */
  cut() { this.k = null; this.cutNext = true; this.gapNext = false; this.still = false; this.rest = null; this.bad = []; this.v = this.sx = this.sy = this.ix = this.iy = this.lo = this.hi = 0; }
  /** Sigue donde había quedado una ruta que ya tenía puntos. */
  restore(pts: Pt[], mv: number, blind = 0) { this.pts = pts; this.mv = mv; this.blind = blind; this.at = pts[pts.length - 1]?.t || 0; this.k = null; this.cutNext = !pts.length; this.gapNext = pts.length > 0; }

  /** Devuelve el punto nuevo si avanzó lo suficiente como para anotarlo. */
  push(f: Fix): Pt | null {
    const T = this.T; if (!(f.acc > 0) || !Number.isFinite(f.lat) || !Number.isFinite(f.lon) || (Math.abs(f.lat) < 1e-9 && Math.abs(f.lon) < 1e-9)) return null; if (f.acc > T.acc) return null; const k = this.k; if (k && f.t <= k.t) return null;
    if (!k || f.t - k.t > LOST) { if (k) { this.gapNext = true; this.still = false; this.rest = null; } this.begin(f); return this.step(f); }
    // dónde debería estar, con qué margen, y cuánto le creemos a la medida
    const has = f.spd != null && f.spd >= 0 && (f.brg != null || f.spd < 0.4); this.dop = has ? Math.min(20, this.dop + 1) : Math.max(0, this.dop - 1); const trust = this.dop > 5 ? T.pv : T.pn;
    const dt = (f.t - k.t) / 1000, cos = Math.cos(k.lat * RAD), lat = k.lat + (k.vy * dt) / R / RAD, lon = k.lon + (k.vx * dt) / (R * cos) / RAD, q = T.q, b = k.b + dt * k.c + (q * dt * dt) / 2, c = k.c + q * dt; let a = k.a + 2 * dt * k.b + dt * dt * k.c + (q * dt ** 3) / 3;
    const ex = (f.lon - lon) * RAD * R * cos, ey = (f.lat - lat) * RAD * R, r0 = Math.max(1.6, f.acc * 0.55), off = Math.hypot(ex, ey), far = Math.hypot((f.lon - k.lon) * RAD * R * cos, (f.lat - k.lat) * RAD * R);
    // un salto imposible se ignora; si varios seguidos dicen lo mismo, los equivocados éramos nosotros
    if (off > 4.2 * Math.sqrt(a + r0 * r0) + 6 && far > T.vmax * dt + f.acc) { this.bad.push(f); const l = this.bad.slice(-5); if (l.length < 5 || Math.max(...l.map(x => meters(x, f) / Math.max(1, (f.t - x.t) / 1000))) > T.vmax) { if (this.bad.length > 12) this.bad.shift(); return null; } this.gapNext = true; this.begin(f); return this.step(f); } this.bad = [];
    // si la posición insiste en otro lado, la velocidad estaba equivocada (hay teléfonos que dicen 0 cuando vas muy lento): se le vuelve a creer a la posición
    const e = 1 - Math.exp(-dt / 30); this.ix += e * (ex - this.ix); this.iy += e * (ey - this.iy); const lag = Math.hypot(this.ix, this.iy) > Math.max(14, r0 * 2.4), r = (r0 * (lag ? 1 : trust)) ** 2; if (lag) a = Math.max(a, 9);
    const s = a + r, g = a / s, h = b / s; let vx = k.vx + h * ex, vy = k.vy + h * ey, A = (1 - g) * a, B = (1 - g) * b, C = c - h * b; const x = g * ex, y = g * ey;
    // la velocidad del GPS se mide aparte (efecto Doppler) y es más pareja que la posición
    if (has) { const z = f.brg == null ? [0, 0] : [f.spd! * Math.sin(f.brg * RAD), f.spd! * Math.cos(f.brg * RAD)], n = C / (C + (f.brg == null ? 0.8 : VEL.v)); vx += n * (z[0] - vx); vy += n * (z[1] - vy); B *= 1 - n; C *= 1 - n; A = Math.max(A, 0.05); }
    this.k = { t: f.t, lat: lat + y / R / RAD, lon: lon + x / (R * cos) / RAD, vx, vy, a: A, b: B, c: C }; return this.step(f);
  }
  private begin(f: Fix) { const s = f.spd != null && f.brg != null && f.spd > 0.4 ? f.spd : 0; this.k = { t: f.t, lat: f.lat, lon: f.lon, vx: s * Math.sin((f.brg || 0) * RAD), vy: s * Math.cos((f.brg || 0) * RAD), a: Math.max(2, f.acc * 0.55) ** 2, b: 0, c: 1.5 }; this.sx = this.k.vx; this.sy = this.k.vy; this.ix = this.iy = 0; this.bad = []; this.lo = this.hi = 0; }

  private step(f: Fix): Pt | null {
    const k = this.k!, T = this.T, p = { lat: six(k.lat), lon: six(k.lon) }, was = this.pts[this.pts.length - 1]; this.pos = { ...p, acc: f.acc }; const w = 1 - Math.exp(-(f.t - (this.at || f.t)) / 1000 / T.hush); this.at = f.t; this.sx += w * (k.vx - this.sx); this.sy += w * (k.vy - this.sy); const sp = Math.hypot(this.sx, this.sy); this.v = this.still ? 0 : Math.hypot(k.vx, k.vy); if (sp > Math.max(0.4, T.slow)) this.brg = (Math.atan2(k.vx, k.vy) / RAD + 360) % 360; if (sp < T.slow) { this.lo ||= f.t; this.hi = 0; } else { this.lo = 0; if (sp > T.slow * 1.4) this.hi ||= f.t; else this.hi = 0; }
    const add = (o: Partial<Pt>, m: number): Pt => { const n: Pt = { t: f.t, ...p, d: this.d + m, ...o }; this.pts.push(n); this.from = f.t; this.rest = null; return n; };
    if (!was || this.cutNext) { this.cutNext = this.gapNext = false; return add({ cut: true }, 0); }
    const m = meters(was, p), dt = f.t - was.t;
    if (this.gapNext) { this.gapNext = this.still = false; this.rest = null; if (m < T.step) { this.from = f.t; return null; } const ok = m / Math.max(1, dt / 1000) <= T.vmax * 1.15; if (ok) { this.mv += Math.min(dt, (m / (this.sport === 'correr' ? 2 : 0.7)) * 1000); this.blind += m; } return add(ok ? { gap: true } : { cut: true }, ok ? m : 0); }
    if (this.still) { // se queda con el promedio de dónde está parado, así el GPS puede bailar sin sumar metros
      const r = this.rest!, w = 1 / Math.min(60, ++r.n); r.x += (k.lat - r.x) * w; r.y += (k.lon - r.y) * w; const off = meters({ lat: r.x, lon: r.y }, p), go = (this.dop > 5 && this.hi > 0 && f.t - this.hi >= 2000 && off > 2) || off >= Math.max(T.wake, f.acc * 1.1); if (!go) return null; this.still = false; this.mv += Math.min(dt, (m / Math.max(T.slow * 1.5, sp)) * 1000); return add({}, m);
    }
    if (m >= T.step) { this.mv += dt; return add({}, m); } if (this.dop > 5 ? this.lo > 0 && f.t - this.lo >= T.hush * 400 : f.t - Math.max(was.t, this.from) > T.still * 1000) { this.still = true; this.v = 0; this.rest = { x: k.lat, y: k.lon, n: 1 }; } return null;
  }
}

// ---- guardado: cada punto ocupa unos 10 caracteres ----
function put(v: number): string { let x = v < 0 ? ~(v << 1) : v << 1, s = ''; while (x >= 32) { s += String.fromCharCode((32 | (x & 31)) + 63); x >>>= 5; } return s + String.fromCharCode(x + 63); }
function reader(s: string) { let i = 0; return { more: () => i < s.length, next: () => { let r = 0, k = 0, b = 0; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << k; k += 5; } while (b >= 32 && i < s.length); return r & 1 ? ~(r >> 1) : r >> 1; } }; }
/** Lugar, segundos, altura y marcas de cada punto, uno respecto del anterior. */
export function pack(pts: Pt[]): string { let a = 0, o = 0, t = 0, h = 0, s = ''; for (const p of pts) { const A = Math.round(p.lat * 1e6), O = Math.round(p.lon * 1e6), S = Math.round(p.t / 100), H = p.h == null ? null : Math.round(p.h * 10), d = S - t, big = Math.abs(d) >= 2 ** 29; s += put((p.cut ? 1 : 0) | (p.gap ? 2 : 0) | (H == null ? 4 : 0) | (big ? 8 : 0)); if (big) s += put(Math.floor(S / 1e6)) + put(S % 1e6); else s += put(d); s += put(A - a) + put(O - o); if (H != null) { s += put(H - h); h = H; } a = A; o = O; t = S; } return s; }
export function unpack(s: string): Pt[] { const r = reader(s), l: Pt[] = []; let a = 0, o = 0, t = 0, h = 0, d = 0; while (r.more()) { const f = r.next(); if (f & 8) t = r.next() * 1e6 + r.next(); else t += r.next(); a += r.next(); o += r.next(); const p: Pt = { t: t * 100, lat: a / 1e6, lon: o / 1e6, d: 0 }; if (!(f & 4)) { h += r.next(); p.h = h / 10; } if (f & 1) p.cut = true; if (f & 2) p.gap = true; const w = l[l.length - 1]; if (w && !p.cut) d += meters(w, p); p.d = d; if (!Number.isFinite(p.lat) || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) break; l.push(p); } return l; }
/** Vuelve a sumar los metros de cada punto, por ejemplo después de juntar trozos. */
export function recount(l: Pt[]): Pt[] { let d = 0; l.forEach((p, i) => { if (i && !p.cut) d += meters(l[i - 1], p); p.d = d; }); return l; }
/** Trazo corto para dibujar la ruta en chico. */
export const line = (pts: { lat: number; lon: number }[]) => { let a = 0, o = 0, s = ''; for (const p of pts) { const A = Math.round(p.lat * 1e5), O = Math.round(p.lon * 1e5); s += put(A - a) + put(O - o); a = A; o = O; } return s; };
export const unline = (s: string): { lat: number; lon: number }[] => { const r = reader(s), l: { lat: number; lon: number }[] = []; let a = 0, o = 0; while (r.more()) { a += r.next(); o += r.next(); if (Math.abs(a) > 9e6 || Math.abs(o) > 18e6) break; l.push({ lat: a / 1e5, lon: o / 1e5 }); } return l; };
/** Deja solo los puntos que dan la forma (Douglas-Peucker), con `tol` metros de margen. */
export function thin<T extends { lat: number; lon: number }>(l: T[], tol: number): T[] {
  if (l.length < 3) return l.slice(); const cos = Math.cos(l[0].lat * RAD), X = l.map(p => p.lon * RAD * R * cos), Y = l.map(p => p.lat * RAD * R), keep = new Uint8Array(l.length), st: [number, number][] = [[0, l.length - 1]]; keep[0] = keep[l.length - 1] = 1;
  while (st.length) { const [i, j] = st.pop()!, dx = X[j] - X[i], dy = Y[j] - Y[i], q = dx * dx + dy * dy; let m = tol * tol, at = -1; for (let n = i + 1; n < j; n++) { const u = q ? clamp(((X[n] - X[i]) * dx + (Y[n] - Y[i]) * dy) / q, 0, 1) : 0, e = (X[n] - X[i] - u * dx) ** 2 + (Y[n] - Y[i] - u * dy) ** 2; if (e > m) { m = e; at = n; } } if (at > 0) { keep[at] = 1; st.push([i, at], [at, j]); } } return l.filter((_, i) => keep[i]);
}
/** El trazo con a lo más `n` puntos. */
export function sketch<T extends { lat: number; lon: number }>(l: T[], n = 90): T[] { let tol = 3, o = thin(l, tol); while (o.length > n && tol < 5000) o = thin(l, (tol *= 1.5)); return o; }
/** Tramos dibujables: las pausas cortan el trazo y lo que no se midió va aparte, en línea punteada. */
export function segments<T extends { cut?: true; gap?: true }>(pts: T[]): { solid: T[][]; dashed: T[][] } { const solid: T[][] = [], dashed: T[][] = []; let cur: T[] = []; pts.forEach((p, i) => { if (p.cut || p.gap) { if (cur.length > 1) solid.push(cur); cur = []; if (p.gap && i) dashed.push([pts[i - 1], p]); } cur.push(p); }); if (cur.length > 1) solid.push(cur); return { solid, dashed }; }

/** La ruta sin lo que queda a menos de `r` metros de la partida y de la llegada, para no mostrar dónde vive quien la comparte. null si casi todo queda cerca, como al dar vueltas a una cancha. */
export function veil(pts: Pt[], r = 200): Pt[] | null { if (pts.length < 2) return null; const a = pts[0], b = pts[pts.length - 1], o: Pt[] = []; let cut = true, m = 0; for (const p of pts) { if (meters(p, a) < r || meters(p, b) < r) { cut = true; continue; } if (!cut && !p.cut) m += meters(o[o.length - 1], p); o.push(cut ? { ...p, cut: true } : p); cut = false; } return o.length > 3 && m > b.d * 0.3 ? o : null; }

// ---- alturas ----
/** Perfil suave de alturas: promedia los metros vecinos para que el error del GPS y del relieve no sume subidas que no existen. */
export function smooth(pts: Pt[], reach = 45): number[] {
  const n = pts.length, h = pts.map(p => p.h), out = new Array<number>(n); let last = h.find(x => x != null) ?? 0; const v = h.map(x => (x == null ? last : (last = x))); let a = 0, b = 0;
  for (let i = 0; i < n; i++) { while (pts[i].d - pts[a].d > reach) a++; while (b < n - 1 && pts[b + 1].d - pts[i].d <= reach) b++; let s = 0, w = 0; for (let j = a; j <= b; j++) { const k = 1 - Math.abs(pts[j].d - pts[i].d) / (reach * 1.02), g = Math.max(0.02, k) * ((j > 0 ? Math.min(20, pts[j].d - pts[j - 1].d) : 5) + 0.5); s += v[j] * g; w += g; } out[i] = s / w; } return out;
}
/** Metros subidos y bajados. Solo cuentan los cambios de más de `min` metros: menos que eso es ruido. */
export function climb(h: number[], min = 4): { up: number; dn: number; hi: number; lo: number } { if (!h.length) return { up: 0, dn: 0, hi: 0, lo: 0 }; let up = 0, dn = 0, a = h[0], dir = 0, hi = h[0], lo = h[0], top = h[0]; for (const x of h) { hi = Math.max(hi, x); lo = Math.min(lo, x); if (dir >= 0) { if (x > top) { if (dir > 0 || x - a >= min) { dir = 1; top = x; } } else if (dir > 0 && top - x >= min) { up += top - a; a = top; dir = -1; top = x; } else if (!dir && a - x >= min) { dir = -1; top = x; } } else if (x < top) top = x; else if (x - top >= min) { dn += a - top; a = top; dir = 1; top = x; } if (!dir) { if (x > a + min) { dir = 1; top = x; } else if (x < a - min) { dir = -1; top = x; } } } if (dir > 0) up += top - a; else if (dir < 0) dn += a - top; return { up, dn, hi, lo }; }

// ---- parciales y marcas ----
/** En qué momento (ms desde el inicio, contando solo el tiempo en movimiento) se pasó por cada metro. */
function clockOf(pts: Pt[], sport: Sport): number[] { const st = TUNE[sport].still * 1000, vm = sport === 'correr' ? 1.2 : 0.5; let m = 0; return pts.map((p, i) => { if (i && !p.cut) { const q = pts[i - 1], dt = p.t - q.t; m += dt <= st ? dt : Math.min(dt, Math.max(((p.d - q.d) / vm) * 1000, 0)); } return m; }); }
/** Milisegundos en movimiento de una ruta que no se midió aquí. */
export const movingOf = (pts: Pt[], sport: Sport) => clockOf(pts, sport)[pts.length - 1] || 0;
/** Segundos de cada kilómetro completo y del pedazo final. */
export function splits(pts: Pt[], sport: Sport, len = 1000): { full: number[]; tail: { m: number; s: number } | null; up: number[] } {
  const c = clockOf(pts, sport), full: number[] = [], up: number[] = [], hs = pts.some(p => p.h != null) ? smooth(pts) : null; let t0 = 0, n = 1, i0 = 0; for (let i = 1; i < pts.length; i++) while (pts[i].d >= n * len) { const w = pts[i].d - pts[i - 1].d, u = w ? (n * len - pts[i - 1].d) / w : 1, t = c[i - 1] + (c[i] - c[i - 1]) * u; full.push(Math.round((t - t0) / 1000)); up.push(hs ? Math.round(climb(hs.slice(i0, i + 1)).up) : 0); i0 = i; t0 = t; n++; }
  const z = pts[pts.length - 1], m = z ? z.d - full.length * len : 0; return { full, up, tail: m > 40 ? { m, s: Math.round((c[c.length - 1] - t0) / 1000) } : null };
}
/** Mejor tiempo, en segundos de reloj, para recorrer `len` metros seguidos sin pausas ni tramos sin medir. */
export function best(pts: Pt[], len: number): number | null { let b = Infinity, j = 0, from = 0; for (let i = 0; i < pts.length; i++) { if (pts[i].cut || pts[i].gap) { from = i; j = Math.max(j, i); } while (j < i && j + 1 <= i && pts[i].d - pts[j + 1].d >= len) j++; if (j < from || pts[i].d - pts[j].d < len) continue; const w = pts[j + 1].d - pts[j].d, u = w ? (pts[i].d - len - pts[j].d) / w : 0, t = pts[j].t + (pts[j + 1].t - pts[j].t) * clamp(u, 0, 1); b = Math.min(b, (pts[i].t - t) / 1000); } return Number.isFinite(b) ? b : null; }
/** Punto (lugar, altura y hora) a `d` metros del inicio. */
export function at(pts: Pt[], d: number): Pt { let a = 0, b = pts.length - 1; if (d <= pts[0].d) return pts[0]; if (d >= pts[b].d) return pts[b]; while (b - a > 1) { const m = (a + b) >> 1; if (pts[m].d <= d) a = m; else b = m; } const p = pts[a], q = pts[b], u = q.d > p.d ? (d - p.d) / (q.d - p.d) : 0; return { t: p.t + (q.t - p.t) * u, lat: p.lat + (q.lat - p.lat) * u, lon: p.lon + (q.lon - p.lon) * u, d, ...(p.h != null && q.h != null ? { h: p.h + (q.h - p.h) * u } : {}) }; }
/** Segundos por kilómetro en los últimos `secs` segundos; null si casi no hay avance. */
export function paceNow(pts: Pt[], now: number, secs: number): number | null { const z = pts[pts.length - 1]; if (!z || now - z.t > secs * 1000) return null; let i = pts.length - 1; while (i > 0 && !pts[i].cut && now - pts[i - 1].t <= secs * 1000) i--; const m = z.d - pts[i].d, s = (z.t - pts[i].t) / 1000; return m > 12 && s > 4 ? (s / m) * 1000 : null; }

// ---- seguir una ruta ----
export interface Guide { pts: { lat: number; lon: number }[]; cum: number[]; total: number }
export function guide(l: { lat: number; lon: number }[]): Guide { const cum = [0]; for (let i = 1; i < l.length; i++) cum.push(cum[i - 1] + meters(l[i - 1], l[i])); return { pts: l, cum, total: cum[cum.length - 1] || 0 }; }
/** Dónde vas dentro de la ruta: metros avanzados, qué tan lejos estás de ella y hacia dónde queda. `near` = lo avanzado la vez anterior: evita saltar a otro tramo que pasa cerca, y en una ida y vuelta por el mismo sendero prefiere avanzar a devolverse. */
export function along(g: Guide, p: { lat: number; lon: number }, near?: number): { d: number; off: number; to: { lat: number; lon: number } } {
  const cos = Math.cos(p.lat * RAD), X = (q: { lon: number }) => (q.lon - p.lon) * RAD * R * cos, Y = (q: { lat: number }) => (q.lat - p.lat) * RAD * R; let b = { d: 0, off: Infinity, to: g.pts[0], s: Infinity };
  for (let i = 1; i < g.pts.length; i++) { const x = X(g.pts[i - 1]), y = Y(g.pts[i - 1]), dx = X(g.pts[i]) - x, dy = Y(g.pts[i]) - y, q = dx * dx + dy * dy, u = q ? clamp(-(x * dx + y * dy) / q, 0, 1) : 0, off = Math.hypot(x + u * dx, y + u * dy), d = g.cum[i - 1] + u * (g.cum[i] - g.cum[i - 1]), s = off + (near == null ? d * 1e-6 : d < near ? Math.min(400, near - d) * 0.3 : Math.min(400, d - near) * 0.1); if (s < b.s) b = { d, off, s, to: { lat: p.lat + (y + u * dy) / R / RAD, lon: p.lon + (x + u * dx) / (R * cos) / RAD } }; } return { d: b.d, off: b.off, to: b.to };
}

// ---- sol ----
/** Salida y puesta del sol ese día en ese lugar (con el horizonte plano). null si ese día no sale o no se pone. */
export function sun(t: number, lat: number, lon: number): { rise: number; set: number } | null {
  const D = 864e5, n = Math.round(t / D - 0.0009 + lon / 360 - 10957.5 + 0.0), J = n - lon / 360, M = (357.5291 + 0.98560028 * J) % 360, C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD), L = (M + C + 282.9372) % 360, tr = J + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * L * RAD), dec = Math.asin(Math.sin(L * RAD) * Math.sin(23.4397 * RAD)), w = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec)); if (Math.abs(w) > 1) return null; const h = Math.acos(w) / RAD / 360, ms = (j: number) => (j + 10957.5) * D; return { rise: ms(tr - h), set: ms(tr + h) };
}

// ---- resumen que queda en el historial ----
export interface Route { sport: Sport; /** metros */ m: number; /** segundos en movimiento */ mv: number; up?: number; dn?: number; hi?: number; lo?: number; /** trazo corto */ line?: string; /** segundos de cada kilómetro */ km?: number[]; /** mejores tiempos: [metros, segundos] */ top?: [number, number][]; /** metros en línea recta por falta de señal */ blind?: number; /** ruta que seguía */ guide?: string; /** de dónde salió */ src?: 'web' | 'app' | 'gpx' }
export const MARKS = [1000, 5000, 10000, 21097.5, 42195];
export function summary(pts: Pt[], sport: Sport, mv: number, more: Partial<Route> = {}): Route {
  const h = pts.some(p => p.h != null) ? climb(smooth(pts)) : null, z = pts[pts.length - 1], s = splits(pts, sport), top = MARKS.map(m => [m, best(pts, m)] as [number, number | null]).filter((x): x is [number, number] => x[1] != null).map(([m, t]): [number, number] => [m, Math.round(t)]); return { sport, m: Math.round(z?.d || 0), mv: Math.round(mv / 1000), ...(h ? { up: Math.round(h.up), dn: Math.round(h.dn), hi: Math.round(h.hi), lo: Math.round(h.lo) } : {}), ...(pts.length > 1 ? { line: line(sketch(pts)) } : {}), ...(s.full.length ? { km: s.full } : {}), ...(sport === 'correr' && top.length ? { top } : {}), ...more };
}
