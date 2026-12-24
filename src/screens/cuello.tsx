/** Cuello: cuándo no entrenarlo, cómo partir y qué se sabe. Los textos y sus fuentes están en core/cuello.ts. */
import { CUELLO_FACTS, CUELLO_HOW, CUELLO_SRC, CUELLO_START, CUELLO_URGENT, CUELLO_VISIT } from '../core/cuello';
import { ex } from '../data/store';
import { Button, Icon, PageTop, Section } from '../ui/kit';
import { openPage } from '../ui/nav';
import { Pic } from '../ui/pic';
import { addToRoutine, openExercise } from './exercises';

const Ref = ({ n }: { n: number }) => <a class="ref" href={CUELLO_SRC[n - 1].url} target="_blank" rel="noopener noreferrer" aria-label={`Fuente ${n}: ${CUELLO_SRC[n - 1].who}`}>{n}</a>;
export const openCuello = (from?: Element | null) => openPage(() => <Cuello />, { from, key: 'cuello', label: 'Antes de entrenar el cuello' });
/** Tarjeta que lleva a la página. */
export const CuelloCard = () => <button type="button" class="esp-c" data-card onClick={e => openCuello(e.currentTarget)}><Pic e={ex('neck_iso')} /><span><b>Antes de entrenar el cuello</b><small>Cómo partir liviano y cuándo no conviene hacerlo</small></span><Icon n="right" s={22} /></button>;

function Cuello() {
  return <><PageTop title={<h2>Cuello</h2>} /><div class="body has-bar esp">
    <p class="lead">El cuello se entrena como cualquier músculo, pero con menos peso y más paciencia. LightW no puede decirte por qué te duele.</p>
    <section class="esp-u"><h2>Anda a urgencias si el dolor viene con</h2><ul>{CUELLO_URGENT.map(x => <li>{x}</li>)}</ul><p>En Chile, el SAMU responde en el <a href="tel:131">131</a>. <Ref n={1} /></p></section>
    <Section title="No lo entrenes sin consultar si"><ul class="esp-l">{CUELLO_VISIT.map(x => <li>{x}</li>)}</ul><p class="note">Son las señales de MedlinePlus para pedir hora con un médico. <Ref n={1} /></p></Section>
    <Section title="Cómo partir"><ul class="esp-l">{CUELLO_HOW.map(h => <li>{h.x}{h.s?.map(n => <> <Ref n={n} /></>)}</li>)}</ul></Section>
    <Section title="Tres para empezar"><div class="rail" data-nodrag>{CUELLO_START.map(ex).map(e => <button type="button" class="mini" data-card onClick={q => openExercise(e.id, q.currentTarget)}><Pic e={e} /><b>{e.name}</b><small>{e.gear}</small></button>)}</div></Section>
    <Section title="Lo que se sabe"><div class="esp-f">{CUELLO_FACTS.map(f => <div><h3>{f.t}</h3><p>{f.x} <Ref n={f.s} /></p></div>)}</div></Section>
    <Section title="Fuentes"><ol class="esp-s">{CUELLO_SRC.map(s => <li><a href={s.url} target="_blank" rel="noopener noreferrer"><b>{s.who}</b><span>{s.what}</span></a></li>)}</ol></Section></div>
    <div class="bar on"><Button kind="main" big wide onClick={() => addToRoutine(CUELLO_START)}>Sumar los tres a una rutina</Button></div></>;
}
