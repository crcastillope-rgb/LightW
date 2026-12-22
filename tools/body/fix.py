"""7) Retoques finales sobre lo ya empaquetado: cabeza lisa (sin nariz ni boca) y tobillo por dentro de la calceta.
Uso: python3 tools/body/fix.py carpeta_original carpeta_salida"""
import sys, json, base64, re, numpy as np
from PIL import Image, ImageDraw, ImageFilter
import cv2
src, out = sys.argv[1], sys.argv[2]; T = open(src + '/athlete.js', encoding='utf-8').read(); head = T[:T.index('export const meta=')]
meta = json.loads(re.search(r'export const meta=(.*?);\nexport', T, re.S)[1]); raw = bytearray(base64.b64decode(re.search(r'export const data="(.*?)"', T, re.S)[1])); L = meta['layout']
def get(k): l = L[k]; return np.frombuffer(raw, dtype='<' + {'uint16': 'u2', 'int16': 'i2', 'uint8': 'u1', 'uint32': 'u4'}[l['t']], count=l['n'] * l['c'], offset=l['o']).reshape(l['n'], l['c']).copy()
def put(k, a): b = a.tobytes(); raw[L[k]['o']:L[k]['o'] + len(b)] = b
def pos(n): l = L[n + '.pos']; lo, hi = np.array(l['lo']), np.array(l['hi']); return lo + get(n + '.pos') / 65535 * (hi - lo), lo, hi
def setpos(n, V, lo, hi): put(n + '.pos', np.round(np.clip((V - lo) / (hi - lo), 0, 1) * 65535).astype('<u2'))
def oct16(N):
    p = N[:, :2] / np.abs(N).sum(1, keepdims=True); m = N[:, 2] < 0; q = p.copy(); q[m] = (1 - np.abs(p[m][:, ::-1])) * np.where(p[m] >= 0, 1, -1); return np.round(np.clip(q, -1, 1) * 32767).astype('<i2')
def deoct(o):
    n = np.zeros((len(o), 3)); n[:, :2] = o / 32767; n[:, 2] = 1 - np.abs(n[:, :2]).sum(1); m = n[:, 2] < 0; a = n[m, :2].copy(); n[m, :2] = (1 - np.abs(a[:, ::-1])) * np.where(a >= 0, 1, -1); return n / np.linalg.norm(n, axis=1, keepdims=True)
V, lo, hi = pos('body'); F = get('body.idx').reshape(-1, 3).astype(int); N = deoct(get('body.nor').astype(float)); UV = get('body.uv') / 65535
u, w = np.unique(np.round(V, 3), axis=0, return_inverse=True); w = w.ravel(); W = np.zeros((len(u), 3)); np.add.at(W, w, V); cnt = np.bincount(w)[:, None]; W /= cnt; G = w[F]
# --- cabeza: se alisa solo la cara (adelante y bajo la frente), sin achicar el cráneo
e = np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]); e = np.unique(np.sort(e, 1), axis=0); e = e[e[:, 0] != e[:, 1]]; deg = np.bincount(e.ravel(), minlength=len(W))[:, None]
ss = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
k = (ss(W[:, 1], 141.5, 146) * ss(W[:, 0], 0.5, 4.5))[:, None]; P = W.copy()
for i in range(420):
    S = np.zeros_like(P); np.add.at(S, e[:, 0], P[e[:, 1]]); np.add.at(S, e[:, 1], P[e[:, 0]]); d = S / np.maximum(deg, 1) - P; P += k * d * (.6 if i % 2 == 0 else -.605)
print('cara: movimiento máximo', np.abs(P - W).max().round(2), 'cm')
# --- tobillo: bajo el borde de la calceta el cuerpo se mete hacia adentro
an = np.array(meta['joints']['ankle']); top = an[1] + 8.6
for s in (1, -1):
    m = (P[:, 1] < top + 5) & (P[:, 2] * s > 0); y = P[m, 1]; f = 1 - .3 * (1 - ss(y, top - .6, top + 4.2)); c = np.array([P[m & (P[:, 1] < top)][:, 0].mean(), P[m & (P[:, 1] < top)][:, 2].mean()]); P[m, 0] = c[0] + (P[m, 0] - c[0]) * f; P[m, 2] = c[1] + (P[m, 2] - c[1]) * f
