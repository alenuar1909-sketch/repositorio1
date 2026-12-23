// Abre una parte de la clínica o de la gestión por el camino real: Más y luego su botón
module.exports=async(p,k)=>{await p.click('#nav [data-ver=mas]');await p.click(`#escena [data-pes=${k}]`)};
module.exports.TODO=['caja','inventario','laboratorio','tendencias','automatico','gestos'];
