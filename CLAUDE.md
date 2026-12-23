# LightW

App web instalable (PWA) para anotar entrenamientos de gimnasio. La hizo su dueño para reemplazar Hevy. Funciona sin internet y guarda todo en el teléfono. No hay servidor ni cuentas.

App publicada: https://crcastillope-rgb.github.io/LightW/ (GitHub Pages publica la raíz de `main`).

## Cómo hablarle al dueño
- En español simple. No es programador: di qué cambió, cómo verlo en el teléfono y qué quedó pendiente, en pocas líneas y sin jerga.
- Los textos de la app van en español de Chile, cortos y claros.

## Archivos que no se editan a mano
La raíz (`index.html`, `sw.js`, `manifest.webmanifest`, los íconos y `app/`) la arma `npm run build` con lo que hay en `src/`, `web/` y `public/`. La página, el service worker, el manifest y los íconos se cambian en `web/`.

## Cómo trabajar
1. `npm install` la primera vez.
2. Cambia `src/` (o `web/`). `npm run check` revisa los tipos.
3. Si el cambio se nota en la app, sube `version` en `package.json` (2.0.0 → 2.0.1 si es un arreglo, 2.1.0 si es algo nuevo). El caché del teléfono lleva ese número: sin subirlo, el teléfono no se entera.
4. `npm run build` y `npm test`. Las pruebas usan datos inventados y un celular simulado.
5. Si tocaste el 3D: `npm run hoja` (o `npm run hoja -- squat bench`) y mira `tmp-build/hoja.jpg`. Si cambió cómo se ve un ejercicio, `npm run fotos` rehace las imágenes de la app.
6. Commit en español que diga qué cambió para el usuario, con los archivos generados incluidos. Los cambios grandes van en una rama con pull request.

## Reglas que no se rompen
- **Datos del usuario.** Viven en IndexedDB `lightw` (`routines`, `customs`, `workouts`, `kv`, `snaps`) y, en la versión para Claude, en la cuenta de Claude (`persist.ts`); el entreno en curso se copia además en localStorage `lightw.live`. El dueño tiene más de cien entrenos: cualquier cambio de formato necesita una migración en `migrate.ts` con su prueba. Todo lo que se lee pasa por `toData`, que limpia y nunca lanza. Los datos de la versión 1 (localStorage `mis-rutinas.v1.*`, respaldos con `app:'mis-rutinas'`) se siguen leyendo y no se borran.
- **Todo borrado se puede deshacer.** Las funciones `remove…` devuelven cómo volver atrás: ofrece «Deshacer» en el aviso.
- **Botón atrás.** Páginas y hojas se abren con `openPage` / `openSheet` y se cierran con `close`; nunca toques `history` por fuera de `nav.tsx` (salvo `app.tsx`, que limpia `?ir=` de la dirección al abrir).
- **Actualizaciones.** El caché se llama `lightw-<versión>`. La app avisa y el dueño decide cuándo; no fuerces recargas.
- **Privacidad.** El repo es público. Nunca subas exportaciones de Hevy, respaldos, capturas con datos reales ni nada personal. Para probar usa `tests/datos-ejemplo.csv`.
- **Derechos de autor.** No copies imágenes, videos ni textos de Hevy, MuscleWiki, Muscle & Motion ni ExRx. El botón de video solo abre una búsqueda en YouTube. ExRx prohíbe herramientas automáticas: no lo visites. El maniquí es CC BY-SA: mantén el crédito (`CREDITOS.md` y Ajustes → Créditos).
- **Sin servidor ni servicios externos.** La app no pide nada a otros sitios (la letra y three.js van incluidos). Si algo nuevo necesita uno, propón el plan y espera el visto bueno.

## Diseño
- **Lo que se toca tiene canto; lo que informa es plano.** Botones, celdas y chips llevan borde grueso abajo (`--e`, `--be`) y se hunden al presionar. No pongas bordes ni sombras a cosas que no se tocan.
- **Cada color dice algo.** Coral `#ff5364`: lo que hay que hacer y el músculo principal. Violeta: descanso y apoyo. Dorado `#ffc555`: solo récords. Blanco papel: lo ya hecho (las series marcadas se ven «impresas»). El degradado coral-violeta va solo en el cartel principal.
- **El peso se ve en la letra.** `heft()` engorda y ensancha la cifra según qué tan cerca está de tu máximo. Archivo es una letra variable: usa `font-weight` y `font-stretch`, no otra familia.
- El movimiento responde a un toque y muestra de dónde sale cada cosa (tarjeta → página, foto que crece, cifras que ruedan). Nada se anima porque sí. Todo pasa por `motion.ts`, que respeta «Menos movimiento».
- Textos: frases normales, sin mayúsculas sostenidas, sin puntos medios entre datos, sin flechas en los botones. Los errores dicen qué pasó y qué hacer.
- Pensado para una mano en 360 a 430 px de ancho. Lo importante queda abajo, al alcance del pulgar.
- El maniquí no tiene cara.

## Código
- TypeScript estricto + Preact con señales. Estilo compacto (líneas largas): respétalo y no reformatees archivos completos.
- Preact 11: los números en `style` necesitan unidad (`px`).
- `npm run build -- carpeta --artefacto` arma la versión para publicar en Claude (sin service worker).
