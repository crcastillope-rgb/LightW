# LightW

App web instalable (PWA) para anotar entrenamientos de gimnasio. La hizo su dueño para reemplazar Hevy. Funciona sin internet y guarda todo en el teléfono. Lo único que usa un servidor es el muro de la comunidad, que es opcional (`servidor/LEEME.md`); el ranking con amigos funciona con enlaces.

App publicada: https://crcastillope-rgb.github.io/LightW/ (GitHub Pages publica la raíz de `main`).

## Cómo hablarle al dueño
- En español simple. No es programador: di qué cambió, cómo verlo en el teléfono y qué quedó pendiente, en pocas líneas y sin jerga.
- Los textos de la app van en español de Chile, cortos y claros.

## Dónde está cada cosa
| Ruta | Qué es |
|---|---|
| `src/core/` | Cálculos sin pantalla: tipos (`types.ts`), kilos y libras (`units.ts`), puntos, misiones, premios y ranking (`motiva.ts`), skins (`skins.ts`), récords y volumen (`stats.ts`), entrenador (`coach.ts`), agua (`agua.ts`), nota (`grade.ts`), importar (`importers.ts`), limpieza, respaldos y paso de la versión 1 (`migrate.ts`), planes (`programs.ts`) |
| `src/data/` | `persist.ts` (IndexedDB en el teléfono, cuenta de Claude en el artefacto), `store.ts` (estado con señales, guardado, copias, deshacer), `session.ts` (entreno en curso), `persona.ts` (personaje, semana y ranking), `agua.ts` (lo que tomas, metas y avisos) |
| `src/ui/` | Piezas: `nav.tsx` (pestañas, páginas, hojas y botón atrás), `motion.ts` (resortes y transiciones), `kit.tsx`, `keypad.tsx`, `sets.tsx`, `charts.tsx`, `bodymap.tsx`, `pic.tsx` (fotos y visor 3D), `device.ts` (descanso, avisos, instalar, archivos) |
| `src/screens/` | Hoy, Rutinas, Entrenar (`logger`), Progreso, Ejercicios, Resumen, Compartir, Ajustes, vestidor (`skins`), antes y después (`duo`), semana y ranking (`liga`), agua (`agua`) |
| `src/engine/` | Maniquí 3D: `library.js`, `more.js` y `mobility.js` (151 ejercicios: textos, músculos y tiempos), `rigs/` (el movimiento de cada uno), `solve.ts` (articulaciones, agarres y equilibrio en números), `gear.ts` (barras, discos y máquinas), `poser.ts` (de los números a los huesos), `figure.ts` (el visor con three.js) |
| `src/games/` | El descanso con juego: `rest.tsx` lleva el tiempo y las pantallas, `arena.tsx` conecta los dedos con el 3D, `lista.ts` (nombres e instrucciones), `retos.ts`, `reactions.ts` (qué suena y qué se lee en cada evento), `sfx.ts` (sonidos hechos por código) |
| `src/arena/` | Los juegos en 3D. Reglas sin dibujo, que se prueban solas: `salta-sim.ts`, `penal-sim.ts`, `quemada-sim.ts`, y las de la persecución en `caza.ts`. Dibujo: `corre.ts`, `pega.ts`, `salta.ts`, `penal.ts`, `quemada.ts`. Movimientos: `moves.ts` y `gestos.ts`. Cuerpo: `rig.ts`, `wear.ts` (ropa y guata), `props.ts` (lo que va en la cabeza y la espalda), `tia.ts`, `rivales.ts`. `taller.ts` (vestidor y podio) |
| `src/styles.css` | Todo el diseño. Los colores y medidas están en `:root` |
| `public/` | Maniquí, letra e imágenes. `web/`: página, service worker, manifest e íconos |
| `tools/` | `render/` (fotos del maniquí, láminas de revisión y miniaturas de las skins), `arena/` (fotos de una partida, cuadro a cuadro), `body/` (cómo se hizo el cuerpo), `mkicons.py` |
| Raíz: `index.html`, `sw.js`, `manifest.webmanifest`, íconos y `app/` | **Lo genera `npm run build`. No lo edites a mano** |

