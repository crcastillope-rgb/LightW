/** El descanso completo, sincronizado con el cronómetro del entreno: juegas (o miras la comunidad) hasta que el sol se esconde,
    los últimos segundos preparan la serie que viene y al final todo queda coral. Nunca se pasa del descanso. */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { isWork } from '../core/stats';
import { GAME_IDS, type GameId, type Live, type RestLog } from '../core/types';
import { clock, plural } from '../core/util';
import { pending, skin } from '../data/persona';
import { SipChip, SipNote } from '../screens/agua';
import { openSkins } from '../screens/skins';
import { editLive, ex, live, patchGames, profile, sideOf, sideText } from '../data/store';
import { ghost, missing, nextSet, setTag, setText } from '../data/session';
import { hush, wakeAudio } from '../ui/device';
import { Button, cx, Icon, IconButton, Roll, Switch, toast } from '../ui/kit';
import { buzz, calm, play, pulse, S } from '../ui/motion';
import { close, openPage, topLayer, useLayer } from '../ui/nav';
import { Figure, Pic, type FigureControl } from '../ui/pic';
import { Arena } from './arena';
import { GAMES } from './lista';
import { retoOf, retoOk } from './retos';
import { setSound, sfx, sound, wake } from './sfx';
import { platesOf } from '../core/motiva';
import { READY, type Next, type Pop, type Stats } from './types';

type Phase = 'menu' | 'play' | 'gente' | 'ready' | 'go';
const num = (n: number) => Math.round(n || 0).toLocaleString('es-CL');
/** Con menos que esto no alcanza a pasar nada: se va directo a preparar la serie. */
export const SHORT = READY + 12;
/** La serie que viene después del descanso en curso. */
export function nextOf(l: Live | null): Next | null {
  const r = l?.rest; if (!l || !r) return null; const q = nextSet(l, r.i, r.j); if (!q) return null; const it = l.items[q[0]], e = ex(it.ex), s = it.sets[q[1]], v: any = { kind: s.kind }; for (const f of ['kg', 'reps', 'secs', 'mins', 'km'] as const) v[f] = s[f] ?? ghost(it, q[1], f);
  const n = it.sets.filter(x => isWork(x) && x.kind !== 'drop').length;
  return { ex: e, i: q[0], j: q[1], set: setTag(it.sets, q[1], true) + (s.kind === 'normal' ? ` de ${n}` : ''), text: missing(it, q[1]) ? '' : setText(e, v, 'full'), side: sideOf(e, v.kg), per: sideText(e, v.kg) };
}
/** Barra del día: un par de discos por cada descanso a tiempo, y otro si cumpliste el reto. */
export function DayBar({ n, add = 0 }: { n: number; add?: number }) { const w = Math.min(20, 104 / Math.max(1, n) - 2), P = (cls: string) => <span class={cls}>{Array.from({ length: n }, (_, i) => <i key={i} class={i >= n - add ? 'new' : ''} style={{ width: w + 'px', animationDelay: 260 + (i - n + add) * 160 + 'ms' }} />)}</span>; return <div class="dbar" aria-hidden="true">{P('l')}<b />{P('r')}</div>; }
/** Textos que saltan en pantalla durante el juego. De a uno: dos encima no se leen. Uno de menos importancia no borra al que recién salió. */
const RANK: Record<Pop, number> = { gold: 4, big: 3, name: 3, dice: 2, '': 1, dim: 1 };
function usePops() {
  const box = useRef<HTMLDivElement>(null), pop = useCallback((text: string, kind: Pop = '', sub = '') => { const p = box.current; if (!p) return; const now = performance.now(), old = p.lastElementChild as HTMLElement | null; if (old && RANK[kind] < RANK[old.className as Pop] && now - +old.dataset.t! < 480) return; p.textContent = ''; const b = document.createElement('b'); b.textContent = text; b.className = kind; b.dataset.t = String(now); if (sub) { const q = document.createElement('small'); q.textContent = sub; b.append(q); } p.append(b); const long = kind !== '' && kind !== 'dim', tilt = kind === 'dice' || kind === 'name' ? 0 : -3, a = b.animate(calm() ? [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }] : [{ transform: 'scale(.4) rotate(-6deg)', opacity: 0 }, { transform: `scale(1.16) rotate(${tilt}deg)`, opacity: 1, offset: 0.14 }, { transform: `scale(1) rotate(${tilt}deg)`, opacity: 1, offset: 0.26 }, { transform: `scale(1) rotate(${tilt}deg)`, opacity: 1, offset: 0.72 }, { transform: `translateY(-26px) scale(.94) rotate(${tilt}deg)`, opacity: 0 }], { duration: kind === 'dice' ? 1500 : long ? 1100 : 700, easing: 'ease-out' }); a.onfinish = () => b.remove(); }, []);
  return [box, pop] as const;
}

