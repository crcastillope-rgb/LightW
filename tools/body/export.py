"""6) Empaqueta el maniquí para la app: geometría (athlete.js) y mapas (athlete-maps.webp, athlete-id.png)."""
import numpy as np, base64, json, struct, os, sys
from PIL import Image
from scipy.spatial import cKDTree
from skin import bones, normals, BONES
from volume import NAMES
OUT = sys.argv[1] if len(sys.argv) > 1 else 'public'; os.makedirs(OUT, exist_ok=True)
J = np.load('/tmp/src3d/rest.npy', allow_pickle=True).item(); Z = np.load('/tmp/src3d/low.npz'); H = np.load('/tmp/src3d/hi_cut.npz'); V, F, UV, src = Z['V'].astype(np.float64), Z['F'], Z['UV'], Z['src']
UV = np.stack([UV[:, 0], 1 - UV[:, 1]], 1)   # fila 0 = arriba en la imagen
_, k = cKDTree(H['P']).query(V); I, X = bones(V, H['W'][k], list(H['names']), J)
nu = src.max() + 1; first = np.zeros(nu, int); first[src] = np.arange(len(src)); N = normals(V[first], src[F])[src]
def oct16(N):
    p = N[:, :2] / np.abs(N).sum(1, keepdims=True); m = N[:, 2] < 0; q = p.copy(); q[m] = (1 - np.abs(p[m][:, ::-1])) * np.where(p[m] >= 0, 1, -1); return np.round(np.clip(q, -1, 1) * 32767).astype('<i2')
parts = []; lay = {}
def put(name, a, comps, extra=None): lay[name] = {'n': len(a), 'c': comps, 't': str(a.dtype), 'o': sum(len(p) for p in parts), **(extra or {})}; b = a.tobytes(); parts.append(b + b'\0' * (-len(b) % 4))
def mesh(name, V, F, N=None, UV=None, I=None, X=None):
    lo, hi = V.min(0), V.max(0); put(name + '.pos', np.round((V - lo) / (hi - lo) * 65535).astype('<u2'), 3, {'lo': lo.round(5).tolist(), 'hi': hi.round(5).tolist()}); put(name + '.nor', oct16(N if N is not None else normals(V, F)), 2)
    if UV is not None: put(name + '.uv', np.round(np.clip(UV, 0, 1) * 65535).astype('<u2'), 2)
    if I is not None: put(name + '.bi', I, 4); q = np.round(X * 255).astype(int); q[:, 0] += 255 - q.sum(1); put(name + '.bw', q.astype(np.uint8), 4)
    put(name + '.idx', F.astype('<u2').ravel() if len(V) < 65536 else F.astype('<u4').ravel(), 1)
mesh('body', V, F, N, UV, I, X)
import fast_simplification as fs
hd = np.load('/tmp/src3d/hands.npz'); q = hd['quads']; T = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
for n in ('grip', 'open', 'loose'):
    P = hd[n].astype(np.float64) * .94; P[:, 0] *= -1   # X hacia el meñique: marco diestro para la mano derecha
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; ok = np.einsum('ij,ij->i', a, np.cross(b, c)).sum() > 0; mesh('hand_' + n, P, T if ok else T[:, ::-1])
sh = np.load('/tmp/src3d/shoe.npz')
for n, k in (('upper', 4200), ('sole', 2200), ('sock', 1200)):
    P, G = fs.simplify(sh[n + 'V'].astype(np.float32), sh[n + 'F'].astype(np.int32), 1 - k / len(sh[n + 'F'])); P = P.astype(np.float64)
    if n == 'sock': k = np.clip((P[:, 1] - 1.5) / 7, 0, 1); c = P[P[:, 1] > 5].mean(0); r = 1 - .17 * k * k * (3 - 2 * k); P[:, 0] = c[0] + (P[:, 0] - c[0]) * r; P[:, 2] = c[2] + (P[:, 2] - c[2]) * r
    mesh('shoe_' + n, P, G)
meta = {'v': 2, 'bones': BONES, 'joints': {k: np.round(v, 3).tolist() for k, v in J.items()}, 'ground': round(float(sh['ground']), 3), 'footyaw': round(float(np.load('/tmp/src3d/footyaw.npy')), 4), 'muscles': NAMES, 'layout': lay}
bin_ = b''.join(parts); open(OUT + '/athlete.js', 'w').write('// Maniquí anatómico de LightW. Músculos derivados de BodyParts3D, (c) The Database Center for Life Science, CC BY-SA 2.1 Japan.\n// Manos: MakeHuman/MPFB (CC0). Ver CREDITOS.md.\nexport const meta=' + json.dumps(meta, separators=(',', ':')) + ';\nexport const data="' + base64.b64encode(bin_).decode() + '";\n')
print('athlete.js', os.path.getsize(OUT + '/athlete.js') // 1024, 'KB', 'verts', len(V), 'tris', len(F))
S = 1536; nm = np.load('/tmp/src3d/bake_normal.npy'); ao = np.load('/tmp/src3d/bake_ao.npy'); cid = np.load('/tmp/src3d/bake_id.npy')
def tile(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'L').resize((S, S), Image.LANCZOS)
A = Image.new('L', (2 * S, 2 * S), 128); A.paste(tile(nm[..., 0]), (0, 0)); A.paste(tile(nm[..., 1]), (S, 0)); A.paste(tile(ao[..., 0]), (0, S)); A.convert('RGB').save(OUT + '/athlete-maps.webp', quality=82, method=6)
idm = np.round(cid[..., 0] * 64).astype(np.uint8); print('músculos en el mapa', sorted(set(np.unique(idm))))
Image.fromarray(idm[::2, ::2], 'L').save(OUT + '/athlete-id.png', optimize=True); print('mapas', os.path.getsize(OUT + '/athlete-maps.webp') // 1024, 'KB; id', os.path.getsize(OUT + '/athlete-id.png') // 1024, 'KB')
