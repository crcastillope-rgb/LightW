/** Mapa muscular: el maniquí de frente y de espalda, con cada músculo pintado según lo que se quiera mostrar. */
import { useEffect, useRef } from 'preact/hooks';
import map from '../assets/bodymap.json';
import { zoneOf } from '../core/exercises';
import { asset } from './pic';
import { cx } from './kit';

const M = map as unknown as { w: number; h: number; front: Record<string, string>; back: Record<string, string> };
export type Side = 'front' | 'back';
const paths: Record<Side, [string, Path2D][]> = { front: [], back: [] }, imgs: Partial<Record<Side, Promise<HTMLImageElement>>> = {};
const pathsOf = (s: Side) => { if (!paths[s].length) for (const [k, d] of Object.entries(M[s])) paths[s].push([k, new Path2D(d)]); return paths[s]; };
const image = (s: Side) => (imgs[s] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = asset(`img/body-${s}.webp`); }));
export const ratio = M.w / M.h;
export type Paint = (muscle: string, zone: string) => string | null;

/** El cuerpo base tira a violeta: se corrige el tinte para que el color pintado se vea igual al del resto de la app. */
const fixed = new Map<string, string>(), tint = (c: string) => { let f = fixed.get(c); if (!f) { const n = parseInt(c.slice(1), 16), v = (x: number, k: number) => Math.min(255, Math.round(x / k)); f = `rgb(${v(n >> 16, 1)},${v((n >> 8) & 255, 0.86)},${v(n & 255, 1.24)})`; fixed.set(c, f); } return f; };
/** Dibuja un cuerpo en cualquier lienzo (también en la imagen para compartir). */
export async function drawBody(c: CanvasRenderingContext2D, side: Side, x: number, y: number, h: number, paint: Paint) {
  const i = await image(side), k = h / M.h; c.save(); c.translate(x, y); c.scale(k, k); c.drawImage(i, 0, 0, M.w, M.h); c.globalCompositeOperation = 'overlay'; for (const [m, p] of pathsOf(side)) { const f = paint(m, zoneOf(m)); if (f) { c.fillStyle = tint(f); c.fill(p); } } c.restore();
}
/** Escala de series por semana: mientras más series, más encendido. */
export const HEAT = ['', '#5d3550', '#a83f57', '#ff5364', '#ff8f7a'];
export const heat = (n: number) => (n <= 0 ? null : n < 6 ? HEAT[1] : n < 10 ? HEAT[2] : n <= 20 ? HEAT[3] : HEAT[4]);

export function BodyMap({ paint, sig, sides = ['front', 'back'], onPick, class: c, label }: { paint: Paint; /** cambia cuando hay que volver a pintar */ sig: string; sides?: Side[]; onPick?: (zone: string) => void; class?: string; label: string }) {
  const r = useRef<HTMLCanvasElement>(null), W = M.w * sides.length;
  useEffect(() => { const cv = r.current!; let off = false; const draw = async () => { const w = cv.clientWidth; if (!w) return; const d = Math.min(3, devicePixelRatio || 1), t = document.createElement('canvas'); t.width = Math.round(w * d); t.height = Math.round((w * d) / (W / M.h)); const x = t.getContext('2d')!, h = t.height; for (const [i, s] of sides.entries()) await drawBody(x, s, i * h * ratio, 0, h, paint); if (off) return; cv.width = t.width; cv.height = t.height; cv.getContext('2d')!.drawImage(t, 0, 0); cv.classList.add('on'); }; draw().catch(() => {}); const ro = new ResizeObserver(() => { if (Math.abs(cv.width - cv.clientWidth * Math.min(3, devicePixelRatio || 1)) > 3) draw().catch(() => {}); }); ro.observe(cv); return () => { off = true; ro.disconnect(); }; }, [sig]);
  const hit = (e: MouseEvent) => { if (!onPick) return; const b = r.current!.getBoundingClientRect(), k = M.h / b.height, X = (e.clientX - b.left) * k, Y = (e.clientY - b.top) * k, i = Math.min(sides.length - 1, Math.floor(X / M.w)), x = document.createElement('canvas').getContext('2d')!; x.lineWidth = 34; let near: string | null = null; for (const [m, p] of pathsOf(sides[i])) { if (x.isPointInPath(p, X - i * M.w, Y)) { onPick(zoneOf(m)); return; } if (!near && x.isPointInStroke(p, X - i * M.w, Y)) near = zoneOf(m); } 
    // el cuello es chico: tocar la cabeza también lo elige
    if (!near && Y < 175 && Math.abs(X - (i + 0.5) * M.w) < 62) near = 'cuello'; if (near) onPick(near); };
  return <canvas ref={r} class={cx('bmap', c, onPick && 'tap')} style={{ aspectRatio: `${W} / ${M.h}` }} role="img" aria-label={label} onClick={hit} />;
}
