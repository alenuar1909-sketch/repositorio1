"""Modela la clínica de Élite Dental con Blender como biblioteca (pip install bpy==4.5.18, Python 3.11).
Metros; X a la derecha, Y hacia adentro, Z arriba. La usan hornea.py y vista.py."""
import bpy, bmesh, math, random, sys, gzip, json, struct
from math import sin, cos, pi, radians as rad
from mathutils import Vector, Matrix, Euler
import numpy as np
random.seed(7)
MAT = {}
def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True); MAT.clear()
def mat(n, col, rug=.6, met=0, brillo=.0, emi=0, fn=None, spec=.4):
    """brillo: cuánto refleja en la página (0 a 1)"""
    if n in MAT: return MAT[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c = (*[pow(x, 2.2) for x in col], 1)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = met; b.inputs['Specular IOR Level'].default_value = spec
    if emi: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emi
    if fn: fn(m.node_tree, b, c)
    m['brillo'] = brillo; MAT[n] = m; return m
def _mez(nt, a, b, fac):
    x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs['A'].default_value = a; x.inputs['B'].default_value = b; nt.links.new(fac, x.inputs['Factor']); return x.outputs['Result']
def _coord(nt, esc):
    t = nt.nodes.new('ShaderNodeNewGeometry'); m = nt.nodes.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = esc; nt.links.new(t.outputs['Position'], m.inputs['Vector']); return m.outputs['Vector']
def _rampa(nt, s, a, b):
    r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = a; r.inputs['From Max'].default_value = b; nt.links.new(s, r.inputs['Value']); return r.outputs['Result']
def madera(eje):
    esc = {'z': (9, 9, .8), 'y': (9, .8, 9), 'x': (.8, 9, 9)}[eje]
    def f(nt, b, c):
        v = _coord(nt, esc); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.2; n.inputs['Detail'].default_value = 9; n.inputs['Distortion'].default_value = .6; nt.links.new(v, n.inputs['Vector'])
        nt.links.new(_mez(nt, tuple(x * .56 for x in c[:3]) + (1,), tuple(min(1, x * 1.18) for x in c[:3]) + (1,), _rampa(nt, n.outputs['Fac'], .32, .68)), b.inputs['Base Color'])
    return f
def terrazo(nt, b, c):
    v = _coord(nt, (1, 1, 1)); sale = None; base = c
    for esc, col, corte in ((16, (.30, .34, .32, 1), .20), (27, (.62, .50, .36, 1), .20), (40, (.80, .80, .78, 1), .28)):
        n = nt.nodes.new('ShaderNodeTexVoronoi'); n.inputs['Scale'].default_value = esc; nt.links.new(v, n.inputs['Vector']); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = corte; r.inputs['From Max'].default_value = corte + .04; r.inputs['To Min'].default_value = 1; r.inputs['To Max'].default_value = 0; nt.links.new(n.outputs['Distance'], r.inputs['Value'])
        x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs['B'].default_value = col; nt.links.new(r.outputs['Result'], x.inputs['Factor'])
        if sale: nt.links.new(sale, x.inputs['A'])
        else: x.inputs['A'].default_value = base
        sale = x.outputs['Result']
    nt.links.new(sale, b.inputs['Base Color'])
def hojas(nt, b, c):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; nt.links.new(_coord(nt, (1, 1, 1)), n.inputs['Vector']); nt.links.new(_mez(nt, tuple(x * .5 for x in c[:3]) + (1,), tuple(min(1, x * 1.5) for x in c[:3]) + (1,), _rampa(nt, n.outputs['Fac'], .35, .65)), b.inputs['Base Color'])
def paleta():
    mat('muro', (.88, .885, .865), .8); mat('techo', (.96, .96, .95), .9); mat('piso', (.70, .70, .67), .35, brillo=1, fn=terrazo); mat('banqueta', (.60, .61, .60), .8, fn=terrazo)
    mat('verde', (.07, .27, .25), .55, brillo=.12); mat('verdepiel', (.06, .33, .31), .42, brillo=.35); mat('verdeclaro', (.62, .74, .70), .6)
    for e in 'xyz': mat('roble' + e, (.76, .60, .43), .5, brillo=.08, fn=madera(e))
    mat('blanco', (.93, .94, .94), .25, brillo=.4); mat('piedra', (.94, .94, .925), .2, brillo=.5); mat('gris', (.42, .45, .45), .5, brillo=.2); mat('negro', (.07, .08, .085), .4, brillo=.3); mat('cromo', (.82, .84, .85), .16, 1, brillo=1); mat('metal', (.17, .20, .20), .4, 0, brillo=.18)
    mat('led', (1, .95, .87), emi=7); mat('ledsuave', (1, .90, .76), emi=5); mat('letra', (1, .97, .92), emi=5); mat('foco', (1, .98, .94), emi=3); mat('tierra', (.20, .15, .11), .9)
    mat('hoja', (.17, .37, .19), .5, brillo=.08, fn=hojas); mat('hoja2', (.30, .47, .22), .5, brillo=.05, fn=hojas); mat('tela', (.86, .85, .80), .95); mat('cojin', (.80, .54, .33), .85); mat('barro', (.88, .86, .81), .8); mat('diente', (.95, .93, .87), .25, brillo=.5); mat('encia', (.80, .52, .48), .4, brillo=.3)
    mat('vidrioagua', (.72, .85, .82), .1, brillo=.9); mat('tapete', (.70, .74, .70), .98)

# ---------- Piezas ----------
Z = {'a': [], 'b': []}; ZONA = ['a']
def pon(o, m=None, den=1, parte='fijo'):
    if m: o.data.materials.clear(); o.data.materials.append(MAT[m] if isinstance(m, str) else m)
    o['den'] = den; o['parte'] = parte; o['zona'] = ZONA[0]; return o
def malla(n, v, c, m, suave=False, **k):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(x) for x in v], [], c); me.update(); me.validate()
    if n != 'hoja': b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o)
    if suave: me.shade_smooth()
    return pon(o, m, **k)
