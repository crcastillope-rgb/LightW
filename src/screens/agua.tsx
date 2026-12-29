/** Agua: el botón de Hoy, la página con la meta, los avisos y la guía con fuentes, y los sorbos entre series. */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { amount, behind, calendar, clockOf, EXTRA, HOUR_MAX, lastHour, litres, minuteOf, SIP, stateOf, tooFast, type State } from '../core/agua';
import { addDays, dayKey, DAYS3, weekday } from '../core/util';
import { drink, goalOn, sipNow, trainsToday, undrink, waterBase, waterGoal, waterPrefs, waterToday, patchWater } from '../data/agua';
import { live, patchProfile, water } from '../data/store';
import { sfx, wake } from '../games/sfx';
import { Bars } from '../ui/charts';
import { askNotify, canNotify, inClaude, notifyOn, saveFile } from '../ui/device';
import { ask, Button, cx, Icon, IconButton, now, PageTop, prompt, Section, Segments, Stepper, Switch, toast, today, useClock } from '../ui/kit';
import { buzz, calm, once, play, S } from '../ui/motion';
import { openPage } from '../ui/nav';

/** Anota y entrega cómo deshacerlo (con `quiet` no lo ofrece: ya está a la vista). Si en una hora ya van muchos litros, primero lo advierte. */
export async function pourGlass(ml: number, quiet = false): Promise<(() => void) | null> {
  const d = waterToday(), m = minuteOf(Date.now()); if (tooFast(d, m, ml)) { const v = await ask('Eso es mucha agua en poco rato', `Con esto llevarías ${amount(lastHour(d, m) + ml)} en una hora. Tomar más de ${litres(HOUR_MAX)} L por hora puede bajar demasiado la sal de la sangre. Espera un rato y toma solo si tienes sed.`, [{ value: 'no', label: 'Mejor no', main: true }, { value: 'y', label: 'Anotarlo igual' }]); if (v !== 'y') return null; }
  const was = d?.ml || 0, g = waterGoal(), undo = drink(ml), done = was < g && was + ml >= g; buzz(done ? 'pr' : 'ok'); wake(); sfx.water(); if (!quiet) toast(done ? 'Meta de agua lista' : `Anoté ${amount(ml)}`, 'Deshacer', undo); return undo;
}
/** Agua que sube y se mueve. `k` = nivel de 0 a 1. Al sumar cae una gota, la superficie salta y el nivel sube; al llegar a la meta, salpica. */
function Wave({ k }: { k: number }) {
  const r = useRef<HTMLSpanElement>(null), was = useRef(k), v = Math.min(1, Math.max(0, k));
  useLayoutEffect(() => {
    const a = was.current, w = r.current; was.current = k; if (!w || k <= a || calm()) return; const [lvl, d] = [w.children[0] as HTMLElement, w.children[1] as HTMLElement]; lvl.style.transitionDelay = '230ms'; setTimeout(() => (lvl.style.transitionDelay = ''), 1200);
    const h = w.clientHeight, y = h * (1 - Math.min(1, Math.max(0, a))); once(play(d, { transform: ['translate(-50%, -34px) scale(.8, 1.2)', `translate(-50%, ${y}px) scale(.9, 1.1)`], opacity: [1, 1] }, { ms: 260, easing: 'cubic-bezier(.5, 0, .9, .6)' })); once(play(lvl.children[0], { transform: ['scaleY(1)', 'scaleY(3.4)', 'scaleY(.5)', 'scaleY(2)', 'scaleY(.8)', 'scaleY(1)'] }, { ms: 1150, easing: 'ease-out' }, { delay: 210, fill: 'none' }));
    if (k >= 1 && a < 1) for (let i = 0; i < 16; i++) { const u = document.createElement('u'), x = (i / 15 - .5) * 2, t = 6 + ((i * 7) % 5) * 2.2; u.style.width = u.style.height = t + 'px'; w.append(u); const up = h * (.42 + ((i * 5) % 7) * .07), dx = x * w.clientWidth * .34; play(u, [{ transform: `translate(${dx * .3}px, ${h * .12}px)`, opacity: 1 }, { transform: `translate(${dx * .72}px, ${h * .5 - up}px)`, opacity: 1, offset: .42, easing: 'ease-in' }, { transform: `translate(${dx}px, ${h}px)`, opacity: .9 }], { ms: 900 + (i % 4) * 90, easing: 'ease-out' }, { delay: 380, fill: 'forwards' })?.finished.then(() => u.remove()).catch(() => u.remove()); }
  }, [k]);
  return <span class="wv" aria-hidden="true" ref={r}><i class={v ? '' : 'z'} style={{ '--k': v }}><b><svg viewBox="0 0 480 24" preserveAspectRatio="none"><path d="M0 12Q20 1 40 12T80 12 120 12 160 12 200 12 240 12 280 12 320 12 360 12 400 12 440 12 480 12V24H0z" /></svg><svg viewBox="0 0 480 24" preserveAspectRatio="none"><path d="M0 12Q30 3 60 12T120 12 180 12 240 12 300 12 360 12 420 12 480 12V24H0z" /></svg></b></i><s /></span>;
}
const SAY: Record<State, (n: number) => string> = { cero: () => 'Parte con un vaso', atras: n => (n === 1 ? 'Vas un vaso atrás' : n === 2 ? 'Vas 2 vasos atrás' : 'Vas atrás: toma un vaso'), bien: () => 'Vas al día', lista: () => 'Meta lista', mucha: () => 'Ya es bastante: solo si tienes sed' };
function useWater() { today.value; useClock10(); const p = waterPrefs.value, ml = waterToday()?.ml || 0, g = waterGoal(), m = minuteOf(Date.now()), s = stateOf(ml, g, p, m); return { p, ml, g, s, say: SAY[s](behind(ml, g, p, m)) }; }
/** Se vuelve a mirar cada minuto, para que «vas al día» no quede viejo. */
function useClock10() { const [, set] = useState(0); useEffect(() => { const t = setInterval(() => set(x => x + 1), 60000); return () => clearInterval(t); }, []); }

