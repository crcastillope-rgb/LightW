/* Paquete de los juegos 3D. Se descarga aparte, solo cuando alguien abre un juego. */
import type { GameId } from '../core/types';
import type { Skin } from '../core/skins';
import type { Athlete } from '../engine/athlete';
import { Corre } from './corre';
import { Pega } from './pega';
import { Penal } from './penal';
import { Quemada } from './quemada';
import { Salta } from './salta';
export { loadAthlete } from '../engine/athlete';
export { Taller } from './taller';
export { Body } from './rig';
export { Corre, Pega, Penal, Quemada, Salta };
export type Game = Corre | Pega | Penal | Quemada | Salta;
/** Arma el juego que se pidió. `ov` es el lienzo de encima, para lo que se dibuja plano. */
export function create(k: GameId, cv: HTMLCanvasElement, ov: HTMLCanvasElement, A: Athlete, on: (e: any, d: any) => void, o: { dpr?: number; skin?: Skin } = {}): Game {
  return k === 'pega' ? new Pega(cv, ov, A, on, o) : k === 'penal' ? new Penal(cv, ov, A, on, o) : k === 'salta' ? new Salta(cv, A, on, o) : k === 'quemada' ? new Quemada(cv, A, on, o) : new Corre(cv, A, on, o);
}
