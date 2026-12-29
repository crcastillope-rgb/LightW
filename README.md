# LightW

Mi registro de gimnasio. Se usa como app en el teléfono, funciona sin internet y no necesita cuenta. La comunidad es opcional.

**Abrirla:** https://crcastillope-rgb.github.io/LightW/ (en Chrome, menú ⋮ → «Agregar a la pantalla principal»).

## Qué hace
- **Hoy:** qué toca, qué peso intentar en cada ejercicio y cómo va la semana.
- **Entrenar:** un botón grande marca la serie que sigue; teclado propio con discos por lado, descanso con aviso, superseries, calentamiento y cronómetro para lo que se aguanta. Al terminar revisa que la hora calce, por si lo dejaste abierto.
- **Descansar:** cinco juegos (Corre, Trampolín, Penales, Quemadas y Pega) que duran lo mismo que tu descanso y te devuelven a tu serie a tiempo.
- **Rutas:** mide trekking, senderismo y carreras con el GPS, en un mapa 3D. Modo bolsillo, mapas para usar sin señal, seguir una ruta con aviso si te sales, perfil de altura, parciales, marcas y archivos GPX. Tus rutas quedan en el teléfono.
- **Agua:** un botón para sumar cada vaso, tu meta del día, avisos y unos sorbos entre series, con una guía de lo que se sabe y sus fuentes.
- **Tu semana:** puntos por cumplir tu propia meta, volver a tiempo y tres misiones que cambian cada lunes.
- **Tu personaje:** un generador de skins para los juegos y una pieza a elección por cada día entrenado.
- **Ranking con amigos:** cada uno manda su semana con un enlace. No hacen falta cuentas.
- **Antes y después:** una foto al llegar y otra al salir, guardadas solo en el teléfono.
- **Rutinas:** semana de lunes a domingo, carpetas, planes listos y cuántas series recibe cada músculo.
- **Progreso:** récords, curvas de fuerza, calendario, peso y medidas.
- **Comida:** anota lo que comes tal como lo dirías y compara calorías y proteína con lo que entrenas ese día.
- **Objetivos:** un peso, unas repeticiones o un tiempo por alcanzar.
- **Espalda y postura:** siete ejercicios de movilidad, una rutina de 20 minutos y qué dicen los estudios, con sus fuentes.
- **Cuello:** cinco ejercicios y una guía corta para partir con cuidado, con sus fuentes.
- **Comunidad:** muro y perfiles con la gente que invites. Aparece cuando se conecta el servidor (`servidor/LEEME.md`).
- **Ejercicios:** 154 con maniquí 3D que se mueve como corresponde, técnica, errores comunes y alternativas si la máquina está ocupada. También se buscan tocando el músculo. Si creaste uno que después llega a la app, se juntan sin perder el historial.
- **Accesibilidad:** tres tamaños para todo, más contraste, avisos más largos, menos movimiento, la serie que viene dicha en voz alta, un destello al terminar el descanso y juegos más lentos o con botones.
- Trabaja en kilos o en libras, en general o por ejercicio.
- Trae el historial de Hevy o Strong, hace copias automáticas y arma imágenes para compartir.

## Dónde quedan los datos
En el teléfono. Este repositorio es público y no tiene ningún dato personal. Para cambiar de teléfono: Ajustes → Guardar un respaldo, y en el nuevo, Restaurar un respaldo.

## Como APK
Hoy se instala desde Chrome. Está todo listo para armarla también como APK, que puede medir una ruta con la pantalla apagada: los pasos están en `apk/LEEME.md`.

## Hacer cambios
Pídeselos a Claude Code en este repositorio. Las instrucciones que necesita están en `CLAUDE.md`.

```
npm install        # la primera vez
npm run build      # vuelve a armar la app
npm test           # revisa que todo funcione
```

Los créditos del maniquí, los mapas, la letra y el código abierto están en `CREDITOS.md`.