/** Tarjeta de Hoy: va pegada al cartel para que el botón se vea sin bajar. El estanque se llena, el botón suma un vaso y el deshacer sale ahí mismo. */
export function WaterCard() {
  const { p, ml, g, say, s } = useWater(), b = useRef<HTMLButtonElement>(null), [undo, setUndo] = useState<{ f: () => void; ml: number } | null>(null); useEffect(() => { if (!undo) return; const t = setTimeout(() => setUndo(null), 6000); return () => clearTimeout(t); }, [undo]); if (!p.on) return null;
  const add = async () => { play(b.current, { transform: ['scale(.86)', 'scale(1)'] }, S.bounce); const f = await pourGlass(p.cup, true); if (f) setUndo({ f, ml: p.cup }); };
  return <section class={cx('wt', 'w-' + s, undo && 'un')} aria-label="Agua" data-card><Wave k={ml / g} /><button type="button" class="wt-b" onClick={q => openWater(q.currentTarget.closest('.wt'))}><em>Agua</em><b>{litres(ml)}<small> de {litres(g)} L</small></b><span>{say}</span></button>{undo && <p class="wt-u" role="status"><span>Anoté {amount(undo.ml)}</span><button type="button" onClick={() => { undo.f(); setUndo(null); buzz('tap'); }}>Deshacer</button></p>}<button type="button" class="wt-go" ref={b} aria-label={`Sumar un vaso de agua de ${p.cup} ml`} onClick={() => void add()}><Icon n="gota" s={21} w={2.4} /><b>+{p.cup}<small> ml</small></b></button></section>;
}

