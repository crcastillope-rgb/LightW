/** Herramientas para dibujar las imágenes de compartir. Todo se mide en un lienzo de 1080 de ancho. */
import type { Exercise } from '../core/exercises';
import { asset, picOf, renderFigure } from '../ui/pic';

export type C = CanvasRenderingContext2D; export const W = 1080;
export const PAPER = '#f6effc', INK = '#1a0a16', NIGHT = '#160c1f', CORAL = '#ff5364', GOLD = '#ffc83d', LILA = '#8f6bff', PALE = '#b7a1ff', MID = '#6a47e6';
export const font = (c: C, w: number, px: number, wide = false) => { c.font = `${w} ${wide ? 'expanded ' : ''}${Math.round(px)}px Archivo, system-ui, sans-serif`; try { (c as any).letterSpacing = wide ? `${(-px * 0.028).toFixed(1)}px` : '0px'; } catch { /* sin ajuste */ } };
export const fonts = () => Promise.all(['900 expanded 90px Archivo', '500 36px Archivo', '700 40px Archivo'].map(f => document.fonts?.load(f).catch(() => {})));
export const cut = (c: C, t: string, max: number) => { if (c.measureText(t).width <= max) return t; while (t.length > 1 && c.measureText(t + '…').width > max) t = t.slice(0, -1); return t.trimEnd() + '…'; };
export function wrap(c: C, t: string, max: number): string[] { const o: string[] = []; let l = ''; for (const w of t.split(/[ \n]+/)) { const n = l ? l + ' ' + w : w; if (!l || c.measureText(n).width <= max) l = n; else { o.push(l); l = w; } } if (l) o.push(l); return o; }
/** Texto lo más grande posible dentro de un ancho y una cantidad de líneas. */
export function fitText(c: C, t: string, max: number, top: number, rows: number, weight = 900, min = 40) { for (let px = top; px > min; px -= 3) { font(c, weight, px, true); const l = wrap(c, t, max); if (l.length <= rows && l.every(x => c.measureText(x).width <= max)) return { px, l, ok: true }; } font(c, weight, min, true); return { px: min, l: wrap(c, t, max).slice(0, rows).map(x => cut(c, x, max)), ok: false }; }
/** Escribe un bloque de líneas y devuelve dónde termina. */
export function block(c: C, f: { px: number; l: string[] }, x: number, y: number, fill: string, align: CanvasTextAlign = 'left', weight = 900, lh = 0.98) { font(c, weight, f.px, true); c.textAlign = align; c.fillStyle = fill; f.l.forEach((t, i) => c.fillText(t, x, y + f.px * 0.78 + i * f.px * lh)); return y + f.px * (0.78 + (f.l.length - 1) * lh) + f.px * 0.2; }
export const box = (c: C, x: number, y: number, w: number, h: number, r: number | number[]) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
export function brand(c: C, x: number, y: number, px: number, a = PAPER, b = CORAL, align: 'left' | 'center' | 'right' = 'left') { font(c, 900, px, true); const w1 = c.measureText('Light').width, w2 = c.measureText('W').width, x0 = align === 'left' ? x : align === 'right' ? x - w1 - w2 : x - (w1 + w2) / 2; c.textAlign = 'left'; c.fillStyle = a; c.fillText('Light', x0, y); c.fillStyle = b; c.fillText('W', x0 + w1, y); }
export const linear = (c: C, x0: number, y0: number, x1: number, y1: number, s: [number, string][]) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [k, v] of s) g.addColorStop(k, v); return g; };

