"""Anatomía del maniquí de LightW (pose de reposo) hecha con formas simples que se funden.
Unidades ≈ cm. Ejes: x adelante, y arriba, z hacia la derecha del maniquí (+z = lado «cercano»).
Las medidas de huesos calzan con rig.js: muslo 42, pierna 40, brazo 29, antebrazo 27, columna 24+30."""
import json, math, struct
import numpy as np

# músculos finos (como en las láminas de anatomía); el visor los agrupa por zona
MUSCLES = ['', 'pecho_sup', 'pecho_med', 'serrato', 'recto_abd', 'oblicuos', 'dorsal', 'espalda_media', 'trap_sup', 'trap_med', 'trap_inf',
           'lumbar', 'gluteo_mayor', 'gluteo_medio', 'tfl', 'delt_ant', 'delt_lat', 'delt_post', 'biceps', 'braquial', 'tri_larga', 'tri_lat',
           'braquiorradial', 'flexores', 'extensores', 'recto_fem', 'vasto_ext', 'vasto_int', 'aductores', 'isquio_lat', 'isquio_med',
           'gemelos', 'soleo', 'tibial']
MID = {k: i for i, k in enumerate(MUSCLES)}
# grupos: 0 tronco+cabeza, 1 brazo der, 2 brazo izq, 3 pierna der, 4 pierna izq
# partes (para pesos de hueso): 0 tronco, 1 cabeza, 2 brazo, 3 antebrazo, 4 muslo, 5 pierna, 6 pie
ARM_DEG = 35.0
PEL = np.array([0, 86, 0.]); MIDP = np.array([0, 110, 0.]); NK = np.array([0, 140, 0.])


def unit(v):
    return v / np.linalg.norm(v)


def rest():
    """Articulaciones en reposo, por lado (+1 derecha/cerca, -1 izquierda/lejos)."""
    R = {'pel': PEL, 'mid': MIDP, 'nk': NK}
    a = math.radians(ARM_DEG)
    for s in (1, -1):
        sh = np.array([0, 134, 18. * s]); d = np.array([0, -math.cos(a), math.sin(a) * s])
        R[('sh', s)] = sh; R[('el', s)] = sh + 29 * d; R[('ha', s)] = sh + 56 * d
        R[('hip', s)] = np.array([0, 86, 9.5 * s]); R[('kn', s)] = np.array([0, 44, 10.5 * s]); R[('an', s)] = np.array([0, 4, 11.5 * s])
    return R


Z = np.array([0, 0, 1.])


def frame(a, b):
    """Mismo criterio que el visor: y por el hueso, z = adelante = Z × y, x = y × z."""
    y = unit(b - a); z = unit(np.cross(Z, y)); x = np.cross(y, z)
    return np.stack([x, y, z], 1)  # columnas


def rotx(t):
    c, s = math.cos(t), math.sin(t); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def roty(t):
    c, s = math.cos(t), math.sin(t); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def rotz(t):
    c, s = math.cos(t), math.sin(t); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


P = []  # primitivas


def ell(c, r, R=np.eye(3), g=0, k=1.0, m='', part=0):
    P.append(dict(t=0, g=g, k=k, m=MID[m], part=part, c=np.array(c, float), R=np.array(R, float), r=np.array(r, float)))


def cap(a, b, r, g=0, k=1.0, m='', part=0):
    P.append(dict(t=1, g=g, k=k, m=MID[m], part=part, a=np.array(a, float), b=np.array(b, float), r=float(r)))


def cone(a, b, ra, rb, g=0, k=1.0, m='', part=0):
    P.append(dict(t=2, g=g, k=k, m=MID[m], part=part, a=np.array(a, float), b=np.array(b, float), ra=float(ra), rb=float(rb)))