def aplica(o):
    d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); o.modifiers.clear(); o.data = me; return o
def caja(c, t, m, bis=.006, seg=2, rot=None, **k):
    x, y, z = [s / 2 for s in t]; v = [(a * x, b * y, d * z) for d in (-1, 1) for b in (-1, 1) for a in (-1, 1)]
    o = malla('caja', v, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], m, **k); bis = min(bis, min(t) * .45)
    if bis > 0: b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = seg; b.limit_method = 'NONE'; b.harden_normals = True; o.data.shade_smooth(); aplica(o)
    if rot: o.rotation_euler = Euler([rad(r) for r in rot])
    o.location = c; return o
def torno(perfil, c, m, n=32, rot=None, **k):
    """perfil: [(radio, altura)] girado alrededor de Z"""
    v = [(r * cos(a * 2 * pi / n), r * sin(a * 2 * pi / n), z) for r, z in perfil for a in range(n)]; q = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(perfil) - 1) for j in range(n)]
    if perfil[0][0] > 1e-4: q.append(tuple(range(n - 1, -1, -1)))
    if perfil[-1][0] > 1e-4: q.append(tuple((len(perfil) - 1) * n + j for j in range(n)))
    o = malla('torno', v, q, m, True, **k); o.data.set_sharp_from_angle(angle=rad(38))
    if rot: o.rotation_euler = Euler([rad(r) for r in rot])
    o.location = c; return o
def cil(c, r, h, m, n=32, bis=.004, **k):
    b = min(bis, r * .4, h * .4); return torno([(r - b, -h / 2), (r, -h / 2 + b), (r, h / 2 - b), (r - b, h / 2)], c, m, n, **k)
def tubo(pts, r, m, res=8, suave=True, lado=10, **k):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = lado // 4; cu.resolution_u = res; cu.use_fill_caps = True
    s = cu.splines.new('BEZIER' if suave else 'POLY')
    if suave:
        s.bezier_points.add(len(pts) - 1)
        for p, q in zip(s.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
    else:
        s.points.add(len(pts) - 1)
        for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); bpy.data.objects.remove(o); o = bpy.data.objects.new('tubo', me); bpy.context.collection.objects.link(o); me.shade_smooth(); return pon(o, m, **k)
def curva(p, n):
    p = [Vector(q) for q in p]; p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]; r = []
    for i in range(1, len(p) - 2):
        for j in range(n):
            t = j / n; a, b, c, d = p[i - 1:i + 3]; r.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    return r + [p[-2]]
def acojinado(perfil, anchos, gr, m, x0=0, hundido=.03, **k):
    """Colchón que sigue un perfil lateral (y, z), con orillas más altas que el centro, como un sillón dental"""
    P = curva([(0, *q) for q in perfil], 9); n = len(P); A = [np.interp(i / (n - 1), np.linspace(0, 1, len(anchos)), anchos) for i in range(n)]; K = 28; v = []; q = []
    for i, p in enumerate(P):
        t = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized(); nor = Vector((0, -t.z, t.y)); d = min(i, n - 1 - i) / 3.2; e = math.sqrt(max(0, 1 - max(0, 1 - d) ** 2)) if d < 1 else 1; e = max(e, .05)
        for j in range(K):
            a = 2 * pi * j / K; cx, cy = cos(a), sin(a); x = A[i] / 2 * math.copysign(abs(cx) ** .42, cx) * (.86 + .14 * e); h = gr / 2 * math.copysign(abs(cy) ** .6, cy) * e
            if cy > 0: h += hundido * (abs(x) / (A[i] / 2)) ** 3 * e * cy ** .4
            v.append(Vector((x0 + x, 0, 0)) + p + nor * h)
    for i in range(n - 1):
        for j in range(K): q.append((i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j))
    q.append(tuple(range(K - 1, -1, -1))); q.append(tuple((n - 1) * K + j for j in range(K))); o = malla('cojin', v, q, m, True, **k); return o
