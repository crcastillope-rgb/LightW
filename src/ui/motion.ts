/** Movimiento: resortes reales pasados a CSS `linear()`, y transiciones que muestran de dónde sale cada cosa. */
import { profile } from '../data/store';
import { clamp } from '../core/util';

const mq = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => mq.matches || profile.value.motion === 'less';
const LINEAR = typeof CSS !== 'undefined' && CSS.supports('transition-timing-function', 'linear(0, 1)');

export interface Spring { easing: string; ms: number }
/** Resuelve un resorte (rigidez k, freno c, masa 1) y lo entrega como curva de CSS. `v` = velocidad inicial relativa. */
export function spring(k: number, c: number, v = 0): Spring {
  const w = Math.sqrt(k), z = c / (2 * w), f = (t: number) => {
    if (z < 1) { const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w - v) / d) * Math.sin(d * t)); } return 1 - Math.exp(-w * t) * (1 + (w - v) * t);
  };
  let T = 0.1; while (T < 1.6 && (Math.abs(1 - f(T)) > 0.0012 || Math.abs(1 - f(T + 0.04)) > 0.0012)) T += 0.02; const n = Math.max(12, Math.min(48, Math.round(T * 70))), p = Array.from({ length: n + 1 }, (_, i) => +f((i / n) * T).toFixed(4)); p[0] = 0; p[n] = 1;
  return { ms: Math.round(T * 1000), easing: LINEAR ? `linear(${p.join(',')})` : 'cubic-bezier(.2,.9,.25,1)' };
}
export const S = { snap: spring(520, 40), smooth: spring(300, 33), soft: spring(190, 27), bounce: spring(460, 23), stamp: spring(700, 26) };
const EASE_OUT = 'cubic-bezier(.3,0,.8,.15)';

export function play(el: Element | null | undefined, frames: Keyframe[] | PropertyIndexedKeyframes, s: Spring | number = S.smooth, o: KeyframeAnimationOptions = {}): Animation | null {
  if (!el || !el.animate) return null; const sp = typeof s === 'number' ? { ms: s, easing: 'ease' } : s; return el.animate(frames, { duration: calm() ? 1 : sp.ms, easing: sp.easing, fill: 'both', ...o, ...(calm() ? { delay: 0, duration: 1 } : {}) });
}
export const settle = (a: (Animation | null | undefined)[]) => Promise.all(a.map(x => x?.finished.catch(() => {})));
/** Al terminar, suelta la animación para que el elemento quede con su estilo normal. */
export const once = (a: Animation | null) => { a?.finished.then(() => a.cancel()).catch(() => {}); return a; };

// ---- de tarjeta a página ----
export interface Origin { rect: DOMRect; radius: number; el: HTMLElement; /** foto de la tarjeta, para que viaje hasta la portada */ pic?: { src: string; img: DOMRect; box: DOMRect } }
export function originOf(el: Element | null | undefined): Origin | null { if (!(el instanceof HTMLElement)) return null; const b = (el.closest('[data-card]') as HTMLElement) || el, r = b.getBoundingClientRect(); const i = b.querySelector<HTMLImageElement>('.pic img'), p = i?.complete ? { src: i.src, img: i.getBoundingClientRect(), box: i.parentElement!.getBoundingClientRect() } : undefined; return r.width ? { rect: r, radius: parseFloat(getComputedStyle(b).borderTopLeftRadius) || 18, el: b, pic: p } : null; }
const clip = (r: DOMRect, rad: number, W: number, H: number) => `inset(${Math.max(0, r.top)}px ${Math.max(0, W - r.right)}px ${Math.max(0, H - r.bottom)}px ${Math.max(0, r.left)}px round ${rad}px)`;
export function expand(page: HTMLElement, o: Origin) {
  const W = innerWidth, H = innerHeight, r = o.rect, inner = page.firstElementChild as HTMLElement; const s = clamp(r.width / W, 0.45, 1);
  return settle([play(page, { clipPath: [clip(r, o.radius, W, H), `inset(0px 0px 0px 0px round 0px)`] }, S.smooth), play(page, { opacity: [0, 1] }, 90), play(inner, { transform: [`translate3d(${r.left + (r.width - W * s) / 2}px, ${r.top}px, 0) scale(${s})`, 'none'], transformOrigin: ['0 0', '0 0'] }, S.smooth)]);
}
/** La foto chica crece hasta ser la portada: una copia vuela por encima y al llegar se cambia por la de verdad. */
export async function fly(page: HTMLElement, o: Origin) {
  const h = page.querySelector<HTMLImageElement>('[data-pic=hero]'), p = o.pic; if (!h || !p || p.src !== h.src || calm()) return; const box = h.parentElement!, t = { x: box.offsetLeft, y: 0, w: box.offsetWidth }; for (let e: HTMLElement | null = box; e && e !== page; e = e.offsetParent as HTMLElement | null) if (e !== box) t.x += e.offsetLeft; for (let e: HTMLElement | null = box; e && e !== page; e = e.offsetParent as HTMLElement | null) t.y += e.offsetTop;
  const g = new Image(); g.src = p.src; g.alt = ''; Object.assign(g.style, { position: 'fixed', zIndex: '12', left: t.x + 'px', top: t.y + 'px', width: t.w + 'px', height: t.w + 'px', pointerEvents: 'none', transformOrigin: '0 0' }); h.style.visibility = 'hidden'; document.body.append(g);
  const k = p.img.width / t.w, c = (v: number) => `${((v / p.img.width) * 100).toFixed(2)}%`, from = `inset(${c(p.box.top - p.img.top)} ${c(p.img.right - p.box.right)} ${c(p.img.bottom - p.box.bottom)} ${c(p.box.left - p.img.left)} round ${Math.round(17 / k)}px)`;
  await settle([play(g, { transform: [`translate3d(${p.img.left - t.x}px, ${p.img.top - t.y}px, 0) scale(${k})`, 'none'] }, S.smooth), play(g, { clipPath: [from, 'inset(0% 0% 0% 0% round 0px)'] }, S.smooth)]); h.style.visibility = ''; g.remove();
}
export function shrink(page: HTMLElement, o: Origin, from?: { y: number; s: number }) {
  const W = innerWidth, H = innerHeight, now = o.el.isConnected ? o.el.getBoundingClientRect() : null, seen = now && now.width && now.bottom > 0 && now.top < H, r = seen ? now! : null, inner = page.firstElementChild as HTMLElement, base = from ? `translate3d(0, ${from.y}px, 0) scale(${from.s})` : 'none';
  if (!r) return settle([play(page, { opacity: [1, 0], transform: [base, `translate3d(0, ${(from?.y || 0) + 60}px, 0) scale(${(from?.s || 1) * 0.94})`] }, { ms: 200, easing: EASE_OUT })]);
  const s = clamp(r.width / W, 0.45, 1), k = from?.s || 1, x0 = (W - W * k) / 2, y0 = from ? from.y + (H * (1 - k)) / 2 : 0; page.style.transform = 'none'; const box = from ? new DOMRect(x0, y0, W * k, H * k) : new DOMRect(0, 0, W, H);
  return settle([play(page, { clipPath: [clip(box, from ? 28 : 0, W, H), clip(r, o.radius, W, H)] }, S.snap), play(page, { opacity: [1, 1, 0] }, S.snap), play(inner, { transform: [`translate3d(${x0}px, ${y0}px, 0) scale(${k})`, `translate3d(${r.left + (r.width - W * s) / 2}px, ${r.top}px, 0) scale(${s})`], transformOrigin: ['0 0', '0 0'] }, S.snap)]);
}
export const slideIn = (page: HTMLElement) => settle([play(page, { transform: ['translate3d(100%, 0, 0)', 'none'] }, S.smooth)]);
export const slideOut = (page: HTMLElement) => settle([play(page, { transform: ['none', 'translate3d(100%, 0, 0)'] }, { ms: 240, easing: 'cubic-bezier(.4,0,.7,.2)' })]);

