/** Objetivos: ponerse uno, ver cuánto falta y celebrarlo cuando se cumple. */
import { useState } from 'preact/hooks';
import { stepOf } from '../core/coach';
import { goalState, goalText, meets, type GoalState } from '../core/goals';
import type { Goal } from '../core/types';
import { fromUnit, toUnit } from '../core/units';
import { ago, fmtKg, round, uid } from '../core/util';
import { ex, index, kgText, patchProfile, prefs, profile, unit } from '../data/store';
import { Button, Icon, menu, PageTop, Section, SheetTop, Stepper, toast } from '../ui/kit';
import { buzz } from '../ui/motion';
import { close, openPage, openSheet, useLayer } from '../ui/nav';
import { Pic } from '../ui/pic';
import { openExercise, pickExercises } from './exercises';
import { openShare } from './share';

const list = () => profile.value.goals || [], put = (l: Goal[]) => patchProfile({ goals: l.length ? l : undefined });
export const goalStates = (): GoalState[] => list().map(g => goalState(g, index.value, ex, unit(g.ex))).sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || b.k - a.k);
/** Fila con la barra que se llena a medida que te acercas. */
export function GoalRow({ s, onClick }: { s: GoalState; onClick?: () => void }) { return <button type="button" class={'gl' + (s.done ? ' ok' : '')} onClick={onClick || (() => goalMenu(s))}><Pic e={s.e} /><span><small>{s.e.name}</small><b>{s.text}</b><i style={{ '--k': s.k }} /><small>{s.done ? `Cumplido ${ago(s.done.t)}` : s.left}</small></span>{s.done && <Icon n="check" s={26} w={3.4} />}</button>; }
export function GoalsSection() {
  const l = goalStates().filter(s => !s.done || Date.now() - s.done.t < 7 * 864e5); if (!l.length) return index.value.list.length < 3 ? null : <Section title="Objetivos"><button type="button" class="gl new" onClick={() => void newGoal()}><i><Icon n="flag" s={26} /></i><span><b>Ponte un objetivo</b><small>Por ejemplo, 100 kg en press de banca. Te digo cuánto falta y lo celebramos cuando llegues.</small></span></button></Section>;
  return <Section title="Objetivos" right={<Button kind="ghost" onClick={openGoals}>{list().length > l.length || l.length > 3 ? 'Ver todos' : 'Agregar'}</Button>}><div class="gls">{l.slice(0, 3).map(s => <GoalRow s={s} key={s.g.id} />)}</div></Section>;
}
export const openGoals = () => openPage(() => { const l = goalStates(), a = l.filter(s => !s.done), b = l.filter(s => s.done); return <><PageTop title={<h2>Objetivos</h2>} /><div class="body has-bar">{a.length > 0 && <div class="gls">{a.map(s => <GoalRow s={s} key={s.g.id} />)}</div>}{!l.length && <p class="lead">Elige un ejercicio y el peso, las repeticiones o el tiempo al que quieres llegar.</p>}{b.length > 0 && <Section title="Cumplidos"><div class="gls">{b.map(s => <GoalRow s={s} key={s.g.id} />)}</div></Section>}</div><div class="bar on"><Button kind="main" big wide icon="plus" onClick={() => void newGoal()}>Nuevo objetivo</Button></div></>; }, { key: 'goals', label: 'Objetivos' });
async function goalMenu(s: GoalState) {
  const v = await menu(`${s.e.name}: ${s.text}`, [s.done ? { value: 'share', label: 'Compartirlo', icon: 'share' } : null, s.done ? { value: 'next', label: 'Ponerme uno más alto', icon: 'up' } : { value: 'edit', label: 'Cambiar el objetivo', icon: 'edit' }, { value: 'see', label: 'Ver mi progreso en el ejercicio', icon: 'progreso' }, { value: 'del', label: 'Quitar el objetivo', icon: 'trash', bad: true }]);
  if (v === 'share') openShare({ kind: 'objetivo', id: s.g.id }); else if (v === 'edit') edit(s.g.ex, s.g); else if (v === 'next') edit(s.g.ex); else if (v === 'see') openExercise(s.g.ex); else if (v === 'del') { const old = list(); put(old.filter(g => g.id !== s.g.id)); toast('Objetivo quitado', 'Deshacer', () => put(old)); }
}
export async function newGoal(id?: string) { const p = id ? [id] : await pickExercises({ title: '¿En qué ejercicio?' }); if (p?.[0]) { if (ex(p[0]).metric === 'cardio') { toast('Por ahora los objetivos son de fuerza o tiempo'); return; } edit(p[0]); } }
/** Parte desde tu mejor marca y propone el siguiente número redondo. */
function edit(id: string, old?: Goal) {
  const e = ex(id), h = index.value.byEx.get(id) || [], b = index.value.best.get(id), u = unit(id), st = Math.max(0.5, stepOf(e, h, prefs(id), u)), top = h[0]?.best, B = () => {
    const layer = useLayer(), [w, setW] = useState(old?.kg != null ? toUnit(old.kg, u) : e.metric === 'weight' ? round(toUnit(b?.kg || 0, u) * 1.08 + st, st) || (u === 'lb' ? 45 : 20) : 0), kg = fromUnit(w, u), [reps, setReps] = useState(old?.reps ?? (e.metric === 'body' ? Math.max(1, (b?.reps || 5) + 3) : Math.min(8, top?.reps || 5))), [secs, setSecs] = useState(old?.secs ?? Math.max(30, Math.round(((b?.secs || 30) * 1.25) / 5) * 5));
    const g: Goal = { id: old?.id || 'g' + uid(), ex: id, created: old?.created || Date.now(), ...(e.metric === 'time' ? { secs } : { reps, ...(kg ? { kg } : {}) }) }, had = h.find(x => x.sets.some(s => meets(g, s)));
    return <><SheetTop title={old ? 'Cambiar objetivo' : 'Nuevo objetivo'} text={e.name} right={<Pic e={e} />} /><p class="gl-big">{goalText(g, e, u)}</p><div class="menu">{e.metric === 'time' ? <div class="line"><span class="li-t"><b>Tiempo</b></span><Stepper label="Segundos" value={secs} step={5} min={5} max={3600} show={v => `${v} s`} onChange={setSecs} /></div> : <><div class="line"><span class="li-t"><b>{e.metric === 'body' ? 'Lastre' : 'Peso'}</b>{b && b.kg > 0 && <small>Tu máximo: {kgText(b.kg, id)}</small>}</span><Stepper label="Peso" value={w} step={st} min={e.metric === 'body' ? 0 : st} max={u === 'lb' ? 1400 : 600} show={v => `${fmtKg(v)} ${u}`} onChange={setW} /></div><div class="line"><span class="li-t"><b>Repeticiones</b></span><Stepper label="Repeticiones" value={reps} min={1} max={100} show={String} onChange={setReps} /></div></>}</div>
      {had && <p class="note">Ya hiciste esto {ago(had.t)}. Prueba con un número más alto.</p>}<div class="ask-b"><Button kind="main" big wide disabled={!!had} onClick={() => { put([...list().filter(x => x.id !== g.id), g]); buzz('ok'); close(layer!); toast('Objetivo guardado'); }}>Guardar objetivo</Button></div></>;
  }; openSheet(() => <B />, { label: 'Objetivo' });
}
