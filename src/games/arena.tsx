/** Aloja los juegos 3D: carga el paquete, corre el reloj y convierte los dedos en jugadas. */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Game } from '../arena/entry';
import type { GameId } from '../core/types';
import { encode } from '../core/skins';
import { skin } from '../data/persona';
import { access, pace } from '../ui/acceso';
import { asset } from '../ui/pic';
import { Swipes } from './dedos';
import { Keys } from './botones';
import { react, tipOf, type Cx } from './reactions';
import type { GameProps } from './types';

type Mod = typeof import('../arena/entry');
const BASE = asset(''); let mod: Promise<Mod> | null = null;
export const load = () => (mod ||= import(/* @vite-ignore */ BASE + 'arena.js').catch(e => { mod = null; throw e; }));
/** El paquete 3D de los juegos junto con el cuerpo. */
export const loadBody = async () => { const M = await load(); return { M, A: await M.loadAthlete(BASE) }; };
/** Baja el paquete antes de que lo pidan, para que el juego abra de una vez. */
export const warmArena = () => void load().then(m => m.loadAthlete(BASE)).catch(() => {});

export function Arena({ kind, ...props }: GameProps & { kind: GameId }) {
  const cv = useRef<HTMLCanvasElement>(null), ov = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), G = useRef<Game | null>(null), P = useRef(props); P.current = props; const { demo } = props;
  const [ok, setOk] = useState(false), [bad, setBad] = useState(false), [hint, setHint] = useState(''), cx = useRef<Cx>({ pop: () => {}, hint: () => {}, hot: () => {}, n: {} });
  /** Dónde termina el marcador, para que lo que cuelga arriba no lo tape. */
  const top = () => { const h = box.current?.closest('.jg')?.querySelector('.jg-h.pl')?.getBoundingClientRect(); return h ? h.bottom + 32 : 140; };
  const begin = () => { const g = G.current, p = P.current; if (!g) return; g.auto = p.demo; g.level = p.demo ? 1 : p.level; g.teach = !p.demo && p.teach; g.best = p.best; g.span = p.span * pace(); g.left = p.demo ? Infinity : p.left() * pace(); if ('label' in g) g.label = [p.next.ex.name, p.next.set]; if ('top' in g) g.top = top(); cx.current.n = {}; cx.current.hot(false); setHint(''); g.reset(); };
  useEffect(() => {
    let dead = false, raf = 0, last = 0, tick = 0, wait = 0, n = 0; const el = cv.current!; cx.current = { pop: (...a) => P.current.pop(...a), hint: setHint, hot: on => box.current?.toggleAttribute('data-hot', on), n: {} }; const say = (e: string, d: any) => { if (!P.current.demo) react(kind, e, d, cx.current); };
    load().then(async M => {
      const A = await M.loadAthlete(BASE); if (dead) return; const g = (G.current = M.create(kind, cv.current!, ov.current!, A, say, { skin: skin.peek() })); begin(); (window as any).__juego = g; setOk(true);
      const loop = (n: number) => { if (dead) return; raf = requestAnimationFrame(loop); const raw = (n - (last || n)) / 1000, v = P.current.demo ? 1 : pace(), dt = Math.min(0.06, raw) * v; last = n; if (!dt || document.hidden || P.current.idle) return; /* el juego cuenta sus propios segundos: más lento, le caben menos en el mismo descanso */ if (!P.current.demo) g.left = P.current.left() * v; const k = Math.ceil(dt / 0.0175); for (let i = 0; i < k; i++) g.step(dt / k); g.draw(dt); if (raw < 0.2) g.st.pace(raw); if (++tick % 6 === 0) P.current.onStats(g.stats()); }; raf = requestAnimationFrame(loop);
    }).catch(e => { console.error('juego', e); if (!dead) setBad(true); });
    // si el teléfono corta el 3D casi siempre lo devuelve solo y el juego sigue donde iba; si no vuelve, se arma de nuevo en vez de quedar en negro
    // (con la app minimizada se espera: lo devuelve recién al volver)
    const back = () => clearTimeout(wait), look = () => { wait = window.setTimeout(() => { n = document.hidden ? 0 : n + 1; if (n < 2) look(); else if (P.current.again) P.current.again(); else { setOk(false); setBad(true); } }, 1300); }, cut = () => { back(); n = 0; if (!dead) look(); }; el.addEventListener('webglcontextlost', cut); el.addEventListener('webglcontextrestored', back);
    return () => { dead = true; back(); cancelAnimationFrame(raf); el.removeEventListener('webglcontextlost', cut); el.removeEventListener('webglcontextrestored', back); G.current?.dispose(); G.current = null; };
  }, [kind]);
  useEffect(() => { begin(); }, [demo]);
  const code = encode(skin.value); useEffect(() => { G.current?.body.dress(skin.peek()); }, [code]);
  useEffect(() => {
    if (demo) return; const el = box.current!, at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    // corre y quemadas se juegan deslizando; en los demás el dedo se sigue entero (mantener, dibujar, pegar)
    const S = new Swipes(d => { const g = G.current; if (g && 'swipe' in g) g.swipe(d); }, (x, y) => { const g = G.current; if (g && 'swipe' in g) { if ('tap' in g) g.tap(x, y); else g.swipe('u'); } });
    const down = (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button) return; const [x, y] = at(e), g = G.current; try { el.setPointerCapture(e.pointerId); } catch { /* ya se soltó */ } if (!g || P.current.idle) return; if ('swipe' in g) S.down(e.pointerId, x, y, e.timeStamp); else g.down(x, y, e.pointerId, e.timeStamp); };
    const move = (e: PointerEvent) => { const g = G.current; if (!g) return; /* todos los puntos por donde pasó el dedo, aunque el teléfono los junte en un aviso */ const L = e.getCoalescedEvents?.() || []; for (const q of L.length ? L : [e]) { const [x, y] = at(q); if ('swipe' in g) S.move(e.pointerId, x, y, q.timeStamp); else g.move(x, y, e.pointerId, q.timeStamp); } };
    const up = (e: PointerEvent) => { const g = G.current, [x, y] = at(e), cut = e.type !== 'pointerup'; if (!g) return; if ('swipe' in g) { if (cut) S.cancel(e.pointerId); else S.up(e.pointerId, x, y, e.timeStamp); } else if (cut) g.cancel(e.pointerId); else { g.move(x, y, e.pointerId, e.timeStamp); g.up(e.pointerId); } }, no = (e: Event) => e.preventDefault();
    const key = (e: KeyboardEvent) => { const k = ({ ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', Space: ' ' } as any)[e.code], g = G.current; if (!k || !g || e.repeat) return; e.preventDefault(); g.key(k); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', no); addEventListener('keydown', key);
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('contextmenu', no); removeEventListener('keydown', key); };
  }, [demo, kind]);
  const keys = !demo && !!access().keys, t = hint && !demo && !keys ? tipOf(kind, hint) : null;
  return <div class={'ar' + (ok ? ' on' : '')} ref={box}><canvas ref={cv} /><canvas ref={ov} />{!ok && <p class="ar-w">{bad ? 'Este teléfono no pudo abrir el juego en 3D.' : 'Preparando el juego'}</p>}{t && <div class={'hn hn-' + t[1]} key={hint}><i /><b>{t[0]}</b></div>}{keys && ok && <Keys kind={kind} hint={hint} press={k => G.current?.key(k)} held={() => { const g = G.current; return !!g && 'sim' in g && 'hold' in g.sim && g.sim.hold; }} />}</div>;
}