/** FLIP: mueve la imagen desde donde estaba la miniatura hasta su lugar nuevo. */
export function flip(el: HTMLElement | null, from: DOMRect | null, s: Spring = S.smooth) {
  if (!el || !from || !from.width || calm()) return; const to = el.getBoundingClientRect(); if (!to.width) return; const k = from.width / to.width; once(play(el, { transform: [`translate3d(${from.left - to.left}px, ${from.top - to.top}px, 0) scale(${k})`, 'none'], transformOrigin: ['0 0', '0 0'] }, s));
}
/** Reordena una lista mostrando cómo se mueve cada fila. Llamar antes de cambiar los datos; devuelve la función que anima. */
export function flipList(root: HTMLElement | null, key = 'data-key') {
  if (!root || calm()) return () => {}; const m = new Map([...root.querySelectorAll<HTMLElement>(`[${key}]`)].map(e => [e.getAttribute(key)!, e.getBoundingClientRect()]));
  return () => requestAnimationFrame(() => { for (const e of root.querySelectorAll<HTMLElement>(`[${key}]`)) { const a = m.get(e.getAttribute(key)!), b = e.getBoundingClientRect(); if (!a) once(play(e, { opacity: [0, 1], transform: ['scale(.92)', 'none'] }, S.smooth)); else if (Math.abs(a.top - b.top) + Math.abs(a.left - b.left) > 1) once(play(e, { transform: [`translate3d(${a.left - b.left}px, ${a.top - b.top}px, 0)`, 'none'] }, S.smooth)); } });
}
export const pulse = (el: Element | null | undefined) => once(play(el, { transform: ['scale(1)', 'scale(1.09)', 'scale(1)'] }, S.bounce));
export const shake = (el: Element | null | undefined) => once(play(el, { transform: ['none', 'translateX(-7px)', 'translateX(6px)', 'translateX(-4px)', 'none'] }, 320));

// ---- vibración ----
const V: Record<string, number | number[]> = { tap: 8, key: 5, ok: 18, pr: [20, 60, 40], bad: [30, 40, 30], drag: 12 };
/** El navegador solo deja vibrar después del primer toque: antes de eso ni se intenta. */
export function vibrate(p: number | number[]) { if (profile.value.haptics && 'vibrate' in navigator && (navigator as any).userActivation?.hasBeenActive !== false) try { navigator.vibrate(p); } catch { /* sin vibración */ } }
export const buzz = (k: keyof typeof V = 'tap') => vibrate(V[k]);

/** Las curvas quedan disponibles para el CSS. */
export function setupMotion() { const r = document.documentElement.style; for (const [k, s] of Object.entries(S)) { r.setProperty('--' + k, s.easing); r.setProperty('--' + k + '-t', s.ms + 'ms'); } const f = () => document.documentElement.classList.toggle('calm', calm()); profile.subscribe(f); mq.addEventListener?.('change', f); }
