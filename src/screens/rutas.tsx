/** Rutas: la página con todo lo de correr y caminar, su tarjeta en Hoy, las rutas para seguir y los mapas guardados. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { ago, cap, duration, fmt0, fmtDate, monthKey, MONTHS, plural, uid } from '../core/util';
import { loadSaved, putSaved, readTrack, removeSaved, renameSaved, saved, saveTrack, type Saved } from '../data/rutas';
import { ex, profile, saveWorkout, workouts } from '../data/store';
import { climb, movingOf, smooth, SPORTS, summary, thin, unline, type Pt, type Sport } from '../ruta/calc';
import { dropZone, loadZones, names, renameZone, saveZone, saving, stopZone, zones, type Zone } from '../ruta/datos';
import { readGpx, toGpx } from '../ruta/gpx';
import { hasGps } from '../ruta/gps';
import { trips, type Trip } from '../ruta/historia';
import { beat, elapsed, EX, gps, meter, moving, rec, title } from '../ruta/rec';
import { brief, far, ICON, kmText, NAMES, pace, paceText } from '../ruta/texto';
import { around, CAP, sizeOf, weigh } from '../ruta/zona';
import { Curves } from '../ui/curvas';
import { inClaude, pickFile, saveFile, shareFile } from '../ui/device';
import { Button, cx, Empty, Icon, Line, menu, now, PageTop, prompt, Roll, Section, SheetTop, Switch, toast, useClock } from '../ui/kit';
import { lookNow, MapView, Trace, type Api, type LL } from '../ui/mapa';
import { buzz, pulse } from '../ui/motion';
import { close, openPage, openSheet, useLayer } from '../ui/nav';
import { Pic } from '../ui/pic';
import { mmss, openMeasure } from './medir';
import { openSummary } from './summary';

export { trips, type Trip };
/** ¿Se puede medir aquí? Dentro de Claude no hay ubicación ni mapas: solo se ven las rutas que ya estén guardadas. */
export const canMeasure = () => !inClaude && hasGps();
const mb = (b: number) => (b < 1e6 ? 'menos de 1 MB' : `${fmt0(b / 1e6)} MB`), SAY: Record<Sport, string> = { correr: 'Distancia, ritmo y parciales', senderismo: 'Distancia, tiempo y desnivel', trekking: 'Desnivel, altura y horas de luz' };

// ---- Hoy ----
export function RoutesCard() {
  const l = trips(); if (!canMeasure() && !l.length) return null; const w = l[0]; return <section class="rt" data-card aria-label="Rutas"><Curves seed={3} /><button type="button" class="rt-h" onClick={q => openRoutes(q.currentTarget.closest('.rt'))}><span class="li-t"><b>Rutas</b><small>{w ? `${cap(ago(w.start))}: ${brief(w.route, duration(w.route.mv * 1000))}` : 'Mide lo que corres o caminas, en un mapa 3D'}</small></span><Icon n="right" s={20} /></button>{canMeasure() && <div class="rt-b">{SPORTS.map(s => <button type="button" class="k3" onClick={q => { buzz('tap'); openMeasure(rec.peek()?.sport || s, q.currentTarget.closest('.rt')); }}><Icon n={ICON[s]} s={24} w={2.3} /><b>{NAMES[s]}</b></button>)}</div>}</section>;
}
/** Ruta en curso, abajo de todas las pantallas. */
export function MiniRoute() {
  useClock(); beat.value; const h = rec.value, r = useRef<HTMLButtonElement>(null); useEffect(() => { pulse(r.current); }, [!!h]); if (!h) return null; const m = meter(), bad = gps.value === 'lost' || gps.value === 'denied' || gps.value === 'blocked'; return <button type="button" class={cx('mp rt-m', h.rest && 'resting', bad && 'bad')} data-card ref={r} onClick={e => openMeasure(h.sport, e.currentTarget)}><span><b>{kmText(m?.d || 0)} km</b><small>{h.rest ? 'Ruta en pausa' : bad ? 'Sin señal del GPS' : NAMES[h.sport]}</small></span><em><Roll v={mmss(h.sport === 'correr' ? moving(now.value) : elapsed(h, now.value))} /></em><Icon n="up" s={20} w={2.8} /></button>;
}

