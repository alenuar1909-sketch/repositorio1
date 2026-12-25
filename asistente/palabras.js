/* Lo que se le puede decir a NUVIA, para que su propio oído sepa qué esperar. Las palabras que el modelo no trae se arman con pedazos
   que suenan igual y al salir se escriben bien. "Nubia" suena idéntico a NUVIA. */
(function(raiz){
'use strict';
const SUENA=[['odontograma','o don to grama'],['oclusal','o cruz al'],['mesial','mes y al'],['sellador','sella dor'],['incisal','inicia al'],['agéndalo','agenda lo'],['agéndala','agenda la'],['agéndale','agenda le'],['agéndame','agenda me'],['nuvia','nubia']];
const UNI='uno dos tres cuatro cinco seis siete ocho'.split(' '),DEC={1:'once doce trece catorce quince dieciséis diecisiete dieciocho',2:'veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho'},Y={3:'treinta',4:'cuarenta',5:'cincuenta',6:'sesenta',7:'setenta',8:'ochenta'};
const piezas=[];for(let c=1;c<9;c++)for(let u=1;u<(c>4?6:9);u++)piezas.push(DEC[c]?DEC[c].split(' ')[u-1]:Y[c]+' y '+UNI[u-1]);
const HORAS='una dos tres cuatro cinco seis siete ocho nueve diez once doce'.split(' '),DIAS='lunes martes miércoles jueves viernes sábado mañana hoy'.split(' '),MONTOS='quinientos|ochocientos|mil|mil doscientos|mil quinientos|dos mil|dos mil quinientos|tres mil|cuatro mil|cinco mil|seis mil|siete mil|siete mil quinientos|ocho mil|ocho mil quinientos|diez mil|quince mil'.split('|');
const TRATA='caries corona endodoncia resina implante extracción carilla fractura sellador amalgama'.split(' '),CARAS='oclusal mesial distal vestibular lingual palatina incisal'.split(' ');
const VER='la agenda|la radiografía|el odontograma|el presupuesto|la ficha|los pagos|la cuenta|la sala de espera|los pendientes|el plan|el plan por etapas|el inicio|los mensajes|el inventario|los reportes|la caja|los gastos|el laboratorio|las tareas|las encías|los interesados|el historial|la agenda de hoy|la agenda de mañana|la agenda del mes|los dientes de leche|los dientes permanentes'.split('|');
const SUELTAS='sí|no|confirmar|confirmo|cancela|guárdalo|guardar|correcto|adelante|listo|deshacer|rehacer|hoy|inicio|ayuda|regresa|cierra|agenda|radiografía|odontograma|presupuesto|pagos|ficha|plan|gracias|eso es todo|siguiente paciente|llama al siguiente|quién sigue|la uno|la dos|la tres|la primera|la segunda|la tercera|opción uno|opción dos|opción tres|agranda|acerca|aleja|más grande|más chica|radiografía completa|invierte los colores|más contraste|más brillo|más a la derecha|más a la izquierda|más arriba|más abajo|número a las piezas|arma el presupuesto|mándalo por whatsapp|manda se lo por whatsapp|envía el presupuesto|manda el recordatorio|haz un descuento del cinco por ciento|descuento del diez por ciento|descuento del quince por ciento|descuento del veinte por ciento|agrega una limpieza|quita la limpieza|agrega un blanqueamiento|agrega una guarda|cuánto debe|cuánto cuesta|cancela la cita|mueve la cita|agéndale una cita|ya terminé|ya quedó|activa los gestos|quita los gestos|deja de escuchar|anota que|apunta que|agrega una nota|imprime el presupuesto|corrige'.split('|');
const plano=t=>String(t).toLowerCase().replace(/[^a-záéíóúüñ ]+/g,' ').replace(/\s+/g,' ').trim();
const suena=t=>{t=' '+plano(t)+' ';for(const[a,b]of SUENA)t=t.split(' '+a+' ').join(' '+b+' ');return t.trim()};
function frases(nombres){const l=[...SUELTAS];
  for(const v of VER)for(const a of['abre','muestra','muéstrame','enséñame','ve a'])l.push(a+' '+v);
  for(const p of piezas)l.push('en la '+p,'la pieza '+p,'borra la '+p,'agranda la '+p,'agranda la pieza '+p,'de la '+p+' ya quedó',p+' y',p+' oclusal',p+' mesial',p+' distal',p+' vestibular');
  piezas.forEach((p,i)=>{for(const q of[piezas[i-1],piezas[i+1]])if(q)l.push(p+' '+q,p+' y '+q,p+' y la '+q);l.push('y la '+p)});
  for(const t of TRATA){l.push(t+' en la',t+' de la','la '+t+' de la','quita la '+t,'terminé la '+t+' de la','y '+t+' en la');for(const m of['ocho mil','siete mil quinientos'])l.push('la '+t+' en '+m)}
  for(const c of CARAS)l.push(c+' y '+t0,c);
  for(const m of MONTOS)l.push('un pago de '+m+' en efectivo','registra un pago de '+m+' con tarjeta','un abono de '+m+' por transferencia','descuento de '+m+' pesos','ponla en '+m);
  for(const h of HORAS)l.push('a las '+h,'a la '+h,'a las '+h+' y media','a las '+h+' y cuarto','a las '+h+' de la mañana','a las '+h+' de la tarde');
  for(const d of DIAS)l.push('agéndalo el '+d+' a las','agéndalo '+d+' a las','cita el '+d+' a las','la cita al '+d+' a las','la agenda del '+d);
  for(const n of nombres||[])l.push('abre la ficha de '+n,'la ficha de '+n,'busca a '+n,'llama a '+n,'agenda a '+n,'escríbele a '+n,n+' confirmó',n+' ya pagó');
  const f=[...new Set(l.map(suena).filter(Boolean))];return['nubia','oye nubia',...f,...f.map(x=>'nubia '+x),'novia','lluvia','nuria','rubia','[unk]']}
const t0='oclusal',EXACTAS=new Set([...SUELTAS.filter(x=>x.includes(' ')&&!/ que$/.test(x)),...VER.flatMap(v=>['abre','muestra','muéstrame','enséñame','ve a'].map(a=>a+' '+v))]);
/* Lo que oyó, ya escrito como lo entiende cerebro.js */
const escribe=(t,libre)=>{t=' '+String(t).replace(/\[unk\]/g,' ').replace(/\s+/g,' ').trim()+' ';for(const[a,b]of[...SUENA].sort((x,y)=>y[1].length-x[1].length))t=t.split(' '+b+' ').join(' '+a+' ');t=t.replace(/ por ?ciento /g,' por ciento ').trim();t=t.replace(/^(nuvia |nuria |novia )?(?:a|ha|han|la|y)? ?nota que /,(m,n)=>(n?'nuvia ':'')+'anota que ');return libre&&/^(se|si)$/.test(t)?'sí':libre&&/^(nos|los|mo)$/.test(t)?'no':t};
/* La lectura con órdenes siempre quiere oír una orden, hasta en una plática. Solo vale si la lectura libre oyó algo parecido. */
const llano=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z ]/g,''),CASI=/^(?:nuvia|nubia|nuria|rubia|novia|novias|lluvia|lluvias|lubia|livia|olivia|nube|nubes|nueva|nuevas|nueve|bolivia|obvia|subia|movia|bowie|via|gubia|muy|voy)$/,ANTES=/^(?:la|su|una?|mi|tu|con|de|del|mucha|esta|esa|las|sus|es)$/;
const parecido=(a,b)=>{a=llano(a).replace(/ /g,'').replace(/v/g,'b').replace(/h/g,'');b=llano(b).replace(/ /g,'').replace(/v/g,'b').replace(/h/g,'');if(!a||!b)return 0;let f=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let d=f[0];f[0]=i;for(let j=1;j<=b.length;j++){const x=f[j];f[j]=Math.min(f[j]+1,f[j-1]+1,d+(a[i-1]===b[j-1]?0:1));d=x}}return 1-f[b.length]/Math.max(a.length,b.length)};
function coteja(g,l,final){if(!g)return g;if(!l)return final||!/\bnuvia\b/.test(g)?g:'';
  if(/\bnuvia\b/.test(g)&&!/\bnuvia\b/.test(l)){const w=llano(l).split(' '),k=w.findIndex(x=>CASI.test(x));const r=g.replace(/^nuvia ?/,''),lr=llano(l),lk=llano(r);
    const claro=final&&g.startsWith('nuvia')&&(r?lk.includes(' ')&&lr.length>lk.length&&parecido(lk,lr.slice(-lk.length-1))>.72:/^no (?:yo|huir|bowie|via|vi|bien|hay|voy)$/.test(lr)); // la orden coincide y delante hay algo más: era su nombre
    if(!claro&&(k<0||(k&&ANTES.test(w[k-1]))))g=g.replace(/\bnuvia\b/g,' ').replace(/\s+/g,' ').trim()}
  if(final){const r=g.replace(/^nuvia /,''),k=(' '+l+' ').indexOf(' '+r+' ');if(r.includes(' ')&&k>=0&&l.length>k+r.length)return(g===r?'':'nuvia ')+l.slice(k)} // la libre oyó lo mismo y algo más: “…de Ana”
  return final&&parecido(g,l)<(EXACTAS.has(g.replace(/^nuvia /,''))?.3:api.LIMITE)?'':g}
/* Cuando NUVIA espera un sí o un no: una lista corta, con palabras parecidas para que no confirme de más. l es la lectura libre. */
const RESPUESTAS=['sí','sí claro','sí por favor','no','confirmar','confirmo','correcto','dale','guárdalo','cancela','adelante','listo','maría','mes','aquí','así','y','qué','bien','ti','mi','ya','ahí','a ver','se','es','día','diosa','[unk]'];
function responde(c,l){l=llano(l||'');if(/^(sí claro|sí por favor|confirmar|confirmo|correcto|dale|guárdalo|cancela|adelante|listo|no)$/.test(c))return parecido(c,l)>.3||!l?c:'';
  if(c==='sí')return/^(aqui|ahi|ti|te|mi|que|bien)$/.test(l)?'':'sí';if(c==='se')return/^(|si|se|sen|el)$/.test(l)?'sí':'';return''}
const api={RESPUESTAS,responde,frases,escribe,coteja,parecido,LIMITE:.55};if(typeof module!=='undefined')module.exports=api;else raiz.Palabras=api;
})(typeof window!=='undefined'?window:globalThis);