## Cómo trabajar
1. `npm install` la primera vez.
2. Cambia `src/` (o `web/`). `npm run check` revisa los tipos.
3. Si el cambio se nota en la app, sube `version` en `package.json` (2.0.0 → 2.0.1 si es un arreglo, 2.1.0 si es algo nuevo). El caché del teléfono lleva ese número: sin subirlo, el teléfono no se entera.
4. `npm run build` y `npm test` (unos 6 minutos). Las pruebas usan datos inventados, celulares simulados y una base de datos que vive solo en la prueba.
5. Si tocaste el 3D: `npm run hoja` (o `npm run hoja -- squat bench`) y mira `tmp-build/hoja.jpg`. Si cambió cómo se ve un ejercicio, `npm run fotos` rehace las imágenes de la app; para unos pocos: `node tools/render/shots.mjs ex id…` y `python3 tools/render/assets.py tmp-build/shots --solo`. `node tools/render/revisa.mjs` saca varios momentos de cada movimiento, para buscar cortes raros. Si cambias una pieza de las skins, `node tools/render/skins.mjs` rehace sus miniaturas.
6. Commit en español que diga qué cambió para el usuario, con los archivos generados incluidos. Los cambios grandes van en una rama con pull request.

## Reglas que no se rompen
- **Datos del usuario.** Viven en IndexedDB `lightw` (`routines`, `customs`, `workouts`, `kv`, `snaps`); el entreno en curso se copia además en localStorage `lightw.live`. El dueño tiene más de cien entrenos: cualquier cambio de formato necesita una migración en `migrate.ts` con su prueba. Todo lo que se lee pasa por `toData`, que limpia y nunca lanza. Los datos de la versión 1 (localStorage `mis-rutinas.v1.*`, respaldos con `app:'mis-rutinas'`) se siguen leyendo y no se borran.
- **Todo borrado se puede deshacer.** Las funciones `remove…` devuelven cómo volver atrás: ofrece «Deshacer» en el aviso.
- **Botón atrás.** Páginas y hojas se abren con `openPage` / `openSheet` y se cierran con `close`; nunca toques `history` por fuera de `nav.tsx`.
- **Actualizaciones.** El caché se llama `lightw-<versión>`. La app avisa y el dueño decide cuándo; no fuerces recargas.
- **Privacidad.** El repo es público. Nunca subas exportaciones de Hevy, respaldos, capturas con datos reales ni nada personal. Para probar usa `tests/datos-ejemplo.csv`.
- **Derechos de autor.** No copies imágenes, videos ni textos de Hevy, MuscleWiki, Muscle & Motion ni ExRx. El botón de video solo abre una búsqueda en YouTube. ExRx prohíbe herramientas automáticas: no lo visites. El maniquí es CC BY-SA: mantén el crédito (`CREDITOS.md` y Ajustes → Créditos).
- **Todo menos la comunidad funciona sin servidor.** La app no pide nada a otros sitios (la letra y three.js van incluidos). Sin `servidor/publico.json` no hay muro ni cuentas: la pestaña se llama «Ranking» y los amigos se suman con un enlace. Crear o cambiar algo en la cuenta de Supabase del dueño, o sumar otro servicio, necesita su visto bueno.
- **Lo que no se publica no sale del teléfono.** Ni entrenos, ni fotos, ni peso corporal. El enlace del ranking lleva solo nombre, puntos, de dónde salen y la skin (`packCard`): no le agregues pesos ni medidas. Publicar es siempre un toque de la persona, y ve antes lo que va a salir.
- **Información de salud.** Cada dato de `core/espalda.ts` y `core/cuello.ts` tiene una fuente: si cambias uno, vuelve a leerla. La app no diagnostica ni promete corregir nada. Las señales de urgencia van primero y no se acortan.

## Diseño
- **Lo que se toca tiene canto; lo que informa es plano.** Botones, celdas y chips llevan borde grueso abajo (`--e`, `--be`) y se hunden al presionar. No pongas bordes ni sombras a cosas que no se tocan.
- **Cada color dice algo.** Coral `#ff5364`: lo que hay que hacer y el músculo principal. Violeta: descanso y apoyo. Dorado `#ffc555`: solo récords y objetivos cumplidos. Blanco papel: lo ya hecho (las series marcadas se ven «impresas»). El degradado coral-violeta va solo en el cartel principal.
- **El peso se ve en la letra.** `heft()` engorda y ensancha la cifra según qué tan cerca está de tu máximo. Archivo es una letra variable: usa `font-weight` y `font-stretch`, no otra familia.
- El movimiento responde a un toque y muestra de dónde sale cada cosa (tarjeta → página, foto que crece, cifras que ruedan). Nada se anima porque sí. Todo pasa por `motion.ts`, que respeta «Menos movimiento».
- Textos: frases normales, sin mayúsculas sostenidas, sin puntos medios entre datos, sin flechas en los botones. Los errores dicen qué pasó y qué hacer.
- Pensado para una mano en 360 a 430 px de ancho. Lo importante queda abajo, al alcance del pulgar.
- El maniquí no tiene cara.

