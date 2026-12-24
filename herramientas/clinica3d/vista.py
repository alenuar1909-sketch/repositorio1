"""Vista rápida: python vista.py FUENTE DIENTES SALIDA nombre x y z  tx ty tz fov ancho alto muestras ..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modelo import *
F, R, S = sys.argv[1:4]; arma(F, R); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.render.threads_mode = 'AUTO'
print('caras', sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); sc.camera = o; c.sensor_fit = 'VERTICAL'; a = sys.argv[4:]
for x in bpy.data.objects:
    if x.get('parte') == 'puertai' and '--abre' in a: x.location.x -= 1.3
    if x.get('parte') == 'puertad' and '--abre' in a: x.location.x += 1.3
a = [x for x in a if x != '--abre']
while a:
    n, *v = a[:11]; a = a[11:]; v = [float(q) for q in v]; o.location = v[:3]; o.rotation_euler = (Vector(v[3:6]) - Vector(v[:3])).to_track_quat('-Z', 'Y').to_euler(); c.angle_y = rad(v[6]); sc.render.resolution_x, sc.render.resolution_y, sc.cycles.samples = [int(q) for q in v[7:10]]; sc.render.filepath = f'{S}/{n}.png'; bpy.ops.render.render(write_still=True)
