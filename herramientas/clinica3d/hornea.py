"""Hornea la luz de la clínica y guarda la geometría para la página.
Uso: python hornea.py FUENTE DIENTES CARPETA zona(a|b) lado muestras   ·   python hornea.py FUENTE DIENTES CARPETA reflejo"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modelo import *
from mathutils.bvhtree import BVHTree
import time
F, R, S, Q = sys.argv[1:5]; arma(F, R); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.use_denoising = True; cy.max_bounces = 8; cy.diffuse_bounces = 5; cy.sample_clamp_indirect = 6; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .22
if Q == 'reflejo':
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); sc.camera = o; c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; sc.render.resolution_x, sc.render.resolution_y = 512, 256; cy.samples = 48; o.rotation_euler = (rad(90), 0, 0)
    for n, p in (('a', (-.2, 2.6, 1.3)), ('b', (-.6, 9, 1.4))): o.location = p; sc.render.filepath = f'{S}/reflejo-{n}.png'; bpy.ops.render.render(write_still=True)
    sys.exit()
LADO, MU = int(sys.argv[5]), int(sys.argv[6]); K = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/camino.json'))['k']
cam = [p for p in curva([k[0] for k in K], 7)] + [p for p in curva([k[4] if len(k) > 4 else k[0] for k in K], 5)]; ver = cam + [p + Vector((d, 0, .1 * d)) for p in cam[::2] for d in (-.3, .3)]
obs = [o for o in bpy.data.objects if o.type == 'MESH']; bpy.context.view_layer.update()
# Qué caras se llegan a ver desde el recorrido: las demás no gastan espacio ni descarga
VV, CC, de = [], [], []
for o in obs:
    b = len(VV); VV += [o.matrix_world @ v.co for v in o.data.vertices]
    for p in o.data.polygons: CC.append([b + i for i in p.vertices]); de.append(o['parte'])
fijo = BVHTree.FromPolygons(VV, [c for c, d in zip(CC, de) if not d.startswith('puerta') and d != 'lampara']); t0 = time.time()
mias = [o for o in obs if o['zona'] == Q]
for o in mias:
    me = o.data; M = o.matrix_world; ma = me.attributes.new('ve', 'BOOLEAN', 'FACE'); doble = o.name.startswith('hoja'); mov = o['parte'] not in ('fijo', 'piso'); cen = [M @ p.center for p in me.polygons]; cerca = min((min((c - q).length for q in cam[::3]) for c in cen[::max(1, len(cen) // 12)]), default=9); o['cerca'] = cerca; s = []
    for p, c in zip(me.polygons, cen):
        n = (M.to_3x3() @ p.normal).normalized(); si = mov or p.area > .06
        if not si or not mov:
            q4 = [M @ me.vertices[i].co for i in p.vertices[:4]]; pts = [c] + [c.lerp(q, .85) for q in q4]; si2 = False
            if p.area > .02: pts += [q4[0].lerp(q4[1], a).lerp(q4[-1].lerp(q4[2], a), b) for a, b in ((random.random(), random.random()) for _ in range(90))]
            for q in ver:
                if not doble and (q - c).dot(n) <= 0: continue
                for x in (pts if p.area > .0004 else pts[:1]):
                    d = x - q; L = d.length; h = fijo.ray_cast(q, d / L, L - .004)
                    if h[0] is None: si2 = True; break
                if si2: break
            si = si2 or mov
        s.append(si)
    ma.data.foreach_set('value', s)
print('visibles', sum(sum(1 for a in o.data.attributes['ve'].data if a.value) for o in mias), 'de', sum(len(o.data.polygons) for o in mias), round(time.time() - t0), 's', flush=True)
# UV: cada pieza recibe espacio según su tamaño, lo cerca que pasa la cámara y su peso
bpy.ops.object.select_all(action='DESELECT')
for o in mias:
    if len(o.data.uv_layers): o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='luz'); o.select_set(True); f = o['den'] * min(1.6, max(.22, 1.5 / max(.7, o['cerca']))); a = o.data.attributes.new('peso', 'FLOAT', 'FACE'); a.data.foreach_set('value', [f] * len(o.data.polygons)); a = o.data.attributes.new('sup', 'INT', 'FACE'); a.data.foreach_set('value', [{'fijo': 0, 'piso': 1, 'puertai': 2, 'puertad': 3, 'lampara': 4}[o['parte']]] * len(o.data.polygons))
bpy.context.view_layer.objects.active = mias[0]; bpy.ops.object.make_single_user(object=True, obdata=True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; me = o.data
nor0 = None; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=rad(62), island_margin=0, area_weight=0, scale_to_bounds=False, correct_aspect=False); bpy.ops.object.mode_set(mode='OBJECT')
import bmesh
from bpy_extras import bmesh_utils
bm = bmesh.new(); bm.from_mesh(me); uv = bm.loops.layers.uv['luz']; lv = bm.faces.layers.bool['ve']; lp = bm.faces.layers.float['peso']; bm.faces.ensure_lookup_table()
for isla in bmesh_utils.bmesh_linked_uv_islands(bm, uv):
    a3 = sum(f.calc_area() for f in isla); vis = [f for f in isla if f[lv]]
    a2 = 0
    for f in isla:
        l = [x[uv].uv for x in f.loops]; a2 += abs(sum(l[i].cross(l[(i + 1) % len(l)]) for i in range(len(l)))) / 2
    k = math.sqrt(a3 / a2) * isla[0][lp] if a2 > 1e-12 and vis else 0; c = isla[0].loops[0][uv].uv.copy()
    for f in isla:
        for x in f.loops: x[uv].uv = (x[uv].uv - c) * k
        f.select_set(bool(vis) and k > 0)
        for x in f.loops: x[uv].select = f.select; x[uv].select_edge = f.select
bm.to_mesh(me); bm.free(); bpy.ops.object.mode_set(mode='EDIT'); bpy.context.scene.tool_settings.use_uv_select_sync = False; bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, rotate_method='CARDINAL', scale=True, margin_method='FRACTION', margin=2.2 / 4096, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); print('uv', round(time.time() - t0), flush=True)
u = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers['luz'].data.foreach_get('uv', u); print('rango uv', u.min(), u.max())
# Horneado
im = bpy.data.images.new('luz', LADO, LADO, float_buffer=True, alpha=True); im.generated_color = (0, 0, 0, 0)
for m in me.materials: nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; nt.nodes.active = n
cy.samples = MU; b = sc.render.bake; b.use_pass_direct = b.use_pass_indirect = b.use_pass_diffuse = b.use_pass_emit = True; b.use_pass_glossy = b.use_pass_transmission = False; b.margin = 6; b.use_clear = True; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); t1 = time.time(); bpy.ops.object.bake(type='COMBINED'); print('horneado', round(time.time() - t1), 's', flush=True)
px = np.empty(LADO * LADO * 4, 'f4'); im.pixels.foreach_get(px); print('ocupado', round(float((px[3::4] > 0).mean()), 3)); px[3::4] = 1; im.pixels.foreach_set(px)
sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear(); i = nt.nodes.new('CompositorNodeImage'); i.image = im; d = nt.nodes.new('CompositorNodeDenoise'); d.prefilter = 'NONE'; c = nt.nodes.new('CompositorNodeComposite'); nt.links.new(i.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], c.inputs[0])
sc.render.resolution_x = sc.render.resolution_y = LADO; sc.render.resolution_percentage = 100; cd = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cd); sc.camera = cd; sc.render.filepath = f'{S}/luz-{Q}.png'; sc.render.image_settings.color_mode = 'RGB'
for x in bpy.data.objects: x.hide_render = True
cy.samples = 1; bpy.ops.render.render(write_still=True)
# Geometría
me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', T); pf = np.empty(len(me.loop_triangles), 'i4'); me.loop_triangles.foreach_get('polygon_index', pf); T = T.reshape(-1, 3)
def at(n, tipo, dt): a = np.empty(len(me.polygons), dt); me.attributes[n].data.foreach_get('value', a); return a
ve, sup = at('ve', 0, bool), at('sup', 0, 'i4'); mi = np.empty(len(me.polygons), 'i4'); me.polygons.foreach_get('material_index', mi)
nor = np.empty(len(me.loops) * 3, 'f4'); me.corner_normals.foreach_get('vector', nor); nor = nor.reshape(-1, 3); vi = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); u = u.reshape(-1, 2)
br = np.array([m['brillo'] for m in me.materials]); mt = np.array([m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value for m in me.materials]); al = np.array([sum(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]) for m in me.materials])
g = np.where(mt[mi] > .5, 128 + br[mi] * 127, br[mi] * 127).astype('u1'); lo, hi = co.min(0), co.max(0); L = np.empty(len(me.loops), 'i4'); 
for p in me.polygons: L[p.loop_start:p.loop_start + p.loop_total] = p.index
A = np.zeros(len(me.loops), dtype=[('p', '<u2', 3), ('g', 'u1'), ('x', 'u1'), ('n', 'i1', 4), ('u', '<u2', 2)]); A['p'] = np.round((co[vi] - lo) / (hi - lo) * 65535); A['g'] = g[L]; A['n'][:, :3] = np.round(nor * 127); A['u'] = np.round(np.clip(u, 0, 1) * 65535)
partes, vb, ib = [], [], []; base = 0; ini = 0
for k, nombre in enumerate(('fijo', 'piso', 'puertai', 'puertad', 'lampara')):
    t = T[(sup[pf] == k) & ve[pf]].reshape(-1)
    if not len(t): continue
    un, inv = np.unique(A[t], return_inverse=True); orden = np.full(len(un), -1); _, pri = np.unique(inv, return_index=True); rank = np.empty(len(un), 'i8'); rank[np.argsort(pri)] = np.arange(len(un)); un = un[np.argsort(pri)]; inv = rank[inv]; vb.append(un); ib.append((inv + base).astype('<u4')); partes.append({'n': nombre, 'i': ini, 'c': len(t)}); base += len(un); ini += len(t)
V = np.concatenate(vb); I = np.concatenate(ib); cab = json.dumps({'v': len(V), 'i': len(I), 'lo': [round(float(x), 5) for x in lo], 'hi': [round(float(x), 5) for x in hi], 'partes': partes}).encode(); cab += b' ' * (-(4 + len(cab)) % 4)
dif = np.diff(I.astype('i8'), prepend=0); sep = b''.join([V['p'][:, j].tobytes() for j in range(3)] + [V['u'][:, j].tobytes() for j in range(2)]) + b''.join(V['n'][:, j].tobytes() for j in range(3)) + V['g'].tobytes(); sep += b'\0' * (-len(sep) % 4)
crudo = struct.pack('<I', len(cab)) + cab + sep + dif.astype('<i4').tobytes(); open(f'{S}/geo-{Q}.bin', 'wb').write(gzip.compress(crudo, 9)); print('vértices', len(V), 'triángulos', len(I) // 3, 'peso', os.path.getsize(f'{S}/geo-{Q}.bin') // 1024, 'KB', partes)
