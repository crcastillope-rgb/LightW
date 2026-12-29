/** Un entreno guardado: nota, récords, músculos y series. Es la pantalla del cierre y también la del historial. */
import { useMemo } from 'preact/hooks';
import { amount, during } from '../core/agua';
import { gradeOf, gradeText, gradeWhy, gradeWord } from '../core/grade';
import { goalsOf } from '../core/goals';
import { isWork, score, workSets } from '../core/stats';
import type { Workout } from '../core/types';
import { dayKey, cap, clone, duration, fmt0, fmtDate, fmtTime, plural, uid } from '../core/util';
import { bodyWeight, ex, index, nextOrder, profile, removeWorkout, routines, saveRoutine, saveWorkout, unit, volText, water, workouts } from '../data/store';
import { applyToRoutine, differs, setText } from '../data/session';
import { BodyMap } from '../ui/bodymap';
import { Button, CountUp, Icon, IconButton, PageTop, Section, Title, ask, cx, menu, nice, prompt, toast } from '../ui/kit';
import { Keypad, pad } from '../ui/keypad';
import { close, openPage, useLayer } from '../ui/nav';
import { Pic } from '../ui/pic';
import { SetTable, type SetsApi } from '../ui/sets';
import { openExercise, pickExercises } from './exercises';
import { startItems } from './logger';
import { onTime, platesOf } from '../core/motiva';
import { infoOf } from '../games/lista';
import { DayBar } from '../games/rest';
import { dropPhoto, usePhoto } from '../data/photos';
import { prText, workPaint } from '../share/cards';
import { photoFor } from './camera';
import { DuoBlock } from './duo';
import { composeCard, socialOn } from './community';
import { GoalRow } from './goals';
import { fixHours, oddTime } from './hora';
import { WeekCard } from './liga';
import { RouteSummary } from './ruta';
import type { Trip } from './rutas';
import { openShare } from './share';

export const openSummary = (id: string, fresh = false, from?: Element | null) => openPage(() => { const w = workouts.value[id]; return w?.route ? <RouteSummary w={w as Trip} fresh={fresh} /> : <Summary id={id} fresh={fresh} />; }, { key: 'wo:' + id, from, label: 'Entreno', cls: fresh ? 'fresh' : '' });
/** Abre lo que hubo un día; si fueron varios entrenos, pregunta cuál. */
export async function openDay(l: Workout[], from?: Element | null) { if (l.length < 2) return openSummary(l[0].id, false, from); const v = await menu(cap(fmtDate(l[0].start, { weekday: 'long', day: 'numeric', month: 'long' })), [...l].reverse().map(w => ({ value: w.id, label: nice(w.name), text: `${fmtTime(w.start)}, ${duration(w.end - w.start)}` }))); if (v) openSummary(v); }
export { prText, workPaint };

