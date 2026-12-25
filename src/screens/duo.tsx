/** Antes y después: una foto al llegar y otra al salir, sin poses ni filtros. Es opcional, se guarda solo en el teléfono y nadie la ve si no la compartes. */
import { useRef, useState } from 'preact/hooks';
import type { Workout } from '../core/types';
import { cap, duration, fmtDate, fmtTime, MIN } from '../core/util';
import { dropPhoto, savePhoto, usePhoto } from '../data/photos';
import { editLive, index, live, patchProfile, profile, saveWorkout, workouts } from '../data/store';
import { ask, Button, cx, Icon, IconButton, menu, nice, PageTop, Section, toast } from '../ui/kit';
import { buzz } from '../ui/motion';
import { openPage } from '../ui/nav';
import { takePhoto } from './camera';
import { openShare } from './share';

export const PRE = 'Así llegué', POST = 'Así salí';
export async function takePre() { const b = await takePhoto(PRE); if (!b || !live.value) return; const old = live.value.pre, id = await savePhoto(b); editLive(l => { l.pre = id; delete l.noPre; }); if (old) void dropPhoto(old); toast('Lista. Al terminar te pido la de salida'); }
/** Foto de llegada o de salida de un entreno ya guardado. */
export async function takeFor(wid: string, k: 'pre' | 'post'): Promise<boolean> { const b = await takePhoto(k === 'pre' ? PRE : POST), w = workouts.value[wid]; if (!b || !w) return false; const old = w[k], id = await savePhoto(b); saveWorkout({ ...workouts.value[wid], [k]: id }); if (old) void dropPhoto(old); return true; }
/** Invitación al empezar: desaparece con la primera serie marcada, o si hoy no quieres. */
export function DuoBanner() {
  const l = live.value; if (!l || profile.value.noDuo || l.noPre || (!l.pre && l.items.some(i => i.sets.some(s => s.ok))) || (l.pre && l.items.some(i => i.sets.some(s => s.ok)))) return null;
  if (l.pre) return <div class="duo-b ok"><Mini id={l.pre} /><span><b>{PRE}</b><small>Al terminar te pido la de salida</small></span></div>;
  const no = async () => { editLive(q => { q.noPre = true; }); const n = Object.values(workouts.value).sort((a, b) => b.start - a.start).slice(0, 4).filter(w => !w.pre && !w.post).length; if (n >= 4) { const v = await ask('¿Dejo de preguntarte por la foto?', 'La puedes volver a activar en Ajustes.', [{ value: 'y', label: 'Sí, no preguntes más' }, { value: 'n', label: 'Solo hoy no', main: true }]); if (v === 'y') patchProfile({ noDuo: true }); } };
  return <div class="duo-b"><button type="button" onClick={() => void takePre()}><Icon n="camera" s={24} /><span><b>¿Cómo llegaste hoy?</b><small>Una foto al llegar y otra al salir</small></span></button><IconButton icon="x" label="Hoy no" s={20} onClick={() => void no()} /></div>;
}
const Mini = ({ id }: { id: string }) => { const u = usePhoto(id); return <i class="duo-m">{u && <img src={u} alt="" />}</i>; };
function Half({ w, k }: { w: Workout; k: 'pre' | 'post' }) { const id = w[k], u = usePhoto(id), t = k === 'pre' ? PRE : POST, at = fmtTime(k === 'pre' ? w.start : w.end); return id ? <button type="button" class="duo-h" onClick={() => openDuo(w.id)}>{u && <img src={u} alt={`${t}, foto`} />}<span><b>{t}</b><small>{at}</small></span></button> : <button type="button" class="duo-h no" onClick={() => void takeFor(w.id, k)}><Icon n="camera" s={30} /><b>{t}</b><small>Sacar foto</small></button>; }
/** El par dentro del resumen. Recién terminado, invita a completar la de salida. */
export function DuoBlock({ w, fresh }: { w: Workout; fresh: boolean }) {
  if (!w.pre && !w.post && (!fresh || profile.value.noDuo || Date.now() - w.end > 90 * MIN)) return null; if (!w.pre && !w.post) return <button type="button" class="duo-1" onClick={() => void takeFor(w.id, 'post')}><Icon n="camera" s={26} /><span><b>¿Cómo saliste?</b><small>Una foto sin poses, para ti</small></span><Icon n="right" s={20} /></button>;
  return <Section title="Antes y después" class="duo"><div class="duo-2"><Half w={w} k="pre" /><Half w={w} k="post" /></div>{w.pre && w.post && fresh && <Button wide icon="share" onClick={() => openShare({ kind: 'entreno', id: w.id }, 'duo')}>Compartir el antes y después</Button>}</Section>;
}
/** Los dos momentos uno encima del otro: se arrastra la línea para comparar. */
export function openDuo(wid: string) {
  const B = () => {
    const w = workouts.value[wid], a = usePhoto(w?.pre), b = usePhoto(w?.post), [x, setX] = useState(50), r = useRef<HTMLDivElement>(null), on = useRef(false); if (!w || (!w.pre && !w.post)) return <PageTop title={<h2>Sin fotos</h2>} />; const both = !!(w.pre && w.post), move = (e: PointerEvent) => { if (!on.current || !both) return; const q = r.current!.getBoundingClientRect(); setX(Math.min(97, Math.max(3, ((e.clientX - q.left) / q.width) * 100))); };
    const more = async () => { const v = await menu('Antes y después', [{ value: 'pre', label: w.pre ? 'Cambiar la de llegada' : 'Agregar la de llegada', icon: 'camera' }, { value: 'post', label: w.post ? 'Cambiar la de salida' : 'Agregar la de salida', icon: 'camera' }, { value: 'del', label: both ? 'Quitar las dos fotos' : 'Quitar la foto', icon: 'trash', bad: true }], 'Se guardan solo en este teléfono.'); if (v === 'pre' || v === 'post') void takeFor(wid, v); else if (v === 'del') { const { pre, post, ...rest } = w; saveWorkout(rest); let undo = false; toast(both ? 'Fotos quitadas' : 'Foto quitada', 'Deshacer', () => { undo = true; saveWorkout(w); }); setTimeout(() => { if (!undo) { if (pre) void dropPhoto(pre); if (post) void dropPhoto(post); } }, 7000); } };
    return <><PageTop title={<h2>{cap(fmtDate(w.start, { weekday: 'long', day: 'numeric', month: 'short' }))}</h2>} right={<><IconButton icon="share" label="Compartir" onClick={() => openShare({ kind: 'entreno', id: wid }, both ? 'duo' : undefined)} /><IconButton icon="dots" label="Más opciones" onClick={more} /></>} /><div class="body duo-p"><div class="duo-c" ref={r} data-nodrag onPointerDown={e => { on.current = true; r.current!.setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={() => { on.current = false; }} onPointerCancel={() => { on.current = false; }}>{both ? <>{b && <img src={b} alt={`${POST}, foto`} draggable={false} />}{a && <img src={a} alt={`${PRE}, foto`} draggable={false} style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }} />}<i style={{ left: x + '%' }} /><em class="l">{PRE}<small>{fmtTime(w.start)}</small></em><em class="r">{POST}<small>{fmtTime(w.end)}</small></em></> : <><img src={a || b || ''} alt="" draggable={false} /><em class="l">{w.pre ? PRE : POST}<small>{fmtTime(w.pre ? w.start : w.end)}</small></em></>}</div>{both && <input class="sr" type="range" min="3" max="97" value={x} aria-label="Comparar antes y después" onInput={e => setX(+e.currentTarget.value)} />}<p class="note">{nice(w.name)}, {duration(w.end - w.start)}{both ? '. Arrastra la línea para comparar.' : '.'}</p>{!both && <Button wide big icon="camera" onClick={() => void takeFor(wid, w.pre ? 'post' : 'pre')}>{w.pre ? 'Sacar la de salida' : 'Agregar la de llegada'}</Button>}</div></>;
  }; openPage(() => <B />, { label: 'Antes y después', key: 'duo', drag: false });
}
/** Tira con los últimos pares, en el historial. */
export function DuoStrip() {
  const l = index.value.list.filter(w => w.pre || w.post); if (!l.length) return null; return <Section title="Antes y después" right={l.length > 6 ? <Button kind="ghost" onClick={openAlbum}>Ver {l.length}</Button> : undefined}><div class="duo-s">{l.slice(0, 6).map(w => <Pair w={w} key={w.id} />)}</div></Section>;
}
function Pair({ w }: { w: Workout }) { const a = usePhoto(w.pre), b = usePhoto(w.post); return <button type="button" class="duo-t" onClick={() => { buzz('tap'); openDuo(w.id); }}><span class={cx(!(w.pre && w.post) && 'one')}>{w.pre && <i>{a && <img src={a} alt="" loading="lazy" />}</i>}{w.post && <i>{b && <img src={b} alt="" loading="lazy" />}</i>}</span><small>{fmtDate(w.start, { day: 'numeric', month: 'short' })}</small></button>; }
function openAlbum() { openPage(() => <><PageTop title={<h2>Antes y después</h2>} /><div class="body"><div class="duo-g">{index.value.list.filter(w => w.pre || w.post).map(w => <Pair w={w} key={w.id} />)}</div></div></>, { label: 'Antes y después', key: 'album' }); }
