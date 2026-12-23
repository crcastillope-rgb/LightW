/** Mantener apretado y soltar, con el dedo en cualquier parte de la zona de juego o con la barra espaciadora. */
import { useEffect, useRef } from 'preact/hooks';

export function useHold(on: boolean, change: (down: boolean) => void) {
  const zone = useRef<HTMLDivElement>(null), down = useRef(false), cb = useRef(change); cb.current = change;
  useEffect(() => {
    const el = zone.current!; let id: number | null = null; const set = (v: boolean) => { if (down.current !== v) { down.current = v; cb.current(v); } };
    if (!on) { set(false); return; }
    const a = (e: PointerEvent) => { if (id != null || e.button > 0) return; id = e.pointerId; try { el.setPointerCapture(id); } catch { /* ya se soltó */ } set(true); }, z = (e: PointerEvent) => { if (e.pointerId !== id) return; id = null; set(false); };
    const ka = (e: KeyboardEvent) => { if (e.code !== 'Space' || (e.target as HTMLElement).closest?.('button')) return; e.preventDefault(); set(true); }, kz = (e: KeyboardEvent) => { if (e.code === 'Space') set(false); }, no = (e: Event) => e.preventDefault(), off = () => { id = null; set(false); };
    el.addEventListener('pointerdown', a); el.addEventListener('pointerup', z); el.addEventListener('pointercancel', z); el.addEventListener('contextmenu', no); addEventListener('keydown', ka); addEventListener('keyup', kz); addEventListener('blur', off);
    return () => { el.removeEventListener('pointerdown', a); el.removeEventListener('pointerup', z); el.removeEventListener('pointercancel', z); el.removeEventListener('contextmenu', no); removeEventListener('keydown', ka); removeEventListener('keyup', kz); removeEventListener('blur', off); set(false); };
  }, [on]);
  return { zone, down };
}
/** Un cuadro por refresco de pantalla, con el tiempo en segundos. Se detiene solo al salir. */
export function useFrame(fn: (t: number, dt: number) => void, deps: unknown[]) {
  const f = useRef(fn); f.current = fn;
  useEffect(() => { let raf = 0, last = 0; const t0 = performance.now(), loop = (n: number) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.3, (n - (last || n)) / 1000); last = n; f.current(Math.max(0, n - t0) / 1000, dt); }; raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf); }, deps);
}
