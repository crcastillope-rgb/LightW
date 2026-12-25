/* Poses libres: el cuerpo entero como una lista de números, para poder mezclarlas. Las usan los juegos y los ejercicios que no caben en un dibujo de lado.
   Ejes: X = adelante, Y = arriba, Z = lado derecho. 1 unidad ≈ 1 cm; el piso está en y = 0. */
/** Altura del tobillo con el pie plano. */
export const ANKLE = 7.1;

/** Una pose es una lista de números, para poder mezclarlas. Lados: [derecho, izquierdo]; z siempre hacia afuera del cuerpo. */
export interface Pose {
  /** pelvis: adelante, altura, lado */ p: number[];
  /** giro de pelvis: yaw (izquierda +), inclinación (adelante +), rol (derecha abajo +) */ r: number[];
  /** pecho respecto de la pelvis, mismo orden */ c: number[];
  /** cabeza respecto del pecho: yaw, inclinación, rol */ h: number[];
  /** manos respecto del hombro, en ejes del pecho: adelante, arriba, afuera; y giro del pulgar (0 arriba, 90 hacia adentro) */ a: number[][];
  /** hacia dónde apunta el codo, en ejes del pecho */ e: number[][];
  /** tobillos respecto del piso bajo la pelvis: adelante, altura, afuera */ f: number[][];
  /** punta del pie: inclinación (arriba +) y apertura, en grados */ t: number[][];
  /** cuánto se abren las rodillas */ k: number[];
  // --- opcionales, para estirarse, acostarse o apoyarse; en ejes del mundo salvo que se diga otra cosa ---
  /** hombros corridos, en ejes del pecho: adelante, arriba, afuera */ s?: number[][];
  /** brazo por ángulos, en ejes del pecho (reemplaza a `a`): 0 adelante, 90 al costado; altura; largo; giro del pulgar */ ap?: (number[] | null)[];
  /** manos en un punto fijo (reemplaza a `a`) */ hw?: (number[] | null)[];
  /** cómo queda la mano: hacia dónde van los dedos y hacia dónde mira el dorso */ ho?: (number[] | null)[];
  /** hacia dónde apunta el codo */ ed?: (number[] | null)[];
  /** tobillos en un punto fijo (reemplaza a `f`) */ fw?: (number[] | null)[];
  /** hacia dónde apunta la punta del pie y, si hace falta, hacia dónde mira el empeine (reemplaza a `t`) */ td?: (number[] | null)[];
  /** hacia dónde apunta la rodilla (reemplaza a `k`) */ kd?: (number[] | null)[];
  /** mano que toma algo: hacia dónde apunta el pulgar (el eje de lo que toma) y, en grados, cuánto se quiebra la muñeca hacia el dorso */ g?: (number[] | null)[];
  /** cuánto se doblan los dedos de cada pie hacia arriba, en grados */ b?: number[];
}
export const pose = (o: Partial<Pose> = {}): Pose => ({ p: [0, 88, 0], r: [0, 0, 0], c: [0, 0, 0], h: [0, 0, 0], a: [[2, -56, 6, 20], [2, -56, 6, 20]], e: [[-1, -0.3, 0.3], [-1, -0.3, 0.3]], f: [[0, ANKLE, 9], [0, ANKLE, 9]], t: [[0, 6], [0, 6]], k: [0.1, 0.1], ...o });
export function mix(out: Pose, b: Pose, w: number): Pose {
  if (w <= 0) return out; const m = (x: any, y: any): void => { for (let i = 0; i < x.length; i++) if (typeof x[i] === 'number') x[i] += (y[i] - x[i]) * w; else m(x[i], y[i]); };
  for (const k in out) if ((b as any)[k]) m((out as any)[k], (b as any)[k]); return out;
}
export const copy = (b: Pose): Pose => { const q = (x: any): any => (Array.isArray(x) ? x.map(q) : x), o: any = {}; for (const k in b) o[k] = q((b as any)[k]); return o; };
