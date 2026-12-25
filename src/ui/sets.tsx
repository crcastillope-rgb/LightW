/** Tabla de series. Sirve para entrenar, para corregir un entreno pasado y para armar una rutina. */
import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { stepOf } from '../core/coach';
import { e1rm, lastSets, sameSet } from '../core/stats';
import { fieldsOf } from '../core/exercises';
import type { Field, SetData, SetKind } from '../core/types';
import { fmtKg, fmt1 } from '../core/util';
import { ex, index, kgNum, prefs, profile, unit } from '../data/store';
import { changeUnit, ghost, setTag, setText } from '../data/session';
import { buzz, play, S, shake } from './motion';
import { openPad, pad, typed } from './keypad';
import { cx, heft, Icon, menu } from './kit';

type Item = { ex: string; sets: (SetData & { ok?: boolean; plan?: SetData })[] };
export interface SetsApi { ns: string; mode: 'live' | 'edit' | 'plan'; item: (i: number) => Item | undefined; skip?: string; before?: number; set: (i: number, j: number, f: Field | 'rir', v: number | undefined) => void; kind: (i: number, j: number, k: SetKind) => void; remove: (i: number, j: number) => void; toggle?: (i: number, j: number, row: HTMLElement | null) => void; pr?: (i: number, j: number) => boolean }
export const FIELD_NAMES: Record<Field, string> = { kg: 'kg', reps: 'reps', secs: 'segundos', mins: 'minutos', km: 'km' };
const LONG: Record<Field, string> = { kg: 'Peso', reps: 'Repeticiones', secs: 'Segundos', mins: 'Minutos', km: 'Kilómetros' };
const idOf = (a: SetsApi, i: number, j: number, f: Field) => `${a.ns}:${i}.${j}.${f}`;

