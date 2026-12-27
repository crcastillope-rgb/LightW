/** Tu semana y el ranking con amigos: puntos, misiones, podio y los enlaces para competir sin cuentas ni servidor. */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { cardOf as weekOf, packCard, putCard, readCard, skinOf, type Card, type Points } from '../core/motiva';
import { COLORS, type Skin } from '../core/skins';
import { addDays, dayKey, fmt0, fmtDate, plural, startOfWeek, weekday } from '../core/util';
import { league, myCard, patchLeague, persona, week } from '../data/persona';
import { ex, flush, index, live, profile } from '../data/store';
import { Scene } from '../games/escena';
import { GAME_IDS } from '../core/types';
import { GAMES } from '../games/lista';
import { errText, me, social, socialOn } from '../social/state';
import type { Person } from '../social/types';
import { appUrl, pasteText, shareText } from '../ui/device';
import { Button, CountUp, cx, Icon, PageTop, prompt, Section, SheetTop, TextField, toast, today } from '../ui/kit';
import { buzz } from '../ui/motion';
import { close, openPage, openSheet } from '../ui/nav';
import { openPerson } from './people';
import { openSkins, PrizeCard } from './skins';

// ---- tu semana ----
const TONE: Record<Points['parts'][number]['id'], string> = { dias: '#ff5364', foco: '#8f6bff', misiones: '#ffc555', marcas: '#ff9aa6', retos: '#5fd0ff' };
/** Barra de la semana: cada tramo mide lo que vale y se llena con lo que llevas. */
export const WeekBar = ({ p }: { p: Points }) => <span class="wkb" role="img" aria-label={`${p.total} de 1.000 puntos`}>{p.parts.map(x => <i key={x.id} style={{ flex: x.max, '--k': x.pts / x.max, '--c': TONE[x.id] }} />)}</span>;
const Mark = ({ now, goal, done }: { now: number; goal: number; done: boolean }) => (done ? <i class="mk on"><Icon n="check" s={14} w={3.6} /></i> : <i class="mk" style={{ '--k': now / goal }}><b>{now}</b></i>);
/** Resumen de la semana para Hoy y para el cierre del entreno. `fresh` = recién terminaste: los puntos suben contando. */
export function WeekCard({ fresh }: { fresh?: boolean }) {
  today.value; const { points, missions } = week.value; return <Section title="Tu semana" right={<b class="wk-n">{fresh ? <CountUp to={points.total} show={fmt0} delay={500} /> : fmt0(points.total)}<small>puntos</small></b>}><PrizeCard text={fresh ? 'Por el entreno de hoy' : undefined} /><button type="button" class="wk" data-card onClick={openWeek}><WeekBar p={points} /><ul>{missions.map(m => <li key={m.id} class={cx(m.done && 'ok')}><Mark {...m} /><span>{m.text}</span>{!m.done && <em>{m.now} de {m.goal}</em>}</li>)}</ul></button>{fresh && league.value.friends.length > 0 && <Button wide icon="share" onClick={() => void sendWeek()}>Mandar mi semana a mis amigos</Button>}</Section>;
}
/** Cómo se arma el puntaje, con las misiones y lo que falta. */
export function openWeek() {
  const B = () => { today.value; const { points, missions } = week.value, left = 7 - weekday(Date.now()); return <><PageTop title={<h2>Tu semana</h2>} /><div class="body"><div class="wk-t"><b>{fmt0(points.total)}</b><span>de 1.000 puntos<small>{left ? `Quedan ${plural(left, 'día', 'días')} para el domingo` : 'Hoy termina la semana'}</small></span></div><WeekBar p={points} /><PrizeCard />
    <Section title="Misiones"><ul class="wk-m">{missions.map(m => <li key={m.id} class={cx(m.done && 'ok')}><Mark {...m} /><span><b>{m.text}</b><small>{m.done ? 'Cumplida, 50 puntos' : m.tip}</small></span>{!m.done && <em>{m.now} de {m.goal}</em>}</li>)}</ul><p class="note">Cambian cada lunes. Con las tres listas ganas una pieza más para tu personaje.</p></Section>
    <Section title="De dónde salen los puntos"><ul class="wk-p">{points.parts.map(x => <li key={x.id} style={{ '--c': TONE[x.id] }}><i /><span><b>{x.name}</b><small>{x.text}</small></span><em>{x.pts}<small>de {x.max}</small></em></li>)}</ul><p class="note">Pasarte de tu meta de días no suma más: descansar también es parte del plan. El foco sube cuando empiezas la serie apenas suena el aviso.</p></Section>
    <Button wide big icon="trophy" onClick={() => { close(); setTimeout(() => dispatchEvent(new CustomEvent('lw-ranking')), 60); }}>Ver el ranking con mis amigos</Button></div></>; };
  openPage(() => <B />, { key: 'week', label: 'Tu semana' });
}

