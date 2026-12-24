/** Aloja los juegos 3D (Corre y Pega): carga el paquete, corre el reloj y convierte los dedos en jugadas. */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Corre, Swipe } from '../arena/corre';
import type { Pega } from '../arena/pega';
import { asset } from '../ui/pic';
import { sfx, vib } from './sfx';
import { encode } from '../core/skins';
import { skin } from '../data/persona';
import type { GameProps, Stats } from './types';

type Mod = typeof import('../arena/entry');
const BASE = asset(''); let mod: Promise<Mod> | null = null;
export const load = () => (mod ||= import(/* @vite-ignore */ BASE + 'arena.js').catch(e => { mod = null; throw e; }));
/** El paquete 3D de los juegos junto con el cuerpo. */
export const loadBody = async () => { const M = await load(); return { M, A: await M.loadAthlete(BASE) }; };
/** Baja el paquete antes de que lo pidan, para que el juego abra de una vez. */
export const warmArena = () => void load().then(m => m.loadAthlete(BASE)).catch(() => {});

export function Arena({ kind, demo, idle, left, span, best, level, teach, next, onStats, pop }: GameProps & { kind: 'corre' | 'pega' }) {
  const cv = useRef<HTMLCanvasElement>(null), ov = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), G = useRef<Corre | Pega | null>(null), P = useRef({ demo, idle, left, span, best, level, teach, next, onStats, pop }); P.current = { demo, idle, left, span, best, level, teach, next, onStats, pop };
  const [ok, setOk] = useState(false), [bad, setBad] = useState(false), [hint, setHint] = useState(''), hot = useRef(false), gut = useRef(0);
  const begin = () => { const g = G.current, p = P.current; if (!g) return; g.auto = p.demo; g.level = p.demo ? 1 : p.level; g.teach = !p.demo && p.teach; g.best = p.best; g.span = p.span; g.left = p.demo ? Infinity : p.left(); if ('label' in g) g.label = [p.next.ex.name, p.next.set]; hot.current = false; setHint(''); g.reset(); };
  useEffect(() => {
    let dead = false, raf = 0, last = 0, tick = 0; const say = (e: string, d: any) => { if (!P.current.demo) react(e, d); };
    const react = (e: string, d: any) => {
      const { pop: t } = P.current; switch (e) {
        case 'coin': sfx.coin(d); if (d % 4 === 0) vib(6); break; case 'move': sfx.move(); break; case 'jump': sfx.jump(); break; case 'slide': sfx.slide(); break; case 'land': sfx.land(); vib(8); break; case 'bump': sfx.bump(); vib(14); break;
        case 'crash': sfx.crash(); vib([40, 30, 60]); break; case 'smash': sfx.smash(); vib(26); break; case 'near': sfx.near(); t('¡Casi!'); break; case 'turbo': sfx.turbo(); vib([15, 30, 15, 30, 40]); t('¡Turbo!', 'big'); break; case 'gate': sfx.up(); vib(18); break;
        case 'gut': if (d) { if (gut.current++ < 2) t('Junta discos y la bajas'); } else { t('¡Liviano!'); sfx.up(); vib(16); } break; case 'mult': if (d > 1) { t('×' + d, 'big'); sfx.up(); } break; case 'record': sfx.record(); vib([20, 40, 20, 40, 60]); t('¡Récord!', 'gold'); break; case 'hint': setHint(d); break;
        case 'hit': sfx.punch(d.q, d.power); vib(d.power ? 32 : d.q === 'perfect' ? 18 : 9); break; case 'miss': sfx.miss(); break; case 'combo': sfx.up(); break; case 'break': sfx.break(); vib([60, 40, 90]); t('¡Saco roto!', 'big'); break; case 'fury': hot.current = d; box.current?.toggleAttribute('data-hot', d); if (d) { sfx.fury(); vib([20, 20, 40]); t('¡Furia! Toca rápido', 'big'); } break; case 'dodge': sfx.dodge(); vib(16); break; case 'hurt': sfx.hurt(); vib([50, 30, 50]); break;
      }
    };
    load().then(async M => {
      const A = await M.loadAthlete(BASE); if (dead) return; const o = { skin: skin.peek() }, g = (G.current = kind === 'corre' ? new M.Corre(cv.current!, A, say as any, o) : new M.Pega(cv.current!, ov.current!, A, say as any, o)); begin(); (window as any).__juego = g; setOk(true);
      const loop = (n: number) => { if (dead) return; raf = requestAnimationFrame(loop); const raw = (n - (last || n)) / 1000, dt = Math.min(0.06, raw); last = n; if (!dt || document.hidden || P.current.idle) return; if (!P.current.demo) g.left = P.current.left(); const k = Math.ceil(dt / 0.0175); for (let i = 0; i < k; i++) g.step(dt / k); g.draw(dt); if (raw < 0.2) g.st.pace(raw); if (++tick % 6 === 0) P.current.onStats(stats(g)); }; raf = requestAnimationFrame(loop);
    }).catch(e => { console.error('juego', e); if (!dead) setBad(true); });
    return () => { dead = true; cancelAnimationFrame(raf); G.current?.dispose(); G.current = null; };
  }, [kind]);
  useEffect(() => { begin(); }, [demo]);
  const code = encode(skin.value); useEffect(() => { G.current?.body.dress(skin.peek()); }, [code]);
  useEffect(() => {
    const el = box.current!, at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; }; let s: { x: number; y: number; id: number; d?: Swipe; x0: number; y0: number; t: number } | null = null; if (demo) return;
    const down = (e: PointerEvent) => { const [x, y] = at(e), g = G.current; try { el.setPointerCapture(e.pointerId); } catch { /* ya se soltó */ } if (!g) return; if ('swipe' in g) s = { x, y, x0: x, y0: y, id: e.pointerId, t: e.timeStamp }; else g.down(x, y); };
    // el gesto se reconoce mientras el dedo se mueve, no al soltar: así responde al instante
    const move = (e: PointerEvent) => { const [x, y] = at(e), g = G.current; if (!g) return; if (!('swipe' in g)) { g.move(x, y); return; } if (!s || s.id !== e.pointerId) return; const dx = x - s.x, dy = y - s.y, lim = s.d ? 52 : 20; if (Math.hypot(dx, dy) < lim) return; const d: Swipe = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u'; g.swipe(d); s.x = x; s.y = y; s.d = d; };
    const up = (e: PointerEvent) => { const g = G.current; if (g && !('swipe' in g)) g.up(); if (s && g && 'swipe' in g && !s.d && e.type === 'pointerup' && e.timeStamp - s.t < 260) g.swipe('u'); s = null; }, no = (e: Event) => e.preventDefault();
    const key = (e: KeyboardEvent) => { const k = ({ ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', Space: ' ' } as any)[e.code], g = G.current; if (!k || !g || e.repeat) return; e.preventDefault(); if ('swipe' in g) g.swipe(k === ' ' ? 'u' : k); else g.key(k); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', no); addEventListener('keydown', key);
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('contextmenu', no); removeEventListener('keydown', key); };
  }, [demo, kind]);
  return <div class={'ar' + (ok ? ' on' : '')} ref={box}><canvas ref={cv} /><canvas ref={ov} />{!ok && <p class="ar-w">{bad ? 'Este teléfono no pudo abrir el juego en 3D.' : 'Preparando el juego'}</p>}{hint && !demo && <Hint k={hint} />}</div>;
}
const TIPS: Record<string, [string, string]> = { l: ['Desliza al lado', 'h'], r: ['Desliza al lado', 'h'], u: ['Desliza hacia arriba', 'u'], d: ['Desliza hacia abajo', 'd'], tap: ['Toca cuando el anillo se cierre', 't'], hookL: ['Toca y desliza hacia la flecha', 'h'], hookR: ['Toca y desliza hacia la flecha', 'h'], upper: ['Toca y desliza hacia arriba', 'u'], dodge: ['Desliza a un lado para esquivar', 'h'] };
/** Enseña el gesto con un dedo que se mueve. */
const Hint = ({ k }: { k: string }) => { const t = TIPS[k]; return t ? <div class={'hn hn-' + t[1]} key={k}><i /><b>{t[0]}</b></div> : null; };
function stats(g: Corre | Pega): Stats { return 'swipe' in g ? { score: Math.round(g.score), mult: g.mult, m: Math.floor(g.dist / 100), coins: g.coins, streak: g.streak, bestStreak: g.bestStreak, crashes: g.crashes, part: g.mult < 5 ? (g.streak % 12) / 12 : 1, turbo: g.turbo } : { score: g.score, mult: g.mult, bags: g.bags, hits: g.hits, perfects: g.perfects, streak: g.streak, bestStreak: g.bestStreak, hp: Math.max(0, g.hp / g.max), fury: g.fury, part: g.mult < 5 ? (g.streak % 8) / 8 : 1 }; }
