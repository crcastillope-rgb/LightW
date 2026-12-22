"""Zapatilla derecha: horma a partir del pie real, suavizada, con suela y calceta. Marco: origen en el tobillo, +X punta, +Y arriba, +Z hacia afuera."""
import numpy as np
from vdb import openvdb as vdb
from bp import stl
from scipy import ndimage as ndi
from skimage import measure
J = np.load('/tmp/src3d/joints.npy', allow_pickle=True).item(); an = J['ankle'] / 10
P, F = stl('FMA7163'); P = P / 10; keep = (P[F] [:, :, 2].max(1) < 17) & (P[F][:, :, 0].max(1) < 0); F = F[keep]; u, inv = np.unique(F, return_inverse=True); P = P[u]; F = inv.reshape(-1, 3)
Q = np.stack([-(P[:, 1] - an[1]), P[:, 2] - an[2], -(P[:, 0] - an[0])], 1)
low = Q[Q[:, 1] < -4]; heel = low[low[:, 0] < np.percentile(low[:, 0], 12)].mean(0); toe = low[low[:, 0] > np.percentile(low[:, 0], 90)].mean(0); a = np.arctan2(toe[2] - heel[2], toe[0] - heel[0]); print('giro del pie', np.degrees(a).round(1), 'largo', np.ptp(low[:, 0]).round(1), 'alto', Q[:, 1].min().round(2))
c, s = np.cos(-a), np.sin(-a); Q = np.stack([Q[:, 0] * c - Q[:, 2] * s, Q[:, 1] * np.where(Q[:, 1] < 0, .74, 1.0), Q[:, 0] * s + Q[:, 2] * c], 1); Q[:, 0] *= 1.02
np.save('/tmp/src3d/footyaw.npy', a)
h = .11; lo = np.array([-9., -7.5, -7.5]); hi = np.array([21.5, 10., 7.5]); n = np.round((hi - lo) / h).astype(int) + 1
from volume import H, LO
skin = np.load('/tmp/src3d/skin.npy').astype(np.float32)
gx, gy_, gz = np.meshgrid(*[lo[i] + np.arange(n[i]) * h for i in range(3)], indexing='ij'); gx = gx / 1.02; gy_ = np.where(gy_ < 0, gy_ / .74, gy_); c2, s2 = np.cos(a), np.sin(a); ax_, az_ = gx * c2 - gz * s2, gx * s2 + gz * c2
B = np.stack([an[0] - az_, an[1] - ax_, an[2] + gy_]); phi = ndi.map_coordinates(skin, [(B[i] - LO[i]) / H for i in range(3)], order=1, mode='nearest').astype(np.float32); del gx, gy_, gz, ax_, az_, B
X, Y, Zz = [lo[i] + np.arange(n[i]) * h for i in range(3)]; X3 = X[:, None, None]; Y3 = Y[None, :, None]; Z3 = Zz[None, None, :]
g0 = -7.7 * .74; gy = g0 - 1.35   # suelo de la suela
def smin(a, b, k): t = np.clip(.5 + .5 * (a - b) / k, 0, 1); return a * (1 - t) + b * t - k * t * (1 - t)
def smax(a, b, k): return -smin(-a, -b, k)
up = ndi.gaussian_filter(phi, 6.5) - .55                       # horma lisa, sin dedos
box = np.sqrt(((X3 - 11.2) / 6.0) ** 2 + ((Y3 - (g0 + 1.6)) / 2.7) ** 2 + ((Z3 - .25) / 4.35) ** 2) * 2.7 - 2.7; up = smin(up, box, 1.2)
col = Y3 - np.interp(X, [-7, -3, 1.5, 4], [2.6, 1.3, 1.5, 3.2])[:, None, None]; upper = smax(up, col, .45)
iy = lambda v: int(round((v - lo[1]) / h)); foot2 = (up[:, iy(g0 + .2):iy(g0 + 3.0), :].min(1)); foot2 = ndi.gaussian_filter(foot2, 5) - .28
spring = np.interp(X, [-8, -5, 8, 14, 20], [.25, 0, 0, .35, 1.5])[:, None, None]; topy = np.interp(X, [-8, -2, 8, 16], [2.5, 2.2, 1.55, 1.5])[:, None, None]
sole = smax(np.broadcast_to(foot2[:, None, :], n) + np.where(Y3 < gy + 1, .0, 0), np.maximum(gy + spring - Y3, Y3 - (gy + topy + spring * .7)), .35)
sock = smax(ndi.gaussian_filter(phi, 4) - .22, np.maximum(Y3 - 8.6, .3 - Y3), .2)
fill = smax(np.broadcast_to(foot2[:, None, :] + .42, n), np.maximum(gy + .6 + spring - Y3, Y3 - (g0 + 1.3 + spring * .6)), .5); upper = smin(upper, fill, .7)
# el forro interior se corta donde manda la suela
upper = np.maximum(upper, -(sole + .02)); 
def tri(D, k): V, F, _, _ = measure.marching_cubes(np.pad(D, 1, constant_values=2.), 0.); V = (V - 1) * h + lo; import fast_simplification as fs; V, F = fs.simplify(V.astype(np.float32), F[:, ::-1].astype(np.int32) if False else F.astype(np.int32), max(0, 1 - k / len(F))); a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; F = F if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() > 0 else F[:, ::-1]; return V, F
out = {}
for nme, D, k in (('upper', upper, 9000), ('sole', sole, 6000), ('sock', sock, 5000)):
    V, T = tri(D, k); out[nme + 'V'] = V; out[nme + 'F'] = T; print(nme, len(V), len(T), V.min(0).round(2), V.max(0).round(2))
np.savez('/tmp/src3d/shoe.npz', ground=gy, **out)
