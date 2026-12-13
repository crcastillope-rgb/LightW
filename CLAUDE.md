# LightW

App web instalable (PWA) para anotar entrenamientos de gimnasio. La hizo su dueño para reemplazar Hevy. Funciona sin internet y guarda todo en el teléfono. No hay servidor ni cuentas.

App publicada: https://crcastillope-rgb.github.io/LightW/ (GitHub Pages publica la raíz de `main`).

## Cómo hablarle al dueño
- En español simple. No es programador: di qué cambió, cómo verlo en el teléfono y qué quedó pendiente, en pocas líneas y sin jerga.
- Los textos de la app van en español de Chile, cortos y claros.

## Dónde está cada cosa
| Ruta | Qué es |
|---|---|
| `src/index.src.html` | HTML y CSS (diseño). Los marcadores `/*RIG*/` y `/*APP*/` reciben los .js |
| `src/app.js` | La app: rutinas, registro de series, descanso con aviso, historial, progreso, importar de Hevy o Strong (.csv/.xlsx), respaldo, compartir |
| `src/rig.js` | Los 66 ejercicios (`EX`), sus animaciones 2D (`skAt`, `s0Of`, `tline`) y los músculos por rol (`ROLES3`) |
| `src/m3d.js` | Visor 3D (three.js r170): pasa la pose 2D a un maniquí 3D con barras, mancuernas, poleas y bancos |
| `src/three.module.min.js` | three.js r170. No se edita |
| `src/body.js` | El cuerpo 3D ya esculpido. Lo genera `body/`; no se edita a mano |
| `body/` | Cómo se esculpe el cuerpo: `spec.py` (formas y músculos), `sdf.c`, `mesh.py` |
| `tools/` | `fotos.js` + `hoja.html` (fotos del 3D), `galeria.html` (los 66 ejercicios para mirar), `mkicons.py` (íconos) |
| `test/` | `smoke.js` (prueba rápida), `datos-ejemplo.csv` (entrenos inventados) |
| Raíz | Lo que se publica. `index.html`, `sw.js`, `manifest.webmanifest` y las copias de `m3d.js`, `three.module.min.js` y `body.js` las genera `build.py`. **No las edites a mano** |

## Cómo trabajar
1. Cambia lo que haga falta en `src/` (o en `body/`).
2. Si el cambio se nota en la app, sube `VER` en `build.py` (1.5.0 → 1.5.1 si es un arreglo, 1.6.0 si es algo nuevo). El caché del teléfono lleva ese número: si no cambia, el teléfono no se entera de la actualización.
3. `python3 build.py`
4. `npm install` (la primera vez) y `npm test`. Debe terminar en «Todo bien».
5. Si tocaste el 3D o las poses: `npm run fotos` (o `node tools/fotos.js 0,0.4 squat bench`) y mira las imágenes de `test/out/`.
6. Commit en español que diga qué cambió para el usuario. Incluye los archivos generados de la raíz junto con `src/`.

## Reglas que no se rompen
- **Datos del usuario.** En la versión web viven en localStorage con claves `mis-rutinas.v1.*`; la principal es `mis-rutinas.v1.s` (`rt` rutinas, `ex` ejercicios propios, `wo` entrenos). No cambies claves ni formato sin una migración que conserve todo: el dueño tiene más de cien entrenos guardados. El respaldo (`lightw-respaldo-AAAA-MM-DD.json`, con `app:'mis-rutinas'`) debe seguir leyendo respaldos viejos. `app.js` también tiene un modo para artefacto de Claude (`DB`, grupos `prof`, `body`, `act`, `rt`, `ex`, `wm`): no lo rompas.
- **Actualizaciones.** El caché se llama `mis-rutinas-<versión>`. La app avisa que hay versión nueva y el usuario decide cuándo; no fuerces recargas.
- **Privacidad.** El repo es público. Nunca subas exportaciones de Hevy, respaldos, capturas con datos reales ni nada personal. Para probar usa `test/datos-ejemplo.csv`.
- **Derechos de autor.** No copies imágenes, videos ni textos de Hevy, MuscleWiki, Muscle & Motion ni ExRx. El botón de video solo abre una búsqueda en YouTube. ExRx prohíbe herramientas automáticas: no lo visites.
- **Sin servidor.** Si algo nuevo necesita uno (cuentas, red social), propón el plan y espera el visto bueno antes de agregar servicios o claves.
- **Cambios chicos.** El código es compacto (líneas largas, nombres cortos). Respeta ese estilo y no reformatees archivos completos.

## Diseño
- Oscuro con morado: fondo `#140d1b`, tarjetas `#251930` y `#34253f`, acento coral `#ff5a6a`, violeta `#a78bfa`, degradado `#ff5a6a → #8b5cf6`. Bordes claros (`#f3ecf8`) y sombras duras (`#050208`). Letra Space Grotesk. Las variables están en `:root` de `src/index.src.html`.
- Pensado para teléfono (390×844), botones grandes, que se use con una mano.
- Músculos en el 3D: principales coral `#ff5a6a`, los que ayudan rosa `#ffa0ab`, los que estabilizan violeta `#b39dff`. El maniquí no tiene cara.

## Modelo 3D
- Cada ejercicio de `EX` tiene su animación 2D. `skAt(A, fase)` da el esqueleto de lado (`skS`) o de frente (`skF`). `m3d.js` lo lleva a 3D con IK de rodillas y codos y una tabla `PLACE` por ejercicio (postura, agarre, barra, banco y cámara).
- La lista de músculos (`MUSCLES`) debe tener el mismo orden en `body/spec.py` y en `src/m3d.js`.
- Para regenerar el cuerpo (tarda segundos):
  `pip install -r body/requirements.txt && gcc -O3 -march=native -ffast-math -o body/sdf body/sdf.c -lm && python3 body/mesh.py && python3 build.py`
- Si el 3D falla, la ficha vuelve sola al dibujo 2D. Mantén esa salida.

## Pruebas
- `npm test` sirve la raíz, abre la app en un Chrome sin pantalla (usa `CHROME_PATH` si existe), importa `test/datos-ejemplo.csv`, recarga y abre fichas de ejercicios (3D o 2D, video, músculos). Falla si hay errores en la consola.
- Para mirar páginas a mano: `python3 -m http.server 8000` en la raíz y abre `/` o `/tools/galeria.html`.
