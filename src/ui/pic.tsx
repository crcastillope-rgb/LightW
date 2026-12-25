/** Imágenes de los ejercicios y visor 3D. La foto y el 3D parten con la misma cámara: el cambio no se nota. */
import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import crops from '../assets/crops.json';
import type { Exercise } from '../core/exercises';
import { GROUPS } from '../core/exercises';
import { calm } from './motion';
import { cx, Icon } from './kit';
import { useLayer } from './nav';
import type { Guest } from '../engine/figure';

const BASE = new URL('.', import.meta.url).href;
export const asset = (p: string) => BASE + p;
export const picOf = (e: Exercise) => (e.pic ? asset(`img/ex/${e.pic}.webp`) : null);
const C = crops as unknown as Record<string, [number, number, number]>;

/** Miniatura: recorta la foto al cuerpo para que se entienda chica. `full` = encuadre completo. */
export function Pic({ e, full, class: c, tag }: { e: Exercise; full?: boolean; class?: string; tag?: string }) {
  const u = picOf(e); if (!u) return <span class={cx('pic', 'none', c)} data-pic={tag}><b>{(e.name.match(/\p{L}/gu) || ['?']).slice(0, 1).join('')}</b><small>{GROUPS[e.group] || ''}</small></span>;
  const k = C[e.pic!], z = full || !k ? undefined : { width: (100 / k[2]) * 100 + '%', height: (100 / k[2]) * 100 + '%', left: (-k[0] / k[2]) * 100 + '%', top: (-k[1] / k[2]) * 100 + '%' }; return <span class={cx('pic', full && 'full', c)} data-pic={tag}><img src={u} alt="" loading="lazy" decoding="async" draggable={false} style={z} /></span>;
}

