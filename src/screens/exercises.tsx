/** Ejercicios: buscar por nombre o tocando el músculo, elegir para una rutina y ver cómo se hace. */
import { signal } from '@preact/signals';
import { useMemo, useRef, useState } from 'preact/hooks';
import { barOf, stepOf } from '../core/coach';
import { GROUPS, muscleName, search, similar, soft, ZONES, zoneOf, type Exercise } from '../core/exercises';
import { e1rm, isWork } from '../core/stats';
import type { CustomExercise, Metric, SetData } from '../core/types';
import { barIn, fromUnit, LB } from '../core/units';
import { ago, cap, fmtDate, fmtKg, fmt1, joinY, norm, plural, uid } from '../core/util';
import { customs, ex, exercises, index, kgNum, kgText, live, patchPrefs, prefs, profile, removeCustom, routineList, saveCustom, saveRoutine, unit } from '../data/store';
import { addExercises, changeUnit, freshSets, setText } from '../data/session';
import { BodyMap } from '../ui/bodymap';
import { LineChart, type Pt } from '../ui/charts';
import { ask, Button, Chip, cx, Empty, Icon, IconButton, Line, menu, nice, PageTop, prompt, Section, Segments, SheetTop, Stepper, TextField, toast } from '../ui/kit';
import { buzz } from '../ui/motion';
import { close, closeAll, goTab, openPage, openSheet, useLayer } from '../ui/nav';
import { Figure, Pic, type FigureControl, type FigureState } from '../ui/pic';
import { EspaldaCard } from './espalda';

export const ROLE = { main: '#ff5364', help: '#ff9aa6', hold: '#a98bff' };
const zones = (e: Exercise) => [...new Set(e.main.map(zoneOf))];
export const zoneText = (e: Exercise) => joinY(zones(e).map(z => (ZONES[z] || muscleName(z)).toLowerCase()));
export const bestText = (e: Exercise) => { const b = index.value.best.get(e.id); if (!b?.count || soft(e)) return ''; return e.metric === 'time' ? `${b.secs} s` : e.metric === 'cardio' ? '' : b.kg ? `${e.metric === 'body' ? '+' : ''}${kgText(b.kg, e.id)}` : b.reps ? `${b.reps} reps` : ''; };

