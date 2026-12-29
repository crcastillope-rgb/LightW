/** Navegación: pestañas y capas (páginas y hojas) apiladas. El botón atrás del teléfono cierra lo de arriba, nunca la app de golpe. */
import { signal, computed } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { createContext } from 'preact';
import { useContext, useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { buzz, calm, expand, fly, originOf, play, S, settle, shrink, slideIn, slideOut, type Origin } from './motion';

export type Tab = 'hoy' | 'rutinas' | 'gente' | 'progreso' | 'ejercicios';
/** La comunidad se suma al partir, solo si hay servidor. */
export const TABS: Tab[] = ['hoy', 'rutinas', 'gente', 'progreso', 'ejercicios'];
export const tab = signal<Tab>('hoy'), tabDir = signal(0);
/** La pestaña de al lado, mientras el dedo la trae (ui/swipe.ts). */
export const peek = signal<{ t: Tab; d: number } | null>(null);
type Kind = 'page' | 'sheet' | 'ghost';
export interface Layer { id: number; kind: Kind; key?: string; body: () => ComponentChildren; origin: Origin | null; closing: { value: boolean }; from?: { y: number; s: number }; onClose?: () => void; cls?: string; label?: string; /** se puede cerrar arrastrando */ drag: boolean }
export const layers = signal<Layer[]>([]);
export const topLayer = computed(() => layers.value[layers.value.length - 1]);
let seq = 1, muted = 0;

const st = () => ({ lw: 1, n: layers.peek().filter(l => !l.closing.value).length, tab: tab.peek() });
const push = () => { try { history.pushState(st(), ''); } catch { /* sin historial: se cierra directo */ } }, replace = () => { try { history.replaceState(st(), ''); } catch { /* igual */ } };

export interface OpenOptions { from?: Element | null; key?: string; onClose?: () => void; cls?: string; label?: string; drag?: boolean }
function open(kind: Kind, body: () => ComponentChildren, o: OpenOptions = {}) {
  /* si ya está abierta más abajo, se vuelve a ella: antes el toque no hacía nada */ if (o.key) { const a = alive(), i = a.findIndex(l => l.key === o.key); if (i >= 0) { back(a.length - 1 - i); return; } } const l: Layer = { id: seq++, kind, key: o.key, body, origin: kind === 'page' ? originOf(o.from) : null, closing: signal(false), onClose: o.onClose, cls: o.cls, label: o.label, drag: o.drag !== false }; layers.value = [...layers.peek(), l]; push(); return l;
}
export const openPage = (body: () => ComponentChildren, o?: OpenOptions) => open('page', body, o);
export const openSheet = (body: () => ComponentChildren, o?: OpenOptions) => { buzz('tap'); return open('sheet', body, o); };
/** Capa sin imagen: solo atrapa el botón atrás (por ejemplo, para cerrar el teclado de pesos). */
export const openGhost = (onClose: () => void, key?: string) => open('ghost', () => null, { onClose, key });

const alive = () => layers.peek().filter(l => !l.closing.value);
function shut(l: Layer) { if (l.closing.value) return; l.closing.value = true; l.onClose?.(); if (l.kind === 'ghost') drop(l); }
function drop(l: Layer) { layers.value = layers.peek().filter(x => x !== l); }
/** Cierra las `n` capas de arriba pasando por el historial, para que el botón atrás siga calzando. */
export function back(n = 1) { const a = alive(), k = Math.min(n, a.length); if (!k) return; for (const l of a.slice(-k).reverse()) shut(l); if (history.state?.lw && history.state.n > a.length - k) { muted++; history.go(-k); } }
export const close = (l?: Layer) => { const a = alive(), i = l ? a.indexOf(l) : a.length - 1; if (i >= 0) back(a.length - i); };
export const closeKey = (key: string) => { const l = alive().find(x => x.key === key); if (l) close(l); };
export const closeAll = () => back(alive().length);
export const hasKey = (key: string) => alive().some(l => l.key === key);

/** `quiet` = ya llegó con el dedo: no se anima de nuevo. */
export function goTab(t: Tab, quiet = false) {
  const p = tab.peek(); if (alive().length) closeAll(); if (p === t) { document.querySelector('.screen')?.scrollTo({ top: 0, behavior: 'smooth' }); return; } if (!quiet) buzz('tap'); tabDir.value = quiet ? 0 : Math.sign(TABS.indexOf(t) - TABS.indexOf(p)); tab.value = t;
  if (muted) { setTimeout(() => sync(p, t), 60); return; } sync(p, t);
}
function sync(p: Tab, t: Tab) { if (p === 'hoy') push(); else if (t === 'hoy' && history.state?.lw && history.state.tab !== 'hoy') { muted++; history.back(); setTimeout(replace, 80); } else replace(); }
export function setupNav() {
  try { history.scrollRestoration = 'manual'; } catch { /* no importa */ } replace();
  addEventListener('popstate', e => {
    if (muted) { muted--; return; } const s = e.state?.lw ? e.state : { n: 0, tab: 'hoy' }, a = alive(); if (a.length > s.n) { for (const l of a.slice(s.n).reverse()) shut(l); return; }
    if (s.tab !== tab.peek()) { tabDir.value = Math.sign(TABS.indexOf(s.tab) - TABS.indexOf(tab.peek())); tab.value = s.tab; }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && alive().length) back(); });
}

