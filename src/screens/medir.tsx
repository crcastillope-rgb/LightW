/** Medir una ruta: el mapa, los números y los botones. La medición vive en ruta/rec.ts y sigue aunque se cierre esta pantalla. */
import { useSignalEffect } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import { clamp, duration, fmt0, fmtTime } from '../core/util';
import { readTrack, saved } from '../data/rutas';
import { patchProfile, profile } from '../data/store';
import { bearing, paceNow, SPORTS, type Sport } from '../ruta/calc';
import { covered, loadZones, zones } from '../ruta/datos';
import { hasGps, permission, source } from '../ruta/gps';
import { altitude, beat, begin, changeGuide, climbed, daylight, discard, elapsed, finish, gps, guideLine, here, look, meter, moving, pause, rec, resume, retry, setVoice, wantVoice, way } from '../ruta/rec';
import { clock, far, ICON, kmText, NAMES, paceText } from '../ruta/texto';
import { say } from '../ruta/voz';
import { dozy, inClaude, shareText } from '../ui/device';
import { ask, Button, cx, Icon, IconButton, menu, now, Roll, Segments, SheetTop, Switch, toast, useClock } from '../ui/kit';
import { lookNow, MapView, type Api, type LL } from '../ui/mapa';
import { buzz, play, S, vibrate } from '../ui/motion';
import { close, openGhost, openPage, openSheet, useLayer } from '../ui/nav';
import { Pic } from '../ui/pic';
import { ex } from '../data/store';
import { EX } from '../ruta/rec';
import { chooseGuide, openZoneSaver } from './rutas';
import { openSummary } from './summary';

const mmss = (ms: number) => clock(ms / 1000);
const LAST = 'lightw.donde', lastPlace = (): LL | undefined => { try { const [lat, lon] = JSON.parse(localStorage.getItem(LAST) || ''); return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : undefined; } catch { return undefined; } }, keepPlace = (p: LL) => { try { localStorage.setItem(LAST, JSON.stringify([+p.lat.toFixed(3), +p.lon.toFixed(3)])); } catch { /* igual */ } };
export const openMeasure = (sport?: Sport, from?: Element | null, guide?: string) => { if (inClaude || !hasGps()) { toast(inClaude ? 'Desde Claude no se puede ver tu ubicación. Ábrela en la app instalada' : 'Este teléfono no entrega la ubicación'); return; } openPage(() => <Measure first={sport} plan={guide} />, { key: 'medir', label: 'Medir una ruta', cls: 'rgp', from, drag: false }); };
const patchRoute = (p: object) => patchProfile({ route: { ...profile.peek().route, ...p } });