def build():
    P.clear(); RS = rest()
    # ---------------- tronco y cabeza (grupo 0) ----------------
    P.append(dict(t=3, g=0, k=3.0, m=0, part=0))             # tronco por secciones (en sdf.c)
    ell([-.5, 79, 0], [5.0, 4.0, 7.0], k=3.0)                # entrepierna redondeada
    cap([-0.5, 135.5, -15.5], [-0.5, 135.5, 15.5], 5.0, k=3.0)  # hombros
    cone([-0.8, 135, 0], [0.6, 150, 0], 6.0, 5.2, k=2.5)     # cuello
    ell([-0.6, 157.8, 0], [9.6, 10.6, 8.1], k=2.0, part=1)   # cráneo (sin rostro)
    ell([2.8, 151.0, 0], [6.6, 6.2, 6.0], k=2.5, part=1)     # mandíbula
    for s in (1, -1):
        cap([6.0, 137.0, 2 * s], [1.0, 138.5, 17 * s], 1.2, k=2.0)                      # clavícula
        ell([6.64, 130.6, 7.6 * s], [2.6, 3.8, 7.0], rotx(-s * .32), k=2.6, m='pecho_sup')     # pectoral alto
        ell([8.34, 124.8, 7.4 * s], [3.0, 5.6, 7.8], rotx(-s * .22), k=2.2, m='pecho_med')    # pectoral
        ell([5.6, 127.0, 13.0 * s], [2.4, 3.6, 4.2], rotx(-s * .5), k=2.0, m='pecho_med')     # pectoral hacia la axila
        for i in range(4):                                                               # serrato
            ell([6.0 - .5 * i, 119.5 - 3.4 * i, (13.0 + .2 * i) * s], [1.8, 1.0, 1.1], rotz(-.5), k=1.8, m='serrato')
        ell([3.6, 106.0, 10.8 * s], [3.4, 8.4, 2.4], rotz(-.35) @ rotx(s * .15), k=2.6, m='oblicuos')  # oblicuo
        for y, ry, x in ((116.2, 2.6, 9.1), (111.0, 2.5, 8.25), (105.8, 2.5, 7.6), (99.0, 4.2, 7.36)):
            ell([x, y, 2.75 * s], [2.2, ry, 2.5], k=1.1, m='recto_abd')                   # recto abdominal
        ell([-4.55, 117.5, 12.6 * s], [2.6, 12.5, 5.2], rotx(s * .25), k=3.0, m='dorsal')  # dorsal ancho
        ell([-5.56, 108.0, 8.0 * s], [2.4, 8.0, 5.4], k=2.6, m='dorsal')
        ell([-5.9, 127.0, 9.6 * s], [2.6, 4.6, 4.4], rotx(s * .3), k=2.8, m='espalda_media')                 # redondo / infraespinoso
        ell([-7.5, 124.0, 4.2 * s], [2.4, 5.5, 3.0], k=2.8, m='espalda_media')                  # romboides
        ell([-2.0, 140.2, 8.6 * s], [3.4, 3.2, 7.8], rotx(s * .42), k=2.6, m='trap_sup')  # trapecio alto
        ell([-6.54, 101.5, 3.3 * s], [2.4, 13.0, 2.4], k=1.8, m='lumbar')                  # erectores
        ell([-6.0, 82.8, 7.4 * s], [4.8, 7.8, 6.8], k=2.8, m='gluteo_mayor')                   # glúteo mayor
        ell([-1.6, 92.5, 13.2 * s], [4.0, 5.2, 2.8], k=2.0, m='gluteo_medio')                # glúteo medio
    ell([-5.8, 132, 0], [3.0, 7.5, 7.0], k=3.0, m='trap_med')     # trapecio medio
    ell([-7.25, 120, 0], [2.6, 7.5, 3.4], k=3.0, m='trap_inf')      # trapecio bajo

    # ---------------- extremidades ----------------
    def limb(a, b, s, g, part):
        F = frame(a, b)
        def L(v):  # local (x afuera, y por el hueso, z adelante) → mundo
            v = np.array(v, float); return a + F @ np.array([v[0] * s, v[1], v[2]])
        def LR(R):  # giro local reflejado según el lado
            M = np.diag([s, 1, 1]); return F @ (M @ R @ M)
        def E(c, r, R=np.eye(3), k=1.0, m=''): ell(L(c), r, LR(R), g=g, k=k, m=m, part=part)
        def C(p, q, r, k=1.0, m=''): cap(L(p), L(q), r, g=g, k=k, m=m, part=part)
        def K(p, q, ra, rb, k=1.0, m=''): cone(L(p), L(q), ra, rb, g=g, k=k, m=m, part=part)
        return E, C, K

    for s in (1, -1):
        ga, gl = (1 if s > 0 else 2), (3 if s > 0 else 4)
        # brazo
        E, C, K = limb(RS[('sh', s)], RS[('el', s)], s, ga, 2)
        C([0, 0, 0], [0, 29, 0], 3.6, k=2.5)
        E([.8, 2.5, 0], [4.4, 5.5, 4.6], k=2.2)
        E([1.0, 4.6, 2.8], [3.2, 7.0, 2.8], k=1.6, m='delt_ant')
        E([3.2, 5.2, 0.0], [3.0, 7.4, 3.8], k=1.6, m='delt_lat')
        E([.8, 4.6, -2.8], [3.1, 6.8, 2.8], k=1.6, m='delt_post')
        E([-.2, 16.5, 2.4], [2.5, 8.2, 2.6], k=1.6, m='biceps')
        E([1.6, 21.0, 1.0], [2.0, 5.0, 2.0], k=1.6, m='braquial')
        E([-1.2, 13.5, -2.5], [2.3, 10.0, 2.5], k=1.6, m='tri_larga')
        E([1.8, 11.0, -1.8], [2.1, 7.2, 2.2], k=1.6, m='tri_lat')
        E([0, 29.3, -2.0], [1.9, 1.9, 1.9], k=1.2)
        E([-2.6, 28.6, -.2], [1.5, 1.5, 1.5], k=1.0)
        E([2.3, 28.8, 0], [1.3, 1.3, 1.3], k=1.0)
        # antebrazo y mano (cerrada, como tomando una barra)
        E, C, K = limb(RS[('el', s)], RS[('ha', s)], s, ga, 3)
        K([0, -1, 0], [0, 23, 0], 3.3, 2.0, k=2.0)
        E([1.8, 6.0, 1.1], [2.0, 7.8, 2.1], k=1.5, m='braquiorradial')
        E([-1.0, 7.5, 1.6], [2.2, 8.0, 1.9], k=1.5, m='flexores')
        E([.8, 7.5, -1.5], [1.9, 7.6, 1.7], k=1.5, m='extensores')
        E([0, 23.2, 0], [2.4, 1.6, 1.6], k=1.5)
        E([0, 26.6, -.3], [3.9, 3.4, 2.0], k=1.5)
        for i in range(4):
            x = -2.7 + 1.8 * i
            C([x, 29.2, -.6], [x, 28.6, 2.6], .95, k=.5)
            E([x, 29.4, -1.0], [1.0, 1.0, 1.0], k=.5)
        C([-3.0, 25.0, 1.4], [-1.2, 27.8, 3.0], 1.05, k=.6)
        # muslo
        E, C, K = limb(RS[('hip', s)], RS[('kn', s)], s, gl, 4)
        K([0, -3, 0], [0, 39, 0], 7.0, 4.6, k=2.5)
        E([.4, 19.5, 5.0], [3.1, 14.5, 2.7], k=1.7, m='recto_fem')
        E([4.4, 21.5, 2.0], [3.3, 15.0, 3.6], k=2.0, m='vasto_ext')
        E([-3.6, 33.5, 2.4], [2.8, 6.4, 2.6], k=1.7, m='vasto_int')
        C([3.2, 1.0, 5.6], [-4.8, 36.0, 1.6], 1.0, k=1.2)
        E([4.8, 3.2, 3.0], [2.5, 4.6, 2.5], k=1.7, m='tfl')
        E([-5.2, 11.0, .6], [3.1, 10.5, 4.0], k=1.8, m='aductores')
        E([2.6, 21.0, -4.8], [3.1, 13.8, 3.1], k=1.7, m='isquio_lat')
        E([-2.6, 21.5, -4.6], [3.0, 13.2, 3.0], k=1.7, m='isquio_med')
        E([0, 41.4, 4.2], [2.3, 2.7, 1.3], k=1.2)
        for x in (2.7, -2.7):
            E([x * .9, 41.2, .2], [3.2, 3.2, 3.2], k=2.0)
        # pierna
        E, C, K = limb(RS[('kn', s)], RS[('an', s)], s, gl, 5)
        K([0, 0, 0], [0, 38, 0], 4.5, 2.7, k=2.0)
        E([0, 1.5, .5], [4.6, 2.5, 4.0], k=1.5)
        E([-1.9, 10.5, -3.3], [2.6, 8.8, 2.9], k=1.6, m='gemelos')
        E([2.0, 9.6, -3.1], [2.4, 7.8, 2.6], k=1.6, m='gemelos')
        E([0, 20.5, -2.4], [3.1, 9.0, 2.2], k=1.8, m='soleo')
        E([1.7, 13.5, 2.2], [1.6, 10.5, 1.6], k=1.4, m='tibial')
        E([3.0, 17.0, -.2], [1.3, 9.0, 1.3], k=1.4)
        C([0, 29, -2.0], [0, 39.5, -2.6], 1.0, k=.8)
        for x in (2.5, -2.5):
            E([x, 39.2, 0], [1.45, 1.45, 1.45], k=.8)
        # pie: y = hacia los dedos, z = arriba
        an = RS[('an', s)]; Fp = np.stack([Z, np.array([1., 0, 0]), np.array([0, 1., 0])], 1)  # x = Z (igual que el visor)
        def Lf(v): v = np.array(v, float); return an + Fp @ np.array([v[0] * s, v[1], v[2]])
        ell(Lf([0, -4.2, -1.6]), [2.9, 2.9, 2.9], Fp, g=gl, k=1.5, part=6)
        ell(Lf([.3, 5.0, -1.6]), [3.6, 8.6, 2.0], Fp, g=gl, k=1.5, part=6)
        cap(Lf([-2.8, 15.0, -2.4]), Lf([3.0, 14.2, -2.6]), 1.4, g=gl, k=1.0, part=6)
    return RS