// ---- la página ----
export const openRoutes = (from?: Element | null) => openPage(() => <Routes />, { key: 'rutas', label: 'Rutas', from });
function Routes() {
  const l = trips(), [n, setN] = useState(12), here = monthKey(Date.now()), mo = l.filter(w => monthKey(w.start) === here), m = mo.reduce((a, w) => a + w.route.m, 0), up = mo.reduce((a, w) => a + (w.route.up || 0), 0), t = mo.reduce((a, w) => a + w.route.mv, 0), go = canMeasure(); useEffect(() => { void loadSaved(); if (go) void loadZones(); }, []);
  return <><PageTop title={<h2>Rutas</h2>} /><div class="body rts">{go ? <div class="rts-s">{SPORTS.map((s, i) => <button type="button" class={'rts-c c-' + s} data-card onClick={q => { buzz('tap'); openMeasure(rec.peek()?.sport || s, q.currentTarget); }}><Curves seed={i + 5} n={12} /><span><b>{NAMES[s]}</b><small>{SAY[s]}</small></span><Pic e={ex(EX[s])} full /></button>)}</div> : <p class="lead">Desde aquí puedes ver tus rutas. Para medir una, abre LightW instalada en tu teléfono: dentro de Claude no se puede ver tu ubicación.</p>}
    {mo.length > 0 && <Section title={cap(MONTHS[new Date().getMonth()])}><div class="marks big"><div><b>{kmText(m, m < 1e5 ? 1 : 0)}</b><span>kilómetros</span></div><div><b>{fmt0(up)}</b><span>metros subidos</span></div><div><b>{mmss(t * 1000).replace(/:\d\d$/, '')}</b><span>{t < 3600 ? 'minutos' : 'horas'} en movimiento</span></div></div></Section>}
    <Section title="Tus rutas">{l.length ? <><div class="wrs">{l.slice(0, n).map(w => <TripRow w={w} key={w.id} />)}</div>{l.length > n && <Button wide onClick={() => setN(n + 20)}>Ver más</Button>}</> : <Empty title="Todavía no hay ninguna" text="Cuando termines una, queda aquí con su mapa, su perfil de altura y sus marcas." />}</Section>
    {saved.value.length > 0 && <Section title="Para seguir"><div class="wrs">{saved.value.map(s => <button type="button" class="wr tr" onClick={() => void openSaved(s)} key={s.id}><Trace line={s.line} /><span class="li-t"><b>{s.name}</b><small>{far(s.m)}{s.up ? `, ${fmt0(s.up)} m de subida` : ''}</small></span><Icon n="dots" s={20} /></button>)}</div></Section>}
    {go && <ZoneList />}<Section title="Archivos"><div class="menu"><Line icon="up2" label="Traer una ruta" text="Un archivo GPX de Strava, Garmin o Wikiloc" onClick={() => void importGpx()} /></div></Section></div></>;
}
export function TripRow({ w }: { w: Trip }) { return <button type="button" class="wr tr" data-card onClick={q => openSummary(w.id, false, q.currentTarget)}><Trace line={w.route.line} /><span class="li-t"><b>{w.name}</b><small>{fmtDate(w.start, { day: 'numeric', month: 'short' }).replace('.', '')}, {duration(w.route.mv * 1000)}, {w.route.sport === 'correr' ? `${paceText(pace(w.route))} por km` : w.route.up ? `+${fmt0(w.route.up)} m` : NAMES[w.route.sport].toLowerCase()}</small></span><em>{kmText(w.route.m, 1)} km</em></button>; }

