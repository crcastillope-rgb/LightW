/** Grabadora de rutas: junta el GPS, las cuentas, el guardado y los avisos. Las pantallas solo la miran, y sigue andando aunque se cierren. */
import { batch, signal } from '@preact/signals';
import { QUIET } from '../core/hora';
import { fmt1, uid } from '../core/util';
import type { Workout } from '../core/types';
import { clearRec, readRec, readTrack, saveRec, saveTrack, saved, type Head } from '../data/rutas';
import { profile, saveWorkout } from '../data/store';
import { closeRouteNote, holdAwake, routeNote, stayAwake } from '../ui/device';
import { toast } from '../ui/kit';
import { vibrate } from '../ui/motion';
import { along, at, bearing, climb, guide, Meter, smooth, splits, summary, sun, thin, unline, type Fix, type Guide, type Pt, type Sport } from './calc';
import { heights, names } from './datos';
import { EX } from './texto';
import { source, type Fail } from './gps';
import { say, sayTime } from './voz';

/** off = apagado; search = buscando; weak = señal floja; ok; lost = se perdió; denied = sin permiso; blocked = ubicación apagada. */
export type Gps = 'off' | 'search' | 'weak' | 'ok' | 'lost' | 'denied' | 'blocked';
export const rec = signal<Head | null>(null), gps = signal<Gps>('off'), here = signal<Fix | null>(null), beat = signal(0);
/** Siguiendo una ruta: metros hechos y que faltan, qué tan lejos estás de ella, hacia dónde queda y cuántos segundos vas adelante de la otra vez. */
export interface Way { d: number; left: number; off: number; to: { lat: number; lon: number }; out: boolean; ahead?: number }
export const way = signal<Way | null>(null);
export const LIMIT: Record<Sport, number> = { correr: 45, senderismo: 60, trekking: 70 };
export { EX };

let m: Meter | null = null, unwatch: (() => void) | null = null, last = 0, km = 0, savedAt = 0, savedN = 0, timer = 0, told = false, hiddenAt = 0; const users = new Set<string>(), alt: (number | undefined)[] = []; let asking = false, dry = 0, G: Guide | null = null, prev: Pt[] | null = null, outSince = 0, up = { n: 0, v: 0 }, waiting: Fix[] | null = null;
export const meter = () => m, guideLine = () => G?.pts || [];
const on = () => { const h = rec.peek(); return !!h && !h.rest; };

// ---- GPS ----
function watch() { unwatch?.(); unwatch = null; if (!users.size && !on()) { gps.value = 'off'; return; } if (gps.peek() !== 'ok' && gps.peek() !== 'weak') gps.value = 'search'; last = Date.now(); try { unwatch = source().watch(onFix, onFail, on()); } catch { gps.value = 'blocked'; } }
/** Una pantalla que necesita ver la ubicación aunque no se esté grabando. */
export function look(who: string, yes: boolean) { const had = !!unwatch; if (yes) users.add(who); else users.delete(who); if (had !== (users.size > 0 || on())) watch(); }
export const retry = () => watch();
function onFail(e: Fail) { if (e === 'denied') gps.value = 'denied'; else if (e === 'off') gps.value = 'blocked'; else if (gps.peek() !== 'ok') gps.value = 'search'; beat.value++; }
function onFix(f: Fix) { last = Date.now(); told = false; here.value = f; gps.value = f.acc <= 22 ? 'ok' : f.acc <= 48 ? 'weak' : 'search'; if (waiting) waiting.push(f); else if (on() && m) feed(f); beat.value++; }
function feed(f: Fix) {
  const p = m!.push(f); if (p) { const i = m!.pts.length - 1; alt[i] = f.alt != null && (f.vacc ?? 10) < 25 ? f.alt : undefined; if (p.gap && hiddenAt) { const w = m!.pts[i - 1], mins = Math.round((p.t - w.t) / 6e4); if (mins >= 1 && !source().always) toast(`No pude medir ${mins === 1 ? 'un minuto' : `${mins} minutos`}: uní ese tramo en línea recta`); } hiddenAt = 0; voice(); follow(p); void relief(); } else if (m!.pos && G) follow(m!.pos);
  const t = Date.now(); if (t - savedAt > 8000 || m!.pts.length - savedN > 14) keep();
}
/** Se guarda de a una vez: si llegan muchos puntos juntos (al volver de la pantalla apagada), no se hace fila. Lo que no se pudo escribir se intenta de nuevo con lo siguiente.
    `all` = todo desde el principio y sin esperar turno: al salir de la app, por si algo quedó a medio escribir. */
