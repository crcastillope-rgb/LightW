"""4) Lleva el cuerpo a las proporciones del maniquí y a los ejes de la app (X adelante, Y arriba, Z lado derecho)."""
import numpy as np, time
from scipy import ndimage as ndi
from volume import NAMES
from extract import mesh
LEN = dict(th=42., sh=40., ua=29., wr=24.2, fa=30.5)
def weights_at(P):
    Z = np.load('/tmp/src3d/weights.npz'); q = np.stack([-np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1); c = ((q - Z['lo']) / Z['g']).T; vol = Z['vol'].astype(np.float32)
    W = np.stack([ndi.map_coordinates(vol[..., k], c, order=1, mode='nearest') for k in range(vol.shape[-1])], 1); W = np.maximum(W, 0); return W / W.sum(1, keepdims=True), list(Z['names'])
def refine(P, F, W, names, l, J):
    """El torso sigue al brazo solo cerca de la inserción (axila sin «alas»); luego suaviza sobre la malla."""
    from volume import NAMES as NM
    from scipy.sparse import coo_matrix, diags
    Q = np.stack([-np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1); a, b = J['shoulder'], J['elbow']; t = np.clip(((Q - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); d = np.linalg.norm(Q - a - t[:, None] * (b - a), axis=1)
    ss = lambda x, lo, hi: (lambda k: k * k * (3 - 2 * k))(np.clip((x - lo) / (hi - lo), 0, 1)); iu, ic, ik, ip, it = [names.index(k) for k in ('uarm', 'chest', 'clav', 'pelvis', 'thigh')]
    torso = np.isin(l, [NM.index(k) for k in ('pecho_sup', 'pecho_med', 'serrato', 'recto_abd', 'oblicuos', 'dorsal', 'espalda_media', 'trap_sup', 'trap_med', 'trap_inf', 'lumbar', 'cuello')]) | ((l == 0) & (np.abs(P[:, 0]) < 15.2) & (P[:, 2] > 96)); delt = np.isin(l, [NM.index(k) for k in ('delt_ant', 'delt_lat', 'delt_post')])
    k = np.where(torso, 1 - ss(d, 2.6, 6.4), np.where(delt, 1 - .85 * ss(d, 4.6, 8.4), 1)); W = W.copy(); cutw = W[:, iu] * (1 - k); W[:, iu] -= cutw; W[:, ic] += cutw * .7; W[:, ik] += cutw * .3
    n = len(P); r = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); r = np.concatenate([r, r[:, ::-1]]); A = coo_matrix((np.ones(len(r), np.float32), (r[:, 0], r[:, 1])), shape=(n, n)).tocsr(); A.data[:] = 1; Dg = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)); A = (Dg @ A).tocsr().astype(np.float32)
    for _ in range(70): W = .35 * W + .65 * (A @ W)
    return W / W.sum(1, keepdims=True)
def skeleton():
    J = np.load('/tmp/src3d/joints.npy', allow_pickle=True).item(); J = {k: v / 10 for k, v in J.items()}
    J['pel'] = np.array([0, J['hip'][1], J['hip'][2]]); J['mid'] = np.array([0, -8.7, 105.]); J['nk'] = np.array([0, -6.6, 137.5]); return J
def warp(P):   # torso en V: hombros más anchos, cintura más fina
    x, y, z = P.T; bump = lambda z, c, s: np.exp(-((z - c) / s) ** 2); torso = np.clip((19.5 - np.abs(x)) / 3, 0, 1) if False else 1
    k = 1 + .075 * (1 / (1 + np.exp(-(z - 119) / 3.5))) * np.clip((150 - z) / 8, 0, 1) - .085 * bump(z, 100, 9) ; kx = np.where(np.abs(x) < 40, k, k); return np.stack([x * kx, y, z], 1)
def solve(J):
    """matriz (A, t) por hueso; escala a lo largo y de grosor"""
    I = np.eye(3); T = {}
    def sc(d, along, girth): d = d / np.linalg.norm(d); return girth * I + (along - girth) * np.outer(d, d)
    JJ = {}
    def bone(n, o, A, o2): T[n] = (A, o2 - A @ o)
    ap = lambda n, p: T[n][0] @ p + T[n][1]
    up = np.array([0, 0, 1.]); trunk = 48. / (J['shoulder'][2] - J['hip'][2])
    bone('pelvis', J['pel'], np.diag([1.06, 1.04, trunk]), J['pel']); JJ['pel'] = J['pel']; JJ['mid'] = ap('pelvis', J['mid']); JJ['hip'] = ap('pelvis', J['hip'])
    bone('chest', J['mid'], np.diag([1.05, 1.06, trunk]), JJ['mid']); JJ['nk'] = ap('chest', J['nk']); JJ['clav'] = ap('chest', J['clav']); JJ['shoulder'] = ap('chest', J['shoulder'])
    T['clav'] = T['chest']; bone('head', J['nk'], np.eye(3) * .97, JJ['nk']); JJ['head'] = ap('head', np.array([0, -9.5, 153.]))
    for n, a, b, L, g in (('thigh', 'hip', 'knee', LEN['th'], 1.1), ('shin', 'knee', 'ankle', LEN['sh'], 1.08), ('uarm', 'shoulder', 'elbow', LEN['ua'], 1.1), ('farm', 'elbow', 'wrist', LEN['wr'], 1.07)):
        d = J[b] - J[a]; bone(n, J[a], sc(d, L / np.linalg.norm(d), g), JJ[a]); JJ[b] = ap(n, J[b])
    T['hand'] = (T['farm'][0], JJ['wrist'] - T['farm'][0] @ J['wrist']); bone('foot', J['ankle'], np.diag([1.05, 1.02, .92]), JJ['ankle'])
    d = JJ['wrist'] - JJ['elbow']; JJ['grip'] = JJ['wrist'] + d / np.linalg.norm(d) * (LEN['fa'] - LEN['wr']); return T, JJ
def to_app(P, JJ): return np.stack([-(P[:, 1] - JJ['pel'][1]), P[:, 2] - JJ['pel'][2] + 86., -P[:, 0]], 1)
def apply(P, W, names, T):
    out = np.zeros_like(P); s = np.where(P[:, 0] > 0, 1., -1.); Q = np.stack([-np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1)
    for k, n in enumerate(names):
        A, t = T[n]; out += W[:, k:k + 1] * (Q @ A.T + t)
    out[:, 0] *= -s; return out
if __name__ == '__main__':
    t0 = time.time(); P, F, l = mesh(); W, names = weights_at(P); J = skeleton(); W = refine(P, F, W.astype(np.float32), names, l, J)
    Jw = {k: warp(v[None])[0] for k, v in J.items()}; T, JJ = solve(Jw); Q = to_app(apply(warp(P), W, names, T), JJ)
    if np.einsum('ij,ij->i', Q[F[:, 0]], np.cross(Q[F[:, 1]], Q[F[:, 2]])).sum() < 0: F = F[:, ::-1]
    JA = {k: to_app(v[None], JJ)[0] for k, v in JJ.items()}
    for k, v in JA.items(): print(k, v.round(2))
    np.savez('/tmp/src3d/hi.npz', P=Q.astype(np.float32), F=F.astype(np.int32), lab=l, W=W.astype(np.float32), names=names); np.save('/tmp/src3d/rest.npy', JA, allow_pickle=True)
    print('listo', len(Q), len(F), round(time.time() - t0), 's', Q.min(0).round(1), Q.max(0).round(1))