function List({ list, pick, sel, onPick }: { list: Exercise[]; pick?: boolean; sel?: string[]; onPick: (e: Exercise, el: HTMLElement) => void }) {
  return <div class="xl">{list.map(e => { const n = sel ? sel.indexOf(e.id) : -1; return <button type="button" class={cx('xr', n >= 0 && 'sel')} key={e.id} data-card aria-pressed={pick ? n >= 0 : undefined} onClick={q => onPick(e, q.currentTarget)}><Pic e={e} /><span class="xr-t"><b>{e.name}</b><small>{[e.gear, cap(zoneText(e))].filter(Boolean).join('. ')}</small></span>{pick ? <i class={cx('tick', n >= 0 && 'on')}>{n >= 0 && <Icon n="check" s={18} w={3} />}</i> : <em>{bestText(e)}</em>}</button>; })}</div>;
}
/** Buscador con mapa, filtros y lista. Lo usan la pestaña y el selector. */
function Finder({ pick, sel, onPick, first }: { pick?: boolean; sel?: string[]; onPick: (e: Exercise, el: HTMLElement) => void; first?: { title: string; list: Exercise[] } }) {
  const [q, setQ] = useState(''), [g, setG] = useState(''), [z, setZ] = useState(''), all = exercises.value, by = index.value.byEx, t = q.trim();
  const list = useMemo(() => { let l = all; if (z) l = l.filter(e => zones(e).includes(z) || e.help.some(m => zoneOf(m) === z)); if (g === '*') l = l.filter(e => prefs(e.id).fav); else if (g) l = l.filter(e => e.group === g); if (t) return search(l, t); const n = (e: Exercise) => by.get(e.id)?.length || 0, m = (e: Exercise) => (z && zones(e).includes(z) ? 1 : 0); return [...l].sort((a, b) => m(b) - m(a) || n(b) - n(a) || a.name.localeCompare(b.name, 'es')); }, [t, g, z, all, by, profile.value]);
  const mine = !t && !g && !z ? list.filter(e => by.has(e.id)) : [], rest = mine.length ? list.filter(e => !by.has(e.id)) : list, groups = Object.keys(GROUPS).filter(k => k !== 'otro' || Object.values(customs.value).some(c => c.group === 'otro'));
  return <><div class="find"><Icon n="search" s={22} /><input type="search" value={q} placeholder="Buscar por nombre, músculo o equipo" aria-label="Buscar ejercicio" enterkeyhint="search" onInput={e => setQ(e.currentTarget.value)} />{q && <IconButton icon="x" label="Borrar búsqueda" s={20} onClick={() => setQ('')} />}</div>
    {!t && <div class="pickmap"><BodyMap sig={z} paint={(_, k) => (k === z ? '#ff5364' : null)} onPick={k => { buzz('tap'); setZ(k === z ? '' : k); }} label="Toca un músculo para filtrar" /><p>{z ? <><b>{ZONES[z] || muscleName(z)}</b><button type="button" onClick={() => setZ('')}>Quitar filtro</button></> : 'Toca un músculo para ver sus ejercicios'}</p></div>}
    <div class="chips" data-nodrag><Chip on={!g} onClick={() => setG('')}>Todos</Chip><Chip on={g === '*'} icon="star" onClick={() => setG(g === '*' ? '' : '*')}>Favoritos</Chip>{groups.map(k => <Chip on={g === k} onClick={() => setG(g === k ? '' : k)}>{GROUPS[k]}</Chip>)}</div>
    {g === 'movilidad' && !t && !pick && <EspaldaCard />}
    {first && !t && !z && !g && first.list.length > 0 && <Section title={first.title}><List list={first.list} {...{ pick, sel, onPick }} /></Section>}
    {mine.length > 0 && <Section title="Los que más haces"><List list={mine} {...{ pick, sel, onPick }} /></Section>}{rest.length > 0 && <Section title={mine.length ? 'Todos los demás' : t || g || z ? plural(rest.length, 'ejercicio', 'ejercicios') : undefined}><List list={rest} {...{ pick, sel, onPick }} /></Section>}
    {!list.length && <Empty title={g === '*' && !t ? 'Sin favoritos todavía' : 'No encontré ese ejercicio'} text={g === '*' && !t ? 'Abre un ejercicio y toca la estrella para guardarlo aquí.' : 'Prueba con otra palabra, o créalo tú con su nombre.'}>{!(g === '*' && !t) && <Button icon="plus" kind="paper" onClick={() => editCustom(undefined, t)}>Crear «{t || 'ejercicio'}»</Button>}</Empty>}</>;
}
export function ExercisesScreen() { return <><header class="top"><h1>Ejercicios</h1><IconButton icon="plus" label="Crear ejercicio" onClick={() => editCustom()} /></header><Finder onPick={(e, el) => openExercise(e.id, el)} /></>; }

/** Elegir uno o varios ejercicios. Devuelve null si se cierra sin elegir. */
export function pickExercises(o: { title: string; multi?: boolean; like?: string; from?: Element | null }): Promise<string[] | null> {
  return new Promise(res => {
    let out: string[] | null = null; const chosen = signal<string[]>([]); const l = openPage(() => { const s = chosen.value; return <><PageTop title={<h2>{o.title}</h2>} icon="x" /><div class="body has-bar"><Finder pick={o.multi} sel={s} first={o.like ? { title: 'Trabajan lo mismo', list: similar(ex(o.like), exercises.value) } : undefined} onPick={e => { buzz('tap'); if (!o.multi) { out = [e.id]; close(l); return; } chosen.value = s.includes(e.id) ? s.filter(x => x !== e.id) : [...s, e.id]; }} /></div>{o.multi && <div class={cx('bar', s.length && 'on')}><Button kind="main" big wide disabled={!s.length} onClick={() => { out = [...s]; close(l); }}>{s.length ? `Agregar ${plural(s.length, 'ejercicio', 'ejercicios')}` : 'Agregar'}</Button></div>}</>; }, { from: o.from, onClose: () => setTimeout(() => res(out), 20), label: o.title });
  });
}

