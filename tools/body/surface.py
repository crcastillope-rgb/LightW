"""2) Cierra huecos, marca surcos entre músculos y saca la superficie (malla fina)."""
import numpy as np, time, sys
from scipy import ndimage as ndi
from skimage import measure
from volume import H, LO, N, M, NAMES
t0 = time.time()
Z = np.load('/tmp/src3d/vol.npz'); D1, D2, L = Z['D1'], Z['D2'], Z['L']; X0 = int(round((0 - LO[0]) / H))   # columna de x=0
LUT = np.array([0] + [NAMES.index(m[0]) for m in M], np.uint8)
def close(S, r, sym):
    if sym: S = np.concatenate([S[:X0 + 1], S[:X0][::-1]], 0)
    p = int(r / H) + 3; S = np.pad(S, p)
    dil = ndi.distance_transform_edt(~S) * H <= r; C = ndi.distance_transform_edt(dil) * H > r; C |= S
    C = ndi.binary_fill_holes(C)
    phi = (ndi.distance_transform_edt(~C) - ndi.distance_transform_edt(C)) * H; phi = ndi.gaussian_filter(phi.astype(np.float32), 1.6)
    phi = phi[p:-p, p:-p, p:-p]
    if sym: phi = phi[:N[0]] if phi.shape[0] >= N[0] else phi
    return phi
deep = np.load('/tmp/src3d/skin.npy')[:, :N[1], :N[2]].astype(np.float32) < -3.0   # el interior del cuerpo va macizo
core = np.full(N, 9., np.float32)
for k, r, sym in (('T', 2.4, True), ('A', .9, False), ('Lg', 1.1, False)):
    g = np.where(deep, -1., Z[k]) if sym else Z[k]; bb = np.argwhere(g < 0); a = np.maximum(bb.min(0) - 12, 0); b = np.minimum(bb.max(0) + 13, N); 
    if sym: a[0] = 0; b[0] = N[0]
    s = tuple(slice(x, y) for x, y in zip(a, b)); phi = close(g[s] < 0, r, sym); core[s] = np.minimum(core[s], phi); print(k, round(time.time() - t0), 's')
# ingle: cierra el hueco entre el abdomen y los muslos
zi = [int((v - LO[2]) / H) for v in (62, 108)]; g = np.where(deep, -1., np.minimum(np.minimum(Z['T'], Z['Lg']), 9))[:, :, zi[0]:zi[1]]; bb = np.argwhere(g < 0); a = np.maximum(bb.min(0) - 12, 0); b = np.minimum(bb.max(0) + 13, g.shape); a[0] = 0; b[0] = N[0]; a[2] = 0; b[2] = g.shape[2]
q = tuple(slice(i, j) for i, j in zip(a, b)); phi = close(g[q] < 0, 3.4, True); zc = np.arange(g.shape[2]) * H + 62; w = np.clip(np.minimum((zc - 74) / 4, (100 - zc) / 4), 0, 1)
core[:, :, zi[0]:zi[1]][q] = np.minimum(core[:, :, zi[0]:zi[1]][q], phi - .02 + (1 - w[a[2]:b[2]])[None, None] * 4); print('ingle', round(time.time() - t0), 's')
# piel: relleno por dentro del torso y el cuello (evita agujeros) y cabeza lisa sin rostro
skin = np.load('/tmp/src3d/skin.npy').astype(np.float32); NY, NZ = skin.shape[1], skin.shape[2]
def ext(A, v): return np.pad(A, ((0, 0), (0, NY - A.shape[1]), (0, NZ - A.shape[2])), constant_values=v)
D1, D2, L, core = ext(D1, 9.), ext(D2, 9.), ext(L, 0), ext(core, 9.)
x = LO[0] + np.arange(N[0]) * H; y = LO[1] + np.arange(NY) * H; z = LO[2] + np.arange(NZ) * H
XX, ZZ = np.meshgrid(x, z, indexing='ij')
# solo torso y cuello, y desde encima de la ingle
inset = np.interp(z, [98, 106, 122, 128, 140, 150], [7, 1.75, 1.6, 1.3, 1.1, .7])[None, None, :] + np.clip((-x - 17.5) / 2, 0, 1)[:, None, None] * 6
core = np.minimum(core, skin + inset)
# cabeza: la piel muy suavizada pierde nariz, ojos, boca y orejas
i0 = int((136 - LO[2]) / H); hs = np.pad(skin[:, :, i0:], ((0, 40), (0, 0), (0, 0)), mode='reflect') if False else skin[:, :, i0:]
X0 = int(round((0 - LO[0]) / H)); hs = np.concatenate([hs[:X0 + 1], hs[:X0][::-1]], 0)
hb = ndi.gaussian_filter(np.clip(hs, -9, 9), (7.5, 7.5, 7.0)); hb2 = ndi.gaussian_filter(np.clip(hs, -9, 9), (3.5, 3.5, 3.5))
yy = y[None, :, None]; face = np.clip((-11.5 - yy) / 3, 0, 1)   # más suave por delante (rostro)
head = (hb * face + hb2 * (1 - face)) if True else hb
hb3 = ndi.gaussian_filter(np.clip(hs, -9, 9), (15, 14, 17)) - 1.05; zz = z[i0:][None, None, :]
fm = np.clip((-11.0 - yy) / 4, 0, 1) * np.clip((zz - 138) / 3, 0, 1) * np.clip((160 - zz) / 5, 0, 1); fm = fm * fm * (3 - 2 * fm)
head = (hb - .32) * (1 - fm) + hb3 * fm
head = head[:N[0]]; top = np.interp(z[i0:], [136, 141, 146, 149], [3.2, 1.5, .35, 0.])[None, None, :]
HD = np.full(core.shape, 9., np.float32); HD[:, :, i0:] = head + top
# surcos: donde dos músculos distintos quedan a la misma distancia
gap = np.clip(D2 - D1, 0, 9); D = D1 + .2 * np.exp(-(gap / .3) ** 2)
def smin(a, b, k):
    h = np.clip(.5 + .5 * (a - b) / k, 0, 1); return a * (1 - h) + b * h - k * h * (1 - h)
S = smin(core + .16, D, .22); S = smin(S, HD, 1.1)
S = ndi.gaussian_filter(np.clip(S, -1.2, 1.2), .55)
from volume import sdf
def near(id, pad=9.):
    r = sdf(id, 8); A = np.full(S.shape, pad, np.float32)
    if r: A[tuple(slice(x, y + 1) for x, y in zip(r[0], r[1]))] = r[2]
    return A
lim = np.where(ZZ[:, None, :] > 96, 1.5, .45); lab = np.where((D1 < core + lim) & (D1 < HD + .3), LUT[L], 0).astype(np.uint8); ID = NAMES.index
YY = y[None, :, None]; XA = -x[:, None, None]
rec = near('FMA13377'); lab[(lab == ID('oblicuos')) & (rec < 1.0) & (YY < -14)] = ID('recto_abd')
er = np.minimum(np.minimum(near('FMA22740'), near('FMA22751')), near('FMA22779')); wd = np.interp(z, [88, 94, 104, 116, 121], [5.2, 6.4, 5.4, 2.6, 0.])[None, None, :]
lab[np.isin(lab, [ID('dorsal'), 0]) & (er < 1.6) & (XA < wd) & (YY > -9)] = ID('lumbar')
np.savez('/tmp/src3d/surf_vol.npz', S=S, lab=lab, core=core.astype(np.float16), part=np.where(D1 < 1, L, 0).astype(np.uint8))
print('listo', round(time.time() - t0), 's')
