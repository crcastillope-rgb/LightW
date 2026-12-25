/** Espalda y hombros: cuándo consultar, qué se puede esperar de los ejercicios y cómo hacerlos. Los textos y sus fuentes están en core/espalda.ts. */
import { FACTS, HOW, num, ORDER, SLEEP, SOON, SOURCES, URGENT, VISIT, type Src } from '../core/espalda';
import { PROGRAMS } from '../core/programs';
import { routineList } from '../data/store';
import { Button, Icon, PageTop, Section } from '../ui/kit';
import { openPage } from '../ui/nav';
import { Pic } from '../ui/pic';
import { ex } from '../data/store';
import { openProgram, openRoutine } from './routines';

const Ref = ({ s }: { s: Src }) => <a class="ref" href={SOURCES[s].url} target="_blank" rel="noopener noreferrer" aria-label={`Fuente ${num(s)}: ${SOURCES[s].who}`}>{num(s)}</a>;
export const openEspalda = (from?: Element | null) => openPage(() => <Espalda />, { from, key: 'espalda', label: 'Espalda y hombros' });
/** Tarjeta que lleva a la página. */
export const EspaldaCard = () => <button type="button" class="esp-c" data-card onClick={e => openEspalda(e.currentTarget)}><Pic e={ex('cat_camel')} /><span><b>Antes de partir</b><small>Cuándo consultar y qué puedes esperar de estos ejercicios</small></span><Icon n="right" s={22} /></button>;

function Espalda() {
  const p = PROGRAMS.find(x => x.id === 'espalda')!, mine = routineList.value.find(r => r.name === p.plan[0].name);
  return <><PageTop title={<h2>Espalda y hombros</h2>} /><div class="body has-bar esp">
    <p class="lead">Qué puedes esperar de estos ejercicios, qué no, y cuándo conviene que te vea un médico o kinesiólogo. LightW no puede decirte por qué te duele.</p>
    <section class="esp-u"><h2>Anda a urgencias si el dolor viene con</h2><ul>{URGENT.map(x => <li>{x}</li>)}</ul><p>En Chile, el SAMU responde en el <a href="tel:131">131</a>. <Ref s="nhs" /></p></section>
    <Section title="Pide hora con un médico si"><ul class="esp-l">{VISIT.map(x => <li>{x}</li>)}</ul><p class="note">{SOON} <Ref s="nhs" /></p></Section>
    <Section title="Lo que se sabe"><div class="esp-f">{FACTS.map(f => <div><h3>{f.t}</h3><p>{f.x} <Ref s={f.s} /></p></div>)}</div></Section>
    <Section title="Cómo hacerlos"><ul class="esp-l">{HOW.map(h => <li>{h.x}{h.s && <> <Ref s={h.s} /></>}</li>)}</ul></Section>
    <Section title="Para dormir con menos molestia"><ul class="esp-l">{SLEEP.map(x => <li>{x}</li>)}</ul><p class="note">Son consejos de la Mayo Clinic. <Ref s="mayod" /></p></Section>
    <Section title="Fuentes"><ol class="esp-s">{ORDER.map(s => <li><a href={SOURCES[s].url} target="_blank" rel="noopener noreferrer"><b>{SOURCES[s].who}</b><span>{SOURCES[s].what}</span></a></li>)}</ol></Section></div>
    <div class="bar on"><Button kind="main" big wide onClick={e => (mine ? openRoutine(mine.id, e.currentTarget) : openProgram(p, e.currentTarget))}>Ver la rutina</Button></div></>;
}
