/** Ejercicios propios que ahora vienen en la biblioteca: se ofrece juntarlos sin perder el historial. */
import { useState } from 'preact/hooks';
import { plural } from '../core/util';
import { index, joinExercises, saveCustom, snapshot, twins } from '../data/store';
import { Button, cx, Icon, PageTop, toast } from '../ui/kit';
import { buzz } from '../ui/motion';
import { close, openPage, useLayer } from '../ui/nav';
import { Pic } from '../ui/pic';

/** Tarjeta que lleva a juntarlos. `only`: la ficha de un ejercicio propio. */
export function JuntarCard({ only }: { only?: string }) {
  const l = twins.value.filter(([c]) => !only || c.id === only); if (!l.length) return null; const e = l[0][1];
  return <button type="button" class="esp-c" data-card onClick={q => openPage(() => <Juntar only={only} />, { from: q.currentTarget, key: 'juntar', label: 'Juntar ejercicios' })}><Pic e={e} /><span><b>{only ? 'LightW ya trae este ejercicio' : l.length === 1 ? 'Un ejercicio tuyo ahora viene animado' : `${l.length} ejercicios tuyos ahora vienen animados`}</b><small>{only ? `Se llama ${e.name}. Júntalos y conserva tu historial` : 'Júntalos y conserva tu historial'}</small></span><Icon n="right" s={22} /></button>;
}
function Juntar({ only }: { only?: string }) {
  const layer = useLayer(), [all] = useState(() => twins.value.filter(([c]) => !only || c.id === only).map(([c, e]) => [c, e, index.value.byEx.get(c.id)?.length || 0] as const)), [off, setOff] = useState<string[]>([]), [busy, setBusy] = useState(false), on = all.filter(([c]) => !off.includes(c.id));
  const join = async () => { setBusy(true); await snapshot(true); const undo = joinExercises(Object.fromEntries(on.map(([c, e]) => [c.id, e.id]))); buzz('ok'); close(layer!); toast(on.length === 1 ? 'Ejercicio juntado' : `${on.length} ejercicios juntados`, 'Deshacer', undo); };
  const apart = () => { const l = all.map(([c]) => c); for (const c of l) saveCustom({ ...c, apart: true }); close(layer!); toast(l.length === 1 ? 'Queda aparte' : 'Quedan aparte', 'Deshacer', () => l.forEach(saveCustom)); };
  return <><PageTop title={<h2>Juntar ejercicios</h2>} /><div class="body has-bar"><p class="lead">{all.length === 1 ? 'Este ejercicio lo creaste o importaste tú, y ahora viene en LightW con animación y técnica.' : 'Estos ejercicios los creaste o importaste tú, y ahora vienen en LightW con animación y técnica.'} Al juntarlos, tu historial, tus rutinas, tus objetivos y tus notas pasan al de LightW.</p>
    <div class="xl">{all.map(([c, e, n]) => { const y = !off.includes(c.id); return <button type="button" class={cx('xr', y && 'sel')} key={c.id} aria-pressed={y} onClick={() => { buzz('tap'); setOff(y ? [...off, c.id] : off.filter(x => x !== c.id)); }}><Pic e={e} /><span class="xr-t"><b>{e.name}</b><small>El tuyo: {c.name}{n ? `, ${plural(n, 'vez', 'veces')}` : ''}</small></span><i class={cx('tick', y && 'on')}>{y && <Icon n="check" s={18} w={3} />}</i></button>; })}</div>
    <Button kind="ghost" wide onClick={apart}>{all.length === 1 ? 'Dejarlo aparte' : 'Dejarlos aparte'}</Button></div>
    <div class="bar on"><Button kind="main" big wide disabled={!on.length || busy} onClick={join}>{on.length > 1 ? `Juntar ${on.length} ejercicios` : 'Juntar'}</Button></div></>;
}
