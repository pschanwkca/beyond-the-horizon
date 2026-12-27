# One Rocketbox avatar (github.com/microsoft/Microsoft-Rocketbox, MIT) out of its FBX: corners with UV and normal, bone weights, joints, face shapes.
#   python3 cast_read.py <Avatar_facial.fbx> <out.npz>          (needs bpy)
import bpy, sys, numpy as np
src, out = sys.argv[-2:]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=src)
ar = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; ob = [o for o in bpy.data.objects if o.type == 'MESH'][0]; me = ob.data; M = np.array(ob.matrix_world); A = np.array(ar.matrix_world)
Y = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1); pt = lambda v, m=M: Y(v @ m[:3, :3].T + m[:3, 3]); n = len(me.vertices); co = np.zeros(n * 3); me.vertices.foreach_get('co', co); V = pt(co.reshape(-1, 3))
N3 = np.linalg.inv(M[:3, :3]).T; me.calc_loop_triangles(); T = np.array([t.vertices[:] for t in me.loop_triangles]); L = np.array([t.loops[:] for t in me.loop_triangles]); mat = np.array([t.material_index for t in me.loop_triangles])
nl = len(me.loops); uv = np.zeros(nl * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); cn = np.zeros(nl * 3); me.corner_normals.foreach_get('vector', cn); cn = Y(cn.reshape(-1, 3) @ N3.T); cn /= np.linalg.norm(cn, axis=1, keepdims=True)
G = [g.name.replace('Bip01 ', '') for g in ob.vertex_groups]; W = np.zeros((n, len(G)), np.float32)
for v in me.vertices:
    for g in v.groups: W[v.index, g.group] = g.weight
J = {b.name.replace('Bip01 ', ''): [pt(np.array(b.head_local), A).tolist(), b.parent.name.replace('Bip01 ', '') if b.parent else ''] for b in ar.data.bones}; R = {}
for b in ar.data.bones: q = Y((A[:3, :3] @ np.array(b.matrix_local)[:3, :3]).T).T; R[b.name.replace('Bip01 ', '')] = (q / np.linalg.norm(q, axis=0)).tolist()
S = {}
if me.shape_keys:
    base = np.zeros(n * 3); me.shape_keys.key_blocks[0].data.foreach_get('co', base)
    for k in me.shape_keys.key_blocks[1:]: a = np.zeros(n * 3); k.data.foreach_get('co', a); S[k.name] = Y((a - base).reshape(-1, 3) @ M[:3, :3].T).astype(np.float32)
import json; np.savez_compressed(out, V=V, T=T, L=L, mat=mat, uv=uv, cn=cn, W=W, G=np.array(G), mats=np.array([m.name for m in me.materials]), J=json.dumps(J), R=json.dumps(R), sn=np.array(list(S)), S=np.array(list(S.values())) if S else np.zeros(0)); print(src.split('/')[-1], 'verts', n, 'tris', len(T), 'mats', [m.name for m in me.materials], 'shapes', len(S))
