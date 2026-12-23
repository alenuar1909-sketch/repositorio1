"""Convierte los dientes de BodyParts3D (STL) en nuvia/assets/dientes3d.bin (gzip).
Uso: python3 dientes3d.py CARPETA_STL SALIDA [CARPETA_LIBRERIAS]   (numpy, scipy, fast-simplification)
Modelos: BodyParts3D, (c) The Database Center for Life Science, CC BY-SA 2.1 Japon.
Solo se guardan los 14 del lado derecho; el izquierdo se refleja en el navegador."""
import sys, gzip, json, struct
if len(sys.argv) > 3: sys.path.insert(0, sys.argv[3])
import numpy as np, fast_simplification as fs
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree
# FMA -> pieza (FDI); la 46 va primero y con mas detalle
P = {'55705':46,'55706':47,'55695':45,'55694':44,'55686':43,'57140':42,'57142':41,'55681':11,'55680':12,'55798':13,'55689':14,'55688':15,'55698':16,'55697':17}
CEN, ESC = np.array([-.66, 1468., 160.]), 30.
def lee(f):
    b = open(f, 'rb').read(); n = int.from_bytes(b[80:84], 'little')
    a = np.frombuffer(b[84:84+50*n], dtype=np.dtype([('n','<f4',3),('v','<f4',(3,3)),('a','<u2')]))['v'].reshape(-1, 3)
    v, i = np.unique(a.round(4), axis=0, return_inverse=True); t = i.reshape(-1, 3)
    return v.astype('f8'), t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
def normales(v, t):
    c = np.cross(v[t[:,1]]-v[t[:,0]], v[t[:,2]]-v[t[:,0]]); n = np.zeros_like(v)
    for k in range(3): np.add.at(n, t[:,k], c)
    return n/np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def vecinos(v, t):
    e = np.vstack([t[:,[0,1]], t[:,[1,2]], t[:,[2,0]]]); e = np.vstack([e, e[:,::-1]])
    m = coo_matrix((np.ones(len(e)), (e[:,0], e[:,1])), shape=(len(v),)*2).tocsr(); m.data[:] = 1
    return m.multiply(1/np.maximum(np.asarray(m.sum(1)), 1)).tocsr()
piezas, cuerpo = [], b''
for fma, fdi in P.items():
    v, t = lee(f'{sys.argv[1]}/FMA{fma}.stl'); v = (np.c_[v[:,0], v[:,2], -v[:,1]] - CEN)/ESC
    n = normales(v, t); m = vecinos(v, t)
    # Surcos: que tanto se hunde cada punto respecto a su alrededor, en varias escalas
    s = v; h = 0
    for k in range(24):
        s = m @ s
        if k in (3, 9, 23): h = h + np.einsum('ij,ij->i', s - v, n)
    h = np.clip(h/np.percentile(np.abs(h), 97), -1, 1)
    for _ in range(2): h = m @ h
    meta = 7200 if fdi == 46 else 1100 if fdi % 10 > 5 else 760
    v2, t2 = fs.simplify(v.astype('f4'), t.astype('i4'), target_count=min(meta, len(t)), agg=4)
    i = cKDTree(v).query(v2)[1]; lo, hi = v2.min(0), v2.max(0)
    # orden por primer uso y diferencias: comprime mejor
    o = {}; [o.setdefault(int(x), len(o)) for x in t2.ravel()]; ord_ = np.array(list(o)); inv = np.full(len(v2), 0); inv[ord_] = np.arange(len(ord_))
    v2, i, t2 = v2[ord_], i[ord_], inv[t2]
    q = np.round((v2-lo)/(hi-lo)*65535).astype('u2'); nn = np.round(n[i]*127).astype('i1'); a = np.round((h[i]*.5+.5)*255).astype('u1')
    dq = np.diff(q.astype('i4'), axis=0, prepend=0).astype('i2'); dt = np.diff(t2.ravel().astype('i4'), prepend=0).astype('i2')
    piezas.append({'p': fdi, 'v': len(v2), 'i': int(t2.size), 'lo': lo.round(5).tolist(), 'hi': hi.round(5).tolist()})
    cuerpo += b''.join(x.tobytes() for x in [dq.T.copy(order='C'), dt]) + nn.T.copy(order='C').tobytes() + a.tobytes(); cuerpo += b'\0'*(-len(cuerpo) % 4)
j = json.dumps(piezas, separators=(',', ':')).encode(); j += b' '*(-len(j) % 4)
g = gzip.compress(struct.pack('<I', len(j)) + j + cuerpo, 9, mtime=0); open(sys.argv[2], 'wb').write(g)
print(len(g), 'bytes;', sum(p['i'] for p in piezas)//3, 'triangulos guardados;', [(p['p'], p['v'], p['i']//3) for p in piezas])