def rotulo(t, c, alto, m, rot=(90, 0, 0), gr=.018, fuente=None, alin='CENTER', **k):
    cu = bpy.data.curves.new('r', 'FONT'); cu.body = t; cu.size = alto / .7; cu.extrude = gr / 2; cu.align_x = alin; cu.font = bpy.data.fonts.load(fuente); cu.resolution_u = 4; cu.space_character = 1.02; o = bpy.data.objects.new('r', cu); bpy.context.collection.objects.link(o); d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); bpy.data.objects.remove(o); o = bpy.data.objects.new('rotulo', me); bpy.context.collection.objects.link(o); o.rotation_euler = Euler([rad(r) for r in rot]); o.location = c; return pon(o, m, **k)
def hoja(base, dire, largo, ancho, cae, m, n=7, **k):
    v = []; q = []; d = Vector(dire).normalized(); lat = d.cross(Vector((0, 0, 1))); lat = (lat if lat.length > .01 else Vector((1, 0, 0))).normalized(); p = Vector(base); pas = largo / n
    for i in range(n + 1):
        t = i / n; a = ancho * (sin(pi * min(1, t * .94 + .06)) ** .75) / 2; up = lat.cross(d).normalized(); v += [p - lat * a + up * a * .35, p, p + lat * a + up * a * .35]
        d = (d + Vector((0, 0, -cae / n))).normalized(); p = p + d * pas
    for i in range(n):
        for j in (0, 1): q.append((i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3))
    return malla('hoja', v, q, m, True, **k)
def planta(c, alto, n, m='hoja', maceta=.2, h=.42, ancho=.13, tipo='larga', mm='barro'):
    x, y, z = c; torno([(maceta * .74, 0), (maceta * .95, h * .5), (maceta, h), (maceta * .88, h), (maceta * .86, h - .05), (0.0001, h - .05)], c, mm); cil((x, y, z + h - .055), maceta * .87, .02, 'tierra')
    for i in range(n):
        a = i * 2.39996 + random.random() * .4; t = (i + .5) / n; inc = .25 + t * 1.05
        if tipo == 'larga': hoja((x + cos(a) * .03, y + sin(a) * .03, z + h - .06), (cos(a) * inc, sin(a) * inc, 1.25), alto * (1.1 - .35 * t) * random.uniform(.85, 1.08), ancho, 1.1 + t * .9, m)
        else:
            hh = z + h + alto * (.25 + .7 * (1 - t)) * random.uniform(.85, 1.05); r = .12 + .3 * t * alto; q = (x + cos(a) * r, y + sin(a) * r, hh); tubo([(x, y, z + h - .06), (x + cos(a) * r * .35, y + sin(a) * r * .35, (z + h + hh) / 2), q], .006, m, 5, lado=5); hoja(q, (cos(a), sin(a), .45), .27 * alto ** .4, .21 * alto ** .4, 1.5, m)

