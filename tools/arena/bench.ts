/* Mesa de prueba de los juegos 3D: el juego avanza a mano y solo se dibujan los cuadros que se quieren ver (ver mesa.mjs). */
import { loadAthlete } from '../../src/engine/athlete';
import * as M from '../../src/arena/entry';
(async () => {
  const A = await loadAthlete(new URL('../../public/', location.href).href), css = 'position:fixed;inset:0;width:100vw;height:100vh'; let c: HTMLCanvasElement, c2: HTMLCanvasElement; await document.fonts?.load('900 100px Archivo').catch(() => {});
  const w = window as any, ev: any[] = []; w.ev = ev; w.M = M; w.A = A;
  /** Crea un juego. `o` = opciones del juego (skin). */
  w.make = (kind: string, o: any = {}) => { w.G?.dispose(); c?.remove(); c2?.remove(); c = document.createElement('canvas'); c2 = document.createElement('canvas'); c.style.cssText = c2.style.cssText = css; document.body.append(c, c2); ev.length = 0; const C = (M as any)[kind], on = (e: string, d: any) => { if (e !== 'hint' && e !== 'hp') ev.push([+(w.G?.t || 0).toFixed(2), e, d]); }; w.G = ['Pega', 'Penal'].includes(kind) ? new C(c, c2, A, on, { dpr: 1, ...o }) : new C(c, A, on, { dpr: 1, ...o }); return w.G; };
  /** Parte una partida de `s` segundos (o el modo solo). */
  w.go = (s = 60, auto = false) => { const G = w.G; G.auto = auto; G.span = s; G.left = auto ? Infinity : s; G.reset(); };
  /** Avanza `s` segundos sin dibujar; `f(G, t)` corre en cada paso. */
  w.adv = (s: number, f?: (G: any, t: number) => void) => { const G = w.G, dt = 1 / 60; for (let t = 0; t < s; t += dt) { f?.(G, t); G.step(dt); } };
  /** Avanza `n` cuadros dibujando y devuelve la foto del último. */
  w.shot = (n = 10, f?: (G: any, t: number) => void) => { const G = w.G; for (let i = 0; i < n; i++) { f?.(G, i / 60); G.step(1 / 60); G.draw(1 / 60); } const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d')!; g.drawImage(c, 0, 0); if (c2.width) g.drawImage(c2, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', 0.9); };
  w.listo = true;
})();