function Measure({ first, plan }: { first?: Sport; plan?: string }) {
  const h = rec.value, layer = useLayer(), api = useRef<Api | null>(null), [ready, setReady] = useState(false), [sport, setSport] = useState<Sport>(h?.sport || first || profile.value.route?.last || 'correr'), [gid, setGid] = useState<string | undefined>(plan), [perm, setPerm] = useState<'?' | 'ask' | 'ok'>('?'), [free, setFree] = useState(false), [deep, setDeep] = useState(!profile.value.route?.flat), [mode, setMode] = useState<'norte' | 'rumbo'>('norte'), [pocket, setPocket] = useState(false), [busy, setBusy] = useState(false), at = useRef(lastPlace()), seen = useRef({ first: true, n: -1, g: '' }), sp = h?.sport || sport, theme = lookNow(here.peek() || at.current);
  const grant = () => { setPerm('ok'); look('ver', true); };
  useEffect(() => { if (rec.peek()) grant(); else void permission().then(s => { if (s === 'granted' || source().kind === 'app') grant(); else if (s === 'denied') { grant(); } else setPerm('ask'); }); void loadZones(); return () => look('ver', false); }, []);
  const paint = () => {
    const a = api.current, f = here.peek(), m = meter(), r = rec.peek(), p = m?.pos || f; if (!a) return; if (m && r) { if (seen.current.n !== m.pts.length) { seen.current.n = m.pts.length; a.trace(m.pts); a.ends(m.pts[0] || null, null); } } else if (seen.current.n > 0) { seen.current.n = 0; a.trace([]); a.ends(null, null); }
    const g = r ? guideLine() : [], k = `${r?.guide || ''}:${g.length}:${Math.round((way.peek()?.d || 0) / 25)}`; if (r && k !== seen.current.g) { seen.current.g = k; a.guide(g, way.peek()?.d || 0); } if (!p) return; a.me({ lat: p.lat, lon: p.lon, acc: f?.acc, brg: m && r ? (m.d > 8 ? m.brg : null) : f?.brg ?? null }, 450); if (seen.current.first) { seen.current.first = false; keepPlace(p); a.track(mode, 15.6); }
  };
  useSignalEffect(() => { beat.value; rec.value; way.value; paint(); });
  // antes de partir se muestra la ruta que vas a seguir
  useEffect(() => { const a = api.current; if (!a || !ready || h) return; const s = saved.value.find(x => x.id === gid); void import('../ruta/calc').then(({ unline }) => { const l = s ? unline(s.line) : []; a.guide(l); if (l.length) { a.fit(l, { top: 120, bottom: 60, left: 40, right: 40 }, 700); setFree(true); } }); }, [gid, ready, !!h]);
  useEffect(() => { if (!h) return; let on = true; void (navigator as any).getBattery?.().then((b: any) => { const f = () => { if (on && b.level <= 0.15 && !b.charging) toast(`Queda ${Math.round(b.level * 100)} % de batería. La ruta se va guardando: no pierdes lo hecho`); }; f(); b.addEventListener('levelchange', f); }); return () => { on = false; }; }, [!!h]);
  const start = async () => { buzz('ok'); patchRoute({ last: sport }); await begin(sport, { guide: gid, voice: wantVoice(sport) }); seen.current.n = -1; api.current?.track(mode, 16); setFree(false); }, center = () => { buzz('tap'); const next = free || !api.current ? mode : mode === 'norte' ? 'rumbo' : 'norte'; setMode(next); setFree(false); api.current?.track(next, free ? undefined : 16); if (!free) toast(next === 'rumbo' ? 'El mapa gira hacia donde vas' : 'El norte queda arriba'); }, tilt = () => { buzz('tap'); const v = !deep; setDeep(v); patchRoute({ flat: v ? undefined : true }); api.current?.to3d(v); };
  const end = async () => {
    const m = meter(), q = rec.peek(); if (!m || !q) return; const short = m.d < 60, v = await ask(short ? 'Casi no avanzaste' : '¿Guardar la ruta?', short ? `Llevas ${fmt0(m.d)} m.` : `${kmText(m.d)} km en ${duration(moving())}. Queda en tu historial, solo en este teléfono.`, [{ value: 'ok', label: 'Guardar', main: !short }, { value: 'go', label: 'Seguir midiendo' }, { value: 'no', label: 'Borrar', bad: true }]);
    if (v === 'go') { resume(); return; } if (v === 'no') { const undo = discard(); close(layer!); toast('Ruta borrada', 'Deshacer', () => { undo(); openMeasure(); }); return; } if (v !== 'ok') return; setBusy(true); const id = await finish(); setBusy(false); if (!id) return; vibrate([20, 60, 40]); close(layer!); setTimeout(() => openSummary(id, true), 260);
  };
  const leave = () => { if (rec.peek() && !rec.peek()!.rest && !source().always) toast('Sigue midiendo mientras la app esté a la vista'); close(layer!); };
  return <div class={cx('rg', 'rg-' + theme, h ? (h.rest ? 's-rest' : 's-on') : 's-ready')}>
    <div class="rg-m" inert={pocket && !!h}><MapView look={theme} deep={deep} at={here.peek() || at.current} zoom={at.current || here.peek() ? 14.5 : 4.5} onReady={a => { api.current = a; void a.up.then(() => { setReady(true); seen.current.n = -1; seen.current.g = ''; paint(); }); }} onMove={() => setFree(true)} />
      <header class="rg-t"><IconButton icon="back" label="Volver" onClick={leave} /><Signal onFix={() => { const tip = TIP[gps.value]; if (tip) toast(tip); else { grant(); retry(); } }} />{h ? <IconButton icon="dots" label="Más opciones" onClick={() => void more()} /> : <span class="ib" />}</header>{h && <Way />}
      <div class="rg-z"><IconButton icon="capas" label="Cambiar el dibujo del mapa" onClick={() => void chooseLook()} /><button type="button" class="ib tx" aria-label={deep ? 'Ver el mapa plano' : 'Ver el mapa en 3D'} onClick={tilt}>{deep ? '2D' : '3D'}</button><IconButton icon="mira" label="Centrar en mi ubicación" class={cx(free && 'on')} onClick={center} /></div></div>
    <section class="rg-p" inert={pocket && !!h}>{perm === 'ask' ? <Permit onYes={grant} /> : gps.value === 'denied' || gps.value === 'blocked' ? <Denied kind={gps.value} onYes={() => { grant(); retry(); }} /> : h ? <Live sport={sp} onPocket={() => setPocket(true)} onEnd={() => void end()} /> : <Ready sport={sport} setSport={setSport} gid={gid} setGid={setGid} onGo={() => void start()} />}</section>
    {pocket && h && <Pocket sport={sp} onOut={() => setPocket(false)} />}{busy && <div class="rg-b"><i class="spin"><Icon n="spin" s={30} /></i><b>Guardando tu ruta</b><span>Busco las alturas y los nombres del camino</span></div>}</div>;
}

