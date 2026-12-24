"""Piezas de los tratamientos de Élite Dental, esculpidas como campos de distancia: la encía abraza cada raíz y sigue el cuello de los dientes.
Uso: python tratamientos.py DIENTES CARPETA cual muestras lado   (cual: carillas, implante, alineador, puente)"""
import sys, os; AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
CUAL = sys.argv[3]; sys.argv[3] = 'nada'; exec(open(AQUI + '/piezas.py').read())
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
sua = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
smax = lambda a, b, k: -smin(-a, -b, k)
def tono(nt, *paradas):
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tono'; r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(paradas): e.new(.5)
    for q, (p, c) in zip(e, paradas): q.position = p; q.color = (*c, 1)
    nt.links.new(a.outputs['Fac'], r.inputs[0]); return r.outputs[0]
def relieve(nt, b, *capas):
    ant = None
    for esc, fu, di, est in capas:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = esc; n.inputs['Detail'].default_value = 3; g = nt.nodes.new('ShaderNodeTexCoord'); m = nt.nodes.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = est; nt.links.new(g.outputs['Object'], m.inputs[0]); nt.links.new(m.outputs[0], n.inputs['Vector']); q = nt.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = fu; q.inputs['Distance'].default_value = di; nt.links.new(n.outputs['Fac'], q.inputs['Height'])
        if ant: nt.links.new(ant, q.inputs['Normal'])
        ant = q.outputs[0]
    nt.links.new(ant, b.inputs['Normal'])
def diente(*p):
    def f(nt, b, c):
        nt.links.new(tono(nt, *p), b.inputs['Base Color']); b.inputs['Subsurface Weight'].default_value = .35; b.inputs['Subsurface Radius'].default_value = (.06, .045, .03); b.inputs['Coat Weight'].default_value = .6; b.inputs['Coat Roughness'].default_value = .06; relieve(nt, b, (7, .16, .02, (1, 1, .35)), (60, .035, .006, (.5, .5, 3)))
    return f
def rosa(nt, b, c): nt.links.new(tono(nt, (0, (.80, .43, .39)), (.25, (.74, .33, .31)), (1, (.55, .16, .16))), b.inputs['Base Color']); b.inputs['Subsurface Weight'].default_value = .45; b.inputs['Subsurface Radius'].default_value = (.10, .035, .025); b.inputs['Coat Weight'].default_value = .28; b.inputs['Coat Roughness'].default_value = .27; relieve(nt, b, (9, .22, .03, (1, 1, 1)), (95, .10, .008, (1, 1, 1)))
def osea(nt, b, c):
    v = nt.nodes.new('ShaderNodeTexVoronoi'); v.feature = 'SMOOTH_F1'; v.inputs['Scale'].default_value = 30; gc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(gc.outputs['Object'], v.inputs['Vector']); t = nt.nodes.new('ShaderNodeAttribute'); t.attribute_name = 'tono'; r = _rampa(nt, v.outputs['Distance'], .12, .55); m = nt.nodes.new('ShaderNodeMath'); m.operation = 'MAXIMUM'; nt.links.new(r, m.inputs[0]); i = nt.nodes.new('ShaderNodeMath'); i.operation = 'SUBTRACT'; i.inputs[0].default_value = 1; nt.links.new(t.outputs['Fac'], i.inputs[1]); nt.links.new(i.outputs[0], m.inputs[1]); nt.links.new(_mez(nt, (.62, .43, .28, 1), (.88, .76, .58, 1), m.outputs[0]), b.inputs['Base Color']); q = nt.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = .5; q.inputs['Distance'].default_value = .03; nt.links.new(m.outputs[0], q.inputs['Height']); nt.links.new(q.outputs[0], b.inputs['Normal'])
