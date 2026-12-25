/** Cronómetro para lo que se aguanta (plancha, estiramientos): da unos segundos para ponerse, cuenta, avisa el cambio de lado y marca la serie. */
import { signal } from '@preact/signals';
import { useEffect, useState } from 'preact/hooks';
import { soft } from '../core/exercises';
import { clock } from '../core/util';
import { ex, live } from '../data/store';
import { ghost } from '../data/session';
import { beepIn, hush, skipRest, wakeAudio } from '../ui/device';
import { cx } from '../ui/kit';
import { buzz } from '../ui/motion';

export interface Hold { i: number; j: number; goal: number; /** lado en curso, partiendo de 0 */ lap: number; laps: number; /** plancha: al llegar a la meta sigue contando */ over: boolean; on: boolean; t0: number }
export const hold = signal<Hold | null>(null);
/** Segundos para ponerse en posición. */
export const LEAD = 5;
const GO: [number, number][] = [[0, 1175]], END: [number, number][] = [[0, 880], [0.17, 1175]];
export const goalOf = (i: number, j: number) => { const it = live.value!.items[i]; return it.sets[j].secs || ghost(it, j, 'secs') || (soft(ex(it.ex)) ? 20 : 40); };
export function startHold(i: number, j: number) { const e = ex(live.value!.items[i].ex); wakeAudio(); skipRest(); buzz('ok'); hold.value = { i, j, goal: goalOf(i, j), lap: 0, laps: e.side ? 2 : 1, over: !soft(e), on: false, t0: Date.now() }; }
const stop = () => { hold.value = null; hush(); };

export function HoldBar({ done }: { done: (i: number, j: number, secs: number) => void }) {
  const h = hold.value!, [, tick] = useState(0), t = (Date.now() - h.t0) / 1000, total = h.on ? h.goal : LEAD, left = total - t, extra = h.on && h.over && left <= 0;
  useEffect(() => { const n = setInterval(() => tick(x => x + 1), 100); return () => { clearInterval(n); stop(); }; }, []);
  // el sonido queda agendado: suena a tiempo aunque el teléfono frene los relojes
  useEffect(() => { beepIn(total - (Date.now() - h.t0) / 1000, h.on ? END : GO); }, [h.on, h.lap]);
  useEffect(() => { if (left > 0 || extra) return; buzz(h.on ? 'ok' : 'tap'); if (!h.on) hold.value = { ...h, on: true, t0: Date.now() }; else if (h.lap + 1 < h.laps) hold.value = { ...h, lap: h.lap + 1, on: false, t0: Date.now() }; else { hold.value = null; done(h.i, h.j, h.goal); } });
  const side = h.laps > 1 ? (h.lap ? 'Segundo lado' : 'Primer lado') : '', text = !h.on ? (h.lap ? 'Cambia de lado' : 'Ponte en posición') : extra ? `Pasaste tu meta de ${h.goal} s` : side || (h.over ? `Meta: ${h.goal} s` : 'Aguanta y respira normal');
  return <div class={cx('hb', h.on && 'on', extra && 'extra')} role="timer" aria-label="Tiempo aguantando"><i style={{ transform: `scaleX(${extra ? 1 : Math.max(0, Math.min(1, h.on ? t / total : 1 - t / total))})` }} /><button type="button" onClick={() => { buzz('tap'); stop(); }}>Parar</button><div><b>{h.on ? clock((h.over ? t : Math.max(0, Math.ceil(left))) * 1000) : Math.max(1, Math.ceil(left))}</b><small aria-live="polite">{text}</small></div>{h.over && h.on ? <button type="button" class="ok" onClick={() => { const s = Math.max(1, Math.round(t)); stop(); done(h.i, h.j, s); }}>Listo</button> : <button type="button" onClick={() => { buzz('tap'); hold.value = { ...h, t0: h.t0 - (left > 0 ? left * 1000 : 0) }; }}>Saltar</button>}</div>;
}
