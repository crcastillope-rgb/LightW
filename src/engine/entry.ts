/** Punto de entrada del motor 3D: se baja aparte, solo cuando hace falta. */
import { phaseAt, type Anim } from './pose';
export { createFigure } from './figure';
export { keyPhase, timeline } from './pose';
export const cueAt = (a: Anim, ph: number) => phaseAt(a, ph).cue;