/** Qué significa cada señal, por si la tocan. Lo que no está aquí es falta de permiso o el GPS apagado: ahí el toque lo vuelve a pedir. */
const TIP: Partial<Record<string, string>> = { search: 'Buscando satélites. Al aire libre aparece en unos segundos', weak: 'Señal floja: con árboles, cerros o edificios cerca se demora en mejorar', ok: 'Tu punto en el mapa tiene ese margen de error', lost: 'Perdí la señal. Sigo contando el tiempo y retomo la ruta cuando vuelva' };
/** Cómo está la señal, siempre a la vista. */
function Signal({ onFix }: { onFix: () => void }) { beat.value; const g = gps.value, a = here.value?.acc, t = { off: 'GPS apagado', search: 'Buscando señal', weak: `Señal floja, ±${fmt0(a || 0)} m`, ok: `Buena señal, ±${fmt0(a || 0)} m`, lost: 'Sin señal', denied: 'Falta permiso', blocked: 'Ubicación apagada' }[g]; return <button type="button" class={cx('sg', 'g-' + g)} onClick={onFix} aria-live="polite"><i /><i /><i /><b>{t}</b></button>; }

function Permit({ onYes }: { onYes: () => void }) { return <div class="rg-q"><h2>Para medir necesito tu ubicación</h2><p>Queda en este teléfono y no la ve nadie más. El mapa se baja por pedazos: su servidor solo sabe qué zona miras.</p><p>Tu teléfono te va a preguntar: elige <b>«Precisa»</b> y <b>«Mientras se usa»</b>.</p><Button kind="main" big wide icon="mira" onClick={onYes}>Dar permiso</Button></div>; }
function Denied({ kind, onYes }: { kind: 'denied' | 'blocked'; onYes: () => void }) { const s = source(); return <div class="rg-q"><h2>{kind === 'denied' ? 'La ubicación está bloqueada' : 'La ubicación del teléfono está apagada'}</h2>{kind === 'denied' ? <p>Mantén apretado el ícono de LightW, entra a <b>Información de la app</b>, luego a <b>Permisos</b> y a <b>Ubicación</b>, y elige <b>«Permitir mientras se usa»</b>. Si la abriste en Chrome, está en el candado junto a la dirección.</p> : <p>Baja la barra de arriba del teléfono y enciende <b>Ubicación</b>. Si puedes, sal a un lugar despejado.</p>}<div class="row two">{s.settings && <Button big onClick={() => s.settings!()}>Abrir permisos</Button>}<Button kind="main" big onClick={onYes}>Ya está</Button></div></div>; }

