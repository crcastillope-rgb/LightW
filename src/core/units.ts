/** Kilos y libras. Todo se guarda en kilos; las libras son solo la forma de escribir y de mostrar. */
import { fmt0, fmtKg } from './util';

export type Unit = 'kg' | 'lb';
export const LB = 0.45359237;
/** Kilos guardados → número en la unidad que se muestra. Lo que se escribió en libras vuelve a salir redondo. */
export function toUnit(kg: number, u: Unit): number { if (u === 'kg') return kg; const x = kg / LB, n = Math.round(x * 4) / 4; return Math.abs(x - n) < 0.02 ? n : Math.round(x * 10) / 10; }
/** Lo escrito → kilos para guardar (con tres decimales, para no perder nada en el camino). */
export const fromUnit = (v: number, u: Unit): number => (u === 'kg' ? v : Math.round(v * LB * 1000) / 1000);
export const showKg = (kg: number, u: Unit): string => fmtKg(toUnit(kg, u));
export const withUnit = (kg: number, u: Unit): string => `${showKg(kg, u)} ${u}`;
/** Un peso anotado en kilos llevado al más cercano que existe en libras: 60 kg no se puede armar con discos de 45, 130 lb sí. Lo que se anotó en libras no se toca. */
export function fit(kg: number, u: Unit): number { if (u === 'kg') return kg; const x = kg / LB; if (Math.abs(x - Math.round(x * 4) / 4) < 0.006) return kg; const s = x < 20 ? 2.5 : 5; return fromUnit(Math.max(s, Math.round(x / s) * s), 'lb'); }
/** Volumen: sin decimales. */
export const showVol = (kg: number, u: Unit): string => fmt0(u === 'kg' ? kg : kg / LB);
export const UNITS: [Unit, string][] = [['kg', 'Kilos'], ['lb', 'Libras']], UNIT_NAME: Record<Unit, string> = { kg: 'kilos', lb: 'libras' };

/** Discos de un gimnasio en libras, y con cuál de kilos se dibuja cada uno. */
export const LB_PLATES = [45, 35, 25, 10, 5, 2.5]; const TWIN: Record<number, number> = { 45: 20, 35: 15, 25: 10, 10: 5, 5: 2.5, 2.5: 1.25 };
export const plateKg = (x: number, u: Unit): number => (u === 'kg' ? x : TWIN[x] ?? x * LB);
/** Barra en su unidad: en libras se nombran por su número redondo (la de 20 kg es «de 45»). */
export const barIn = (kg: number, u: Unit): number => { if (u === 'kg' || !kg) return kg; const x = kg / LB; return [15, 25, 35, 45, 55].find(b => Math.abs(b - x) < 3.2) ?? Math.round(x); };
