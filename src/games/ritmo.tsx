/** Ritmo, en la plataforma: el maniquí hace tu próxima serie y tú lo mueves. Tres luces juzgan cada repetición y la barra se va cargando. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { platesFor } from '../core/coach';
import { BY_ID, type Exercise } from '../core/exercises';
import { timeline } from '../engine/pose';
import { Roll } from '../ui/kit';
import { play, S } from '../ui/motion';
import { Figure, type FigureControl } from '../ui/pic';
import { isClassic, skin } from '../data/persona';
import { loadBody } from './arena';
import { useFrame, useHold } from './hold';
import { RitmoSim, STICK, type RitmoEvents } from './ritmo-sim';
import { sfx, vib } from './sfx';
import { ease, type GameProps } from './types';

const PX = 60, X0 = 78, TRAY = [25, 20, 15, 10, 5];
const VERB: Record<string, [string, string]> = { rdl: ['Baja', 'Sube'], legpress: ['Baja', 'Empuja'] }, verbs = (id: string, c: string[] = []): [string, string] => VERB[id] || [(c[0] || 'Baja').split(' ')[0], (c[1] || 'Sube').split(' ')[0]];
/** Cómo se dice en «mantén el dedo para…». */
const INF: Record<string, string> = { Baja: 'bajar', Tira: 'tirar', Empuja: 'empujar', Sube: 'subir' };

