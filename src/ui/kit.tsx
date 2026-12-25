/** Piezas comunes: botones, avisos, menús, interruptores y números que se mueven. */
import { signal } from '@preact/signals';
import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { cap, dayKey, fmtKg } from '../core/util';
import { Icon } from './icons';
import { buzz, calm, play, S } from './motion';
import { close, openSheet, useLayer } from './nav';
export { Icon };

export const cx = (...a: (string | number | false | null | undefined)[]) => a.filter(Boolean).join(' ');
type Btn = Omit<JSX.IntrinsicElements['button'], 'icon'> & { kind?: 'main' | 'soft' | 'ghost' | 'bad' | 'paper'; icon?: string; big?: boolean; wide?: boolean; children?: ComponentChildren };
export function Button({ kind = 'soft', icon, big, wide, children, class: c, ...p }: Btn) { return <button type="button" {...p} class={cx('btn', 'b-' + kind, big && 'big', wide && 'wide', !children && 'only', c as string)}>{icon && <Icon n={icon} s={big ? 24 : 21} />}{children != null && <span>{children}</span>}</button>; }
export const IconButton = ({ icon, label, class: c, s = 24, ...p }: { icon: string; label: string; s?: number } & Omit<JSX.IntrinsicElements['button'], 'icon'>) => <button type="button" aria-label={label} {...p} class={cx('ib', c as string)}><Icon n={icon} s={s} /></button>;

/** Barra superior de una página. */
export function PageTop({ title, right, onBack, icon = 'back', clear, children }: { /** transparente hasta que se baja la página */ clear?: boolean; title?: ComponentChildren; right?: ComponentChildren; onBack?: () => void; icon?: string; children?: ComponentChildren }) {
  const l = useLayer(); return <header class={cx('ptop', clear && 'clear')}><IconButton icon={icon} label="Volver" onClick={() => (onBack ? onBack() : close(l || undefined))} /><div class="pt-t">{title}{children}</div><div class="pt-r">{right}</div></header>;
}
export function SheetTop({ title, text, right }: { title: ComponentChildren; text?: ComponentChildren; right?: ComponentChildren }) { return <header class="stop"><div><h2>{title}</h2>{text && <p>{text}</p>}</div>{right}</header>; }
export const Section = ({ title, right, children, class: c }: { title?: ComponentChildren; right?: ComponentChildren; children: ComponentChildren; class?: string }) => <section class={cx('sec', c)}>{title && <header class="sec-h"><h2>{title}</h2>{right}</header>}{children}</section>;
export const Empty = ({ title, text, children }: { title: string; text: string; children?: ComponentChildren }) => <div class="empty"><h3>{title}</h3><p>{text}</p>{children && <div class="row wrap">{children}</div>}</div>;

