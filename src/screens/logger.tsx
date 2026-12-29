/** Entrenar: un ejercicio por página, meta del día arriba, descanso y botón grande abajo. */
import { useEffect, useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import { advise } from '../core/coach';
import { isOdd, marksOf, QUIET, review, whenText, whyText } from '../core/hora';
import { clock, duration, fmtTime, HOUR, MIN, plural } from '../core/util';
import { editLive, ex, index, kgText, live, prefs, profile, routines, unit } from '../data/store';
import { addExercises, addSet, addWarmup, begin, beginRoutine, discard, doneCount, finish, ghost, livePR, missing, moveItem, nextSet, pending, removeItem, removeSet, replaceItem, setField, setTag, setText, stale, toggleSet, totals, usual } from '../data/session';
import { adjustRest, keepAwake, skipRest, startRest, wakeAudio } from '../ui/device';
import { closePad, Keypad, pad } from '../ui/keypad';
import { ask, Button, clearToast, cx, Icon, IconButton, menu, nice, prompt, Roll, SheetTop, toast, useClock, now } from '../ui/kit';
import { buzz, calm, flipList, play, pulse, S } from '../ui/motion';
import { close, closeKey, hasKey, openPage, openSheet, topLayer, useLayer } from '../ui/nav';
import { Pic } from '../ui/pic';
import { edit, SetTable, shake, stamp, type SetsApi } from '../ui/sets';
import { Sortable } from '../ui/sortable';
import { editNote, openExercise, openPrefs, pickExercises } from './exercises';
import { openRest, SHORT } from '../games/rest';
import { SipButton } from './agua';
import { warmArena } from '../games/arena';
import { snapWorkout } from './camera';
import { RestWall, socialOn } from './community';
import { DuoBanner } from './duo';
import { askHours } from './hora';
import { openSummary } from './summary';
import { goalOf, hold, HoldBar, startHold } from './hold';
import { rec } from '../ruta/rec';

export const openLogger = (from?: Element | null) => openPage(() => <Logger />, { key: 'log', from, cls: 'log', label: 'Entreno en curso' });
async function free(): Promise<boolean> { const l = live.value; if (!l) return true; const old = stale(l) && totals(l).any, v = await ask('Ya tienes un entreno en curso', `«${nice(l.name)}», empezado ${whenText(l.start, Date.now())}.`, [...(old ? [{ value: 'end', label: 'Terminarlo', main: true }] : []), { value: 'go', label: 'Seguir con ese', main: !old }, { value: 'drop', label: 'Descartarlo y empezar otro', bad: true }]); if (v === 'go') openLogger(); if (v === 'end') void end(true); if (v !== 'drop') return false; const undo = discard(); toast('Entreno descartado', 'Deshacer', undo); return true; }
export async function startRoutine(id: string, from?: Element | null) { const r = routines.value[id]; if (!r || !(await free())) return; wakeAudio(); clearToast(); beginRoutine(r); buzz('ok'); openLogger(from); }
export async function startEmpty(from?: Element | null) { if (!(await free())) return; wakeAudio(); begin('Entreno libre', []); openLogger(from); }
export async function startItems(name: string, items: any[], rid?: string, from?: Element | null) { if (!(await free())) return; wakeAudio(); begin(name, items, rid); buzz('ok'); openLogger(from); }

let pager: HTMLElement | null = null;
const goTo = (i: number, smooth = true) => { editLive(l => (l.cur = i)); pager?.scrollTo({ left: i * pager.clientWidth, behavior: smooth && !calm() ? 'smooth' : 'auto' }); };
/** Marca una serie: completa lo que falte, celebra el récord, parte el descanso y muestra lo que sigue. */
function toggle(i: number, j: number, row: HTMLElement | null) {
  const l = live.value!, it = l.items[i]; if (!it.sets[j].ok) { const f = missing(it, j); if (f) { buzz('bad'); shake(row); edit(api, i, j, f); return; } } wakeAudio(); const r = toggleSet(i, j), n = live.value!; closePad(); if (!r.ok) { buzz('tap'); return; }
  const pr = livePR(n, i, j); buzz(pr ? 'pr' : 'ok'); requestAnimationFrame(() => stamp(row, !!pr)); if (pr) toast(pr.kind === 'kg' ? `Récord: ${kgText(pr.now, it.ex)} en ${ex(it.ex).name}` : `Récord en ${ex(it.ex).name}`, undefined, undefined, true); if (r.rest) { startRest(r.rest, i, j); if (profile.value.games.on && profile.value.games.auto && r.rest >= SHORT) setTimeout(() => { if (live.value?.rest && !hasKey('rest') && hasKey('log')) toRest('juego'); }, 900); } else if (n.rest) skipRest();
  const nx = nextSet(n, i, j); if (nx && nx[0] !== i && it.ss != null && n.items[nx[0]].ss === it.ss) setTimeout(() => goTo(nx[0]), 420);
}
export const api: SetsApi = { ns: 'live', mode: 'live', item: i => live.value?.items[i], set: setField, kind: (i, j, k) => editLive(l => { l.items[i].sets[j].kind = k; }), remove: (i, j) => { const undo = removeSet(i, j); toast('Serie borrada', 'Deshacer', undo); }, toggle, pr: (i, j) => !!live.value && !!livePR(live.value, i, j) };

function Elapsed() { useClock(); return <Roll v={clock(now.value - (live.value?.start || now.value))} />; }
function Logger() {
  const l = live.value, layer = useLayer(), r = useRef<HTMLDivElement>(null), tm = useRef(0), n = l?.items.length || 0, cur = Math.min(l?.cur || 0, Math.max(0, n - 1));
  useEffect(() => { keepAwake(true); return () => keepAwake(false); }, [profile.value.awake]); useEffect(() => { if (profile.value.games.on) setTimeout(warmArena, 1200); }, []);
  useLayoutEffect(() => { pager = r.current; if (pager) pager.scrollLeft = cur * pager.clientWidth; return () => { pager = null; }; }, [!!n]);
  // si cambió el orden o la cantidad de ejercicios, la página visible se acomoda al ejercicio actual
  const order = l?.items.map(i => i.ex).join(); useLayoutEffect(() => { if (pager) pager.scrollLeft = cur * pager.clientWidth; }, [order]);
  // si se cierra el entreno desde otro lado, esta página se va sola
  useEffect(() => { if (!l && layer && !layer.closing.value) close(layer); }, [!l]); if (!l) return null;
  const scroll = () => { clearTimeout(tm.current); tm.current = window.setTimeout(() => { if (!pager || !live.value) return; const i = Math.round(pager.scrollLeft / Math.max(1, pager.clientWidth)); if (i !== live.value.cur && i < live.value.items.length) { closePad(); editLive(q => (q.cur = i)); } }, 70); };
  const add = async () => { const ids = await pickExercises({ title: 'Agregar ejercicios', multi: true }); if (ids?.length) { const at = live.value!.items.length; addExercises(ids); setTimeout(() => goTo(at), 60); } };
  return <div class="lg" data-nodrag={pad.value ? '' : undefined}><header class="lg-h"><IconButton icon="down" label="Minimizar el entreno" onClick={() => close(layer!)} /><button type="button" class="lg-n" onClick={async () => { const v = await prompt('Nombre del entreno', l.name); if (v?.trim()) editLive(q => { q.name = v.trim(); }); }}><b>{nice(l.name)}</b><small><Elapsed /></small></button><Button kind="paper" onClick={() => end()}>Terminar</Button></header>
    <DuoBanner />{n ? <><Strip add={add} /><div class="pager" ref={r} onScroll={scroll} data-nodrag>{l.items.map((_, i) => <article class="xp" data-scroll key={i + l.items[i].ex} aria-hidden={i !== cur}>{Math.abs(i - cur) < 2 && <Exercise i={i} />}</article>)}</div></> : <div class="lg-0"><h2>Entreno libre</h2><p>Agrega lo que vayas haciendo. Si te gusta cómo quedó, al terminar lo puedes guardar como rutina.</p><Button kind="main" big icon="plus" onClick={add}>Agregar ejercicio</Button></div>}
    {pad.value ? <Keypad /> : n ? <Dock i={cur} /> : null}</div>;
}
/** Tira con todos los ejercicios: dónde vas y cuánto falta en cada uno. */
function Strip({ add }: { add: () => void }) {
  const l = live.value!, r = useRef<HTMLDivElement>(null), cur = l.cur || 0; useEffect(() => { const s = r.current, e = s?.children[cur + 1] as HTMLElement | undefined; if (s && e) s.scrollTo({ left: e.offsetLeft - (s.clientWidth - e.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' }); }, [cur, l.items.length]);
  return <div class="strip" ref={r} data-nodrag><button type="button" class="st st-b" aria-label="Ver y ordenar todos los ejercicios" onClick={openOverview}><Icon n="drag" s={20} /></button>{l.items.map((it, i) => { const k = doneCount(it), n = it.sets.length; return <button type="button" key={i} class={cx('st', i === cur && 'on', k === n && n && 'ok', it.ss != null && 'ss', it.ss != null && l.items[i + 1]?.ss === it.ss && 'ss-n')} aria-label={`${ex(it.ex).name}: ${k} de ${n} series`} aria-current={i === cur} onClick={() => { buzz('tap'); closePad(); goTo(i); }}><Pic e={ex(it.ex)} /><i style={{ '--p': n ? k / n : 0 }} />{k === n && n > 0 && <em><Icon n="check" s={12} w={4} /></em>}</button>; })}<button type="button" class="st st-b" aria-label="Agregar ejercicio" onClick={add}><Icon n="plus" s={21} /></button></div>;
}
function Exercise({ i }: { i: number }) {
  const l = live.value!, it = l.items[i], e = ex(it.ex), p = prefs(it.ex), h = index.value.byEx.get(it.ex) || [], coach = useMemo(() => (profile.value.coach ? advise(e, h, it.sets.map(s => s.plan || s), it.range, p, l.start, unit(it.ex)) : null), [it.ex, it.sets.length, h, p, profile.value.coach, unit(it.ex)]), wu = it.sets.some(s => s.kind === 'warmup'), heavy = e.metric === 'weight' && it.sets.some((s, j) => !s.ok && (s.kg ?? ghost(it, j, 'kg') ?? 0) >= 30), mate = it.ss != null ? l.items.filter((x, k) => k !== i && x.ss === it.ss) : [];
  return <><div class="xp-h"><button type="button" class="xp-p" data-card aria-label={`Ver cómo se hace ${e.name}`} onClick={q => openExercise(it.ex, q.currentTarget)}><Pic e={e} /></button><div class="xp-t"><h2>{e.name}</h2><p>{mate.length ? `Superserie con ${mate.map(x => ex(x.ex).name.toLowerCase()).join(' y ')}` : [e.gear, it.range ? `${it.range} reps${e.side ? ' por lado' : ''}` : e.side && 'por lado'].filter(Boolean).join(', ')}</p></div><IconButton icon="dots" label="Opciones del ejercicio" onClick={() => itemMenu(i)} /></div>
    {(p.note || it.note) && <button type="button" class="fix" onClick={() => (p.note ? editNote(it.ex) : itemNote(i))}><Icon n="note" s={18} /><span>{[p.note, it.note].filter(Boolean).join('. ')}</span></button>}
    {coach && <div class={cx('coach', 'mv-' + coach.move)}><b>{coach.title}</b>{coach.why && <span>{coach.why}</span>}</div>}
    <SetTable a={api} i={i} /><div class="row xp-a"><Button icon="plus" onClick={() => { buzz('tap'); addSet(i); }}>Serie</Button>{!wu && heavy && <Button onClick={() => { const n = addWarmup(i); buzz('ok'); toast(n ? `Agregué ${plural(n, 'serie', 'series')} de calentamiento` : 'Ese peso no necesita calentamiento'); }}>Calentamiento</Button>}</div></>;
}
/** Barra de abajo: descanso en curso o el siguiente paso, siempre en el mismo lugar del pulgar. */
function Dock({ i }: { i: number }) {
  const l = live.value!, it = l.items[i], j = pending(it), n = j >= 0 ? null : nextSet(l, i, it.sets.length), r = useRef<HTMLDivElement>(null), rest = l.rest; useLayoutEffect(() => { play(r.current, { transform: ['translateY(40px)', 'none'], opacity: [0.4, 1] }, S.snap)?.finished.then(a => a.cancel()).catch(() => {}); }, [!!rest]);
  const e = ex(it.ex), row = () => document.querySelector<HTMLElement>(`[data-row="live:${i}.${j}"]`), aim = (a: number, b: number) => { const q = l.items[a], s = q.sets[b], v: any = { kind: s.kind }; for (const f of ['kg', 'reps', 'secs', 'mins', 'km'] as const) v[f] = s[f] ?? ghost(q, b, f); return missing(q, b) ? '' : setText(ex(q.ex), v); };
  if (hold.value && l.items[hold.value.i]?.sets[hold.value.j]) return <div class="dock" ref={r}><HoldBar done={(a, b, s) => { setField(a, b, 'secs', s); toggle(a, b, document.querySelector<HTMLElement>(`[data-row="live:${a}.${b}"]`)); }} /></div>;
  return <div class={cx('dock', rest && 'resting')} ref={r}>{rest && <RestBar next={(() => { const q = nextSet(l, rest.i, rest.j); return q ? (q[0] !== rest.i ? `Luego ${ex(l.items[q[0]].ex).name.toLowerCase()}` : `Luego ${setTag(l.items[q[0]].sets, q[1], true)}${aim(q[0], q[1]) ? ': ' + aim(q[0], q[1]) : ''}`) : 'Fue la última serie'; })()} />}{rest && rest.total >= SHORT * 1000 && <RestExtras />}
    {j >= 0 && e.metric === 'time' ? <button type="button" class="go" onClick={() => startHold(i, j)}><span><b>Partir {setTag(it.sets, j, true)}</b><small>Aguanta {goalOf(i, j)} s{e.side && ' por lado'}</small></span><Icon n="timer" s={27} w={2.8} /></button>
      : j >= 0 ? <button type="button" class="go" onClick={() => toggle(i, j, row())}><span><b>Marcar {setTag(it.sets, j, true)}</b><small>{aim(i, j) || (e.metric === 'time' ? 'Anota los segundos' : 'Anota peso y repeticiones')}</small></span><Icon n="check" s={27} w={3.4} /></button>
      : n ? <button type="button" class="go nx" onClick={() => { buzz('tap'); goTo(n[0]); }}><Pic e={ex(l.items[n[0]].ex)} /><span><b>{ex(l.items[n[0]].ex).name}</b><small>Siguiente ejercicio</small></span><Icon n="right" s={25} w={3} /></button> : <button type="button" class="go" onClick={() => end()}><span><b>Terminar entreno</b><small>Hiciste todas las series</small></span><Icon n="trophy" s={25} /></button>}</div>;
}
/** Mientras descansas: jugar, mirar la comunidad o sacar una foto, sin salir de la app. */
const toRest = (mode: 'juego' | 'gente') => openRest({ mode, wall: () => <RestWall />, onDone: n => goTo(n.i, false) });
function RestExtras() {
  useClock(); const r = live.value?.rest, on = !!r && r.end - now.value > SHORT * 1000; return <div class={cx('rx', !on && 'off')} aria-hidden={!on}>{profile.value.games.on && <button type="button" disabled={!on} onClick={() => toRest('juego')}><Icon n="juego" s={20} />Jugar</button>}{socialOn() && <button type="button" disabled={!on} onClick={() => toRest('gente')}><Icon n="gente" s={20} />Comunidad</button>}<button type="button" disabled={!on} onClick={() => void snapWorkout()}><Icon n="camera" s={20} />Foto</button><SipButton off={!on} /></div>;
}
function RestBar({ next }: { next: string }) {
  useClock(); const r = live.value?.rest; if (!r) return null; const left = r.end - now.value, k = Math.max(0, Math.min(1, left / Math.max(1, r.total)));
  return <div class={cx('rest', left <= 0 && 'end')} role="timer" aria-label="Descanso"><i style={{ transform: `scaleX(${k})` }} /><button type="button" onClick={() => adjustRest(-15)} aria-label="Quitar 15 segundos">−15</button><div><Roll v={left > 0 ? clock(left) : '¡Dale!'} /><small>{next}</small></div><button type="button" onClick={() => adjustRest(15)} aria-label="Sumar 15 segundos">+15</button><button type="button" class="sk" onClick={() => { buzz('tap'); skipRest(); }}>Saltar</button></div>;
}
async function itemNote(i: number) { const it = live.value!.items[i], v = await prompt('Nota de hoy', it.note || '', { text: 'Queda guardada solo en este entreno.', label: 'Nota', area: true }); if (v != null) editLive(l => { if (v.trim()) l.items[i].note = v.trim(); else delete l.items[i].note; }); }
async function itemMenu(i: number) {
  const l = live.value!, it = l.items[i], e = ex(it.ex), nx = l.items[i + 1], v = await menu(e.name, [{ value: 'swap', label: 'Cambiar por otro', text: 'Por ejemplo, si la máquina está ocupada', icon: 'swap' }, { value: 'note', label: it.note ? 'Editar la nota de hoy' : 'Escribir una nota de hoy', icon: 'note' }, { value: 'fix', label: prefs(it.ex).note ? 'Editar la nota fija' : 'Escribir una nota fija', text: 'Aparece cada vez que haces este ejercicio', icon: 'edit' }, { value: 'set', label: 'Unidad, barra, salto y descanso', icon: 'timer' }, it.ss != null ? { value: 'un', label: 'Separar la superserie', icon: 'link' } : nx ? { value: 'ss', label: `Superserie con ${ex(nx.ex).name.toLowerCase()}`, text: 'Alternas entre los dos y descansas al final', icon: 'link' } : null, { value: 'del', label: 'Quitar de este entreno', icon: 'trash', bad: true }]);
  if (v === 'swap') { const r = await pickExercises({ title: 'Cambiar por…', like: it.ex }); if (r) { replaceItem(i, r[0]); toast(`Cambiado por ${ex(r[0]).name}`); if (it.sets.some(s => s.ok)) setTimeout(() => goTo(i + 1), 60); } } else if (v === 'note') itemNote(i); else if (v === 'fix') editNote(it.ex); else if (v === 'set') openPrefs(it.ex, { get: () => live.value?.items[i]?.rest, set: r => editLive(q => { q.items[i].rest = r; }) });
  else if (v === 'ss') editLive(q => { const a = q.items[i], b = q.items[i + 1], id = b.ss ?? Math.max(0, ...q.items.map(x => x.ss || 0)) + 1; a.ss = b.ss = id; }); else if (v === 'un') editLive(q => { const s = q.items[i].ss; delete q.items[i].ss; const g = q.items.filter(x => x.ss === s); if (g.length === 1) delete g[0].ss; }); else if (v === 'del') { const undo = removeItem(i); toast('Ejercicio quitado', 'Deshacer', undo); }
}
/** Vista de todo el entreno, para saltar, ordenar o quitar. */
function openOverview() {
  const B = () => { const l = live.value, box = useRef<HTMLDivElement>(null), layer = useLayer(); if (!l) return null; return <><SheetTop title="Todo el entreno" text={(() => { const t = totals(l); return `${t.ok} de ${t.all} series hechas`; })()} /><div class="ov" data-scroll ref={box}><Sortable items={l.items} keyOf={(x, i) => x.ex + i} onMove={moveItem} render={(it, i, handle) => <div class={cx('ov-r', i === (l.cur || 0) && 'on', it.ss != null && 'ss')} data-key={it.ex + i}><button type="button" class="ov-b" onClick={() => { close(layer!); goTo(i, false); }}><Pic e={ex(it.ex)} /><span><b>{ex(it.ex).name}</b><small>{doneCount(it)} de {plural(it.sets.length, 'serie', 'series')}</small></span></button><IconButton icon="x" label={`Quitar ${ex(it.ex).name}`} s={18} onClick={() => { const f = flipList(box.current), undo = removeItem(i); f(); toast('Ejercicio quitado', 'Deshacer', undo); }} />{handle}</div>} /></div><div class="ask-b"><Button wide icon="note" onClick={async () => { const v = await prompt('Nota del entreno', live.value?.note || '', { label: 'Nota', area: true, placeholder: 'Cómo te sentiste, qué cambiar…' }); if (v != null) editLive(q => { if (v.trim()) q.note = v.trim(); else delete q.note; }); }}>{l.note ? 'Editar nota del entreno' : 'Nota del entreno'}</Button><Button wide kind="bad" onClick={async () => { if ((await ask('¿Descartar el entreno?', 'No se guardará nada de lo que anotaste hoy.', [{ value: 'y', label: 'Descartar', bad: true }, { value: 'n', label: 'Seguir entrenando' }])) !== 'y') return; const undo = discard(); toast('Entreno descartado', 'Deshacer', undo); }}>Descartar entreno</Button></div></>; };
  openSheet(() => <B />, { label: 'Todo el entreno', key: 'ov' });
}
/** Cierre: pregunta por lo que falta y revisa la hora. Si calza, no molesta. `back` = volvió a la app y el entreno seguía abierto. */
export async function end(back = false) {
  closePad(); const l = live.value; if (!l) return; const t = totals(l), t1 = Date.now(), stay = () => { if (!back) return; editLive(q => { q.still = Date.now(); }); if (!hasKey('log')) openLogger(); };
  if (!t.any) { const v = await ask(back ? '¿Sigues entrenando?' : 'Todavía no marcas ninguna serie', back ? `Empezaste «${nice(l.name)}» ${whenText(l.start, t1)} y no has marcado ninguna serie.` : undefined, [{ value: 'go', label: 'Seguir entrenando', main: true }, { value: 'x', label: 'Descartar entreno', bad: true }]); if (v === 'x') { const undo = discard(); toast('Entreno descartado', 'Deshacer', undo); } else if (v === 'go') stay(); return; }
  const n = t.all - t.ok, u = usual(l.rid, l.items), h = review(l.start, marksOf(l.items), t1, u.ms, l.still, back ? 4 * MIN : QUIET); let at = { start: l.start, end: t1 }; const odd = back || isOdd(h);
  if (odd) {
    const why = whyText(h, l.start, t1, u.known ? u.ms : undefined), v = await askHours({ title: back ? '¿Ya terminaste?' : 'Revisa la hora', text: back ? `«${nice(l.name)}» sigue abierto. ${why}` : why, note: n > 0 ? `${n === 1 ? 'Falta 1 serie' : `Faltan ${n} series`} por marcar: se guarda solo lo que marcaste.` : undefined, start: h.start, end: h.end, ok: 'Guardar entreno', no: 'Seguir entrenando',
      guesses: [h.last != null && { label: `Última serie, ${fmtTime(h.last + MIN)}`, start: h.start, end: h.last + MIN }, u.known && { label: `Lo de siempre, ${duration(u.ms)}`, start: h.start, end: Math.min(t1, h.start + u.ms) }, t1 - h.start < 8 * HOUR && { label: `Recién, ${fmtTime(t1)}`, start: h.start, end: t1 }, h.first != null && { label: `Desde las ${fmtTime(l.start)}`, start: l.start, end: h.end }] });
    if (v === 'no') stay(); if (!v || v === 'no' || live.value?.id !== l.id) return; at = v;
  } else if (n > 0) { const v = await ask(`Te ${n === 1 ? 'falta 1 serie' : `faltan ${n} series`}`, 'Se guarda solo lo que marcaste.', [{ value: 'go', label: 'Terminar igual', main: true }, { value: 'no', label: 'Seguir entrenando' }]); if (v !== 'go') return; }
  skipRest(); const w = finish(at.end, at.start, odd); if (!w) return; buzz('pr'); if (hasKey('log')) closeKey('log'); setTimeout(() => openSummary(w.id, true), 260);
}
let asked = 0, again = 0;
/** Un entreno que quedó abierto: al volver a la app, o si pasa mucho rato sin tocarlo, pregunta si ya terminó. */
export function checkOpen() {
  clearTimeout(again); const l = live.peek(), t = Date.now(); if (!l || document.hidden || rec.peek() || (l.rest?.end || 0) > t || t - asked < 10 * MIN || !stale(l, t)) return; /* hay otra cosa encima: espera su turno */ if (topLayer.peek()?.kind === 'sheet' || hasKey('rest')) { again = window.setTimeout(checkOpen, 1500); return; }
  asked = t; keepAwake(false); /* mientras no conteste, la pantalla se puede apagar */ void end(true).then(() => { asked = Date.now(); if (live.peek() && hasKey('log')) keepAwake(true); });
}
export function setupOpen() { setTimeout(checkOpen, 1200); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(checkOpen, 500); }); setInterval(checkOpen, 6e4); }
/** Barrita flotante con el entreno en curso, cuando no estás en la pantalla de entrenar. */
export function MiniPlayer() {
  useClock(); const l = live.value, r = useRef<HTMLButtonElement>(null); useEffect(() => { pulse(r.current); }, [!!l]); if (!l) return null; const left = (l.rest?.end || 0) - now.value, t = totals(l);
  return <button type="button" class={cx('mp', left > 0 && 'resting')} data-card ref={r} onClick={e => openLogger(e.currentTarget)}><i style={{ transform: `scaleX(${left > 0 ? left / Math.max(1, l.rest!.total) : t.all ? t.ok / t.all : 0})` }} /><span><b>{nice(l.name)}</b><small>{left > 0 ? 'Descanso' : stale(l, now.value) ? '¿Olvidaste terminar?' : `${t.ok} de ${t.all} series`}</small></span><em><Roll v={clock(left > 0 ? left : now.value - l.start)} /></em><Icon n="up" s={20} w={2.8} /></button>;
}