// ---- dibujo de las capas ----
const Ctx = createContext<Layer | null>(null);
export const useLayer = () => useContext(Ctx);
export function Layers() { return <>{layers.value.filter(l => l.kind !== 'ghost').map(l => <Ctx.Provider value={l} key={l.id}>{l.kind === 'page' ? <Page l={l} /> : <Sheet l={l} />}</Ctx.Provider>)}</>; }

/** ¿Hay otra página u hoja encima? Lo de abajo queda fuera del alcance del lector de pantalla y del teclado, igual que del dedo. */
const covered = (l: Layer) => { const a = layers.value; return a.slice(a.indexOf(l) + 1).some(x => x.kind !== 'ghost' && !x.closing.value); };
function useFocus(r: { current: HTMLElement | null }) { useEffect(() => { const p = document.activeElement as HTMLElement | null; r.current?.focus({ preventScroll: true }); return () => { if (p?.isConnected) p.focus({ preventScroll: true }); }; }, []); }

function Page({ l }: { l: Layer }) {
  const r = useRef<HTMLElement>(null), sc = useRef<HTMLDivElement>(null); useFocus(r);
  useLayoutEffect(() => { const el = r.current!; el.classList.add('moving'); if (l.origin) void fly(el, l.origin); (l.origin ? expand(el, l.origin) : slideIn(el)).then(() => { el.classList.remove('moving'); for (const a of [...el.getAnimations(), ...(el.firstElementChild?.getAnimations() || [])]) a.cancel(); }); }, []);
  const out = l.closing.value; useLayoutEffect(() => { if (!out) return; const el = r.current!; el.classList.add('moving', 'out'); (l.origin ? shrink(el, l.origin, l.from) : slideOut(el)).then(() => drop(l)); }, [out]);
  // bajar la página con el dedo desde arriba la devuelve a su tarjeta
  useEffect(() => {
    const el = r.current!, s = sc.current!; let y0 = 0, x0 = 0, on = false, may = false, t0 = 0, dy = 0; if (!l.drag || !l.origin) return;
    const start = (e: TouchEvent) => { may = e.touches.length === 1 && s.scrollTop <= 0 && !(e.target as Element).closest('[data-nodrag]'); on = false; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = e.timeStamp; },
      move = (e: TouchEvent) => { if (!may) return; dy = e.touches[0].clientY - y0; const dx = e.touches[0].clientX - x0; if (!on) { if (dy < -4 || Math.abs(dx) > 12) { may = false; return; } if (dy < 14 || s.scrollTop > 0) return; on = true; y0 += 14; dy -= 14; el.classList.add('moving'); } e.preventDefault(); const k = 1 - Math.min(0.14, dy / 1800); l.from = { y: dy * 0.55, s: k }; el.style.transform = `translate3d(0, ${dy * 0.55}px, 0) scale(${k})`; el.style.borderRadius = '28px'; },
      end = (e: TouchEvent) => { if (!on) return; on = may = false; const v = dy / Math.max(1, e.timeStamp - t0); if (dy > 130 || (v > 0.7 && dy > 40)) { buzz('tap'); close(l); return; } const a = play(el, { transform: [el.style.transform, 'none'] }, S.snap); el.style.transform = el.style.borderRadius = ''; l.from = undefined; a?.finished.then(() => { a.cancel(); el.classList.remove('moving'); }); };
    s.addEventListener('touchstart', start, { passive: true }); s.addEventListener('touchmove', move, { passive: false }); s.addEventListener('touchend', end); s.addEventListener('touchcancel', end); return () => { s.removeEventListener('touchstart', start); s.removeEventListener('touchmove', move); s.removeEventListener('touchend', end); s.removeEventListener('touchcancel', end); };
  }, []);
  const mine = layers.value, over = mine.slice(mine.indexOf(l) + 1).some(x => x.kind === 'page' && !x.closing.value); return <section ref={r} class={'page ' + (l.cls || '') + (over ? ' under' : '')} role="dialog" aria-modal="true" aria-label={l.label} tabIndex={-1} inert={covered(l)}><div class="page-in" ref={sc} data-scroll>{l.body()}</div></section>;
}

