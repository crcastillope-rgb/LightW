"""5) Malla liviana para el teléfono + UV + mapas (relieve, sombra de pliegue, músculo) horneados desde la malla fina."""
import numpy as np, sys, time, bpy
import fast_simplification as fs, xatlas
from scipy.spatial import cKDTree
from volume import NAMES
t0 = time.time(); TRI, RES = 30000, 2048
Z = np.load('/tmp/src3d/hi.npz'); P, F, lab, W = Z['P'].astype(np.float64), Z['F'], Z['lab'], Z['W']; J = np.load('/tmp/src3d/rest.npy', allow_pickle=True).item()
side = np.where(P[:, 2] > 0, 1, -1); Q = P * np.array([1, 1, 1]) ; Qm = np.stack([P[:, 0], P[:, 1], np.abs(P[:, 2])], 1)
names = list(Z['names']); d = J['wrist'] - J['elbow']; d /= np.linalg.norm(d); arm = W[:, names.index('farm')] + W[:, names.index('hand')]
cut = ((Qm - J['wrist']) @ d > .9) & (arm > .5) | ((Qm[:, 1] < J['ankle'][1] + 3.0) & (W[:, names.index('shin')] + W[:, names.index('foot')] > .5))
keep = ~cut; f = F[keep[F].all(1)]; u, inv = np.unique(f, return_inverse=True); P, lab, W, F = P[u], lab[u], W[u], inv.reshape(-1, 3)
# sin islas sueltas
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
g = coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), shape=(len(P),) * 2); _, cc = connected_components(g, False); b = np.bincount(cc).argmax(); k = cc == b; m = np.cumsum(k) - 1; F = m[F[k[F].all(1)]]; P, lab, W = P[k], lab[k], W[k]
np.savez('/tmp/src3d/hi_cut.npz', P=P.astype(np.float32), F=F.astype(np.int32), lab=lab, W=W.astype(np.float32), names=names); print('fina', len(P), len(F))
LV, LF = fs.simplify(P.astype(np.float32), F.astype(np.int32), 1 - TRI / len(F), agg=5); print('liviana', len(LV), len(LF), round(time.time() - t0), 's')
at = xatlas.Atlas(); at.add_mesh(LV, LF.astype(np.uint32)); co = xatlas.ChartOptions(); co.max_cost = 4.; co.normal_deviation_weight = 1.2; po = xatlas.PackOptions(); po.resolution = RES; po.padding = 6; po.bilinear = True; po.bruteForce = False
at.generate(co, po); vm, I, UV = at[0]; LV2 = LV[vm]; print('uv', len(vm), 'islas', at.chart_count, 'uso', round(at.utilization, 3) if hasattr(at, 'utilization') else '', round(time.time() - t0), 's')
np.savez('/tmp/src3d/low.npz', V=LV2, F=I.astype(np.int32), UV=UV.astype(np.float32), src=vm)
# hornear
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.cycles.device = 'CPU'
def obj(n, V, T, C=None, uv=None):
    me = bpy.data.meshes.new(n); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index', T.astype(np.int32).ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.arange(0, T.size, 3, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool))
    if C is not None: a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.astype(np.float32).ravel())
    if uv is not None: l = me.uv_layers.new(name='uv'); l.data.foreach_set('uv', uv[T.ravel()].astype(np.float32).ravel())
    o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); return o
cid = np.zeros((len(P), 4)); cid[:, 0] = cid[:, 1] = cid[:, 2] = lab / 64.; cid[:, 3] = 1
hi = obj('hi', P, F, cid)
# la liviana comparte normales suaves aunque el UV corte: se usa la malla sin cortar con UV por esquina
lo = obj('lo', LV, LF); l = lo.data.uv_layers.new(name='uv'); l.data.foreach_set('uv', UV[I.ravel()].astype(np.float32).ravel()) if (vm[I] == LF).all() else print('OJO: orden de caras distinto')
mh = bpy.data.materials.new('h'); mh.use_nodes = True; nt = mh.node_tree; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'col'; em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(vc.outputs['Color'], em.inputs['Color']); out = [x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL'][0]; pb = nt.nodes['Principled BSDF']; hi.data.materials.append(mh)
ml = bpy.data.materials.new('l'); ml.use_nodes = True; lo.data.materials.append(ml); tn = ml.node_tree.nodes.new('ShaderNodeTexImage'); ml.node_tree.nodes.active = tn
w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = 3.2
def bake(name, typ, spp, col='Non-Color', fl=False):
    im = bpy.data.images.new(name, RES, RES, alpha=False, float_buffer=fl); im.colorspace_settings.name = col; tn.image = im; sc.cycles.samples = spp
    for o in bpy.data.objects: o.select_set(False)
    hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
    bpy.ops.object.bake(type=typ, use_selected_to_active=True, cage_extrusion=.55, max_ray_distance=1.3, margin=8, margin_type='EXTEND', normal_space='TANGENT')
    a = np.empty(RES * RES * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(RES, RES, 4)[::-1, :, :3]; np.save('/tmp/src3d/bake_%s.npy' % name, a.astype(np.float32)); print(name, round(time.time() - t0), 's', a.min(), a.max(), flush=True)
bake('normal', 'NORMAL', 4, fl=True); nt.links.new(em.outputs[0], out.inputs[0]); bake('id', 'EMIT', 1, fl=True); nt.links.new(pb.outputs[0], out.inputs[0]); bake('ao', 'AO', 24, fl=True)
