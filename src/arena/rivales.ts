/* Rivales de los juegos: personajes originales armados con las mismas piezas del vestidor. */
import type { Skin } from '../core/skins';

const R = (body: string, top: string, low: string, pat: string, c: [number, number, number], shoe: string, head: string, name: string): Skin => ({ body, top, low, pat, c, shoe, head, back: 'nada', trail: 'polvo', name });
/** Arqueros: siempre de manga larga. */
export const KEEPERS: Skin[] = [R('tono1', 'manga', 'larga', 'zigzag', [8, 29, 2], 'negras', 'gorro', 'El Muro'), R('tono4', 'manga', 'larga', 'damero', [6, 3, 2], 'blancas', 'reves', 'Manos de Plomo'), R('tono3', 'manga', 'media', 'lunares', [12, 15, 7], 'blancas', 'mohicano', 'El Pulpo')];
/** Equipo contrario en las quemadas. */
export const RIVALS: Skin[] = [
  R('greda', 'musculosa', 'short', 'tigre', [6, 29, 25], 'negras', 'gato', 'Zarpa'), R('menta', 'musculosa', 'short', 'escamas', [9, 8, 6], 'combi', 'dino', 'Colmillo'), R('tono2', 'polera', 'media', 'sandia', [20, 10, 29], 'blancas', 'helice', 'Sandía'), R('yeso', 'musculosa', 'short', 'manchas', [2, 29, 19], 'negras', 'cuernos', 'Corral'),
  R('tono1', 'polera', 'short', 'rombos', [17, 4, 2], 'blancas', 'corona', 'Majestad'), R('tono4', 'manga', 'larga', 'banda', [29, 28, 20], 'negras', 'ninja', 'Sigilo'), R('chicle', 'musculosa', 'short', 'lunares', [18, 25, 11], 'blancas', 'conejo', 'Chicle'), R('tono3', 'manga', 'larga', 'reflectante', [6, 15, 2], 'negras', 'minero', 'Turno de noche'),
];
