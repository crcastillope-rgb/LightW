export const DAY = 864e5, HOUR = 36e5, MIN = 6e4;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const clone = <T>(x: T): T => (x == null ? x : structuredClone(x));
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const round = (x: number, step: number) => Math.round(Math.round(x / step) * step * 1000) / 1000;
export const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
export const median = (l: number[]) => { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const plural = (n: number, one: string, many: string) => fmt0(n) + ' ' + (n === 1 ? one : many);
/** Sin tildes, mayúsculas ni símbolos: para buscar y comparar nombres. */
export const norm = (s: unknown) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// ---- números ----
const N0 = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }), N1 = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 }), N2 = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 2 });
export const fmt0 = (n: number) => N0.format(Math.round(n));
export const fmt1 = (n: number) => N1.format(n);
export const fmtKg = (n: number) => N2.format(n);
export const parseNum = (s: unknown): number | undefined => { if (s == null || s === '') return undefined; const n = parseFloat(String(s).replace(',', '.')); return Number.isFinite(n) ? n : undefined; };

// ---- fechas (siempre en hora local; la semana parte el lunes) ----
const p2 = (n: number) => String(n).padStart(2, '0');
export const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
export const monthKey = (t: number) => dayKey(t).slice(0, 7);
export const keyDate = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d || 1, 12).getTime(); };
export const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const addDays = (t: number, n: number) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
/** 1 = lunes … 7 = domingo */
export const weekday = (t: number) => ((new Date(t).getDay() + 6) % 7) + 1;
export const startOfWeek = (t: number) => startOfDay(addDays(startOfDay(t) + 12 * HOUR, 1 - weekday(t)));
export const daysBetween = (a: number, b: number) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);
export const DAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'], DAYS3 = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'], DAY1 = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fmtDate = (t: number, o: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(t).toLocaleDateString('es-CL', o);
export const fmtTime = (t: number) => new Date(t).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false });
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** 1:05 o 1:02:03 */
export const clock = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)), h = (s / 3600) | 0, m = ((s % 3600) / 60) | 0, x = s % 60; return h ? `${h}:${p2(m)}:${p2(x)}` : `${m}:${p2(x)}`; };
/** 1 h 05 min */
export const duration = (ms: number) => { const m = Math.max(1, Math.round(ms / MIN)); return m < 60 ? `${m} min` : `${(m / 60) | 0} h${m % 60 ? ' ' + p2(m % 60) + ' min' : ''}`; };
export const ago = (t: number, now = Date.now()) => { const d = daysBetween(t, now); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : d < 7 ? `hace ${d} días` : d < 35 ? (Math.round(d / 7) === 1 ? 'hace 1 semana' : `hace ${Math.round(d / 7)} semanas`) : d < 350 ? (Math.round(d / 30) <= 1 ? 'hace 1 mes' : `hace ${Math.round(d / 30)} meses`) : d < 540 ? 'hace 1 año' : `hace ${Math.round(d / 365)} años`; };
export const joinY = (l: string[]) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + (/^h?i/i.test(l[l.length - 1]) ? ' e ' : ' y ') + l[l.length - 1]);
