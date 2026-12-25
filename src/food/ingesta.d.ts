/** Registro de ingesta como extensión. La explicación completa está en CONTEXTO.md. */

/** Qué se entrena ese día. Define cuántos carbohidratos se suman o restan a la meta. */
export type TipoDia = 'pierna' | 'pecho' | 'espalda' | 'brazos' | 'completo' | 'cardio' | 'descanso';
export type Pestana = 'hoy' | 'semana' | 'cuerpo' | 'plan';
export type Comida = 'desayuno' | 'almuerzo' | 'once' | 'cena' | 'snack';
/** Fecha local escrita como 2026-12-31. */
export type Fecha = string;
/** Peso en kg y cintura en cm. */
export interface Medida { f: Fecha; peso?: number; cintura?: number }

/** Un día en pocos números. Gramos, salvo donde se indica. */
export interface Resumen {
  fecha: Fecha; tipo: TipoDia;
  /** cuántos alimentos hay anotados */
  alimentos: number;
  /** el día tiene comida suficiente para sacar conclusiones */
  completo: boolean;
  /** la frase principal de la pantalla Hoy, lista para mostrar */
  frase: string;
  /** de 1 a 7; es null mientras el día no está completo */
  nota: number | null;
  /** la mejor nota que todavía se puede alcanzar */
  notaPosible: number;
  kcal: number; metaKcal: number;
  proteina: number; metaProteina: number; minProteina: number; maxProteina: number;
  carbohidratos: number; metaCarbohidratos: number;
  grasas: number; metaGrasas: number;
  /** azúcar añadido */
  azucar: number; topeAzucar: number;
  saturadas: number; maxSaturadas: number;
  fibra: number; metaFibra: number;
  /** mg */
  sodio: number; cafeina: number;
  /** ml */
  agua: number;
}
export interface Aspecto {
  /** 'auto' sigue al sistema */
  tema?: 'auto' | 'claro' | 'oscuro';
  /** colores sueltos, sin los guiones: { cuesco: '#ff5364', bg: '#160c1f' }. La lista está en CONTEXTO.md */
  colores?: Record<string, string>;
  /** font-family. Si no se da, usa la letra de la otra app */
  letra?: string;
  /** 'abajo': su propia barra de pestañas. 'arriba': pestañas en la cabecera, para apps que ya tienen barra abajo */
  barra?: 'abajo' | 'arriba';
  /** alto de la barra de la otra app, si la extensión queda detrás de ella. En px si es número */
  margenAbajo?: number | string;
  /** estilos extra que se suman dentro de la extensión */
  css?: string;
}
export interface Opciones extends Aspecto {
  /** pestaña con la que parte */
  pestana?: Pestana;
  /** datos que la otra app ya tiene: parten escritos en la primera pantalla */
  perfil?: { nombre?: string; sexo?: 'm' | 'f'; edad?: number; talla?: number; peso?: number; grasa?: number; cintura?: number };
  /** qué se entrena ese día según la otra app: para días pasados, lo que se hizo; para los que vienen, lo planificado.
   *  Con null o undefined se usa la semana del plan. Lo que la persona elija a mano para un día manda */
  tipoDia?: (fecha: Fecha) => TipoDia | null | undefined;
  /** pesajes y cinturas que ya están en la otra app */
  medidas?: () => Medida[];
  /** la persona anotó o borró (null) una medida en el registro. Junto con `medidas`, peso y cintura se guardan solo en la otra app */
  alMedir?: (fecha: Fecha, medida: { peso?: number | null; cintura?: number | null }) => void;
  /** cómo va la fuerza en las últimas semanas. Lo que la persona elija a mano manda */
  fuerza?: () => 'sube' | 'igual' | 'baja' | null | undefined;
  /** cambió el día de hoy. Es null mientras no haya perfil */
  alCambiar?: (resumen: Resumen | null) => void;
  /** se abrió una hoja (diálogo). `cerrar` la cierra; devuelve una función que se llama cuando se cierra. Sirve para el botón atrás */
  hoja?: (cerrar: () => void) => (() => void) | void;
  /** dónde guardar. Por defecto, localStorage */
  almacen?: { leer: (clave: string) => string | null; escribir: (clave: string, texto: string) => void };
  /** cuenta, base de datos, IA y descargas de un artefacto de Claude. Por defecto window.claude; null para no usarlas */
  claude?: { use: (nombre: string) => Promise<unknown> } | null;
}
export interface Respaldo { app: 'registro-ingesta'; v: 2; cfg: Record<string, unknown>; dias: Record<Fecha, unknown> }
export interface Ingesta {
  /** el elemento que se pone en la otra app. Se puede sacar y volver a poner: no pierde nada */
  readonly el: HTMLElement;
  /** ya hay perfil y metas */
  readonly lista: boolean;
  resumen(fecha?: Fecha): Resumen | null;
  ir(pestana: Pestana): void;
  /** abre «Agregar comida». Devuelve false si no está en pantalla o falta el perfil */
  agregar(comida?: Comida): boolean;
  medir(fecha: Fecha | undefined, medida: { peso?: number | null; cintura?: number | null }): void;
  /** vuelve a preguntar a la otra app (tipo de día, medidas, fuerza) y recalcula */
  refrescar(): void;
  respaldo(): Respaldo;
  /** suma un respaldo a lo que hay y devuelve cuántos días traía. Lanza un error si no es de esta app */
  cargar(respaldo: Respaldo | string): number;
  /** el día en texto, para mandarlo por mensaje */
  texto(fecha?: Fecha): string;
  /** informe para el nutricionista. Sin fechas, los últimos 14 días */
  informe(desde?: Fecha, hasta?: Fecha): { nombre: string; pdf: Uint8Array; texto: string } | null;
  vestir(aspecto: Aspecto): void;
  /** la saca y detiene todo. Los datos quedan guardados */
  desmontar(): void;
}
/** Crea el registro. Una sola vez por página: dos a la vez se pisarían los datos. */
export function crearIngesta(opciones?: Opciones): Ingesta;
export const VERSION: string;

