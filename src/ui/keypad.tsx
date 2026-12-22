/** Teclado propio para anotar pesos y repeticiones: teclas grandes, discos por lado y saltos de peso. */
import { signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { barOf, platesFor } from '../core/coach';
import type { Exercise } from '../core/exercises';
import type { Field } from '../core/types';
import { clamp, fmtKg, round } from '../core/util';
import { prefs, profile } from '../data/store';
import { buzz, play, S } from './motion';
import { closeKey, hasKey, openGhost } from './nav';
import { cx, Icon } from './kit';

export interface PadTarget { id: string; field: Field; ex: Exercise; title: string; value?: number; ghost?: number; prev?: number; step: number; set: (v: number | undefined) => void; next?: () => void; nextLabel: string; done?: boolean; rir?: number; setRir?: (v: number | undefined) => void }
export const pad = signal<PadTarget | null>(null), typed = signal<string | null>(null);
let make: ((id: string) => PadTarget | null) | null = null;
/** Abre el teclado en una celda. `build` arma la celda por su id, siempre con datos frescos. */
export function openPad(id: string, build: (id: string) => PadTarget | null) { make = build; const t = build(id); if (!t) return closePad(); pad.value = t; typed.value = null; buzz('key'); if (!hasKey('pad')) openGhost(() => { pad.value = null; typed.value = null; }, 'pad'); }
export function closePad() { if (hasKey('pad')) closeKey('pad'); else pad.value = null; typed.value = null; }
export const refreshPad = () => { if (pad.value && make) { const t = make(pad.value.id); if (t) pad.value = t; else closePad(); } };
const DEC: Record<Field, boolean> = { kg: true, km: true, mins: true, reps: false, secs: false }, STEP: Record<Field, number> = { kg: 2.5, reps: 1, secs: 5, mins: 1, km: 0.1 }, MAX: Record<Field, number> = { kg: 999, reps: 999, secs: 7200, mins: 600, km: 300 }, UNIT: Record<Field, string> = { kg: 'kg', reps: 'reps', secs: 's', mins: 'min', km: 'km' };

export function Keypad() {
  const t = pad.value, r = useRef<HTMLDivElement>(null), was = useRef(false), [lb, setLb] = useState(false), [run, setRun] = useState(0), [, tick] = useState(0);
  useLayoutEffect(() => { document.documentElement.classList.toggle('pad-on', !!t); if (t && !was.current) play(r.current, { transform: ['translateY(100%)', 'none'] }, S.snap); was.current = !!t; if (t) requestAnimationFrame(() => document.querySelector(`[data-cell="${CSS.escape(t.id)}"]`)?.closest('[data-row]')?.scrollIntoView({ block: 'center', behavior: 'smooth' })); }, [t?.id]);
  useEffect(() => { setRun(0); if (t?.field !== 'kg') setLb(false); }, [t?.id]);
  useEffect(() => { if (!run) return; const i = setInterval(() => tick(x => x + 1), 200); return () => clearInterval(i); }, [run]);
  const f = t?.field || 'kg', step = f === 'kg' ? t?.step || 2.5 : STEP[f], cur = t ? t.value ?? t.ghost : undefined;
  const put = (v: number | undefined) => { if (!t) return; const x = v == null ? undefined : clamp(v, 0, MAX[f]); t.set(x); refreshPad(); };
  const key = (k: string) => { if (!t) return; buzz('key'); let s = typed.value ?? ''; if (k === 'del') { s = typed.value == null ? (t.value != null ? String(t.value).replace('.', ',') : '') : s; s = s.slice(0, -1); } else if (k === ',') { if (!DEC[f] || s.includes(',')) return; s = (s || '0') + ','; } else { if (s.replace(/\D/g, '').length >= 4 || /,\d\d$/.test(s)) return; s = s === '0' ? k : s + k; } typed.value = s; const n = s ? parseFloat(s.replace(',', '.')) : undefined; put(n == null || Number.isNaN(n) ? undefined : lb ? round(n * 0.45359237, 0.5) : n); };
  const bump = (d: number) => { buzz('key'); typed.value = null; const b = cur ?? 0; put(round(Math.max(0, b + d * step), 0.01)); }, go = () => { buzz('tap'); typed.value = null; t?.next?.(); };
  useEffect(() => { const h = (e: KeyboardEvent) => { if (!pad.value || e.ctrlKey || e.metaKey || (e.target as HTMLElement)?.matches?.('input,textarea')) return; if (/^\d$/.test(e.key)) key(e.key); else if (e.key === ',' || e.key === '.') key(','); else if (e.key === 'Backspace') key('del'); else if (e.key === 'Enter' || e.key === 'Tab') go(); else if (e.key === 'ArrowUp') bump(1); else if (e.key === 'ArrowDown') bump(-1); else return; e.preventDefault(); }; addEventListener('keydown', h); return () => removeEventListener('keydown', h); });
  if (!t) return null; const bar = f === 'kg' ? barOf(t.ex, prefs(t.ex.id), profile.value.bar) : 0, pl = bar && cur ? platesFor(cur, bar, profile.value.plates) : null, sec = run ? Math.round((Date.now() - run) / 1000) : 0, K = (k: string, c?: any) => <button type="button" class="k" onClick={() => key(k)}>{c || k}</button>;
  return <div class="pad" ref={r} data-nodrag role="group" aria-label={`Teclado: ${t.title}`} onPointerDown={e => { if ((e.target as Element).closest('button')) (e.target as Element).closest('button')!.classList.add('dn'); }} onPointerUp={e => (e.currentTarget as Element).querySelectorAll('.dn').forEach(b => b.classList.remove('dn'))} onPointerCancel={e => (e.currentTarget as Element).querySelectorAll('.dn').forEach(b => b.classList.remove('dn'))}>
    <div class="pad-i">{f === 'kg' && pl && !lb ? <div class="plates" aria-label={`Por lado: ${pl.side.map(fmtKg).join(', ') || 'sin discos'}`}>{pl.rest < 0 ? <span>Menos que la barra de {fmtKg(bar)} kg</span> : pl.side.length ? <>{pl.side.map(p => <i style={{ '--h': 40 + Math.min(60, p * 2.400) + '%' }} class={cx(p >= 15 && 'big')}>{fmtKg(p)}</i>)}<span>por lado{pl.rest ? `, faltan ${fmtKg(pl.rest)} kg` : ''}</span></> : <span>Solo la barra de {fmtKg(bar)} kg</span>}</div>
      : f === 'secs' ? <button type="button" class={cx('watch', !!run && 'on')} onClick={() => { buzz('ok'); if (run) { put(sec); setRun(0); } else setRun(Date.now()); }}><Icon n={run ? 'pause' : 'play'} s={18} />{run ? `${sec} s, tocar para parar` : 'Cronómetro'}</button>
      : f === 'reps' && t.setRir ? <div class="rir"><span>Te quedaban</span>{[0, 1, 2, 3, 4].map(n => <button type="button" class={cx(t.rir === n && 'on')} aria-pressed={t.rir === n} onClick={() => { buzz('key'); t.setRir!(t.rir === n ? undefined : n); refreshPad(); }}>{n === 4 ? '4+' : n}</button>)}</div> : <span class="pad-t">{t.title}</span>}
      <button type="button" class="ib" aria-label="Cerrar teclado" onClick={closePad}><Icon n="down" s={22} /></button></div>
    <div class="keys">{K('1')}{K('2')}{K('3')}<button type="button" class="k alt" aria-label={`Bajar ${fmtKg(step)}`} onClick={() => bump(-1)}>−{fmtKg(step)}</button>{K('4')}{K('5')}{K('6')}<button type="button" class="k alt" aria-label={`Subir ${fmtKg(step)}`} onClick={() => bump(1)}>+{fmtKg(step)}</button>{K('7')}{K('8')}{K('9')}<button type="button" class="k alt" aria-label="Borrar" onClick={() => key('del')}><svg width="28" height="22" viewBox="0 0 28 22" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h16v16H9l-7-8zM13 8l6 6M19 8l-6 6" /></svg></button>
      {DEC[f] ? K(',') : <button type="button" class="k alt sm" disabled={t.prev == null} onClick={() => { buzz('key'); typed.value = null; put(t.prev); }}>Como antes</button>}{K('0')}{f === 'kg' ? <button type="button" class={cx('k alt sm', lb && 'on')} aria-pressed={lb} aria-label="Escribir en libras" onClick={() => { buzz('key'); typed.value = null; setLb(!lb); }}>lb</button> : <span class="k alt sm" aria-hidden="true">{UNIT[f]}</span>}<button type="button" class={cx('k go', t.done && 'done')} onClick={go}>{t.nextLabel}</button></div>
    {lb && <p class="pad-lb">Escribe en libras y se guarda en kilos.</p>}</div>;
}
