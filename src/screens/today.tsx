/** Hoy: qué toca, qué intentar y cómo va la semana. */
import { useComputed } from '@preact/signals';
import { useMemo } from 'preact/hooks';
import { advise } from '../core/coach';
import { ZONES, type Exercise } from '../core/exercises';
import { gradeOf, gradeText, gradeWord } from '../core/grade';
import { between, isWork, muscleSets } from '../core/stats';
import type { Routine } from '../core/types';
import { addDays, ago, cap, DAY, DAYS, DAYS3, dayKey, duration, joinY, MONTHS, norm, plural, startOfWeek, weekday } from '../core/util';
import { bodyWeight, ex, index, isSoft, live, place, prefs, profile, routineList, unit, water, workouts } from '../data/store';
import { stale } from '../data/session';
import { kmText } from '../ruta/texto';
import { BodyMap, heat } from '../ui/bodymap';
import { updateReady, applyUpdate } from '../ui/device';
import { Button, Icon, IconButton, Section, Title, cx, menu, nice, now as clockNow, today } from '../ui/kit';
import { buzz } from '../ui/motion';
import { openSheet } from '../ui/nav';
import { Pic } from '../ui/pic';
import { SheetTop, Line } from '../ui/kit';
import { WaterCard } from './agua';
import { openExercise } from './exercises';
import { FoodCard } from './food';
import { GoalsSection } from './goals';
import { WeekCard } from './liga';
import { end, openLogger, startEmpty, startRoutine } from './logger';
import { daysText, estimate, openCoverage, openPrograms, openRoutine, routineZones, editRoutine } from './routines';
import { canMeasure, openRoutes, RoutesCard, TripRow, type Trip } from './rutas';
import { doBackup, openSettings, restoreFile, startImport } from './settings';
import { openShare } from './share';
import { openDay, openSummary } from './summary';

/** Si hay varias para el mismo día, va primero la que hace más tiempo no haces. */
export function routinesFor(day: number): Routine[] { const last = index.value.lastOf; return routineList.value.filter(r => r.days.includes(day) && r.items.length).sort((a, b) => (last.get(a.id) || 0) - (last.get(b.id) || 0)); }
const starOf = (r: Routine): Exercise | null => { const l = r.items.map(i => ex(i.ex)).filter(e => e.pic); return l.find(e => e.metric === 'weight' && /barra|smith/i.test(e.gear)) || l.find(e => e.metric === 'weight') || l[0] || null; };
export async function chooseRoutine() { const l = routineList.value.filter(r => r.items.length), v = await menu('¿Qué vas a entrenar?', [...l.map(r => ({ value: r.id, label: nice(r.name), text: [daysText(r.days), index.value.lastOf.has(r.id) && `La última vez, ${ago(index.value.lastOf.get(r.id)!)}`].filter(Boolean).join('. ') })), { value: 'free', label: 'Entreno libre', text: 'Vas agregando ejercicios sobre la marcha', icon: 'bolt' }, canMeasure() && { value: 'ruta', label: 'Salir a correr o caminar', text: 'Con mapa, distancia y desnivel', icon: 'camino' }]); if (v === 'free') startEmpty(); else if (v === 'ruta') openRoutes(); else if (v) startRoutine(v); }

