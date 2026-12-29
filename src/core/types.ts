/** Modelo de datos de LightW 2. Todo peso va en kg, toda fecha en milisegundos. */
import type { Route, Sport } from '../ruta/calc';
import type { League, Persona } from './motiva';
import type { Unit } from './units';

export type SetKind = 'normal' | 'warmup' | 'failure' | 'drop';
/** Qué se registra: peso × repeticiones, peso corporal (con lastre opcional), tiempo o cardio. */
export type Metric = 'weight' | 'body' | 'time' | 'cardio';
export type Field = 'kg' | 'reps' | 'secs' | 'mins' | 'km';

export interface SetData { kind: SetKind; kg?: number; reps?: number; secs?: number; mins?: number; km?: number; /** repeticiones que quedaban en reserva */ rir?: number }
export interface WorkoutItem { ex: string; note?: string; ss?: number; sets: SetData[] }
/** Juegos del descanso, en el orden en que se muestran. */
export const GAME_IDS = ['corre', 'salta', 'penal', 'quemada', 'pega'] as const;
export type GameId = (typeof GAME_IDS)[number];
/** «ritmo» se sacó en la 4.2: lo que alguien ya había jugado se conserva, pero no se muestra. */
export type AnyGame = GameId | 'ritmo';
/** Un descanso hecho dentro de la app: segundos que pasaron entre el aviso y volver, y qué se jugó. */
export interface RestLog { late: number; g?: AnyGame; pts?: number; reto?: boolean }
export interface Workout { id: string; name: string; rid?: string; start: number; end: number; /** hora de la última serie */ last?: number; note?: string; items: WorkoutItem[]; /** series hechas ÷ series planificadas */ done?: number; rests?: RestLog[]; /** foto guardada en el teléfono */ photo?: string; /** fotos de antes y después: cómo llegaste y cómo saliste */ pre?: string; post?: string; /** si fue una ruta con ubicación: resumen y trazo en chico. La ruta completa vive aparte, en el teléfono */ route?: Route; /** la persona ya revisó la hora: no se vuelve a preguntar */ sure?: boolean }

export interface RoutineItem { ex: string; /** segundos; vacío = el de Ajustes */ rest?: number; /** rango de repeticiones, ej. «8–12» */ range?: string; note?: string; ss?: number; sets: SetData[] }
export interface Routine { id: string; name: string; folder?: string; /** 1 = lunes … 7 = domingo */ days: number[]; order: number; note?: string; created: number; updated: number; items: RoutineItem[] }

export interface LiveSet extends SetData { ok?: boolean; at?: number; /** lo planificado, para comparar */ plan?: SetData }
export interface LiveItem { ex: string; rest?: number; range?: string; note?: string; ss?: number; sets: LiveSet[] }
export interface Live { id: string; name: string; rid?: string; start: number; updated: number; note?: string; items: LiveItem[]; last?: number; /** descanso en curso */ rest?: { end: number; total: number; i: number; j: number } | null; cur?: number; rests?: RestLog[]; photo?: string; pre?: string; /** hoy no quiso la foto de llegada */ noPre?: boolean; /** cuándo dijo que seguía entrenando, al preguntarle si ya había terminado */ still?: number }

