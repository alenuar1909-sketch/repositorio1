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
const OIDO=[[/\b(?:odonto ?grama|o ?don ?to ?grama|hodontograma|odontogramo|autograma)\b/g,'odontograma'],[/\b(?:carie|caris|carias|carries|cari es)\b/g,'caries'],[/\b(?:en dodoncia|endodoncea|endo doncia)\b/g,'endodoncia'],[/\brecina(s?)\b/g,'resina$1'],[/\b(?:ocluzal|oclusar|o crucial|o causal)\b/g,'oclusal'],[/\b(?:mecial|messial|mezial)\b/g,'mesial'],[/\bradio grafia\b/g,'radiografia'],[/\b(?:pre supuesto|presupuestos)\b/g,'presupuesto'],[/\bin plante\b/g,'implante'],[/\boclusal (y )?incisal\b/g,'oclusal $1mesial'],[/\b(?:lunes|mes) y al\b(?! )/g,'mesial'],[/\b([1-8])0 y ([1-9])\b/g,'$1$2'],[/\b(?:guats?ap+|wuasap|whats app|guat sap)\b/g,'whatsapp']];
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
/* Dientes por su nombre: "primer molar inferior izquierdo" → 36. Si falta el lado o la arcada no se adivina: queda sin pieza y NUVIA pregunta. */
const CUAL=[[/(?:muelas?|molar(?:es)?|cordal(?:es)?) del juicio|terceros? molar(?:es)?|cordal(?:es)?/,8],[/segundos? molar(?:es)?/,7],[/primer(?:os|a)? molar(?:es)?/,6],[/segundos? premolar(?:es)?/,5],[/primer(?:os)? premolar(?:es)?/,4],[/caninos?|colmillos?/,3],[/(?:incisivos? )?lateral(?:es)?|incisivos? lateral(?:es)?/,2],[/(?:incisivos? |dientes? )?central(?:es)?/,1]];
const LADO='(?: (?:de |del |a |la |lado |arcada |parte |y )*(superior(?:es)?|inferior(?:es)?|arriba|abajo|derech[oa]s?|izquierd[oa]s?|ambos lados|los dos lados))';
function dientes(t){
  for(const[r,n]of CUAL)t=t.replace(new RegExp('\\b(?:(las|los) )?(?:(dos|cuatro|2|4) )?(?:'+r.source+')'+LADO+'?'+LADO+'?(?= |$)','g'),(todo,pl,num,a,b)=>{
    const x=[a,b].filter(Boolean).join(' '),sup=/superior|arriba/.test(x),inf=/inferior|abajo/.test(x),der=/derech/.test(x),izq=/izquierd/.test(x),dos=/lados/.test(x)||num==='dos'||num==='2'||(!!pl&&/s$/.test(todo.split(' ').slice(1).join(' ').split(/ (?:de|superior|inferior|derech|izquierd)/)[0])),cuatro=num==='cuatro'||num==='4';
    if(cuatro&&!x)return[1,2,3,4].map(c=>c+''+n).join(' ');
    const ar=sup?[1,2]:inf?[4,3]:dos||cuatro?null:null;if(der||izq){const k=der?0:1;if(ar)return ar[k]+''+n;if(dos)return(der?[1,4]:[2,3]).map(c=>c+''+n).join(' ');return todo}
    if(ar&&dos)return ar.map(c=>c+''+n).join(' ');return todo});
  return t}
/* "del 44 al 47", "de la 13 a la 23": en el orden de la boca, no de los números */
const ARCADAS=['18 17 16 15 14 13 12 11 21 22 23 24 25 26 27 28','48 47 46 45 44 43 42 41 31 32 33 34 35 36 37 38','55 54 53 52 51 61 62 63 64 65','85 84 83 82 81 71 72 73 74 75'].map(x=>x.split(' '));
const rangos=t=>t.replace(/\bdel (\d\d) (?:la |del |el |en )?(\d\d)$/,'del $1 al $2').replace(/\b(?:de la|del|desde la|desde el|de el|de) (\d\d) (?:a la|al|hasta la|hasta el|hasta|a) (\d\d)\b/g,(x,a,b)=>{const l=ARCADAS.find(q=>q.includes(a)&&q.includes(b));if(!l)return x;let i=l.indexOf(a),j=l.indexOf(b);const z=l.slice(Math.min(i,j),Math.max(i,j)+1);return'en la '+(i>j?z.reverse():z).join(' ')});
const TIPOS=[
  ['caries',/^(caries|picad[ao]s?|cariad[ao]s?)$/],['endodoncia',/^(endodoncias?|conductos?)$/],['corona',/^(coronas?)$/],
  ['implante',/^(implantes?)$/],['extraccion',/^(extraccion(es)?|extraer(la|lo|las|los|le)?|extraigo|sacar(la|lo|las|los|le)?)$/],
  ['ausente',/^(falta|faltan|ausentes?|faltante|perdid[ao])$/],['resina',/^(resinas?|obturacion(es)?|empastes?|amalgamas?)$/],['sellador',/^selladore?s?$/],['carilla',/^carillas?$/],['fractura',/^(fracturas?|fracturad[ao]s?)$/]];
