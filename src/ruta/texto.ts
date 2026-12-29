/** Cómo se escriben los datos de una ruta. */
import { fmt0 } from '../core/util';
import type { Route, Sport } from './calc';

const N = (d: number) => new Intl.NumberFormat('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d }), D = [N(0), N(1), N(2)];
/** Metros como kilómetros: «5,23», «112,4». */
export const kmText = (m: number, d?: number) => D[d ?? (m < 1e5 ? 2 : 1)].format(Math.floor(m / (d === 0 ? 1000 : d === 1 || m >= 1e5 ? 100 : 10)) / (d === 0 ? 1 : d === 1 || m >= 1e5 ? 10 : 100));
/** «850 m» o «5,2 km», para leer de una pasada. */
export const far = (m: number) => (m < 995 ? `${fmt0(Math.round(m / 5) * 5)} m` : `${kmText(Math.max(1000, m), m < 2e4 ? 1 : 0)} km`);
/** Segundos por kilómetro: «5:40». */
export const paceText = (s: number | null | undefined) => { if (!s || !Number.isFinite(s) || s > 5999) return '–'; s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** Segundos como reloj: «48:31», «2:16:04». */
export const clock = (s: number) => { s = Math.max(0, Math.floor(s)); const h = (s / 3600) | 0, m = ((s % 3600) / 60) | 0, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
/** Lo que hay que mostrar siempre junto al mapa: de quién son los datos. El detalle está en Ajustes, Créditos. */
export const MAP_BY = '©\u00a0OpenMapTiles ©\u00a0OpenStreetMap ©\u00a0Mapterhorn';
/** Ejercicio de la biblioteca que le toca a cada actividad. */
export const EX: Record<Sport, string> = { correr: 'run_out', senderismo: 'hike', trekking: 'trek' };
export const NAMES: Record<Sport, string> = { correr: 'Correr', senderismo: 'Senderismo', trekking: 'Trekking' }, ICON: Record<Sport, string> = { correr: 'g-corre', senderismo: 'bota', trekking: 'cumbre' };
export const pace = (r: Pick<Route, 'm' | 'mv'>) => (r.m > 100 && r.mv ? (r.mv / r.m) * 1000 : null);
/** Marcas al correr. */
export const MARK: Record<number, string> = { 1000: '1 km', 5000: '5 km', 10000: '10 km', 21097.5: 'Media maratón', 42195: 'Maratón' };
export const upText = (m?: number) => (m == null ? '–' : `${fmt0(m)} m`);
/** Lo que más importa de cada actividad, en una línea. */
export const brief = (r: Route, time: string) => (r.sport === 'correr' ? `${kmText(r.m, 1)} km, ${time}, ${paceText(pace(r))} por km` : `${kmText(r.m, 1)} km, ${time}${r.up ? `, ${fmt0(r.up)} m de subida` : ''}`);