// ---- ficha ----
export const openExercise = (id: string, from?: Element | null) => openPage(() => <Detail id={id} />, { from, key: 'ex:' + id, label: ex(id).name });
export const videoUrl = (e: Exercise) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${e.name} técnica correcta`);

function Player({ e }: { e: Exercise }) {
  const ctl = useRef<FigureControl>({ play: true, speed: 1, scrub: null }), [play, setPlay] = useState(true), [slow, setSlow] = useState(false), [cue, setCue] = useState(''), bar = useRef<HTMLInputElement>(null); ctl.current.play = play; ctl.current.speed = slow ? 0.4 : 1; const [live3, setLive3] = useState(false);
  const on = (s: FigureState) => { if (s.live && !live3) setLive3(true); if (s.cue !== cue) setCue(s.cue); if (bar.current && ctl.current.scrub == null) { bar.current.value = String(Math.round(s.phase * 1000)); bar.current.style.setProperty('--p', s.phase * 100 + '%'); } };
  return <div class="player"><Figure e={e} control={ctl} onState={on} /><p class="cue" aria-live="off">{cue || ' '}</p>{e.anim && <div class={cx('pl-c', live3 && 'on')} data-nodrag><IconButton icon={play ? 'pause' : 'play'} label={play ? 'Pausar' : 'Reproducir'} onClick={() => { buzz('tap'); setPlay(!play); }} /><input ref={bar} type="range" min="0" max="1000" defaultValue="0" aria-label="Recorrer el movimiento" onPointerDown={() => { ctl.current.scrub = +(bar.current!.value) / 1000; }} onInput={q => { ctl.current.scrub = +q.currentTarget.value / 1000; q.currentTarget.style.setProperty('--p', +q.currentTarget.value / 10 + '%'); }} onPointerUp={() => (ctl.current.scrub = null)} onPointerCancel={() => (ctl.current.scrub = null)} onChange={() => (ctl.current.scrub = null)} /><button type="button" class={cx('chip', slow && 'on')} aria-pressed={slow} onClick={() => { buzz('tap'); setSlow(!slow); }}>Lento</button></div>}</div>;
}
const Roles = ({ e }: { e: Exercise }) => <dl class="roles">{([['main', 'Trabaja', e.main], ['help', 'Ayuda', e.help], ['hold', 'Estabiliza', e.hold]] as const).filter(x => x[2].length).map(([k, n, l]) => <div><dt><i style={{ background: ROLE[k] }} />{n}</dt><dd>{cap(joinY(l.map(m => muscleName(m).toLowerCase())))}</dd></div>)}</dl>;

function Detail({ id }: { id: string }) {
  const e = ex(id), p = prefs(id), h = index.value.byEx.get(id) || [], [tab, setTab] = useState<'como' | 'tuyo'>('como'), layer = useLayer(); const alt = useMemo(() => similar(e, exercises.value, 6), [id]);
  if (e.gone) return <><PageTop title={<h2>Ejercicio borrado</h2>} /><Empty title="Este ejercicio ya no existe" text="Sus registros siguen en tu historial." /></>;
  const more = async () => { const v = await menu(e.name, [{ value: 'add', label: 'Agregar a una rutina', icon: 'plus' }, live.value && { value: 'live', label: 'Agregar al entreno de ahora', icon: 'bolt' }, { value: 'note', label: p.note ? 'Editar nota fija' : 'Escribir una nota fija', text: 'Aparece cada vez que haces este ejercicio', icon: 'note' }, { value: 'set', label: 'Unidad, barra, salto y descanso', icon: 'gear' }, e.custom && { value: 'edit', label: 'Editar ejercicio', icon: 'edit' }, e.custom && { value: 'del', label: 'Borrar ejercicio', icon: 'trash', bad: true }]);
    if (v === 'add') addToRoutine(id); else if (v === 'live') { addExercises([id]); toast(`${e.name} quedó al final de tu entreno`); } else if (v === 'note') editNote(id); else if (v === 'set') openPrefs(id); else if (v === 'edit') editCustom(customs.value[id]); else if (v === 'del') { if ((await ask('¿Borrar este ejercicio?', h.length ? 'Tus registros anteriores se mantienen, pero sin nombre.' : undefined, [{ value: 'y', label: 'Borrar', bad: true }, { value: 'n', label: 'Cancelar' }])) === 'y') { const undo = removeCustom(id); close(layer!); toast('Ejercicio borrado', 'Deshacer', undo); } } };
  return <><PageTop clear right={<><IconButton icon="star" class={cx(p.fav && 'fav')} aria-pressed={!!p.fav} label={p.fav ? 'Quitar de favoritos' : 'Agregar a favoritos'} onClick={() => { buzz('ok'); patchPrefs(id, { fav: !p.fav }); }} /><IconButton icon="dots" label="Más opciones" onClick={more} /></>} />
    <Player e={e} /><div class="body"><div class="xd-h"><h1>{e.name}</h1><p>{[e.gear, GROUPS[e.group], e.side && 'por lado'].filter(Boolean).join(', ')}</p></div>
      {p.note && <button type="button" class="fix" onClick={() => editNote(id)}><Icon n="note" s={20} /><span>{p.note}</span></button>}<Roles e={e} />{soft(e) && <EspaldaCard />}
      <Segments label="Ficha" value={tab} onChange={setTab} options={[['como', 'Cómo se hace'], ['tuyo', 'Tu progreso']]} />
      {tab === 'como' ? <>{e.steps.length > 0 && <ol class="steps">{e.steps.map(s => <li>{s}</li>)}</ol>}{e.custom && !e.steps.length && <p class="note">{e.note && e.note !== 'Importado' ? e.note : 'Este ejercicio lo creaste tú. Puedes agregarle músculos y una imagen parecida desde el menú.'}</p>}{e.errors.length > 0 && <Section title="Errores comunes"><ul class="errs">{e.errors.map(s => <li><Icon n="x" s={17} w={3} />{s}</li>)}</ul></Section>}
        <a class="btn b-soft wide big" href={videoUrl(e)} target="_blank" rel="noopener noreferrer"><Icon n="video" s={24} /><span>Ver videos en YouTube</span></a>
        {alt.length > 0 && <Section title={soft(e) ? 'También para la espalda' : 'Si la máquina está ocupada'}><div class="rail" data-nodrag>{alt.map(x => <button type="button" class="mini" data-card onClick={q => openExercise(x.id, q.currentTarget)}><Pic e={x} /><b>{x.name}</b><small>{x.gear}</small></button>)}</div></Section>}</> : <Progress e={e} />}</div></>;
}
type Measure = 'rm' | 'kg' | 'vol' | 'reps' | 'secs' | 'mins';
export function series(e: Exercise, m: Measure): Pt[] { const u = unit(e.id), h = index.value.byEx.get(e.id) || []; let best = -1; return [...h].reverse().map(x => { const w = x.sets.filter(isWork), v = m === 'vol' ? x.volume : Math.max(0, ...w.map(s => (m === 'rm' ? e1rm(s.kg, s.reps) : m === 'kg' ? s.kg || 0 : m === 'reps' ? s.reps || 0 : m === 'secs' ? s.secs || 0 : s.mins || 0))); const gold = v > best && best >= 0; best = Math.max(best, v); const y = m === 'rm' || m === 'kg' || m === 'vol' ? (u === 'lb' ? v / LB : v) : v; return { t: x.t, v: Math.round(y * 10) / 10, gold }; }).filter(p => p.v > 0); }
export const MEASURES: Record<Metric, [Measure, string][]> = { weight: [['rm', '1RM estimado'], ['kg', 'Peso'], ['vol', 'Volumen']], body: [['reps', 'Repeticiones'], ['kg', 'Lastre']], time: [['secs', 'Segundos']], cardio: [['mins', 'Minutos']] };
export const unitOf = (m: Measure, id?: string) => ({ rm: ' ' + unit(id), kg: ' ' + unit(id), vol: ' ' + unit(id), reps: '', secs: ' s', mins: ' min' })[m];
/** Cada vez que lo hiciste, con sus series. */
function Sessions({ e, best }: { e: Exercise; best?: SetData | null }) {
  const h = index.value.byEx.get(e.id) || []; return <Section title={plural(h.length, 'sesión', 'sesiones')}><div class="hist">{h.slice(0, 30).map(x => <div class="hi"><header><b>{cap(fmtDate(x.t, { weekday: 'short', day: 'numeric', month: 'short', ...(new Date(x.t).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }))}</b><small>{ago(x.t)}</small></header><p>{x.sets.map(s => <span class={cx(!isWork(s) && 'wu', s === best && 'gold')}>{setText(e, s)}</span>)}</p></div>)}</div></Section>;
}
function Progress({ e }: { e: Exercise }) {
  const h = index.value.byEx.get(e.id) || [], b = index.value.best.get(e.id), ms = MEASURES[e.metric], [m, setM] = useState<Measure>(ms[0][0]), pts = useMemo(() => series(e, m), [h, m, unit(e.id)]); if (!h.length || !b) return <Empty title="Aún no lo has hecho" text="Cuando lo registres en un entreno, aquí verás tu curva, tus marcas y cada sesión." />;
  if (soft(e)) return <><div class="marks"><div><b>{b.count}</b><span>{b.count === 1 ? 'vez' : 'veces'}</span></div><div><b>{h.filter(x => x.t > Date.now() - 28 * 864e5).length}</b><span>en 4 semanas</span></div></div><Sessions e={e} /></>;
  const marks: [string, string][] = e.metric === 'weight' ? [['Más peso', kgText(b.kg, e.id)], ['1RM estimado', `${fmt1(unit(e.id) === 'lb' ? b.score / LB : b.score)} ${unit(e.id)}`], ['Mejor serie', b.set ? `${kgNum(b.set.kg || 0, e.id)} × ${b.set.reps}` : '–']] : e.metric === 'body' ? [['Más repeticiones', String(b.reps)], ['Más lastre', b.kg ? kgText(b.kg, e.id) : '–'], ['Sesiones', String(b.count)]] : e.metric === 'time' ? [['Más tiempo', `${b.secs} s`], ['Sesiones', String(b.count)]] : [['Sesiones', String(b.count)]];
  return <><div class="marks">{marks.map(([n, v]) => <div><b>{v}</b><span>{n}</span></div>)}</div>{ms.length > 1 && <div class="chips">{ms.map(([k, n]) => <Chip on={m === k} onClick={() => setM(k)}>{n}</Chip>)}</div>}<LineChart even best pts={pts} show={fmt1} unit={unitOf(m, e.id)} label={ms.find(x => x[0] === m)![1]} />
    <Sessions e={e} best={b.set} /></>;
}
export async function editNote(id: string) { const v = await prompt('Nota fija', prefs(id).note || '', { text: `Aparece cada vez que haces ${ex(id).name.toLowerCase()}.`, label: 'Nota', placeholder: 'Ej.: asiento en 4, agarre ancho', area: true }); if (v != null) { patchPrefs(id, { note: v.trim() || undefined }); toast(v.trim() ? 'Nota guardada' : 'Nota borrada'); } }
/** `rest`: descanso del ejercicio en el entreno de ahora, que manda sobre el general. */
export function openPrefs(id: string, rest?: { get: () => number | undefined; set: (v: number) => void }) {
  const B = () => { const e = ex(id), p = prefs(id), u = unit(id), bar = barIn(barOf(e, p, profile.value.bar), u), step = stepOf(e, index.value.byEx.get(id) || [], p, u), top = u === 'lb' ? 45 : 20; return <><SheetTop title={e.name} text="Estos ajustes valen solo para este ejercicio." /><div class="menu">{e.metric !== 'time' && e.metric !== 'cardio' && <><div class="line"><span class="li-t"><b>Unidad</b><small>Para mancuernas o máquinas marcadas en libras</small></span><Segments label="Unidad de peso" value={u} onChange={v => changeUnit(id, v)} options={[['kg', 'kg'], ['lb', 'lb']]} /></div><div class="line"><span class="li-t"><b>Barra</b><small>{bar ? 'Para calcular los discos por lado' : 'Sin barra: no se muestran discos'}</small></span><Stepper label="Peso de la barra" value={bar} step={u === 'lb' ? 5 : 2.5} max={u === 'lb' ? 130 : 60} show={v => (v ? `${fmtKg(v)} ${u}` : 'No')} onChange={v => patchPrefs(id, { bar: fromUnit(v, u) })} /></div><div class="line"><span class="li-t"><b>Salto de peso</b><small>Cuánto subes cada vez</small></span><Stepper label="Salto de peso" value={step} step={u === 'lb' ? 1 : 0.5} min={u === 'lb' ? 1 : 0.5} max={top} show={v => `${fmtKg(v)} ${u}`} onChange={v => patchPrefs(id, { step: fromUnit(v, u) })} /></div></>}<div class="line"><span class="li-t"><b>Descanso</b><small>Entre series</small></span><Stepper label="Descanso" value={rest?.get() ?? p.rest ?? profile.value.rest} step={15} min={0} max={600} show={v => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`} onChange={v => { rest?.set(v); patchPrefs(id, { rest: v }); }} /></div></div></>; }; openSheet(() => <B />, { label: 'Ajustes del ejercicio' });
}
async function addToRoutine(id: string) { const l = routineList.value; if (!l.length) { toast('Primero crea una rutina'); closeAll(); goTab('rutinas'); return; } const v = await menu('¿A qué rutina?', l.map(r => ({ value: r.id, label: nice(r.name), text: r.items.some(i => i.ex === id) ? 'Ya está en esta rutina' : plural(r.items.length, 'ejercicio', 'ejercicios') }))), r = l.find(x => x.id === v); if (r) { saveRoutine({ ...r, items: [...r.items, { ex: id, sets: soft(ex(id)) ? freshSets(id) : [{ kind: 'normal', reps: 10 }, { kind: 'normal', reps: 10 }, { kind: 'normal', reps: 10 }] }] }); toast(`Agregado a ${nice(r.name)}`); } }