/** El sol de los juegos: coral, o dorado si es un récord. */
export function sun(c: C, x: number, y: number, r: number, gold = false) { for (const [k, a] of [[2.02, 0.1], [1.68, 0.13], [1.34, 0.2]]) { c.globalAlpha = a; c.fillStyle = gold ? '#ffb62e' : CORAL; c.beginPath(); c.arc(x, y, r * k, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = linear(c, 0, y - r, 0, y + r, gold ? [[0, '#ffeab0'], [0.85, '#ffb21f']] : [[0, '#ffb1a6'], [0.85, '#ff5263']]); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
export function night(c: C, hz: number) { c.fillStyle = linear(c, 0, 0, 0, hz, [[0, '#150b28'], [0.52, '#3b2090'], [1, '#8a3fae']]); c.fillRect(0, 0, W, hz + 2); }
/** Público y plataforma. */
export function stage(c: C, y: number, H: number) { const row = (dx: number, k: number, col: string, dy: number) => { c.fillStyle = col; for (let x = dx - 90; x < W + 90; x += 90) { c.beginPath(); c.arc(x, y - 92 * k + dy, 25 * k, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y + 12 + dy, 42 * k, 72 * k, 0, 0, 7); c.fill(); } }; row(45, 1.04, '#351c6c', -26); row(0, 1.1, '#24134d', 0); c.fillStyle = linear(c, 0, y, 0, H, [[0, '#4a2a9c'], [0.46, '#2b1652'], [1, '#1d1036']]); c.fillRect(0, y, W, H - y); c.fillStyle = LILA; c.fillRect(0, y, W, 11); }
/** Disco de pesas visto de frente. */
export function plate(c: C, x: number, y: number, r: number, base: string, dark: string, light: string, hub = true) {
  c.fillStyle = dark; c.beginPath(); c.arc(x, y + r * 0.022, r, 0, 7); c.fill(); c.fillStyle = base; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); const ring = (k: number, w: number, col: string, a = 1) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = r * w; c.beginPath(); c.arc(x, y, r * k, 0, 7); c.stroke(); c.globalAlpha = 1; }; ring(0.955, 0.022, light, 0.75); ring(0.8, 0.014, dark, 0.9); ring(0.786, 0.01, light, 0.5); if (hub) { c.fillStyle = dark; c.beginPath(); c.arc(x, y, r * 0.15, 0, 7); c.fill(); c.fillStyle = '#d9cfe6'; c.beginPath(); c.arc(x, y, r * 0.115, 0, 7); c.fill(); c.fillStyle = '#2a1938'; c.beginPath(); c.arc(x, y, r * 0.07, 0, 7); c.fill(); }
}
/** Escribe sobre un círculo. `at` = ángulo del centro del texto; por abajo se lee derecho. */
export function arc(c: C, t: string, x: number, y: number, r: number, at: number, bottom = false) { const w = [...t].map(ch => c.measureText(ch).width), tot = w.reduce((a, b) => a + b, 0) / r; let a = bottom ? at + tot / 2 : at - tot / 2; c.textAlign = 'center'; [...t].forEach((ch, i) => { const h = w[i] / r / 2; a += bottom ? -h : h; c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); c.rotate(a + (bottom ? -Math.PI / 2 : Math.PI / 2)); c.fillText(ch, 0, 0); c.restore(); a += bottom ? -h : h; }); return tot; }
/** Barra cargada con tus discos reales, de canto. */
export const plateSize = (kg: number) => (kg >= 25 ? [1, 50, LILA] : kg >= 20 ? [1, 44, MID] : kg >= 15 ? [0.86, 40, PALE] : kg >= 10 ? [0.72, 34, LILA] : kg >= 5 ? [0.54, 28, MID] : [0.4, 22, PALE]) as [number, number, string];
export function barbell(c: C, side: number[], x: number, y: number, w: number, h: number, steel = '#cfc3dd', line = '') {
  const tot = side.reduce((a, p) => a + plateSize(p)[1] + 5, 0), sl = Math.max(110, tot + 60), mid = w - sl * 2, k = mid < w * 0.28 ? (w * 0.72) / (sl * 2) : 1, S = sl * k; c.fillStyle = steel; box(c, x, y - 7, w, 14, 7); c.fill(); for (const s of [-1, 1]) { const x0 = x + w / 2 + (s * (w - S * 2)) / 2; box(c, s > 0 ? x0 : x0 - S, y - 13, S, 26, 9); c.fill(); c.fillStyle = '#9d8fb0'; box(c, s > 0 ? x0 - 5 : x0 - 13, y - 24, 18, 48, 6); c.fill(); let o = 14 * k; for (const p of side) { const [q, t, col] = plateSize(p), pw = t * k; c.fillStyle = col; box(c, s > 0 ? x0 + o : x0 - o - pw, y - (h * q) / 2, pw, h * q, 11 * k); c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 5; c.stroke(); } o += pw + 5 * k; } c.fillStyle = steel; }
}
export function cover(c: C, m: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number, top = 0.5) { const k = Math.max(w / m.width, h / m.height); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(m, x + (w - m.width * k) / 2, y + (h - m.height * k) * top, m.width * k, m.height * k); c.restore(); }

// ---- maniquí ----
const pics = new Map<string, Promise<HTMLImageElement | null>>(), hd = new Map<string, ImageBitmap>();
const small = (e: Exercise) => { const u = picOf(e); if (!u) return Promise.resolve(null); let p = pics.get(u); if (!p) { p = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; }); pics.set(u, p); } return p; };
const key = (e: Exercise, side: number[] | null) => e.pic + '|' + (side || []).join();
/** Foto del maniquí: primero la de la app, que es inmediata; en grande cuando el 3D ya la tenga. */
export const figureOf = async (e: Exercise | null, side: number[] | null): Promise<ImageBitmap | HTMLImageElement | null> => (e ? hd.get(key(e, side)) || small(e) : null);
/** Hace la foto grande con los discos de verdad puestos en la barra. Devuelve si hay una nueva. */
export async function sharpen(e: Exercise | null, side: number[] | null): Promise<boolean> { if (!e?.anim || hd.has(key(e, side))) return false; const b = await renderFigure(e, side, 1100).catch(() => null); if (!b) return false; hd.set(key(e, side), b); return true; }
export { asset };
