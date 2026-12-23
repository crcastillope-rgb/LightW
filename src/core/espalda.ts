/** Espalda y hombros: qué se sabe, cuándo consultar y cómo hacer la rutina. Cada afirmación lleva su fuente. Revisado en diciembre de 2026.
    Si cambias un dato aquí, vuelve a leer la fuente: es información de salud. */
export type Src = 'nhs' | 'cochrane21' | 'cochrane24' | 'akel' | 'aafp' | 'aaos' | 'mayoe' | 'mayod' | 'devon' | 'green' | 'escapula';
export const SOURCES: Record<Src, { who: string; what: string; url: string }> = {
  nhs: { who: 'NHS, servicio de salud británico', what: 'Dolor de espalda: qué hacer y cuándo consultar (2026)', url: 'https://www.nhs.uk/conditions/back-pain/' },
  akel: { who: 'Akel y otros', what: 'Altura de los hombros en 91 adolescentes sanos (2008)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2270384' },
  aafp: { who: 'Academia Americana de Médicos de Familia', what: 'Escoliosis: diagnóstico y manejo (2014)', url: 'https://www.aafp.org/pubs/afp/issues/2014/0201/p193.html' },
  cochrane21: { who: 'Cochrane', what: 'Ejercicio para el dolor lumbar que dura más de 3 meses (2021)', url: 'https://www.cochrane.org/evidence/CD009790' },
  cochrane24: { who: 'Cochrane, en español', what: 'Ejercicio para la escoliosis en adolescentes (2024)', url: 'https://cochrane.org/es/CD007837/BACK_que-tipo-de-ejercicio-terapeutico-es-mejor-para-tratar-la-escoliosis-en-adolescentes' },
  escapula: { who: 'Revisión de estudios', what: 'Ejercicios para las escápulas en personas con dolor de hombro (2024)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11065746' },
  green: { who: 'Green y otros', what: 'Deporte y actividad física con escoliosis (2009)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2697577' },
  aaos: { who: 'Academia Americana de Cirujanos Ortopédicos', what: 'Programa de ejercicios para la columna', url: 'https://orthoinfo.aaos.org/en/recovery/spine-conditioning-program/' },
  mayoe: { who: 'Mayo Clinic', what: 'Ejercicios para la espalda en 15 minutos', url: 'https://www.mayoclinic.org/healthy-lifestyle/adult-health/in-depth/back-pain/art-20546859' },
  mayod: { who: 'Mayo Clinic', what: 'Posiciones para dormir con dolor de espalda', url: 'https://www.mayoclinic.org/diseases-conditions/back-pain/in-depth/sleeping-positions/art-20546852' },
  devon: { who: 'Hospital Royal Devon, NHS', what: 'Ejercicios de movilidad de la espalda alta', url: 'https://www.royaldevon.nhs.uk/media/rnzfkr2p/thoracic-range-of-movement-exercises-985-v1.pdf' },
};
/** Ir a urgencias. */
export const URGENT = ['Dolor, hormigueo, debilidad o adormecimiento en las dos piernas', 'Falta de sensibilidad en los genitales o alrededor del ano, o cambios en la función sexual', 'Problemas para orinar o defecar, o no poder aguantar', 'Dolor en el pecho', 'Un golpe o accidente fuerte antes de que empezara'];
/** Atención el mismo día. */
export const SOON = 'Consulta el mismo día si te sientes con fiebre, escalofríos o mal en general, o si es un dolor muy fuerte que empezó de golpe o empeora rápido.';
/** Pedir hora. */
export const VISIT = ['No mejora al descansar, o empeora de noche', 'No mejora después de unas semanas, o no te deja hacer tus cosas', 'Duele arriba, entre los hombros', 'Empeora al toser, estornudar o ir al baño', 'Tu espalda cambió de forma, tienes un bulto o bajaste de peso sin querer'];
export const FACTS: { t: string; x: string; s: Src }[] = [
  { t: 'Los hombros disparejos son comunes', x: 'De 91 adolescentes sanos, solo 17 tenían los dos hombros a la misma altura. La diferencia promedio era de 7,5 milímetros.', s: 'akel' },
  { t: 'Un hombro más alto no basta para hablar de escoliosis', x: 'Se confirma con una radiografía que muestre una curva de 10 grados o más.', s: 'aafp' },
  { t: 'El ejercicio ayuda al dolor de espalda baja', x: 'En personas con más de 3 meses de dolor, lo bajó en promedio 15 puntos de 100 más que no hacer nada o seguir la atención habitual.', s: 'cochrane21' },
  { t: 'No está demostrado que corrija la escoliosis', x: 'En adolescentes el beneficio es poco claro y ningún estudio midió efectos no deseados. En adultos hay muy pocos estudios.', s: 'cochrane24' },
  { t: 'Tampoco que empareje los hombros', x: 'No encontramos estudios que lo muestren. En personas con dolor de hombro, trabajar las escápulas sí mejoró la función del hombro.', s: 'escapula' },
  { t: 'Levantar pesas no está prohibido', x: 'Una revisión concluyó que la escoliosis no impide la mayoría de los deportes, aunque con evidencia débil. Si tienes un diagnóstico o dolor, pregunta qué cargas te convienen.', s: 'green' },
];
export const SLEEP = ['De lado: rodillas un poco dobladas y una almohada entre las piernas.', 'Boca arriba: una almohada debajo de las rodillas.', 'Boca abajo suele cargar más la espalda. Si no puedes dormir de otra forma, pon una almohada bajo la cadera.'];
export const HOW: { x: string; s?: Src }[] = [
  { x: 'Parte con 3 días por semana durante 4 a 6 semanas. Después bastan 2 o 3 días para mantenerte.', s: 'aaos' },
  { x: 'Muévete lento, respira normal y quédate en un rango cómodo. Se siente trabajo o estiramiento, no dolor.' },
  { x: 'Para si aparece un dolor fuerte, hormigueo o debilidad.' },
  { x: 'Si ya te diagnosticaron escoliosis u osteoporosis, muéstrale los ejercicios a tu kinesiólogo: puede que haya que cambiar o sacar alguno.', s: 'devon' },
];
export const ORDER: Src[] = ['nhs', 'akel', 'aafp', 'cochrane21', 'cochrane24', 'escapula', 'green', 'aaos', 'devon', 'mayoe', 'mayod'];
export const num = (s: Src) => ORDER.indexOf(s) + 1;