export function Segments<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  const i = Math.max(0, options.findIndex(o => o[0] === value)); return <div class="segs" role="tablist" aria-label={label} style={{ '--n': options.length, '--i': i }}><i />{options.map(([v, t]) => <button type="button" role="tab" aria-selected={v === value} onClick={() => { if (v !== value) { buzz('tap'); onChange(v); } }}>{t}</button>)}</div>;
}
export const Chip = ({ on, children, onClick, icon, label }: { on?: boolean; children?: ComponentChildren; onClick?: () => void; icon?: string; label?: string }) => <button type="button" class={cx('chip', on && 'on')} aria-pressed={!!on} aria-label={label} onClick={() => { buzz('tap'); onClick?.(); }}>{icon && <Icon n={icon} s={18} />}{children}</button>;
export const Switch = ({ on, onChange, label, text }: { on: boolean; onChange: (v: boolean) => void; label: string; text?: ComponentChildren }) => <button type="button" class="line" role="switch" aria-checked={on} onClick={() => { buzz('tap'); onChange(!on); }}><span class="li-t"><b>{label}</b>{text && <small>{text}</small>}</span><i class={cx('sw', on && 'on')} /></button>;
export const Line = ({ label, text, value, onClick, icon, bad, children }: { label: ComponentChildren; text?: ComponentChildren; value?: ComponentChildren; onClick?: () => void; icon?: string; bad?: boolean; children?: ComponentChildren }) => <button type="button" class={cx('line', bad && 'bad')} onClick={onClick}>{icon && <Icon n={icon} s={22} />}<span class="li-t"><b>{label}</b>{text && <small>{text}</small>}</span>{value != null && <em>{value}</em>}{children}</button>;
export function Stepper({ value, onChange, step = 1, min = 0, max = 999, show = fmtKg, label }: { value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; show?: (v: number) => string; label: string }) {
  const go = (d: number) => { const v = Math.min(max, Math.max(min, Math.round((value + d) * 100) / 100)); if (v !== value) { buzz('key'); onChange(v); } }; return <div class="stepper" role="group" aria-label={label}><button type="button" aria-label="Menos" onClick={() => go(-step)}><Icon n="minus" s={20} /></button><b>{show(value)}</b><button type="button" aria-label="Más" onClick={() => go(step)}><Icon n="plus" s={20} /></button></div>;
}
export function TextField({ value, onInput, label, placeholder, area, max = 200, auto }: { value: string; onInput: (v: string) => void; label: string; placeholder?: string; area?: boolean; max?: number; auto?: boolean }) {
  const r = useRef<any>(null); useEffect(() => { if (auto) setTimeout(() => r.current?.focus(), 260); }, []); const p = { ref: r, value, placeholder, maxLength: max, 'aria-label': label, onInput: (e: any) => onInput(e.currentTarget.value) }; return <label class="tf"><span>{label}</span>{area ? <textarea rows={3} {...p} /> : <input type="text" autocomplete="off" enterkeyhint="done" onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur(); }} {...p} />}</label>;
}

// ---- avisos ----
interface Toast { id: number; text: string; act?: string; fn?: () => void; gold?: boolean }
const toastS = signal<Toast | null>(null); let tt = 0, ti = 0;
export function toast(text: string, act?: string, fn?: () => void, gold?: boolean) { clearTimeout(tt); toastS.value = { id: ++ti, text, act, fn, gold }; tt = window.setTimeout(() => (toastS.value = null), act ? 6000 : 2800); }
/** ¿Hay un mensaje a la vista? Un recordatorio nunca reemplaza a uno que ofrece deshacer. */
export const toastOn = () => !!toastS.peek();
export const clearToast = () => { clearTimeout(tt); toastS.value = null; };
export function Toasts() {
  const t = toastS.value, r = useRef<HTMLDivElement>(null); useLayoutEffect(() => { if (t) play(r.current, { transform: ['translateY(24px) scale(.94)', 'none'], opacity: [0, 1] }, S.bounce); }, [t?.id]);
  return <div class="toasts" role="status" aria-live="polite">{t && <div class={cx('toast', t.gold && 'gold')} ref={r}><span>{t.text}</span>{t.act && <button type="button" onClick={() => { t.fn?.(); toastS.value = null; }}>{t.act}</button>}</div>}</div>;
}

// ---- preguntas y menús ----
export interface Choice { label: string; text?: string; icon?: string; value: string; bad?: boolean; main?: boolean; on?: boolean }
export function ask(title: string, text: string | undefined, options: Choice[]): Promise<string | null> {
  return new Promise(res => { let v: string | null = null; const l = openSheet(() => <div class="ask"><SheetTop title={title} text={text} /><div class="ask-b">{options.map(o => <Button wide big kind={o.bad ? 'bad' : o.main ? 'main' : 'soft'} onClick={() => { v = o.value; close(l); }}>{o.label}</Button>)}</div></div>, { onClose: () => setTimeout(() => res(v), 10), label: title }); });
}
export function menu(title: string, options: (Choice | null | false | undefined)[], text?: string): Promise<string | null> {
  return new Promise(res => { let v: string | null = null; const l = openSheet(() => <><SheetTop title={title} text={text} /><div class="menu" data-scroll>{(options.filter(Boolean) as Choice[]).map(o => <Line label={o.label} text={o.text} icon={o.icon} bad={o.bad} onClick={() => { buzz('tap'); v = o.value; close(l); }}>{o.on && <Icon n="check" s={22} />}</Line>)}</div></>, { onClose: () => setTimeout(() => res(v), 10), label: title }); });
}
export function prompt(title: string, value: string, o: { text?: string; label?: string; placeholder?: string; area?: boolean; ok?: string } = {}): Promise<string | null> {
  return new Promise(res => { let v: string | null = null; const B = () => { const [t, set] = useState(value); return <form class="ask" onSubmit={e => { e.preventDefault(); v = t; close(l); }}><SheetTop title={title} text={o.text} /><TextField auto label={o.label || title} value={t} onInput={set} placeholder={o.placeholder} area={o.area} max={o.area ? 600 : 80} /><Button kind="main" big wide type="submit">{o.ok || 'Guardar'}</Button></form>; }; const l = openSheet(() => <B />, { onClose: () => setTimeout(() => res(v), 10), label: title }); });
}

