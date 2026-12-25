/** Cuello: con qué cuidados partir y qué se sabe. Cada afirmación lleva su fuente. Revisado en diciembre de 2026.
    Si cambias un dato aquí, vuelve a leer la fuente: es información de salud. */
export const CUELLO_SRC = [
  { who: 'MedlinePlus, Biblioteca Nacional de Medicina de EE. UU.', what: 'Dolor de cuello: cuándo pedir ayuda, en español (2026)', url: 'https://medlineplus.gov/spanish/ency/article/003025.htm' },
  { who: 'Conley y otros', what: 'Tamaño y fuerza del cuello con y sin ejercicio directo (1997)', url: 'https://pubmed.ncbi.nlm.nih.gov/9189733/' },
  { who: 'Mansell y otros', what: 'Ocho semanas de cuello en futbolistas universitarios (2005)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1323293/' },
  { who: 'Taylor y otros', what: 'Doce semanas de cuello en militares (2006)', url: 'https://pubmed.ncbi.nlm.nih.gov/17086765/' },
];
/** Número de fuente, desde 1. */
type N = 1 | 2 | 3 | 4;
/** Ir a urgencias. */
export const CUELLO_URGENT = ['Fiebre, dolor de cabeza y el cuello tan rígido que no puedes tocarte el pecho con la barbilla', 'Falta de aire, sudor, náuseas, o dolor en el brazo o la mandíbula', 'Un golpe o una caída, y no puedes mover el brazo o la mano'];
/** No entrenarlo sin consultar antes. */
export const CUELLO_VISIT = ['Tienes hormigueo, adormecimiento o debilidad en el brazo o la mano', 'El dolor partió después de un golpe o una caída', 'Duele más al acostarte o te despierta de noche', 'Tienes un bulto en el cuello, o te cuesta tragar', 'Te cuesta caminar o mantener el equilibrio', 'No mejora en una semana con cuidados en la casa'];
export const CUELLO_HOW: { x: string; s?: N[] }[] = [
  { x: 'Dos o tres días por semana, con 3 series de 10 repeticiones. Así entrenaron en los estudios de abajo.', s: [2, 3] },
  { x: 'Parte con las manos o sin disco. En un estudio empezaron con cerca de la mitad de lo que podían levantar 10 veces, y subieron un poco cada dos semanas.', s: [3] },
  { x: 'Muévelo lento, sin tirones y hasta donde sea cómodo.' },
  { x: 'Para si te mareas, sientes hormigueo o aparece un dolor fuerte.' },
];
export const CUELLO_FACTS: { t: string; x: string; s: N }[] = [
  { t: 'Hay que entrenarlo directo', x: 'En 12 semanas, a quienes sumaron extensiones de cuello les creció un 13 % el músculo del cuello. A quienes solo hicieron sentadilla, peso muerto y remo no les creció. Fue un estudio chico, con 14 personas entrenando.', s: 2 },
  { t: 'La fuerza mejora en pocas semanas', x: 'Con 3 días por semana, la fuerza subió desde la semana 4. El contorno del cuello aumentó poco.', s: 4 },
  { t: 'No está demostrado que proteja de los golpes', x: 'En un estudio con 36 futbolistas, quienes entrenaron el cuello durante 8 semanas ganaron fuerza, pero la cabeza se les movía igual al recibir un empujón.', s: 3 },
];
/** Con estos se puede partir. */
export const CUELLO_START = ['neck_iso', 'neck_flex', 'neck_ext'];