mat('natural', (1, 1, 1), .24, fn=diente((0, (.80, .81, .80)), (.22, (.88, .85, .78)), (.7, (.87, .81, .69)), (1, (.80, .69, .50))))
mat('gastado', (1, 1, 1), .34, fn=diente((0, (.60, .55, .44)), (.3, (.72, .61, .42)), (1, (.62, .44, .24))))
mat('porcelana', (1, 1, 1), .14, fn=diente((0, (.84, .87, .90)), (.2, (.92, .92, .90)), (1, (.90, .87, .81))))
mat('rosa', (.7, .3, .3), .34, fn=rosa); mat('osea', (.9, .8, .6), .6, fn=osea); mat('muñon', (1, 1, 1), .4, fn=diente((0, (.80, .66, .44)), (1, (.72, .52, .30))))
def alin(nt, b, c):
    """Plástico claro: casi invisible de frente, blanco en las orillas y con brillo encima. 'tono' 0 = no se ve, 1 = filo"""
    N = lambda k, **e: (lambda n: ([n.inputs[int(i[1:])].__setattr__('default_value', v) for i, v in e.items()], n)[1])(nt.nodes.new(k)); L = nt.links.new
    a = N('ShaderNodeAttribute'); a.attribute_name = 'tono'; t = N('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (1, 1, 1, 1); l = N('ShaderNodeLayerWeight', _0=.5); p = N('ShaderNodeMath', _1=3.2); p.operation = 'POWER'; L(l.outputs['Facing'], p.inputs[0]); q = N('ShaderNodeMath', _1=.62); q.operation = 'MULTIPLY_ADD'; L(p.outputs[0], q.inputs[0]); L(a.outputs['Fac'], q.inputs[2]); b.inputs['Base Color'].default_value = (.80, .90, .96, 1); b.inputs['Roughness'].default_value = .25
    m = N('ShaderNodeMixShader'); L(q.outputs[0], m.inputs[0]); L(t.outputs[0], m.inputs[1]); L(b.outputs[0], m.inputs[2]); g = N('ShaderNodeBsdfAnisotropic', _1=.07) if False else nt.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .09; s = N('ShaderNodeAddShader'); f = N('ShaderNodeFresnel', _0=1.9); k = N('ShaderNodeMixShader'); L(f.outputs[0], k.inputs[0]); L(m.outputs[0], k.inputs[1]); L(g.outputs[0], k.inputs[2])
    ge = N('ShaderNodeNewGeometry'); z = N('ShaderNodeMixShader'); L(ge.outputs['Backfacing'], z.inputs[0]); L(k.outputs[0], z.inputs[1]); L(t.outputs[0], z.inputs[2]); v = N('ShaderNodeMath', _1=.0); v.operation = 'LESS_THAN'; L(a.outputs['Fac'], v.inputs[0]); y = N('ShaderNodeMixShader'); L(v.outputs[0], y.inputs[0]); L(z.outputs[0], y.inputs[1]); L(t.outputs[0], y.inputs[2]); L(y.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
mat('alin', (.80, .93, 1), .2, fn=alin)
class Boca:
    """T: {diente: (puntos, triángulos)}; s: +1 si la raíz va hacia arriba. Todo se mide con h = altura hacia la raíz"""
    def __init__(m, T, s, cuello, papila, baja={}, paso=.0085, fondo=.62, margen=.16):
        m.s, m.ps, m.paso, m.pap = s, list(T), paso, papila; m.O = {p: dte(T[p], 'natural', vox=.0085, n=6) for p in T}; P = {}
        for p, o in m.O.items():
            t = o.data; t.calc_loop_triangles(); k = len(t.vertices); q = np.zeros(k * 3); t.vertices.foreach_get('co', q); u = np.zeros(k * 3); t.vertices.foreach_get('normal', u); P[p] = (q.reshape(-1, 3), u.reshape(-1, 3))
        m.P = P; m.inc = {p: (P[p][0][:, 2] * s).min() for p in P}; m.H = {p: cuello + baja.get(p, 0) for p in P}; C = []; A = []; W = []
        for p in P: v = P[p][0]; h = v[:, 2] * s; q = v[(h > m.H[p] - .16) & (h < m.H[p] - .02), :2]; C.append((q.min(0) + q.max(0)) / 2)
        C = np.array(C); E = np.r_[[C[0] * 2 - C[1]], C, [C[-1] * 2 - C[-2]]]; cu = np.array([list(v)[:2] for v in curva([Vector((*q, 0)) for q in E], 40)]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(cu, axis=0), axis=1))]; tg = np.gradient(cu, axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None]; m.cu, m.L, m.tg = cu, L, tg; m.kd = cKDTree(cu)
        for i, p in enumerate(P):
            v = P[p][0]; h = v[:, 2] * s; q = v[(h < m.H[p] - .02)][:, :2]; j = m.kd.query(C[i])[1]; a = (q - cu[j]) @ tg[j]; b = (q - cu[j]) @ np.array([-tg[j][1], tg[j][0]]); A.append((L[j] + a.min(), L[j] + a.max())); W.append(np.ptp(b))
        m.U = np.array([(a + b) / 2 for a, b in A]); lim = [(A[i][1] + A[i + 1][0]) / 2 for i in range(len(A) - 1)]; m.B = np.array([A[0][0]] + lim + [A[-1][1]]); m.W = np.array(W)
        T3 = np.concatenate([P[p][0] for p in P]); lo, hi = T3.min(0) - margen, T3.max(0) + margen; z = sorted((s * (min(m.inc.values()) - .08), s * (cuello + fondo))); lo[2], hi[2] = z; m.lo = lo; m.n = np.ceil((hi - lo) / paso).astype(int); g = np.stack(np.meshgrid(*[lo[i] + np.arange(m.n[i]) * paso for i in range(3)], indexing='ij'), -1); m.g = g; pl = g.reshape(-1, 3)
        m.D = {}; ca = os.path.join(S, 'd-' + ''.join(map(str, P)) + f'-{s}-{fondo}-{paso}.npz')
        if os.path.exists(ca): m.D = dict((int(k), v.astype(float)) for k, v in np.load(ca).items())
        for p in P if not m.D else []:
            d, i = cKDTree(P[p][0]).query(pl, distance_upper_bound=.24, workers=4); ok = np.isfinite(d); r = np.full(len(pl), .24); w = pl[ok] - P[p][0][i[ok]]; pr = (w * P[p][1][i[ok]]).sum(1); r[ok] = np.where(np.abs(pr) > .3 * d[ok], np.sign(pr) * d[ok], pr); a, b = P[p][0].min(0), P[p][0].max(0); den = (~ok) & (pl > a).all(1) & (pl < b).all(1); r[den] = .24; m.D[p] = r.reshape(m.n)
        if not os.path.exists(ca): np.savez(ca, **{str(p): v.astype(np.float32) for p, v in m.D.items()})
        m.h, m.u, m.v = m.marco(g)
        m.hm = m.margen(m.u)
    def marco(m, q):
        j = m.kd.query(q[..., :2], workers=4)[1]; w = q[..., :2] - m.cu[j]; t = m.tg[j]; return q[..., 2] * m.s, m.L[j] + (w * t).sum(-1), w[..., 1] * t[..., 0] - w[..., 0] * t[..., 1]
    def margen(m, u, extra=0):
        i = np.clip(np.searchsorted(m.B, u) - 1, 0, len(m.U) - 1); r = np.clip(np.where(u < m.U[i], (u - m.U[i]) / (m.U[i] - m.B[i]), (u - m.U[i]) / (m.B[i + 1] - m.U[i])), -1, 1); return np.interp(u, m.U, [m.H[p] for p in m.ps]) - m.pap * np.abs(r) ** 2.3 + extra
    def fina(m, ps, paso=.0045, aire=.05):
        '''Otra rejilla, más cerrada, solo alrededor de unos dientes'''
        k = object.__new__(Boca); k.__dict__.update(m.__dict__); v = np.concatenate([m.P[p][0][m.P[p][0][:, 2] * m.s < m.H[p] + .06] for p in ps]); lo, hi = v.min(0) - aire, v.max(0) + aire; k.lo, k.paso = lo, paso; k.n = np.ceil((hi - lo) / paso).astype(int); g = np.stack(np.meshgrid(*[lo[i] + np.arange(k.n[i]) * paso for i in range(3)], indexing='ij'), -1); pl = g.reshape(-1, 3); k.D = {}
        for p in ps: d, i = cKDTree(m.P[p][0]).query(pl, k=4, workers=4); w = (pl[:, None] - m.P[p][0][i]); pr = (w * m.P[p][1][i]).sum(2).mean(1); k.D[p] = np.where(np.abs(pr) > .5 * d[:, 0], np.sign(pr) * d[:, 0], pr).reshape(k.n)
        k.ps = list(ps); k.h, k.u, k.v = m.marco(g); k.hm = m.margen(k.u); return k
    def hondo(m, h, u): H = np.interp(u, m.U, [m.H[p] for p in m.ps]); f = sua(-.03, .16, h - H); return h - (m.margen(u) * (1 - f) + (H - m.pap * .35) * f)
    def malla(m, F, mt, tono=None, suave=3):
        v, t, _, _ = marching_cubes(np.pad(F, 1, constant_values=.05), 0, spacing=(m.paso,) * 3); v = v + m.lo - m.paso; o = malla('m', v, [tuple(int(k) for k in q[::-1]) for q in t], mt, True); s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = suave; aplica(o); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); o.data.shade_smooth()
        if tono: m.pinta(o, tono)
        return o
    def pinta(m, o, f, crudo=False):
        k = len(o.data.vertices); q = np.zeros(k * 3); o.data.vertices.foreach_get('co', q); a = o.data.attributes.get('tono') or o.data.attributes.new('tono', 'FLOAT', 'POINT'); a.data.foreach_set('value', (f(q.reshape(-1, 3)) if crudo else np.clip(f(q.reshape(-1, 3)), 0, 1)).astype(np.float32))
    def esmalta(m, mt=None):
        for p, o in m.O.items():
            m.pinta(o, lambda q, p=p: (q[:, 2] * m.s - m.inc[p]) / (m.H[p] - m.inc[p]))
            if mt: o.data.materials.clear(); o.data.materials.append(MATS[mt])
    def junto(m, k=.05, sin=()):
        r = None
        for p in m.ps:
            if p not in sin: r = m.D[p] if r is None else smin(r, m.D[p], k)
        return r
    def encia(m, sin=(), extra=0, delgada=0):
        a = m.h - m.hm - extra; ah = m.hondo(m.h, m.u) - extra; d = m.junto(.075, sin); an = np.interp(m.u, m.U, m.W); g = d - (.010 + .040 * sua(0, .20, ah) - delgada); cres = np.abs(m.v) - an * (.34 + .16 * sua(.0, .30, ah)); g = smin(g, np.maximum(cres, -ah + .02), .09); return smax(g, -a, .028)
