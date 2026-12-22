"""Piel: sirve de relleno por dentro del torso y de base para una cabeza lisa, sin rostro."""
import numpy as np, time
from vdb import openvdb as vdb
from bp import stl
from scipy import ndimage as ndi
from volume import H, LO, N
t0 = time.time()
LO2 = LO.copy(); N2 = np.array([N[0], N[1] + 12, int(round((170 - LO[2]) / H)) + 1])   # la cabeza sube hasta 170
P, F = stl('FMA7163'); P = P / 10
XF = vdb.createLinearTransform([[H,0,0,0],[0,H,0,0],[0,0,H,0],[LO2[0],LO2[1],LO2[2],1]])
g = vdb.FloatGrid.createLevelSetFromPolygons(P.astype(np.float32), triangles=F.astype(np.uint32), transform=XF, halfWidth=8)
A = np.empty(N2, np.float32); g.copyToArray(A, ijk=(0, 0, 0)); print('piel', A.shape, round(time.time() - t0), 's', 'dentro', (A < 0).sum())
inside = ndi.binary_fill_holes(np.pad(A < 0, 2))[2:-2, 2:-2, 2:-2]
# simétrica
phi = (ndi.distance_transform_edt(~inside) - ndi.distance_transform_edt(inside)).astype(np.float32) * H
np.save('/tmp/src3d/skin.npy', phi.astype(np.float16)); print('ok', round(time.time() - t0), 's', phi.min())
c = phi[int((0 - LO[0]) / H), :, int((110 - LO[2]) / H)]; print('corte y a z=110:', [round(LO[1] + i * H, 1) for i in np.where(np.diff(np.sign(c)))[0]])