## Lo que llegó con la versión 3
- Los juegos del descanso. El descanso manda: duran lo que queda, no hay «perdiste» y a los 10 segundos preparan la serie que sigue.
- `src/share/`: imágenes para compartir, con sus datos (`cards.ts`), su dibujo (`draw.ts`) y las plantillas (`templates.ts`).
- `src/social/` y `servidor/`: la comunidad. `supa.ts` habla con el servidor de verdad y `demo.ts` es una muestra con gente inventada. Lee `servidor/LEEME.md` antes de tocarla.
- `src/engine/mobility.js`: siete ejercicios de movilidad y postura, con sus dosis y cuidados.
- `src/core/espalda.ts`: información de espalda y hombros, con sus fuentes. `goals.ts`: objetivos.
- `src/data/photos.ts`: fotos de los entrenos, que se guardan solo en el teléfono.
- `src/styles.css` ahora junta varias hojas: `base.css` (colores y medidas en `:root`), `games/games.css`, `compartir.css`, `comunidad.css`, `espalda.css`, `skins.css` y `agua.css`.

## Lo que llegó con la versión 4
- **Los movimientos se calculan, no se dibujan.** Cada ejercicio tiene en `engine/rigs/` una función que entrega la pose y los fierros para cada momento. `tests/fisica.test.ts` los revisa todos: pies y apoyos que no se mueven, articulaciones dentro de su rango, peso del cuerpo sobre el apoyo, manos en el agarre, discos que no atraviesan a nadie y nada de saltos entre un cuadro y otro. `tests/juegos.test.ts` hace lo mismo con la carrera, el salto, la barrida y el tropiezo. Si agregas o cambias un movimiento, tiene que pasar esas pruebas y después míralo.
- **Motivar sin castigar** (`core/motiva.ts`). Los puntos salen de la meta propia y pasarse no suma; faltar no quita nada; los premios se eligen entre tres a la vista, sin sorteos; nada se compra. Todo se calcula desde los entrenos guardados: no guardes contadores aparte. No premies entrenar de más, comer menos ni bajar de peso.
- **Skins** (`core/skins.ts`). Solo diseños propios: ni marcas, ni equipos, ni personajes. Las listas de piezas y colores crecen por el final, porque el código `LW-…` guarda la posición. La guata de Corre es una consecuencia del choque, sin textos que se burlen.
- **Kilos y libras** (`core/units.ts`). Se guarda siempre en kilos. Para mostrar o escribir un peso usa las ayudas de `data/store.ts` (`kgText`, `volText`, `unit`), nunca «kg» escrito a mano.
- **Antes y después** (`screens/duo.tsx`). Fotos en `pre` y `post` del entreno, guardadas solo en el teléfono. No se publican solas: la persona elige cuál. El nombre es propio; no uses el de otra app.

## Lo que llegó con la versión 4.1
- **77 ejercicios más** (`engine/more.js`), con su movimiento en el archivo de su grupo dentro de `engine/rigs/`. Para sumar otro: escribe la función en `rigs/`, agrega textos y músculos en `more.js`, míralo con `node tools/render/revisa.mjs salida.jpg id`, revisa los números con `node tools/render/fisica.mjs id` y saca su foto (`shots.mjs ex id` y `assets.py … --solo`).
- Un nombre o alias vale para un solo ejercicio: si le das casa propia a uno que estaba como alias de otro, sácalo del otro. Hay una prueba que avisa los repetidos.
- **Cuello** es zona y grupo nuevos. Se pintó en la textura del maniquí con `tools/body/neck.py`. No se suma a las listas de «te falta trabajar»: es optativo y hay gente que no debe hacerlo. Los pesos suben de a 1,25 kg.
- `screens/cuello.tsx` y `core/cuello.ts`: cuándo no entrenarlo, cómo partir y qué se sabe.
- **Juntar ejercicios** (`core/join.ts`, `screens/juntar.tsx`). Si alguien creó o importó un ejercicio que ahora viene en la biblioteca (`twinOf`: se llama igual y se anota parecido), se ve con su movimiento y se ofrece juntarlo. Nunca se junta solo: la persona elige, se guarda una copia antes y se puede deshacer.
- Piezas nuevas en `gear.ts`: `kb` (pesa rusa). Reutilizables: `smith`, `pressArm`, `cup`, `rack` y `reclined` (pecho), `prop` y `hang` (espalda), `chair` y `sit` (hombros), `sled` (piernas), `knees` y `temples` (core), `walking` (cardio).

