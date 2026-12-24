# LightW

App web instalable (PWA) para anotar entrenamientos de gimnasio. La hizo su dueño para reemplazar Hevy. Funciona sin internet y guarda todo en el teléfono. Lo único que usa un servidor es la comunidad, que es opcional (`servidor/LEEME.md`).

App publicada: https://crcastillope-rgb.github.io/LightW/ (GitHub Pages publica la raíz de `main`).

## Cómo hablarle al dueño
- En español simple. No es programador: di qué cambió, cómo verlo en el teléfono y qué quedó pendiente, en pocas líneas y sin jerga.
- Los textos de la app van en español de Chile, cortos y claros.

## Dónde está cada cosa
| Ruta | Qué es |
|---|---|
| `src/core/` | Cálculos sin pantalla: tipos (`types.ts`), récords y volumen (`stats.ts`), entrenador (`coach.ts`), nota (`grade.ts`), importar (`importers.ts`), limpieza, respaldos y paso de la versión 1 (`migrate.ts`), planes (`programs.ts`) |
| `src/data/` | `persist.ts` (IndexedDB en el teléfono, cuenta de Claude en el artefacto), `store.ts` (estado con señales, guardado, copias, deshacer), `session.ts` (entreno en curso) |
| `src/ui/` | Piezas: `nav.tsx` (pestañas, páginas, hojas y botón atrás), `motion.ts` (resortes y transiciones), `kit.tsx`, `keypad.tsx`, `sets.tsx`, `charts.tsx`, `bodymap.tsx`, `pic.tsx` (fotos y visor 3D), `device.ts` (descanso, avisos, instalar, archivos) |
| `src/screens/` | Hoy, Rutinas, Entrenar (`logger`), Progreso, Ejercicios, Resumen, Compartir, Ajustes |
| `src/engine/` | Maniquí 3D: `library.js` (66 ejercicios: textos, músculos y coreografía), `pose.ts`, `placement.ts` (agarre, pies y cámara de cada uno), `figure.ts` (three.js) |
| `src/styles.css` | Todo el diseño. Los colores y medidas están en `:root` |
| `public/` | Maniquí, letra e imágenes. `web/`: página, service worker, manifest e íconos |
| `tools/` | `render/` (fotos del maniquí), `body/` (cómo se hizo el cuerpo), `mkicons.py` |
| Raíz: `index.html`, `sw.js`, `manifest.webmanifest`, íconos y `app/` | **Lo genera `npm run build`. No lo edites a mano** |

## Cómo trabajar
1. `npm install` la primera vez.
2. Cambia `src/` (o `web/`). `npm run check` revisa los tipos.
3. Si el cambio se nota en la app, sube `version` en `package.json` (2.0.0 → 2.0.1 si es un arreglo, 2.1.0 si es algo nuevo). El caché del teléfono lleva ese número: sin subirlo, el teléfono no se entera.
4. `npm run build` y `npm test` (unos 4 minutos). Las pruebas usan datos inventados, celulares simulados y una base de datos que vive solo en la prueba.
5. Si tocaste el 3D: `npm run hoja` (o `npm run hoja -- squat bench`) y mira `tmp-build/hoja.jpg`. Si cambió cómo se ve un ejercicio, `npm run fotos` rehace las imágenes de la app; para unos pocos: `node tools/render/shots.mjs ex id…` y `python3 tools/render/assets.py tmp-build/shots --solo`.
6. Commit en español que diga qué cambió para el usuario, con los archivos generados incluidos. Los cambios grandes van en una rama con pull request.

