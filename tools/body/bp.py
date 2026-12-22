"""Lee los músculos y huesos reales de BodyParts3D (STL) y los deja en unidades del maniquí (≈ cm)."""
import numpy as np, os
SRC = '/tmp/src3d/bp3d/assets/BodyParts3D_data/stl/'
def stl(id):
    b = open(SRC + id + '.stl', 'rb').read(); n = int(np.frombuffer(b, np.uint32, 1, 80)[0])
    if len(b) == 84 + 50 * n:
        d = np.frombuffer(b, np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]), n, 84); V = d['v'].reshape(-1, 3)
    else:
        L = [l.split()[1:] for l in b.decode('latin1').splitlines() if l.strip().startswith('vertex')]; V = np.array(L, np.float32)
    u, inv = np.unique(np.round(V, 3), axis=0, return_inverse=True)
    F = inv.reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    return u.astype(np.float64), F
if __name__ == '__main__':
    for i in 'FMA7163 FMA24474 FMA24477 FMA23130 FMA23464 FMA23467 FMA79979 FMA34682 FMA22328 FMA38930 FMA13358 FMA33586'.split():
        v, f = stl(i); print(i, len(v), len(f), v.min(0).round(1), v.max(0).round(1))
