# LightW

App web instalable (PWA) para anotar entrenamientos de gimnasio. La hizo su dueño para reemplazar Hevy. Funciona sin internet y guarda todo en el teléfono. Usan internet solo dos cosas: los mapas de Rutas, que se bajan de servidores públicos, y el muro de la comunidad, que es opcional (`servidor/LEEME.md`). El ranking con amigos funciona con enlaces.

App publicada: https://crcastillope-rgb.github.io/LightW/ (GitHub Pages publica la raíz de `main`).

## Cómo hablarle al dueño
- En español simple. No es programador: di qué cambió, cómo verlo en el teléfono y qué quedó pendiente, en pocas líneas y sin jerga.
- Los textos de la app van en español de Chile, cortos y claros.

## Archivos que no se editan a mano
- La raíz (`index.html`, `sw.js`, `manifest.webmanifest`, los íconos y `app/`) la arma `npm run build` con lo que hay en `src/`, `web/` y `public/`. La página, el service worker, el manifest y los íconos se cambian en `web/`.
- `src/food/ingesta.js` y `ingesta.d.ts` se construyen en otro proyecto: se reemplazan enteros cuando sale una versión nueva. Lo que haya que ajustar se hace desde el puente, `src/screens/food.tsx` (opciones `colores` y `css`).

## Cómo trabajar
1. `npm install` la primera vez.
2. Cambia `src/` (o `web/`). `npm run check` revisa los tipos.
3. Si el cambio se nota en la app, sube `version` en `package.json` (2.0.0 → 2.0.1 si es un arreglo, 2.1.0 si es algo nuevo). El caché del teléfono lleva ese número: sin subirlo, el teléfono no se entera.
4. `npm run build` y `npm test` (unos 35 minutos). Las pruebas usan datos inventados, celulares simulados y una base de datos que vive solo en la prueba.
5. Si tocaste cómo se guardan los datos o el service worker, corre también las dos pruebas de actualización, que `npm test` se salta: `OLD=carpeta-1.5 PUB=carpeta-publicada node --test tests/pwa.test.mjs`. Las versiones anteriores se sacan del historial con `git archive`.
6. Si tocaste el 3D o un ejercicio, sigue `src/engine/CLAUDE.md`. Si tocaste un juego, sigue `src/arena/CLAUDE.md`.
7. Commit en español que diga qué cambió para el usuario, con los archivos generados incluidos. Los cambios grandes van en una rama con pull request.

Si algo nuevo necesita una regla, súmala aquí en su tema. Este archivo no lleva la lista de archivos ni las novedades de cada versión: eso se ve en el código y en el historial.

