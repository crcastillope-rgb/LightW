# Juegos del descanso

Claude lee este archivo solo cuando trabaja en esta carpeta. Las reglas generales están en el `CLAUDE.md` de la raíz.

## Cómo se arma un juego
- Las reglas van en un `*-sim.ts` sin three.js, para probarlas solas y rápido: `salta-sim.ts`, `penal-sim.ts` y `quemada-sim.ts`. Las de la persecución de Corre están en `caza.ts`.
- El dibujo va en su clase (`corre.ts`, `pega.ts`, `salta.ts`, `penal.ts`, `quemada.ts`). Los movimientos están en `moves.ts` y `gestos.ts`, y el cuerpo en `rig.ts`, `wear.ts` (ropa y guata), `props.ts` (cabeza y espalda), `tia.ts` y `rivales.ts`.
- `src/games/rest.tsx` lleva el tiempo y las pantallas, y `arena.tsx` conecta los dedos con el 3D.
- El juego está montado mientras se juega o se elige (`on` en `rest.tsx`) y se cierra a los 10 segundos, para dejarle la memoria gráfica al ejercicio. Las partidas se prueban en tiempo real y hasta el final: saltarse un tramo del reloj ya escondió una pantalla vacía.
- Si el teléfono corta el 3D casi siempre lo devuelve solo. Lo que vive en la memoria gráfica (la luz de `Stage.ambient`) se arma de nuevo; si no vuelve, `arena.tsx` pide otro juego con `again`.

## Los dedos
- Cada dedo se sigue por separado, con su número. Mucha gente juega con los dos pulgares apoyados: uno que descansa no puede estorbar al otro.
- Corre y Quemadas usan `Swipes` (`src/games/dedos.ts`): un gesto es una jugada, por largo que sea. Doblar o devolverse sin levantar el dedo cuenta como otra.
- **Lo que llega un poco antes también cuenta.** Se guarda unas décimas y sale apenas se puede: apretar en la lona, dibujar el tiro siguiente, lanzar mientras te repones. En Pega manda cuándo tocó el dedo, no cuándo terminó el gesto.
- Abajo no va nada que se toque: ahí descansan los pulgares. Tocar «Ya voy» sin querer termina el descanso.
- Se prueba con dedos de verdad (`fingers` en `tests/util.mjs`). El mouse no sirve: nunca desliza largo ni apoya dos a la vez.
- `key` tiene que alcanzar para jugar entero: la usan el teclado y «Jugar con botones».

## Para sumar uno
1. Escribe las reglas en un `*-sim.ts` y su clase con la misma forma que las demás: `auto`, `left`, `span`, `level`, `teach`, `best`, `reset`, `step`, `draw`, `stats`, `key` y `dispose`.
2. Súmalo a `GAME_IDS` (`core/types.ts`), a `entry.ts` y, en `src/games/`, a `lista.ts`, `retos.ts` y `reactions.ts`.
3. Su récord va al final del código del ranking (`packCard`), para que los enlaces de antes se sigan leyendo.
4. Agrega a `tests/descanso.test.ts` una prueba que lo juegue muchas veces: siempre tiene que haber salida, jugar mejor tiene que rendir más y nada puede quedar a medias al terminar el descanso.

## Que se vea bien
- Las poses se mezclan al vuelo. `Poser.dt` le pone tope al giro de codos, manos y rodillas para que no se den vuelta de un cuadro a otro, y `Body.ease` funde un gesto con el siguiente.
- Sale un mensaje a la vez (`usePops`): dos encima no se leen.
- La cámara, los obstáculos y los premios nunca saltan ni desaparecen de golpe: se mueven, crecen o se hunden.
- Cambiar la resolución borra el lienzo. `Stage` lo hace justo antes de dibujar, y recuerda la calidad que aguanta el teléfono para el juego que sigue.
- `dt` puede llegar más chico (Accesibilidad, ritmo) y `left` viene en segundos del juego, no del reloj.
- Para mirar una partida cuadro a cuadro: `node tools/arena/mesa.mjs guion.js salida.jpg`. Para mirar un gesto: `node tools/render/juego.mjs guion.js salida.jpg`.
