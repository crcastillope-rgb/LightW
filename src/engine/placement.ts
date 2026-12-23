/* Lo que el dibujo de lado no muestra: ancho de pies y agarre, hacia dónde van los codos, cómo toma la mano y ajustes de cada máquina.
   st = mitad del ancho de pies · to = punta hacia afuera (rad) · gr = mitad del agarre · fl = codos hacia afuera
   g = agarre: p prono, s supino, n neutro, o palma abierta en el piso, l mano suelta
   ho = ajuste de manos (adelante, arriba) · ep = codos hacia (adelante, arriba, afuera) · back = piernas dobladas hacia atrás (vista de frente)
   g2 = agarre de la mano izquierda si es distinto · gy = altura donde se apoya la palma abierta
   th/ph = cámara · mz = separación de los fierros · pz = ajustes por pieza de la máquina (dy: bajar la pieza, n: correrla hacia su cara) */
export interface Place { st?: number; to?: number; gr?: number; fl?: number; g?: 'p' | 's' | 'n' | 'o' | 'l'; ho?: [number, number]; ep?: [number, number, number]; back?: 1; th?: number; ph?: number; reach?: number; pd?: number; mz?: number; pz?: Record<number, any>; tb?: 1; g2?: Place['g']; gy?: number }
export const PLACE: Record<string, Place> = {
  bench: { st: 27, to: 0.3, gr: 34, fl: 1.1 }, db_bench: { st: 27, to: 0.3, gr: 24, fl: 0.9 }, incline_db: { st: 25, to: 0.3, gr: 24, fl: 0.9 }, incline_bar: { st: 25, to: 0.3, gr: 32, fl: 1 },
  dips: { st: 6, gr: 24, fl: 0.15, mz: 24, g: 'n' }, pushup: { st: 7, to: 0, gr: 24, fl: 0.6, th: 0.45, ph: 1.3, g: 'o', gy: 0 }, ohp: { st: 13, to: 0.15, gr: 25, fl: 0.35 }, front_raise: { st: 12, gr: 20, fl: 0.1 },
  face_pull: { st: 14, gr: 10, fl: 1.4, g: 'n', tb: 1, th: -0.8 }, pushdown: { st: 13, gr: 11, fl: 0.05 }, skull: { st: 25, to: 0.3, gr: 14, fl: 0.15 }, overhead_ext: { st: 13, gr: 3, fl: 0.45, g: 'l', th: 0.75 },
  bb_curl: { st: 12, gr: 21, fl: 0, g: 's' }, db_curl: { st: 12, gr: 22, fl: 0, g: 's' }, hammer: { st: 12, gr: 22, fl: 0, g: 'n' }, preacher: { st: 14, gr: 15, fl: 0.15, g: 's' },
  bb_row: { st: 14, to: 0.15, gr: 25, fl: 0.3 }, db_row: { st: 12, gr: 20, fl: 0.15, th: 0.55, ph: 1.15, g: 'n', g2: 'o', gy: 52 }, cable_row: { st: 12, gr: 8, fl: 0.1, g: 'n' },
  deadlift: { st: 13, to: 0.14, gr: 24, fl: 0.1 }, squat: { st: 20, to: 0.38, gr: 39, fl: 0.7, ho: [-1, 3], ep: [-0.8, -1, 0.3] }, legpress: { st: 14, to: 0.3, gr: 30, fl: 0.2, g: 'n', pz: { 5: { n: 3.2, d: 46 } } },
  rdl: { st: 12, gr: 22, fl: 0.1 }, lunge: { st: 10.5, to: 0.06, gr: 26, fl: 0.1, g: 'n' }, bulgarian: { st: 10, to: 0.06, gr: 26, fl: 0.1, g: 'n' }, legext: { st: 9, to: 0, gr: 24, fl: 0.1, g: 'n' },
  side_stretch: { g: 'p', g2: 'l', th: -1.2, ph: 1.32 }, open_book: { g: 'o', th: 0.5, ph: 0.92 }, cat_camel: { g: 'o', th: 0.32, ph: 1.25 }, bird_dog: { g: 'o', th: 0.42, ph: 1.2 }, scap_squeeze: { g: 'l', th: -1.05, ph: 1.28 }, band_er: { g: 'n', th: 1.15, ph: 1.2 }, pelvic_tilt: { g: 'o', th: 0.16, ph: 1.36 },
  legcurl: { st: 9, to: 0, gr: 20, fl: 0.4, th: 0.5, ph: 1.1, g: 'n' }, hipthrust: { st: 16, to: 0.25, gr: 27, fl: 0.3 }, calf: { st: 10, to: 0.1, gr: 26, fl: 0.1, g: 'n', pz: { 0: { dy: 4, d: 42 } } }, glute_kick: { st: 10, gr: 18, fl: 0.2, g: 'n' },
  crunch: { st: 12, gr: 9, fl: 1.3, th: 0.6, ph: 1.05, g: 'l' }, plank: { st: 8, to: 0, gr: 15, fl: 0.05, th: 0.45, ph: 1.3, g: 'n' }, leg_raise: { st: 8, gr: 26, fl: 0.3, pz: { 0: { z: [-56, 56] }, 1: { len: 120 } } },
  bike: { st: 11, to: 0, gr: 22, fl: 0.2 }, run: { st: 10, to: 0.05, gr: 21, fl: 0.1, g: 'l', pz: { 0: { d: 50 }, 1: { z: [-26, 26] }, 2: { z: [-26, 26] } } },
  cs_row: { st: 12, gr: 21, fl: 0.35, g: 'n' }, tbar_cs: { st: 12, gr: 10, fl: 0.25, g: 'n' }, iso_low_row: { st: 12, gr: 14, fl: 0.15, g: 'n' }, iso_row: { st: 12, gr: 16, fl: 0.4, g: 'n' },
  cable_curl: { st: 12, gr: 14, fl: 0, g: 's' }, cable_curl1: { st: 12, gr: 22, fl: 0, g: 's' }, rope_pushdown: { st: 13, gr: 7, fl: 0.05, g: 'n' }, rev_pushdown: { st: 13, gr: 12, fl: 0.05, g: 's' },
  wrist_ext: { st: 12, gr: 16, fl: 0.2 }, smith_ohp: { st: 14, gr: 27, fl: 0.35, pz: { 0: { z: [-60, 60] }, 1: { z: [-60, 60] } } }, hack: { st: 14, to: 0.25, gr: 22, fl: 0.3, g: 'n' },
  pendulum: { st: 13, to: 0.2, gr: 22, fl: 0.3, g: 'n' }, hyperext: { st: 9, gr: 6, fl: 0.6, g: 'l' }, knee_raise: { st: 8, gr: 24, fl: 0.2, pz: { 0: { z: [-56, 56] }, 1: { len: 120 } } },
  stair: { st: 11, to: 0.05, gr: 26, fl: 0.2, g: 'n', pz: { 0: { z: [-26, 26] }, 1: { z: [-26, 26] }, 2: { d: 50 }, 3: { d: 50 } } }, boxing: { st: 16, to: 0.2, gr: 14, fl: 0.35, g: 'n', pz: { 1: { cyl: 16 } } },
  // vista de frente
  pullup: { back: 1, reach: 0.15, pz: { 0: { d: 2 }, 1: { d: 2 }, 2: { d: 2 } } }, pullup_w: { back: 1, reach: 0.15, pz: { 0: { d: 2 }, 1: { d: 2 }, 2: { d: 2 } } },
  latpull: { pz: { 2: { d: 12 }, 3: { d: 30, len: 16 }, 4: { d: 30, len: 16 } } }, latpull_m: { pz: { 2: { d: 12 }, 3: { d: 30, len: 16 }, 4: { d: 30, len: 16 } } }, latpull_close: { g: 'n', pz: { 2: { d: 12 }, 3: { d: 30, len: 16 }, 4: { d: 30, len: 16 } } },
  adductor: { g: 'n', pz: { 2: { d: 30, len: 12 }, 3: { d: 30, len: 12 } } }, abductor: { g: 'n', th: Math.PI / 2 - 0.55, pz: { 2: { d: 30, len: 12 }, 3: { d: 30, len: 12 } } }, pecdeck: { g: 'l' }, machine_fly: { g: 'l' }, db_shoulder: { pz: { 2: { d: 12 } } },
  cable_cross: { g: 'n', pd: -6, pz: { 0: { d: -6 }, 1: { d: -6 }, 2: { d: -6 }, 3: { d: -6 } } }, rear_fly: { g: 'n', th: 4.35, pd: 40, pz: { 0: { d: 40 }, 1: { d: 40 }, 2: { d: 40 }, 3: { d: 40 } } }, lateral_cable: { pd: -6, pz: { 0: { d: -6 }, 1: { d: -6 } } }, lateral: {}, shrug: { g: 'n' },
};
export const DEF: Required<Pick<Place, 'st' | 'to' | 'gr' | 'fl' | 'g'>> = { st: 11.5, to: 0.1, gr: 24, fl: 0.25, g: 'p' };
/** Zona del cuerpo (como la nombra la app) de cada músculo fino del maniquí. */
export const GROUP: Record<string, string> = {
  pecho_sup: 'pecho', pecho_med: 'pecho', serrato: 'serrato', recto_abd: 'abdomen', oblicuos: 'abdomen', dorsal: 'espalda', espalda_media: 'espalda', trap_sup: 'trapecio', trap_med: 'trapecio', trap_inf: 'trapecio', lumbar: 'lumbar',
  gluteo_mayor: 'gluteo', gluteo_medio: 'abductor', tfl: 'abductor', delt_ant: 'hombro', delt_lat: 'hombro', delt_post: 'hombro', biceps: 'biceps', braquial: 'biceps', tri_larga: 'triceps', tri_lat: 'triceps', braquiorradial: 'antebrazo', flexores: 'antebrazo', extensores: 'antebrazo',
  recto_fem: 'cuadriceps', vasto_ext: 'cuadriceps', vasto_int: 'cuadriceps', aductores: 'aductor', isquio_lat: 'femoral', isquio_med: 'femoral', gemelos: 'pantorrilla', soleo: 'pantorrilla', tibial: 'tibial',
};
export const FRONT = new Set(['pecho', 'abdomen', 'cuadriceps', 'biceps', 'hombro', 'aductor', 'serrato', 'tibial']);
export const BACK = new Set(['espalda', 'lumbar', 'gluteo', 'femoral', 'trapecio', 'triceps', 'pantorrilla']);