## Reglas que no se rompen
- **Datos del usuario.** Viven en IndexedDB `lightw` (`routines`, `customs`, `workouts`, `kv`, `snaps`) y, en la versión para Claude, en la cuenta de Claude (`persist.ts`); el entreno en curso se copia además en localStorage `lightw.live`. Las fotos van aparte, en IndexedDB `lightw-fotos`, y no entran en los respaldos ni en las copias. Las rutas completas van en `lightw-rutas` (el entreno lleva solo un resumen, `route`) y sí entran en «Guardar un respaldo», en el campo `rutas`. Los mapas van en `lightw-mapas` y se pueden volver a bajar. El dueño tiene más de cien entrenos: cualquier cambio de formato necesita una migración en `migrate.ts` con su prueba. Todo lo que se lee pasa por `toData`, que limpia y nunca lanza. Los datos de la versión 1 (localStorage `mis-rutinas.v1.*`, respaldos con `app:'mis-rutinas'`) se siguen leyendo y no se borran.
- **Todo borrado se puede deshacer.** Las funciones `remove…` devuelven cómo volver atrás: ofrece «Deshacer» en el aviso.
- **Botón atrás.** Páginas y hojas se abren con `openPage` / `openSheet` y se cierran con `close`; nunca toques `history` por fuera de `nav.tsx` (salvo `app.tsx`, que al abrir limpia de la dirección `?ir=`, `?invita=` y `?liga=`).
- **Actualizaciones.** El caché se llama `lightw-<versión>`. La app avisa y el dueño decide cuándo; no fuerces recargas.
- **Privacidad.** El repo es público. Nunca subas exportaciones de Hevy, respaldos, capturas con datos reales ni nada personal. Para probar usa `tests/datos-ejemplo.csv`.
- **Derechos de autor.** No copies imágenes, videos ni textos de Hevy, MuscleWiki, Muscle & Motion ni ExRx. El botón de video solo abre una búsqueda en YouTube. ExRx prohíbe herramientas automáticas: no lo visites. El maniquí es CC BY-SA: mantén el crédito (`CREDITOS.md` y Ajustes → Créditos).
- **Todo menos la comunidad funciona sin servidor.** La app no pide nada a otros sitios, salvo los cuadritos del mapa en Rutas (la letra, three.js y MapLibre van incluidos). Sin `servidor/publico.json` no hay muro ni cuentas: la pestaña se llama «Ranking» y los amigos se suman con un enlace. Crear o cambiar algo en la cuenta de Supabase del dueño, o sumar otro servicio, necesita su visto bueno. Antes de tocar `src/social/` o `servidor/`, lee `servidor/LEEME.md`.
- **Lo que no se publica no sale del teléfono.** Ni entrenos, ni fotos, ni peso corporal. El enlace del ranking lleva solo nombre, puntos, de dónde salen y la skin (`packCard`): no le agregues pesos ni medidas. Publicar es siempre un toque de la persona, y ve antes lo que va a salir.
- **Antes y después** (`screens/duo.tsx`). Fotos en `pre` y `post` del entreno, guardadas solo en el teléfono. No se publican solas: la persona elige cuál. El nombre es propio; no uses el de otra app.
- **Información de salud.** Cada dato de `core/espalda.ts` y `core/cuello.ts` tiene una fuente: si cambias uno, vuelve a leerla. La app no diagnostica ni promete corregir nada. Las señales de urgencia van primero y no se acortan. El cuello es optativo y hay gente que no debe hacerlo: no lo sumes a los avisos de «Falta trabajo de…», y sus pesos suben de a 1,25 kg.
- **Agua** (`core/agua.ts`). Hay un solo contador: lo de Hoy y lo de Comida son el mismo número. Tomar de más no da premios ni rachas, los avisos se callan al cumplir la meta y pasar de 1,4 L en una hora se advierte antes de anotar. Quien tiene una enfermedad del riñón o del corazón le pregunta la meta a su médico. Cada dato de la guía (`screens/agua.tsx`) tiene su fuente: si cambias uno, vuelve a leerla.
- **Avisos de agua.** Con la app abierta es un mensaje, que nunca reemplaza a uno que ofrece deshacer. Recién minimizada es una notificación con «Ya lo tomé», que anota el vaso desde `web/sw.js`. Con la app cerrada una web no puede avisar: para eso está el archivo de calendario. No prometas otra cosa.
- **La hora del entreno** (`core/hora.ts`). Al terminar se compara el reloj con la hora en que se marcó cada serie. Si calza, no se pregunta nada; si no, se propone una hora y la persona decide: nunca se cambia sola. Lo que ya revisó (`sure`) no se vuelve a preguntar. Un entreno que queda abierto pregunta al volver (`checkOpen` en `screens/logger.tsx`). Una web cerrada no puede avisar: no prometas otra cosa.
- **Kilos y libras** (`core/units.ts`). Se guarda siempre en kilos. Para mostrar o escribir un peso usa las ayudas de `data/store.ts` (`kgText`, `volText`, `unit`), nunca «kg» escrito a mano.
- **Juntar ejercicios** (`core/join.ts`). Si alguien creó o importó un ejercicio que ahora viene en la biblioteca (`twinOf`: se llama igual y se anota parecido), se ve con su movimiento y se ofrece juntarlo. Nunca se junta solo: la persona elige, se guarda una copia antes y se puede deshacer.

