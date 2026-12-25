"""8) Cuello: separa el frente (esternocleidomastoideo) de la nuca (extensores) en el mapa de músculos.
Se corre una sola vez, después de fix.py: python3 tools/body/neck.py public"""
import sys, json, base64, re, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
out = sys.argv[1]; T = open(out + '/athlete.js', encoding='utf-8').read(); meta = json.loads(re.search(r'export const meta=(.*?);\nexport', T, re.S)[1]); raw = base64.b64decode(re.search(r'export const data="(.*?)"', T, re.S)[1]); L = meta['layout']; M = meta['muscles']
if 'cuello_post' in M: sys.exit('ya está separado')
def get(k): l = L[k]; return np.frombuffer(raw, dtype='<' + {'uint16': 'u2', 'int16': 'i2', 'uint8': 'u1', 'uint32': 'u4'}[l['t']], count=l['n'] * l['c'], offset=l['o']).reshape(l['n'], l['c'])
l = L['body.pos']; lo, hi = np.array(l['lo']), np.array(l['hi']); V = lo + get('body.pos') / 65535 * (hi - lo); F = get('body.idx').reshape(-1, 3).astype(int); UV = get('body.uv') / 65535
I = np.array(Image.open(out + '/athlete-id.png')); Z = I.shape[0]; X = np.full((Z, Z, 3), np.nan, np.float32)
for f in F[(V[F][:, :, 1] > 128).any(1)]:   # posición en el cuerpo de cada punto del mapa, solo del pecho hacia arriba
    a, b, c = UV[f] * Z - .5; q = np.array([a, b, c]); x0, y0 = np.maximum(np.floor(q.min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int), Z - 1); gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if abs(d) < 1e-9 or not gx.size: continue
    u = ((gx - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (gy - a[1])) / d; v = ((b[0] - a[0]) * (gy - a[1]) - (gx - a[0]) * (b[1] - a[1])) / d; m = (u > -.03) & (v > -.03) & (u + v < 1.03); X[gy[m], gx[m]] = ((1 - u - v)[..., None] * V[f[0]] + u[..., None] * V[f[1]] + v[..., None] * V[f[2]])[m]
x, y, z = X[..., 0], X[..., 1], np.abs(X[..., 2]); inn = ~np.isnan(x); front = M.index('cuello'); M[front] = 'cuello_ant'; M.append('cuello_post'); back = len(M) - 1
trap = M.index('trap_sup'); I[inn & (I == front) & (y > 146)] = 0
# de lado, el esternocleidomastoideo va del esternón a detrás de la oreja
A, B = np.array([.6, 143.5]), np.array([-4.2, 151.2]); d = B - A; t = np.clip(((x - A[0]) * d[0] + (y - A[1]) * d[1]) / (d @ d), 0, 1); w = np.hypot(x - A[0] - t * d[0], y - A[1] - t * d[1]); side = (x - A[0]) * d[1] - (y - A[1]) * d[0]   # side < 0: detrás de esa línea
I[inn & (I == 0) & (z > 2.5) & (y > 142) & (w < 1.75 - .5 * t)] = front
# la nuca: detrás de esa línea, del borde del trapecio hasta la base del cráneo
top = 148 + 1.9 * np.clip((x + 9) / 5, 0, 1)
low = 142.2 - .1 * np.clip(z - 3, 0, 6); I[inn & (side < 0) & (z < 8.2) & (y > low) & (((I == 0) & (y < top)) | (I == trap))] = back
I[inn & (I == 0) & (side < 0) & (x < 2) & (y < 146) & (y > 138) & (z < 9.5)] = back
q = X[inn & (y > 130)]; tr = cKDTree(q); k = inn & (y > 130)
for _ in range(3):   # borde parejo: cada punto toma lo que más se repite a su alrededor
    t = I[k]; nb = t[tr.query(q, 41, workers=2)[1]]; n = np.zeros((len(t), 40), np.uint8); r = np.arange(len(t))
    for j in range(nb.shape[1]): n[r, nb[:, j]] += 1
    w = n.argmax(1); s = np.isin(t, [0, front, back, trap]) & np.isin(w, [0, front, back, trap]); t = np.where(s, w, t); I[k] = t
# costuras: lo que queda fuera de las islas copia al vecino
from scipy import ndimage as ndi
g = ~inn & ndi.binary_dilation(k, iterations=5); e = ndi.distance_transform_edt(~k, return_distances=False, return_indices=True); I[g] = I[e[0][g], e[1][g]]
print('frente', int((I == front).sum()), 'nuca', int((I == back).sum())); Image.fromarray(I, 'L').save(out + '/athlete-id.png', optimize=True)
open(out + '/athlete.js', 'w', encoding='utf-8').write(T.replace(re.search(r'export const meta=(.*?);\nexport', T, re.S)[1], json.dumps(meta, separators=(',', ':'))))