function Ready({ sport, setSport, gid, setGid, onGo }: { sport: Sport; setSport: (s: Sport) => void; gid?: string; setGid: (g?: string) => void; onGo: () => void }) {
  const g = saved.value.find(x => x.id === gid), f = here.value, z = f && covered(f), day = daylight(), late = day && sport !== 'correr' && day.left < 3 * 36e5; beat.value; const v = wantVoice(sport);
  return <><div class="rg-s" role="tablist" aria-label="Actividad">{SPORTS.map(s => <button type="button" role="tab" aria-selected={s === sport} onClick={() => { buzz('tap'); setSport(s); }}><Pic e={ex(EX[s])} /><b>{NAMES[s]}</b></button>)}</div>
    <div class="menu"><button type="button" class="line" onClick={async () => { const r = await chooseGuide(gid); if (r !== undefined) setGid(r || undefined); }}><Icon n="camino" s={20} /><span class="li-t"><b>{g ? g.name : 'Seguir una ruta'}</b><small>{g ? `${far(g.m)}${g.up ? `, ${fmt0(g.up)} m de subida` : ''}` : 'Una que ya hiciste o un archivo'}</small></span><Icon n="right" s={18} /></button>
      <button type="button" class="line" onClick={() => { if (z) { toast('Este lugar ya está guardado: el mapa se ve sin señal'); return; } if (!f) { toast('Espera a que aparezca tu ubicación'); return; } openZoneSaver(f); }}><Icon n={z ? 'check' : 'down2'} s={20} /><span class="li-t"><b>{z ? 'Mapa guardado' : 'Guardar el mapa'}</b><small>{z ? `«${z.name}» se ve sin señal` : 'Para verlo aunque se vaya la señal'}</small></span></button>
      <Switch label="Decir cada kilómetro" on={v} onChange={x => { patchRoute({ voice: { ...profile.peek().route?.voice, [sport]: x } }); if (x) say('Así te aviso cada kilómetro.'); }} /></div>
    {late && <p class="rg-l"><Icon n="sol" s={18} /> El sol se pone a las {fmtTime(day.set)}: quedan {duration(day.left)} de luz.</p>}<Button kind="main" big wide icon="play" onClick={onGo}>Empezar</Button></>;
}

/** Los números, según la actividad. */
function useNumbers(sport: Sport) {
  beat.value; const h = rec.value, t = now.value, m = meter(), d = m?.d || 0, mv = moving(t), up = climbed(), al = altitude(), p = m ? paceNow(m.pts, t, sport === 'correr' ? 30 : 75) : null; return { h, d, mv, el: h ? elapsed(h, t) : 0, up, al, now: p, avg: d > 60 ? (mv / d) : null, still: !!m?.still };
}
function Live({ sport, onPocket, onEnd }: { sport: Sport; onPocket: () => void; onEnd: () => void }) {
  useClock(); const n = useNumbers(sport), rest = !!n.h?.rest, day = sport === 'trekking' ? daylight(now.value) : null, run = sport === 'correr', cells: [string, string, string?][] = run ? [[paceText(rest ? null : n.now), 'min/km ahora'], [paceText(n.avg), 'min/km medio'], [n.up == null ? '–' : fmt0(n.up), 'm de subida']] : [[n.up == null ? '–' : fmt0(n.up), 'm de subida'], [n.al ? `${n.al.about ? '~' : ''}${fmt0(n.al.h)}` : '–', 'm de altura'], [n.now && !rest ? kmText(36e5 / n.now, 1) : '–', 'km/h ahora']];
  return <div class="lv"><div class="lv-a"><p class="lv-d"><Roll v={kmText(n.d)} /><small>km</small></p><p class="lv-t"><b>{mmss(run ? n.mv : n.el)}</b><small>{rest ? 'En pausa' : n.still ? 'Detenido' : run ? 'En movimiento' : 'Desde que partiste'}</small></p></div>
    <dl class="lv-n">{cells.map(([v, t]) => <div><dt>{t}</dt><dd>{v}</dd></div>)}</dl>{day && <p class="rg-l"><Icon n="sol" s={18} /> {day.left < 36e5 ? <b>Queda menos de una hora de luz.</b> : <>Quedan {duration(day.left)} de luz.</>} El sol se pone a las {fmtTime(day.set)}.</p>}{!rest && dozy.value && <p class="rg-l"><Icon n="phone" s={18} /> Tu teléfono puede apagar la pantalla solo, y ahí deja de medir. Quita el ahorro de batería.</p>}
    <div class="lv-b">{rest ? <><Button big icon="check" onClick={onEnd}>Terminar</Button><Button kind="main" big icon="play" onClick={() => { buzz('ok'); resume(); }}>Seguir</Button></> : <>{!source().always && <Button big icon="bolsillo" onClick={onPocket}>Bolsillo</Button>}<Button kind="paper" big icon="pause" onClick={() => { buzz('ok'); pause(); }}>Pausar</Button></>}</div></div>;
}

