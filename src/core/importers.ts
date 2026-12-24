/** Trae entrenos desde Hevy o Strong (.csv o .xlsx) y arma las rutinas con lo que la persona hace hoy. */
import { fromUnit } from './units';
import { ALIAS } from './exercises';
import type { AppData, CustomExercise, Metric, Routine, SetData, Workout } from './types';
import { dayKey, norm, parseNum, uid, weekday } from './util';

// ---- lectura de archivos ----
export function parseCSV(t: string): string[][] {
  t = t.replace(/^\ufeff/, ''); const nl = t.indexOf('\n'), head = nl > 0 ? t.slice(0, nl) : t, sep = head.split(';').length > head.split(',').length ? ';' : ',', rows: string[][] = []; let r: string[] = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === sep) { r.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; r.push(f); rows.push(r); r = []; f = ''; } else f += c; }
  if (f !== '' || r.length) { r.push(f); rows.push(r); } return rows.filter(x => x.some(v => v !== ''));
}
/** Lector mínimo de .xlsx (primera hoja), sin librerías externas: funciona sin internet. */
export async function readXlsx(buf: ArrayBuffer): Promise<(string | number)[][]> {
  const u = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder(); let e = u.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip');
  const files = new Map<string, [number, number, number]>(); let p = dv.getUint32(e + 16, true); for (let i = dv.getUint16(e + 10, true); i > 0; i--) { const n = dv.getUint16(p + 28, true); files.set(dec.decode(u.subarray(p + 46, p + 46 + n)), [dv.getUint16(p + 10, true), dv.getUint32(p + 20, true), dv.getUint32(p + 42, true)]); p += 46 + n + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true); }
  const read = async (n: string) => { const f = files.get(n); if (!f) return ''; const o = f[2] + 30 + dv.getUint16(f[2] + 26, true) + dv.getUint16(f[2] + 28, true), d = u.subarray(o, o + f[1]); return f[0] === 0 ? dec.decode(d) : new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); };
  const un = (s: string) => s.replace(/&(#x?[\da-f]+|amp|lt|gt|quot|apos);/gi, (m, x) => (x[0] === '#' ? String.fromCodePoint(x[1] === 'x' ? parseInt(x.slice(2), 16) : +x.slice(1)) : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as any)[x.toLowerCase()] ?? m)), texts = (x: string) => [...x.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map(m => un(m[1])).join('');
  const sst = [...(await read('xl/sharedStrings.xml')).matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map(m => texts(m[1])), sheet = [...files.keys()].filter(n => /^xl\/worksheets\/sheet\d*\.xml$/.test(n)).sort((a, b) => parseInt(a.replace(/\D/g, '') || '0') - parseInt(b.replace(/\D/g, '') || '0'))[0]; if (!sheet) throw new Error('hoja');
  const out: (string | number)[][] = []; for (const row of (await read(sheet)).matchAll(/<(?:\w+:)?row[^>]*>([\s\S]*?)<\/(?:\w+:)?row>/g)) {
    const r: (string | number)[] = []; for (const c of row[1].matchAll(/<(?:\w+:)?c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) { const ref = c[1].match(/r="([A-Z]+)/)?.[1], t = c[1].match(/t="(\w+)"/)?.[1], v = c[2]?.match(/<(?:\w+:)?v>([\s\S]*?)<\/(?:\w+:)?v>/)?.[1]; let i = r.length; if (ref) { i = 0; for (const ch of ref) i = i * 26 + ch.charCodeAt(0) - 64; i--; } while (r.length < i) r.push(''); r[i] = t === 's' ? sst[+v!] ?? '' : t === 'inlineStr' ? texts(c[2] || '') : v == null ? '' : t === 'str' ? un(v) : t ? v : +v; } if (r.some(v => v !== '')) out.push(r);
  } return out;
}
const MON: Record<string, number> = { jan: 0, ene: 0, feb: 1, mar: 2, apr: 3, abr: 3, may: 4, jun: 5, jul: 6, aug: 7, ago: 7, sep: 8, set: 8, oct: 9, nov: 10, dec: 11, dic: 11 };
export function parseDate(s: unknown): number {
  if (typeof s === 'number') { if (s < 20000 || s > 90000) return NaN; const d = new Date(Math.round((s - 25569) * 864e5)); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()).getTime(); } const t = String(s ?? '').trim();
  let m = t.match(/^(\d{1,2})\s+([A-Za-zÁÉÍÓÚáéíóú]+)\.?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})/); if (m) { const k = norm(m[2]).slice(0, 3); if (k in MON) return new Date(+m[3], MON[k], +m[1], +m[4], +m[5]).getTime(); }
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/); if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 12), +(m[5] || 0)).getTime(); m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2}))?/); if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 12), +(m[5] || 0)).getTime(); return Date.parse(t);
}
/** Arregla tildes mal codificadas («MÃ¡quina» → «Máquina»). */
const CP: Record<number, number> = { 8364: 128, 8218: 130, 402: 131, 8222: 132, 8230: 133, 8224: 134, 8225: 135, 710: 136, 8240: 137, 352: 138, 8249: 139, 338: 140, 381: 142, 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8211: 150, 8212: 151, 732: 152, 8482: 153, 353: 154, 8250: 155, 339: 156, 382: 158, 376: 159 };
export function fixText(s: any): any { if (typeof s !== 'string' || !/[ÃÂâð][\u0080-\u00BF\u0152-\u2122]/.test(s)) return s; const b: number[] = []; for (const ch of s) { const c = ch.codePointAt(0)!; if (c < 256) b.push(c); else if (CP[c] != null) b.push(CP[c]); else return s; } try { return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(b)); } catch { return s; } }