const EXTRA=[['limpieza',/\blimpiezas?\b/],['blanqueamiento',/\bblanqueamientos?\b/],['guarda',/\bguardas?\b(?! (el|la|los|eso|todo|cambios))/]];
const CARAS={oclusal:'oclusal',masticatoria:'oclusal',bucal:'vestibular',incisal:'oclusal',mesial:'mesial',distal:'distal',vestibular:'vestibular',lingual:'lingual',palatina:'lingual',palatino:'lingual',palatal:'lingual'};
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
  const res=[];let g={t:[],s:[],pri:null},ult=[],va=[];const hay=()=>g.s.some(x=>x.p);
  /* s guarda en orden piezas y caras. "mesial en la 11 y distal en la 12": cada cara va con su pieza */
  const cierra=()=>{let ps=g.s.filter(x=>x.p).map(x=>x.p);const con=new Map();if(!ps.length)ps=ult.slice();for(const p of ps)con.set(p,[]);
    const tr=[];for(const x of g.s){const k=x.p?'p':'c',u=tr[tr.length-1];if(u&&u.k===k)u.l.push(x.p||x.c);else tr.push({k,l:[x.p||x.c]})}
    if(!tr.some(x=>x.k==='p')){for(const x of tr)for(const p of ps)con.get(p).push(...x.l)}
    else{const antes=tr[0].k==='c';tr.forEach((x,i)=>{if(x.k!=='c')return;const d=antes&&tr[i+1]?tr[i+1]:tr[i-1]||tr[i+1];for(const p of d.l)con.get(p).push(...x.l)})}
    if(!g.t.length&&hay()&&g.pri==='p')g.t=va;else if(g.t.length)va=g.t; // “la 15 tiene caries y la 14 también”
    for(const p of ps)for(const k of g.t)res.push({pieza:p,tipo:k,caras:k==='caries'||k==='resina'?[...new Set(con.get(p))]:[]});if(g.s.some(x=>x.p))ult=ps;g={t:[],s:[],pri:null}};
  for(const w of t.split(' ')){
    const k=tipoDe(w),p=pieza(w);
    if(k){if(g.t.length&&hay())cierra();g.pri=g.pri||'t';if(!g.t.includes(k))g.t.push(k)}
    else if(p){if(g.pri==='p'&&g.t.length)cierra();g.pri=g.pri||'p';if(!g.s.some(x=>x.p===p))g.s.push({p})}
    else if(CARAS[w])g.s.push({c:CARAS[w]});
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
  if(m=t.match(/(?:\b(?:en|dentro de)|(?<=\bmueve la cita)) (\d+|una?) (dias?|semanas?|mes(?:es)?)\b/)){const n=+m[1]||1;if(m[2][0]==='d')return mas(n);if(m[2][0]==='s')return mas(7*n);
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
  else if(m=t.match(/\ba (?:las |la (?=una\b|1\b))(\d{1,2}|una)(?::(\d\d)| y (media|cuarto|\d{1,2})| (\d\d)(?= |$))?(.*)/)){
    h=m[1]==='una'?1:+m[1];min=m[2]?+m[2]:m[3]==='media'?30:m[3]==='cuarto'?15:m[3]?+m[3]:m[4]?+m[4]:0;suf=m[5]||''}
  else return null;
  if(h>23||min>59)return null;
  if(/de la (tarde|noche)|\bp\.? ?m\b/.test(suf)){if(h<12)h+=12}
  else if(/de la manana|\ba\.? ?m\b/.test(suf)){if(h===12)h=0}
  else if(h<8)h+=12;
  return h*60+min;
}
/* Cómo se dice en el consultorio → cómo lo entiende el resto. Solo frases que no dejan duda. */
const NATURAL=[
  [/\bcaries (?:c|s)ita\b(?= (?:en|de|a) )|\bcariecitas?\b/,'caries'],[/\b(muel|coron|resin|carill)itas?\b/g,'$1a'],[/\b(?:necesita|tiene que|debe|hay que)(?: que)? (?:venir|regresar|volver)\b/,'agendalo'],
  [/\b(?:ya )?no (?:tiene|trae|esta|estan)(?= (?:la |el |las |los |pieza |diente |muela )*\b[1-8][1-8]\b)(?!.*\b(?:caries|endodoncia|corona|resina|implante|fractura|sellador|carilla|nada)\b)|\b(?:perdio|le (?:sacaron|quitaron|extrajeron)|se le cayo)(?= (?:la |el |las |los |pieza |diente |muela )*\b[1-8][1-8]\b)/,'falta'],[/\bni (?=(?:la |el )?\d\d\b)/g,'y '],
  [/\b(?:romp\w+|rot[oa]s?|quebr\w+|quiebr\w+|astill\w+|estrell\w+|despostill\w+|fractur[oó]|partid[oa]s?|partio)\b/g,'fractura'],
  [/\b(?:lo que |cuanto )(?:le |me |nos )?(?:falta|faltan|queda|resta|adeuda|debe)(?: es)?(?: por)? (?:pagar|liquidar|cubrir|abonar)\b.*|^(?:cuanto|que) (?:me |nos |le )?(?:debe|adeuda|queda debiendo|resta)\b.*|^que saldo\b.*/,'saldo'],
  [/\b(?:baja|bajal|rebaja|rebajal|quital|descuent|descontar|descuental|menos)\w*(?= (?:de |unos )?(?:\d{1,3}%|\d{3,6}\b)(?! .*\b(?:pago|tarjeta|efectivo)\b))/,'descuento de'],
  [/^(?:hay |tienes? |tenemos |tendras |habra )(?:un |algun )?(?:lugar(?:es)?|espacios?|huecos?|horarios?|campo|disponible|cupo)\b|^(?:que|cuales|a que) (?:horas?|horarios?|dias?)(?: \w+){0,2} (?:libres?|disponibles?|desocupad[oa]s?)\b|^(?:cuando|que dia|a que hora) (?:lo|la|le|puede|podemos|hay|tienes|te)\b/,'agendalo'],
  [/^(?:(?:a )?quien (?:tengo|es|es el|es la|viene|sigue|toca|me toca|tenemos|va)\b(?!.* (?:la|el) (?:1|2|3)).*|que (?:sigue|tengo|toca|me toca|hay)(?: (?:ahorita|ahora|despues|hoy|para hoy|en la agenda))*|quien falta(?: por \w+)?)$/,'hoy'],
  [/^(?:agrega|pon|anota|apunta|escribe|registra|guarda)\w* (?:en|a) (?:las |sus |su |la |el )?(?:notas?|expediente|ficha|historial?|observaciones)(?: de \w+)?(?: clinic[oa])? /,'anota '],
  [/^(?:no )?(?:eso |ahi |asi )?(?:esta mal|estuvo mal|no es|no era)[ ,]*(?:quita|borra|regresa|deshaz|corrige)\w*$|^(?:regresa|recupera|devuelve|restaura)\w* (?:lo que|lo ultimo|eso).*$|^(?:quita|borra) (?:eso|lo que (?:hiciste|pusiste|anotaste|marcaste))$/,'deshacer'],
  [/\b(?:acabo de|acabamos de|ya) (?:(?:le|la|lo|les) )?(?:terminar|poner|colocar|hacer|puse|coloque|hice|pusimos|hicimos|terminamos|termine)(?:le|la|lo)?\b/,'ya termine'],[/\b(?:vamos a|voy a|hay que|necesito|quiero) (?:empezar|iniciar|comenzar)\b/,'empezamos'],
  [/^(?:dime |ensename |a ver )?(?:como (?:esta|tiene|trae|andan?)|que tiene en) (?:su |la |sus |los )?(?:boca|dientes|dentadura|muelas)\b.*/,'abre el odontograma'],
  [/\b(?:me |nos |ya |le |acaba de |acaban de |va a |quiere |vino a )+(?:pagar|pago|pagaron|abonar|abono|dio|dejo|deposito|liquidar|liquido)(?= .*\b\d{2,6}\b)/,'pago'],[/\b(?:me |nos |ya |le )*transfirio(?= .*\b\d{2,6}\b)/,'pago por transferencia'],[/\b(?:dejo|dio|deposito|pagaron)(?= (?:a cuenta |de |un anticipo de )*\d{3,6}\b)/,'pago'],
  [/\bcuanto (?:(?:le|me|nos|te|se|va|seria|es|son|a|en|todo|todo eso|total|de) )*(?:salir|sale|saldria|costar|cuesta|costaria|quedar|queda|quedaria|cobrar|cobro|cobramos|ser|seria)\b.*/,'cuanto cuesta'],
  [/^(?:cuanto|como) (?:llevamos|vamos|va el total|va la cuenta)$/,'cuanto cuesta'],[/^(?:que|cuales|cuantos) (?:tratamientos|cosas|trabajos) (?:le |nos )?(?:faltan?|quedan?|tiene pendientes?|siguen)\b.*/,'abre el plan'],[/^(?:que|a quien|quien|quienes) (?:tengo|tenemos|hay|viene|vienen)(?: para)?(?= (?:el |la |para el )?(?:manana|pasado|lunes|martes|miercoles|jueves|viernes|sabado))/,'la agenda de'],[/^(?:ya )?(?:pasa|pasam|vamon|vam|ve)\w* (?:al|con el|a la) (?:que sigue|siguiente|otro|proximo)$/,'siguiente paciente'],[/^llama\w* al (?:que sigue|proximo|otro)$/,'llama al siguiente'],
  [/^(?:que|cuales|cuantos) (?:pacientes|citas) (?:tengo|tenemos|hay|faltan)(?: para)?(?: hoy| el dia de hoy)?$/,'hoy'],[/^(?:tengo|tenemos|hay|que) (?:citas|pacientes)(?: tengo| tenemos| hay)?(?= .*(?:manana|lunes|martes|miercoles|jueves|viernes|sabado))/,'la agenda de'],
  [/^(?:como va|en que (?:vamos|va|quedamos)|que le (?:falta|toca)|que sigue con|que (?:hay que|vamos a) hacerle).*(?:tratamiento|paciente|hacer|toca|hoy)?$/,'abre el plan'],
  [/^(?:me equivoque|la regue|eso no|asi no)?[ ,]*(?:borra|quita|elimina|regresa|cancela|deshaz) (?:lo|la|el) (?:ultimo|ultima|que hiciste|anterior|de hace rato)$/,'deshacer'],[/^(?:(?:no|regresa|perdon|ay|espera|,|uy) ?)*(?:me equivoque|la regue)$|^(?:deshaz|des haz|regresa|quita|borra) (?:lo que|lo ultimo|el cambio).*$/,'deshacer'],
  [/\b(?:mueve(?:le|la)?|pasale|cambiale|recorre(?:le|la)?|mejor pasa(?:le|la)?) (?:la |su )?cita\b/,'mueve la cita'],[/\bque (?:venga|regrese|vuelva)\b/,'agendalo'],[/\b(?:hazle|dale|ponle|sacale|hay que darle) (?:una |su |la )?(?:proxima )?cita\b/,'agenda una cita'],
  [/\b(?:rayos ?(?:equis|x)|placas?|panoramica)\b/,'radiografia'],[/\b(?:cari|picadura|picado|cavidad)\b/,'caries'],[/\b(?:matar(?:le)? el nervio|tratamiento de conductos?|endo)\b/,'endodoncia'],[/\b(?:hay que )?(?:quitarla|sacarsela|extraersela|sacarle)\b(?=.*\b[1-8][1-8]\b)|(?<=\b[1-8][1-8]\b.*)\bhay que (?:quitarla|sacarsela|extraersela)\b/,'extraccion'],[/\b(?:tapar(?:la|le)?|curacion|relleno|incrustacion|empastar(?:la|le)?|curarla)\b(?=.*\b[1-8][1-8]\b)|(?<=\b[1-8][1-8]\b.*)\b(?:taparla|curarla|empastarla)\b/,'resina'],
  [/\b(?:por|en|de) (?:la cara de |la parte de |el lado de )?arriba\b(?=$| y )(?<=\b(?:caries|resina)\b.*)/,'oclusal'],[/\bpor (?:la cara de |la parte de |el lado de )?(?:enfrente|afuera|el cachete)\b/,'vestibular'],[/\bpor (?:la cara de |la parte de |el lado de )?(?:adentro|la lengua|dentro)\b/,'lingual']];
const natural=t=>{for(const[a,b]of NATURAL)t=t.replace(a,b);return t.replace(/\s+/g,' ').trim()};
/* Una palabra del consultorio mal oída se corrige solo si la frase, tal cual, no se entendió */
const VOCES='caries endodoncia corona implante extraccion resina sellador carilla fractura fracturado radiografia odontograma presupuesto agenda expediente tratamiento descuento blanqueamiento limpieza efectivo tarjeta transferencia siguiente paciente pendientes oclusal mesial distal vestibular lingual cancela confirma cita whatsapp'.split(' ');
const fono=w=>w.replace(/h/g,'').replace(/[vb]/g,'b').replace(/z|c(?=[ei])/g,'s').replace(/qu|k/g,'c').replace(/ll/g,'y').replace(/(.)\1/g,'$1');
function lejos(a,b){let f=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let d=f[0];f[0]=i;for(let j=1;j<=b.length;j++){const x=f[j];f[j]=Math.min(f[j]+1,f[j-1]+1,d+(a[i-1]===b[j-1]?0:1));d=x}}return f[b.length]}
function arregla(t){let hubo=false;const l=t.split(' ').map(w=>{if(w.length<4||/\d/.test(w)||VOCES.includes(w)||tipoDe(w)||CARAS[w]||DIAS.includes(w)||MESES.includes(w))return w;const a=fono(w);let m=null,x=99;for(const v of VOCES){const d=lejos(a,fono(v));if(d<x){x=d;m=v}}if(x<=(m.length>8?3:m.length>5?2:1)&&x/m.length<=.3){hubo=true;return m}return w}).join(' ');return hubo?l:null}
/* "caries en la 36 y abre el presupuesto": dos órdenes. Se separan solo si cada parte se entiende sola y piden cosas distintas. */
const ORDEN='(?:me |le |lo |la |se )*(?:abre|abrir|muestra|ensena|manda|envia|agenda|agendal|hazle|haz|dale|ponle|pon|agrega|agregal|registra|cobra|cancela|quita|borra|apunta|anota|escribe|marca|busca|llama|pasa|pasal|mueve|ve a|vamos a|arma|imprime|quiero ver|dejal|guarda|agranda|acerca|cierra|regresa)\\w*',CORTE=new RegExp('(?:\\s*,\\s*|\\s+(?=(?:y|e|luego|despues|entonces|tambien|ademas) ))(?:(?:y|e|luego|despues|entonces|ahora|tambien|ademas|de una vez|al final) )*(?='+ORDEN+'\\b)|\\s+(?=(?:ensename|ensenale|muestrame|abreme|mandale|mandaselo|agendalo|regresame)\\b)','i');
/* Un sí guarda: todas sus palabras tienen que ser de un sí. “Claro es el…” no confirma nada. */
const SIES=new Set('si confirmo confirmar confirma confirmado confirmalo guardar guarda guardalo guardala guardalos guardalas correcto dale listo ok okey acepto aceptar aceptado adelante envialo mandalo aja claro va sale vale perfecto exacto exactamente asi es esta bien muy de acuerdo por supuesto favor hazlo eso andale simon todo afirmativo mero dejalo dejala me parece que gracias muchas nuvia nubia ya bueno , los las lo la cambios nota cita pago'.split(' '));
const VACIAS=['nose','nada','fin'],SOLAS=['nota','si','no','corregir'];
function entender(texto,ctx){
  ctx=ctx||{};const limpio=sinAdornos(texto),llano=limpio.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(llano.length===limpio.length&&CORTE.test(llano.slice(1))){
    const partes=[];let resto=limpio,rl=llano;for(let k=0;k<5;k++){const m=rl.slice(1).match(CORTE);if(!m)break;const i=m.index+1,q=resto.slice(0,i).trim();if(q)partes.push(q);if(SOLAS.includes(una(q,ctx).tipo)&&!/^s[ií]\b/i.test(q)){partes.length--;break}resto=resto.slice(i+m[0].length);rl=rl.slice(i+m[0].length)}partes.push(resto);
    const si=/^(?:si|claro|aja|correcto|ok|va)[ ,]*$/i.test(llano.split(CORTE)[0]||'');
    if(partes.length>1&&!si){const l=[];let c=ctx,mal=false;for(const q of partes){const o=una(q,c);if(VACIAS.includes(o.tipo)||SOLAS.includes(o.tipo)&&o.tipo!=='nota'||/^(falta|cual)/.test(o.tipo)){mal=true;break}const a=l[l.length-1];
        if(a&&JSON.stringify(a)===JSON.stringify(o))continue;if(a&&a.tipo==='agendar'&&o.tipo==='agendar'){if(o.fecha!==null)a.fecha=o.fecha;if(o.min!==null)a.min=o.min;if(o.que)a.que=o.que}else if(a&&a.tipo==='hallazgos'&&o.tipo==='hallazgos')a.lista.push(...o.lista);else l.push(o)}
      if(!mal&&l.length>1&&!(l.length===2&&l[0].tipo==='ver'&&l[1].tipo==='ver'&&l[0].vista===l[1].vista))return{tipo:'varias',lista:l};if(!mal&&l.length===1)return l[0]}}
  return una(texto,ctx)}
