/** Rutas en archivo: el formato GPX lo entienden Strava, Garmin, Wikiloc y casi todas las demás. */
import { meters, recount, type Pt } from './calc';

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export function toGpx(name: string, pts: Pt[], kind = 'running'): string {
  const seg: string[] = []; let cur: string[] = []; for (const p of pts) { if (p.cut && cur.length) { seg.push(cur.join('')); cur = []; } cur.push(`<trkpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}">${p.h != null ? `<ele>${p.h.toFixed(1)}</ele>` : ''}<time>${new Date(p.t).toISOString()}</time></trkpt>\n`); } if (cur.length) seg.push(cur.join(''));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="LightW" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>${esc(name)}</name></metadata>\n<trk><name>${esc(name)}</name><type>${kind}</type>\n${seg.map(s => `<trkseg>\n${s}</trkseg>`).join('\n')}\n</trk>\n</gpx>\n`;
}
export interface Gpx { name: string; pts: Pt[]; /** trae la hora de cada punto: es algo que se hizo, no solo un plan */ timed: boolean }
/** Lee un GPX: el recorrido más largo que traiga (track o route). Lanza si no hay ninguno. */
export function readGpx(text: string): Gpx {
  const d = new DOMParser().parseFromString(text, 'application/xml'); if (d.querySelector('parsererror')) throw new Error('formato'); const all = (e: Element | Document, n: string) => [...e.getElementsByTagNameNS('*', n)], one = (e: Element, n: string) => all(e, n)[0]?.textContent?.trim() || '';
  let best: { m: number; pts: Pt[]; name: string } | null = null; for (const k of [...all(d, 'trk'), ...all(d, 'rte')]) {
    const pts: Pt[] = [], segs = all(k, 'trkseg'); for (const s of segs.length ? segs : [k]) { let first = true; for (const q of all(s, segs.length ? 'trkpt' : 'rtept')) { const lat = parseFloat(q.getAttribute('lat') || ''), lon = parseFloat(q.getAttribute('lon') || ''); if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue; const h = parseFloat(one(q, 'ele')), t = Date.parse(one(q, 'time')), was = pts[pts.length - 1], cut = first && (!was || meters(was, { lat, lon }) > 60); if (was && was.lat === lat && was.lon === lon) continue; pts.push({ t: Number.isFinite(t) ? t : NaN, lat, lon, d: 0, ...(Number.isFinite(h) ? { h } : {}), ...(cut ? { cut: true as const } : {}) }); first = false; } }
    if (pts.length < 2) continue; recount(pts); const m = pts[pts.length - 1].d; if (!best || m > best.m) best = { m, pts, name: one(k, 'name') }; }
  if (!best || best.m < 30) throw new Error('vacío'); const timed = best.pts.every((p, i) => Number.isFinite(p.t) && (!i || p.t >= best!.pts[i - 1].t)) && best.pts[best.pts.length - 1].t > best.pts[0].t; if (!timed) best.pts.forEach((p, i) => (p.t = i * 1000)); const meta = all(d, 'metadata')[0]; return { name: best.name || (meta && one(meta, 'name')) || 'Ruta', pts: best.pts, timed };
}
