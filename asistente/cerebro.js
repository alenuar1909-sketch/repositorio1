/* Entiende frases en español y las convierte en acciones. No toca la pantalla. */
(function(raiz){
'use strict';
const U={cero:0,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiuno:21,veintiun:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29};
const D={treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90};
const C={cien:100,ciento:100,doscientos:200,trescientos:300,cuatrocientos:400,quinientos:500,seiscientos:600,setecientos:700,ochocientos:800,novecientos:900};
const DIAS=['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

/* Lo que se dice alrededor de la orden y no cambia nada: el nombre, el saludo, la cortesía */
const LLANO='(?:n(?:u|ou|ew|ue)[bv](?:i|y)[aá]?|nu[bv][ií]a|new via|nu via)',CORTES='(?:por fa(?:vor)?|porfa(?:s|vor)?|please|si eres tan amable|si puedes|gracias|muchas gracias)';
const AL_INICIO=new RegExp(`^(?:(?:oye|hey|ey|hola|a ver|bueno|este|eh+|mmm*|y|entonces|ahora|oye,|${LLANO}|${CORTES})[\\s,.:;!¡]+)+(?=\\S)`,'i'),AL_FINAL=new RegExp(`(?:[\\s,.]+(?:${LLANO}|${CORTES}|ahora|ya))+[\\s,.!]*$`,'i'),RUEGO=/^(?:(?:me |nos )?(?:puedes|podrias|podrías|puede|podria|podría)|quiero que(?: me)?|necesito que(?: me)?)\s+(?=\S)/i;
const sinAdornos=t=>{const a=String(t||'').trim().replace(AL_INICIO,''),b=a.replace(AL_FINAL,'');if(new RegExp(`^${LLANO}$`,'i').test(b))return'';return(/(^|\s)(a|de|del|con|para|el|la)$/i.test(b)?a:b).replace(RUEGO,'').trim()}; // “abre a Nubia” sí nombra a alguien
/* Errores de oído frecuentes del dictado con palabras del consultorio */
const OIDO=[[/\b(?:odonto ?grama|o ?don ?to ?grama|hodontograma|odontogramo|autograma)\b/g,'odontograma'],[/\b(?:carie|caris|carias|carries|cari es)\b/g,'caries'],[/\b(?:en dodoncia|endodoncea|endo doncia)\b/g,'endodoncia'],[/\brecina(s?)\b/g,'resina$1'],[/\b(?:ocluzal|oclusar|o crucial|o causal)\b/g,'oclusal'],[/\b(?:mecial|messial|mezial)\b/g,'mesial'],[/\bradio grafia\b/g,'radiografia'],[/\b(?:pre supuesto|presupuestos)\b/g,'presupuesto'],[/\bin plante\b/g,'implante'],[/\b([1-8])0 y ([1-9])\b/g,'$1$2'],[/\b(?:guats?ap+|wuasap|whats app|guat sap)\b/g,'whatsapp']];
function limpiar(t){
  return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/(\d)[.,](\d{3})(?!\d)/g,'$1$2').replace(/(\d)\.00\b/g,'$1')
    .replace(/\b([1-4])\.([1-8])\b/g,'$1$2')
    .replace(/\s*(?:%|por ciento)/g,' % ').replace(/[$¿?¡!"“”;]/g,' ').replace(/,/g,' , ').replace(/\.(?=\s|$)/g,' , ')
    .replace(/\s+/g,' ').trim();
}
/* "treinta y seis" → 36 · "tres seis" → 36 · "ocho mil quinientos" → 8500 */
function numeros(t){
  const p=t.split(' '),out=[];let i=0;
  const chico=()=>{ // número menor a mil desde i
    let v=0,hay=false,w=p[i];
    if(/^\d{1,3}$/.test(w)){i++;return +w}
    if(w in C){v+=C[w];hay=true;w=p[++i]}
    if(w in D){v+=D[w];hay=true;i++;if(p[i]==='y'&&U[p[i+1]]>0&&U[p[i+1]]<10){v+=U[p[i+1]];i+=2}else if(U[p[i]]>0&&U[p[i]]<10&&!C[w])v+=U[p[i++]]}
    else if(w in U){const a=U[w];hay=true;i++;
      if(v===0&&a>0&&a<10&&U[p[i]]>0&&U[p[i]]<10&&p[i+1]!=='mil'){v=a*10+U[p[i++]]}else v+=a}
    return hay?v:null;
  };
  while(i<p.length){
    if(p[i]==='un'&&p[i+1]==='mil')i++;
    const ini=i;let v=p[i]==='mil'?1:chico();
    if(v===null){out.push(p[i++]);continue}
    if(p[i]==='mil'){i++;v*=1000;const j=i;if(i<p.length&&(p[i] in C||p[i] in D||p[i] in U||/^\d{3}$/.test(p[i]))){const r=chico();if(r!==null)v+=r;else i=j}}
    if(i===ini)i++;
    out.push(String(v));
  }
  return out.join(' ').replace(/(\d) %/g,'$1%');
}
const TIPOS=[
  ['caries',/^(caries|picad[ao]s?|cariad[ao]s?)$/],['endodoncia',/^(endodoncias?|conductos?)$/],['corona',/^(coronas?)$/],
  ['implante',/^(implantes?)$/],['extraccion',/^(extraccion(es)?|extraer(la|lo)?|sacar(la|lo)?)$/],
  ['ausente',/^(falta|faltan|ausentes?|faltante|perdid[ao])$/],['resina',/^(resinas?|obturacion(es)?|empastes?|amalgamas?)$/],['sellador',/^selladore?s?$/],['carilla',/^carillas?$/],['fractura',/^(fracturas?|fracturad[ao]s?)$/]];
const EXTRA=[['limpieza',/\blimpiezas?\b/],['blanqueamiento',/\bblanqueamientos?\b/],['guarda',/\bguardas?\b(?! (el|la|los|eso|todo|cambios))/]];
const CARAS={oclusal:'oclusal',incisal:'oclusal',mesial:'mesial',distal:'distal',vestibular:'vestibular',lingual:'lingual',palatina:'lingual',palatino:'lingual',palatal:'lingual'};
const tipoDe=w=>{for(const [n,r] of TIPOS)if(r.test(w))return n;return null};
const pieza=w=>/^([1-4][1-8]|[5-8][1-5])$/.test(w)?+w:null;
const piezas=t=>[...new Set(t.split(' ').map(pieza).filter(Boolean))];
const montos=t=>(t.match(/\b\d{3,6}\b(?!%)/g)||[]).map(Number);
function concepto(t){for(const w of t.split(' ')){const k=tipoDe(w);if(k&&k!=='ausente'&&k!=='fractura')return k}for(const [n,r] of EXTRA)if(r.test(t))return n;return null}

/* A quién nombra la frase. Devuelve todos los que empatan, para preguntar en vez de adivinar.
   "Corona" o "Enero" no cuentan como apellido: son palabras de las órdenes. */
const comun=w=>w.length<3||tipoDe(w)||CARAS[w]||w in U||w in D||w in C||DIAS.includes(w)||MESES.includes(w)||/^(del|las|los|limpieza|guarda|blanqueamiento|efectivo|tarjeta)$/.test(w);
function menciona(texto,nombres){const w=new Set(limpiar(texto).split(' '));let max=0,l=[];
  for(const p of nombres||[]){const k=limpiar(p).split(' ').filter(x=>!comun(x)&&w.has(x)).length;if(!k||k<max)continue;if(k>max){max=k;l=[]}l.push(p)}return l}
function hallazgos(t){
  const res=[];let g={t:[],p:[],c:[],pri:null},ult=[];
  const cierra=()=>{const ps=g.p.length?g.p:ult;for(const p of ps)for(const k of g.t)res.push({pieza:p,tipo:k,caras:k==='caries'||k==='resina'?[...g.c]:[]});if(g.p.length)ult=g.p;g={t:[],p:[],c:[],pri:null}};
  for(const w of t.split(' ')){
    const k=tipoDe(w),p=pieza(w);
    if(k){if(g.t.length&&g.p.length)cierra();g.pri=g.pri||'t';g.t.push(k)}
    else if(p){if(g.pri==='p'&&g.t.length)cierra();g.pri=g.pri||'p';g.p.push(p)}
    else if(CARAS[w])g.c.push(CARAS[w]);
  }
  cierra();return res;
}
/* "36 vestibular 3 2 4": tres medidas de un lado. Aquí los dígitos sueltos no se juntan en un número. */
function encia(texto,t,ctx){
  const l=limpiar(texto);let m;const p=x=>piezas(numeros(x.trim()));
  if(m=l.match(/\bmovilidad (?:de |grado |de grado )?(cero|uno|una|dos|tres|[0-3])\b/)){const n=m[1] in U?U[m[1]]:m[1]==='una'?1:+m[1],q=p(l.replace(m[0],' '))[0]||ctx.pieza;return q&&q<50?{tipo:'encia',pieza:q,campo:'m',valores:[n]}:null}
  if(!(ctx.vista==='encias'||/\b(sondaje|recesion|sangr\w*|encias?)\b/.test(l))||!(m=l.match(/^(.*)\b(vestibular|lingual|palatin[oa]|palatal)\b(.*)$/)))return null;
  const q=p(m[1]).pop()||p(m[3])[0]*(/\bsangr/.test(l)?1:0)||ctx.pieza;if(!q||q>50)return null;const lado=m[2]==='vestibular'?'v':'l';
  if(/\bsangr/.test(l))return{tipo:'encia',pieza:q,lado,campo:'b',valores:/\bno sangr/.test(l)?[0,0,0]:[1,1,1]};
  const d=m[3].replace(/,/g,' ').split(/\s+/).filter(Boolean).map(w=>w in U&&U[w]<10?String(U[w]):w).filter(w=>/^\d+$/.test(w)).join('');
  const campo=/\brecesion\b/.test(l)?'r':'s';return d.length===3?{tipo:'encia',pieza:q,lado,campo,valores:[...d].map(Number)}:d.length||campo==='r'||/\bsondaje\b/.test(l)?{tipo:'faltaEncia'}:null;
}
function fecha(t,ahora){
  const h=new Date(ahora);h.setHours(0,0,0,0);const mas=n=>{const d=new Date(h);d.setDate(d.getDate()+n);return d.getTime()};
  if(/\bpasado manana\b/.test(t))return mas(2);
  if(/\bhoy\b/.test(t))return mas(0);
  let m;
  if(m=t.match(/\b(?:en|dentro de) (\d+|una?) (dias?|semanas?|mes(?:es)?)\b/)){const n=+m[1]||1;if(m[2][0]==='d')return mas(n);if(m[2][0]==='s')return mas(7*n);
    const d=new Date(h),dia=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(dia,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return d.getTime()}
  if(m=t.match(new RegExp('\\b(\\d{1,2}) de ('+MESES.join('|')+')\\b'))){const d=new Date(h.getFullYear(),MESES.indexOf(m[2]),+m[1]);if(d.getDate()!==+m[1])return null;if(d<h)d.setFullYear(d.getFullYear()+1);return d.getTime()}
  for(let i=0;i<7;i++)if(new RegExp('\\b'+DIAS[i]+'\\b').test(t))return mas(((i-h.getDay()+7)%7)||7);
  if(/(?<!\bla )\bmanana\b/.test(t))return mas(1);
  if(m=t.match(/\bdia (\d{1,2})\b/)){const d=new Date(h);d.setDate(1);if(+m[1]<h.getDate())d.setMonth(d.getMonth()+1);const mes=d.getMonth();d.setDate(+m[1]);return d.getMonth()===mes&&+m[1]>0?d.getTime():null}
  return null;
}
function hora(t){
  let m,h,min=0,suf='';
  if(m=t.match(/\bcuarto para las? (\d{1,2}|una)\b(.*)/)){h=(m[1]==='una'?1:+m[1])-1||12;min=45;suf=m[2]}
  else if(m=t.match(/\ba las? (\d{1,2}|una)(?::(\d\d)| y (media|cuarto|\d{1,2})| (\d\d)(?= |$))?(.*)/)){
    h=m[1]==='una'?1:+m[1];min=m[2]?+m[2]:m[3]==='media'?30:m[3]==='cuarto'?15:m[3]?+m[3]:m[4]?+m[4]:0;suf=m[5]||''}
  else return null;
  if(h>23||min>59)return null;
  if(/de la (tarde|noche)|\bp\.? ?m\b/.test(suf)){if(h<12)h+=12}
  else if(/de la manana|\ba\.? ?m\b/.test(suf)){if(h===12)h=0}
  else if(h<8)h+=12;
  return h*60+min;
}
function entender(texto,ctx){
  ctx=ctx||{};texto=sinAdornos(texto);let t=limpiar(texto);for(const[a,b]of OIDO)t=t.replace(a,b);t=numeros(t).replace(/\b(?:tareas?|areas|cariz|carios|aries|carecen|calles)( en)? (la |el |las )?(?=[1-8][1-8]\b)/g,'caries en $2');const ahora=ctx.ahora||Date.now(),n=t.split(' ').length;let m;
  if(!t)return{tipo:'nada'};
  const ps=piezas(t),ms=montos(t),con=concepto(t),hs=hallazgos(t),hr=hora(t),fe=fecha(t,ahora);
  const cita=/\b(citas?|agend\w*|turnos?|horarios?)\b/.test(t);
  if(ctx.opciones){
    m=t.match(/^(?:la |el |opcion |numero |la opcion |la numero |quiero la )*(1|2|3|primera|segunda|tercera|primero|segundo|tercero)(?: opcion| por favor)?$/);
    if(m)return{tipo:'opcion',n:/^\d/.test(m[1])?+m[1]:'pst'.indexOf(m[1][0])+1};
  }
  if(ctx.lista&&/^(no|corrige|corregir|perdon|mejor|digo|era|es)\b/.test(t)&&!/^no (tiene|hay|veo|presenta)\b/.test(t)){const k=TIPOS.find(([,r])=>t.split(' ').some(w=>r.test(w))),c=[...new Set(t.split(' ').map(w=>CARAS[w]).filter(Boolean))];if(ps.length===1||k||c.length)return{tipo:'corregir',pieza:ps[0]||null,concepto:k?k[0]:null,caras:c}}
  if(ctx.ultimo&&ps.length&&/^(y |tambien |,|en |la |el |las |los |pieza |\d\d( |$))+$/.test(t+' '))return{tipo:'hallazgos',lista:ps.map(p=>({pieza:p,tipo:ctx.ultimo,caras:[]}))}; // “y la 13”
  if(ctx.pendiente){
    if(/^(si|confirm\w*|guardar?(lo|la|los)?|correcto|dale|listo|ok|okey|acept\w*|adelante|envialo|mandalo)\b/.test(t)&&n<=5&&!hs.length)return{tipo:'si'};
    if(/^(no|cancel\w*|descart\w*|borralo|olvidalo)\b/.test(t)&&n<=4&&!cita)return{tipo:'no'};
  }
  if(/^(deshacer|deshaz\w*|regresa el cambio)/.test(t))return{tipo:'deshacer'};
  if(/^(rehacer|rehaz\w*|vuelve a hacerlo)/.test(t))return{tipo:'rehacer'};
  if(/^corrige( eso| lo ultimo| la ultima( orden)?)?$/.test(t))return{tipo:'deshacer'};
  if(/\bque (hiciste|fue lo ultimo)\b|\bultima (orden|accion)\b/.test(t))return{tipo:'ordenes',ultima:true};
  if(/\bhistorial de (ordenes|comandos|acciones)\b|^(mis )?ordenes$/.test(t))return{tipo:'ordenes'};
  if(/\bcontrol (con la mano|gestual|con gestos)\b|\bgestos\b/.test(t))return{tipo:'gestos',on:!/\b(apaga|desactiva|quita|deten)\w*/.test(t)};
  if(/\b(deja de (escuchar|esperar)|ya no escuches)\b/.test(t))return{tipo:'noVigila'};
  if(/^(nada|olvidalo|para|parale|detente|alto|eso es todo|es todo|listo|ya|gracias|muchas gracias|cancela(r|lo)?|no)$/.test(t))return{tipo:'fin'};
  if(/^(ayuda|que (te )?puedes? hacer|que (te )?puedo (decir|pedir)|que sabes hacer|como funciona)/.test(t))return{tipo:'ver',vista:'ayuda'};
  if(/^(inicio|ve al inicio|pantalla principal|menu|regresa|regresate|atras|vuelve|volver|ve atras|cierra|cierralo|cierra (esto|eso|la ventana))$/.test(t))return{tipo:'ver',vista:'inicio'};
  if(/^(agrega|haz|pon|crea)(le|me)? (una )?nota\b/.test(t)){const q=texto.replace(/^\S+\s+(una\s+)?nota\s*((que|de)\s+)?[:,]?\s*/i,'').trim();return q?{tipo:'nota',texto:q}:{tipo:'nada'}}
  if(/^(anota|apunta|nota|escribe)\b/.test(t)&&!hs.length&&(hr===null||/^\w+ que\b/.test(t))){
    const q=String(texto).trim().replace(/^\S+\s*((en|una|la) (las |una )?notas?\s*)?((que|de)\s+)?[:,]?\s*/i,'');return q?{tipo:'nota',texto:q}:{tipo:'nada'}}
  if(ctx.real){
    if(/^guarda\w* (las? |el |la revision de (las )?)?(encias?|periodontograma)\b/.test(t))return{tipo:'guardarEncias'};
    const e=encia(texto,t,ctx);if(e)return e;
    if(/\bhistorial\b/.test(t)&&/\b(odontograma|dientes|boca)\b/.test(t))return{tipo:'ver',vista:'boca'};
    if(/\b(encias?|periodontograma|periodontal|sondaje)\b/.test(t))return{tipo:'ver',vista:'encias'};
  }
  if(!cita&&/\btratamientos? (pendientes?|por hacer)\b|\bque (le )?falta por hacer/.test(t))return{tipo:'ver',vista:'plan'};
  if(ctx.real&&(/\b(recordatorio|indicaciones)\b/.test(t)||/\bmensajes?\b/.test(t)))return{tipo:'ver',vista:'mensajes',pl:/\bindicaciones\b/.test(t)?'indicaciones':/\brecordatorio\b/.test(t)?/\b(saldo|pago)\b/.test(t)?'saldo':'cita':''};
  if(ctx.real&&!cita){
    if(/\b(devolucion|devuelv\w*|devolvi|reembols\w*)\b/.test(t)){const x=ms[0]||+(t.match(/\b\d{2}\b/)||[])[0];return x?{tipo:'devolver',monto:x,metodo:/tarjeta/.test(t)?'Tarjeta':/transfer/.test(t)?'Transferencia':'Efectivo'}:{tipo:'ver',vista:'cuenta'}}
    const g=[['whatsapp',/\basistente de whatsapp\b/],['interesados',/\b(interesad[oa]s?|prospectos?)\b/],['tareas',/\btareas?\b/],['tendencias',/\btendencias?\b/],['inventario',/\b(inventario|existencias|almacen)\b/],['laboratorio',/\blaboratorios?\b/],['reportes',/\b(reportes?|estadisticas|ingresos|ganancias|productividad)\b/],['caja',/\b(gastos?|movimientos|caja)\b/]].find(x=>x[1].test(t));if(g&&!hs.length)return{tipo:'ver',vista:'gestion',pes:g[0]};
  }
  if(ctx.real&&/\bagenda (del |de este |de |por )?mes\b/.test(t))return{tipo:'ver',vista:'agenda',fecha:null,semana:0,modo:'mes'};
  if(ctx.real&&/\bagenda (del |por )?dia$/.test(t))return{tipo:'ver',vista:'agenda',fecha:null,semana:0,modo:'dia'};
  /* Etapas y avance del tratamiento */
  const cual=con==='resina'?'caries':con;
  if(!cita&&(m=t.match(/\b(?:etapa|fase) (\d)\b/))&&(cual||ps.length))return +m[1]>=1&&+m[1]<=5?{tipo:'etapa',etapa:+m[1],concepto:cual,pieza:ps[0]||null}:{tipo:'nose'};
  if(!cita&&/\bplan\b|\betapas?\b/.test(t)&&!hs.length)return{tipo:'ver',vista:'plan'};
  if(!cita&&cual&&!ms.length){
    if(/\b(empece|empezamos|inicie|iniciamos|comence|en proceso)\b/.test(t))return{tipo:'avance',estado:'proceso',concepto:cual,pieza:ps[0]||null};
    if(/\b(ya (quedo|esta|se hizo|la hice|lo hice|termin\w*)|termine|terminamos|terminad[oa]|hech[oa]|coloque|colocad[oa])\b/.test(t)&&!/\bno\b/.test(t))return{tipo:'avance',estado:'hecho',concepto:cual,pieza:ps[0]||null}}
  if(!hs.length&&/\bdientes? (de leche|temporales?)\b/.test(t))return{tipo:'ver',vista:'odontograma',leche:true};
  if(!hs.length&&/\bdientes? permanentes?\b/.test(t))return{tipo:'ver',vista:'odontograma',leche:false};
  /* Lo que aún no se puede registrar se dice, en vez de guardar solo una parte o entender otra cosa */
  if(!cita&&(m=t.match(/\b(puentes?|protesis|movilidad|sondaje|sangrado)\b/)))return{tipo:'sinSoporte',que:{pu:'puentes',pr:'prótesis',mo:'datos de encías',so:'datos de encías',sa:'datos de encías'}[m[1].slice(0,2)]};
  if(/\bpdf\b|\bimprim\w*/.test(t))return{tipo:'pdf'};
  let duda=null;const quien=k=>{const l=menciona(t,(ctx.hoy||{})[k]);if(l.length>1)duda=l;return l.length===1?l[0]:null};
  if(ctx.hoy){let q;
    if(/\b(acepto|aceptado|autorizo)\b/.test(t)&&(q=quien('seg')))return{tipo:'resuelto',lista:'seg',nombre:q};
    if(/\b(confirmo|si viene)\b/.test(t)&&(q=quien('conf')))return{tipo:'resuelto',lista:'conf',nombre:q};
    if(/\b(pago|liquido|abono)\b/.test(t)&&(q=quien('sal')))return{tipo:'resuelto',lista:'sal',nombre:q,monto:ms[0]||0};
    if(/\b(escribel\w*|escribir\w*|recuerdal\w*|seguimiento|retoma\w*|confirmacion)\b/.test(t))for(const k of['seg','conf','sal'])if(q=quien(k))return{tipo:'seguir',lista:k,nombre:q};
    if(/\b(agend\w*|cita|dale)\b/.test(t)&&(q=quien('sol')))return{tipo:'solicitud',nombre:q,fecha:fe,min:hr};
    if(duda)return{tipo:'cualHoy',nombres:duda};
  }
  if(/^(hoy|mi dia|que hay hoy|que (sigue|tengo) hoy|(a )?quien (sigue|es el (siguiente|que sigue))|quien viene)$|\b(fugas?|pendientes?|tablero|en riesgo|recuperad[oa]s?|hoy en la clinica|resumen del dia)\b/.test(t))return{tipo:'ver',vista:'hoy'};
  if(ctx.real){
    if(/\b(paciente nuevo|nuevo paciente|registra(r)? (a )?un paciente|alta de paciente)\b/.test(t))return{tipo:'ver',vista:'pacientes',nuevo:true};
    if(/^((muestra(me)?|abre|ve a|ver) )?(la )?(lista de |los |mis )?pacientes$/.test(t))return{tipo:'ver',vista:'pacientes'};
    if(m=t.match(/^(?:la |el )?(?:pieza |diente )?([1-4][1-8]|[5-8][1-5])$/))return{tipo:'zoom',pieza:+m[1]};
    if(/^(ve a |abre |muestra(me)? )?(mas|el menu|mas opciones|funciones|las funciones)$/.test(t))return/funciones/.test(t)?{tipo:'ver',vista:'clinica',pes:'funciones'}:{tipo:'ver',vista:'mas'};
    if(/\b(mi|la) clinica$|^clinica$|\b(equipo|empleados|personal|permisos|actividad|configuracion)\b/.test(t))return{tipo:'ver',vista:'clinica',...(/permisos/.test(t)?{pes:'permisos'}:/actividad/.test(t)?{pes:'actividad'}:/equipo|empleados|personal/.test(t)?{pes:'equipo'}:{})};
  }
  if(/\bllama\w*\b.*\b(siguiente|paciente|turno)|\bque pase el siguiente/.test(t))return{tipo:'llamar'};
  if(/\bsala( de espera)?\b/.test(t))return{tipo:'ver',vista:'sala'};
  if(/\b(siguiente|proximo|cambia de) paciente\b|^(pasa al |abre al |con )?(el )?(siguiente|proximo|que sigue)$/.test(t))return{tipo:'paciente',siguiente:true};
  if(/\b(pago|abono|abona|anticipo|pagos|pagaron|cobra(le)?|cobro|cobre|recibi)\b/.test(t)){const x=montos(t)[0]||+(t.match(/\b\d{2}\b/)||[])[0];
    if(x)return{tipo:'pago',monto:x,metodo:/tarjeta/.test(t)?'Tarjeta':/transfer/.test(t)?'Transferencia':'Efectivo'};return{tipo:'ver',vista:'cuenta'}}
  if(/\b(cuanto (me |nos )?(debe|falta por pagar)|saldo|estado de cuenta|cuenta|cobros|caja)\b/.test(t))return{tipo:'ver',vista:'cuenta'};
  const noche=menciona(t,ctx.pacientes);
  if(cita||hr!==null||/\bagenda\b/.test(t)){
    if(/\b(cancela\w*|quita\w*|borra\w*|elimina\w*)\b/.test(t))return{tipo:'cancelarCita'};
    const pide=/\b(agenda(lo|la|le|r|me)|agenda (un|una|su) (?!semana)|agendal\w+|anotal\w*|anotar|apartal\w*|programa\w*|dale cita|ponle|haz(le)?|nueva cita|mueve\w*|cambia\w*|pasa(la|lo)?|reagenda\w*)\b/.test(t)||/^(una )?cita (para|el|a)\b/.test(t);
    if(hr!==null||pide)return{tipo:'agendar',fecha:fe,min:hr,...(m=t.match(/\b(?:para|una|su|la) (revision|limpieza|valoracion|control|endodoncia|extraccion|corona|resina|urgencia)\b/))?{que:m[1]}:{},mover:/\b(mueve\w*|cambia\w*|pasa(la|lo)?|reagenda\w*)\b/.test(t)};
    return{tipo:'ver',vista:'agenda',fecha:fe,semana:/proxima semana|semana que (entra|viene)/.test(t)?1:0};
  }
  if(/\b(whats\w*|wasap|guasap)\b|\b(manda|mandal\w*|mandasel\w*|envia|envial\w*|enviasel\w*|mandar\w*|enviar\w*)\b/.test(t))return{tipo:'whatsapp'};
  if(m=t.match(/descuento.*?\b(\d{1,3})%/)||t.match(/\b(\d{1,3})% de descuento/))return +m[1]<=100?{tipo:'descuento',pct:+m[1]}:{tipo:'nose'};
  if(/\bdescuento\b/.test(t))return ms.length?{tipo:'descuento',monto:ms[0]}:/\b(quita|sin|borra)\b/.test(t)?{tipo:'descuento',pct:0}:{tipo:'faltaDescuento'};
  const quita=/\b(quita\w*|borra\w*|elimina\w*|limpia (la|el))\b/.test(t);
  if(con&&ms.length)return{tipo:'precio',concepto:con,pieza:ps[0]||null,monto:ms[ms.length-1]};
  if(quita&&con&&(!ps.length||/presupuesto/.test(t)))return{tipo:'quitar',concepto:con,pieza:ps[0]||null};
  if(quita&&ps.length)return{tipo:'borrarPieza',piezas:ps};
  if(EXTRA.some(([k])=>k===con))return{tipo:'agregar',concepto:con};
  if(/\b(presupuesto|cotizacion|precios?|total)\b|\bcuanto (es|seria|cuesta|costaria|sale|saldria|va a (costar|salir|ser))\b/.test(t))return{tipo:'ver',vista:'presupuesto'};
  if(ps.length===1&&!con&&/^(muestra(me)?|ensena(me)?|ver?|ve a|abre|a ver|quiero ver) (la |el )?(pieza |diente |muela )?\d\d$/.test(t))return{tipo:'zoom',pieza:ps[0]};
  const rx=/\b(radiografia|placa|panoramica|rayos)\b/.test(t),enRx=ctx.vista==='radiografia'||rx;
  if(/\b(aleja\w*|completa|reduce\w*|quita(le)? el zoom|mas lejos|mas chic[ao])\b/.test(t))return{tipo:'zoom',modo:'todo'};
  if(/\b(agranda\w*|agrandes|acerca\w*|acerques|zoom|amplia\w*|enfoca\w*|mas cerca|mas grande)\b/.test(t))return ps.length?{tipo:'zoom',pieza:ps[0]}:{tipo:'zoom',modo:'mas'};
  if(enRx){
    if((m=t.match(/\b(siguiente|proxima|otra|anterior) (?:imagen|radiografia|placa|foto)\b/))||(m=t.match(/\b(?:imagen|radiografia|placa|foto) (siguiente|anterior)\b/)))return{tipo:'imagen',dir:m[1]==='anterior'?-1:1};
    if(/\b(numera\w*|numeros|lee\w*|piezas|dientes)\b/.test(t))return{tipo:'numeros'};
    if(/\b(invierte|invertir|negativo|contraste)\b/.test(t))return{tipo:'invertir'};
    if(m=t.match(/\b(izquierda|derecha|arriba|abajo)\b/))return{tipo:'mover',dir:m[1]};
    if(ps.length&&!hs.length)return{tipo:'zoom',pieza:ps[0]};
  }
  if(rx)return{tipo:'ver',vista:'radiografia'};
  if(hs.length){
    if(/\b(no (tiene|hay|veo|presenta|es)|sin|descartad[ao])\b/.test(t))return{tipo:'negado'};
    const sobra=t.split(' ').filter(w=>/^\d+$/.test(w)&&!pieza(w)).map(Number);return{tipo:'hallazgos',lista:hs,...(sobra.length?{sobra}:{})}}
  if(/\b(odontograma|dientes|boca|dentadura|muelas)\b/.test(t))return{tipo:'ver',vista:'odontograma'};
  if(noche.length)return noche.length>1?{tipo:'cual',nombres:noche}:{tipo:'paciente',nombre:noche[0]};
  if(ctx.real&&(m=t.match(/\b(consentimientos?|documentos?|estudios|expediente|historia|historial|antecedentes|notas)\b/)))return{tipo:'ver',vista:'expediente',pes:{c:'consentimientos',d:'documentos',e:/^est/.test(m[1])?'documentos':'historia',h:'historia',a:'historia',n:'notas'}[m[1][0]]};
  if(/\b(ficha|resumen|expediente|historial|historia|antecedentes|paciente|notas)\b/.test(t))return{tipo:'ver',vista:'ficha'};
  if(con)return{tipo:'faltaPieza',concepto:con};
  return{tipo:'nose'};
}
raiz.Cerebro={entender,menciona,limpiar,numeros,DIAS,MESES};
if(typeof module!=='undefined')module.exports=raiz.Cerebro;
})(typeof window!=='undefined'?window:globalThis);
