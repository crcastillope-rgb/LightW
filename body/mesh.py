"""Del campo de distancia a la malla final del maniquí (body.bin).
Pasos: forma → superficie → suavizado → menos triángulos → músculo, hueso y sombra de pliegue por vértice.
Uso (desde la raíz del repo): gcc -O3 -march=native -ffast-math -o body/sdf body/sdf.c -lm && python3 body/mesh.py
(Con esas opciones sale idéntico al body.js actual; en otro procesador pueden cambiar decimales mínimos.)
Escribe body/body.bin y src/body.js (el que usa la app). Después: python3 build.py"""
import subprocess, struct, sys, json, math, os, base64, tempfile
import numpy as np
from scipy import sparse
from skimage import measure
import fast_simplification as fs
import spec
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SDF, LAB = os.path.join(tempfile.gettempdir(), 'lightw_sdf.f32'), os.path.join(tempfile.gettempdir(), 'lightw_lab.u16')

H = float(sys.argv[1]) if len(sys.argv) > 1 else .35
TARGET = int(sys.argv[2]) if len(sys.argv) > 2 else 52000
X0, Y0, Z0, X1, Y1, Z1 = -16, -2, -58, 21, 171, 58
nx, ny, nz = int((X1 - X0) / H) + 1, int((Y1 - Y0) / H) + 1, int((Z1 - Z0) / H) + 1

RS = spec.build(); spec.write_bin('prims.bin')
subprocess.run(['./sdf', 'prims.bin', str(X0), str(Y0), str(Z0), str(H), str(nx), str(ny), str(nz), SDF, LAB], check=True)
vol = np.fromfile(SDF, np.float32).reshape(nx, ny, nz)
V, F, _, _ = measure.marching_cubes(vol, 0.0, spacing=(H, H, H))
V += np.array([X0, Y0, Z0])
if np.einsum('ij,ij->i', V[F[:, 0]], np.cross(V[F[:, 1]], V[F[:, 2]])).sum() < 0: F = F[:, ::-1].copy()   # caras hacia afuera
print('marching cubes', len(V), len(F))


def adjacency(n, F):
    i = np.concatenate([F[:, 0], F[:, 1], F[:, 2], F[:, 1], F[:, 2], F[:, 0]])
    j = np.concatenate([F[:, 1], F[:, 2], F[:, 0], F[:, 0], F[:, 1], F[:, 2]])
    A = sparse.coo_matrix((np.ones(len(i)), (i, j)), shape=(n, n)).tocsr(); A.data[:] = 1
    d = np.asarray(A.sum(1)).ravel(); d[d == 0] = 1
    return sparse.diags(1 / d) @ A


def taubin(V, F, it=8, lam=.5, mu=-.53):
    L = adjacency(len(V), F)
    for _ in range(it):
        V = V + lam * (L @ V - V); V = V + mu * (L @ V - V)
    return V


V = taubin(V, F, 6)
red = max(0., 1 - TARGET / len(F))
V, F = fs.simplify(V.astype(np.float32), F.astype(np.int32), target_reduction=red)
V = V.astype(np.float64); F = F.astype(np.int64)
V = taubin(V, F, 3, .35, -.36)
print('final', len(V), 'vértices', len(F), 'triángulos')


def normals(V, F):
    N = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(3): np.add.at(N, F[:, k], fn)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)


N = normals(V, F)


# ---------- distancia a cada forma, por vértice ----------
TS = np.array([[-10,3.5,6.5,10],[-6,6.5,9.2,14.2],[-2,7.6,9.6,15.0],[2,8.0,9.2,15.0],[8,8.5,8.4,14.4],[14,8.8,7.9,14.0],[20,9.0,8.3,14.4],
  [26,9.8,9.0,15.4],[32,10.8,9.4,16.6],[38,11.0,9.5,17.2],[43,10.0,9.0,16.6],[47,8.2,7.8,14.2],[51,6.0,6.2,10.0],[54,4.8,5.0,6.6],[56,4.4,4.6,5.8]])