function una(texto,ctx){const o=una0(texto,ctx);if(o.tipo!=='nose'&&o.tipo!=='faltaPieza')return o;const a=arregla(limpiar(sinAdornos(texto)));if(!a)return o;const b=una0(a,ctx);return['nose','nota','si','pago','varias'].includes(b.tipo)?o:b}
function una0(texto,ctx){
  ctx=ctx||{};texto=sinAdornos(texto);let t=limpiar(texto);for(const[a,b]of OIDO)t=t.replace(a,b);if(/\babre(?:me)? (?:bien |mas |grande |un poco |un poquito |poquito |tantito |mucho )*(?:la )?(?:boca|grande)\b|\babra (?:\w+ ){0,3}(?:la )?boca\b|\bcierra (?:la )?boca\b|\babre (?:bien|mas|grande)$/.test(t))return{tipo:'nada',alPaciente:true};t=natural(rangos(numeros(dientes(t).replace(/ , /g,' , ')))).replace(/\b(?:tareas?|areas|cariz|carios|aries|carecen|calles)( en)? (la |el |las )?(?=[1-8][1-8]\b)/g,'caries en $2');const ahora=ctx.ahora||Date.now(),n=t.split(' ').length;let m;
  if(!t)return{tipo:'nada'};
  const ps=piezas(t),ms=montos(t),con=concepto(t),hs=hallazgos(t),hr=hora(t),fe=fecha(t,ahora);
  const cita=/\b(citas?|agend\w*|turnos?|horarios?)\b/.test(t);
  if(ctx.opciones){
    m=t.match(/^(?:la |el |opcion |numero |la opcion |la numero |quiero la )*(1|2|3|primera|segunda|tercera|primero|segundo|tercero)(?: opcion| por favor)?$/);
    if(!m&&ctx.horas&&fe===null&&(m=t.match(/^(?:el |la |a |mejor |si |esta bien |quiero |ponle )*(?:de |a )?las? (\d{1,2}|una)(?: y (media|cuarto))?\b/))){const h=(m[1]==='una'?1:+m[1])%12*60+(m[2]==='media'?30:m[2]==='cuarto'?15:0),i=ctx.horas.findIndex(x=>x%720===h);m=null;if(i>=0)return{tipo:'opcion',n:i+1}}
    if(!m&&/^(si|esta bien|ok|okey|dale|claro|perfecto|confirmar)( por favor)?$/.test(t))return{tipo:'cualOpcion'};
    if(m)return{tipo:'opcion',n:/^\d/.test(m[1])?+m[1]:'pst'.indexOf(m[1][0])+1};
  }
  if(ctx.lista&&(m=t.match(/^(?:no |perdon |digo )*(?:es|era|son|tiene|hay)? ?(\S+)(?:.*?)(?: ,)* (?:era|es|sino|mejor|son|digo) (.+)$/))&&/^no\b/.test(t)){const a=TIPOS.find(([,r])=>r.test(m[1])),b=TIPOS.find(([,r])=>m[2].split(' ').some(w=>r.test(w)));if(a&&b&&a!==b)return{tipo:'corregir',pieza:piezas(m[2])[0]||null,concepto:b[0],caras:[]};const q=piezas(m[2]);if(ps.length===2&&q.length===1&&!b)return{tipo:'corregir',pieza:q[0],concepto:null,caras:[]}}
  if(ctx.lista&&/^(no|corrige|corregir|perdon|mejor|digo|era|es)\b/.test(t)&&!/^no (tiene|hay|veo|presenta)\b/.test(t)){const k=TIPOS.find(([,r])=>t.split(' ').some(w=>r.test(w))),c=[...new Set(t.split(' ').map(w=>CARAS[w]).filter(Boolean))];if(ps.length===1||k||c.length)return{tipo:'corregir',pieza:ps[0]||null,concepto:k?k[0]:null,caras:c}}
  /* Lo que NUVIA acaba de preguntar: “¿en qué pieza?”, “¿de cuánto?” */
  if(ctx.falta){const f=ctx.falta;if(f.concepto&&ps.length&&!con&&!cita&&n<=8)return{tipo:'hallazgos',lista:ps.map(p=>({pieza:p,tipo:f.concepto,caras:f.concepto==='caries'||f.concepto==='resina'?[...new Set(t.split(' ').map(w=>CARAS[w]).filter(Boolean))]:[]}))};
    if(f.pieza&&con&&!ps.length&&!cita&&n<=8){const l=hallazgos(t+' '+f.pieza);if(l.length)return{tipo:'hallazgos',lista:l}}
    if(f.descuento&&(m=t.match(/^(?:de |del |el |un )*(\d{1,3})(?:%| por ciento)?$/)))return +m[1]<=100?{tipo:'descuento',pct:+m[1]}:{tipo:'descuento',monto:+m[1]};
    if(f.pago&&(m=t.match(/^(?:de |fueron |son |por )*(\d{2,6})\b/)))return{tipo:'pago',monto:+m[1],metodo:/tarjeta/.test(t)?'Tarjeta':/transfer/.test(t)?'Transferencia':'Efectivo'}}
  /* “ahí mismo una corona”, “en esa también endodoncia”: la última pieza de la que se habló. Siempre se confirma. */
  if(ctx.reciente&&!ps.length&&con&&!cita&&!ms.length&&!EXTRA.some(([k])=>k===con)&&/\b(ah[i]( mismo)?|en (esa|ese|la misma|el mismo)( pieza| diente| muela)?|a (esa|ese)|esa misma|ponle|tambien (tiene|lleva|necesita))\b/.test(t)&&!/\b(ya|quita\w*|borra\w*|termin\w*|empe\w*)\b/.test(t)){const l=hallazgos(t+' '+ctx.reciente);if(l.length)return{tipo:'hallazgos',lista:l}}
  if(ctx.ultimo&&ps.length&&/^(si |y |e |tambien |ademas |, ?|en |a |la |el |las |los |pieza |diente |muela |me falto |falto |falta |faltaba |agrega\w* |suma\w* |pon\w* |marca\w* |otra |igual |lo mismo |mas |esta |\d\d( |$))+$/.test(t+' '))return{tipo:'hallazgos',lista:ps.map(p=>({pieza:p,tipo:ctx.ultimo,caras:[]}))}; // “y la 13”
  if(ctx.ultimo&&ps.length===1&&n<=7&&/\btambien$/.test(t)&&!con&&!cita)return{tipo:'hallazgos',lista:[{pieza:ps[0],tipo:ctx.ultimo,caras:[]}]};
  if(ctx.pendiente){
    if(/^(?:si|claro|ok|okey|aja)(?: ,)? (?:que si|guarda|guardal[oa]|por favor)$/.test(t))return{tipo:'si'};
    if(/^no (guardes|lo guardes|anotes|marques)\b/.test(t))return{tipo:'no'};
    if(/^(si|confirm\w*|guardar?(lo|la|los)?|correcto|dale|listo|ok|okey|acept\w*|adelante|envialo|mandalo|aja|claro|va|sale|vale|perfecto|exacto|exactamente|asi es|asi esta bien|esta (bien|perfecto|correcto)|muy bien|de acuerdo|por supuesto|hazlo|eso es|eso|andale|simon|todo bien|afirmativo|asi mero|asi dejal[oa]|me parece bien)\b/.test(t)&&!/\b(no|pero|espera\w*|todavia)\b/.test(t)&&n<=8&&!hs.length&&!ps.length&&!con&&t.split(' ').every(w=>SIES.has(w)))return{tipo:'si'};
    if(t==='deshacer'&&!/desha/i.test(texto))return{tipo:'no'};if(/^(no|cancel\w*|descart\w*|borral[oa]|olvidalo|esper\w*|me equivoque|deten\w*|quital[oa]|eso no|asi no|todavia no|mejor no|nel)\b/.test(t)&&n<=8&&!cita&&!hs.length&&!ps.length&&!con)return{tipo:'no'};
  }
  if(/^(deshacer|deshaz\w*|regresa el cambio)/.test(t))return{tipo:'deshacer'};
  if(/^(rehacer|rehaz\w*|vuelve a hacerlo)/.test(t))return{tipo:'rehacer'};
  if(/^corrige( eso| lo ultimo| la ultima( orden)?)?$/.test(t))return{tipo:'deshacer'};
  if(/\bque (hiciste|fue lo ultimo)\b|\bultima (orden|accion)\b/.test(t))return{tipo:'ordenes',ultima:true};
  if(/\bhistorial de (ordenes|comandos|acciones)\b|^(mis )?ordenes$/.test(t))return{tipo:'ordenes'};
  if(/\bcontrol (con la mano|gestual|con gestos)\b|\bgestos\b/.test(t))return{tipo:'gestos',on:!/\b(apaga|desactiva|quita|deten)\w*/.test(t)};
  if(/\b(deja de (escuchar|esperar)|ya no escuches)\b/.test(t))return{tipo:'noVigila'};
  if(/^(?:no |ay |espera\w* |perdon |me equivoque |, )*(?:eso esta mal\b.*|borral[oa]|quital[oa]|quita l[oa]s?|borra l[oa]s?|borra eso|quita eso|echa(?:te|lo)? para atras|regresa(?:le|lo)? (?:uno|un paso)|un paso atras|dejalo como estaba)$/.test(t))return{tipo:'deshacer'};
  if(/^(nada|olvidalo|para|parale|detente|alto|eso es todo|es todo|listo|ya|gracias|muchas gracias|cancela(r|lo)?|no)$/.test(t))return{tipo:'fin'};
  if(/^(ayuda|que (te )?puedes? hacer|que (te )?puedo (decir|pedir)|que sabes hacer|como funciona)/.test(t))return{tipo:'ver',vista:'ayuda'};
  if(/^(inicio|ve al inicio|pantalla principal|menu|regresa|regresate|atras|vuelve|volver|ve atras|cierra|cierral[oa]|cierra (esto|eso|la|lo|los|la ventana))$/.test(t))return{tipo:'ver',vista:'inicio'};
  if(/^(agrega|haz|pon|crea)(le|me)? (una )?nota\b/.test(t)){const q=texto.replace(/^\S+\s+(una\s+)?nota\s*((que|de)\s+)?[:,]?\s*/i,'').trim();return q?{tipo:'nota',texto:q}:{tipo:'nada'}}
  if((m=texto.match(/^(?:deja(?:le|lo)? (?:anotado|apuntado|escrito|una nota)|pon(?:le|me)?(?= que)|que quede (?:anotado|escrito)|toma nota|(?:agrega|agr[eé]ga|pon|an[oó]ta|ap[uú]nta|escr[ií]be|registra)(?:le|me)? (?:en|a) (?:las |sus |su |la |el )?(?:notas?|expediente|ficha|historial?|observaciones))(?: de)?\s*[:,]?\s*(?:que\s+)?(.+)$/i))&&!cita)return{tipo:'nota',texto:m[1].trim()};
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
    if(/\b(esta list[oa]|ya (quedo|esta|se hizo|la hice|lo hice|termin\w*)|termine|terminamos|terminad[oa]|hech[oa]|coloque|colocad[oa])\b/.test(t)&&!/\bno\b/.test(t))return{tipo:'avance',estado:'hecho',concepto:cual,pieza:ps[0]||null}}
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
    if(!x&&/\b(registra\w*|cobra\w*|anota\w*|hizo|un (pago|abono|anticipo))\b/.test(t))return{tipo:'faltaPago'};if(x)return{tipo:'pago',monto:x,metodo:/tarjeta/.test(t)?'Tarjeta':/transfer/.test(t)?'Transferencia':'Efectivo'};return{tipo:'ver',vista:'cuenta'}}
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
  if(EXTRA.some(([k])=>k===con)){const l=EXTRA.filter(([,r])=>r.test(t)).map(([k])=>({tipo:'agregar',concepto:k}));return l.length>1&&!ps.length?{tipo:'varias',lista:l}:l[0]}
  if(/\b(presupuesto|cotizacion|precios?|total)\b|\bcuanto (es|seria|cuesta|costaria|sale|saldria|va a (costar|salir|ser))\b/.test(t))return{tipo:'ver',vista:'presupuesto'};
  if(ps.length===1&&!con&&/^(muestra(me)?|ensena(me)?|ver?|ve a|abre|a ver|quiero ver) (la |el )?(pieza |diente |muela )?\d\d$/.test(t))return{tipo:'zoom',pieza:ps[0]};
  const rx=/\b(radiografia|placa|panoramica|rayos)\b/.test(t),enRx=ctx.vista==='radiografia'||rx;
  if(/\b(aleja\w*|completa|reduce\w*|quita(le)? el zoom|mas lejos|mas chic[ao])\b/.test(t))return{tipo:'zoom',modo:'todo'};
  if(/\b(agranda\w*|agrandes|acerca\w*|acerques|zoom|amplia\w*|enfoca\w*|mas (?:de )?cerca|mas grande)\b/.test(t))return ps.length?{tipo:'zoom',pieza:ps[0]}:{tipo:'zoom',modo:'mas'};
  if(enRx){
    if((m=t.match(/\b(siguiente|proxima|otra|anterior) (?:imagen|radiografia|placa|foto)\b/))||(m=t.match(/\b(?:imagen|radiografia|placa|foto) (siguiente|anterior)\b/)))return{tipo:'imagen',dir:m[1]==='anterior'?-1:1};
    if(/\b(numera\w*|numeros|lee\w*|piezas|dientes)\b/.test(t))return{tipo:'numeros'};
    if(/\b(invierte|invertir|negativo|contraste)\b/.test(t))return{tipo:'invertir'};
    if(m=t.match(/\b(izquierda|derecha|arriba|abajo)\b/))return{tipo:'mover',dir:m[1]};
    if(ps.length&&!hs.length)return{tipo:'zoom',pieza:ps[0]};
  }
  if(rx)return{tipo:'ver',vista:'radiografia'};
  if(hs.length){
    if(/\b(no (tiene|hay|veo|presenta|es)|sin|descartad[ao])\b(?! (?:remedio|salvacion|arreglo|caso))/.test(t))return{tipo:'negado'};
    const sobra=t.split(' ').filter(w=>/^\d+$/.test(w)&&!pieza(w)).map(Number);return{tipo:'hallazgos',lista:hs,...(sobra.length?{sobra}:{})}}
  if(/\b(odontograma|dientes|boca|dentadura|muelas)\b/.test(t))return{tipo:'ver',vista:'odontograma'};
  if(noche.length)return noche.length>1?{tipo:'cual',nombres:noche}:{tipo:'paciente',nombre:noche[0]};
  if(ctx.real&&(m=t.match(/\b(consentimientos?|documentos?|estudios|expediente|historia|historial|antecedentes|notas)\b/)))return{tipo:'ver',vista:'expediente',pes:{c:'consentimientos',d:'documentos',e:/^est/.test(m[1])?'documentos':'historia',h:'historia',a:'historia',n:'notas'}[m[1][0]]};
  if(/\b(ficha|resumen|expediente|historial|historia|antecedentes|paciente|notas)\b/.test(t))return{tipo:'ver',vista:'ficha'};
  if(con)return{tipo:'faltaPieza',concepto:con};
  if(ps.length===1&&/^(?:(?:en|la|el|a|pieza|diente|muela|mira|algo|tiene|hay|aqui|ver|marca\w*|anota\w*) )*\d\d(?: tiene| hay| trae)?(?: algo)?$/.test(t))return{tipo:'faltaQue',pieza:ps[0]};
  return{tipo:'nose'};
}
/* Con la conversación abierta nadie dice “NUVIA”, y la plática con el paciente también se oye. Solo pasa lo que suena a orden:
   empieza como orden o pregunta, o es corta y habla de una pieza. Ante la duda no hace nada. */
