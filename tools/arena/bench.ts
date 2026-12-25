/* Mesa de prueba: el juego avanza a mano y solo se dibujan los cuadros que se quieren ver. */
import { loadAthlete } from '../../src/engine/athlete';
import { Corre } from '../../src/arena/corre';
import { Pega } from '../../src/arena/pega';
(async () => {
  const A = await loadAthlete(new URL('app/', document.baseURI).href), c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(c); await document.fonts?.load('900 100px Archivo').catch(() => {});
  const w = window as any, ev: any[] = []; w.ev = ev;
  const c2 = document.createElement('canvas'); c2.style.cssText = c.style.cssText; document.body.append(c2);
  w.make = (kind: string) => { w.G = kind === 'pega' ? new Pega(c, c2, A, (e, d) => { if (e !== 'hint' && e !== 'hp') ev.push([e, d]); }, { dpr: 1 }) : new Corre(c, A, (e, d) => ev.push([e, d]), { dpr: 1 }); };
  w.adv = (s: number, act: [number, string][] = []) => { const G = w.G, dt = 1 / 60; let t = 0, i = 0; while (t < s) { while (i < act.length && act[i][0] <= t) G.swipe(act[i++][1]); G.step(dt); t += dt; } };
  // unos cuadros de dibujo para que las mezclas lleguen a su lugar
  w.shot = (n = 12) => { const G = w.G; for (let i = 0; i < n; i++) { G.step(1 / 60); G.draw(1 / 60); } const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d')!; g.drawImage(c, 0, 0); if (c2.width) g.drawImage(c2, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', 0.88); };
  document.title = 'listo';
})();
