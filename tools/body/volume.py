"""1) Une los músculos y huesos reales en un solo volumen (mitad derecha) y guarda distancias y etiquetas."""
import numpy as np, time, sys
from vdb import openvdb as vdb
from bp import stl
from scipy import ndimage as ndi
H = .2
LO = np.array([-36., -25., -2.]); HI = np.array([1.2, 7.5, 156.])
N = np.round((HI - LO) / H).astype(int) + 1
# músculo: (id de la app, id de BodyParts3D, cuánto crece en cm, grupo)
M = [('pecho_sup','FMA34690',.28,'T'),('pecho_med','FMA79979',.38,'T'),('pecho_med','FMA45874',.3,'T'),('serrato','FMA13398',.25,'T'),('recto_abd','FMA13377',.16,'T'),('oblicuos','FMA13336',.02,'T'),
 ('dorsal','FMA13358',.22,'T'),('espalda_media','FMA13381',.1,'T'),('espalda_media','FMA13383',.1,'T'),('espalda_media','FMA32547',.25,'T'),('espalda_media','FMA32553',.2,'T'),('espalda_media','FMA32551',.25,'T'),
 ('trap_sup','FMA33586',.3,'T'),('trap_med','FMA33584',.22,'T'),('trap_inf','FMA33581',.12,'T'),('lumbar','FMA22740',.5,'T'),('lumbar','FMA22742',.3,'T'),('lumbar','FMA22751',.5,'T'),('lumbar','FMA22779',.3,'T'),
 ('cuello','FMA13408',.12,'T'),('cuello','FMA22728',.1,'T'),('cuello','FMA32540',.1,'T'),('cuello','FMA13346',.1,'T'),('cuello','FMA13348',.05,'T'),('cuello','FMA22876',.05,'T'),
 ('gluteo_mayor','FMA22328',.25,'TL'),('gluteo_medio','FMA22330',.2,'TL'),('tfl','FMA22425',.2,'TL'),
 ('delt_ant','FMA34680',.35,'TA'),('delt_lat','FMA34682',.4,'TA'),('delt_post','FMA34684',.35,'TA'),
 ('biceps','FMA37684',.32,'A'),('biceps','FMA37686',.35,'A'),('braquial','FMA37668',.25,'A'),('braquial','FMA37665',.1,'A'),('tri_larga','FMA37699',.35,'A'),('tri_lat','FMA37697',.35,'A'),('tri_lat','FMA37695',.25,'A'),
 ('braquiorradial','FMA38486',.22,'A'),('extensores','FMA37705',.15,'A'),('extensores','FMA38495',.2,'A'),('extensores','FMA38498',.18,'A'),('extensores','FMA38501',.18,'A'),('extensores','FMA38504',.12,'A'),('extensores','BP45',.18,'A'),('extensores','BP47',.18,'A'),
 ('flexores','FMA38460',.2,'A'),('flexores','FMA38463',.15,'A'),('flexores','FMA38560',.2,'A'),('flexores','FMA38617',.2,'A'),('flexores','FMA38619',.2,'A'),('flexores','FMA38638',.2,'A'),('flexores','FMA38640',.15,'A'),('flexores','FMA38479',.15,'A'),
 ('recto_fem','FMA38928',.32,'L'),('vasto_ext','FMA38930',.35,'L'),('vasto_int','FMA38932',.38,'L'),('vasto_ext','FMA38934',.1,'L'),('sartorio','FMA22354',.08,'L'),
 ('aductores','FMA22450',.12,'L'),('aductores','FMA22456',.15,'L'),('aductores','FMA22459',.15,'L'),('aductores','FMA43883',.12,'L'),('aductores','FMA22452',.1,'L'),
 ('isquio_lat','FMA45888',.28,'L'),('isquio_lat','FMA45891',.22,'L'),('isquio_med','FMA22358',.25,'L'),('isquio_med','FMA22448',.25,'L'),
 ('gemelos','FMA45957',.32,'L'),('gemelos','FMA45960',.3,'L'),('soleo','FMA22558',.22,'L'),('tibial','FMA22544',.2,'L'),('tibial','FMA22548',.12,'L'),('peroneos','FMA22552',.15,'L'),('peroneos','FMA22554',.12,'L')]
B = [('FMA13322','T'),('FMA13395','T'),('FMA23130','A'),('FMA23464','A'),('FMA23467','A'),('FMA24474','L'),('FMA24477','L'),('FMA24480','L'),('FMA24482','L'),('FMA24497','L'),('FMA24486','L'),('FMA16586','TL'),('FMA16202','TL'),('FMA7486','T'),('FMA7487','T'),
 ('FMA13072','T'),('FMA13076','T'),('FMA10081','T'),('FMA9165','T'),('FMA12525','T')]
NAMES = ['', 'pecho_sup','pecho_med','serrato','recto_abd','oblicuos','dorsal','espalda_media','trap_sup','trap_med','trap_inf','lumbar','gluteo_mayor','gluteo_medio','tfl','delt_ant','delt_lat','delt_post','biceps','braquial','tri_larga','tri_lat','braquiorradial','flexores','extensores','recto_fem','vasto_ext','vasto_int','aductores','isquio_lat','isquio_med','gemelos','soleo','tibial','sartorio','peroneos','cuello']
XF = vdb.createLinearTransform([[H,0,0,0],[0,H,0,0],[0,0,H,0],[LO[0],LO[1],LO[2],1]])
def sdf(id, hw=6):
    P, F = stl(id); P = P / 10
    g = vdb.FloatGrid.createLevelSetFromPolygons(P.astype(np.float32), triangles=F.astype(np.uint32), transform=XF, halfWidth=hw)
    a, b = [np.array(x) for x in g.evalActiveVoxelBoundingBox()]; a = np.maximum(a, 0); b = np.minimum(b, N - 1)
    if (b < a).any(): return None
    A = np.empty(b - a + 1, np.float32); g.copyToArray(A, ijk=tuple(int(x) for x in a)); return a, b, A
if __name__ == '__main__':
    t0 = time.time(); big = 9.
    D1 = np.full(N, big, np.float32); D2 = np.full(N, big, np.float32); L = np.zeros(N, np.uint8)
    G = {k: np.full(N, big, np.float32) for k in 'TAL'}
    for k, (n, id, gr, grp) in enumerate(M):
        r = sdf(id)
        if r is None: print('fuera', id); continue
        a, b, A = r; s = tuple(slice(x, y + 1) for x, y in zip(a, b)); A = A - gr
        d1, d2, l = D1[s], D2[s], L[s]; m = A < d1; D2[s] = np.where(m, d1, np.minimum(d2, A)); L[s] = np.where(m, k + 1, l); D1[s] = np.where(m, A, d1)
        for q in grp: G[q][s] = np.minimum(G[q][s], A)
    for id, grp in B:
        r = sdf(id)
        if r is None: continue
        a, b, A = r; s = tuple(slice(x, y + 1) for x, y in zip(a, b))
        for q in grp: G[q][s] = np.minimum(G[q][s], A)
    print('unión', round(time.time() - t0), 's', N, (D1 < 0).sum())
    np.savez('/tmp/src3d/vol.npz', D1=D1, D2=D2, L=L, T=G['T'], A=G['A'], Lg=G['L'])
    print('guardado', round(time.time() - t0), 's')