/** Ejercicios con barra se juegan tal cual; con los demás, el maniquí hace sentadilla. */
const stage = (e: Exercise): Exercise => (e.anim && e.metric === 'weight' && /^barra/i.test(e.gear) ? e : BY_ID.get('squat')!);
export function Ritmo({ next, demo, idle, best, onStats, pop }: GameProps) {
  const e = stage(next.ex), A = e.anim, [go, back] = useMemo(() => verbs(e.id, A.c), [e.id]), low = go === 'Baja' || e.id.startsWith('latpull'), L = useMemo(() => { const l = timeline(A); return { d0: l.S[0].dur, T: l.T }; }, [e.id]);
  const ctl = useRef<FigureControl>({ play: false, speed: 1, scrub: 0, load: [20], tilt: 0, guest: isClassic(skin.peek()) ? undefined : async () => { const { M, A } = await loadBody(); return new M.Body(A, { skin: skin.peek(), maps: 2048 }); } }), cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), num = useRef<HTMLDivElement>(null), lampsEl = useRef<HTMLDivElement>(null), cbs = useRef({ pop, demo }); cbs.current = { pop, demo };
  const [kg, setKg] = useState(60), [cue, setCue] = useState(''), [tip, setTip] = useState<string>(''), [stuck, setStuck] = useState(false), D = useRef({ trail: [] as { t: number; v: number; ok: boolean }[], msg: null as null | { s: string; w: number; good: boolean }, cue: '', shake: 0, n: 0, lampT: 0 }).current;
  const G = useMemo(() => {
    const on = <K extends keyof RitmoEvents>(k: K, d: RitmoEvents[K]) => {
      const q = cbs.current.demo, v = d as any; if (k === 'lamps') { lamps(v); if (!q) { (v as boolean[]).forEach((x, i) => sfx.lamp(x, i * 0.1)); const n = (v as boolean[]).filter(Boolean).length; if (n === 3) cbs.current.pop('¡Tres luces!', 'big'); else if (n < 2) { cbs.current.pop('Nulo', 'dim'); vib([40, 40, 40]); } if (sim.valid > 0) setTip(''); } }
      if (k === 'load') { const s = platesFor(v, 20, TRAY).side; ctl.current.load = s; setKg(v); if (!q) { sfx.plates(); vib(22); } if (num.current) play(num.current, { transform: ['scale(1.18)', 'none'] }, S.bounce); }
      if (k === 'time') { D.msg = { s: Math.abs(v.d) <= 0.17 ? 'Justo' : v.good ? 'Bien' : v.d < 0 ? 'Antes' : 'Tarde', w: sim.w, good: v.good }; if (!q && Math.abs(v.d) <= 0.17) { vib(16); sfx.tick(); } }
      if (k === 'stuck') { setStuck(true); if (!q) setTip('¡Toca, toca, toca!'); } if (k === 'push') { D.shake = 1; if (!q) { sfx.push(v); vib(14); } } if (k === 'free') { setStuck(false); setTip(''); D.shake = 0; if (!q) { sfx.up(); vib(28); } } if (k === 'fail') { setStuck(false); setTip(''); if (!q) { sfx.drop(); vib([60, 40, 90]); } } if (k === 'record') { sfx.record(); cbs.current.pop('¡Récord!', 'gold'); } if (k === 'tilt' && !q) setTip('Desliza el dedo a los lados para equilibrar');
    }, sim = new RitmoSim(on); return sim;
  }, [e.id]);
  const lamps = (v: boolean[]) => { D.lampT = 1; lampsEl.current?.querySelectorAll('i').forEach((l, i) => { l.className = ''; void l.offsetWidth; l.style.animationDelay = i * 100 + 'ms'; l.className = v[i] ? 'ok' : 'no'; }); };
  const { zone, down } = useHold(!demo, v => (v ? G.press() : G.release()));
  useEffect(() => { const el = zone.current!; let x0 = 0; const a = (ev: PointerEvent) => (x0 = ev.clientX), m = (ev: PointerEvent) => { if (down.current) G.slide(ev.clientX - x0); }; el.addEventListener('pointerdown', a); el.addEventListener('pointermove', m); return () => { el.removeEventListener('pointerdown', a); el.removeEventListener('pointermove', m); }; }, [G]);
  useEffect(() => { G.auto = demo; G.best = best; G.reset(); D.trail = []; D.msg = null; setKg(G.kg); setStuck(false); ctl.current.load = platesFor(G.kg, 20, TRAY).side; setTip(demo ? '' : `Mantén el dedo para ${INF[go] || 'subir'} y suelta para ${low ? 'subir' : 'bajar'}`); (window as any).__juego = G; }, [demo, G]);
  useFrame((_, dt) => {
    if (idle) return; const k = Math.ceil(dt / 0.0175) || 1; for (let i = 0; i < k; i++) G.step(dt / k); const t = G.t, r = G.cur(), x = t - r.t, act = G.active(r); D.shake *= Math.exp(-dt * 9);
    ctl.current.scrub = Math.min(0.9999, Math.max(0, ((G.p + (G.stuck ? Math.sin(G.w * 60) * 0.008 + D.shake * 0.02 : 0)) * L.d0) / L.T)); ctl.current.tilt = G.tilt * 0.13 + (G.stuck ? Math.sin(G.w * 43) * 0.012 : 0); if (box.current) box.current.style.transform = G.stuck || D.shake > 0.05 ? `translate(${(Math.random() - 0.5) * 5}px, ${(Math.random() - 0.5) * 5}px)` : '';
    const c = G.stuck ? '¡Empuja!' : x < -0.35 ? 'Toma aire' : x < r.dn - 0.12 ? go : x < r.dn + r.lo - 0.12 ? 'Aguanta' : x < act ? back : 'Toma aire'; if (c !== D.cue) { D.cue = c; setCue(c); } const ok = Math.abs(ease(G.p) - ease(G.at(t))) <= 0.17 && Math.abs(G.tilt) < 0.95; D.trail.push({ t, v: G.p, ok: ok && x > -0.1 && x < act + 0.1 }); while (D.trail.length && D.trail[0].t < t - X0 / PX - 0.2) D.trail.shift(); draw(); if (++D.n % 8 === 0) onStats({ score: G.top, mult: 1, kg: G.kg, top: G.top, valid: G.valid, three: G.three, run: G.run, total: G.total, part: 0 });
  }, [G]);
  const draw = () => {
    const c = cv.current; if (!c) return; const w = c.clientWidth, h = c.clientHeight, d = Math.min(2.5, devicePixelRatio || 1); if (!w) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const g = c.getContext('2d')!, t = G.t, top = 30, bot = h - 30, Y = (v: number) => (low ? top + ease(v) * (bot - top) : bot - ease(v) * (bot - top)); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.beginPath(); for (let x = X0; x <= w + 12; x += 3) { const y = Y(G.at(t + (x - X0) / PX)); x === X0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.lineWidth = 17; g.strokeStyle = '#8f6bff'; g.stroke(); g.fillStyle = '#1b0f28'; for (const r of G.reps) for (let s = 0; s <= G.active(r) + 0.01; s += 1) { const x = X0 + (r.t + s - t) * PX; if (x < X0 + 16 || x > w + 6) continue; g.beginPath(); g.arc(x, Y(G.at(r.t + s)), 3.2, 0, 7); g.fill(); }
    // punto muerto: un nudo coral con los toques que pide
    for (const r of G.reps) if (r.stick && !r.passed) { const u = r.t + r.dn + r.lo + r.up * STICK, x = X0 + (u - t) * PX; if (x < X0 - 4 || x > w + 20) continue; g.beginPath(); g.arc(x, Y(G.at(u)), 17, 0, 7); g.fillStyle = '#ff5263'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#1b0f28'; g.stroke(); g.fillStyle = '#1a0a16'; g.font = '900 16px Archivo, sans-serif'; g.fillText('×' + r.stick, x, Y(G.at(u)) + 1); }
    for (let i = 1; i < D.trail.length; i++) { const a = D.trail[i - 1], b = D.trail[i]; g.beginPath(); g.moveTo(X0 + (a.t - t) * PX, Y(a.v)); g.lineTo(X0 + (b.t - t) * PX, Y(b.v)); g.lineWidth = b.ok ? 17 : 7; g.strokeStyle = b.ok ? '#f6effc' : '#8d74ad'; g.stroke(); }
    const y = Y(G.p), S1 = G.stuck; g.beginPath(); g.arc(X0, y, S1 ? 31 : 23, 0, 7); g.fillStyle = '#1b0f28'; g.fill(); if (S1) { g.beginPath(); g.arc(X0, y, 26, -Math.PI / 2, -Math.PI / 2 + Math.min(1, S1.k / S1.n) * Math.PI * 2); g.lineWidth = 7; g.strokeStyle = '#ff5263'; g.stroke(); } g.beginPath(); g.arc(X0, y, G.held ? 14 : 17, 0, 7); g.fillStyle = '#f6effc'; g.fill();
    if (G.wobbly && Math.abs(G.tilt) > 0.02) { const by = y + (y > h / 2 ? -40 : 40); g.lineWidth = 12; g.strokeStyle = '#1b0f28'; g.beginPath(); g.moveTo(X0 - 40, by); g.lineTo(X0 + 40, by); g.stroke(); g.beginPath(); g.arc(X0 + G.tilt * 36, by, 8, 0, 7); g.fillStyle = Math.abs(G.tilt) > 0.75 ? '#ff5263' : '#f6effc'; g.fill(); }
    const m = D.msg; if (m && !demo && G.w - m.w < 0.9) { const k = (G.w - m.w) / 0.9; g.globalAlpha = 1 - k ** 3; g.textAlign = 'left'; g.font = '800 18px Archivo, sans-serif'; g.fillStyle = m.good ? '#f6effc' : '#b9a8cb'; g.fillText(m.s, X0 + 34, y + (y > h / 2 ? -24 : 26) - k * 8); g.globalAlpha = 1; }
  };
  return <div class="rt" ref={zone}><div class="rt-crowd" aria-hidden="true" /><div class="rt-kg" data-n={String(kg).length} ref={num}><Roll v={String(kg)} /></div><div class="rt-floor" aria-hidden="true" /><div class="rt-l" ref={lampsEl} aria-hidden="true"><i /><i /><i /></div>
    <div class="rt-fig" ref={box}><Figure e={e} control={ctl} /></div><div class={'rt-b' + (stuck ? ' st' : '')}><b class="rt-c">{cue || go}</b><p>{tip}</p><canvas ref={cv} aria-hidden="true" /></div></div>;
}