/** Siguiendo una ruta: cuánto falta y, si te saliste, hacia dónde está. */
function Way() {
  const w = way.value, m = meter(); beat.value; if (!w || !m?.pos) return null; const a = bearing(m.pos, w.to) - (m.brg || 0); return <div class={cx('wy', w.out && 'out')} role="status">{w.out ? <><svg class="wy-f" viewBox="0 0 24 24" aria-hidden="true" style={{ transform: `rotate(${a}deg)` }}><path d="M12 2.5L20 21l-8-4.6L4 21z" /></svg><span><b>Te saliste de la ruta</b><small>Está a {far(w.off)}, hacia donde apunta la flecha</small></span></> : <><Icon n="camino" s={20} /><span><b>{w.left < 25 ? 'Llegaste al final' : `Faltan ${far(w.left)}`}</b>{w.ahead != null && Math.abs(w.ahead) >= 5 && <small>Vas {mmss(Math.abs(w.ahead) * 1000)} más {w.ahead > 0 ? 'rápido' : 'lento'} que la otra vez</small>}</span></>}</div>;
}

async function chooseLook() { const l = profile.value.route?.look, v = await menu('Dibujo del mapa', [{ value: 'auto', label: 'Según la hora', text: 'Claro de día y oscuro de noche', on: !l }, { value: 'dia', label: 'Claro', text: 'Se lee mejor al sol', on: l === 'dia' }, { value: 'noche', label: 'Oscuro', on: l === 'noche' }, { value: 'foto', label: 'Foto satelital', text: 'Sirve para ver bosque, nieve y rocas. No llega a mostrar casas', on: l === 'foto' }]); if (v) patchRoute({ look: v === 'auto' ? undefined : v }); }
async function more() {
  const h = rec.peek(), m = meter(); if (!h) return; const back = h.guide === 'volver', v = await menu(NAMES[h.sport], [h.guide ? { value: 'drop', label: back ? 'Dejar de volver' : 'Dejar de seguir la ruta', icon: 'x' } : { value: 'guide', label: 'Seguir una ruta', icon: 'camino' }, !back && (m?.d || 0) > 200 && { value: 'back', label: 'Volver por donde vine', text: 'Te guía de vuelta por tu mismo camino', icon: 'deshacer' }, { value: 'here', label: 'Enviar dónde estoy', text: 'Un mensaje con tu ubicación exacta', icon: 'send' }, { value: 'sos', label: 'Pedir ayuda', text: 'Números de emergencia en Chile', icon: 'sos' }, { value: 'voice', label: h.voice ? 'Dejar de decir cada kilómetro' : 'Decir cada kilómetro', icon: 'voz' }]);
  if (v === 'drop') void changeGuide(); else if (v === 'guide') { const g = await chooseGuide(); if (g) void changeGuide(g); } else if (v === 'back') { await changeGuide('volver'); toast('Sigue la línea violeta: es tu camino de vuelta'); } else if (v === 'here') void sendPlace(); else if (v === 'sos') openHelp(); else if (v === 'voice') setVoice(!h.voice);
}
const place = () => { const p = meter()?.pos || here.peek(); return p ? { ...p, text: `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`, url: `https://www.google.com/maps/search/?api=1&query=${p.lat.toFixed(6)},${p.lon.toFixed(6)}` } : null; };
/** Abre el menú de compartir del teléfono: la persona elige a quién y lo ve antes de enviarlo. */
export async function sendPlace() { const p = place(); if (!p) { toast('Todavía no tengo tu ubicación'); return; } const a = altitude(); await shareText(`Estoy aquí: ${p.url}\nCoordenadas: ${p.text}${a ? `\nAltura: ${fmt0(a.h)} m` : ''}\nA las ${fmtTime(Date.now())}`); }
/** Números revisados el 28 de diciembre de 2026. */
function openHelp() { const p = place(), T: [string, string, string][] = [['136', 'Socorro Andino', 'Rescate en montaña'], ['131', 'SAMU', 'Ambulancia'], ['133', 'Carabineros', ''], ['132', 'Bomberos', '']]; openSheet(() => <><SheetTop title="Pedir ayuda" text={p ? `Di dónde estás: ${p.text}` : 'Di dónde estás lo mejor que puedas.'} /><div class="menu">{T.map(([n, t, x]) => <a class="line hlp" href={`tel:${n}`}><Icon n="llamar" s={20} /><span class="li-t"><b>{t}</b>{x && <small>{x}</small>}</span><em>{n}</em></a>)}</div><Button wide icon="send" onClick={() => void sendPlace()}>Enviar dónde estoy</Button><p class="note">Sin señal de llamada, prueba con un mensaje de texto o sube a un lugar más despejado. Quédate donde te puedan ver.</p></>, { label: 'Pedir ayuda' }); }