let writing = false, due: number | null = null;
function keep(all = false) {
  const h = rec.peek(); if (!h || !m) return; h.mv = m.mv; h.blind = m.blind; h.seen = Date.now(); savedAt = h.seen; const from = all ? 0 : Math.max(0, savedN - 1); savedN = m.pts.length; if (all) { void saveRec(h, m.pts); return; }
  due = Math.min(due ?? from, from); if (writing) return; writing = true;
  void (async () => { try { while (due != null) { const h = rec.peek(), k = due; if (!h || !m) { due = null; break; } due = null; if (!(await saveRec(h, m.pts, k))) { due = Math.min(due ?? k, k); break; } } } finally { writing = false; } })();
}

// ---- alturas: del relieve si está; si no, después ----
async function relief(all = false) { if (asking || !m) return; const pts = m.pts, i = dry, n = pts.length - i; if (n < (all ? 1 : 6)) return; asking = true; let k = 0; try { const l = pts.slice(i), h = await heights(l, true, all ? 9000 : 7000); h.forEach((x, j) => { if (x != null) { l[j].h = x; k++; } }); if (k) up.n = 0; if (k || all) dry = i + n; else if (pts.length - i > 400) dry = pts.length - 200; beat.value++; } finally { asking = false; if (k && !all) void relief(); } }
/** Metros subidos hasta ahora. Sin relieve se usa la altura del GPS, que baila más: por eso pide cambios más grandes. */
export function climbed(): number | null { if (!m || !m.pts.length) return null; if (up.n && m.pts.length - up.n < 5) return up.v; const a = m.pts.filter(p => p.h != null); let v: number | null = null; if (a.length > 8 && a.length > m.pts.length * 0.6) v = climb(smooth(a)).up; else { const g = m.pts.map((p, i) => ({ ...p, h: alt[i] })).filter(p => p.h != null); if (g.length > 20) v = climb(smooth(g, 110), 11).up; } if (v == null) return null; up = { n: m.pts.length, v }; return v; }
/** Altura de ahora. `about` = viene del GPS y puede errar unos 20 m. */
export function altitude(): { h: number; about: boolean } | null { const p = m && [...m.pts].reverse().find(x => x.h != null); if (p && m!.d - p.d < 150) return { h: p.h!, about: false }; const f = here.peek(); return f?.alt != null ? { h: f.alt, about: true } : null; }

// ---- avisos ----
let quiet = false; /** Al ponerse al día con lo que pasó mientras la app dormía no se avisan los kilómetros viejos. */
const loud = (t: string) => { if (rec.peek()?.voice && !quiet) say(t); };
function voice() { const k = Math.floor(m!.d / 1000), h = rec.peek()!; if (k <= km) return; km = k; if (quiet) return; vibrate([60, 80, 60]); const s = splits(m!.pts, h.sport).full, z = s[s.length - 1], u = climbed(); loud(h.sport === 'correr' ? `Kilómetro ${k}. ${sayTime(z)}. Llevas ${sayTime(m!.mv / 1000)}.` : `Kilómetro ${k}. Llevas ${sayTime((Date.now() - h.start - h.off) / 1000)}${u && u > 20 ? ` y ${Math.round(u / 10) * 10} metros de subida` : ''}.`); }
function follow(p: { lat: number; lon: number }) {
  const h = rec.peek(); if (!G || !h) return; const w = along(G, p, way.peek()?.d), lim = LIMIT[h.sport] + Math.min(25, (here.peek()?.acc || 0) * 0.6), t = Date.now(), was = way.peek(); let out = !!was?.out;
  if (!out && w.off > lim) { outSince ||= t; if (t - outSince > 12e3) { out = true; vibrate([120, 90, 120, 90, 240]); const a = bearing(p, w.to), q = ((a - (m?.brg || 0) + 540) % 360) - 180; loud(`Te saliste de la ruta. Queda a ${Math.round(w.off / 10) * 10} metros, ${Math.abs(q) < 45 ? 'hacia adelante' : Math.abs(q) > 135 ? 'hacia atrás' : q < 0 ? 'a tu izquierda' : 'a tu derecha'}.`); } } else if (w.off <= lim * 0.7) { if (out) { vibrate(60); loud('Volviste a la ruta.'); } out = false; outSince = 0; }
  const ahead = prev && m && !out && w.d > 60 && w.d < G.total - 5 ? (at(prev, w.d).t - prev[0].t - (t - h.start - h.off)) / 1000 : undefined; way.value = { d: w.d, left: Math.max(0, G.total - w.d), off: w.off, to: w.to, out, ...(ahead != null && Number.isFinite(ahead) ? { ahead } : {}) };
}
async function setGuide(id?: string) { G = null; prev = null; way.value = null; outSince = 0; if (!id) return; if (id === 'volver') { G = guide(thin([...(m?.pts || [])].reverse(), 3)); return; } const s = saved.peek().find(x => x.id === id); if (!s) return; G = guide(unline(s.line)); if (s.from) { const t = await readTrack(s.from); if (t && t.pts.length > 10 && Math.abs(t.pts[t.pts.length - 1].d / Math.max(1, G.total) - 1) < 0.06) prev = t.pts; } }