export const openWater = (from?: Element | null) => openPage(() => <WaterPage />, { key: 'agua', label: 'Agua', from });
function WaterPage() {
  const { p, ml, g, say, s } = useWater(), d = waterToday(), k = dayKey(Date.now()), l = d?.l || [], week = Array.from({ length: 7 }, (_, i) => { const t = addDays(Date.now(), i - 6), q = dayKey(t), v = water.value[q]?.ml || 0; return { label: DAYS3[weekday(t) - 1], v, hint: i === 6 ? 'hoy' : i === 5 ? 'ayer' : undefined, hit: v >= goalOn(q) }; }), past = week.slice(0, 6).filter(x => x.v > 0), avg = past.length ? past.reduce((a, x) => a + x.v, 0) / past.length : 0, met = past.filter(x => x.hit).length, tile = (icon: string, name: string, v: number) => <button type="button" onClick={() => void pourGlass(v, true)}><Icon n={icon} s={25} w={2.1} /><b>{name}</b><small>{amount(v)}</small></button>;
  const other = async () => { const v = await prompt('¿Cuánto tomaste?', '', { label: 'Mililitros', placeholder: '330', ok: 'Anotar' }), n = Math.round(parseFloat(String(v || '').replace(',', '.'))); if (v == null) return; const x = n > 0 && n < 10 ? n * 1000 : n; if (!(x >= 10 && x <= 3000)) { toast('Escribe entre 10 y 3.000 ml'); return; } void pourGlass(x); };
  return <><PageTop title={<h2>Agua</h2>} /><div class="body wt-p"><div class={cx('tk', 'w-' + s)}><Wave k={ml / g} /><div><strong>{litres(ml)}<small> L</small></strong><p>de {litres(g)} L{p.train && trainsToday() ? ', con medio litro más porque hoy entrenas' : ''}</p><em>{say}</em></div></div>
    <div class="tls">{tile('sorbo', 'Sorbos', SIP)}{tile('vaso', 'Vaso', p.cup)}{tile('botella', 'Botella', 500)}<button type="button" onClick={other}><Icon n="plus" s={25} w={2.4} /><b>Otra</b><small>cantidad</small></button></div>
    {(l.length > 0 || ml > 0) && <Section title="Hoy"><ul class="wl">{l.map((e, i) => <li key={i + '-' + e[0]}><b>{clockOf(e[0])}</b><span>{amount(e[1])}</span><IconButton icon="x" s={18} label={`Quitar ${amount(e[1])} de las ${clockOf(e[0])}`} onClick={() => { const u = undrink(k, i); buzz('tap'); toast('Quitado', 'Deshacer', u); }} /></li>).reverse()}{!l.length && <li><span>{amount(ml)}</span></li>}</ul></Section>}
    <Section title="Últimos 7 días"><Bars data={week} goal={g} show={v => `${litres(v)} L`} label="Agua por día, en litros" /><p class="note">{avg ? `En promedio, ${litres(avg)} L por día.${met ? ` Cumpliste la meta ${met === 1 ? 'un día' : `${met} días`}.` : ''}` : 'Los días que anotes van a aparecer aquí.'}</p></Section>
    <Reminders /><Goal /><Guide /></div></>;
}
const HOURS: [string, string][] = [['0', 'No'], ['60', '1 h'], ['120', '2 h'], ['180', '3 h']];
function Reminders() {
  const p = waterPrefs.value, allow = async () => { if (await askNotify()) { patchProfile({ notify: true }); toast('Listo: te voy a avisar'); } else toast('El teléfono bloqueó los avisos: actívalos en los permisos de la app'); };
  return <Section title="Recordatorios"><div class="menu"><Switch label="Entre series" text={`Unos sorbos cada ${p.gym || 15} minutos mientras entrenas`} on={p.gym > 0} onChange={v => patchWater({ gym: v ? 15 : 0 })} />{p.gym > 0 && <div class="line"><span class="li-t"><b>Cada cuánto</b><small>Al entrenar</small></span><Stepper label="Minutos entre sorbos" value={p.gym} min={10} max={30} step={5} show={v => `${v} min`} onChange={gym => patchWater({ gym })} /></div>}
    <div class="line col"><span class="li-t"><b>Durante el día</b><small>{p.every ? `Un vaso cada ${p.every === 60 ? 'hora' : `${p.every / 60} horas`}. Se calla al cumplir la meta` : 'Sin avisos'}</small></span><Segments label="Durante el día" value={String(p.every)} onChange={v => { patchWater({ every: +v }); buzz('tap'); if (+v && canNotify && !notifyOn()) void allow(); }} options={HOURS} /></div>
    {p.every > 0 && <div class="line two"><span class="li-t"><b>Desde</b></span><Stepper label="Desde" value={p.from} min={300} max={p.to - 120} step={30} show={clockOf} onChange={from => patchWater({ from })} /><span class="li-t"><b>Hasta</b></span><Stepper label="Hasta" value={p.to} min={p.from + 120} max={1410} step={30} show={clockOf} onChange={to => patchWater({ to })} /></div>}</div>
    {p.every > 0 && <>{canNotify && !notifyOn() && <Button wide icon="bell" onClick={() => void allow()}>Permitir avisos</Button>}<p class="note">{inClaude ? 'Aquí dentro te aviso solo con la app abierta.' : 'Te aviso con la app abierta o recién minimizada.'} Con la app cerrada el teléfono no la deja avisar: para eso, deja los avisos en tu calendario.</p><Button wide icon="cal" onClick={async () => { if (await saveFile('lightw-agua.ics', new Blob([calendar(p, Date.now())], { type: 'text/calendar;charset=utf-8' }))) toast('Abre el archivo con tu calendario para agregarlos'); }}>Avisos para mi calendario</Button></>}</Section>;
}
function Goal() {
  const p = waterPrefs.value, b = p.goal ?? waterBase.value; return <Section title="Meta"><div class="menu"><div class="line"><span class="li-t"><b>Un día normal</b><small>{p.goal ? <button type="button" class="lnk" onClick={() => patchWater({ goal: undefined })}>Volver a la recomendada</button> : 'La recomendada'}</small></span><Stepper label="Meta de un día normal" value={b} min={1000} max={5000} step={250} show={v => `${litres(v)} L`} onChange={goal => patchWater({ goal: goal === waterBase.peek() ? undefined : goal })} /></div><Switch label="Medio litro más si entrenas" text={`Suma ${EXTRA} ml esos días`} on={p.train} onChange={train => patchWater({ train })} /><div class="line"><span class="li-t"><b>Tu vaso</b><small>Lo que suma el botón</small></span><Stepper label="Tu vaso" value={p.cup} min={100} max={1000} step={50} show={v => `${v} ml`} onChange={cup => patchWater({ cup })} /></div></div></Section>;
}
/** Lo que se sabe, con palabras simples y su fuente al lado. */
const A = ({ h, children }: { h: string; children: string }) => <a href={h} target="_blank" rel="noopener noreferrer">{children}</a>;
const Guide = () => <Section title="Lo que se sabe"><div class="gde">
  <details open><summary>¿El agua oxigena los músculos?</summary><p><b>No directamente.</b> El oxígeno lo pone el aire que respiras y lo reparte la sangre. Pero la idea tiene algo de cierto: si pierdes mucha agua, corre menos sangre.</p><p>En ciclistas que perdieron casi un 4 % de su peso con calor, a las piernas les llegó cerca de un 13 % menos de sangre. El músculo lo compensó sacándole más oxígeno, así que usó casi lo mismo. <A h="https://pmc.ncbi.nlm.nih.gov/articles/PMC2231307">Estudio de 1998</A></p><p><b>Lo que sí baja es el rendimiento:</b> deshidratado aguantas cerca de un 8 % menos en ejercicios de resistencia muscular. <A h="https://pubmed.ncbi.nlm.nih.gov/26178327">Revisión de 28 estudios</A></p></details>
  <details><summary>¿Cuánto conviene tomar?</summary><p>Como 2 litros al día si eres hombre y 1,6 si eres mujer. Es solo lo que bebes: la comida pone cerca de un quinto más. <A h="https://www.efsa.europa.eu/en/press/news/nda100326">EFSA</A></p><p>El medio litro extra por entrenar es una cuenta gruesa. Con calor, o si sudas mucho, vas a necesitar más.</p></details>
  <details><summary>¿Y mientras entreno?</summary><p>Unos sorbos cada 15 o 20 minutos. <A h="https://stacks.cdc.gov/view/cdc/45851">NIOSH, trabajo con calor</A></p><p>No hay que obligarse: la sed avisa bien. <A h="https://bjsm.bmj.com/content/49/22/1432.long">Consenso de 2015</A></p></details>
  <details><summary>¿Se puede tomar de más?</summary><p>Sí. No pases de 1,4 litros en una hora: mucha agua de golpe baja la sal de la sangre, y eso es peligroso. <A h="https://stacks.cdc.gov/view/cdc/45851">NIOSH</A></p><p>Si tienes una enfermedad del riñón o del corazón, o te dijeron que limites los líquidos, tu meta te la da tu médico. <A h="https://www.kidney.org/es/kidney-topics/la-hidratacion-saludable-y-los-rinones">National Kidney Foundation</A></p></details>
  <p class="note">Es información general y no reemplaza a un profesional de la salud.</p></div></Section>;

