/* Todos los ejercicios armados en 3D. */
import { plant, pose, two, type Rig } from './base';
import { BRAZOS } from './brazos';
import { CARDIO } from './cardio';
import { CORE } from './core';
import { CUELLO } from './cuello';
import { ESPALDA } from './espalda';
import { HOMBROS } from './hombros';
import { MOVILIDAD } from './movilidad';
import { PECHO } from './pecho';
import { PIERNAS } from './piernas';
export type { Env, Hand, Rig, Shot } from './base';
export { STILL } from './base';
export const RIGS: Record<string, Rig> = {
  /** Cuerpo entero para el mapa muscular. */ body: { cam: [90, 86], hand: 'loose', at: () => ({ P: pose({ ...plant(13, 13), p: [0, 88.2, 0], a: two(() => [1, -55, 19, 8]), e: two(() => [-1, 0, 0.2]) }), G: [] }) },
  ...PECHO, ...HOMBROS, ...BRAZOS, ...ESPALDA, ...PIERNAS, ...CORE, ...CUELLO, ...CARDIO, ...MOVILIDAD,
};