// ---- acciones ----
const fresh = (h: Head) => { m = new Meter(h.sport); alt.length = 0; dry = km = savedN = savedAt = hiddenAt = 0; up = { n: 0, v: 0 }; };
export async function begin(sport: Sport, o: { guide?: string; voice?: boolean } = {}) { const h: Head = { id: uid(), sport, start: Date.now(), off: 0, mv: 0, blind: 0, seen: Date.now(), ...o }; fresh(h); await clearRec(); source().fresh?.(); rec.value = h; await setGuide(o.guide); watch(); run(); const f = here.peek(); if (f && Date.now() - f.t < 5000 && f.acc < 25) feed(f); keep(); if (o.voice) say(sport === 'correr' ? 'Empezamos. Buen trote.' : 'Empezamos. Buena ruta.'); }
export function pause() { const h = rec.peek(); if (!h || h.rest) return; m?.cut(); rec.value = { ...h, rest: Date.now() }; keep(); run(); if (source().always) watch(); }
export function resume() { const h = rec.peek(); if (!h?.rest) return; rec.value = { ...h, off: h.off + Date.now() - h.rest, rest: undefined }; watch(); run(); keep(); }
export const setVoice = (v: boolean) => { const h = rec.peek(); if (h) { rec.value = { ...h, voice: v }; keep(); } };
export async function changeGuide(id?: string) { const h = rec.peek(); if (!h) return; rec.value = { ...h, guide: id }; await setGuide(id); if (m?.pos) follow(m.pos); keep(); beat.value++; }
/** Tiempo de reloj desde que partió, sin las pausas. */
export const elapsed = (h: Head, now = Date.now()) => (h.rest ?? now) - h.start - h.off;
let shown = 0; /** Tiempo en movimiento, que avanza parejo aunque el próximo punto todavía no llegue. */
export function moving(now = Date.now()): number { if (!m) return 0; const h = rec.peek(), z = m.pts[m.pts.length - 1], v = m.mv + (h && !h.rest && !m.still && z ? Math.min(12e3, Math.max(0, now - z.t)) : 0); if (v < shown && shown - v < 13e3) return shown; return (shown = v); }

