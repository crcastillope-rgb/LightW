# LightW como APK

La APK es la misma app, puesta dentro de una app de Android. Sirve para una cosa que el navegador no deja: **medir una ruta con la pantalla apagada o con otra app abierta**.

Todo está preparado para armarla. Todavía no se ha construido ninguna: la primera vez hay que probarla en un teléfono antes de confiarle una ruta larga.

## Crear la APK (sin instalar nada en el computador)

1. **Pon una frase secreta.** En GitHub, dentro del repositorio: Settings, Secrets and variables, Actions, «New repository secret». Nombre: `APK_CLAVE`. Valor: una frase de al menos seis palabras que no tengan que ver entre sí.
   Guárdala donde no se pierda. Con ella se firma la app: si la cambias, Android no deja instalar la versión nueva encima de la anterior.
2. **Pide que la arme.** Actions, «Crear APK», «Run workflow». Demora unos diez minutos.
3. **Bájala.** Queda en Releases, a la derecha en la página del repositorio. Ábrela desde el teléfono y toca el archivo `.apk`.
4. **Instálala.** Android pide permiso para instalar apps desde el navegador: es normal cuando no viene de Play Store. Google está pidiendo que quien arma una app se registre; hay una cuenta gratis para aficionados: https://developer.android.com/developer-verification

## Pasar tus datos

La APK guarda sus datos aparte de los de Chrome, así que parte vacía.

1. En la app que usas hoy: Ajustes, «Guardar un respaldo».
2. En la APK: Ajustes, «Restaurar un respaldo», y elige ese archivo.

Los entrenos y las rutas pasan. Las fotos y los mapas guardados no: los mapas se bajan de nuevo.

## Qué cambia al usarla

- Al empezar una ruta queda un aviso fijo, «LightW está midiendo tu ruta». Con él, Android deja seguir midiendo con la pantalla apagada. Si cierras la app desde la lista de apps abiertas, deja de medir; lo que llevabas queda guardado.
- El botón «Bolsillo» desaparece, porque ya no hace falta.
- Algunos teléfonos apagan las apps para ahorrar batería. Si se corta la medición: Ajustes del teléfono, Apps, LightW, Batería, «Sin restricciones».
- Las novedades de LightW llegan solas, igual que ahora. La APK se arma de nuevo nada más si cambia algo de esta carpeta.

## Para quien toque el código

- `capacitor.config.json`: la APK abre la app publicada en GitHub Pages; el service worker la deja disponible sin internet. `useLegacyBridge` tiene que quedar en `true`: sin eso Android corta la ubicación a los cinco minutos con la pantalla apagada.
- La app habla con el teléfono desde dos archivos: `src/ruta/gps.ts` (ubicación) y `src/ui/apk.ts` (compartir, guardar archivos, avisos, voz y pantalla encendida). Usan el puente que Capacitor deja en la página, así la web no carga nada de más. `tests/apk.test.mjs` los prueba con un puente de mentira.
- `armar.mjs` crea `android/` con la plantilla de Capacitor y le pone versión, permisos, textos, ícono y firma. Si Capacitor cambia su plantilla, se detiene y dice qué no encontró.
- `llave.mjs` saca la llave de firma de la frase secreta, siempre la misma. Nunca subas la frase ni `llave.p12`.
- Las versiones van fijas en `package.json`. Capacitor 9 pide Node 24 y Java 21.
- Para Play Store habría que cambiar `USE_EXACT_ALARM` (el aviso exacto del descanso) por el permiso que se pide a la persona, y crear una ficha de privacidad.
