/** Lo que se oye, se siente y se lee en cada momento del juego. */
import type { GameId } from '../core/types';
import type { GameProps } from './types';
import { sfx, vib } from './sfx';

export interface Cx { pop: GameProps['pop']; hint: (k: string) => void; hot: (on: boolean) => void; /** cuántas veces va algo en esta partida */ n: Record<string, number> }
const times = (c: Cx, k: string) => (c.n[k] = (c.n[k] || 0) + 1);
/** Lo que comparten todos. */
function common(e: string, d: any, c: Cx): boolean {
  switch (e) { case 'mult': /* el número salta en su lugar, arriba: al medio taparía el nombre del truco */ if (d > 1) sfx.up(); return true; case 'record': sfx.record(); vib([20, 40, 20, 40, 60]); c.pop('¡Récord!', 'gold'); return true; case 'hint': c.hint(d); return true; } return false;
}
const R: Record<GameId, (e: string, d: any, c: Cx) => void> = {
  corre(e, d, c) {
    switch (e) {
      case 'coin': sfx.coin(d); if (d % 4 === 0) vib(6); break; case 'move': sfx.move(); break; case 'jump': sfx.jump(); break; case 'slide': sfx.slide(); break; case 'land': sfx.land(); vib(8); break; case 'bump': sfx.bump(); vib(14); break; case 'crash': sfx.crash(); vib([40, 30, 60]); break; case 'smash': sfx.smash(); vib(26); break; case 'near': sfx.near(); c.pop('¡Casi!'); break; case 'turbo': sfx.turbo(); vib([15, 30, 15, 30, 40]); c.pop('¡Turbo!', 'big'); break; case 'gate': sfx.up(); vib(18); break;
      case 'gut': if (!d) { c.pop('¡Liviano!'); sfx.up(); vib(16); } break; case 'tia': sfx.giggle(); c.pop(d, 'dice'); break; case 'pillo': sfx.catch(); vib([30, 40, 30]); c.pop('¡Te pilló!', 'big'); break; case 'mua': sfx.kiss(); vib(d ? 22 : [50, 30, 20]); c.pop(d ? '¡Mua!' : '¡Muaaa!', d ? '' : 'big'); break; case 'lejos': if (times(c, 'lejos') < 3) c.pop('¡La dejaste atrás!'); break;
    }
  },
  salta(e, d, c) {
    switch (e) {
      case 'off': sfx.boing(Math.min(1, d / 1900)); vib(12); break; case 'disc': sfx.coin(d); break; case 'tuck': sfx.move(); break; case 'open': sfx.near(); break; case 'twist': sfx.dodge(); vib(10); break; case 'hoop': sfx.up(); vib(18); c.pop('¡Por el aro!'); break; case 'high': if (times(c, 'high') % 2 === 0) c.pop(`¡${String(d).replace('.', ',')} metros!`); break;
      case 'land': if (d.q === 'plain') { sfx.land(); break; } sfx.stick(d.q === 'perfect'); vib(d.q === 'perfect' ? [14, 20, 26] : 14); c.pop(d.name, 'name', `${d.again ? 'Repetido' : d.q === 'perfect' ? 'Perfecto' : 'Bien'}, +${d.pts}`); break; case 'flop': sfx.flop(); vib([60, 30, 60]); c.pop('¡Guatazo!', 'big'); break;
    }
  },
  penal(e, d, c) {
    switch (e) {
      case 'shot': sfx.kick(d); vib(16 + Math.round(22 * d)); break; case 'goal': sfx.net(); sfx.crowd(true); vib([20, 40, 30]); c.pop(d.name, d.name.length > 8 ? 'name' : 'big', `+${d.pts}`); break; case 'save': sfx.punch('good', false); sfx.crowd(false); vib(30); c.pop('¡Atajada!'); break; case 'post': sfx.post(); sfx.crowd(false); vib([30, 20, 14]); c.pop('¡Palo!'); break; case 'out': sfx.miss(); sfx.crowd(false); c.pop('Afuera'); break; case 'wall': sfx.punch('weak', false); vib(20); c.pop('En la barrera'); break;
      case 'next': if (d === 'solo') c.pop('Arco vacío'); else if (d === 'barrera' && times(c, 'barrera') < 2) c.pop('Dale efecto'); sfx.whistle(); break;
    }
  },
  quemada(e, d, c) {
    switch (e) {
      case 'move': sfx.move(); break; case 'jump': sfx.jump(); break; case 'duck': sfx.slide(); break; case 'land': sfx.land(); break; case 'bump': sfx.bump(); vib(14); break; case 'throw': sfx.throw(false); break; case 'fire': sfx.throw(true); vib(10); break; case 'dodge': if (d.fine) { sfx.dodge(); vib(12); if (times(c, 'fine') % 2) c.pop('¡Justo!'); } break; case 'hurt': sfx.rubber(1); sfx.hurt(); vib([60, 30, 60]); c.pop('¡Te dieron!', 'big'); break;
      case 'hit': sfx.rubber(0); if (d.last) { sfx.up(); vib([20, 30, 40]); } else vib(26); c.pop(d.name, d.last ? 'name' : 'big', `+${d.pts}`); break; case 'miss': sfx.miss(); c.pop('La esquivó'); break; case 'empty': sfx.bump(); if (times(c, 'empty') < 4) c.pop('Esquiva una para tener pelota'); break; case 'ammo': sfx.coin(d * 3); break; case 'wave': if (d > 1) c.pop('Otro equipo'); break;
    }
  },
  pega(e, d, c) {
    switch (e) {
      case 'hit': sfx.punch(d.q, d.power); vib(d.power ? 32 : d.q === 'perfect' ? 18 : 9); break; case 'miss': sfx.miss(); break; case 'combo': sfx.up(); break; case 'break': sfx.break(); vib([60, 40, 90]); c.pop('¡Saco roto!', 'big'); break; case 'fury': c.hot(d); if (d) { sfx.fury(); vib([20, 20, 40]); c.pop('¡Furia! Toca rápido', 'name'); } break; case 'dodge': sfx.dodge(); vib(16); break; case 'hurt': sfx.hurt(); vib([50, 30, 50]); break;
    }
  },
};
export const react = (g: GameId, e: string, d: any, c: Cx) => { if (!common(e, d, c)) R[g](e, d, c); };
/** El gesto que se enseña: texto y cómo se mueve el dedo. */
const TIPS: Record<string, [string, string]> = { l: ['Desliza al lado', 'h'], r: ['Desliza al lado', 'h'], u: ['Desliza hacia arriba', 'u'], d: ['Desliza hacia abajo', 'd'], hold: ['Mantén apretado para girar', 'm'], let: ['Suelta', 's'], twist: ['Desliza al lado para dar un giro', 'h'], shoot: ['Desliza desde la pelota hacia el arco', 'u'], curve: ['Dibuja una curva para darle efecto', 'c'], tap: ['Toca cuando el anillo se cierre', 't'], 'quemada:tap': ['Toca a un rival para lanzarle', 't'], hookL: ['Toca y desliza hacia la flecha', 'h'], hookR: ['Toca y desliza hacia la flecha', 'h'], upper: ['Toca y desliza hacia arriba', 'u'], dodge: ['Desliza a un lado para esquivar', 'h'] };
export const tipOf = (g: GameId, k: string) => TIPS[g + ':' + k] || TIPS[k];