## Rutas
- **Las rutas no salen del teléfono.** A los servidores de mapas (`ruta/teselas.ts`) solo se les pide el cuadrito que se mira, y eso ya dice la zona: el permiso lo explica. No sumes estadísticas, ni guardes ubicaciones en `profile`, ni las pongas en el muro: `packWorkout` usa el nombre de la actividad, no el del lugar.
- **Al compartir** se borran 200 m en cada punta si la ruta es de correr (`veil`), porque suele partir de la casa. La persona lo cambia con un interruptor y ve la imagen antes de enviarla.
- **El GPS está separado** (`ruta/gps.ts`). El navegador solo mide con la app a la vista: por eso existe el modo bolsillo. En la APK mide un complemento nativo. El resto de la app usa `source()` y no sabe cuál es. No prometas que la app web mide con la pantalla apagada.
- **Las cuentas** (`ruta/calc.ts`) se prueban con recorridos inventados y ruido (`tests/ruta.test.ts`). Si cambias `TUNE`, revisa correr, senderismo lento y estar una hora parado: mejorar uno suele empeorar otro.
- **Un tramo sin medir se dice**: va en línea punteada y se avisa. Nunca se inventa el camino.
- **OpenFreeMap** permite bajar hasta 3.000 cuadritos y 50 MB por zona, de a cuatro a la vez y siempre pedido por una persona. `CAP` corta un poco antes: no lo subas ni bajes mapas por adelantado sin que alguien lo pida.
- **El crédito del mapa** (`MAP_BY`) va siempre a la vista y en las imágenes que muestran el mapa.
- **Emergencias**: los números de «Pedir ayuda» son de Chile y se revisaron en diciembre de 2026. Si los tocas, vuelve a revisarlos en una fuente oficial.
- **Dentro de Claude** no hay ubicación ni mapas: `canMeasure()` esconde lo que no sirve.
- **La APK** se arma con `apk/` (lee `apk/LEEME.md`). Lo que el visor de Android no trae (compartir, guardar, avisos, voz) pasa por `ui/apk.ts`. Si usas algo nuevo del navegador, revisa que exista en el visor o súmalo ahí.

## Diseño
- **Lo que se toca tiene canto; lo que informa es plano.** Botones, celdas y chips llevan borde grueso abajo (`--e`, `--be`) y se hunden al presionar. No pongas bordes ni sombras a cosas que no se tocan.
- **Cada color dice algo.** Coral `#ff5364`: lo que hay que hacer y el músculo principal. Violeta: descanso y apoyo. Dorado `#ffc555`: solo récords y objetivos cumplidos. Blanco papel: lo ya hecho (las series marcadas se ven «impresas»). El degradado coral-violeta va solo en el cartel principal.
- **Una sola escala** (`src/base.css`). Letra: solo `--t1` a `--t10`. Esquinas: `--r1` a `--r4`. Altos de lo que se toca: `--h1` a `--h3`. Los titulares con nombres de rutina o de ejercicio usan `<Title>`, que busca el tamaño más grande que cabe. No sumes otros tamaños: antes había 47 de letra y 38 de esquina, y se notaba.
- **Se mide en puntos.** En las hojas de estilo, `44u` son 44 puntos: 1 px en un teléfono de 384 de ancho, un poco menos en uno chico y un poco más en uno grande. `build.mjs` lo convierte en `calc(var(--u) * 44)`. Usa px solo para bordes y sombras. Los `Icon` también van en puntos.
- **Las cifras de una tabla van todas con la misma letra.** Antes engordaban según el peso y parecían de tamaños distintos. Archivo es una letra variable: usa `font-weight` y `font-stretch`, no otra familia.
- **Nada queda debajo de las barras del teléfono.** Deja libres `--st` arriba y `--sb` abajo. Lo que flota al pie lleva un fondo que tapa lo que pasa por detrás.
- El movimiento responde a un toque y muestra de dónde sale cada cosa (tarjeta → página, foto que crece, cifras que ruedan). Nada se anima porque sí. Todo pasa por `motion.ts`, que respeta «Menos movimiento».
- **Las pestañas se pasan con el dedo** (`ui/swipe.ts`). Lo que se mueve de lado por su cuenta (gráficos, filas de chips, deslizadores) lleva `data-nodrag` o se desplaza solo, y ahí el gesto no parte. Bajo unos `Segments`, el contenido va dentro de `<Slide>`.
- **Listas largas** en dos pasos (`List` en `screens/exercises.tsx`): primero lo que cabe en la pantalla y, terminado el movimiento, el resto.
- Textos: frases normales, sin mayúsculas sostenidas, sin puntos medios entre datos, sin flechas en los botones. Los errores dicen qué pasó y qué hacer.
- Pensado para una mano en 360 a 430 px de ancho, y sin romperse en 320. Lo importante queda abajo, al alcance del pulgar. `tests/medidas.test.mjs` recorre 41 pantallas en tres teléfonos y falla si algo queda cortado, encimado, fuera de la escala o difícil de tocar.
- El maniquí no tiene cara.
- **Tocar y que pase algo.** Todo lo que parece un botón responde al momento: si va a demorar, dice qué está haciendo, y si no hay nada que hacer, no se muestra. `medidas.test.mjs` falla si algo que se ve no se puede tocar. Abrir una página que ya está abierta más abajo vuelve a ella.
- Los colores y medidas están en `:root`, en `src/base.css`. `src/styles.css` solo junta las hojas.