V2 = P[w]; moved = np.linalg.norm(V2 - V, axis=1) > 1e-3
fn = np.cross(P[G[:, 1]] - P[G[:, 0]], P[G[:, 2]] - P[G[:, 0]]); vn = np.zeros_like(P); [np.add.at(vn, G[:, i], fn) for i in range(3)]; vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9); vn = vn[w]; t = (moved)[:, None]; N2 = np.where(t, vn, N); setpos('body', V2, lo, hi); put('body.nor', oct16(N2))
# --- calceta: el borde de arriba un poco más ancho que el tobillo
Sv, sl, sh = pos('shoe_sock'); q = ss(Sv[:, 1], 3, 8.6)[:, None]; c = Sv[Sv[:, 1] > 6].mean(0); r = 1 + .06 * q; Sv[:, [0, 2]] = c[[0, 2]] + (Sv[:, [0, 2]] - c[[0, 2]]) * r; setpos('shoe_sock', Sv, sl, sh)
# --- zapatilla: el forro no asoma por debajo de la suela
Uv, ul, uh = pos('shoe_upper'); Uv[:, 1] = np.maximum(Uv[:, 1], meta['ground'] + 1.1); setpos('shoe_upper', Uv, ul, uh)
open(out + '/athlete.js', 'w', encoding='utf-8').write(head + 'export const meta=' + json.dumps(meta, separators=(',', ':')) + ';\nexport const data="' + base64.b64encode(bytes(raw)).decode() + '";\n')
# --- mapas: en la cabeza no queda relieve ni sombra de rasgos
M = np.array(Image.open(src + '/athlete-maps.webp').convert('L')); S = M.shape[0] // 2; mask = np.zeros((S, S), np.uint8); hd = V[:, 1] > 143.5; T3 = F[hd[F].all(1)]
for t in T3: cv2.fillConvexPoly(mask, np.round(UV[t] * S).astype(np.int32), 255)
mask = cv2.GaussianBlur(cv2.dilate(mask, np.ones((5, 5), np.uint8)), (0, 0), 4).astype(np.float32) / 255
for (y, x), v in {(0, 0): 128, (0, 1): 128, (1, 0): 236}.items(): t = M[y * S:(y + 1) * S, x * S:(x + 1) * S]; M[y * S:(y + 1) * S, x * S:(x + 1) * S] = np.round(t * (1 - mask) + v * mask).astype(np.uint8)
Image.fromarray(M, 'L').convert('RGB').save(out + '/athlete-maps.webp', quality=82, method=6); print('listo', len(T3), 'triángulos de cabeza')
# --- músculos: la parte baja del glúteo venía sin nombre; se completa con glúteo mayor arriba del pliegue e isquiotibiales abajo
I = np.array(Image.open(src + '/athlete-id.png')); Z = I.shape[0]; X = np.full((Z, Z, 3), np.nan, np.float32); K = meta['muscles'].index
for f in F:
    q = UV[f] * Z - .5; x0, y0 = np.maximum(np.floor(q.min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int), Z - 1); gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); a, b, c = q; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if abs(d) < 1e-9 or not gx.size: continue
    u_ = ((gx - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (gy - a[1])) / d; v_ = ((b[0] - a[0]) * (gy - a[1]) - (gx - a[0]) * (b[1] - a[1])) / d; m = (u_ > -.03) & (v_ > -.03) & (u_ + v_ < 1.03); t = ((1 - u_ - v_)[..., None] * V[f[0]] + u_[..., None] * V[f[1]] + v_[..., None] * V[f[2]])[m]; X[gy[m], gx[m]] = t
# el mapa horneado mezcla números en los bordes (entre 0 y 12 aparecen 1, 2, 3…): esas líneas finas se botan y se rellenan con lo más cercano en 3D
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
inn = ~np.isnan(X[..., 0]); ok = np.zeros_like(inn); s3 = np.ones((3, 3), bool)
for k_ in np.unique(I):
    m = inn & (I == k_); o_ = ndi.binary_opening(m, s3); ok |= m & ndi.binary_dilation(o_, s3)
bad = inn & ~ok; I[bad] = I[ok][cKDTree(X[ok]).query(X[bad])[1]]; print('texeles limpiados', int(bad.sum()), 'de', int(inn.sum()))
x, y, z = X[..., 0], X[..., 1], np.abs(X[..., 2]); no = (I == 0) & (x < -1.5) & (z > .7) & (z < 16.5) & (y < 91) & (y > 60); fold = 72.5 - .28 * np.clip(z - 4, 0, 10)
I[no & (y >= fold)] = K('gluteo_mayor'); I[no & (y < fold) & (z > 9)] = K('isquio_lat'); I[no & (y < fold) & (z <= 9)] = K('isquio_med'); 
# bordes menos dentados: cada punto toma el músculo que más se repite a su alrededor
q_ = X[inn]; T_ = cKDTree(q_)
for _ in range(2):
    l_ = I[inn]; nb = l_[T_.query(q_, 49, workers=2)[1]]; c_ = np.zeros((len(l_), 40), np.uint8); r_ = np.arange(len(l_))
    for j in range(nb.shape[1]): c_[r_, nb[:, j]] += 1
    I[inn] = c_.argmax(1).astype(I.dtype)
# fuera de cada isla manda el músculo más cercano de esa isla: así no aparecen puntos en las uniones
out_ = np.isnan(x); D, (iy, ix) = ndi.distance_transform_edt(out_, return_indices=True); e_ = out_ & (D < 8); I[e_] = I[iy[e_], ix[e_]]
print('texeles completados', int(no.sum())); Image.fromarray(I, 'L').save(out + '/athlete-id.png', optimize=True)