MATS = bpy.data.materials
def retrato(n, capas, mira, de, ancho, ang=20):
    """Retrato con luz de estudio; la orilla se desvanece después para que nada termine en un corte cuadrado"""
    arriba = CUAL in ('carillas', 'alineador'); sc.render.resolution_x = sc.render.resolution_y = int(LADO); todas = [o for c in capas for o in c]; k = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', k); bpy.context.collection.objects.link(o); sc.camera = o; k.angle = rad(ang); d = Vector(de).normalized(); mira = Vector(mira); o.location = mira + d * (ancho / 2 / math.tan(rad(ang) / 2)); o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .68, .74, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .22
    L = lambda c, t, e, col: luz(mira + Vector(c), t, e, col, mira); L((-1.5, -2.0, 1.5), .9, 46, (1, .95, .88)); L((2.2, -.9, .5), .55, 26, (1, .80, .60)); L((-2.0, .4, .2), .7, 24, (.75, .87, 1)); L((.3, 1.5, 2.0), 1.2, 44, (1, .97, .93)); L((.2, -2.2, -1.4), 1.3, 9, (1, .92, .86))
    for i, c in enumerate(capas):
        for x in todas: x.hide_render = x not in c
        sc.cycles.samples = int(MU) * (8 if n == 'alineador' and i else 1); sc.render.filepath = f'{S}/{n}-{i}.png'; bpy.ops.render.render(write_still=True)
        from PIL import Image as I
        im = np.array(I.open(sc.render.filepath).convert('RGBA')).astype(float); q = np.linspace(-1, 1, im.shape[0]); yy, xx = q[:, None], np.abs(q[None]); yy = np.maximum(0, -yy if arriba else yy); im[..., 3] *= 1 - sua(.50, .97, (xx ** 3 + yy ** 3) ** (1 / 3)) if i == 0 else 1 - sua(.66, .98, xx); I.fromarray(im.round().astype(np.uint8)).save(sc.render.filepath)
