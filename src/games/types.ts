/** Juegos del descanso. Regla de oro: el juego vive dentro del descanso y se termina con él. */
import type { Exercise } from '../core/exercises';
import type { GameId } from '../core/types';

export type { GameId };
export interface Next { ex: Exercise; /** lugar en el entreno */ i: number; j: number; /** «serie 3 de 4» */ set: string; /** «100 kg × 6» o vacío si no se sabe */ text: string; /** discos por lado, si lleva barra */ side: number[] | null; /** «20 + 5 por lado» */ per: string }
/** big = golpe corto, name = nombre de una jugada, dice = globo de diálogo */
export type Pop = '' | 'big' | 'gold' | 'dim' | 'name' | 'dice';
/** Lo que cada juego informa mientras se juega. */
export interface Stats { score: number; mult: number; [k: string]: number }
export interface GameProps {
  next: Next;
  /** Se juega solo, para mostrar cómo es antes de empezar. */ demo: boolean;
  /** Tapado por otra pantalla: no gastar batería dibujando. */ idle: boolean;
  /** El teléfono cortó el 3D y no lo devolvió: arma el juego de nuevo. Sin esto, se avisa y ya. */ again?: () => void;
  /** Segundos de juego que quedan, según el reloj del descanso. */ left: () => number;
  /** Duración total del juego en segundos. */ span: number;
  /** Mejor marca guardada. */ best: number;
  /** Veces que ya jugaste este juego en el entreno: sube un poco la dificultad. */ level: number;
  /** Todavía no conoces el juego: enseña los gestos. */ teach: boolean;
  onStats: (s: Stats) => void;
  /** Texto que salta en pantalla; `sub` va debajo, más chico. */ pop: (text: string, kind?: Pop, sub?: string) => void;
}
export { GRACE } from '../core/motiva';
/** Segundos finales: el juego se guarda y queda solo la próxima serie. */
export const READY = 10;
export const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