export interface CustomExercise { id: string; name: string; group: string; metric: Metric; gear?: string; muscles: string[]; like?: string; note?: string; /** la persona no quiso juntarlo con el de la biblioteca que se llama igual */ apart?: boolean }
export interface BodyEntry { d: string; kg?: number; fat?: number; muscle?: number; waist?: number; chest?: number; arm?: number; thigh?: number; hip?: number }
/** Ajustes propios de cada ejercicio que se mantienen entre entrenos. `unit`: solo si se escribe en otra unidad que la general. */
export interface ExercisePrefs { note?: string; bar?: number; step?: number; fav?: boolean; rest?: number; unit?: Unit }
/** Un peso, unas repeticiones o un tiempo que quieres alcanzar en un ejercicio. */
export interface Goal { id: string; ex: string; kg?: number; reps?: number; secs?: number; created: number }
/** Juegos del descanso: encendidos, si se abren solos, el último y tus récords. */
export interface GamePrefs { on: boolean; auto: boolean; sound: boolean; last?: GameId; best: Partial<Record<AnyGame, number>>; seen: AnyGame[] }
export interface Profile { rest: number; goal: number; sound: boolean; haptics: boolean; notify: boolean; awake: boolean; coach: boolean; rir: boolean; motion: 'auto' | 'less'; access?: Access; bar: number; plates: number[]; /** en qué se escriben y se muestran los pesos; se guardan siempre en kg */ unit?: Unit; /** discos en libras que hay en el gimnasio */ platesLb?: number[]; backup?: number; ex: Record<string, ExercisePrefs>; imported?: string; seen?: string; name?: string; goals?: Goal[]; games: GamePrefs; water?: WaterPrefs; /** tu personaje, sus skins y las piezas ganadas */ me?: Persona; /** ranking con amigos que se pasan su semana por enlace */ league?: League; /** no ofrecer la foto de antes y después */ noDuo?: boolean; route?: RoutePrefs }

/** Accesibilidad: lo que falta está como siempre. `size` = tamaño de todo (1 grande, 2 muy grande); `contrast` = más contraste; `long` = avisos que duran más; `voice` = decir la serie que viene; `flash` = destello al terminar el descanso; `pace` = juegos más lentos (1 tranquilo, 2 lento); `keys` = jugar con botones */
export interface Access { size?: 1 | 2; contrast?: true; long?: true; voice?: true; flash?: true; pace?: 1 | 2; keys?: true }
/** Rutas: `voice` = decir cada kilómetro, por actividad; `look` = dibujo del mapa (si falta, según la hora); `flat` = mapa plano; `whole` = al compartir, mostrar también la partida y la llegada (si falta: al correr se borran; en el cerro, no). */
export interface RoutePrefs { voice?: Partial<Record<Sport, boolean>>; look?: 'dia' | 'noche' | 'foto'; flat?: boolean; whole?: boolean; last?: Sport }
/** Agua de un día: total en ml y, en los últimos días, cada vez que tomó: [minuto del día, ml]. */
export interface WaterDay { ml: number; l?: [number, number][] }
export type WaterLog = Record<string, WaterDay>;
/** `goal` = meta propia (si falta, la recomendada); `train` = sumar medio litro si entrena; `every` = minutos entre avisos, 0 no avisa; `from` y `to` = minutos del día; `gym` = minutos entre sorbos al entrenar, 0 no avisa */
export interface WaterPrefs { on: boolean; goal?: number; train: boolean; cup: number; every: number; from: number; to: number; gym: number }
export interface AppData { routines: Record<string, Routine>; customs: Record<string, CustomExercise>; workouts: Record<string, Workout>; body: BodyEntry[]; profile: Profile; live: Live | null; /** agua por día */ water: WaterLog }
export const DEFAULT_GAMES: GamePrefs = { on: true, auto: false, sound: true, best: {}, seen: [] };
export const DEFAULT_PROFILE: Profile = { rest: 90, goal: 5, sound: true, haptics: true, notify: false, awake: true, coach: true, rir: false, motion: 'auto', bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25], ex: {}, games: DEFAULT_GAMES };
export const emptyData = (): AppData => ({ routines: {}, customs: {}, workouts: {}, body: [], profile: { ...DEFAULT_PROFILE, ex: {}, games: { ...DEFAULT_GAMES, best: {}, seen: [] } }, live: null, water: {} });
export const FIELDS: Record<Metric, Field[]> = { weight: ['kg', 'reps'], body: ['kg', 'reps'], time: ['secs'], cardio: ['mins', 'km'] };
/** Lo mínimo para dar por hecha una serie. */
export const NEEDS: Record<Metric, Field[]> = { weight: ['kg', 'reps'], body: ['reps'], time: ['secs'], cardio: ['mins'] };