// ---- ranking ----
interface Row { id: string; name: string; card: Card | null; prev: Card | null; me?: boolean; by?: Person; link?: boolean }
/** Ficha chica con los colores de su skin. */
export function SkinDot({ k, name, s = 40 }: { k: Skin; name: string; s?: number }) { const [a, b, c] = k.c.map(i => COLORS[i][1]), w = name.trim().split(/\s+/), [r, g, z] = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)); return <span class={cx('skd', r * 0.3 + g * 0.59 + z * 0.11 > 165 && 'lt')} aria-hidden="true" style={{ width: `calc(var(--u) * ${s})`, height: `calc(var(--u) * ${s})`, fontSize: `calc(var(--u) * ${s * 0.36})`, '--a': a, '--b': b, '--c': c }}><b>{(w[0]?.[0] || '?').toUpperCase()}</b></span>; }
const foco = (c: Card) => (c.rests ? `${Math.round((100 * c.on) / c.rests)} % a tiempo` : ''), dias = (c: Card) => `${c.days} de ${plural(c.goal, 'día', 'días')}`, mon = (t = Date.now()) => dayKey(startOfWeek(t));
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 31]).join('');
/** Pide el nombre la primera vez y deja lista la liga. */
async function withName(): Promise<boolean> { const l = league.peek(); if (l.id && l.name) return true; const n = await prompt('¿Con qué nombre apareces?', l.name || me.peek()?.name || profile.peek().name || '', { text: 'Es lo que verán tus amigos en el ranking.', placeholder: 'Tu nombre o apodo', ok: 'Listo' }); if (!n?.trim()) return false; patchLeague({ ...l, id: l.id || newId(), name: n.trim().slice(0, 24) }); return true; }
const link = (code: string) => `${appUrl()}?liga=${code}`;
/** Manda tu semana por WhatsApp o lo que tengas: el enlace lleva solo nombre, puntos y skin. */
export async function sendWeek() { if (!(await withName())) return; const l = league.peek(), c = myCard(); await shareText(`Mi semana en LightW: ${fmt0(c.pts)} puntos, ${dias(c)}${foco(c) ? ` y ${foco(c)}` : ''}.\nToca el enlace para sumarme a tu ranking:\n${link(packCard(l, c))}`, 'Mensaje copiado: pégalo en tu grupo'); }
/** Agrega a quien venga en el texto. Devuelve si había un código sano. */
export function addFrom(text: string): boolean {
  const x = readCard(text); if (!x) return false; let l = league.peek(); if (!l.id) { l = { ...l, id: newId() }; } if (x.id === l.id) { toast('Ese es tu propio enlace: mándaselo a un amigo'); return true; } const isNew = !l.friends.some(f => f.id === x.id); patchLeague(putCard(l, x)); void flush(); buzz('ok'); if (isNew) toast(`${x.name} entró a tu ranking`, 'Mandarle la mía', () => void sendWeek()); else toast(`Actualicé la semana de ${x.name}`); return true;
}
async function openAdd() {
  const t0 = await pasteText(); if (t0 && readCard(t0)) { addFrom(t0); return; } const L = openSheet(() => { const [t, setT] = useState(''), ok = !!readCard(t); return <><SheetTop title="Agregar a un amigo" text="Pega el mensaje o el enlace que te mandó desde su LightW." /><TextField label="Mensaje o enlace" value={t} onInput={setT} area max={2000} auto placeholder="Mantén apretado y toca Pegar" />{t.trim().length > 20 && !ok && <p class="err">Ese texto no trae un código completo. Pídele que lo mande de nuevo.</p>}<Button kind="main" big wide disabled={!ok} onClick={() => { if (addFrom(t)) close(L); }}>Agregar</Button></>; }, { label: 'Agregar a un amigo' });
}
function openRow(r: Row) {
  const c = r.card || r.prev!, k = r.me ? persona.value.skin : skinOf(c.skin), g = GAME_IDS.filter(x => c.best[x]), T: [string, string][] = [['Entrenó', dias(c)], ...(c.rests ? [['Descansos a tiempo', `${c.on} de ${c.rests}`] as [string, string]] : []), ['Misiones', `${c.done} de 3`], ['Marcas superadas', String(c.marks)], ['Racha', plural(c.streak, 'semana', 'semanas')]];
  const L = openSheet(() => <><div class="fr-s"><Scene skins={[k]} /></div><SheetTop title={r.me ? 'Tú' : r.name} text={r.card ? `${fmt0(c.pts)} puntos esta semana` : 'Sin puntos esta semana. Estos son los de la anterior.'} /><dl class="fr-d">{T.map(([a, b]) => <div key={a}><dt>{r.me && a === 'Entrenó' ? 'Entrenaste' : a}</dt><dd>{b}</dd></div>)}</dl>{g.length > 0 && <p class="note">{g.map(x => `${GAMES[x].name}: ${fmt0(c.best[x]!)}`).join('. ')}.</p>}<div class="row two">{r.me ? <Button big icon="percha" onClick={() => { close(L); setTimeout(() => openSkins(), 260); }}>Cambiar mi skin</Button> : <Button big icon="percha" onClick={() => { close(L); setTimeout(() => openSkins({ skin: k }), 260); }}>Probarme su skin</Button>}{r.by && <Button big onClick={() => { close(L); setTimeout(() => openPerson(r.by!.user), 260); }}>Ver su perfil</Button>}{r.link && <Button big kind="bad" icon="trash" aria-label={`Quitar a ${r.name} del ranking`} onClick={() => { const old = league.peek(); patchLeague({ ...old, friends: old.friends.filter(f => f.id !== r.id) }); close(L); toast(`${r.name} salió de tu ranking`, 'Deshacer', () => patchLeague(old)); }} />}</div></>, { label: r.name });
}
export function Board() {
  today.value; const w = mon(), last = mon(addDays(startOfWeek(Date.now()), -3)), [srv, setSrv] = useState<{ now: Row[]; bad?: string } | null>(null), on = socialOn() && !!me.value, L = league.value, ix = index.value, P = profile.value;
  useEffect(() => { if (!on) { setSrv({ now: [] }); return; } let off = false; Promise.all([social().board(w), social().board(last).catch(() => [])]).then(([a, b]) => { if (off) return; const pr = new Map(b.map(x => [x.by.id, x.card])); setSrv({ now: a.filter(x => x.by.rel !== 'me').map(x => ({ id: x.by.id, name: x.by.name, by: x.by, card: x.card.pts || x.card.days ? x.card : null, prev: pr.get(x.by.id) || null })) }); }).catch(e => !off && setSrv({ now: [], bad: errText(e) })); return () => { off = true; }; }, [on, w]);
  const mine = useMemo<Row>(() => ({ id: 'yo', name: L.name || me.value?.name || 'Tú', me: true, card: myCard(), prev: weekOf(ix, ex, P.goal, P.games.best, persona.value.skin, addDays(startOfWeek(Date.now()), -3)) }), [ix, P, live.value?.rests, w]), rows = [mine, ...(srv?.now || []), ...L.friends.map((f): Row => ({ id: f.id, name: f.name, link: true, card: f.cards[w] || null, prev: f.cards[last] || null }))].sort((a, b) => (b.card?.pts ?? -1) - (a.card?.pts ?? -1) || (b.card?.days ?? 0) - (a.card?.days ?? 0));
  const here = rows.filter(r => r.card), top = here.slice(0, 3), i = here.indexOf(mine), up = i > 0 ? here[i - 1] : null, won = [...rows].filter(r => r.prev && r.prev.pts > 0).sort((a, b) => b.prev!.pts - a.prev!.pts)[0], alone = rows.length < 2, bestOf = (r: Row) => (r.card || r.prev)?.best || {}, G = GAME_IDS.map(g => ({ g, l: rows.filter(r => bestOf(r)[g]).sort((a, b) => bestOf(b)[g]! - bestOf(a)[g]!).slice(0, 3) })).filter(x => x.l.length > 1), ORD = [[0], [0], [1, 0], [1, 0, 2]][top.length], left = 7 - weekday(Date.now());
  return <div class="lig"><div class={cx('pod', top.length === 2 && 'dos')}><Scene mode="podio" skins={top.map(r => (r.me ? persona.value.skin : skinOf(r.card!.skin)))} /><ol style={{ '--n': ORD.length }}>{ORD.map(k => top[k] ? <li key={k} class={cx('p' + (k + 1), top[k].me && 'me')} style={{ order: ORD.indexOf(k) }}><button type="button" onClick={() => openRow(top[k])}><b>{top[k].me ? 'Tú' : top[k].name.split(' ')[0]}</b><em>{fmt0(top[k].card!.pts)}</em></button></li> : <li key={k} style={{ order: ORD.indexOf(k) }} />)}</ol></div>
    <p class="lig-t">{alone ? <><b>Por ahora corres solo.</b> Manda tu semana a tus amigos: quien toque el enlace te ve en su ranking, y cuando te mande el suyo aparece aquí.</> : i === 0 ? <><b>Vas primero</b>{here[1] ? <>, con {fmt0(mine.card!.pts - here[1].card!.pts)} puntos de ventaja.</> : '.'} {left ? `Quedan ${plural(left, 'día', 'días')}.` : 'Hoy termina la semana.'}</> : up ? <><b>Te faltan {fmt0(up.card!.pts - mine.card!.pts + 1)} puntos</b> para pasar a {up.name.split(' ')[0]}. {left ? `Quedan ${plural(left, 'día', 'días')}.` : 'Hoy termina la semana.'}</> : null}</p>
    <div class="lig-a"><Button kind="main" big wide icon="share" onClick={() => void sendWeek()}>Mandar mi semana</Button><Button big wide icon="plus" onClick={() => void openAdd()}>Agregar a un amigo</Button></div>{srv?.bad && <p class="note">{srv.bad}</p>}
    {!alone && <Section title={`Del ${new Date(startOfWeek(Date.now())).getDate()} al ${fmtDate(addDays(startOfWeek(Date.now()), 6), { day: 'numeric', month: 'long' })}`}><ol class="lig-l">{rows.map((r, n) => <li key={r.id} class={cx(r.me && 'me', !r.card && 'off')}><button type="button" disabled={!r.card && !r.prev} onClick={() => openRow(r)}><em>{r.card ? n + 1 : '–'}</em><SkinDot k={r.me ? persona.value.skin : skinOf((r.card || r.prev)?.skin || '')} name={r.name} /><span><b>{r.me ? 'Tú' : r.name}</b><small>{r.card ? [dias(r.card), foco(r.card)].filter(Boolean).join(', ') : 'Todavía no manda su semana'}</small><i style={{ '--k': (r.card?.pts || 0) / 1000 }} /></span><strong>{r.card ? fmt0(r.card.pts) : ''}</strong></button></li>)}</ol></Section>}
    {G.length > 0 && !alone && <Section title="Récords de los juegos"><div class="gms">{G.map(({ g, l }) => <div key={g}><h3>{GAMES[g].name}</h3>{l.map((r, n) => <p class={cx(!n && 'gold')} key={r.id}><span>{r.me ? 'Tú' : r.name.split(' ')[0]}</span><b>{fmt0(bestOf(r)[g]!)}</b></p>)}</div>)}</div></Section>}
    {won && !alone && <p class="note lig-w"><Icon n="trophy" s={17} /> La semana pasada {won.me ? 'ganaste tú' : `ganó ${won.name}`} con {fmt0(won.prev!.pts)} puntos.</p>}
    <button type="button" class="line" onClick={openWeek}><span class="li-t"><b>Cómo se suman los puntos</b><small>Días de tu meta, volver a tiempo, misiones y marcas</small></span><Icon n="right" s={18} /></button>{L.name && <button type="button" class="line" onClick={async () => { const n = await prompt('Tu nombre en el ranking', L.name, { ok: 'Guardar' }); if (n?.trim()) patchLeague({ ...L, name: n.trim().slice(0, 24) }); }}><span class="li-t"><b>Apareces como {L.name}</b><small>El enlace lleva tu nombre, tus puntos y tu skin. Nada de pesos, medidas ni fotos</small></span><Icon n="edit" s={18} /></button>}</div>;
}