from mathutils import Matrix
from scipy.ndimage import map_coordinates, gaussian_filter
def mueve(o, d=(0, 0, 0), giro=0, eje=(0, 0, 1)):
    v = [x.co.copy() for x in o.data.vertices]; c = sum(v, Vector()) / len(v); o.data.transform(Matrix.Translation(Vector(d) + c) @ Matrix.Rotation(rad(giro), 4, Vector(eje)) @ Matrix.Translation(-c)); return o
def tinte(m, prof): return lambda q: (lambda h, u, v: m.hondo(h, u) / prof)(*m.marco(q))
def altura(m, p): return lambda q: (q[:, 2] * m.s - m.inc[p]) / (m.H[p] - m.inc[p])
if CUAL in ('carillas', 'alineador'):
    ps = [15, 14, 13, 12, 11, 21, 22, 23, 24, 25]; z0 = D[11][0][:, 2].min(); m = Boca({p: D[p] for p in ps}, 1, z0 + .37, .125, {13: .02, 23: .02, 12: -.025, 22: -.025, 14: -.02, 24: -.02, 15: -.04, 25: -.04}, fondo=.5); e = m.malla(m.encia(), 'rosa', tinte(m, .42))
    for o in m.O.values(): parte(o, (0, 0, z0 + .62), (0, 0, 1))
    if CUAL == 'carillas':
        m.esmalta('gastado'); fr = []
        for p in ps[1:9]:
            k = m.fina([p]); d = gaussian_filter(k.D[p], 1.5); i = ps.index(p); v = m.P[p][0]; v = v[v[:, 2] < m.inc[p] + .26]; c = (v.min(0) + v.max(0)) / 2; j = m.kd.query(c[:2])[1]; nx = np.array([m.tg[j][1], -m.tg[j][0]]); g = np.stack(np.meshgrid(*[k.lo[a] + np.arange(k.n[a]) * k.paso for a in range(2)], indexing='ij'), -1); fre = ((g - c[:2]) @ nx)[:, :, None] * np.ones(k.n[2]); tt = m.tg[j]; e1 = (v[:, :2] - c[:2]) @ tt; e2 = ((g - c[:2]) @ tt)[:, :, None] * np.ones(k.n[2]); lat = np.maximum(e1.min() - e2, e2 - e1.max())
            F = smax(d - .016, -(d + .014), .004); F = smax(F, -fre + .004, .012); F = smax(F, lat + .001, .010); F = smax(F, k.h - k.hm - .010, .012); fr.append(k.malla(F, 'porcelana', altura(m, p), 5))
        sol = [fr.pop(4)]; mueve(sol[0], (.04, -.34, -.12), 24, (.3, .15, 1)); retrato('carillas', [[e, *m.O.values()], fr, sol], (0, -.2, z0 + .25), (-.30, -1, -.10), 1.60)
    else:
        m.esmalta(); k = m.fina(ps, .0065, .07); d = k.junto(.035); F = smax(d - .020, k.h - k.hm + .004, .003); o = k.malla(F, 'alin', None, 5)
        def filo(q): h, u, v = m.marco(q); a = m.margen(u) - .004 - h; return np.where(a < .003, -1, .07 + .62 * (1 - sua(.004, .018, a)))
        m.pinta(o, filo, crudo=True); mueve(o, (0, -.02, -.10)); retrato('alineador', [[e, *m.O.values()], [o]], (0, -.2, z0 + .21), (.30, -1, -.16), 1.60)
