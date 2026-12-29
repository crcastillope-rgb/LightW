/** Revisar la hora de un entreno: al terminarlo, cuando quedó abierto y, si ya se guardó mal, después. */
import { useState } from 'preact/hooks';
import { endAt, LONG, nudge, startAt } from '../core/hora';
import type { Workout } from '../core/types';
import { ago, cap, dayKey, daysBetween, duration, fmtDate, fmtTime, HOUR, keyDate, MIN } from '../core/util';
import { usual } from '../data/session';
import { saveWorkout, workouts } from '../data/store';
import { Button, Chip, Icon, nice, Roll, SheetTop, toast } from '../ui/kit';
import { buzz } from '../ui/motion';
import { close, openSheet } from '../ui/nav';

/** Una hora que calza con algo: tocarla la pone. */
export interface Guess { label: string; start: number; end: number }
interface Ask { title: string; text?: string; note?: string; start: number; end: number; guesses?: (Guess | false | null | undefined)[]; ok: string; no?: string; /** también se puede cambiar el día */ day?: boolean }
const day = (t: number) => { const n = daysBetween(t, Date.now()); return n < 2 ? ago(t) : fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long' }); }, near = (a: number, b: number) => Math.abs(a - b) < MIN;

/** Devuelve la hora elegida, 'no' si dijo que no, o null si cerró sin contestar. */
export function askHours(o: Ask): Promise<{ start: number; end: number } | 'no' | null> {
  return new Promise(res => {
    let v: { start: number; end: number } | 'no' | null = null; const say = (x: typeof v) => { v = x; close(l); };
    const B = () => {
      const [h, set] = useState({ start: o.start, end: o.end }), long = h.end - h.start, put = (start: number, end: number) => { const now = Date.now(); end = Math.min(end, Math.max(now, start + MIN)); if (start < end) set({ start, end }); }, two = daysBetween(h.start, h.end) > 0;
      const L = (o.guesses || []).filter(Boolean) as Guess[], list = L.filter((g, i) => g.end > g.start && L.findIndex(x => near(x.start, g.start) && near(x.end, g.end)) === i);
      return <><SheetTop title={o.title} text={o.text} /><div data-scroll><div class={'hr-n' + (long > LONG ? ' much' : '')}><b aria-label={duration(long)}>{duration(long).split(' ').map((x, i) => (i % 2 ? <small>{x}</small> : <Roll v={x} />))}</b><span>{cap(day(h.start))}, de {fmtTime(h.start)} a {fmtTime(h.end)}{two && ` ${daysBetween(h.end, Date.now()) === 0 ? 'de hoy' : `del ${fmtDate(h.end, { weekday: 'long' })}`}`}</span></div>
        {list.length > 1 && <div class="chips wrap">{list.map(g => <Chip on={near(g.start, h.start) && near(g.end, h.end)} onClick={() => put(g.start, g.end)}>{g.label}</Chip>)}</div>}
        <div class="menu">{o.day && <label class="line"><span class="li-t"><b>Día</b></span><input class="dt" type="date" aria-label="Día" value={dayKey(h.start)} max={dayKey(Date.now())} onChange={e => { const k = e.currentTarget.value; if (!k) return; const t = new Date(h.start), d = new Date(keyDate(k)); d.setHours(t.getHours(), t.getMinutes(), 0, 0); put(d.getTime(), d.getTime() + long); }} /></label>}
          <div class="line"><span class="li-t"><b>Empezó</b></span><Time label="Hora de inicio" t={h.start} to={d => put(nudge(h.start, d), h.end)} set={x => put(startAt(h.start, h.end, x), h.end)} /></div>
          <div class="line"><span class="li-t"><b>Terminó</b></span><Time label="Hora de término" t={h.end} to={d => put(h.start, nudge(h.end, d))} set={x => put(h.start, endAt(h.start, x))} /></div></div>
        {o.note && <p class="note">{o.note}</p>}</div><div class="ask-b"><Button wide big kind="main" onClick={() => say(h)}>{o.ok}</Button>{o.no && <Button wide big onClick={() => say('no')}>{o.no}</Button>}</div></>;
    };
    const l = openSheet(() => <B />, { key: 'hora', label: o.title, onClose: () => setTimeout(() => res(v), 10) }); if (!l) res(null);
  });
}
/** Menos y más de a cinco minutos; tocando la hora se abre el reloj del teléfono. */
function Time({ t, label, to, set }: { t: number; label: string; to: (d: 1 | -1) => void; set: (hm: string) => void }) {
  const go = (d: 1 | -1) => { buzz('key'); to(d); }; return <div class="stepper hr-t" role="group" aria-label={label}><button type="button" aria-label="Cinco minutos antes" onClick={() => go(-1)}><Icon n="minus" s={18} /></button><label><b>{fmtTime(t)}</b><input type="time" aria-label={label} value={fmtTime(t)} onClick={e => { try { e.currentTarget.showPicker?.(); } catch { /* lo abre el navegador */ } }} onChange={e => { if (e.currentTarget.value) set(e.currentTarget.value); }} /></label><button type="button" aria-label="Cinco minutos después" onClick={() => go(1)}><Icon n="plus" s={18} /></button></div>;
}

/** Un entreno guardado con una duración que no puede ser: casi siempre se olvidó terminarlo. */
export const oddTime = (w: Workout) => !w.route && !w.sure && w.end - w.start > LONG + HOUR;
/** Corregir la hora de un entreno que ya está en el historial. */
export async function fixHours(id: string) {
  const w = workouts.value[id]; if (!w) return; const u = usual(w.rid, w.items), odd = oddTime(w), last = w.last && w.last > w.start && w.last - w.start < 2 * LONG ? w.last + MIN : 0, now = w.end - w.start;
  const guesses: (Guess | false)[] = [!!last && { label: `Última serie, ${fmtTime(last)}`, start: w.start, end: last }, u.known && { label: `Lo de siempre, ${duration(u.ms)}`, start: w.start, end: w.start + u.ms }, !odd && { label: 'Como está', start: w.start, end: w.end }], best = odd ? last || w.start + u.ms : w.end;
  const v = await askHours({ title: odd ? '¿A qué hora terminó?' : 'Hora y duración', text: odd ? `«${nice(w.name)}» quedó en ${duration(now)}: parece que se te olvidó terminarlo.` : undefined, start: w.start, end: best, guesses, ok: 'Guardar', day: true }); if (!v || v === 'no') return;
  const old = workouts.value[id]; if (!old) return; saveWorkout({ ...old, start: v.start, end: v.end, ...(old.last ? { last: Math.max(v.start, Math.min(old.last, v.end)) } : {}), sure: true }); toast('Hora corregida', 'Deshacer', () => saveWorkout(old));
}