export interface ImportResult { workouts: Workout[]; customs: CustomExercise[]; routines: Routine[]; links: Record<string, string>; skipped: number; from?: number; to?: number }
const WD: Record<string, number> = { lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6, sabados: 6, domingo: 7, domingos: 7, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, sunday: 7 };
const isDup = (d: AppData, name: string, t: number) => Object.values(d.workouts).some(w => Math.abs(w.start - t) < 9e4 && norm(w.name) === norm(name));

/** Convierte las filas de una planilla en entrenos. No toca los datos: devuelve lo que habría que agregar. */
export function importRows(rows: any[][], d: AppData, makeRoutines = true): ImportResult {
  if (rows.length < 2) throw new Error('vacío'); const R = rows.map(r => r.map(fixText)), H = R[0].map(norm), col = (...n: string[]) => { for (const x of n) { const i = H.indexOf(x); if (i >= 0) return i; } return -1; };
  const C = { title: col('title', 'workout name'), start: col('start time', 'date'), end: col('end time'), ex: col('exercise title', 'exercise name'), ss: col('superset id'), type: col('set type', 'set order'), kg: col('weight kg', 'weight'), lb: col('weight lbs'), reps: col('reps'), km: col('distance km', 'distance'), mi: col('distance miles'), dur: col('duration seconds', 'seconds'), wdur: col('duration'), rpe: col('rpe'), note: col('exercise notes', 'notes'), desc: col('description', 'workout notes') }; if (C.ex < 0 || C.start < 0) throw new Error('columnas');
  const at = (r: any[], i: number) => (i >= 0 ? r[i] : undefined), groups = new Map<string, { t: number; name: string; rows: any[][] }>(); for (const r of R.slice(1)) { const t = parseDate(r[C.start]); if (!Number.isFinite(t) || !r[C.ex]) continue; const name = String(at(r, C.title) || 'Entreno').trim(), k = name + '|' + t; if (!groups.has(k)) groups.set(k, { t, name, rows: [] }); groups.get(k)!.rows.push(r); }
  const byEx = new Map<string, any[][]>(); for (const g of groups.values()) for (const r of g.rows) { const k = norm(r[C.ex]); byEx.set(k, [...(byEx.get(k) || []), r]); }
  const customs: CustomExercise[] = [], made = new Map<string, string>(), metric = new Map<string, Metric>(), idOf = (raw: string): string => {
    const k = norm(raw), a = ALIAS.get(k) || ALIAS.get(norm(raw.replace(/\(.*?\)/g, ''))); if (a) return a; for (const c of Object.values(d.customs)) if (norm(c.name) === k) return c.id; const m = made.get(k); if (m) return m;
    const has = (i: number) => (byEx.get(k) || []).some(r => (parseNum(at(r, i)) || 0) > 0), id = 'c' + uid(), mt: Metric = has(C.dur) && !has(C.reps) ? (has(C.km) || has(C.mi) ? 'cardio' : 'time') : has(C.km) || has(C.mi) ? 'cardio' : has(C.reps) && !has(C.kg) && !has(C.lb) ? 'body' : 'weight'; customs.push({ id, name: raw.trim(), group: 'otro', metric: mt, muscles: [], note: 'Importado' }); metric.set(id, mt); made.set(k, id); return id;
  };
  const workouts: Workout[] = []; let skipped = 0; for (const g of groups.values()) {
    if (isDup(d, g.name, g.t)) { skipped++; continue; } const r0 = g.rows[0]; let end = parseDate(at(r0, C.end)); if (!Number.isFinite(end) && C.wdur >= 0) { const m = String(r0[C.wdur]).match(/(?:(\d+)h)?\s*(?:(\d+)m)?/), n = m ? +(m[1] || 0) * 60 + +(m[2] || 0) : 0; if (n) end = g.t + n * 6e4; }
    const w: Workout = { id: uid(), name: g.name, start: g.t, end: end > g.t ? end : g.t + 36e5, items: [] }; if (at(r0, C.desc)) w.note = String(at(r0, C.desc));
    for (const r of g.rows) {
      const id = idOf(String(r[C.ex])); let it = w.items[w.items.length - 1]; if (!it || it.ex !== id) { it = { ex: id, sets: [] }; if (at(r, C.note)) it.note = String(at(r, C.note)); const ss = parseNum(at(r, C.ss)); if (ss != null) it.ss = ss + 1; w.items.push(it); }
      const s: SetData = { kind: 'normal' }, t = norm(at(r, C.type)); s.kind = t.startsWith('warm') || t === 'w' ? 'warmup' : t.startsWith('fail') || t === 'f' ? 'failure' : t.startsWith('drop') || t === 'd' ? 'drop' : 'normal'; let kg = parseNum(at(r, C.kg)); if (kg == null) { const lb = parseNum(at(r, C.lb)); if (lb != null) kg = fromUnit(lb, 'lb'); } let km = parseNum(at(r, C.km)); if (km == null) { const mi = parseNum(at(r, C.mi)); if (mi != null) km = Math.round(mi * 1.609344 * 100) / 100; }
      const secs = parseNum(at(r, C.dur)), reps = parseNum(at(r, C.reps)), rpe = parseNum(at(r, C.rpe)), mt = metric.get(id); if (kg) s.kg = kg; if (reps != null) s.reps = Math.round(reps); if (rpe != null && rpe >= 5) s.rir = Math.round(10 - rpe); if (secs) { if (mt === 'cardio' || CARDIO.has(id)) s.mins = Math.round(secs / 6) / 10; else s.secs = Math.round(secs); } if (km) s.km = km; it.sets.push(s);
    } w.items = w.items.filter(i => i.sets.length); if (w.items.length) workouts.push(w);
  } workouts.sort((a, b) => b.start - a.start); const { routines, links } = routinesFrom(workouts, d, makeRoutines); return { workouts, customs, routines, links, skipped, from: workouts[workouts.length - 1]?.start, to: workouts[0]?.start };
}
const CARDIO = new Set(['bike', 'run', 'stair', 'boxing']);
/** Arma una rutina por cada nombre de entreno: las que se usan hoy quedan con sus días; las viejas, aparte. */
export function routinesFrom(ws: Workout[], d: AppData, create: boolean) {
  const routines: Routine[] = [], links: Record<string, string> = {}, by = new Map<string, Workout[]>(); for (const w of ws) { const k = norm(w.name); by.set(k, [...(by.get(k) || []), w]); } if (!by.size) return { routines, links };
  const last = Math.max(...ws.map(w => w.start)), first = (n: string) => norm(n.replace(/\(.*?\)/g, '')).split(' ')[0] || '', lead = new Map<string, string>(); for (const [k, l] of by) { l.sort((a, b) => b.start - a.start); const f = first(l[0].name), c = lead.get(f); if (!c || by.get(c)![0].start < l[0].start) lead.set(f, k); }
  const now = [...by.keys()].filter(k => last - by.get(k)![0].start <= 21 * 864e5 && lead.get(first(by.get(k)![0].name)) === k), fixed: Record<string, number[]> = {}, taken = new Set<number>(); for (const k of now) { const l = [...new Set(k.split(' ').map(x => WD[x]).filter(Boolean))]; if (l.length) { fixed[k] = l; l.forEach(x => taken.add(x)); } }
  let order = Math.max(0, ...Object.values(d.routines).map(r => r.order)); for (const k of [...now, ...[...by.keys()].filter(k => !now.includes(k))]) {
    const l = by.get(k)!; let r = Object.values(d.routines).find(x => norm(x.name) === k); if (!r && create) {
      const on = now.includes(k); let days = fixed[k] || []; if (on && !days.length) { const c: Record<number, number> = {}, t = l.slice(0, 8); for (const w of t) c[weekday(w.start)] = (c[weekday(w.start)] || 0) + 1; days = Object.keys(c).map(Number).filter(x => !taken.has(x) && c[x] >= Math.max(1, t.length * 0.12)); }
      r = { id: 'r' + uid(), name: l[0].name, folder: on ? 'Mi semana' : 'Antiguas', days: on ? days.sort() : [], order: ++order, created: Date.now(), updated: Date.now(), items: l[0].items.map(i => ({ ex: i.ex, ...(i.ss != null ? { ss: i.ss } : {}), sets: i.sets.map(s => { const c = { ...s }; delete c.rir; return c; }) })) }; routines.push(r);
    } if (r) for (const w of l) links[w.id] = r.id;
  } return { routines, links };
}
export const importSummary = (r: ImportResult) => ({ workouts: r.workouts.length, days: new Set(r.workouts.map(w => dayKey(w.start))).size, sets: r.workouts.reduce((a, w) => a + w.items.reduce((b, i) => b + i.sets.length, 0), 0) });