if CUAL == 'implante':
    f = fila([48, 47, 46, 45, 44, 43] if 48 in D else [47, 46, 45, 44, 43]); m = Boca({p: f[p][:2] for p in f}, -1, .30, .10, {46: .045, 43: .03}, fondo=.95); i6 = m.ps.index(46); u0 = m.U[i6]; x = float(np.interp(u0, m.L, m.cu[:, 0])); an = (m.B[i6 + 1] - m.B[i6]) / 2; Y = -.05
    ven = smax(m.v - Y, (((np.abs(m.u - u0) / an / 1.04) ** 4 + (np.abs(m.h - .45) / .58) ** 4) ** .25 - 1) * an, .05); a = m.h - m.hm; W = np.interp(m.u, m.U, m.W); eg = m.encia((46,)); hu = smax(smin(m.junto(.08, (46,)) - .02, np.abs(m.v) - W * (.24 + .13 * sua(.1, .5, a)), .10), .17 - a, .05); hu = smax(hu, eg + .02, .01)
    ge = smax(smax(eg, -(hu - .002), .004), -ven, .012); gh = smax(hu, -ven, .008); e = m.malla(ge, 'rosa', tinte(m, .5)); b = m.malla(gh, 'osea', lambda q: sua(.012, .05, -map_coordinates(hu, ((q - m.lo) / m.paso).T, order=1, mode='nearest')), 2); m.esmalta(); bpy.data.objects.remove(m.O.pop(46))
    t = open(AQUI + '/secuencia.py').read(); exec(t[t.index('def rosca'):t.index('s = rosca')]); G = -.39; s = rosca(x, Y, G); a = [torno([(.040, -.03), (.05, -.004), (.074, .0), (.088, .05), (.068, .09), (.052, .20), (.044, .21), (.0001, .21)], (x, Y, G), 'oro', 72)]
    k = m.fina([46]); F = smax(k.D[46] + .055 * sua(-.10, .02, k.h - .33), k.h - .335, .02); c = k.malla(F, 'porcelana', altura(m, 46), 5); mueve(c, (0, Y * .4, .15)); retrato('implante', [[e, b, *m.O.values()], s, a, [c]], (x + .10, 0, -.40), (.22, -1, .24), 1.66)