// ---- crear o editar un ejercicio propio ----
const KINDS: [Metric, string, string][] = [['weight', 'Peso y repeticiones', 'Barra, mancuernas, máquinas'], ['body', 'Peso corporal', 'Dominadas, fondos, abdominales'], ['time', 'Tiempo', 'Plancha y otros que se aguantan'], ['cardio', 'Cardio', 'Minutos y distancia']];
export function editCustom(c?: CustomExercise, name = '') {
  const B = () => {
    const [v, set] = useState<CustomExercise>(c ? { ...c, muscles: [...c.muscles] } : { id: 'c' + uid(), name: cap(name), group: 'otro', metric: 'weight', gear: '', muscles: [] }), up = (p: Partial<CustomExercise>) => set({ ...v, ...p }), z = v.muscles.map(zoneOf), l = useLayer(); const like = v.like ? ex(v.like) : null;
    const save = () => { const n = v.name.trim(); if (!n) { toast('Ponle un nombre'); return; } const same = exercises.value.find(e => norm(e.name) === norm(n) && e.id !== v.id); if (same && !c) { toast('Ya existe un ejercicio con ese nombre', 'Verlo', () => openExercise(same.id)); return; } saveCustom({ ...v, name: n }); close(l!); toast(c ? 'Cambios guardados' : 'Ejercicio creado'); };
    return <><PageTop icon="x" title={<h2>{c ? 'Editar ejercicio' : 'Ejercicio nuevo'}</h2>} right={<Button kind="main" onClick={save}>Guardar</Button>} /><div class="body form"><TextField label="Nombre" value={v.name} onInput={name => up({ name })} max={80} auto={!c && !name} /><TextField label="Equipo" value={v.gear || ''} onInput={gear => up({ gear })} placeholder="Ej.: máquina, polea, mancuernas" max={40} />
      <Section title="¿Qué se anota?"><div class="opts">{KINDS.map(([k, n, t]) => <button type="button" class={cx('opt', v.metric === k && 'on')} aria-pressed={v.metric === k} onClick={() => { buzz('tap'); up({ metric: k }); }}><b>{n}</b><small>{t}</small></button>)}</div></Section>
      <Section title="¿Qué músculos trabaja?"><div class="pickmap"><BodyMap sig={z.join()} paint={(_, k) => (z.includes(k) ? '#ff5364' : null)} onPick={k => { buzz('tap'); up({ muscles: z.includes(k) ? v.muscles.filter(m => zoneOf(m) !== k) : [...v.muscles, k] }); }} label="Toca los músculos que trabaja" /><p>{z.length ? <b>{cap(joinY([...new Set(z)].map(k => (ZONES[k] || muscleName(k)).toLowerCase())))}</b> : 'Toca los músculos que trabaja'}</p></div></Section>
      <Section title="Grupo"><div class="chips wrap">{Object.entries(GROUPS).map(([k, n]) => <Chip on={v.group === k} onClick={() => up({ group: k })}>{n}</Chip>)}</div></Section>
      <Section title="Imagen">{<Line label={like ? like.name : 'Usar la de uno parecido'} text={like ? 'Se mostrará su movimiento en 3D' : 'Opcional: elige un ejercicio con un movimiento similar'} icon="eye" onClick={async () => { const r = await pickExercises({ title: 'Movimiento parecido' }); if (r) up({ like: ex(r[0]).pic || undefined, ...(v.muscles.length ? {} : { muscles: [] }) }); }} />}{like && <Button kind="ghost" onClick={() => up({ like: undefined })}>Quitar imagen</Button>}</Section></div></>;
  };
  openPage(() => <B />, { label: c ? 'Editar ejercicio' : 'Ejercicio nuevo', drag: false });
}