## Reglas que no se rompen
- **Datos del usuario.** Viven en IndexedDB `lightw` (`routines`, `customs`, `workouts`, `kv`, `snaps`); el entreno en curso se copia además en localStorage `lightw.live`. El dueño tiene más de cien entrenos: cualquier cambio de formato necesita una migración en `migrate.ts` con su prueba. Todo lo que se lee pasa por `toData`, que limpia y nunca lanza. Los datos de la versión 1 (localStorage `mis-rutinas.v1.*`, respaldos con `app:'mis-rutinas'`) se siguen leyendo y no se borran.
- **Todo borrado se puede deshacer.** Las funciones `remove…` devuelven cómo volver atrás: ofrece «Deshacer» en el aviso.
- **Botón atrás.** Páginas y hojas se abren con `openPage` / `openSheet` y se cierran con `close`; nunca toques `history` por fuera de `nav.tsx`.
- **Actualizaciones.** El caché se llama `lightw-<versión>`. La app avisa y el dueño decide cuándo; no fuerces recargas.
- **Privacidad.** El repo es público. Nunca subas exportaciones de Hevy, respaldos, capturas con datos reales ni nada personal. Para probar usa `tests/datos-ejemplo.csv`.
- **Derechos de autor.** No copies imágenes, videos ni textos de Hevy, MuscleWiki, Muscle & Motion ni ExRx. El botón de video solo abre una búsqueda en YouTube. ExRx prohíbe herramientas automáticas: no lo visites. El maniquí es CC BY-SA: mantén el crédito (`CREDITOS.md` y Ajustes → Créditos).
- **Todo menos la comunidad funciona sin servidor.** La app no pide nada a otros sitios (la letra y three.js van incluidos). Sin `servidor/publico.json` la pestaña Comunidad no existe. Crear o cambiar algo en la cuenta de Supabase del dueño, o sumar otro servicio, necesita su visto bueno.
- **Lo que no se publica no sale del teléfono.** Ni entrenos, ni fotos, ni peso corporal. Publicar es siempre un toque de la persona, y ve antes lo que va a salir.
- **Información de salud.** Cada dato de `core/espalda.ts` tiene una fuente: si cambias uno, vuelve a leerla. La app no diagnostica ni promete corregir nada. Las señales de urgencia van primero y no se acortan.

## Diseño
- **Lo que se toca tiene canto; lo que informa es plano.** Botones, celdas y chips llevan borde grueso abajo (`--e`, `--be`) y se hunden al presionar. No pongas bordes ni sombras a cosas que no se tocan.
- **Cada color dice algo.** Coral `#ff5364`: lo que hay que hacer y el músculo principal. Violeta: descanso y apoyo. Dorado `#ffc555`: solo récords y objetivos cumplidos. Blanco papel: lo ya hecho (las series marcadas se ven «impresas»). El degradado coral-violeta va solo en el cartel principal.
- **El peso se ve en la letra.** `heft()` engorda y ensancha la cifra según qué tan cerca está de tu máximo. Archivo es una letra variable: usa `font-weight` y `font-stretch`, no otra familia.
- El movimiento responde a un toque y muestra de dónde sale cada cosa (tarjeta → página, foto que crece, cifras que ruedan). Nada se anima porque sí. Todo pasa por `motion.ts`, que respeta «Menos movimiento».
- Textos: frases normales, sin mayúsculas sostenidas, sin puntos medios entre datos, sin flechas en los botones. Los errores dicen qué pasó y qué hacer.
- Pensado para una mano en 360 a 430 px de ancho. Lo importante queda abajo, al alcance del pulgar.
- El maniquí no tiene cara.

## Lo que llegó con la versión 3
- `src/games/` y `src/arena/`: juegos del descanso. `games/rest.tsx` lleva el tiempo; `arena/` es el 3D de Corre y Pega; `ritmo.tsx` usa el visor de siempre.
- `src/share/`: imágenes para compartir, con sus datos (`cards.ts`), su dibujo (`draw.ts`) y las plantillas (`templates.ts`).
- `src/social/` y `servidor/`: la comunidad. `supa.ts` habla con el servidor de verdad y `demo.ts` es una muestra con gente inventada. Lee `servidor/LEEME.md` antes de tocarla.
- `src/engine/mobility.js`: siete ejercicios de movilidad (hay 73 en total). Los que no caben en un dibujo de lado usan poses libres: `v:'x'`, con los campos de `engine/freepose.ts`. `tests/movilidad.test.ts` revisa que el cuerpo no flote ni atraviese el piso.
- `src/core/espalda.ts`: información de espalda y hombros, con sus fuentes. `goals.ts`: objetivos.
- `src/data/photos.ts`: fotos de los entrenos, que se guardan solo en el teléfono.
- `src/styles.css` ahora junta varias hojas: `base.css` (colores y medidas en `:root`), `games/games.css`, `compartir.css`, `comunidad.css` y `espalda.css`.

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