// ---- visor 3D compartido: un solo contexto gráfico para toda la app ----
type Engine = typeof import('../engine/entry'); type View = ReturnType<Engine['createFigure']>;
let eng: Promise<Engine> | null = null, view: View | null = null, canvas: HTMLCanvasElement | null = null, busy = false; const failed = signal(false);
const load = () => (eng ||= import(/* @vite-ignore */ asset('engine.js')).catch(e => { eng = null; throw e; }) as Promise<Engine>);
/** Deja el motor listo antes de que haga falta. */
export const warm3D = () => { load().catch(() => {}); };
async function getView(): Promise<{ E: Engine; V: View; cv: HTMLCanvasElement }> {
  const E = await load(); if (view && canvas) return { E, V: view, cv: canvas }; canvas = document.createElement('canvas'); canvas.className = 'cv3'; canvas.setAttribute('aria-hidden', 'true');
  await new Promise<void>((ok, no) => { try { view = E.createFigure(canvas!, { base: BASE, maxDpr: 2, onReady: e => (e ? no(e) : ok()) }); } catch (e) { no(e); } }).catch(e => { view?.dispose(); view = null; canvas = null; throw e; });
  canvas.addEventListener('webglcontextlost', () => { view = null; canvas?.remove(); canvas = null; }); return { E, V: view!, cv: canvas };
}
/** Foto grande del maniquí, para las imágenes de compartir: abre un visor escondido, saca la foto y lo cierra. */
export async function renderFigure(e: Exercise, side: number[] | null, px: number): Promise<ImageBitmap> {
  const E = await load(), cv = document.createElement('canvas'); cv.style.cssText = `position:fixed;left:-9999px;top:0;width:${px}px;height:${px}px`; document.body.append(cv); let V: View | null = null;
  try { await new Promise<void>((ok, no) => { V = E.createFigure(cv, { base: BASE, maxDpr: 1, onReady: x => (x ? no(x) : ok()) }); }); const v = V! as View; v.load(side); v.set({ id: e.pic!, a: e.anim, roles: { m: e.main, m2: e.help, m3: e.hold } }); const ph = E.keyPhase(e.anim); for (let i = 0; i < 3; i++) v.draw(ph, 1); return await createImageBitmap(cv); } finally { (V as View | null)?.dispose(); cv.remove(); }
}
export interface FigureState { cue: string; phase: number; live: boolean }
export interface FigureControl { play: boolean; speed: number; /** 0–1 mientras se arrastra la barra */ scrub: number | null; /** juegos: discos por lado e inclinación de la barra */ load?: number[] | null; tilt?: number; /** otro cuerpo en vez del maniquí: la skin en los juegos */ guest?: () => Promise<Guest | null> }
/** Fichas abiertas una sobre otra: el lienzo lo usa la de más arriba y vuelve a la anterior al cerrarla. */
const stack: { on: (wait?: number) => void; off: () => void }[] = [];
export function Figure({ e, control, onState, roles }: { e: Exercise; control: { current: FigureControl }; onState?: (s: FigureState) => void; roles?: { m: string[]; m2: string[]; m3: string[] } }) {
  const box = useRef<HTMLDivElement>(null), [live, setLive] = useState(false), u = picOf(e), layer = useLayer();
  useEffect(() => {
    if (!e.anim || failed.value) return; let run = 0, raf = 0, wait = 0, own: HTMLCanvasElement | null = null, seen = true; const io = new IntersectionObserver(l => (seen = l[0].isIntersecting)); io.observe(box.current!);
    const off = () => { run++; clearTimeout(wait); cancelAnimationFrame(raf); if (own?.parentElement === box.current) own!.remove(); own = null; setLive(false); };
    const go = (id: number) => { if (id !== run) return; if (busy) { wait = window.setTimeout(() => go(id), 120); return; } busy = true; getView().then(({ E, V, cv }) => {
      if (id !== run) return; own = cv; box.current!.append(cv); let had = control.current.load; V.guest(null); V.load(had ?? null); V.tilt(0); control.current.guest?.().then(g => { if (id === run && g) V.guest(g); }).catch(() => {}); V.set({ id: e.pic!, a: e.anim, roles: roles || { m: e.main, m2: e.help, m3: e.hold } }); let ph = E.keyPhase(e.anim), last = 0; const T = E.timeline(e.anim).T; V.draw(ph, 0.03); requestAnimationFrame(() => { if (id === run) setLive(true); });
      const loop = (t: number) => { if (id !== run || layer?.closing.value) return; raf = requestAnimationFrame(loop); if (!seen || document.hidden) { last = t; return; } if (last && t - last < 14) return; const dt = Math.min(0.06, (t - (last || t)) / 1000), c = control.current; last = t; if (c.scrub != null) ph = c.scrub; else if (c.play && !calm()) ph = (ph + (dt * c.speed) / T) % 1; if (c.load !== had) V.load((had = c.load) ?? null); V.tilt(c.tilt || 0); V.draw(ph, dt); onState?.({ cue: E.cueAt(e.anim, ph) || '', phase: ph, live: true }); }; raf = requestAnimationFrame(loop);
    }).catch(err => { console.error('visor 3D', err); failed.value = true; }).finally(() => (busy = false)); };
    // parte cuando ya terminó la transición de la página, para no trabarla
    const me = { off, on: (ms = 60) => { const id = ++run; wait = window.setTimeout(() => go(id), calm() ? 0 : ms); } }; stack[stack.length - 1]?.off(); stack.push(me); me.on(420);
    return () => { const top = stack[stack.length - 1] === me; stack.splice(stack.indexOf(me), 1); off(); io.disconnect(); if (top) stack[stack.length - 1]?.on(); };
  }, [e.id]);
  const spin = () => view?.reset();
  return <div class={cx('fig', live && 'live')} ref={box} onDblClick={spin}>{u ? <img src={u} alt={`${e.name}: posición del ejercicio`} draggable={false} data-pic="hero" /> : <span class="pic none"><b>{e.name.slice(0, 1)}</b></span>}{live && <button type="button" class="ib fig-r" aria-label="Volver a la vista inicial" onClick={spin}><Icon n="spin" s={21} /></button>}</div>;
}