/** Modo bolsillo: el navegador solo mide con la pantalla encendida, así que queda encendida pero negra y sin responder a los roces. */
function Pocket({ sport, onOut }: { sport: Sport; onOut: () => void }) {
  useClock(); const n = useNumbers(sport), box = useRef<HTMLDivElement>(null), knob = useRef<HTMLButtonElement>(null), [bat, setBat] = useState<number | null>(null), min = Math.floor(now.value / 6e4), out = useRef(onOut); out.current = onOut;
  useEffect(() => { const el = box.current!; el.focus(); let full = false; el.requestFullscreen?.({ navigationUI: 'hide' }).then(() => (full = true)).catch(() => {}); let gone = false; const g = openGhost(() => { if (!gone) { gone = true; out.current(); } }, 'bolsillo'); void (navigator as any).getBattery?.().then((b: any) => { const f = () => setBat(Math.round(b.level * 100)); f(); b.addEventListener('levelchange', f); }); return () => { if (full && document.fullscreenElement) void document.exitFullscreen().catch(() => {}); if (!gone) { gone = true; if (g) close(g); } }; }, []);
  const drag = (e: PointerEvent) => { const k = knob.current!, w = k.parentElement!.clientWidth - k.offsetWidth - 8, x0 = e.clientX; let x = 0; k.setPointerCapture(e.pointerId); const mv = (q: PointerEvent) => { x = clamp(q.clientX - x0, 0, w); k.style.transform = `translateX(${x}px)`; k.parentElement!.style.setProperty('--k', String(x / w)); }, up = () => { k.removeEventListener('pointermove', mv); k.removeEventListener('pointerup', up); k.removeEventListener('pointercancel', up); if (x > w * 0.82) { buzz('ok'); onOut(); return; } play(k, { transform: [`translateX(${x}px)`, 'none'] }, S.snap)?.finished.then(a => a.cancel()).catch(() => {}); k.style.transform = ''; k.parentElement!.style.setProperty('--k', '0'); }; k.addEventListener('pointermove', mv); k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up); };
  // los números cambian de lugar cada minuto para no marcar la pantalla
  return <div class="pk" ref={box} tabIndex={-1} role="dialog" aria-label="Modo bolsillo" onContextMenu={e => e.preventDefault()} onTouchMove={e => e.preventDefault()}><div class="pk-n" style={{ transform: `translate(${((min * 7) % 5) * 9 - 18}px, ${((min * 3) % 7) * 16 - 48}px)` }}><b>{kmText(n.d)}<small> km</small></b><span>{mmss(sport === 'correr' ? n.mv : n.el)}{sport === 'correr' ? (n.now || n.avg ? `, a ${paceText(n.now || n.avg)} por km` : '') : n.up ? `, ${fmt0(n.up)} m de subida` : ''}</span><em>{gps.value === 'lost' ? 'Sin señal' : n.h?.rest ? 'En pausa' : 'Midiendo'}{bat != null ? `, ${bat} % de batería` : ''}</em></div>
    <p class="pk-i">{dozy.value ? 'Tu teléfono puede apagar la pantalla solo, y ahí deja de medir. Quita el ahorro de batería.' : 'Guárdalo así: no aprietes el botón de encendido, porque deja de medir.'}</p><div class="pk-s"><span>Desliza para abrir</span><button type="button" ref={knob} aria-label="Desliza para abrir" onPointerDown={drag} onKeyDown={e => { if (e.key === 'Enter') onOut(); }}><Icon n="right" s={26} w={3} /></button></div></div>;
}
export { patchRoute, mmss, readTrack, zones, ICON, Segments };