// ---- rutas para seguir ----
/** Deja una ruta hecha lista para repetirla. */
export async function followTrip(w: Trip): Promise<Saved | null> { const old = saved.peek().find(s => s.from === w.id); if (old) return old; const t = await readTrack(w.id), pts = t?.pts.length ? thin(t.pts, 4) : unline(w.route.line || ''); if (pts.length < 2) { toast('Esta ruta no tiene el camino guardado'); return null; } return putSaved({ name: w.name, m: w.route.m, up: w.route.up, from: w.id, s: w.route.mv, pts }); }
/** Elige qué ruta seguir. '' = ninguna; undefined = cerró sin elegir. */
export async function chooseGuide(on?: string): Promise<string | undefined> {
  await loadSaved(); return new Promise(res => { let v: string | undefined; const had = saved.peek(), past = trips().filter(w => w.route.line && !had.some(s => s.from === w.id)).slice(0, 15); const l = openSheet(() => <><SheetTop title="Seguir una ruta" text="La ves en el mapa, y te aviso si te sales." /><div class="menu" data-scroll>{on && <Line icon="x" label="Ninguna" onClick={() => { v = ''; close(l); }} />}<Line icon="up2" label="Traer un archivo GPX" text="De Strava, Garmin o Wikiloc" onClick={async () => { const s = await importGpx(true); if (s) { v = s.id; close(l); } }} />{saved.value.map(s => <button type="button" class="line" onClick={() => { v = s.id; close(l); }} key={s.id}><Trace line={s.line} w={44} h={44} /><span class="li-t"><b>{s.name}</b><small>{far(s.m)}{s.up ? `, ${fmt0(s.up)} m de subida` : ''}</small></span>{s.id === on && <Icon n="check" s={20} />}</button>)}{past.map(w => <button type="button" class="line" onClick={async () => { const s = await followTrip(w); if (s) { v = s.id; close(l); } }} key={w.id}><Trace line={w.route.line} w={44} h={44} /><span class="li-t"><b>{w.name}</b><small>{cap(ago(w.start))}, {far(w.route.m)}</small></span></button>)}{!saved.value.length && !past.length && <p class="note">Cuando termines tu primera ruta, aparecerá aquí para repetirla.</p>}</div></>, { label: 'Seguir una ruta', onClose: () => setTimeout(() => res(v), 10) }); });
}
async function openSaved(s: Saved) {
  const v = await menu(s.name, [canMeasure() && { value: 'go', label: 'Seguirla ahora', icon: 'play' }, canMeasure() && { value: 'map', label: 'Guardar su mapa', text: 'Para verla sin señal', icon: 'down2' }, { value: 'gpx', label: 'Enviar como archivo GPX', icon: 'share' }, { value: 'name', label: 'Cambiar el nombre', icon: 'edit' }, { value: 'del', label: 'Borrar', icon: 'trash', bad: true }], `${far(s.m)}${s.up ? `, ${fmt0(s.up)} m de subida` : ''}`); if (v === 'go') openMeasure(undefined, null, s.id); else if (v === 'map') void zoneAlong(s); else if (v === 'gpx') void sendGpx(s.name, unline(s.line).map((p, i) => ({ ...p, t: s.at + i * 1000, d: 0 }))); else if (v === 'name') { const n = await prompt('Nombre de la ruta', s.name); if (n?.trim()) renameSaved(s.id, n.trim()); } else if (v === 'del') { const undo = removeSaved(s.id); toast('Ruta borrada', 'Deshacer', undo); }
}
export async function sendGpx(name: string, pts: Pt[], sport: Sport = 'senderismo') { const f = `${name.normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'ruta'}.gpx`, b = new Blob([toGpx(name, pts, sport === 'correr' ? 'running' : 'hiking')], { type: 'application/gpx+xml' }), r = (await shareFile(f, b, name)) === 'saved'; if (r) toast('Archivo guardado en Descargas'); }
/** Trae un GPX. Si trae las horas, es algo que ya se hizo y se puede sumar al historial. */
export async function importGpx(only = false): Promise<Saved | null> {
  const f = await pickFile('.gpx,application/gpx+xml,application/octet-stream,application/xml,text/xml'); if (!f) return null; let g; try { g = readGpx(await f.text()); } catch { toast('Ese archivo no trae una ruta'); return null; }
  const hs = g.pts.some(p => p.h != null) ? climb(smooth(g.pts)) : null, m = g.pts[g.pts.length - 1].d, v = only || !g.timed ? 'follow' : await menu(g.name, [{ value: 'follow', label: 'Guardarla para seguirla', icon: 'camino' }, { value: 'done', label: 'Sumarla a mi historial', text: 'Es una ruta que ya hice', icon: 'check' }], `${far(m)}${hs ? `, ${fmt0(hs.up)} m de subida` : ''}`); if (!v) return null;
  if (v === 'follow') { const s = putSaved({ name: g.name, m, ...(hs?.up ? { up: hs.up } : {}), pts: thin(g.pts, 4) }); toast('Ruta guardada'); return s; }
  const s = (await menu('¿Qué hiciste?', SPORTS.map(x => ({ value: x, label: NAMES[x], icon: ICON[x] })))) as Sport | null; if (!s) return null; const id = uid(), mv = movingOf(g.pts, s), r = summary(g.pts, s, mv, { src: 'gpx' }), a = g.pts[0].t, b = g.pts[g.pts.length - 1].t; if (Object.values(workouts.peek()).some(w => w.route && Math.abs(w.start - a) < 6e4)) { toast('Esa ruta ya estaba en tu historial'); return null; } await saveTrack(id, { pts: g.pts, ...(hs ? { rel: true } : {}) }); saveWorkout({ id, name: g.name === 'Ruta' ? title(s, a, null, []) : g.name, start: a, end: Math.max(b, a + 6e4), items: [{ ex: EX[s], sets: [{ kind: 'normal', mins: Math.max(1, Math.round(mv / 6e4)), km: Math.round(m / 10) / 100 }] }], done: 1, route: r }); toast('Ruta sumada a tu historial'); openSummary(id); return null;
}

