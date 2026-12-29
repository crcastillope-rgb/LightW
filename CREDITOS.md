# Créditos y licencias

## Maniquí 3D
Los músculos y huesos vienen de **BodyParts3D**, © The Database Center for Life Science, con licencia [Creative Commons Atribución-CompartirIgual 2.1 Japón](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en). Archivos tomados de https://github.com/Kevin-Mattheus-Moerman/BodyParts3D.

Cambios hechos para LightW: se unieron en una sola superficie, se ajustó el volumen de cada músculo, se simplificó la malla, se agregó un esqueleto para moverlo y se modelaron una cabeza sin rostro, zapatillas y muñequeras.

Por esa licencia, el modelo y las imágenes que salen de él (`public/athlete*`, `public/img/` y sus copias en `app/`) se comparten con la misma: **CC BY-SA 2.1 JP**. Si los usas en otra parte, menciona a BodyParts3D y a LightW y mantén la licencia.

Las manos vienen de **MakeHuman / MPFB** (https://github.com/makehumancommunity/mpfb2), dominio público (CC0).

## Mapas
- **Calles, senderos y nombres:** © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), con licencia [ODbL](https://opendatacommons.org/licenses/odbl/). Usan el esquema de [OpenMapTiles](https://openmaptiles.org/) (© OpenMapTiles, CC BY 4.0) y los sirve [OpenFreeMap](https://openfreemap.org/), gratis y sin cuenta.
- **Relieve y foto satelital:** [Mapterhorn](https://mapterhorn.com/attribution). En Chile el relieve es Copernicus DEM GLO-30: © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, entregado bajo COPERNICUS por la Unión Europea y la ESA; todos los derechos reservados. Las fotos contienen datos Sentinel-2 de Copernicus modificados.
- **El dibujo** (colores, líneas e íconos) es propio de LightW: `src/ruta/estilo.ts`.

En la app, el crédito va siempre a la vista sobre el mapa y en las imágenes que lo muestran. No lo quites: es lo que piden esas licencias.

## Letra
**Archivo**, © 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo), licencia SIL Open Font License 1.1. El texto completo está en `app/fonts/OFL.txt`.

## Código abierto incluido
- **three.js**, © 2010-2024 three.js authors
- **Preact**, © 2015-present Jason Miller
- **@preact/signals**, © 2022-present Preact Team

Los tres usan la licencia MIT:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Los mapas usan además **MapLibre GL JS**, **maplibre-contour**, **@mapbox/vector-tile** y **pbf**, con licencia BSD de 3 cláusulas, y sus componentes. Los textos completos van con la app en `app/licencias-mapas.txt`, que se arma solo al construir.

La APK, si se arma, usa **Capacitor** y sus complementos (MIT) y **@capgo/background-geolocation** (MPL 2.0).

## Lo demás
El código, los textos y el diseño de LightW son de su dueño. Las rutinas y ejercicios están redactados para esta app.