## Accesibilidad
- Las opciones viven en `profile.access` (solo lo que cambió) y se aplican desde `ui/acceso.ts`. La página es `screens/acceso.tsx`.
- **Tamaño** cambia `--zoom`, que multiplica a `--u`: crecen letra, botones y recuadros juntos. Por eso las medidas van en puntos y no en px. Con «Muy grande» quedan 312 puntos a lo ancho: si una pantalla nueva no cabe ahí, arréglala en ella. `tests/acceso.test.mjs` recorre las 41.
- **Más contraste** cambia los colores de `:root` en `.hc`. Usa siempre las variables: un color escrito a mano no cambia.
- **Nada parpadea** más de tres veces por segundo, ni con «Menos movimiento», que deja las animaciones sin fin en una sola vuelta.
- Lo que queda tapado por otra página u hoja lleva `inert`, y todo botón sin texto lleva `aria-label`.
- Lo que cuesta en un juego (deslizar, dibujar, mantener apretado) tiene su botón en `games/botones.tsx`, que usa `key` de cada juego.

## Juegos, puntos y skins
- **Motivar sin castigar** (`core/motiva.ts`). Los puntos salen de la meta propia y pasarse no suma; faltar no quita nada; los premios se eligen entre tres a la vista, sin sorteos; nada se compra. Todo se calcula desde los entrenos guardados: no guardes contadores aparte. No premies entrenar de más, comer menos ni bajar de peso.
- **El descanso manda.** Los juegos duran lo que queda de descanso, no hay «perdiste» y a los 10 segundos preparan la serie que sigue.
- **La tía de Corre** es cariñosa: la gracia es que no se le puede arrancar. No te burles de su cuerpo ni la hagas de otra edad.
- **Ritmo** se sacó en la 4.2. Los récords que alguien tenga se conservan (`AnyGame`), pero no se muestran.
- **Skins** (`core/skins.ts`). Solo diseños propios: ni marcas, ni equipos, ni personajes. Las listas de piezas y colores crecen por el final, porque el código `LW-…` guarda la posición. Si cambias una pieza, `node tools/render/skins.mjs` rehace las miniaturas. La guata de Corre es una consecuencia del choque, sin textos que se burlen.
- Si cambias cómo se mueve el personaje (carrera, salto, barrida o tropiezo), tiene que pasar `tests/juegos.test.ts` y `tests/descanso.test.ts`, y después míralo.

## Comida
- `src/screens/food.tsx` conecta el registro de ingesta con LightW: tarjeta en Hoy, página «Comida» y respaldo. Todo lo propio de LightW va ahí.
- El registro vive en su propio *shadow root*: los estilos de LightW no le llegan. Los colores se le pasan en `COLORS`.
- El tipo de día sale del entreno hecho o de la rutina que toca, y la fuerza sale de las marcas. Peso y cintura se guardan solo en las medidas de LightW.
- Las comidas quedan en localStorage `registro-ingesta-v2`. No entran en las copias automáticas; sí en «Guardar un respaldo» (campo `ingesta`). «Borrar todos mis datos» no las borra: eso se hace en Comida, Plan.

## Código
- TypeScript estricto + Preact con señales. Estilo compacto (líneas largas): respétalo y no reformatees archivos completos.
- Preact 11: los números en `style` necesitan unidad (`px`).
- `npm run build -- carpeta --artefacto` arma la versión para publicar en Claude (sin service worker).