def dientes(ruta):
    b = gzip.open(ruta).read(); n = struct.unpack('<I', b[:4])[0]; L = json.loads(b[4:4 + n]); o = 4 + n; r = []
    for d in L:
        dq = np.frombuffer(b, '<i2', d['v'] * 3, o).astype(np.int64); o += d['v'] * 6; di = np.frombuffer(b, '<i2', d['i'], o).astype(np.int64); o += d['i'] * 2 + d['v'] * 4; o += (4 - o % 4) % 4
        q = (np.cumsum(dq.reshape(3, -1), axis=1) & 65535).T / 65535; lo, hi = np.array(d['lo']), np.array(d['hi']); t = (np.cumsum(di) & 65535).reshape(-1, 3); v = lo + q * (hi - lo); v = np.c_[v[:, 0], -v[:, 2], v[:, 1]]; r.append((d['p'], v, t)); r.append(({1: 20, 4: 30}[d['p'] // 10] + d['p'] % 10, v * [-1, 1, 1], t[:, ::-1]))
    return r

# ---------- La clínica ----------
def fachada(F):
    ZONA[0] = 'a'
    caja((0, -5, -.05), (15, 9.6, .1), 'banqueta', 0, den=.55); caja((0, -.42, .0), (3.6, .7, .03), 'metal', .01)
    for x0, x1 in ((-7.4, -1.42), (3.62, 7.4)):
        caja(((x0 + x1) / 2, .02, 3.1), (x1 - x0, .16, 6.2), 'verde', 0, den=.6); n = int((x1 - x0) / .11)
        for i in range(n): caja((x0 + (i + .5) * (x1 - x0) / n, -.075, 3.1), ((x1 - x0) / n * .52, .05, 6.2), 'verde', .012, 1, den=.55)
    caja((1.1, .02, 4.47), (5.04, .16, 3.46), 'verde', 0, den=.7)
    n = 46
    for i in range(n): caja((-1.42 + (i + .5) * 5.04 / n, -.075, 4.47), (.057, .05, 3.46), 'verde', .012, 1, den=.55)
    caja((1.1, -.55, 2.72), (5.3, 1.25, .1), 'metal', .008, den=.8); caja((1.1, -.6, 2.662), (4.7, .05, .012), 'ledsuave', 0)
    rotulo('Élite Dental', (1.1, -1.1, 2.79), .34, 'letra', fuente=F, gr=.05, den=1.3); caja((1.1, -1.1, 2.78), (3.3, .05, .02), 'metal', .004)
    for x in (-1.42, 1.42, 3.62): caja((x, .02, 1.34), (.07, .2, 2.68), 'metal', .006)
    caja((1.1, .02, 2.66), (5.1, .2, .05), 'metal', .006); caja((2.52, .02, .03), (2.2, .12, .06), 'metal', .006)
    for lado, x, p in ((-1, -.705, 'puertai'), (1, .705, 'puertad')):
        for dx in (-.68, .68): caja((x + dx, .02, 1.33), (.045, .05, 2.6), 'metal', .005, parte=p)
        for z in (.05, 2.6): caja((x, .02, z), (1.4, .05, .07), 'metal', .005, parte=p)
        tubo([(x - lado * .56, -.055, .8), (x - lado * .56, -.055, 1.65)], .014, 'cromo', suave=False, parte=p)
        for z in (.86, 1.59): tubo([(x - lado * .56, -.055, z), (x - lado * .56, .01, z)], .009, 'cromo', suave=False, parte=p)
    for x in (-2.35, 4.6):
        caja((x, -.62, .27), (1.35, .5, .54), 'piedra', .015); caja((x, -.62, .53), (1.25, .4, .03), 'tierra', 0)
        for i in range(34): hoja((x + random.uniform(-.56, .56), -.62 + random.uniform(-.13, .13), .53), (random.uniform(-.7, .7), random.uniform(-.7, .4), 1.5), random.uniform(.45, .85), .06, 1.3, random.choice(['hoja', 'hoja2']), den=.7)

def recepcion(F):
    ZONA[0] = 'a'
    caja((0, 3.1, -.05), (6.9, 6.0, .1), 'piso', 0, parte='piso', den=1.25); caja((0, 3.1, 3.05), (6.9, 6.0, .1), 'techo', 0, den=.6)
    caja((-3.45, 3.1, 1.5), (.1, 6, 3), 'muro', 0); caja((3.45, 3.1, 1.5), (.1, 6, 3), 'muro', 0)
    # muro del fondo con el paso al consultorio
    caja((-2.45, 6.1, 1.5), (1.9, .2, 3), 'muro', 0); caja((2.15, 6.1, 1.5), (2.5, .2, 3), 'muro', 0); caja((-.3, 6.1, 2.82), (2.4, .2, .36), 'muro', 0)
    for x in (-1.5, .9): caja((x, 6.1, 1.32), (.06, .3, 2.64), 'roblez', .004)
    caja((-.3, 6.1, 2.66), (2.46, .3, .06), 'roblex', .004)
    # duela vertical detrás del mostrador
    caja((2.17, 5.985, 1.5), (2.44, .03, 3), 'roblez', 0, den=.8)
    for i in range(30): caja((.98 + i * .082, 5.95, 1.5), (.044, .05, 3), 'roblez', .006, 1)
    rotulo('Élite', (2.17, 5.90, 1.92), .24, 'letra', fuente=F, gr=.03, den=1.6)
    # mostrador
    caja((2.0, 4.05, .52), (2.3, .62, 1.0), 'blanco', .02); caja((2.0, 4.0, 1.055), (2.44, .78, .06), 'piedra', .014, 3, den=1.3); caja((2.0, 3.735, .045), (2.2, .03, .05), 'ledsuave', 0)
    for i in range(38): caja((.885 + i * .0603, 3.725, .56), (.036, .035, .86), 'roblez', .008, 1, den=1.2)
    caja((2.35, 4.12, 1.095), (.24, .17, .014), 'metal', .005); caja((2.35, 4.14, 1.17), (.03, .02, .15), 'metal', .004); caja((2.35, 4.11, 1.36), (.56, .028, .34), 'metal', .01)
    torno([(.055, 0), (.075, .06), (.06, .15), (.035, .2), (.045, .24), (.038, .24), (.0001, .19)], (1.2, 3.92, 1.085), 'verdeclaro')
    for i in range(9): a = i * 2.4; tubo([(1.2, 3.92, 1.28), (1.2 + cos(a) * .05, 3.92 + sin(a) * .05, 1.45), (1.2 + cos(a) * .15, 3.92 + sin(a) * .15, 1.58 + (i % 3) * .06)], .0025, 'hoja', 5, lado=4); hoja((1.2 + cos(a) * .15, 3.92 + sin(a) * .15, 1.58 + (i % 3) * .06), (cos(a), sin(a), .8), .12, .06, 1.2, 'hoja2')
    caja((1.62, 3.9, 1.092), (.2, .14, .012), 'blanco', .003); caja((1.62, 3.9, 1.103), (.15, .1, .012), 'verde', .003)
    for x in (1.3, 2.0, 2.7):
        tubo([(x, 3.95, 3.0), (x, 3.95, 2.34)], .005, 'metal', suave=False); torno([(.02, .34), (.03, .3), (.12, .12), (.135, .0), (.128, .0), (.11, .11), (.02, .28)], (x, 3.95, 2.05), 'verde'); torno([(.0001, -.055), (.05, -.03), (.06, .02), (.04, .07)], (x, 3.95, 2.12), 'ledsuave')
    # banca corrida y mesa
    caja((-3.0, 2.75, .2), (.72, 3.3, .1), 'robley', .01); caja((-3.05, 2.75, .08), (.5, 3.1, .15), 'metal', .005)
    for i in range(3):
        y = 1.68 + i * 1.07; caja((-2.98, y, .355), (.7, 1.05, .21), 'verdepiel', .055, 5, den=1.2); caja((-3.27, y, .70), (.17, 1.05, .56), 'verdepiel', .06, 5, rot=(0, -8, 0), den=1.2)
    caja((-3.08, 1.5, .66), (.15, .44, .42), 'cojin', .065, 5, rot=(0, -20, 6)); caja((-3.08, 3.95, .66), (.15, .46, .42), 'tela', .065, 5, rot=(0, -20, -8))
    cil((-1.98, 2.7, .015), 1.0, .022, 'tapete', 64); torno([(.21, 0), (.21, .02), (.03, .035), (.03, .40), (.33, .405), (.34, .42), (.33, .435), (.0001, .435)], (-2.08, 2.75, .02), 'roblex', 48); caja((-2.13, 2.72, .47), (.26, .19, .018), 'blanco', .003, rot=(0, 0, 18)); caja((-2.12, 2.73, .486), (.24, .17, .014), 'cojin', .003, rot=(0, 0, 9))
    for y, h, r in ((2.05, .95, .30), (3.3, .95, .22)):
        caja((-3.385, y, 1.82), (.03, .82, 1.08), 'roblez', .004); caja((-3.372, y, 1.82), (.02, .76, 1.02), 'tela', .002)
        for j, (dy, dz, rr, m) in enumerate(((-.12, .16, .2, 'verde'), (.13, -.16, .24, 'cojin'), (.14, .22, .1, 'verdeclaro')) if y < 3 else ((0, -.22, .25, 'verdeclaro'), (0, .1, .19, 'verde'), (0, .33, .09, 'cojin'))): cil((-3.358 + j * .003, y + dy, 1.82 + dz), rr, .006, m, 40, .001, rot=(0, 90, 0))
    planta((-2.75, 5.2, 0), 1.35, 17, 'hoja', .25, .5, tipo='alta'); planta((3.0, 1.1, 0), 1.25, 26, 'hoja2', .24, .46, .1)
    for x in (-1.6, .5): caja((x, 3.1, 2.992), (.07, 5.2, .02), 'led', 0)

def consultorio(F, D):
    ZONA[0] = 'b'
    caja((0, 9.4, -.05), (7.1, 6.4, .1), 'piso', 0, parte='piso', den=1.25); caja((0, 9.4, 2.95), (7.1, 6.4, .1), 'techo', 0, den=.6)
    caja((-3.5, 9.4, 1.45), (.1, 6.4, 2.9), 'muro', 0); caja((3.5, 9.4, 1.45), (.1, 6.4, 2.9), 'muro', 0)
    caja((-2.53, 6.25, 1.45), (1.94, .1, 2.9), 'muro', 0); caja((2.23, 6.25, 1.45), (2.54, .1, 2.9), 'muro', 0); caja((-.3, 6.25, 2.77), (2.4, .1, .26), 'muro', 0)
    # ventanal y jardín
    caja((0, 12.6, .17), (7.1, .2, .34), 'muro', 0); caja((0, 12.6, 2.8), (7.1, .2, .24), 'muro', 0)
    for x in (-3.3, 3.3): caja((x, 12.6, 1.5), (.5, .2, 2.4), 'muro', 0)
    for x in (-3.05, -1.02, 1.02, 3.05): caja((x, 12.56, 1.51), (.05, .09, 2.34), 'metal', .005)
    for z in (.36, 2.66): caja((0, 12.56, z), (6.1, .09, .05), 'metal', .005)
    caja((0, 12.42, .35), (6.3, .32, .035), 'roblex', .006)
    caja((0, 15, -.1), (14, 5, .1), 'hoja2', 0, den=.3); caja((0, 16.7, .9), (14, .06, 1.9), 'metal', 0, den=.3)
    for i in range(10): caja((0, 16.62, .06 + i * .195), (14, .05, .17), 'roblex', 0, den=.35)
    for i in range(150):
        x = random.uniform(-5, 5); y = random.uniform(13.5, 16); hoja((x, y, 0), (random.uniform(-.8, .8), random.uniform(-.8, .5), 1.6), random.uniform(.6, 1.7) * (.7 + (y - 13.5) * .3), .15, 1.3, random.choice(['hoja', 'hoja2']), den=.4)
    for x, y in ((-2.6, 15.2), (1.9, 15.6), (3.9, 14.8)):
        tubo([(x, y, 0), (x + .1, y, 1.2), (x - .05, y, 2.6)], .05, 'robley', 6, den=.4)
        for g in range(5): tubo([(x, y, 1.9 + g * .12), (x + cos(g * 1.3) * .35, y + sin(g * 1.3) * .3, 2.5), (x + cos(g * 1.3) * .75, y + sin(g * 1.3) * .6, 2.9)], .018, 'robley', 4, lado=5, den=.3)
        for i in range(230): a = i * 2.4; t = i / 230; r = 1.15 * math.sqrt(t); q = (x + cos(a) * r, y + sin(a) * r, 2.75 + .7 * cos(t * 2.4) + random.uniform(-.4, .3)); hoja(q, (cos(a), sin(a), .3), .30, .13, 1.4, random.choice(['hoja', 'hoja2']), n=3, den=.4)
    # muebles de la derecha
    caja((3.13, 9.35, .06), (.52, 5.0, .12), 'metal', .004); caja((3.14, 9.35, .5), (.58, 5.0, .78), 'robley', .006)
    for i in range(6): y = 6.92 + i * .835 + .42; caja((2.838, y, .5), (.03, .815, .76), 'robley', .006, den=1.1); caja((2.812, y, .84), (.022, .5, .014), 'metal', .004)
    caja((3.1, 9.35, .92), (.7, 5.06, .05), 'piedra', .01, 3, den=1.1); caja((3.435, 9.35, 1.26), (.03, 5.0, .62), 'verdeclaro', 0)
    for i in range(1, 21): caja((3.418, 6.85 + i * .25, 1.26), (.004, .006, .62), 'muro', 0)
    for z in (1.1, 1.26, 1.42): caja((3.418, 9.35, z), (.004, 5, .006), 'muro', 0)
    caja((3.27, 9.35, 1.92), (.38, 5.0, .62), 'blanco', .008); caja((3.2, 9.35, 1.603), (.05, 4.8, .012), 'ledsuave', 0)
    for i in range(1, 6): caja((3.079, 6.85 + i * .835, 1.92), (.004, .006, .6), 'gris', 0)
    torno([(.2, 0), (.21, .005), (.2, .012), (.17, -.01), (.14, -.05), (.0001, -.055)], (3.08, 7.9, .948), 'cromo', 40); tubo([(3.32, 7.9, .94), (3.32, 7.9, 1.2), (3.22, 7.9, 1.27), (3.12, 7.9, 1.2)], .013, 'cromo')
    for i, (y, r, h) in enumerate(((9.2, .055, .15), (9.36, .055, .19), (9.52, .055, .12))): torno([(r * .94, 0), (r, .01), (r, h), (r * .9, h)], (3.14, y, .946), 'vidrioagua'); cil((3.14, y, .946 + h + .012), r * 1.04, .025, 'roblex')
    caja((3.12, 10.5, 1.13), (.36, .5, .36), 'blanco', .03, 4); caja((2.935, 10.45, 1.14), (.01, .32, .24), 'negro', .004); caja((2.935, 10.68, 1.2), (.01, .06, .04), 'foco', 0); caja((3.1, 11.35, 1.0), (.3, .42, .1), 'cromo', .012)
    # lado izquierdo: muro verde, repisa y modelo de dientes
    caja((-3.43, 9.4, 1.45), (.04, 6.2, 2.9), 'verde', 0, den=.8)
    for i in range(56): caja((-3.40, 6.36 + i * .1107, 1.45), (.03, .058, 2.9), 'verde', .01, 1, den=.8)
    caja((-3.22, 9.0, 1.12), (.36, 3.3, .045), 'robley', .006); caja((-3.3, 9.0, 1.09), (.03, 3.1, .012), 'ledsuave', 0); caja((-3.2, 9.0, .38), (.42, 3.3, .46), 'robley', .008)
    for i in range(1, 4): caja((-2.988, 7.35 + i * .825, .38), (.004, .008, .44), 'metal', 0)
    planta((-3.2, 10.35, 1.142), .5, 15, 'hoja', .085, .15, .05); planta((-2.75, 11.7, 0), 1.45, 19, 'hoja', .25, .48, tipo='alta')
    for i, (h, g) in enumerate(((.25, .035), (.22, .03), (.27, .04), (.21, .03))): caja((-3.2, 7.62 + i * .042, 1.142 + h / 2), (.17, g, h), ['tela', 'cojin', 'verdeclaro', 'blanco'][i], .003)
    e = .085; cil((-3.17, 8.9, 1.15), .15, .018, 'metal', 48)
    for p, v, t in D: malla('d', (v * [-1, -1, 1]) @ np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1]]) * e + [-3.17, 8.9, 1.29 if p < 30 else 1.27], [tuple(x) for x in t], 'diente', True, den=1.2).modifiers.new('d', 'DECIMATE').ratio = .22 if len(t) > 3000 else .5
    for o in list(bpy.data.objects):
        if o.modifiers: aplica(o)
    sillon()
    for x in (-1.9, 1.9): caja((x, 9.4, 2.892), (.09, 5.2, .02), 'led', 0)