/* ---- los cálculos, sin pantalla ---- */
export interface Nutrientes { kcal: number; p: number; c: number; f: number; sat: number; az: number; fib: number; na: number; caf: number }
/** Un alimento de la tabla. `v` va por 100 g o ml; `por` son sus porciones: [nombre, gramos] */
export interface Alimento { id: string; n: string; al: string[]; g: string; un: 'g' | 'ml'; v: Nutrientes; t: string; s: string; por: [string, number][]; q: number }
export const BASE: Alimento[];
/** «2 huevos y media marraqueta» → alimentos con sus gramos. `uso` ordena los empates */
export function interpretar(texto: string, alimentos: Alimento[], uso: Record<string, number>): ({ ok: true; a: Alimento; q: number; pu: string; gr: number; conCant: boolean } | { ok: false; tx: string })[];
export const NU: (keyof Nutrientes)[];
export const COMIDAS: unknown, GRUPOS: unknown, SELLO: Record<string, string>, ACT: Record<string, { f: number; n: string; d: string }>, TIPOS: Record<TipoDia, { n: string; c: number }>, PLATOS: unknown;
export function armarPlan(cfg: any, semana?: TipoDia[] | null): any;
export function metasDia(plan: any, fecha: Fecha, tipo?: TipoDia | null): any;
export function sumar(registros: any[]): any;
export function protComidas(registros: any[]): Record<string, number>;
export function notaDia(total: any, metas: any, proteinaPorComida: Record<string, number>): { nota: number; max: number; C: any[]; comidas: number };
export function tendencia(pesos: { f: Fecha; y: number }[]): any;
export function ritmo(pesos: { f: Fecha; y: number }[], hoy: Fecha): any;
export function gastoReal(pesos: { f: Fecha; y: number }[], kcalPorDia: Record<Fecha, number>, gastoFormula: number, hoy: Fecha): any;
export function revisar(datos: any): any;
export function buscar(texto: string, alimentos: Alimento[], uso: Record<string, number>, vivo?: boolean): { a: Alimento; i: number; s: number }[];
export function objetivoComida(...a: any[]): any;
export function sugerir(...a: any[]): any;
export function medida(alimento: Alimento, gramos: number): { q: number; e: string; tx: string };
export function frasePorcion(alimento: Alimento, gramos: number): string;
