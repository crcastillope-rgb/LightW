/** Piezas que usan todas las plantillas: medidas, cifra gigante, datos en columnas, encabezado y etiquetas. */
import type { Pt } from '../ruta/calc';
import type { Card, Hero } from './cards';
import { box, brand, type C, CORAL, cut, fitText, font, INK, PAPER, W } from './draw';

export type Fmt = 'story' | 'post' | 'square' | 'sticker';
export interface Opts { tpl: string; fmt: Fmt; hero: Hero; img: ImageBitmap | null; /** fotos de llegada y salida */ pair?: [ImageBitmap, ImageBitmap] | null; /** camino de una ruta, con su mapa y su relieve */ way?: Way | null }
export type Pic = CanvasImageSource & { width: number; height: number };
/** Lo que necesita una imagen de ruta. `grid` = alturas de verdad alrededor del camino, en una grilla que cubre la imagen. */
export interface Way { pts: Pt[]; map?: ImageBitmap | null; grid?: { nx: number; ny: number; v: Float32Array } | null }
export interface X { c: C; H: number; top: number; bot: number; f: Exclude<Fmt, 'sticker'>; d: Card; h: Hero; img: ImageBitmap | null; pair?: [ImageBitmap, ImageBitmap] | null; fig: Pic | null; way?: Way | null; k: number }
export const HS = { story: 1920, post: 1350, square: 1080 }, SAFE = { story: [220, 270], post: [66, 66], square: [58, 58] }, P = 72, BW = W - P * 2, SOFT = '#cdbdf0';

/** Cifra enorme con su unidad chica al costado. Devuelve la línea base. */
export function giant(c: C, h: Hero, x: number, y: number, max: number, top: number, fill: string, align: 'left' | 'center' = 'center', stroke = 0) {
  const u = h.u.length <= 3 ? h.u : ''; let px = top; for (; px > 60; px -= 4) { font(c, 900, px, true); const w = c.measureText(h.v).width; if (w + (u ? px * 0.1 + px * 0.24 * u.length * 0.72 : 0) <= max) break; } font(c, 900, px, true); const w = c.measureText(h.v).width, ux = px * 0.24; let uw = 0; if (u) { font(c, 900, ux, true); uw = c.measureText(u).width + px * 0.05; }
  const x0 = align === 'left' ? x : x - w / 2 - (u && w + uw * 2 > max ? uw / 2 : 0), base = y + px * 0.73; c.textAlign = 'left'; c.lineJoin = 'round'; const put = (t: string, a: number, b: number, s: number) => { font(c, 900, s, true); if (stroke) { c.lineWidth = stroke; c.strokeStyle = INK; c.strokeText(t, a, b); } c.fillStyle = fill; c.fillText(t, a, b); }; put(h.v, x0, base, px); if (u) put(u, x0 + w + px * 0.03, base, ux); return { base, px, w, uw: u ? uw : 0 };
}
/** «barra × 7» no se corta en dos líneas. */
export const glue = (t: string) => t.replace(/ × /g, '\u00a0×\u00a0'), capOf = (h: Hero) => glue(h.u.length > 3 && !h.cap.startsWith(h.u) && !/semana|días|Entrenos/.test(h.cap) ? `${h.u} ${h.cap}` : h.cap);
/** Hasta tres datos en columnas, con el mismo aire entre ellas aunque una cifra sea más larga. */
export function stats(c: C, l: [string, string][], x: number, y: number, w: number, ink: string, soft: string, k = 1) {
  const q = l.slice(0, 3); for (let px = 60 * k; ; px -= 2) { const ps = Math.max(24, px * 0.55), ws = q.map(([a, b]) => { font(c, 880, px, true); const m = c.measureText(a).width; font(c, 600, ps); return Math.max(m, c.measureText(b).width); }), sum = ws.reduce((a, b) => a + b, 0), gap = q.length > 1 ? Math.min(96 * k, (w - sum) / (q.length - 1)) : 0; if ((q.length > 1 ? gap < 34 : sum > w) && px > 26) continue; let xx = x; c.textAlign = 'left'; q.forEach(([a, b], i) => { font(c, 880, px, true); c.fillStyle = ink; c.fillText(a, xx, y + 50 * k); font(c, 600, ps); c.fillStyle = soft; c.fillText(b, xx, y + 94 * k); xx += ws[i] + gap; }); break; } return y + 110 * k;
}
/** Un pie de cifra: en una línea si se lee bien; si no, en dos más chicas. */
export const lead = (c: C, t: string, max: number, big: number, small: number) => { const a = fitText(c, t, max, big, 1, 900, small); return a.ok ? a : fitText(c, t, max, small * 1.06, 2, 900, small * 0.7); };
export function top(x: X, a = PAPER, b = CORAL, soft = SOFT) { brand(x.c, P, x.top + 44, 56, a, b); font(x.c, 620, 36); x.c.textAlign = 'right'; x.c.fillStyle = soft; x.c.fillText(cut(x.c, x.d.date, 560), W - P, x.top + 40); }
/** Etiqueta de sticker, con borde para que se lea sobre cualquier foto. Devuelve dónde termina. */
export const tag = (c: C, t: string, x: number, y: number, px: number, bg: string, ink: string, max = W - 48) => { t = glue(t); font(c, 860, px, true); while (px > 34 && c.measureText(t).width > max - px) font(c, 860, (px -= 2), true); const s = cut(c, t, max - px), w = c.measureText(s).width + px * 0.9; c.fillStyle = INK; box(c, x - 7, y - 7, w + 14, px * 1.5 + 14, px * 0.42 + 7); c.fill(); c.fillStyle = bg; box(c, x, y, w, px * 1.5, px * 0.42); c.fill(); c.fillStyle = ink; c.textAlign = 'left'; c.fillText(s, x + px * 0.45, y + px * 1.09); return y + px * 1.5 + 4; };