const PIDE=new RegExp('^(?:(?:y|e|ahora|luego|tambien|entonces|a ver|bueno) )*(?:'+ORDEN+'|cuanto|quien (?:sigue|es)|descuento|siguiente|deshacer|rehacer|un (?:pago|abono)|cobr|regist|ensen|trae|necesito|quiero (?:ver|que)|dame|ver |imprim|presupuesto|agenda|radiografia|odontograma|ficha|plan)\\b|^(?:cobr|regist|ensen|muestr|agend|imprim)');
function dirigida(texto,o){const t=limpiar(sinAdornos(texto)),n=t.split(' ').length,k=o.tipo;if(k==='varias')return n<=30&&(PIDE.test(t)||['hallazgos','pago'].includes(o.lista[0].tipo));if(['nose','nada','negado','si','no','corregir','llamar','cualHoy','sinSoporte'].includes(k)||k.startsWith('falta'))return false;
  if(['hallazgos','avance','borrarPieza'].includes(k))return n<=22&&!/\b(me|mi|usted|senora?|doctora?)\b/.test(t);if(['deshacer','rehacer','fin','opcion','ordenes','noVigila'].includes(k))return n<=6;
  if(k==='pago')return n<=14&&!/\b(tarde|doctora?|usted)\b/.test(t);if(k==='agendar')return n<=14&&(PIDE.test(t)||o.min!==null&&/\b(cita|agend\w*)\b/.test(t)&&!/\b(mi|tengo|usted)\b/.test(t));
  if(k==='nota')return/^(anota|apunta|escribe|agrega|deja|pon|nota)/.test(t);return n<=14&&PIDE.test(t)&&!/^(?:cuanto tiempo|necesito que|quiero que|dame (?:la mano|un)|pase )/.test(t)&&!/\b(?:no se preocupe|por aqui|sientese|muerda)\b/.test(t)}
