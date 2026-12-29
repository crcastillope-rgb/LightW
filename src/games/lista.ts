/** Los juegos del descanso: nombre, invitación y cómo se juega. */
import type { AnyGame, GameId } from '../core/types';

export interface GameInfo { name: string; text: string; how: string; /** cómo se juega con botones */ keys: string; unit: string; icon: string }
export const GAMES: Record<GameId, GameInfo> = {
  corre: { name: 'Corre', text: 'Corre, que viene la tía a darte un beso.', how: 'Desliza para cambiar de carril, saltar y barrerte. Cada choque la acerca.', keys: 'Los botones de abajo cambian de carril, saltan y barren. Cada choque la acerca.', unit: ' puntos', icon: 'g-corre' },
  salta: { name: 'Trampolín', text: 'Da mortales y cae parado para subir más alto.', how: 'Mantén apretado para girar y suelta para caer de pie. Desliza para dar un giro.', keys: 'Toca Girar en el aire y tócalo de nuevo para estirarte y caer de pie.', unit: ' puntos', icon: 'g-salta' },
  penal: { name: 'Penales', text: 'Métela donde el arquero no llega.', how: 'Dibuja el tiro con el dedo: donde terminas va la pelota, y la curva le da efecto.', keys: 'Elige con los botones hacia dónde patear.', unit: ' puntos', icon: 'g-penal' },
  quemada: { name: 'Quemadas', text: 'Esquiva las pelotas y devuélvelas.', how: 'Desliza hacia donde dice la flecha. Toca a un rival para lanzarle.', keys: 'Esquiva con las flechas y toca Lanzar cuando tengas pelota.', unit: ' puntos', icon: 'g-quemada' },
  pega: { name: 'Pega', text: 'Rompe el saco antes de que acabe el descanso.', how: 'Toca cuando el anillo se cierre. Desliza para los ganchos.', keys: 'Toca Golpe cuando el anillo se cierre. Si el blanco trae flecha, usa ese botón.', unit: ' puntos', icon: 'g-pega' },
};
/** También para lo que quedó anotado de un juego que ya no está. */
export const infoOf = (g: AnyGame): Pick<GameInfo, 'name' | 'unit'> => (g === 'ritmo' ? { name: 'Ritmo', unit: ' kg' } : GAMES[g]);
