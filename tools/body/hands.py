"""Mano derecha en tres poses: agarre, puño suelto y abierta. Sale en un marco propio:
   origen = centro del agarre, +Y = hacia los nudillos (sigue el antebrazo), +Z = dorso de la mano, +X = eje de la barra (hacia el pulgar)."""
import numpy as np
from mh import male, rig, load, D
import re
def joints():
    G = {}; g = None
    for l in open(D + '3dobjs/base.obj'):
        if l.startswith('g '): g = l.split()[1]
        elif l.startswith('f ') and g and g.startswith('joint-r'): G.setdefault(g, set()).update(int(x.split('/')[0]) - 1 for x in l.split()[1:])
    return {k: sorted(v) for k, v in G.items()}
def rot(ax, a):
    ax = ax / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
V, F = male(); V = V * 10   # cm
R, Wt = rig(); B = R.get('bones', R); JG = joints(); jp = lambda c: V[JG[c]].mean(0)
bone = {k: (jp(b['head']['cube_name']), jp(b['tail']['cube_name']), b['parent']) for k, b in B.items() if k.endswith('.R') and b['head'].get('cube_name', '') in JG and b['tail'].get('cube_name', '') in JG}
W = {k: dict(Wt['weights'][k]) for k in Wt['weights'] if k.endswith('.R')}
hb = ['wrist.R'] + ['metacarpal%d.R' % i for i in range(1, 5)] + ['finger%d-%d.R' % (i, j) for i in range(1, 6) for j in range(1, 4)]
sel = np.zeros(len(V)); 
for k in hb:
    for i, w in W.get(k, {}).items(): sel[int(i)] += w
fa = W.get('lowerarm02.R', {}); wr = bone['wrist.R'][0]; print('muñeca', wr.round(1), 'codo→muñeca', np.linalg.norm(bone['lowerarm01.R'][0] - wr).round(1) if 'lowerarm01.R' in bone else '')
K = np.array([bone['finger%d-1.R' % i][0] for i in (2, 3, 4, 5)]); f = K[1:3].mean(0) - wr; f /= np.linalg.norm(f); ax = K[0] - K[3]; ax -= f * ax.dot(f); ax /= np.linalg.norm(ax)   # hacia el índice
nrm = np.cross(ax, f)
tip = bone['finger3-3.R'][1]; th = bone['finger1-2.R'][0]
if nrm.dot(th - wr) > 0: nrm = -nrm   # el pulgar queda hacia la palma: el dorso es lo contrario
print('largo mano', np.linalg.norm(tip - wr).round(1), 'ancho nudillos', np.linalg.norm(K[0] - K[3]).round(1))
def pose(fl, thumb, spread=0., wristx=0.):
    """fl = flexión (MCP, PIP, DIP) por dedo; thumb = lista de (eje, grados) por articulación"""
    M = {}
    def world(k):
        if k in M: return M[k]
        h, t, p = bone[k]; P = world(p) if p in bone and p in hb else (np.eye(3), np.zeros(3)); m = re.match(r'finger(\d)-(\d)', k); r = np.eye(3)
        if m:
            i, j = int(m[1]), int(m[2])
            if i > 1:
                a = np.radians(fl[i - 2][j - 1]); r = rot(ax, a)
                if j == 1 and spread: r = r @ rot(nrm, np.radians(spread * (i - 3.4)))
            else:
                for u, d in thumb[j - 1]: r = rot(u, np.radians(d)) @ r
        Rw = P[0] @ r; hw = P[0] @ h + P[1]; M[k] = (Rw, hw - Rw @ h); return M[k]
    out = np.zeros_like(V); tw = np.zeros(len(V))
    for k in hb:
        Rk, tk = world(k)
        for i, w in W.get(k, {}).items(): i = int(i); out[i] += w * (Rk @ V[i] + tk); tw[i] += w
    rest = np.clip(1 - tw, 0, 1)[:, None]; return out + rest * V, {k: world(k) for k in hb}
fwd = lambda u: u / np.linalg.norm(u)
def frame(P, c): return np.stack([(P - c) @ ax, (P - c) @ f, (P - c) @ nrm], 1)
def cut(mn=-2.6):
    y = (V - wr) @ f; use = np.array([(sel[q].min() > .02 or y[q].min() > mn) and y[q].min() > mn and np.linalg.norm(V[q].mean(0) - wr) < 24 for q in F]); return [q for q, u in zip(F, use) if u]
FH = cut()
if __name__ == '__main__':
    G = [(66, 88, 46), (72, 90, 46), (76, 90, 48), (80, 88, 46)]
    Tg = [[(f, 34), (nrm, 22), (ax, 16)], [(nrm, 14), (ax, 30)], [(nrm, 16), (ax, 34)]]
    c = wr + f * 7.2 - nrm * 2.0
    from scipy.optimize import least_squares
    def chain(x):
        T = [[(x[3 * j:3 * j + 3] / (np.linalg.norm(x[3 * j:3 * j + 3]) + 1e-9), np.degrees(np.linalg.norm(x[3 * j:3 * j + 3])))] for j in range(3)]; return T
    def pts(x):
        M = {}; P = (np.eye(3), np.zeros(3)); out = []
        for j in range(3):
            h, t, _ = bone['finger1-%d.R' % (j + 1)]; (u, d), = chain(x)[j]; Rw = P[0] @ rot(u, np.radians(d)); hw = P[0] @ h + P[1]; P = (Rw, hw - Rw @ h); out.append(P[0] @ t + P[1])
        return frame(np.array(out), c)
    want = np.array([[3.7, -1.7, -2.2], [2.3, -.1, -3.5], [.2, 1.0, -3.9]])
    r = least_squares(lambda x: np.r_[((pts(x) - want) * np.array([[1.], [1.4], [1.6]])).ravel(), x * .55], np.r_[f * .4, f * .3, f * .3]); print('pulgar', pts(r.x).round(1).tolist(), np.degrees(np.linalg.norm(r.x.reshape(3, 3), axis=1)).round())
    grip, M = pose(G, chain(r.x))
    openp, _ = pose([(4, 8, 4)] * 4, [[(nrm, -8)], [], []], spread=3)
    loose, _ = pose([(28, 38, 22), (32, 42, 24), (36, 44, 26), (40, 46, 28)], [[(f, -12), (nrm, 6)], [(nrm, 12)], [(nrm, 14)]])
    u, inv = np.unique(np.concatenate(FH), return_inverse=True); q = inv.reshape(-1, 4)
    np.savez('/tmp/src3d/hands.npz', grip=frame(grip, c)[u], open=frame(openp, c)[u], loose=frame(loose, c)[u], quads=q, wrist=frame(wr[None], c)[0]); print('verts', len(u), 'quads', len(q), 'muñeca en marco', frame(wr[None], c)[0].round(2))