## Lo que llegó con la versión 4.2
- **Agua** (`core/agua.ts`, `data/agua.ts`, `screens/agua.tsx`). Un solo contador para toda la app: lo de Hoy y lo de Comida son el mismo número (`linkWater`). Se guarda en `kv/water`, por día. Reglas: tomar de más no da premios ni rachas; los avisos se callan al cumplir la meta; pasar de 1,4 L en una hora se advierte antes de anotar; y quien tiene una enfermedad del riñón o del corazón le pregunta la meta a su médico. Cada dato de la guía tiene su fuente al lado: si cambias uno, vuelve a leerla.
- **Avisos de agua.** Con la app abierta es un mensaje; recién minimizada, una notificación con «Ya lo tomé», que anota el vaso desde `web/sw.js` sin abrir la app. Con la app cerrada una web no puede avisar: para eso está el archivo de calendario. No prometas otra cosa.
- **Trampolín, Penales y Quemadas** reemplazan a Ritmo. Lo que alguien ya había jugado de Ritmo se conserva (`AnyGame`), pero no se muestra. Para agregar un juego: reglas en un `*-sim.ts` sin three.js, dibujo en su clase con la misma forma que las demás (`auto`, `left`, `span`, `level`, `teach`, `best`, `reset`, `step`, `draw`, `stats`, `key`, `dispose`), y sumarlo a `GAME_IDS`, `lista.ts`, `retos.ts`, `reactions.ts` y `entry.ts`. Los récords nuevos van al final del código del ranking.
- **Corre: la tía** (`tia.ts`, `caza.ts`). Es una tía cariñosa que quiere dar un beso: la gracia es que no se le puede arrancar. No te burles de su cuerpo ni la hagas de otra edad.
- **Continuidad.** En los juegos las poses se mezclan al vuelo; `Poser.dt` le pone tope al giro de codos, manos y rodillas para que no se den vuelta de un cuadro a otro, y `Body.ease` funde un gesto con el siguiente. Para mirar una partida: `node tools/arena/mesa.mjs guion.js salida.jpg`.
- `tests/descanso.test.ts` juega miles de veces cada juego: que siempre haya salida, que variar o apuntar mejor rinda más y que nada termine a medias. `tests/agua.test.ts` y `tests/agua.test.mjs` revisan el agua.

## Comida (versión 3.1)
- `src/screens/food.tsx` conecta el registro de ingesta con LightW: tarjeta en Hoy, página «Comida» y respaldo. Todo lo propio de LightW va ahí.
- `src/food/ingesta.js` y `ingesta.d.ts` se construyen en otro proyecto. **No se editan aquí**: se reemplazan enteros cuando sale una versión nueva. Lo que haya que ajustar se hace desde el puente (opciones `colores` y `css`).
- El registro vive en su propio *shadow root*: los estilos de LightW no le llegan. Los colores se le pasan en `COLORS`.
- El tipo de día sale del entreno hecho o de la rutina que toca, y la fuerza sale de las marcas. Peso y cintura se guardan solo en las medidas de LightW.
- Las comidas quedan en localStorage `registro-ingesta-v2`. No entran en las copias automáticas; sí en «Guardar un respaldo» (campo `ingesta`). «Borrar todos mis datos» no las borra: eso se hace en Comida, Plan.

## Código
- TypeScript estricto + Preact con señales. Estilo compacto (líneas largas): respétalo y no reformatees archivos completos.
- Preact 11: los números en `style` necesitan unidad (`px`).
- `npm run build -- carpeta --artefacto` arma la versión para publicar en Claude (sin service worker).