def sillon():
    X = .75
    # base y columna
    torno([(.36, 0), (.38, .015), (.38, .05), (.34, .075), (.0001, .08)], (X, 9.45, 0), 'blanco', 56, den=1.2); caja((X, 9.45, .2), (.3, .52, .28), 'blanco', .07, 5, den=1.2); caja((X, 9.42, .37), (.38, .86, .12), 'blanco', .05, 5, den=1.2)
    # asiento con piernas y respaldo
    acojinado([(9.02, .50), (9.3, .485), (9.62, .53), (9.95, .55), (10.3, .46), (10.72, .37), (10.92, .36)], [.52, .56, .56, .52, .48, .46, .42], .115, 'verdepiel', X, .028, den=1.7)
    acojinado([(9.06, .52), (8.86, .66), (8.68, .86), (8.52, 1.06), (8.43, 1.17)][::-1], [.40, .54, .60, .56, .50], .105, 'verdepiel', X, .03, den=1.7)
    acojinado([(8.405, 1.20), (8.33, 1.31), (8.27, 1.42)][::-1], [.22, .27, .25], .085, 'verdepiel', X, .025, den=1.7)
    acojinado([(9.0, .44), (8.78, .60), (8.58, .82), (8.42, 1.02)][::-1], [.42, .50, .50, .40], .05, 'blanco', X, 0, den=1.2); tubo([(X, 8.48, 1.05), (X, 8.36, 1.2), (X, 8.29, 1.33)], .018, 'cromo')
    acojinado([(9.1, .42), (9.6, .45), (10.0, .46), (10.4, .36), (10.8, .295)], [.48, .5, .46, .42, .36], .05, 'blanco', X, 0, den=1.1)
    for l in (-1, 1): tubo([(X + l * .31, 9.05, .46), (X + l * .37, 9.02, .66), (X + l * .37, 9.12, .73), (X + l * .37, 9.42, .735)], .022, 'blanco', den=1.3); caja((X + l * .37, 9.25, .755), (.075, .4, .035), 'verdepiel', .017, 4, den=1.3)
    # escupidera a la izquierda
    caja((X - .62, 9.72, .42), (.26, .34, .84), 'blanco', .06, 5, den=1.2); torno([(.03, -.09), (.1, -.06), (.155, .0), (.16, .012), (.15, .012), (.09, -.045), (.0001, -.06)], (X - .62, 9.68, .93), 'vidrioagua', 48, den=1.3); tubo([(X - .74, 9.8, .84), (X - .74, 9.8, 1.06), (X - .70, 9.77, 1.1), (X - .66, 9.73, 1.05)], .008, 'cromo'); cil((X - .56, 9.86, .92), .034, .09, 'blanco')
    # pantalla en su brazo
    tubo([(X - .62, 9.84, .8), (X - .62, 9.87, 1.02), (X - .74, 10.12, 1.12), (X - .98, 10.16, 1.3), (X - 1.0, 10.06, 1.42)], .02, 'blanco'); caja((X - 1.0, 10.03, 1.42), (.16, .05, .16), 'negro', .02, rot=(-4, 0, 14)); caja((X - 1.02, 9.98, 1.42), (.84, .035, .51), 'negro', .012, 3, rot=(-4, 0, 14), den=1.3)
    # charola con instrumentos
    tubo([(X + .2, 9.75, .34), (X + .62, 9.95, .5), (X + .78, 9.85, .86)], .026, 'blanco'); caja((X + .78, 9.55, .9), (.46, .5, .07), 'blanco', .025, 4, den=1.5); caja((X + .78, 9.62, .94), (.38, .28, .012), 'cromo', .005, den=1.5)
    for i in range(5):
        x = X + .60 + i * .09; o = torno([(.0045, .0), (.007, .03), (.011, .06), (.0125, .13), (.0105, .19), (.013, .2), (.013, .22)], (x, 9.27, .925), 'cromo' if i % 2 else 'metal', 16, rot=(24, 0, 0), den=1.5); tubo([(x, 9.19, 1.12), (x, 9.12, 1.0), (x, 9.17, .62), (x, 9.35, .55), (x, 9.45, .8)], .006, 'gris', 8, lado=6)
    for i in range(6): tubo([(X + .64 + i * .045, 9.52, .955), (X + .64 + i * .045, 9.70, .955)], .0035, 'cromo', suave=False, lado=6, den=1.2)
    # lámpara: columna fija y brazo que gira
    cil((X, 9.95, 2.87), .11, .06, 'blanco'); tubo([(X, 9.95, 2.86), (X, 9.95, 2.42)], .03, 'blanco', suave=False)
    k = dict(parte='lampara', den=1.4); cil((X, 9.95, 2.40), .05, .1, 'blanco', **k); tubo([(X, 9.95, 2.40), (X, 9.5, 2.42), (X, 9.18, 2.36)], .022, 'blanco', **k); tubo([(X, 9.18, 2.38), (X, 9.18, 2.14)], .016, 'cromo', suave=False, **k)
    caja((X, 9.16, 2.10), (.42, .2, .075), 'blanco', .034, 5, rot=(14, 0, 0), **k); tubo([(X - .23, 9.12, 2.10), (X - .25, 9.02, 2.04), (X - .25, 9.0, 2.0)], .009, 'cromo', **k)
    for i in range(4): cil((X - .14 + i * .093, 9.148, 2.062), .036, .01, 'foco', 24, .001, rot=(14, 0, 0), parte='lampara', den=1.2)
    # banquito del doctor
    x, y = 1.72, 8.35; torno([(.21, .50), (.22, .52), (.215, .57), (.17, .595), (.0001, .6)], (x, y, 0), 'verdepiel', 48, den=1.3); cil((x, y, .34), .024, .34, 'cromo')
    for i in range(5): a = i * 2 * pi / 5 + .3; tubo([(x, y, .16), (x + cos(a) * .25, y + sin(a) * .25, .09)], .016, 'metal', suave=False); cil((x + cos(a) * .26, y + sin(a) * .26, .035), .034, .03, 'negro', rot=(90, 0, rad(a) + 90))