if CUAL == 'puente':
    f = fila([48, 47, 46, 45, 44, 43, 42] if 48 in D else [47, 46, 45, 44, 43, 42]); m = Boca({p: f[p][:2] for p in f}, -1, .30, .10, {45: .02, 43: .03}, fondo=.6); e = m.malla(m.encia((45,)), 'rosa', tinte(m, .42)); m.esmalta(); k = m.fina([46, 45, 44]); mu = []
    for p in (46, 44): F = smax(k.D[p] + .030 + .03 * (1 - sua(.02, .26, k.h)), .075 - k.h, .03); F = smax(F, k.h - .42, .01); mu.append(k.malla(F, 'muñon', altura(m, p), 6)); bpy.data.objects.remove(m.O.pop(p))
    bpy.data.objects.remove(m.O.pop(45)); C = None
    for p in (46, 45, 44): F = k.D[p] - .004 + (.006 if p == 45 else .02) * sua(-.10, .0, k.h - k.hm); C = F if C is None else smin(C, F, .03)
    c = k.malla(smax(C, k.h - k.hm + .004, .014), 'porcelana', altura(m, 45), 5); mueve(c, (0, 0, .23)); retrato('puente', [[e, *mu, *m.O.values()], [c]], (m.cu[np.searchsorted(m.L, m.U[m.ps.index(45)])][0] + .03, 0, -.13), (.26, -1, .30), 1.62)
