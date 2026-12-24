"""Junta los cuadros de la película en 4 paquetes por tamaño, de los más salteados a los de en medio.
Uso: python empaca.py CARPETA_PARES CARPETA_IMPARES DESTINO     (pares: 120 cuadros; impares: los 119 de en medio)
Cada paquete: cuántos, luego (número, bytes) de cada cuadro, y al final las imágenes webp ya sobre el color de la página."""
import sys, os, io, struct; import numpy as np; from PIL import Image; from concurrent.futures import ThreadPoolExecutor
A, B, S = sys.argv[1:4]; FONDO = np.array([18, 17, 16.]); TOT = 239
def cuadro(i):
    f = f'{A}/f{i // 2:03d}.png' if i % 2 == 0 else f'{B}/f{i:03d}.png'
    if not os.path.exists(f): return i, None
    m = Image.open(f).convert('RGBA'); r = []
    for lado, q in ((960, 80), (720, 76)):
        a = np.asarray(m.resize((lado, lado), Image.LANCZOS) if lado != m.width else m).astype(float); y = np.linspace(0, 1, lado)[:, None]; al = a[..., 3] / 255 * np.clip(y / .05, 0, 1) * np.clip((1 - y) / .12, 0, 1); c = a[..., :3] * al[..., None] + FONDO * (1 - al[..., None]); b = io.BytesIO(); Image.fromarray(c.round().astype(np.uint8)).save(b, 'webp', quality=q, method=5); r.append(b.getvalue())
    return i, r
with ThreadPoolExecutor(4) as t: C = {i: r for i, r in t.map(cuadro, range(TOT)) if r}
print('cuadros', len(C)); vistos = set()
for k, paso in enumerate((8, 4, 2, 1)):
    ids = [i for i in C if i not in vistos and (i % paso == 0 or i == TOT - 1)]; vistos |= set(ids)
    for j, n in enumerate('gm'):
        with open(f'{S}/{n}{k}.bin', 'wb') as f: f.write(struct.pack('<I', len(ids))); [f.write(struct.pack('<II', i, len(C[i][j]))) for i in ids]; [f.write(C[i][j]) for i in ids]
