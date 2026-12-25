# Cómo se hizo el maniquí

El cuerpo une 75 músculos y 20 huesos reales de [BodyParts3D](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D) (CC BY-SA 2.1 Japan) y las manos de [MakeHuman/MPFB](https://github.com/makehumancommunity/mpfb2) (CC0). La cabeza, las zapatillas y las muñequeras se modelaron aquí. No hace falta repetirlo para cambiar la app: el resultado está en `public/athlete*`.

Necesita Python 3.13 con `bpy`, `numpy`, `scipy`, `scikit-image`, `xatlas`, `fast-simplification`, `opencv-python-headless` y `Pillow`. Los pasos intermedios se guardan en `/tmp/src3d`, donde también van los dos repositorios de origen (`bp3d` y `mpfb2`).

Orden: `joints.py`, `volume.py`, `head.py`, `surface.py`, `weights.py`, `retarget.py`, `lowpoly.py`, `hands.py`, `shoes.py`, `export.py /tmp/orig` y al final `fix.py /tmp/orig public`, que alisa la cara, arregla los tobillos y limpia el mapa de músculos. Después, `neck.py public` separa el cuello en dos músculos (adelante y nuca); se corre una sola vez.
