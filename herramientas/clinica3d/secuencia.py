"""Película del implante para Élite Dental: se separa en piezas y se arma en su lugar.
Uso: python secuencia.py DIENTES CARPETA lado muestras total desde paso   (guarda f000.png... y puntos.json)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
R, S, LADO, MU, TOT, DE, PASO = sys.argv[1:3] + [int(x) for x in sys.argv[3:8]]
sys.argv = ['piezas', R, S, 'nada', str(MU), str(LADO)]
exec(open(os.path.dirname(os.path.abspath(__file__)) + '/piezas.py').read())
LADO = int(LADO)
from bpy_extras.object_utils import world_to_camera_view
paso = lambda a, b, x: (lambda t: t * t * t * (t * (6 * t - 15) + 10))(max(0, min(1, (x - a) / (b - a))))
f = fila([47, 46, 45, 44]); G = -.30; C = [(f[p][2], 0) for p in f]; an = [f[p][4] * 1.12 + .04 for p in f]; e = tejido(C, 'enc', G, -.62, an, .10, huecos=[1]); h = tejido(C, 'hue', -.47, -1.0, [a * .93 for a in an], .03); x = f[46][2]; [dte(f[p]) for p in (47, 45, 44)]
parte(e, (0, -.055, 0), (0, -1, 0)); parte(h, (0, -.063, 0), (0, -1, 0)); fin = f[44][2] + f[44][3] / 2 + .02; ini = f[47][2] - f[47][3] / 2 - .02
for o in (e, h): parte(o, (fin, 0, 0), (1, 0, 0)); parte(o, (ini, 0, 0), (-1, 0, 0))
Y = -.07; Z = G - .06
def rosca(x, y, z):
    """Tornillo con rosca helicoidal de verdad, para que al girar se vea que avanza"""
    n = 72; v = []; q = []; H = 200
    for i in range(H + 1):
        t = i / H; zz = -.52 + t * .47; r0 = np.interp(t, [0, .04, .35, 1], [.010, .045, .062, .070])
        for j in range(n):
            fase = (zz / .042 - j / n) % 1; dien = max(0, 1 - abs(fase - .5) / .30); v.append((( r0 + .021 * min(1, t * 9, (1 - t) * 14) * dien ** .7) * cos(2 * pi * j / n), (r0 + .021 * min(1, t * 9, (1 - t) * 14) * dien ** .7) * sin(2 * pi * j / n), zz))
    for i in range(H):
        for j in range(n): q.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    q.append(tuple(range(n - 1, -1, -1))); o = malla('rosca', v, q, 'titanio', True); o.location = (x, y, z); c = torno([(.0705, -.052), (.082, -.045), (.084, -.004), (.080, 0), (.052, 0), (.046, -.03), (.0001, -.03)], (x, y, z), 'titanio', 72); return [o, c]
s = rosca(x, Y, Z); a = [torno([(.040, -.03), (.05, -.004), (.074, .0), (.088, .06), (.064, .10), (.05, .21), (.044, .216), (.0001, .216)], (x, Y, Z), 'oro', 72)]
c = dte((f[46][0] - [x, 0, 0], f[46][1]), 'esm2', vox=.008, corte=[((0, 0, G + .015), (0, 0, -1))], n=6); c.location = (x, Y + .04, 0); c = [c]
piezas = [s, a, c]; base = [[o.location.copy() for o in p] for p in piezas]
w.node_tree.nodes['Background'].inputs[1].default_value = .16
piv = bpy.data.objects.new('luces', None); bpy.context.collection.objects.link(piv)
def foco(p, t, e, col, hacia=(0, 0, 0)): luz(p, t, e, col, hacia); bpy.context.collection.objects[-1].parent = piv
foco((-1.7, -1.5, 1.9), 1.1, 46, (1, .93, .84)); foco((2.1, .9, .7), .7, 60, (1, .72, .48)); foco((-1.9, 1.3, .3), .8, 34, (.70, .85, 1)); foco((.4, 1.9, 2.2), 1.3, 60, (1, .96, .9))
k = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', k); bpy.context.collection.objects.link(cam); sc.camera = cam; k.dof.use_dof = True; k.dof.aperture_fstop = .9; k.sensor_width = 36; k.lens = 62; sc.render.resolution_x = sc.render.resolution_y = LADO; sc.render.use_persistent_data = True; sc.cycles.seed = 3
ALTO = 1.75 # las piezas empiezan flotando arriba de la encía
inter = lambda t, P: [float(np.interp(0, [0], [0]))] if not P else [P[i][1][j] + (P[i + 1][1][j] - P[i][1][j]) * paso(P[i][0], P[i + 1][0], t) for i in [max(j2 for j2 in range(len(P) - 1) if t >= P[j2][0] or j2 == 0)] for j in range(len(P[0][1]))]
# tiempo: (giro, altura, distancia, a qué altura mira, qué tan a la derecha mira)
CAM = [(0, (-62, .22, 1.25, -.13)), (.18, (-16, .16, 2.1, -.33)), (.32, (8, .10, 3.0, -.42)), (.44, (18, .10, 3.0, -.42)), (.68, (14, .42, 3.0, -.06)), (.86, (6, .40, 2.62, -.04)), (1, (1, .30, 2.42, -.03))]
pts = {}
for n in range(DE, TOT, PASO):
    t = n / (TOT - 1); sube = 1 - paso(.40, .60, t); ab = paso(.18, .36, t)
    dz = [ALTO * (1 - paso(.40, .69, t)) - .34 * ab * (1 - paso(.44, .62, t)), ALTO * (1 - paso(.42, .80, t)) + .06 * ab * (1 - paso(.6, .8, t)), ALTO * (1 - paso(.44, .90, t)) + .40 * ab * (1 - paso(.66, .90, t))]
    gi = [rad(-60) * t * 3 - rad(360 * 5) * paso(.50, .70, t), rad(-40) * t * 3, rad(30) * sin(t * 3.4) * (1 - paso(.5, .88, t))]
    for p, b, d, g in zip(piezas, base, dz, gi):
        for o, q in zip(p, b): o.location = q + Vector((0, 0, d)); o.rotation_euler = (0, 0, g)
    g, al, di, mz = inter(t, CAM); foca = Vector((x + (0 - x) * paso(.44, .66, t) * .55, Y, ALTO * (1 - paso(.42, .64, t)) + mz + (-.40) * paso(.44, .64, t))); cam.location = foca + Vector((sin(rad(g)) * di, -cos(rad(g)) * di, al * di * .5)); cam.rotation_euler = (foca - cam.location).to_track_quat('-Z', 'Y').to_euler(); k.dof.focus_distance = max(.3, di - .1); piv.location = foca; piv.rotation_euler = (0, 0, rad(g * .35)); bpy.context.view_layer.update()
    pts[n] = [[round(v, 4) for v in world_to_camera_view(sc, cam, p[0].location + Vector((0, 0, zz)))[:2]] for p, zz in zip(piezas, (-.25, .1, -.14))]
    sc.render.filepath = f'{S}/f{n:03d}.png'; bpy.ops.render.render(write_still=True)
json.dump(pts, open(f'{S}/puntos-{DE}.json', 'w'))