function Summary({ id, fresh }: { id: string; fresh: boolean }) {
  const w = workouts.value[id], ix = index.value, layer = useLayer(), map = useMemo(() => (w ? workPaint([w]) : null), [w]); if (!w || !map) return <PageTop title={<h2>Entreno borrado</h2>} />;
  const g = gradeOf(w, ix, ex, bodyWeight.value), prs = ix.prs.get(id) || [], goals = goalsOf(id, profile.value.goals, ix, ex, unit), vol = ix.volume.get(id) || 0, r = w.rid ? routines.value[w.rid] : null, diff = fresh && differs(w), v = <T extends number>(to: T, show: (n: number) => string, d = 0) => (fresh ? <CountUp to={to} show={show} delay={d} /> : <>{show(to)}</>);
  const saveAs = async () => { const n = await prompt('Guardar como rutina', nice(w.name), { label: 'Nombre de la rutina' }); if (!n?.trim()) return; const rid = 'r' + uid(); saveRoutine({ id: rid, name: n.trim(), days: [], order: nextOrder(), created: Date.now(), updated: Date.now(), items: clone(w.items).map(i => ({ ex: i.ex, ...(i.ss != null ? { ss: i.ss } : {}), sets: i.sets.map(s => { delete s.rir; return s; }) })) }); saveWorkout({ ...w, rid }); toast('Rutina creada'); };
  const more = async () => { const o = await menu(nice(w.name), [{ value: 'edit', label: 'Corregir series y ejercicios', icon: 'edit' }, { value: 'time', label: 'Cambiar hora y duración', icon: 'timer' }, { value: 'again', label: 'Repetir este entreno', icon: 'repeat' }, !r && { value: 'save', label: 'Guardar como rutina', icon: 'plus' }, { value: 'photo', label: w.photo ? 'Cambiar la foto' : 'Agregar una foto', icon: 'camera' }, { value: 'del', label: 'Borrar entreno', icon: 'trash', bad: true }]);
    if (o === 'edit') openEdit(id); else if (o === 'time') void fixHours(id); else if (o === 'again') startItems(w.name, w.items, w.rid); else if (o === 'save') saveAs(); else if (o === 'photo') void photoFor(id); else if (o === 'del') { const undo = removeWorkout(id); close(layer!); toast('Entreno borrado', 'Deshacer', undo); } };
  return <><PageTop icon={fresh ? 'x' : 'back'} right={<><IconButton icon="share" label="Compartir" onClick={() => openShare(id)} /><IconButton icon="dots" label="Más opciones" onClick={more} /></>} /><div class="body sm">
    <div class="sm-p"><div class="sm-t"><Title t={nice(w.name)} w={318} max={34} min={22} lines={2} /><p>{cap(fmtDate(w.start, { weekday: 'long', day: 'numeric', month: 'long' }))}, {fmtTime(w.start)} a {fmtTime(w.end)}</p></div><div class={cx('nota', fresh && 'in')}><b>{v(g.q, n => gradeText(n), 250)}</b><span>{gradeWord(g.q)}</span></div><BodyMap class="sm-m" sig={map.sig} paint={map.paint} label="Músculos trabajados" /></div>
    <dl class="nums"><div><dt>Duración</dt><dd>{duration(w.end - w.start)}</dd></div><div><dt>Volumen</dt><dd>{v(vol, volText, 350)}</dd></div><div><dt>Series</dt><dd>{v(workSets(w), fmt0, 450)}</dd></div></dl><p class="why">Tu nota: {gradeWhy(g)}.</p>
    {oddTime(w) && <div class="tip"><p><b>Este entreno quedó en {duration(w.end - w.start)}.</b> Parece que se te olvidó terminarlo.</p><Button kind="paper" onClick={() => void fixHours(id)}>Corregir la hora</Button></div>}
    <DuoBlock w={w} fresh={fresh} />{fresh && <WeekCard fresh />}
    {goals.length > 0 && <Section title={goals.length === 1 ? 'Objetivo cumplido' : 'Objetivos cumplidos'}><div class="gls">{goals.map(s => <GoalRow s={s} key={s.g.id} onClick={() => openShare({ kind: 'objetivo', id: s.g.id })} />)}</div></Section>}
    {prs.length > 0 && <Section title={plural(prs.length, 'récord', 'récords')}><div class="prs">{prs.map((p, i) => { const [a, b] = prText(p); return <button type="button" class={cx('pr', fresh && 'in')} style={{ '--d': 500 + i * 110 + 'ms' }} onClick={() => openExercise(p.ex)}><Icon n="trophy" s={21} /><span><b>{ex(p.ex).name}</b><small>{b}</small></span><em>{a}</em></button>; })}</div></Section>}
    {diff && r && <div class="tip"><p><b>Hoy hiciste cambios.</b> ¿Los dejo guardados en tu rutina «{nice(r.name)}»?</p><Button kind="paper" onClick={() => { applyToRoutine(w); toast('Rutina actualizada'); }}>Actualizar rutina</Button></div>}{fresh && !w.rid && <div class="tip"><p><b>¿Te gustó este entreno?</b> Guárdalo como rutina para repetirlo.</p><Button kind="paper" onClick={saveAs}>Guardar rutina</Button></div>}
    {fresh && <div class="sm-a">{!w.photo && !w.pre && !w.post && profile.value.noDuo && <Button big wide icon="camera" onClick={() => void photoFor(id)}>Agregar una foto</Button>}<div class="row two"><Button kind="main" big icon="share" onClick={() => openShare(id)}>Compartir</Button>{socialOn() ? <Button kind="paper" big icon="gente" onClick={() => composeCard({ kind: 'entreno', id })}>Publicar</Button> : <Button big onClick={() => close(layer!)}>Listo</Button>}</div></div>}
    {w.photo && <Shot id={w.photo} wid={id} />}{!!w.rests?.length && <Section title="Descansos"><div class="rs-c"><DayBar n={platesOf(w.rests)} /><p>{onTime(w.rests) === w.rests.length ? <>Volviste a tiempo en <b>todos los descansos</b> que hiciste en la app.</> : <>Volviste a tiempo en <b>{onTime(w.rests)} de {plural(w.rests.length, 'descanso', 'descansos')}</b>.</>}{(() => { const b = w.rests!.filter(x => x.g).sort((a, c) => (c.pts || 0) - (a.pts || 0))[0]; return b ? ` Lo mejor: ${fmt0(b.pts || 0)}${infoOf(b.g!).unit} en ${infoOf(b.g!).name}.` : ''; })()}{(() => { const a = during(water.value, w.start, w.end, dayKey); return a ? ` Tomaste ${amount(a)} de agua.` : ''; })()}</p></div></Section>}
    {w.note && <p class="note">{w.note}</p>}<Section title={plural(w.items.length, 'ejercicio', 'ejercicios')}><div class="wo">{w.items.map(it => { const e = ex(it.ex), before = ix.byEx.get(it.ex)?.find(x => x.t < w.start), top = Math.max(0, ...it.sets.filter(isWork).map(s => score(e.metric, s, bodyWeight.value))), d = before && before.score && top ? top / before.score - 1 : null, pr = prs.find(p => p.ex === it.ex); return <button type="button" class="wo-i" data-card onClick={q => openExercise(it.ex, q.currentTarget)}><Pic e={e} /><span><b>{e.name}</b><span class="tags">{it.sets.map(s => <i class={cx(!isWork(s) && 'wu', pr && s.kg === pr.set.kg && s.reps === pr.set.reps && s.secs === pr.set.secs && 'gold')}>{setText(e, s)}</i>)}</span>{it.note && <small>{it.note}</small>}</span>{d != null && Math.abs(d) > 0.004 && <em class={d > 0 ? 'up' : 'dn'}>{d > 0 ? '+' : '−'}{Math.max(1, Math.round(Math.abs(d) * 100))} %</em>}</button>; })}</div></Section></div></>;
}
/** Foto del entreno, guardada en este teléfono. */
function Shot({ id, wid }: { id: string; wid: string }) { const u = usePhoto(id); if (!u) return null; const go = async () => { const v = await menu('Foto del entreno', [{ value: 'share', label: 'Compartir con esta foto', icon: 'share' }, { value: 'new', label: 'Cambiarla', icon: 'camera' }, { value: 'del', label: 'Quitarla', icon: 'trash', bad: true }], 'Se guarda solo en este teléfono.'); if (v === 'share') openShare(wid); else if (v === 'new') void photoFor(wid); else if (v === 'del') { const w = workouts.value[wid], { photo: _p, ...rest } = w; saveWorkout(rest); let undo = false; toast('Foto quitada', 'Deshacer', () => { undo = true; saveWorkout(w); }); setTimeout(() => { if (!undo) void dropPhoto(id); }, 7000); } }; return <button type="button" class="shot" onClick={go}><img src={u} alt="Foto de este entreno" /></button>; }
/** Corregir un entreno ya guardado. Los récords y gráficos se recalculan solos. */
export function openEdit(id: string) {
  const patch = (f: (w: Workout) => void) => { const w = clone(workouts.value[id]); if (!w) return; f(w); saveWorkout(w); }, api: SetsApi = { ns: 'ed', mode: 'edit', skip: id, before: workouts.value[id]?.start, item: i => workouts.value[id]?.items[i], set: (i, j, f, v) => patch(w => { const s = w.items[i].sets[j]; if (v == null) delete s[f]; else s[f] = v; }), kind: (i, j, k) => patch(w => { w.items[i].sets[j].kind = k; }), remove: (i, j) => { const old = workouts.value[id]; patch(w => { w.items[i].sets.splice(j, 1); if (!w.items[i].sets.length) w.items.splice(i, 1); }); toast('Serie borrada', 'Deshacer', () => saveWorkout(old)); } };
  const B = () => { const w = workouts.value[id], layer = useLayer(); if (!w) return null; const done = async () => { if (!w.items.length) { if ((await ask('El entreno quedó vacío', '¿Lo borro del historial?', [{ value: 'y', label: 'Borrar', bad: true }, { value: 'n', label: 'Cancelar' }])) === 'y') { removeWorkout(id); close(layer!); } return; } close(layer!); toast('Entreno corregido'); }; return <><PageTop icon="x" title={<h2>Corregir entreno</h2>} right={<Button kind="main" onClick={done}>Listo</Button>} /><div class="body has-bar"><button type="button" class="line" onClick={async () => { const n = await prompt('Nombre', w.name); if (n?.trim()) patch(q => { q.name = n.trim(); }); }}><span class="li-t"><b>{nice(w.name)}</b><small>Tocar para cambiar el nombre</small></span><Icon n="edit" s={18} /></button>{w.items.map((it, i) => <section class="ed-x" key={i + it.ex}><header><Pic e={ex(it.ex)} /><h3>{ex(it.ex).name}</h3><IconButton icon="trash" s={19} label="Quitar ejercicio" onClick={() => { const old = workouts.value[id]; patch(q => { q.items.splice(i, 1); }); toast('Ejercicio quitado', 'Deshacer', () => saveWorkout(old)); }} /></header><SetTable a={api} i={i} /><Button kind="ghost" icon="plus" onClick={() => patch(q => { const s = q.items[i].sets, p = s[s.length - 1]; s.push(p ? { ...p } : { kind: 'normal' }); })}>Serie</Button></section>)}<Button wide icon="plus" onClick={async () => { const l = await pickExercises({ title: 'Agregar ejercicios', multi: true }); if (l) patch(q => { q.items.push(...l.map(x => ({ ex: x, sets: [{ kind: 'normal' as const }] }))); }); }}>Agregar ejercicio</Button></div>{pad.value?.id.startsWith('ed:') && <div class="pad-dock"><Keypad /></div>}</>; };
  openPage(() => <B />, { label: 'Corregir entreno', drag: false, cls: 'edit' });
}

