/** Jugar con botones, para quien no puede o no quiere deslizar, dibujar ni mantener apretado. Cada botón hace lo mismo que una tecla. */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameId } from '../core/types';
import { cx, Icon } from '../ui/kit';
import { buzz } from '../ui/motion';

type Key = [key: string, icon: string, label: string];
const L: Key = ['l', 'back', 'Izquierda'], R: Key = ['r', 'right', 'Derecha'], KEYS: Record<GameId, Key[]> = {
  corre: [L, R, ['d', 'down', 'Barrerse'], ['u', 'up', 'Saltar']], quemada: [L, R, ['d', 'down', 'Agacharse'], ['u', 'up', 'Saltar'], [' ', 'g-quemada', 'Lanzar']],
  salta: [[' ', 'spin', 'Girar'], ['u', 'swap', 'Pirueta']], penal: [L, ['u', 'up', 'Arriba'], [' ', 'g-penal', 'Al medio'], R], pega: [L, ['u', 'up', 'Arriba'], [' ', 'g-pega', 'Golpe'], R],
};
/** Qué botón se ilumina con cada cosa que el juego quiere enseñar. */
const SHOW: Record<string, string> = { l: 'lr', r: 'lr', u: 'u', d: 'd', hold: ' ', let: ' ', twist: 'u', shoot: 'lu r', tap: ' ', hookL: 'l', hookR: 'r', upper: 'u', dodge: 'lr' };
export function Keys({ kind, hint, press, held }: { kind: GameId; hint: string; press: (k: string) => void; /** en el trampolín, ya está girando */ held: () => boolean }) {
  const [on, set] = useState(false), at = useRef(0), lit = SHOW[hint] || ''; useEffect(() => { if (kind !== 'salta') return; const t = setInterval(() => set(held()), 80); return () => clearInterval(t); }, [kind]);
  return <div class={cx('ar-k', 'k-' + kind)} role="group" aria-label="Botones del juego">{KEYS[kind].map(([k, i, t]) => { const [n, x] = kind === 'salta' && k === ' ' && on ? ['down', 'Estirar'] : [i, t]; return <button type="button" key={k} class={cx(lit.includes(k) && 'lit')} aria-label={x} onPointerDown={e => { /* al apoyar y no al soltar, y sin que el juego lo tome como un gesto */ e.stopPropagation(); at.current = e.timeStamp; buzz('key'); press(k); }} onPointerUp={e => { /* aunque el dedo se quede un rato encima, es una sola vez */ e.stopPropagation(); at.current = e.timeStamp; }} onClick={e => { /* con lector de pantalla o teclado llega sin el dedo antes */ if (e.timeStamp - at.current > 900) press(k); }}><Icon n={n} s={26} w={2.6} /><b>{x}</b></button>; })}</div>;
}