def luces():
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; b = nt.nodes['Background']; g = nt.nodes.new('ShaderNodeTexGradient'); co = nt.nodes.new('ShaderNodeTexCoord'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(co.outputs['Generated'], s.inputs['Vector']); nt.links.new(_mez(nt, (.93, .95, .97, 1), (.42, .62, .86, 1), _rampa(nt, s.outputs['Z'], 0, .7)), b.inputs['Color']); b.inputs['Strength'].default_value = 1.5
    def area(c, t, e, col, rot):
        l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = t; l.energy = e; l.color = col; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = c; o.rotation_euler = Euler([rad(r) for r in rot])
    s = bpy.data.lights.new('sol', 'SUN'); s.energy = 4.2; s.angle = rad(1.6); s.color = (1, .92, .8); o = bpy.data.objects.new('sol', s); bpy.context.collection.objects.link(o); o.rotation_euler = Euler((rad(-52), 0, rad(-28)))
    area((0, 12.45, 1.6), (5.8, 2.1), 80, (.93, .97, 1), (-90, 0, 0)); area((0, 3, 2.96), (4.5, 4.5), 52, (1, .94, .85), (0, 0, 0)); area((0, 9.3, 2.86), (5, 4.5), 22, (1, .97, .93), (0, 0, 0)); area((0, -5, 5), (8, 4), 160, (.9, .95, 1), (40, 0, 0))
def arma(F, ruta):
    limpia(); paleta(); fachada(F); recepcion(F); consultorio(F, dientes(ruta)); luces()