def aabb(p, m=3.5):
    if p['t'] == 3:
        return np.array([-14., 72, -22]), np.array([16., 146, 22])
    if p['t'] == 0:
        # caja que contiene el elipsoide girado
        e = np.abs(p['R']) @ p['r']; return p['c'] - e - m, p['c'] + e + m
    r = p['r'] if p['t'] == 1 else max(p['ra'], p['rb'])
    lo = np.minimum(p['a'], p['b']) - r - m; hi = np.maximum(p['a'], p['b']) + r + m; return lo, hi


def write_bin(path):
    with open(path, 'wb') as f:
        f.write(struct.pack('i', len(P)))
        for p in P:
            v = [p['t'], p['g'], p['k'], p['m'], p['part']]
            if p['t'] == 3:
                v += [0] * 18
            elif p['t'] == 0:
                v += list(p['c']) + list(p['R'].T.reshape(-1)) + list(p['r']) + [0] * 3   # R^T: mundo → local
            elif p['t'] == 1:
                v += list(p['a']) + list(p['b']) + [p['r']] + [0] * 11
            else:
                v += list(p['a']) + list(p['b']) + [p['ra'], p['rb']] + [0] * 10
            lo, hi = aabb(p); v += list(lo) + list(hi)
            assert len(v) == 29, len(v)
            f.write(struct.pack('29f', *v))


if __name__ == '__main__':
    import os
    build(); write_bin(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prims.bin'))
    print(len(P), 'primitivas')
