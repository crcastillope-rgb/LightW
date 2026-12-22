import numpy as np
from skimage import measure
from volume import H, LO, N, NAMES
def full(A, X0=int(round(-LO[0] / H))): return np.concatenate([A[:X0 + 1], A[:X0][::-1]], 0)
def mesh(zmin=None, path='/tmp/src3d/surf_vol.npz'):
    Z = np.load(path); S = full(Z['S']); lab = full(Z['lab'])
    V, F, _, _ = measure.marching_cubes(np.pad(S, 1, constant_values=1.), 0.); V -= 1
    I = np.clip(np.round(V).astype(int), 0, np.array(S.shape) - 1); l = lab[I[:, 0], I[:, 1], I[:, 2]]
    P = V * H + LO
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
    if (np.einsum('ij,ij->i', a, np.cross(b, c)).sum()) < 0: F = F[:, ::-1]
    # componente mayor
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n = len(P); g = coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), shape=(n, n)); _, cc = connected_components(g, False)
    big = np.bincount(cc).argmax(); keep = cc == big; m = np.cumsum(keep) - 1; F = m[F[keep[F].all(1)]]; return P[keep], F, l[keep]
