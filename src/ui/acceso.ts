/** Accesibilidad: lo que la persona elige en Ajustes se aplica a toda la app de una vez. */
import type { Access } from '../core/types';
import { nextOf } from '../data/session';
import { live, patchProfile, profile } from '../data/store';
import { quiet, say, spoken } from '../ruta/voz';
import { calm } from './motion';

export const access = (): Access => profile.value.access || {};
/** Lo que vuelve a su estado normal se quita: así el perfil guarda solo lo que cambió. */
export function patchAccess(o: { [K in keyof Access]?: Access[K] | false | 0 }) { const a: any = { ...access(), ...o }; for (const k in a) if (!a[k]) delete a[k]; patchProfile({ access: Object.keys(a).length ? a : undefined }); }
/** A qué ritmo corre el juego. El descanso sigue con el reloj de verdad: solo pasan menos cosas en el mismo tiempo. */
export const PACE = [1, 0.78, 0.58], pace = () => PACE[access().pace || 0];
/** Cuánto se queda un aviso en pantalla. */
export const hold = (ms: number) => (access().long ? ms * 2.4 : ms);

export const sayNext = () => { const n = nextOf(live.peek()); say(n ? `${n.ex.name}, ${n.set}. ${spoken(n.text)}` : 'Se acabó el descanso'); };
/** Dos pulsos suaves en toda la pantalla. Van lento a propósito: más de tres por segundo puede hacerle mal a alguien. */
export function flash() {
  if (document.hidden) return; const d = document.createElement('div'); d.className = 'flash'; d.setAttribute('aria-hidden', 'true'); document.body.append(d); const a = d.animate(calm() ? [{ opacity: 0 }, { opacity: 0.94, offset: 0.2 }, { opacity: 0.94, offset: 0.75 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0.94, offset: 0.14 }, { opacity: 0.1, offset: 0.48 }, { opacity: 0.94, offset: 0.64 }, { opacity: 0 }], { duration: 1600, easing: 'ease-in-out' }); a.onfinish = a.oncancel = () => d.remove();
}
/** Se acabó el descanso: además del sonido y la vibración, lo que haya pedido. */
export function restOver() { const a = profile.peek().access; if (a?.flash) flash(); if (a?.voice) { quiet(); sayNext(); } }
/** Lo que se ve en Ajustes bajo «Accesibilidad». */
export const accessText = () => { const a = access(), l = [a.size && (a.size > 1 ? 'todo muy grande' : 'todo más grande'), a.contrast && 'más contraste', a.voice && 'voz', a.flash && 'destello', (a.pace || a.keys) && 'juegos a tu ritmo'].filter(Boolean) as string[], t = l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0]; return t ? t[0].toUpperCase() + t.slice(1) : 'Tamaño, contraste, voz y juegos más tranquilos'; };
export function setupAccess() { const h = document.documentElement.classList; profile.subscribe(p => { const a = p.access; h.toggle('z1', a?.size === 1); h.toggle('z2', a?.size === 2); h.toggle('hc', !!a?.contrast); }); }