def torso(P):
    s = P[:, 1] - 86; sc = np.clip(s, TS[0, 0], TS[-1, 0]); i = np.clip(np.searchsorted(TS[:, 0], sc) - 1, 0, len(TS) - 2)
    t = (sc - TS[i, 0]) / (TS[i + 1, 0] - TS[i, 0]); i0 = np.maximum(i - 1, 0); i3 = np.minimum(i + 2, len(TS) - 1)
    def cr(c):
        p0, p1, p2, p3 = TS[i0, c], TS[i, c], TS[i + 1, c], TS[i3, c]
        return .5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)
    f, b, w = cr(1), cr(2), cr(3); a = np.where(P[:, 0] > 0, f, b); n = 2.15
    ux = np.abs(P[:, 0]) / a + 1e-9; uz = np.abs(P[:, 2]) / w + 1e-9; r = (ux ** n + uz ** n) ** (1 / n)
    gx = r ** (1 - n) * ux ** (n - 1) / a; gz = r ** (1 - n) * uz ** (n - 1) / w
    d = (r - 1) / np.maximum(np.hypot(gx, gz), 1e-6)
    return np.maximum(d, np.maximum(TS[0, 0] - s, s - TS[-1, 0]))


def dist(p, P):
    if p['t'] == 3:
        return torso(P)
    if p['t'] == 0:
        l = (P - p['c']) @ p['R']   # mundo → local (R columnas = ejes)
        r = p['r']; k0 = np.linalg.norm(l / r, axis=1); k1 = np.linalg.norm(l / (r * r), axis=1)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
    a, b = p['a'], p['b']
    if p['t'] == 1:
        ba = b - a; h = np.clip(((P - a) @ ba) / (ba @ ba), 0, 1)
        return np.linalg.norm(P - a - h[:, None] * ba, axis=1) - p['r']
    ba = b - a; h = np.clip(((P - a) @ ba) / (ba @ ba), 0, 1)        # cono: aproximación lineal del radio
    return np.linalg.norm(P - a - h[:, None] * ba, axis=1) - (p['ra'] + (p['rb'] - p['ra']) * h)


D = np.stack([dist(p, V) for p in spec.P], 1)              # (n, primitivas)
G = np.array([p['g'] for p in spec.P]); PART = np.array([p['part'] for p in spec.P]); MU = np.array([p['m'] for p in spec.P])
best = D.argmin(1); grp = G[best]; part = PART[best]
# músculo: cuánto domina cada músculo cerca del vértice (bordes suaves)
dmin = D.min(1); NM = len(spec.MUSCLES)
MW = np.zeros((len(V), NM))
for m in range(1, NM):
    cols = np.where(MU == m)[0]
    if len(cols): MW[:, m] = np.clip(1 - (D[:, cols].min(1) - dmin) / .9, 0, 1)
L = adjacency(len(V), F)
for _ in range(2): MW = .5 * MW + .5 * (L @ MW)
top = np.argsort(-MW, 1)[:, :2]; tw = np.take_along_axis(MW, top, 1)
top[tw < .02] = 0; tw[tw < .02] = 0

