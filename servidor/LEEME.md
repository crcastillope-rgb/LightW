# Servidor de la comunidad

LightW funciona completa sin esto. Solo el muro y los perfiles necesitan un servidor, y aparecen cuando existe `servidor/publico.json`. Sin él, la pestaña se llama «Ranking» y los amigos se suman con un enlace; con él, el ranking junta a los del enlace y a los de la comunidad.

## Cómo se enciende (una sola vez, con permiso del dueño)
1. Crear un proyecto gratis en Supabase, en la cuenta del dueño.
2. Correr `esquema.sql` completo en el editor SQL. Se puede repetir sin perder datos.
3. Elegir la primera invitación: `update lw.config set llave_maestra = 'LA-QUE-QUIERAS';`. Sirve para crear la primera cuenta; después cada persona invita con la suya.
4. Publicar la función `funciones/cuenta` sin verificación de sesión (`verify_jwt = false`): la usa gente que todavía no tiene cuenta.
5. Crear `servidor/publico.json` con `{ "url": "https://….supabase.co", "key": "…" }`. La `key` es la **pública** (publishable o anon). La llave secreta no va nunca en el repositorio.
6. Revisar los avisos de seguridad del panel, `npm run build`, `npm test` y publicar.

## Reglas que no se rompen
- Nadie lee ni escribe tablas directamente. Todo pasa por las funciones `lw_…`, que revisan quién eres y qué puedes ver. Una función nueva lleva `security definer`, `set search_path = ''` y su permiso explícito.
- Las cuentas parten cerradas y se entra con invitación. No se pide correo ni teléfono.
- Lo que no se publica no sale del teléfono. Borrar la cuenta borra también sus publicaciones y fotos.
- De la semana se guardan solo números dentro de un rango (puntos, días, descansos a tiempo, misiones, marcas, racha y récords de los juegos) y el código de la skin. `lw.semana` descarta todo lo demás.
- Cada cambio lleva su prueba en `tests/social.test.mjs` (Postgres de verdad, dentro de la prueba) o en `tests/comunidad.test.mjs` (dos celulares simulados).

## Límites del plan gratis (revisados en diciembre de 2026)
500 MB de datos, 1 GB de fotos, 5 GB de tráfico al mes y 50.000 personas activas. El proyecto se pausa tras una semana sin uso y se reactiva desde el panel. Precios: https://supabase.com/pricing

En Chile, la ley 21.719 de datos personales empieza a regir el 15 de octubre de 2027 (postergada por la ley 21.855). Si la comunidad se abre a gente que el dueño no conoce, hay que revisarla antes.
