/* Trabaja aparte de la página: descarga los paquetes de la película y descomprime los cuadros antes de que hagan falta, para que el scroll nunca espere */
const B = []; let cola = [], n = 0; const vuelo = new Set();
const sigue = () => { while (n < 3 && cola.length) { const i = cola.shift(); if (!B[i] || vuelo.has(i)) continue; n++; vuelo.add(i); createImageBitmap(B[i]).then(m => postMessage({ i, m }, [m]), () => postMessage({ falla: 1 })).finally(() => { n--; vuelo.delete(i); sigue(); }); } };
onmessage = async ({ data: d }) => {
  if (d.quiere) { cola = d.quiere; return sigue(); }
  try {
    for (const u of d.trae) {
      const r = await fetch(u); if (!r.ok) throw 0; const a = await r.arrayBuffer(), v = new DataView(a), k = v.getUint32(0, true); let o = 4 + k * 8;
      for (let j = 0; j < k; j++) { const l = v.getUint32(8 + j * 8, true); B[v.getUint32(4 + j * 8, true)] = new Blob([new Uint8Array(a, o, l)], { type: 'image/webp' }); o += l; }
      postMessage({ llego: 1 });
    }
    postMessage({ todo: 1 });
  } catch { postMessage({ falla: 1 }); }
};