# ---------- huesos: 0 pelvis 1 pecho 2 cabeza | der: 3 muslo 4 pierna 5 pie 6 brazo 7 antebrazo | izq: 8..12 ----------
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def along(a, b, P): d = b - a; return (P - a) @ (d / np.linalg.norm(d))
W = np.zeros((len(V), 13))
y = V[:, 1]
tor = grp == 0
hd = ss(137.5, 143.5, y); ch = ss(100, 118, y)
W[tor, 2] = hd[tor]; W[tor, 1] = ((1 - hd) * ch)[tor]; W[tor, 0] = ((1 - hd) * (1 - ch))[tor]
for s, base in ((1, 3), (-1, 8)):
    ga, gl = (1, 3) if s > 0 else (2, 4)
    # pierna
    m = (grp == gl) & (part == 4); t = along(RS[('hip', s)], RS[('kn', s)], V)
    pel = 1 - ss(-5, 7, t); sh = ss(37, 45, t)
    W[m, 0] = pel[m]; W[m, base + 1] = sh[m]; W[m, base] = np.clip(1 - pel - sh, 0, 1)[m]
    m = (grp == gl) & (part == 5); t = along(RS[('kn', s)], RS[('an', s)], V)
    th = 1 - ss(-3, 4, t); ft = ss(37, 41, t)
    W[m, base] = th[m]; W[m, base + 2] = ft[m]; W[m, base + 1] = np.clip(1 - th - ft, 0, 1)[m]
    m = (grp == gl) & (part == 6); W[m, base + 2] = 1
    # brazo
    m = (grp == ga) & (part == 2); t = along(RS[('sh', s)], RS[('el', s)], V)
    c = 1 - ss(-3, 9, t); fa = ss(25, 32, t)
    W[m, 1] = c[m]; W[m, base + 4] = fa[m]; W[m, base + 3] = np.clip(1 - c - fa, 0, 1)[m]
    m = (grp == ga) & (part == 3); t = along(RS[('el', s)], RS[('ha', s)], V)
    ua = 1 - ss(-3, 3, t); W[m, base + 3] = ua[m]; W[m, base + 4] = (1 - ua)[m]
for _ in range(3): W = .5 * W + .5 * (L @ W)
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
bi = np.argsort(-W, 1)[:, :4]; bw = np.take_along_axis(W, bi, 1); bw /= bw.sum(1, keepdims=True)

# ---------- sombra de pliegues (AO) leyendo el campo de distancia ----------
def sample(P):
    g = (P - np.array([X0, Y0, Z0])) / H; i0 = np.floor(g).astype(int); f = g - i0
    i0 = np.clip(i0, 0, [nx - 2, ny - 2, nz - 2]); out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
                out = out + w * vol[i0[:, 0] + dx, i0[:, 1] + dy, i0[:, 2] + dz]
    return out
occ = np.zeros(len(V))
for i, h in enumerate((.6, 1.2, 2.0, 3.0, 4.2)):
    occ += (max(0, 1) * np.clip(h - sample(V + N * h), 0, None) / h) * (.5 ** i)
ao = np.clip(1 - .9 * occ, .35, 1)
for _ in range(2): ao = .5 * ao + .5 * (L @ ao)

# ---------- guardar ----------
lo = V.min(0); hi = V.max(0); q = np.round((V - lo) / (hi - lo) * 65535).astype(np.uint16)
with open('body.bin', 'wb') as f:
    f.write(b'LWB1'); f.write(struct.pack('<II', len(V), len(F)))
    f.write(struct.pack('<6f', *lo, *hi))
    f.write(q.tobytes())
    f.write(bi.astype(np.uint8).tobytes())
    f.write(np.round(bw * 255).astype(np.uint8).tobytes())
    f.write(top.astype(np.uint8).tobytes())
    f.write(np.round(tw * 255).astype(np.uint8).tobytes())
    f.write(np.round(ao * 255).astype(np.uint8).tobytes())
    f.write(F.astype(np.uint16 if len(V) < 65536 else np.uint32).tobytes())
print('body.bin', os.path.getsize('body.bin') // 1024, 'KB')
# la app lo carga como módulo de JavaScript (el hosting de artefactos no sirve .bin)
with open('body.bin', 'rb') as f: b64 = base64.b64encode(f.read()).decode()
with open(os.path.join('..', 'src', 'body.js'), 'w', encoding='utf-8') as f:
    f.write('// Cuerpo esculpido de LightW (malla, huesos, músculos y sombras), codificado en base64.\nexport default "' + b64 + '";\n')
print('src/body.js listo')