function drop() { rec.value = null; m = null; G = prev = null; way.value = null; shown = 0; run(); watch(); void clearRec(); }
export function discard() { const h = rec.peek(), q = m, g = h?.guide; if (!h || !q) return () => {}; const l = { ...h, rest: h.rest ?? Date.now() }; drop(); return () => { if (rec.peek()) return; fresh(l); m!.restore(q.pts, q.mv, q.blind); m!.cut(); km = Math.floor(m!.d / 1000); rec.value = l; void setGuide(g); keep(); }; }
/** A qué hora terminó de verdad: si hace rato que no avanza, fue cuando se detuvo y no cuando se acordó de cerrarla. */
export function endOf(now = Date.now()): number { const e = rec.peek()?.rest ?? now, p = m?.pts || []; let i = p.length - 1; while (i > 0 && p[i].d - p[i - 1].d < 1) i--; return i > 0 && e - p[i].t > QUIET ? p[i].t + 6e4 : e; }
/** Guarda la ruta como un entreno más y devuelve su id. */
export async function finish(): Promise<string | null> {
  const h = rec.peek(), q = m, stop = endOf(); if (!h || !q) return null; while (asking) await new Promise(ok => setTimeout(ok, 60)); const pts = q.pts, few = thin(pts, 25), [, via] = await Promise.all([relief(true), pts.length > 1 ? names(few.length > 900 ? few.filter((_, i) => i % 3 === 0) : few) : { peaks: [], place: null, ok: false }]), rel = pts.length > 1 && pts.filter(p => p.h != null).length > pts.length * 0.9; if (!rel) pts.forEach((p, i) => { p.h = alt[i]; });
  const r = rel ? summary(pts, h.sport, q.mv) : (() => { const o = summary(pts.map(({ h: _h, ...p }) => p as Pt), h.sport, q.mv), g = pts.filter(p => p.h != null), c = g.length > 20 ? climb(smooth(g, 110), 11) : null; return c ? { ...o, up: Math.round(c.up), dn: Math.round(c.dn), hi: Math.round(c.hi), lo: Math.round(c.lo) } : o; })();
  const w: Workout = { id: h.id, name: title(h.sport, h.start, via.place, via.peaks.map(x => x.name)), start: h.start, end: Math.max(h.start + 6e4, stop), items: [{ ex: EX[h.sport], sets: [{ kind: 'normal', mins: Math.max(1, Math.round(q.mv / 6e4)), ...(r.m > 10 ? { km: Math.round(r.m / 10) / 100 } : {}) }] }], done: 1, route: { ...r, src: source().kind, ...(q.blind > 20 ? { blind: Math.round(q.blind) } : {}), ...(h.guide && h.guide !== 'volver' ? { guide: h.guide } : {}) } };
  await saveTrack(h.id, { pts, ...(rel ? { rel: true } : {}), ...(via.peaks.length ? { via: tops(via.peaks) } : {}), ...(via.ok ? { named: true } : {}) }); saveWorkout(w); drop(); return w.id;
}
/** Cómo se guardan las cumbres: «nombre|altura». */
export const tops = (l: { name: string; h?: number }[]) => l.map(x => (x.h ? `${x.name}|${x.h}` : x.name));
const AT = /^(cerro|volc[aá]n|morro|monte|nevado|cord[oó]n|pico|alto|pe[nñ][oó]n|mirador|salto|glaciar|valle)\b/i;
export function title(sport: Sport, t: number, place: string | null, peaks: string[]): string { const n = { correr: 'Trote', senderismo: 'Senderismo', trekking: 'Trekking' }[sport], top = sport !== 'correr' && peaks[peaks.length - 1]; if (top) return `${n} ${AT.test(top) ? 'al' : 'a'} ${top}`; if (place) return `${n} en ${place}`; const h = new Date(t).getHours(); return `${n} de la ${h < 13 ? 'mañana' : h < 20 ? 'tarde' : 'noche'}`; }

// ---- que no se apague ni se pierda ----
function run() { clearInterval(timer); const go = on(); holdAwake('ruta', go && !source().always); if (!go) { closeRouteNote(); return; } timer = window.setInterval(() => { if (document.hidden && !source().always) return; if (!source().always) stayAwake(); if (Date.now() - last > 14e3 && gps.peek() !== 'denied' && gps.peek() !== 'blocked') { gps.value = 'lost'; if (!told && m && m.pts.length > 3) { told = true; vibrate([200, 100, 200]); loud('Perdí la señal del GPS.'); } } }, 1000); }
document.addEventListener('visibilitychange', () => {
  if (!rec.peek()) return; keep(document.hidden); if (!on()) return; const s = source();
  if (s.always) { if (!document.hidden && s.missed) { waiting = []; s.missed().catch(() => [] as Fix[]).then(l => { const q = [...l, ...(waiting || [])]; waiting = null; quiet = true; try { batch(() => { if (on() && m) for (const f of q) feed(f); beat.value++; }); } finally { quiet = false; } }); } return; }
  if (document.hidden) { hiddenAt = Date.now(); routeNote(`Llevas ${fmt1((m?.d || 0) / 1000)} km. Toca para volver y seguir.`); } else { closeRouteNote(); watch(); }
});
addEventListener('pagehide', () => keep(true));
/** Al abrir la app: si quedó una ruta a medias, la retoma. Si pasó mucho rato, queda en pausa para que la persona decida. */
export async function comeBack(now = Date.now()): Promise<boolean> { const r = await readRec(); if (!r || rec.peek()) return false; const h: Head = { ...r.h }; fresh(h); m!.restore(r.pts, h.mv, h.blind); km = Math.floor(m!.d / 1000); savedN = r.pts.length; if (!h.rest && now - h.seen > 3 * 36e5) h.rest = h.seen; if (h.rest) m!.cut(); rec.value = h; await setGuide(h.guide); if (!h.rest) { hiddenAt = h.seen; watch(); } run(); beat.value++; return true; }

/** Horas de luz que quedan y a qué hora se pone el sol donde estás. */
export function daylight(now = Date.now()): { set: number; left: number } | null { const p = here.peek() || m?.pts[m.pts.length - 1]; if (!p) return null; const s = sun(now, p.lat, p.lon); return s && now < s.set ? { set: s.set, left: s.set - now } : null; }
/** ¿Decir cada kilómetro? Al correr, sí, salvo que la persona lo apague. */
export const wantVoice = (s: Sport) => profile.value.route?.voice?.[s] ?? s === 'correr';