/* Cuando no entendió: la orden conocida que más se parece, para proponerla en vez de solo decir que no */
const PARECIDAS=[['abre la agenda','agenda calendario citas horario'],['abre la radiografía','radiografia placa rayos imagen'],['abre el odontograma','odontograma dientes boca muelas dentadura'],['abre el presupuesto','presupuesto precio costo cotizacion total cuesta'],['abre la cuenta','cuenta debe saldo adeuda pagar'],['abre el plan','plan tratamiento etapas falta'],['abre la ficha','ficha expediente datos informacion historial'],['muestra la sala de espera','sala espera turnos'],['quién sigue','sigue pendientes hoy'],['siguiente paciente','siguiente proximo paciente'],['manda el presupuesto por WhatsApp','whatsapp mensaje mandar enviar'],['deshacer','equivoque borrar regresar deshacer'],['agéndalo','agendar cita apartar espacio'],['cancela la cita','cancelar cita']];
function propone(texto){const w=limpiar(sinAdornos(texto)).split(' ').filter(x=>x.length>3).map(fono);let m=null,x=0;for(const[o,c]of PARECIDAS){let k=0;for(const q of c.split(' ')){const f=fono(q);if(w.some(z=>z===f||z.length>4&&lejos(z,f)/Math.max(z.length,f.length)<=.3))k++}if(k>x){x=k;m=o}}return m}
raiz.Cerebro={entender,dirigida,propone,menciona,limpiar,numeros,DIAS,MESES};
if(typeof module!=='undefined')module.exports=raiz.Cerebro;
})(typeof window!=='undefined'?window:globalThis);
