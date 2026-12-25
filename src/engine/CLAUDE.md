# Ejercicios y maniquí 3D

Claude lee este archivo solo cuando trabaja en esta carpeta. Las reglas generales están en el `CLAUDE.md` de la raíz.

## Cómo se arma un movimiento
- `library.js`, `more.js` y `mobility.js` tienen los textos, los músculos y los tiempos. El movimiento de cada ejercicio está en `rigs/`, en el archivo de su grupo.
- `solve.ts` calcula articulaciones, agarres y equilibrio en números, `poser.ts` los pasa a los huesos y `figure.ts` es el visor con three.js. Las barras, los discos y las máquinas están en `gear.ts`.
- **Los movimientos se calculan, no se dibujan.** Cada ejercicio tiene en `rigs/` una función que entrega la pose y los fierros para cada momento. `tests/fisica.test.ts` los revisa todos: pies y apoyos que no se mueven, articulaciones dentro de su rango, peso del cuerpo sobre el apoyo, manos en el agarre, discos que no atraviesan a nadie y nada de saltos entre un cuadro y otro. Si agregas o cambias un movimiento, tiene que pasar esas pruebas y después míralo.

## Para sumar un ejercicio
1. Escribe la función en `rigs/`. Piezas que ya existen y se pueden reutilizar: `kb` (pesa rusa, en `gear.ts`), `smith`, `pressArm`, `cup`, `rack` y `reclined` (pecho), `prop` y `hang` (espalda), `chair` y `sit` (hombros), `sled` (piernas), `knees` y `temples` (core), `walking` (cardio).
2. Agrega textos y músculos en `more.js`. Un nombre o alias vale para un solo ejercicio: si le das casa propia a uno que estaba como alias de otro, sácalo del otro. Hay una prueba que avisa los repetidos.
3. Míralo con `node tools/render/revisa.mjs salida.jpg id`, que saca varios momentos del movimiento para buscar cortes raros, y revisa los números con `node tools/render/fisica.mjs id`.
4. Saca su foto: `node tools/render/shots.mjs ex id…` y `python3 tools/render/assets.py tmp-build/shots --solo`.

## Para revisar lo demás
- `npm run hoja` (o `npm run hoja -- squat bench`) arma `tmp-build/hoja.jpg` con todos los ejercicios.
- Si cambió cómo se ven muchos, `npm run fotos` rehace todas las imágenes de la app.
- La zona del cuello se pintó en la textura del maniquí con `tools/body/neck.py`.
