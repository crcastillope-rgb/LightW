/** El personaje en 3D fuera de los juegos: el vestidor y el podio. Dibuja solo cuando se ve, nadie lo tapa y la pestaña no se está moviendo con el dedo. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { encode, type Skin, type Slot } from '../core/skins';
import type { Taller } from '../arena/taller';
import { cx } from '../ui/kit';
import { calm } from '../ui/motion';
import { layers, peek, useLayer } from '../ui/nav';
import { loadBody } from './arena';

export interface SceneRef { party: (i?: number) => void }
/** Armar el 3D ocupa al teléfono un momento: se espera a que la pantalla termine de llegar, con el dedo o sola. */
const arrived = () => new Promise<void>(ok => { const go = () => setTimeout(ok, 260); if (!peek.peek()) return void go(); const un = peek.subscribe(v => { if (!v) { go(); setTimeout(() => un(), 0); } }); });
export function Scene({ mode = 'vestidor', skins, focus = 'todo', api, class: c, children }: { mode?: 'vestidor' | 'podio'; skins: Skin[]; focus?: Slot | 'todo'; api?: { current: SceneRef | null }; class?: string; children?: any }) {
  const cv = useRef<HTMLCanvasElement>(null), T = useRef<Taller | null>(null), [st, setSt] = useState<'' | 'on' | 'bad'>(''), layer = useLayer(), P = useRef({ skins, focus }); P.current = { skins, focus };
  useEffect(() => {
    let dead = false, raf = 0, last = 0, seen = true; const el = cv.current!, io = new IntersectionObserver(l => (seen = l[0].isIntersecting)); io.observe(el); const mine = layer ? layer.id : -1, top = () => { const l = layers.value.filter(x => x.kind !== 'ghost' && !x.closing.value); return (l.length ? l[l.length - 1].id : -1) === mine; };
    arrived().then(() => (dead ? new Promise<never>(() => {}) : loadBody())).then(({ M, A }) => {
      if (dead) return; const t = (T.current = new M.Taller(el, A, mode)); t.show(P.current.skins); t.focus(P.current.focus); if (api) api.current = { party: i => t.party(i) }; (window as any).__taller = t; setSt('on');
      const loop = (n: number) => { if (dead) return; raf = requestAnimationFrame(loop); const raw = (n - (last || n)) / 1000; last = n; if (!raw || document.hidden || !seen || peek.peek() || (!top() && t.st.canvas.width > 1 && (loop as any).once)) return; (loop as any).once = true; const dt = Math.min(0.05, raw); t.step(calm() ? dt * 0.25 : dt); t.draw(dt); if (raw < 0.2) t.st.pace(raw); }; raf = requestAnimationFrame(loop);
    }).catch(e => { console.error('vestidor', e); if (!dead) setSt('bad'); });
    let x0: number | null = null; const down = (e: PointerEvent) => { x0 = e.clientX; try { el.setPointerCapture(e.pointerId); } catch { /* ya se soltó */ } }, move = (e: PointerEvent) => { if (x0 == null) return; T.current?.drag(e.clientX - x0); x0 = e.clientX; }, up = () => { x0 = null; }; if (mode === 'vestidor') { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
    return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); T.current?.dispose(); T.current = null; if (api) api.current = null; };
  }, [mode]);
  const id = skins.map(encode).join(); useEffect(() => { T.current?.show(skins); }, [id]); useEffect(() => { T.current?.focus(focus); }, [focus]);
  return <div class={cx('esc', st === 'on' && 'on', c)}><canvas ref={cv} aria-hidden="true" />{st !== 'on' && <p class="esc-w">{st === 'bad' ? 'Este teléfono no pudo abrir el 3D.' : 'Preparando a tu personaje'}</p>}{children}</div>;
}