export function TodayScreen() {
  today.value; const now = Date.now(), d = new Date(now), ix = index.value, wd = weekday(now), done = ix.days.get(dayKey(now)) || [], due = routinesFor(wd), calm = due.filter(isSoft), hard = routineList.value.filter(q => q.items.length && !isSoft(q)), loose = !hard.some(q => q.days.length), main = loose ? [...hard].sort((a, b) => (ix.lastOf.get(a.id) || 0) - (ix.lastOf.get(b.id) || 0)) : due.filter(q => !isSoft(q)),
    // la movilidad acompaña: solo ocupa el lugar grande si ese día no toca otra cosa
    plan = main.length ? main : calm, r = plan[0], real = done.find(w => !isSoft(w) && !w.route) || (main.length ? undefined : done[0]), away = !live.value && !real && !r, hasAny = routineList.value.length > 0 || ix.list.length > 0;
  return <><header class="top"><h1>{cap(DAYS[wd - 1])} {d.getDate()}<small> de {MONTHS[d.getMonth()]}</small></h1><IconButton icon="gear" label="Ajustes" onClick={openSettings} /></header>
    {updateReady.value && <button type="button" class="upd" onClick={applyUpdate}><Icon n="spin" s={18} /><b>Hay una versión nueva</b><span>Actualizar</span></button>}
    {!hasAny ? <><Welcome /><RoutesCard />{Object.keys(water.value).length > 0 && <WaterCard />}<FoodCard quiet /></> : <><WeekStrip now={now} />{live.value ? <LiveCard /> : real ? <DoneCard id={real.id} /> : r ? <Poster r={r} more={plan.length > 1 || routineList.value.length > 1} /> : <RestCard now={now} />}{main.length > 0 && calm.map(q => <Also r={q} w={done.find(w => w.rid === q.id)?.id} />)}{away && <RoutesCard />}<WaterCard />{!live.value && !real && r && <Targets r={r} />}<WeekCard />{!away && <RoutesCard />}<FoodCard /><GoalsSection /><WeekMuscles now={now} /><LastWorkout skip={done.map(w => w.id)} /><BackupNudge now={now} /></>}</>;
}
function WeekStrip({ now }: { now: number }) {
  const ix = index.value, from = startOfWeek(now), tk = dayKey(now), goal = profile.value.goal, l = Array.from({ length: 7 }, (_, i) => { const t = addDays(from, i), k = dayKey(t); return { i, k, w: ix.days.get(k), r: routineList.value.filter(r => r.days.includes(i + 1)), past: k < tk, today: k === tk, n: new Date(t).getDate() }; }), n = l.filter(x => x.w).length;
  const tap = (x: (typeof l)[number], el: Element) => { buzz('tap'); if (x.w) { openDay(x.w, el); return; } openSheet(() => <><SheetTop title={cap(DAYS[x.i])} text={x.r.length ? 'Planificado para este día' : x.past ? 'Ese día no entrenaste.' : 'Día de descanso.'} /><div class="menu">{x.r.map(r => <Line label={nice(r.name)} text={`${plural(r.items.length, 'ejercicio', 'ejercicios')}, unos ${duration(estimate(r))}`} icon="right" onClick={() => openRoutine(r.id)} />)}{!x.r.length && <Button wide onClick={chooseRoutine}>Entrenar algo ahora</Button>}</div></>, { label: DAYS[x.i] }); };
  return <><div class="week" role="group" aria-label={`Esta semana: ${n} de ${goal} días`}>{l.map(x => <button type="button" class={cx(x.w && 'done', x.today && 'now', !x.w && x.r.length > 0 && (x.past ? 'miss' : 'plan'))} aria-label={`${DAYS[x.i]} ${x.n}: ${x.w ? 'entrenaste' : x.r.length ? (x.past ? 'no fuiste' : 'planificado') : 'descanso'}`} onClick={e => tap(x, e.currentTarget)}><small>{DAYS3[x.i]}</small><b>{x.w ? <Icon n="check" s={18} w={3.4} /> : x.n}</b></button>)}</div><p class="week-t">{n >= goal ? <><b>Meta cumplida:</b> {plural(n, 'día', 'días')} esta semana</> : <><b>{n} de {goal}</b> días esta semana</>}{n > 0 && <IconButton icon="share" s={19} label="Compartir mi semana" onClick={() => openShare({ kind: 'semana', at: now })} />}</p></>;
}
function Poster({ r, more }: { r: Routine; more: boolean }) {
  // los músculos se nombran solo si el título no los dice ya
  const e = starOf(r), t = norm(r.name), z = routineZones(r), says = z.every(q => t.includes(norm(q).slice(0, 5))); return <div class="poster" data-card><button type="button" class="po-b" aria-label={`Ver la rutina ${nice(r.name)}`} onClick={q => openRoutine(r.id, q.currentTarget)}><Title as="h2" t={nice(r.name)} w={172} max={38} />{!says && <p>{cap(joinY(z))}</p>}<p>{plural(r.items.length, 'ejercicio', 'ejercicios')}, {duration(estimate(r))}</p></button>{e && <Pic e={e} full class="po-i" />}<div class="po-a"><Button kind="main" big icon="play" onClick={q => startRoutine(r.id, q.currentTarget.closest('.poster'))}>Empezar</Button>{more && <Button big onClick={chooseRoutine}>Otra</Button>}</div></div>;
}
const LiveCard = () => { const l = live.value!, e = l.items[l.cur || 0] ? ex(l.items[l.cur || 0].ex) : null, old = useComputed(() => !!live.value && stale(live.value, clockNow.value)).value; return <div class="poster" data-card><div class="po-b"><Title as="h2" t={old ? '¿Olvidaste terminar?' : nice(l.name)} w={172} max={38} /><p>{old ? `«${nice(l.name)}» sigue abierto desde ${ago(l.start) === 'hoy' ? 'hoy' : ago(l.start)}.` : 'Tu entreno está en curso'}</p></div>{e && <Pic e={e} full class="po-i" />}<div class="po-a">{old && <Button kind="main" big icon="check" onClick={() => void end(true)}>Terminar</Button>}<Button kind={old ? 'soft' : 'main'} big icon={old ? undefined : 'play'} onClick={q => openLogger(q.currentTarget.closest('.poster'))}>{old ? 'Abrir' : 'Seguir'}</Button></div></div>; };
function DoneCard({ id }: { id: string }) {
  const w = workouts.value[id], g = gradeOf(w, index.value, ex, bodyWeight.value), n = index.value.prs.get(id)?.length || 0; return <div class="poster dn" data-card><button type="button" class="po-b" onClick={q => openSummary(id, false, q.currentTarget)}><h2>Listo por hoy</h2><p>{nice(w.name)}</p><p>{duration(w.end - w.start)}</p>{n > 0 && <p class="gold"><Icon n="trophy" s={18} /> {plural(n, 'récord', 'récords')}</p>}</button><div class="po-n">{w.route ? <><b>{kmText(w.route.m, 1)}</b><span>kilómetros</span></> : <><b>{gradeText(g.q)}</b><span>{gradeWord(g.q)}</span></>}</div><div class="po-a"><Button kind="paper" big onClick={q => openSummary(id, false, q.currentTarget)}>Ver resumen</Button><Button big onClick={chooseRoutine}>Entrenar más</Button></div></div>;
}
/** Rutina corta que va junto a la del día. */
function Also({ r, w }: { r: Routine; w?: string }) { return <div class="also"><button type="button" data-card onClick={q => (w ? openSummary(w, false, q.currentTarget) : openRoutine(r.id, q.currentTarget))}><Pic e={ex(r.items[0].ex)} /><span><b>{nice(r.name)}</b><small>{w ? 'Hecha hoy' : `${plural(r.items.length, 'ejercicio', 'ejercicios')}, unos ${duration(estimate(r))}`}</small></span></button>{w ? <i class="tick on"><Icon n="check" s={16} w={3} /></i> : !live.value && <button type="button" class="rc-go" aria-label={`Empezar ${nice(r.name)}`} onClick={q => startRoutine(r.id, q.currentTarget)}><Icon n="play" s={21} /></button>}</div>; }
function RestCard({ now }: { now: number }) {
  let nx: { r: Routine; k: number } | null = null; for (let k = 1; k <= 7 && !nx; k++) { const r = routinesFor(((weekday(now) - 1 + k) % 7) + 1).find(q => !isSoft(q)); if (r) nx = { r, k }; } const e = nx && starOf(nx.r);
  return <div class="poster rs" data-card><div class="po-b"><Title as="h2" t="Descanso" w={172} max={38} /><p>{nx ? <>{nx.k === 1 ? 'Mañana toca' : `El ${DAYS[weekday(addDays(now, nx.k)) - 1]} toca`} {nice(nx.r.name)}.</> : 'No tienes rutinas con día fijo. Asígnales días en Rutinas y aparecerán aquí.'}</p></div>{e && <Pic e={e} full class="po-i" />}<div class="po-a"><Button big kind="paper" onClick={chooseRoutine}>Entrenar igual</Button></div></div>;
}
/** Las metas del día: solo lo que hoy cambia respecto de la última vez. */
function Targets({ r }: { r: Routine }) {
  const l = useMemo(() => (profile.value.coach ? r.items.map(i => ({ e: ex(i.ex), a: advise(ex(i.ex), index.value.byEx.get(i.ex) || [], i.sets, i.range, prefs(i.ex), undefined, unit(i.ex)) })).filter(x => x.a.move === 'up' || x.a.move === 'rep' || x.a.move === 'back').sort((a, b) => (a.a.move === 'up' ? 0 : 1) - (b.a.move === 'up' ? 0 : 1)).slice(0, 3) : []), [r, index.value, profile.value]); if (!l.length) return null;
  return <Section title="Para superar hoy"><div class="tg">{l.map(({ e, a }) => <button type="button" class={cx('tg-i', 'mv-' + a.move)} data-card onClick={q => openExercise(e.id, q.currentTarget)}><Pic e={e} /><span><small>{e.name}</small><b>{a.title}</b></span></button>)}</div></Section>;
}
function WeekMuscles({ now }: { now: number }) {
  const ix = index.value, from = startOfWeek(now), m = useMemo(() => muscleSets(between(ix.list, from, addDays(from, 7)), ex), [ix, from]), l = Object.entries(m.zone).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), n = l.slice(0, 3).map(x => (ZONES[x[0]] || x[0]).toLowerCase());
  return <Section title="Músculos esta semana"><button type="button" class="cover" data-card onClick={() => openCoverage(m.zone, m.fine, 'Series esta semana')}><BodyMap sig={JSON.stringify(m.fine)} paint={k => heat(m.fine[k] || 0)} label="Series por músculo esta semana" /><span>{l.length ? <><b>{cap(joinY(n))}</b><small>Es lo que más trabajaste. Toca para ver las series de cada músculo.</small></> : <><b>Semana en blanco</b><small>Los músculos se encienden a medida que entrenas.</small></>}</span></button></Section>;
}
function LastWorkout({ skip }: { skip: string[] }) { const w = index.value.list.find(x => !skip.includes(x.id)); if (!w) return null; if (w.route) return <Section title="Último entreno"><TripRow w={w as Trip} /></Section>; const n = index.value.prs.get(w.id)?.length || 0; return <Section title="Último entreno"><button type="button" class="last" data-card onClick={q => openSummary(w.id, false, q.currentTarget)}><span class="rc-p">{w.items.slice(0, 3).map(i => <Pic e={ex(i.ex)} />)}</span><span class="li-t"><b>{nice(w.name)}</b><small>{cap(ago(w.start))}, {duration(w.end - w.start)}, {plural(w.items.reduce((a, i) => a + i.sets.filter(isWork).length, 0), 'serie', 'series')}</small></span>{n > 0 && <em class="gold"><Icon n="trophy" s={17} />{n}</em>}</button></Section>; }
function BackupNudge({ now }: { now: number }) { const b = profile.value.backup, n = index.value.list.length; if (place.value !== 'device' || n < 5 || (b && now - b < 30 * DAY)) return null; return <div class="tip"><p><b>Guarda un respaldo fuera del teléfono.</b> {b ? `El último es de ${ago(b)}.` : 'Si pierdes el celular, con ese archivo recuperas todo.'}</p><Button kind="paper" icon="down2" onClick={doBackup}>Respaldar</Button></div>; }

/** Primera vez: tres caminos claros para partir. */
function Welcome() { return <div class="wel"><Pic e={ex('squat')} full class="wel-i" /><h2>Anota cada serie y mira cómo subes</h2><p>LightW te dice cuánto intentar, te cuenta el descanso y guarda todo en tu teléfono, incluso sin internet.</p><div class="wel-b"><Button kind="main" big wide icon="up2" onClick={startImport}>Traer mis datos de Hevy</Button><Button big wide icon="cal" onClick={openPrograms}>Usar un plan listo</Button><Button big wide icon="plus" onClick={() => editRoutine()}>Armar mi rutina</Button><Button kind="ghost" wide onClick={restoreFile}>Tengo un respaldo de LightW</Button></div></div>; }
