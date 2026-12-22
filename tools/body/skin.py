"""Pasa los pesos base a los huesos del visor, con huesos intermedios (medio giro) para que hombros, caderas, rodillas y codos no se aplasten."""
import numpy as np
SIDE = ['clav', 'delt', 'uarm', 'elbow', 'farm', 'farmH', 'farmT', 'hand', 'hipH', 'thigh', 'kneeH', 'shin', 'foot']
BONES = ['pelvis', 'chest', 'head'] + ['R.' + b for b in SIDE] + ['L.' + b for b in SIDE]
def bones(P, W, names, J, top=4):
    n = len(P); w = {k: W[:, i].copy() for i, k in enumerate(names)}; sd = P[:, 2] >= 0; Q = np.stack([P[:, 0], P[:, 1], np.abs(P[:, 2])], 1)
    w['shin'] += w.pop('foot'); w['farm'] += w.pop('hand'); G = np.zeros((n, len(BONES)), np.float32); h = {}
    def pair(A, b, k=1.):
        a = sum(w[k_] for k_ in A); m = 2 * np.minimum(a, w[b]) * k; r = np.where(a > 1e-6, (a - m / 2) / np.maximum(a, 1e-6), 1)
        for k in A: w[k] = w[k] * r
        w[b] = w[b] - m / 2; return m
    ds = np.linalg.norm(Q - J['shoulder'], axis=1); h['delt'] = pair(['chest', 'clav'], 'uarm', np.clip((17 - ds) / 7, 0, 1)); h['hipH'] = pair(['pelvis', 'chest'], 'thigh'); h['kneeH'] = pair(['thigh'], 'shin'); h['elbow'] = pair(['uarm'], 'farm')
    d = J['wrist'] - J['elbow']; t = np.clip(((Q - J['elbow']) @ d) / (d @ d), 0, 1); a = np.clip((t - .12) / .43, 0, 1); b = np.clip((t - .55) / .4, 0, 1)
    f = w.pop('farm'); w['farm'] = f * (1 - a); w['farmH'] = f * a * (1 - b); w['farmT'] = f * b; w.update(h)
    for k in ('pelvis', 'chest', 'head'): G[:, BONES.index(k)] = w.pop(k)
    for k, v in w.items(): G[np.arange(n), np.where(sd, BONES.index('R.' + k), BONES.index('L.' + k))] = v
    # franja central: reparte a los dos lados para que no se abra una línea al medio
    s = np.clip(.5 + P[:, 2] / 5., 0, 1); s = s * s * (3 - 2 * s)
    for k in ('clav', 'delt', 'hipH', 'thigh'):
        r, l = BONES.index('R.' + k), BONES.index('L.' + k); v = G[:, r] + G[:, l]; G[:, r] = v * s; G[:, l] = v * (1 - s)
    I = np.argsort(-G, 1)[:, :top]; X = np.take_along_axis(G, I, 1); X /= np.maximum(X.sum(1, keepdims=True), 1e-6); return I.astype(np.uint8), X.astype(np.float32)
def normals(V, F):
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; fn = np.cross(b - a, c - a); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9); N = np.zeros_like(V, dtype=np.float64)
    def ang(p, q, r): u, v = q - p, r - p; return np.arccos(np.clip((u * v).sum(1) / np.maximum(np.linalg.norm(u, axis=1) * np.linalg.norm(v, axis=1), 1e-9), -1, 1))
    for i, w in ((0, ang(a, b, c)), (1, ang(b, c, a)), (2, ang(c, a, b))): np.add.at(N, F[:, i], fn * w[:, None])
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
