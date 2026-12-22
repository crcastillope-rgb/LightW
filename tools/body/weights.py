"""3) Pesos de los huesos por distancia geodésica dentro del cuerpo (el brazo no se pega al torso) y ajuste de proporciones."""
import numpy as np, time
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from volume import H, LO, N, NAMES
from extract import mesh
t0 = time.time(); J = np.load('/tmp/src3d/joints.npy', allow_pickle=True).item(); J = {k: v / 10 for k, v in J.items()}
Z = np.load('/tmp/src3d/surf_vol.npz'); S = Z['S']; q = 3; g = H * q
sol = S[1::q, 1::q, 1::q] < .05; lo = LO + H   # rejilla gruesa (0,6 cm), mitad derecha
sh = sol.shape; idx = -np.ones(sh, int); I = np.argwhere(sol); idx[tuple(I.T)] = np.arange(len(I)); C = I * g + lo; print('vóxeles', len(I))
E = []
for d in [(1,0,0),(0,1,0),(0,0,1),(1,1,0),(1,-1,0),(1,0,1),(1,0,-1),(0,1,1),(0,1,-1)]:
    d = np.array(d); K = I + d; ok = ((K >= 0) & (K < np.array(sh))).all(1); a = np.arange(len(I))[ok]; b = idx[tuple(K[ok].T)]; m = b >= 0; E.append((a[m], b[m], np.full(m.sum(), g * np.linalg.norm(d))))
r, c, w = [np.concatenate([e[k] for e in E]) for k in range(3)]; G = coo_matrix((w, (r, c)), shape=(len(I),) * 2).tocsr()
# huesos (mitad derecha): segmentos dentro del cuerpo
hip, kn, an, shd, el, wr, cl = [J[k] for k in ('hip', 'knee', 'ankle', 'shoulder', 'elbow', 'wrist', 'clav')]
mid = np.array([0, -7.5, 105.]); nk = np.array([0, -5.0, 136.]); toe = an + np.array([-1.5, -13, -3.5]); hd = np.array([0, -8.5, 158.])
SEG = {'pelvis': [(np.array([0, -7., 84.]), mid - [0, 0, 4]), (np.array([0, -5, 86.]), hip + [2.5, 1, 4])], 'chest': [(mid + [0, 0, 3], nk - [0, 0, 5]), (np.array([-6, -11, 108.]), np.array([-6., -11, 122])), (np.array([-6, -3, 108.]), np.array([-7., -3, 124]))],
 'head': [(nk + [0, -1, 4], hd)], 'clav': [(cl + [-2, 2, 0], shd + [2.4, .5, 1.5]), (np.array([-6., -1.5, 131]), np.array([-12., -2.5, 131]))], 'thigh': [(hip + (kn - hip) * .1, kn)], 'shin': [(kn, an)], 'foot': [(an, toe)],
 'uarm': [(shd, el)], 'farm': [(el, wr)], 'hand': [(wr, wr + (wr - el) / np.linalg.norm(wr - el) * 12)]}
BN = list(SEG); from scipy.spatial import cKDTree; T = cKDTree(C); D = np.zeros((len(I), len(BN)), np.float32)
for k, n in enumerate(BN):
    P = np.concatenate([a + (b - a) * np.linspace(0, 1, 60)[:, None] for a, b in SEG[n]]); d, i = T.query(P); src = np.unique(i[d < 1.5]); D[:, k] = np.minimum(dijkstra(G, directed=False, indices=src, min_only=True), 99)
print('geodésica', round(time.time() - t0), 's')
R = {'pelvis': 6., 'chest': 7., 'head': 4.5, 'clav': 5., 'thigh': 5.5, 'shin': 3.8, 'foot': 3., 'uarm': 3.6, 'farm': 3., 'hand': 2.6}   # grosor típico alrededor de cada hueso
W = (np.maximum(D, .4) / np.array([R[n] for n in BN])) ** -5.5; W /= W.sum(1, keepdims=True)
# en las articulaciones, el reparto depende de la posición a lo largo del hueso (doblez parejo)
def soft(t, a, b): return np.clip((t - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((t - a) / (b - a), 0, 1))
def split(pa, ch, jt, axis, half):
    i, j = BN.index(pa), BN.index(ch); tot = W[:, i] + W[:, j]; t = (C - jt) @ (axis / np.linalg.norm(axis)); f = soft(t, -half, half); near = np.linalg.norm(C - jt, axis=1) < 22; m = near & (tot > .05); W[m, j] = tot[m] * f[m]; W[m, i] = tot[m] * (1 - f[m])
split('thigh', 'shin', kn, an - hip, 5.5); split('uarm', 'farm', el, wr - shd, 4.2); split('farm', 'hand', wr, wr - el, 2.2); split('shin', 'foot', an + [0, 1.5, .5], np.array([0, -.75, -1.]), 3.0); split('pelvis', 'chest', mid, np.array([0, 0, 1.]), 9.); split('chest', 'head', nk + [0, 0, 3.5], np.array([0, -.25, 1.]), 6.)
vol = np.zeros(sh + (len(BN),), np.float32); vol[tuple(I.T)] = W
# suaviza dentro del cuerpo
m = sol.astype(np.float32); mm = np.maximum(ndi.gaussian_filter(m, 1.5), 1e-4)
for k in range(len(BN)):
    for _ in range(2): vol[..., k] = ndi.gaussian_filter(vol[..., k], 1.5) / mm * m
near = ndi.distance_transform_edt(~sol, return_distances=False, return_indices=True); vol = vol[tuple(near)]; vol /= vol.sum(-1, keepdims=True)
np.savez('/tmp/src3d/weights.npz', vol=vol.astype(np.float16), lo=lo, g=g, names=BN); print('pesos', round(time.time() - t0), 's', vol.shape)
