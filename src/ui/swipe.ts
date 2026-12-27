/**
 * Pasar de pestaña con el dedo: la de al lado entra pegada a la actual, el marcador de abajo la sigue y al soltar termina el viaje con la velocidad que traía.
 * `touch-action: pan-y` (base.css) le deja al navegador solo el movimiento vertical: los oyentes no lo frenan. Se usan eventos de puntero porque siguen
 * llegando aunque la pantalla donde partió el dedo se desmonte, como pasa al deslizar dos veces seguidas.
 */
import { useEffect } from 'preact/hooks';
import { buzz, calm, play, spring } from './motion';
import { goTab, layers, peek, tab, TABS } from './nav';

/** ¿Ahí hay algo que se mueve de lado por su cuenta (chips, gráficos, deslizadores)? */
function sideways(t: Element | null, stop: Element): boolean {
  if (!t || t.closest('[data-nodrag], input, textarea, .chart')) return true;
  for (let e: Element | null = t; e && e !== stop; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true; return false;
}
export function useTabSwipe(r: { current: HTMLElement | null }) {
  useEffect(() => {
    const el = r.current!; let id = -1, x0 = 0, y0 = 0, on = false, may = false, x = 0, i = 0, W = 1, last = 0, lt = 0, v = 0, lit = -1, end: (() => void) | null = null;
    const bar = () => document.querySelector<HTMLElement>('.tabs');
    /** Se ilumina el nombre que el marcador tiene más cerca, sin esperar a que termine el viaje. */
    const light = (n: number) => { if (n === lit) return; lit = n; const b = bar(); b?.classList.toggle('lit', n >= 0); b?.querySelectorAll('button').forEach((e, k) => e.classList.toggle('near', k === n)); };
    const put = () => { el.style.transform = `translate3d(${x}px, 0, 0)`; bar()?.style.setProperty('--i', String(i - x / W)); light(Math.round(i - x / W)); };
    const start = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return; if (!e.isPrimary) { up(); may = false; return; } end?.(); id = e.pointerId; may = !layers.peek().length && e.clientX > 20 && e.clientX < innerWidth - 20; on = false; x0 = last = e.clientX; y0 = e.clientY; lt = e.timeStamp; v = x = 0; i = TABS.indexOf(tab.peek()); W = el.clientWidth || 1;
    };
    const move = (e: PointerEvent) => {
      if (!may || e.pointerId !== id) return; let dx = e.clientX - x0; const dy = e.clientY - y0;
      if (!on) {
        if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx) * 0.8) { may = false; return; } if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.6) return; if (sideways(document.elementFromPoint(x0, y0), el)) { may = false; return; }
        on = true; x0 += Math.sign(dx) * 12; dx = e.clientX - x0; el.classList.add('swiping'); bar()?.classList.add('swiping');
      }
      const d = dx < 0 ? 1 : -1, t = TABS[i + d]; if (t ? peek.peek()?.t !== t : peek.peek()) peek.value = t ? { t, d } : null;
      const w = Math.max(1, e.timeStamp - lt); v = v * 0.4 + ((e.clientX - last) / w) * 0.6; last = e.clientX; lt = e.timeStamp; x = t ? dx : dx * 0.22; put();
    };
    const up = (e?: PointerEvent) => {
      if (!on || (e && e.pointerId !== id)) return; on = may = false; if (e && e.timeStamp - lt > 90) v = 0; // se detuvo antes de soltar
      const k = peek.peek(), s = k ? -k.d : 0, go = !!k && x * s > 0 && (v * s > 0.35 || (Math.abs(x) > W * 0.36 && v * s > -0.2)), to = go ? s * W : 0, far = Math.abs(to - x) || 1, b = bar(); b?.classList.remove('swiping'); b?.style.setProperty('--i', String(go ? i + k!.d : i)); light(go ? i + k!.d : i); if (go) buzz('tap');
      const a = play(el, { transform: [`translate3d(${x}px, 0, 0)`, `translate3d(${to}px, 0, 0)`] }, calm() ? 1 : spring(420, 41, Math.max(-8, Math.min(14, (v * Math.sign(to - x || 1) * 1000) / far)))); let did = false;
      end = () => { if (did) return; did = true; end = null; a?.cancel(); el.classList.remove('swiping'); el.style.transform = ''; if (go) goTab(k!.t, true); peek.value = null; light(-1); }; if (a) a.finished.then(() => end?.()).catch(() => {}); else end();
    };
    const on_: [string, (e: any) => void][] = [['pointerdown', start], ['pointermove', move], ['pointerup', up], ['pointercancel', up]]; for (const [n, f] of on_) el.addEventListener(n, f, { passive: true }); return () => { for (const [n, f] of on_) el.removeEventListener(n, f); };
  }, []);
}