export function edit(a: SetsApi, i: number, j: number, f: Field) {
  openPad(idOf(a, i, j, f), id => {
    const [, p] = id.split(':'), [I, J, F] = p.split('.') as [string, string, Field], ii = +I, jj = +J, it = a.item(ii), s = it?.sets[jj]; if (!it || !s) return null; const e = ex(it.ex), fs = fieldsOf(e), last = fs.indexOf(F) === fs.length - 1, h = index.value.byEx.get(it.ex) || [], prev = sameSet(lastSets(index.value, it.ex, a.skip, a.before)?.sets, it.sets, jj), live = a.mode === 'live' && !s.ok, more = jj + 1 < it.sets.length, none = live && F === 'kg' && !last && s.kg == null && ghost(it as any, jj, F) == null;
    return { id, field: F, ex: e, title: `${LONG[F]}, ${setTag(it.sets, jj, true)}`, u: unit(it.ex), setU: u => changeUnit(it.ex, u), value: s[F], ghost: a.mode === 'live' ? ghost(it as any, jj, F) : undefined, prev: prev?.[F], step: stepOf(e, h, prefs(it.ex), unit(it.ex)), set: v => a.set(ii, jj, F, v), rir: s.rir, setRir: profile.value.rir && a.mode !== 'plan' && F === 'reps' && s.kind !== 'warmup' ? v => a.set(ii, jj, 'rir', v) : undefined, done: last && live, nextLabel: last ? (live ? 'Hecha' : more && a.mode !== 'live' ? 'Siguiente' : 'Listo') : none ? 'Sin peso' : 'Siguiente',
      next: () => { if (none) a.set(ii, jj, 'kg', 0); if (!last) return edit(a, ii, jj, fs[fs.indexOf(F) + 1]); if (live) { const row = document.querySelector<HTMLElement>(`[data-row="${a.ns}:${ii}.${jj}"]`); a.toggle!(ii, jj, row); return; } if (more && a.mode !== 'live') return edit(a, ii, jj + 1, fs[0]); openPad('', () => null); } };
  });
}
export async function kindMenu(a: SetsApi, i: number, j: number) {
  const s = a.item(i)!.sets[j], v = await menu(`Tipo de ${setTag(a.item(i)!.sets, j, true)}`, [{ value: 'normal', label: 'Serie normal', on: s.kind === 'normal' }, { value: 'warmup', label: 'Calentamiento', text: 'No cuenta para tus récords ni para el volumen', on: s.kind === 'warmup' }, { value: 'failure', label: 'Al fallo', text: 'Llegaste a no poder otra repetición', on: s.kind === 'failure' }, { value: 'drop', label: 'Drop set', text: 'Bajas el peso y sigues sin descansar', on: s.kind === 'drop' }, { value: 'x', label: 'Borrar esta serie', icon: 'trash', bad: true }]);
  if (v === 'x') a.remove(i, j); else if (v) a.kind(i, j, v as SetKind);
}
export function SetTable({ a, i, children }: { a: SetsApi; i: number; children?: ComponentChildren }) {
  const it = a.item(i); if (!it) return null; const e = ex(it.ex), fs = fieldsOf(e), prev = a.mode === 'plan' ? null : lastSets(index.value, it.ex, a.skip, a.before), top = index.value.best.get(it.ex), one = top?.set ? e1rm((top.set.kg || 0) + 0, top.set.reps) : 0, on = pad.value;
  return <div class={cx('sets', 'm-' + a.mode, 'f' + fs.length)}><div class="set-h" aria-hidden="true"><span>Serie</span>{a.mode !== 'plan' && <span>Antes</span>}{fs.map(f => <span>{f === 'kg' ? (e.metric === 'body' ? '+ ' : '') + unit(it.ex) : FIELD_NAMES[f]}</span>)}{a.mode === 'live' && <span />}</div>
    {it.sets.map((s, j) => { const p = prev ? sameSet(prev.sets, it.sets, j) : null, gold = !!s.ok && !!a.pr?.(i, j); return <Row key={j} {...{ a, i, j, s, fs, p, gold, one, on: on?.id.startsWith(`${a.ns}:${i}.${j}.`) ? on.field : null, e, it }} />; })}{children}</div>;
}
function Row({ a, i, j, s, fs, p, gold, one, on, e, it }: any) {
  const r = useRef<HTMLDivElement>(null), done = a.mode === 'live' && s.ok;
  return <div class={cx('set', done && 'ok', gold && 'pr', on && 'act', 'k-' + s.kind)} ref={r} data-row={`${a.ns}:${i}.${j}`}>
    <button type="button" class="kind" aria-label={`${setTag(it.sets, j, true)}. Cambiar tipo o borrar`} onClick={() => kindMenu(a, i, j)}>{setTag(it.sets, j)}</button>
    {a.mode !== 'plan' && (p ? <button type="button" class="prev" aria-label={`La vez anterior: ${setText(e, p)}. Tocar para copiar`} disabled={done} onClick={() => { buzz('tap'); for (const f of fs) a.set(i, j, f, p[f]); play(r.current, { opacity: [0.5, 1] }, 240); }}>{setText(e, p, 'bare').replace(' reps', '')}</button> : <span class="prev">–</span>)}
    {fs.map((f: Field) => { const v = s[f], g = v == null && a.mode === 'live' ? ghost(it, j, f) : undefined, x = v ?? g, act = on === f, txt = act && typed.value ? typed.value : x == null ? '' : f === 'kg' ? kgNum(x, it.ex) : f === 'km' ? fmtKg(x) : fmt1(x); return <button type="button" class={cx('cell', act && 'on', v == null && 'gh')} data-cell={`${a.ns}:${i}.${j}.${f}`} aria-label={`${LONG[f]}, ${setTag(it.sets, j, true)}: ${txt || 'sin anotar'}`} onClick={() => edit(a, i, j, f)} style={f === 'kg' && x ? heft(one ? x / one : null) : undefined}>{txt || <i>–</i>}</button>; })}
    {a.mode === 'live' && <button type="button" class="ck" aria-pressed={!!s.ok} aria-label={s.ok ? 'Desmarcar serie' : 'Marcar serie como hecha'} onClick={() => a.toggle(i, j, r.current)}><Icon n="check" s={26} w={3.2} /></button>}</div>;
}
/** Golpe de timbre al marcar una serie. */
export function stamp(row: HTMLElement | null, gold = false) { if (!row) return; play(row, { transform: ['scale(1.07) rotate(-.6deg)', 'none'] }, S.stamp)?.finished.then(x => x.cancel()).catch(() => {}); if (gold) row.animate([{ boxShadow: '0 0 0 0 #ffc55599' }, { boxShadow: '0 0 0 22px #ffc55500' }], { duration: 700, easing: 'ease-out' }); }
export { shake };