function Sheet({ l }: { l: Layer }) {
  const r = useRef<HTMLDivElement>(null), veil = useRef<HTMLDivElement>(null), y = useRef(0); useFocus(r);
  useLayoutEffect(() => { const a = [play(r.current, { transform: ['translate3d(0, 100%, 0)', 'none'] }, S.smooth), play(veil.current, { opacity: [0, 1] }, 220)]; settle(a).then(() => a.forEach(x => x?.cancel())); }, []);
  const out = l.closing.value; useLayoutEffect(() => { if (!out) return; const h = r.current!.offsetHeight, k = Math.max(0.35, 1 - y.current / h); settle([play(r.current, { transform: [`translate3d(0, ${y.current}px, 0)`, 'translate3d(0, 105%, 0)'] }, { ms: Math.round(230 * k), easing: 'cubic-bezier(.4,.1,.8,.5)' }), play(veil.current, { opacity: [parseFloat(getComputedStyle(veil.current!).opacity), 0] }, 200)]).then(() => drop(l)); }, [out]);
  useEffect(() => {
    const el = r.current!; if (!l.drag) return; let y0 = 0, on = false, may = false, dy = 0, last = 0, lt = 0, v = 0; const body = () => el.querySelector<HTMLElement>('[data-scroll]');
    const start = (e: TouchEvent) => { const t = e.target as Element, b = body(); may = e.touches.length === 1 && !t.closest('[data-nodrag]') && (!!t.closest('.grip') || !b || !b.contains(t) || b.scrollTop <= 0); on = false; y0 = last = e.touches[0].clientY; lt = e.timeStamp; v = 0; },
      move = (e: TouchEvent) => { if (!may) return; const c = e.touches[0].clientY; dy = c - y0; if (!on) { if (dy < -4) { may = false; return; } if (dy < 6) return; on = true; } e.preventDefault(); v = (c - last) / Math.max(1, e.timeStamp - lt); last = c; lt = e.timeStamp; y.current = Math.max(0, dy); el.style.transform = `translate3d(0, ${y.current}px, 0)`; veil.current!.style.opacity = String(1 - (y.current / el.offsetHeight) * 0.8); },
      end = () => { if (!on) return; on = may = false; if (y.current > el.offsetHeight * 0.35 || v > 0.55) { close(l); return; } const a = play(el, { transform: [el.style.transform, 'none'] }, S.snap); el.style.transform = ''; veil.current!.style.opacity = ''; y.current = 0; a?.finished.then(() => a.cancel()); };
    el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchmove', move, { passive: false }); el.addEventListener('touchend', end); el.addEventListener('touchcancel', end); return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end); };
  }, []);
  return <div class={'sheet-w ' + (l.cls || '')} inert={covered(l)}><div class="veil" ref={veil} onClick={() => close(l)} /><div class="sheet" ref={r} role="dialog" aria-modal="true" aria-label={l.label} tabIndex={-1}><i class="grip" />{l.body()}</div></div>;
}
export { calm };