// ---- números ----
/** Cifras que ruedan al cambiar, como un contador de máquina. */
export function Roll({ v, class: c }: { v: string; class?: string }) {
  return <span class={cx('roll', c)} aria-label={v}>{[...v].map((ch, i) => { const k = v.length - i; return /\d/.test(ch) ? <span class="rd" key={'d' + k} aria-hidden="true"><i style={{ transform: `translateY(${-ch}0%)` }}>0<br />1<br />2<br />3<br />4<br />5<br />6<br />7<br />8<br />9</i></span> : <span key={'s' + k + ch} aria-hidden="true">{ch}</span>; })}</span>;
}
/** Cuenta desde cero hasta el valor la primera vez que se ve. */
export function CountUp({ to, show, ms = 900, delay = 0 }: { to: number; show: (n: number) => string; ms?: number; delay?: number }) {
  const [v, set] = useState(calm() ? to : 0); useEffect(() => { if (calm()) { set(to); return; } let r = 0; const t0 = performance.now() + delay, f = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); set(to * (1 - (1 - k) ** 4)); if (k < 1) r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [to]); return <>{show(v)}</>;
}
/** «El peso se ve en la letra»: mientras más cerca de tu máximo, más ancha y negra es la cifra. */
export const heft = (rel: number | null | undefined): Record<string, string> => { const k = rel == null ? 0.45 : Math.min(1, Math.max(0, (rel - 0.4) / 0.5)); return { fontVariationSettings: `"wght" ${Math.round(320 + 580 * k)}, "wdth" ${Math.round(84 + 41 * k)}` }; };

// ---- reloj compartido ----
export const now = signal(Date.now()); let clockN = 0, clockT = 0;
/** Vuelve a dibujar cada segundo mientras algo en pantalla lo necesite. */
export function useClock() { useEffect(() => { if (!clockN++) { now.value = Date.now(); clockT = window.setInterval(() => (now.value = Date.now()), 500); } return () => { if (!--clockN) clearInterval(clockT); }; }, []); return now.value; }

/** Día de hoy. Cambia solo a medianoche o al volver a la app. */
export const today = signal(dayKey(Date.now())); const turn = () => { const k = dayKey(Date.now()); if (k !== today.peek()) today.value = k; }; setInterval(turn, 30000); document.addEventListener('visibilitychange', turn);

/** Nombre de rutina para mostrar: sin los días entre paréntesis y sin gritar en mayúsculas. */
export function nice(n: string): string { let t = n.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim() || n.trim(); if (t.length > 3 && t === t.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3}/.test(t)) t = cap(t.toLowerCase()); return t; }
/** Los nombres cortos van más grandes, como en un cartel. */
export const fit = (t: string) => ({ '--k': Math.max(1, Math.min(1.75, 9 / Math.max(...t.split(' ').map(w => w.length), t.length * 0.62))).toFixed(2) });
export function useEvent(target: EventTarget, type: string, fn: (e: any) => void) { const f = useRef(fn); f.current = fn; useEffect(() => { const h = (e: any) => f.current(e); target.addEventListener(type, h); return () => target.removeEventListener(type, h); }, []); }