export interface RestOptions { mode?: 'juego' | 'gente'; /** qué mostrar en vez del juego */ wall?: () => ComponentChildren; /** al volver: qué ejercicio toca */ onDone: (n: Next) => void }
export function openRest(o: RestOptions) { if (!nextOf(live.value)) return; wakeAudio(); wake(); openPage(() => <Rest {...o} />, { key: 'rest', cls: 'rst', label: 'Descanso', drag: false }); }

function Rest({ mode = 'juego', wall, onDone }: RestOptions) {
  const layer = useLayer(), r = live.value?.rest, R = useRef(r ? { ...r } : { end: Date.now(), total: 0, i: 0, j: 0 }); if (r) R.current = { ...r }; const next = useMemo(() => nextOf(live.value), [r?.i, r?.j]), keep = useRef(next); if (next) keep.current = next; const nx = keep.current!;
  const G = profile.value.games, [game, setGame] = useState<GameId>(G.last || 'corre'), [left, setLeft] = useState(R.current.end - Date.now()), first: Phase = mode === 'gente' ? 'gente' : left < SHORT * 1000 ? 'ready' : G.last || G.auto ? 'play' : 'menu', [phase, setPhase] = useState<Phase>(first), ph = useRef(phase); ph.current = phase;
  const [st, setSt] = useState<Stats | null>(null), S0 = useRef<Stats | null>(null), won = useRef(false), played = useRef<GameId | null>(null), span = useRef(Math.max(5, left / 1000 - READY)), big = useRef<HTMLElement>(null), [pops, pop] = usePops(), log = live.value?.rests || [], [turn, setTurn] = useState(0);
  const reto = useMemo(() => retoOf(game, log.length, span.current), [game, phase === 'play']), g = GAMES[game], best = G.best[game] || 0;
  const start = () => { wakeAudio(); wake(); buzz('ok'); S0.current = null; setSt(null); won.current = false; span.current = Math.max(5, (R.current.end - Date.now()) / 1000 - READY); setPhase('play'); };
  /** Guarda el récord del juego apenas termina, aunque salgas con el botón atrás. */
  const save = () => { const s = S0.current, k = played.current; if (!s || !k) return; const p = profile.value.games, b = p.best[k] || 0; patchGames({ last: k, ...(s.score > b ? { best: { ...p.best, [k]: Math.round(s.score) } } : {}), ...(s.score > 0 && !p.seen.includes(k) ? { seen: [...p.seen, k] } : {}) }); };
  const back = () => { hush(); save(); const late = Math.max(0, Math.round((Date.now() - R.current.end) / 1000)), s = S0.current, k = played.current, ok = !!s && !!k && (won.current || retoOk(reto, s, true)), e: RestLog = { late, ...(s && k ? { g: k, pts: Math.round(s.score), ...(ok ? { reto: true } : {}) } : {}) }; editLive(l => { (l.rests ||= []).push(e); l.rest = null; }); buzz('ok'); const n = platesOf([e]); toast(n > 1 ? 'A tiempo y con el reto cumplido: dos pares de discos' : n ? 'A tiempo: sumas un par de discos' : `Volviste ${late} s tarde`); onDone(nx); close(layer!); };
  const onStats = useCallback((s: Stats) => { if (ph.current !== 'play') return; S0.current = s; setSt(s); }, []);
  if (phase === 'play') played.current = game; useEffect(() => () => save(), []);
  // el reloj manda: si lo cambias o lo saltas en otra parte, esta página se entera
  useEffect(() => { const tick = () => { const l = R.current.end - Date.now(); setLeft(l); if (l <= 0) { if (ph.current !== 'go') setPhase('go'); } else if (l <= READY * 1000) { if (ph.current !== 'ready') { save(); setPhase('ready'); } } }; tick(); const t = setInterval(tick, 200), v = () => { if (!document.hidden) tick(); }; document.addEventListener('visibilitychange', v); return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); }; }, []);
  useEffect(() => { if (!r && R.current.end - Date.now() > 1500 && !layer?.closing.value) close(layer!); }, [!r]);
  useEffect(() => { if (st && !won.current && !reto.max && retoOk(reto, st, false)) { won.current = true; pop('¡Reto cumplido!', 'big'); sfx.record(); } }, [st]);
  const s = Math.max(0, Math.ceil(left / 1000)); useLayoutEffect(() => { if (phase === 'ready') { pulse(big.current); if (s <= 3) sfx.tick(); } }, [s, phase]);
  const loop = useRef<FigureControl>({ play: true, speed: 1, scrub: null, load: null }); /* la barra lleva los mismos discos que vas a poner tú */ loop.current.load = nx.side; const val = st ? reto.read(st) : 0, on = phase === 'menu' || phase === 'play';
  const props = { next: nx, demo: phase !== 'play', idle: topLayer.value !== layer, again: turn < 2 ? () => { save(); S0.current = null; setSt(null); setTurn(turn + 1); } : undefined, left: () => (R.current.end - Date.now()) / 1000 - READY, span: span.current, best, level: log.filter(x => x.g === game).length, teach: !G.seen.includes(game), onStats, pop };
  return <div class="jg" data-f={phase} data-g={game}>
    {/* se cierra al preparar la serie, y no antes: así el 3D del ejercicio tiene todo el teléfono para él */ on && <div class="jg-st"><Arena key={game + turn} kind={game} {...props} /></div>}
    {phase === 'menu' && <><header class="jg-h me"><IconButton icon="down" label="Volver al entreno" class="jg-so" onClick={() => close(layer!)} /><SipChip /><div class="jg-ga" role="group" aria-label="Juego">{GAME_IDS.map(k => <button type="button" key={k} class={cx('jg-gm', k === game && 'on')} aria-pressed={k === game} onClick={() => { if (k === game) return; buzz('tap'); setGame(k); setSt(null); }}><Icon n={GAMES[k].icon} s={24} w={2.1} /><b>{GAMES[k].name}</b></button>)}</div><button type="button" class="jg-so" aria-label={sound.value ? 'Quitar el sonido' : 'Poner el sonido'} aria-pressed={sound.value} onClick={() => { setSound(!sound.value); sfx.up(); }}><Speaker on={sound.value} /></button></header>
      <div class="jg-m"><h1>{g.text}</h1><p>{g.how}</p>{best > 0 && <p class="jg-re"><Icon n="trophy" s={18} />Tu récord: {num(best)}{g.unit}</p>}<button type="button" class="jg-vs" onClick={() => openSkins()}><Icon n="percha" s={21} /><span><b>{skin.value.name}</b><small>{pending.value ? plural(pending.value, 'pieza nueva por elegir', 'piezas nuevas por elegir') : 'Cambia cómo se ve tu personaje'}</small></span><Icon n="right" s={18} /></button><Switch label="Abrir solo en cada descanso" on={G.auto} onChange={auto => patchGames({ auto })} /><Button kind="main" big wide onClick={start}>Jugar, quedan {clock(Math.max(0, left))}</Button></div></>}
    {phase === 'play' && <><header class="jg-h pl"><div><div class="jg-tt"><Roll v={clock(s * 1000)} class="jg-t" /><IconButton icon="dots" label="Cambiar de juego" onClick={() => { save(); played.current = null; S0.current = null; setPhase('menu'); }} /><button type="button" class="jg-sk" onClick={back}>Ya voy</button></div><p class={'jg-rt' + (won.current ? ' ok' : '')}>{reto.text.replace('#', num(reto.goal))}<i style={{ '--k': reto.max ? Math.max(0, 1 - val / reto.goal) : Math.min(1, val / reto.goal) }} /></p></div>
      <div class="jg-sc"><b>{num(st?.score || 0)}</b><span key={'x' + (st?.mult || 1)} class={'jg-x x' + (st?.mult || 1)} style={{ '--k': st?.part || 0 }}>×{st?.mult || 1}</span>{st && game === 'salta' && <small>{st.m.toLocaleString('es-CL', { minimumFractionDigits: 1 })} m</small>}{st && game === 'penal' && st.shots > 0 && <small>{st.goals} de {plural(st.shots, 'tiro', 'tiros')}</small>}{st && game === 'corre' && st.kisses > 0 && <small>{plural(st.kisses, 'beso', 'besos')}</small>}</div></header>
      {game === 'pega' && <div class="jg-hp"><i style={{ '--k': st?.hp ?? 1 }} /><u style={{ '--k': st?.fury || 0 }} /><small>Saco {(st?.bags || 0) + 1}</small><small>Furia</small></div>}
      <div class="jg-po" ref={pops} aria-hidden="true" />{game === 'quemada' && st && <div class="jg-am" aria-label={`Tienes ${plural(st.ammo, 'pelota', 'pelotas')}`}>{[0, 1, 2].map(i => <i key={i} class={i < st.ammo ? 'on' : ''} />)}</div>}<div class="jg-nx"><Pic e={nx.ex} /><span><small>Luego</small><b>{nx.ex.name}</b><em>{nx.text || nx.set}</em></span><SipNote /></div></>}
    {phase === 'gente' && <div class="jg-w"><header><IconButton icon="down" label="Volver al entreno" onClick={() => close(layer!)} /><div><Roll v={clock(s * 1000)} class="jg-t" /><small>Se cierra solo cuando toque la serie</small></div><button type="button" class="jg-sk" onClick={back}>Ya voy</button><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, left / Math.max(1, R.current.total)))})` }} /></header><div class="jg-wb" data-scroll>{wall?.()}</div></div>}
    {phase === 'ready' && <div class="jg-r"><h2>Prepárate</h2><strong ref={big as any}>{s}</strong><div class="jg-rf"><Figure e={nx.ex} control={loop} /></div><div class="jg-rn"><b>{nx.ex.name}, {nx.set}</b><p>{nx.text || 'Tú eliges el peso'}</p>{nx.per && <small>{nx.per}</small>}</div><SipChip /><button type="button" class="jg-sk" onClick={back}>Ya voy</button><i class="jg-fl" /></div>}
    {phase === 'go' && <button type="button" class="jg-go" onClick={back} ref={e => { if (e && !e.dataset.in) { e.dataset.in = '1'; play(e, { transform: ['translate3d(0, 100%, 0)', 'none'] }, S.smooth); e.focus({ preventScroll: true }); } }}><small>{left < -1500 ? `Llevas ${Math.floor(-left / 1000)} s de más` : 'Se acabó el descanso'}</small><h1>¡Dale!</h1><span><b>{nx.ex.name}, {nx.set}</b><em>{nx.text || 'Tú eliges'}</em></span><i>Empezar serie</i></button>}
  </div>;
}
const Speaker = ({ on }: { on: boolean }) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.500 9.500h3.500l4.500-4v13l-4.500-4h-3.500z" fill="currentColor" />{on ? <path d="M16 9.200a4 4 0 0 1 0 5.600M18.600 6.600a7.600 7.600 0 0 1 0 10.800" /> : <path d="M16.500 9.500l5 5M21.500 9.500l-5 5" />}</svg>;