// ---- mapas sin señal ----
function ZoneList() {
  const l = zones.value, s = saving.value, tot = (l || []).reduce((a, z) => a + z.bytes, 0); if (!l) return null; return <Section title="Mapas sin señal"><p class="note">Guarda el mapa antes de salir y se ve aunque no haya señal.{tot > 1e6 ? ` Ocupan ${mb(tot)}.` : ''}</p>{s && <Saving />}<div class="menu">{l.map(z => { const [w, h] = sizeOf(z.box); return <Line key={z.id} icon="mapa" label={z.name} text={`${fmt0(w)} por ${fmt0(h)} km, ${mb(z.bytes)}${z.photo ? ', con foto' : ''}${z.part ? '. Faltan pedazos' : ''}`} onClick={async () => { const v = await menu(z.name, [{ value: 'name', label: 'Cambiar el nombre', icon: 'edit' }, z.part && { value: 'again', label: 'Bajar lo que falta', icon: 'down2' }, { value: 'del', label: 'Borrar', icon: 'trash', bad: true }]); if (v === 'name') { const n = await prompt('Nombre de la zona', z.name); if (n?.trim()) void renameZone(z.id, n.trim()); } else if (v === 'again') void keepZone(z); else if (v === 'del') { await dropZone(z.id); toast('Mapa borrado', 'Deshacer', () => void keepZone(z)); } }} />; })}</div><Button wide icon="down2" onClick={() => openZoneSaver()}>Guardar un mapa</Button></Section>;
}
function Saving() { const s = saving.value; if (!s) return null; return <div class="zn"><p><b>Guardando «{s.name}»</b><span>{s.all ? `${Math.round((s.done / s.all) * 100)} %, ${mb(s.bytes)}` : 'Preparando'}</span></p><i><u style={{ transform: `scaleX(${s.all ? s.done / s.all : 0})` }} /></i><Button kind="ghost" onClick={() => stopZone(s.id)}>Parar</Button></div>; }
async function keepZone(q: { id?: string; name: string; box: Zone['box']; photo?: boolean }) { if (saving.peek()) { toast('Espera a que termine el otro mapa'); return; } try { const z = await saveZone({ id: q.id || uid(), name: q.name, box: q.box, photo: q.photo }); buzz('pr'); toast(z.part ? `«${z.name}» quedó casi completo` : `«${z.name}» listo: ya se ve sin señal`); } catch (e: any) { toast(e?.message === 'parar' ? 'No se guardó el mapa' : e?.message === 'grande' ? 'Esa zona es muy grande: acerca el mapa' : 'Se cortó la conexión. Prueba con wifi'); } }
async function zoneAlong(s: Saved) { const l = unline(s.line), box = around(l), q = weigh(box); if (q.streets > CAP.tiles) { toast('Es muy larga para un solo mapa. Guárdala por partes desde «Guardar un mapa»'); return; } toast(`Bajando unos ${mb(q.bytes)}`); void keepZone({ name: s.name, box }); }
export const openZoneSaver = (at?: LL) => openPage(() => <ZoneSaver at={at} />, { key: 'zona', label: 'Guardar un mapa', cls: 'rgp', drag: false });
function ZoneSaver({ at }: { at?: LL }) {
  const layer = useLayer(), api = useRef<Api | null>(null), fr = useRef<HTMLDivElement>(null), [box, setBox] = useState<Zone['box'] | null>(null), [photo, setPhoto] = useState(false), start = at || (trips()[0]?.route.line ? unline(trips()[0].route.line!)[0] : undefined), look = lookNow(start);
  const read = () => { const a = api.current, f = fr.current?.getBoundingClientRect(), m = fr.current?.parentElement?.getBoundingClientRect(); if (!a || !f || !m) return; const p = a.under(f.left - m.left, f.bottom - m.top), q = a.under(f.right - m.left, f.top - m.top); setBox([p.lon, p.lat, q.lon, q.lat]); }, w = box && weigh(box, photo), big = !!w && w.streets > CAP.tiles, [a, b] = box ? sizeOf(box) : [0, 0];
  const save = async () => { if (!box) return; const c = { lat: (box[1] + box[3]) / 2, lon: (box[0] + box[2]) / 2 }, n = await names([c], true, 3500), name = await prompt('Nombre del mapa', n.place ? `Cerca de ${n.place}` : 'Mi mapa', { ok: 'Guardar' }); if (!name?.trim()) return; close(layer!); void keepZone({ name: name.trim(), box, photo }); toast('Bajando el mapa. No cierres la app hasta que termine'); };
  return <div class={cx('rg', 'rg-' + look)}><div class="rg-m"><MapView look={look} at={start} zoom={start ? 11.6 : 5} onReady={q => { api.current = q; q.map.on('moveend', read); void q.up.then(read); }} /><div class="zf" ref={fr} /><header class="rg-t"><button type="button" class="ib" aria-label="Volver" onClick={() => close(layer!)}><Icon n="back" s={22} /></button></header></div><section class="rg-p"><h2>Lo que quede en el cuadro</h2><p class="zs-t">{big ? 'Es una zona muy grande. Acerca el mapa con dos dedos.' : w ? `${fmt0(a)} por ${fmt0(b)} km. Son unos ${mb(w.bytes)}: mejor con wifi.` : 'Mueve el mapa hasta el lugar donde vas a andar.'}</p><div class="menu"><Switch label="Con foto satelital" text="Pesa más" on={photo} onChange={setPhoto} /></div><Button kind="main" big wide icon="down2" disabled={!w || big} onClick={() => void save()}>Guardar este mapa</Button></section></div>;
}
export { plural, saveFile, Trace, profile };