/** Sorbos entre series: aparece cuando toca, y un toque lo anota. */
export function useSip(): [boolean, () => void] { useClock(); now.value; const due = sipNow(); return [due, () => void pourGlass(SIP, true)]; }
/** Aviso al elegir el juego y en los últimos segundos del descanso. */
export function SipChip({ class: c }: { class?: string }) {
  const [due, sip] = useSip(), [ok, setOk] = useState(false); useEffect(() => { if (!ok) return; const t = setTimeout(() => setOk(false), 1500); return () => clearTimeout(t); }, [ok]); if (!live.value || (!due && !ok)) return null;
  return <button type="button" class={cx('sip', ok && 'ok', c)} onClick={() => { if (ok) return; setOk(true); sip(); }}><Icon n={ok ? 'check' : 'gota'} s={19} w={2.6} /><span><b>{ok ? 'Anotado' : 'Toma unos sorbos'}</b></span></button>;
}
/** El mismo aviso mientras se juega: solo se lee, para que el pulgar no lo anote sin querer. */
export function SipNote() { const [due] = useSip(); return live.value && due ? <span class="sip-n"><Icon n="gota" s={17} w={2.4} />Toma unos sorbos</span> : null; }
/** Botón de agua en la fila del descanso. */
export function SipButton({ off }: { off: boolean }) { const [due, sip] = useSip(); if (!waterPrefs.value.on) return null; return <button type="button" class={cx('h2o', due && 'due')} disabled={off} aria-label={`Anotar ${SIP} ml de agua`} onClick={() => { sip(); toast(`Anoté ${amount(SIP)} de agua`); }}><Icon n="gota" s={20} />{due ? 'Toma agua' : 'Agua'}</button>; }
/** Texto para Ajustes. */
export const waterText = () => { const p = waterPrefs.value; return p.on ? `Meta de ${litres(waterGoal())} L hoy. ${[p.every && `Aviso cada ${p.every === 60 ? 'hora' : p.every / 60 + ' horas'}`, p.gym && 'entre series'].filter(Boolean).join(' y ') || 'Sin avisos'}` : 'Apagada'; };
