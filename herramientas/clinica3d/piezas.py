"""Ilustraciones de tratamientos por capas (base y piezas que entran) y la arcada de la pantalla.
Uso: python piezas.py DIENTES CARPETA cual muestras lado"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modelo import *
import bmesh
R, S, Q, MU, LADO = sys.argv[1:6]; limpia(); paleta(); D = {p: (np.array(v), t) for p, v, t in dientes(R)}; sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = int(MU); sc.cycles.use_denoising = True; sc.cycles.transparent_max_bounces = 16; sc.render.film_transparent = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.render.image_settings.color_mode = 'RGBA'
def esmalte(nt, b, c): b.inputs['Subsurface Weight'].default_value = .3; b.inputs['Subsurface Radius'].default_value = (.08, .05, .03); b.inputs['Coat Weight'].default_value = .4; b.inputs['Coat Roughness'].default_value = .1
def carne(nt, b, c): b.inputs['Subsurface Weight'].default_value = .3; b.inputs['Subsurface Radius'].default_value = (.08, .03, .02); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 38; q = nt.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = .10; q.inputs['Distance'].default_value = .02; nt.links.new(n.outputs['Fac'], q.inputs['Height']); nt.links.new(q.outputs[0], b.inputs['Normal'])
def hueso(nt, b, c): n = nt.nodes.new('ShaderNodeTexVoronoi'); n.inputs['Scale'].default_value = 26; nt.links.new(_mez(nt, tuple(x * .72 for x in c[:3]) + (1,), c, _rampa(nt, n.outputs['Distance'], .05, .4)), b.inputs['Base Color'])
from modelo import _mez, _rampa
def plast(nt, b, c):
    t = nt.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.93, .98, .99, 1); l = nt.nodes.new('ShaderNodeLayerWeight'); l.inputs[0].default_value = .35; r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = .16; r.inputs['To Max'].default_value = .85; nt.links.new(l.outputs['Facing'], r.inputs['Value']); m = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(r.outputs[0], m.inputs[0]); nt.links.new(t.outputs[0], m.inputs[1]); nt.links.new(b.outputs[0], m.inputs[2]); nt.links.new(m.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
mat('esm', (.94, .90, .82), .3, fn=esmalte); mat('esm2', (.96, .945, .90), .22, fn=esmalte); mat('esm3', (.89, .80, .62), .35, fn=esmalte); mat('enc', (.84, .50, .47), .42, fn=carne); mat('hue', (.91, .82, .66), .7, fn=hueso); mat('titanio', (.70, .72, .74), .26, 1); mat('oro', (.80, .66, .42), .25, 1); mat('ali', (.90, .98, 1), .08, fn=plast)
ORD = [47, 46, 45, 44, 43, 42, 41]
def fila(ps):
    """Endereza el arco: cada diente queda de pie, con su cara de enfrente hacia -Y, uno junto al otro sobre X"""
    r = {}; x = 0
    for p in ps:
        v = D[p][0]; f = p // 10 * 10; i = p % 10; a, b = D[f + min(7, i + 1)][0].mean(0), D[f + max(1, i - 1)][0].mean(0); t = (b - a)[:2]; t = t / np.linalg.norm(t); n = np.array([t[1], -t[0]]); c = v.mean(0)[:2]; n = n if n @ (c - np.array([0, .2])) > 0 else -n
        w = np.c_[(v[:, :2] - c) @ np.array([-n[1], n[0]]) * 1, -(v[:, :2] - c) @ n, v[:, 2]]; z = w[:, 2]; h = z.max() - z.min(); top, bot = w[z > z.max() - .22 * h].mean(0), w[z < z.min() + .25 * h].mean(0); e = Vector(top - bot).normalized(); M = np.array(e.rotation_difference(Vector((0, 0, 1))).to_matrix()); w = w @ M.T
        cor = w[w[:, 2] > w[:, 2].max() - .28]; w = w - [cor[:, 0].min(), (cor[:, 1].min() + cor[:, 1].max()) / 2, w[:, 2].max()]; an = np.ptp(cor[:, 0]); r[p] = (w + [x, 0, 0], D[p][1], x + an / 2, an, np.ptp(cor[:, 1])); x += an * .985
    m = x / 2; return {p: (v - [m, 0, 0], t, c - m, a, g) for p, (v, t, c, a, g) in r.items()}
def dte(d, m='esm', vox=.011, inflar=0, corte=None, n=5):
    o = malla('d', d[0], [tuple(x) for x in d[1]], m, True)
    if inflar: q = o.modifiers.new('d', 'DISPLACE'); q.strength = inflar; q.mid_level = 0
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; r.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = n; aplica(o)
    for co, no in corte or []: parte(o, co, no)
    return o
def parte(o, co, no, tapa=True):
    b = bmesh.new(); b.from_mesh(o.data); g = bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=co, plane_no=no, clear_outer=True)
    if tapa: bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary])
    b.to_mesh(o.data); b.free(); o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=rad(50)); return o
def tejido(C, m, borde, fondo, ancho, papila, signo=1, n=14, K=36, huecos=()):
    """C: centros (x, y) de cada diente. El borde sube entre diente y diente como la encía real. signo 1: abajo; -1: arriba"""
    c = [Vector((*q, 0)) for q in C]; c = [c[0] * 1.5 - c[1] * .5] + c + [c[-1] * 1.5 - c[-2] * .5]; P = curva(c, n); v = []; q = []
    for i, p in enumerate(P):
        t = (P[min(len(P) - 1, i + 1)] - P[max(0, i - 1)]).normalized(); l = Vector((-t.y, t.x, 0)); fin = min(i, len(P) - 1 - i) / 5; e = min(1, .5 + fin * .5) ** .5; a = (1 - cos(2 * pi * i / n)) / 2; d = i / n - 1; h = max([max(0, 1 - abs(d - k) * 1.5) for k in huecos] or [0]); alza = papila * a * (1 - .8 * min(1, h * 2)); w = np.interp(i / n - 1, range(len(ancho)), ancho); z0 = borde + signo * alza
        for j in range(K):
            g = 2 * pi * j / K; s, u = sin(g), cos(g); y = math.copysign(abs(u) ** .55, u) * w / 2 * e * (1 - .22 * max(0, s) ** 3) * (1 - .10 * a * max(0, s)); z = (z0 + fondo) / 2 + (z0 - fondo) / 2 * math.copysign(abs(s) ** .5, s); v.append(p + l * y + Vector((0, 0, z)))
    for i in range(len(P) - 1):
        for j in range(K): q.append((i * K + j, (i + 1) * K + j, (i + 1) * K + (j + 1) % K, i * K + (j + 1) % K))
    q += [tuple(range(K)), tuple(reversed([(len(P) - 1) * K + j for j in range(K)]))]; o = malla('e', v, q, m, True); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
def luz(c, t, e, col, hacia): l = bpy.data.lights.new('l', 'AREA'); l.size = t; l.energy = e; l.color = col; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = c; o.rotation_euler = (Vector(hacia) - Vector(c)).to_track_quat('-Z', 'Y').to_euler()
def lucesde(c, k=1): c = Vector(c); luz(c + Vector((-1.9, -2.4, 2.3)), 1.8, 72 * k, (1, .96, .91), c); luz(c + Vector((2.6, -1.3, .4)), 1.3, 34 * k, (.75, .95, 1), c); luz(c + Vector((.3, 2.4, 1.9)), 1.6, 80 * k, (1, 1, 1), c)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, .84, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .42
def saca(n, capas, de, ang=24, W=None, H=None, aire=1.12, sube=0):
    """La cámara se acerca hasta que todo cabe"""
    sc.render.resolution_x = W or int(LADO); sc.render.resolution_y = H or int(LADO); todas = [o for c in capas for o in c]; k = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', k); bpy.context.collection.objects.link(o); sc.camera = o; k.angle = rad(ang); d = Vector(de).normalized(); o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); pts = [c for x in todas for c in [x.matrix_world @ v.co for v in x.data.vertices][::7]]; bpy.context.view_layer.update(); loc, _ = o.camera_fit_coords(bpy.context.evaluated_depsgraph_get(), [c for p in pts for c in p]); cen = sum(pts, Vector()) / len(pts); o.location = cen + (loc - cen) * aire + Vector((0, 0, sube)); lucesde(cen)
    for i, c in enumerate(capas):
        for x in todas: x.hide_render = x not in c
        sc.render.filepath = f'{S}/{n}-{i}.png'; bpy.ops.render.render(write_still=True)
if Q == 'arcada': saca('arcada', [[dte((D[p][0], D[p][1]), 'esm', n=3) for p in D if p > 30]], (0, -.62, 1), W=1200, H=1000, aire=1.04)
if Q == 'implante':
    f = fila([47, 46, 45, 44]); G = -.30; C = [(f[p][2], 0) for p in f]; an = [f[p][4] * 1.12 + .04 for p in f]; e = tejido(C, 'enc', G, -.62, an, .10, huecos=[1]); h = tejido(C, 'hue', -.47, -1.0, [a * .93 for a in an], .03); x = f[46][2]; L = [dte(f[p]) for p in (47, 45, 44)]
    parte(e, (0, -.055, 0), (0, -1, 0)); parte(h, (0, -.063, 0), (0, -1, 0)); fin = f[44][2] + f[44][3] / 2 + .05; ini = f[47][2] - f[47][3] / 2 - .05
    for o in (e, h): parte(o, (fin, 0, 0), (1, 0, 0)); parte(o, (ini, 0, 0), (-1, 0, 0))
    s = torno([(.012, -.52), (.045, -.50)] + [(.052 + .018 * min(1, i / 12) + (.018 if i % 3 == 0 else 0), -.48 + i * .0125) for i in range(34)] + [(.080, -.05), (.080, 0), (.0001, 0)], (x, -.07, G - .06), 'titanio', 64); a = torno([(.05, -.02), (.074, .0), (.088, .06), (.064, .10), (.05, .21), (.0001, .21)], (x, -.07, G - .05), 'oro', 48); c = dte((f[46][0] + [0, -.03, 0], f[46][1]), 'esm2', corte=[((0, 0, G + .015), (0, 0, -1))]); saca('implante', [[e, h, *L], [s], [a], [c]], (.28, -1, .34))
if Q == 'puente':
    f = fila([47, 46, 45, 44, 43]); G = -.30; C = [(f[p][2], 0) for p in f]; an = [f[p][4] * 1.12 + .04 for p in f]; e = tejido(C, 'enc', G, -.86, an, .09, huecos=[2]); m = []
    for p in (46, 44): r = f[p][3] / 2 * .74; m.append(torno([(r * 1.05, -.2), (r, .0), (r * .82, .15), (r * .70, .185), (r * .55, .195), (.0001, .197)], (f[p][2], 0, G + .01), 'esm3', 56))
    c = [dte(f[p], 'esm2', inflar=.008, corte=[((0, 0, G + .02), (0, 0, -1))]) for p in (46, 45, 44)]; L = [dte(f[p]) for p in (47, 43)]
    for o in L: parte(o, (0, 0, -.8), (0, 0, -1))
    saca('puente', [[e, *m, *L], c], (.30, -1, .42))
if Q in ('carillas', 'alineador'):
    ps = [15, 14, 13, 12, 11, 21, 22, 23, 24, 25]; V = {p: D[p] for p in ps}; bajo = {p: V[p][0][:, 2].min() for p in ps}; z0 = bajo[11]; C = []; an = []
    for p in ps: v = V[p][0]; q = v[(v[:, 2] > bajo[p] + .30) & (v[:, 2] < bajo[p] + .42)]; C.append(q[:, :2].mean(0)); n = np.array([C[-1][0], C[-1][1] - .1]); n /= np.linalg.norm(n); an.append(np.ptp(q[:, :2] @ n) * 1.22 + .05)
    G = z0 + .37; e = tejido(C, 'enc', G, G + .46, an, .11, signo=-1)
    if Q == 'carillas':
        fr = []; T = [dte(V[p], 'esm3', corte=[((0, 0, G + .4), (0, 0, 1))]) for p in ps]
        for p in ps[2:8]:
            v = V[p][0]; c = v[v[:, 2] < bajo[p] + .3].mean(0); n = Vector((c[0], c[1] - .1, 0)).normalized(); l = Vector((0, 0, 1)).cross(n); fr.append(dte(V[p], 'esm2', inflar=.016, corte=[(tuple(Vector(c) + n * .01), tuple(-n))] + [(tuple(Vector((c[0], c[1], G + .015)) + l * k * .5 * dd), tuple(Vector((0, 0, 1)) + l * k)) for k, dd in ((0, 0), (.45, .10), (-.45, -.10), (1.1, .15), (-1.1, -.15))]))
        saca('carillas', [[e, *T], fr], (-.26, -1, -.06), aire=1.06)
    else:
        T = [dte(V[p], 'esm', corte=[((0, 0, G + .4), (0, 0, 1))]) for p in ps]; o = malla('ali', np.concatenate([V[p][0] for p in ps]), [tuple(int(q) for q in x + sum(len(V[z][0]) for z in ps[:i])) for i, p in enumerate(ps) for x in V[p][1]], 'ali', True); d = o.modifiers.new('d', 'DISPLACE'); d.strength = .032; d.mid_level = 0; r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .013; r.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = 14; aplica(o); parte(o, (0, 0, G - .03), (0, 0, 1), tapa=False); saca('alineador', [[e, *T], [o]], (-.30, -1, -.20), aire=1.06)
