(function(){
'use strict';
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* D: datos reales de la clínica (carpeta app). Sin D, esto es la demostración con datos inventados. */
const D=window.NuviaDatos||null;
const {entender,menciona,DIAS,MESES}=window.Cerebro,quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cent=n=>Math.round(n*100)/100,dinero=n=>{n=cent(n);return '$'+n.toLocaleString('es-MX',Number.isInteger(n)?{}:{minimumFractionDigits:2,maximumFractionDigits:2})},dos=n=>String(n).padStart(2,'0');
const DIA=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],hm=m=>`${Math.floor(m/60)}:${dos(m%60)}`;
const cero=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()},suma=(t,n)=>{const d=new Date(t);d.setDate(d.getDate()+n);return d.getTime()};
const enDia=(t,min)=>{const d=new Date(t);d.setHours(0,min,0,0);return d.getTime()},minDe=t=>{const d=new Date(t);return d.getHours()*60+d.getMinutes()};
const largo=t=>{const d=new Date(t);return `${DIA[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`};
const CON={caries:['Resina por caries',1200],endodoncia:['Endodoncia',4500],corona:['Corona de porcelana',8500],implante:['Implante',18000],extraccion:['Extracción',1500],sellador:['Sellador',450],carilla:['Carilla',6000],limpieza:['Limpieza',900],blanqueamiento:['Blanqueamiento',3800],guarda:['Guarda oclusal',2500]};
const HALL={caries:'Caries',endodoncia:'Endodoncia por hacer',corona:'Corona por hacer',implante:'Implante por hacer',extraccion:'Extracción por hacer',ausente:'Ausente',resina:'Resina existente',sellador:'Sellador por hacer',carilla:'Carilla por hacer',fractura:'Fractura'};
const HECHO={caries:'Resina hecha',endodoncia:'Endodoncia hecha',corona:'Corona colocada',implante:'Implante colocado',extraccion:'Extraída',sellador:'Sellador colocado',carilla:'Carilla colocada'},AVANCE={'':'Por hacer',proceso:'En proceso',hecho:'Hecho'};
/* Cada tratamiento tiene una clave: caries36, o caries36.2 si ya se resolvió una antes en esa pieza */
const clave=(h,n)=>h.tipo+n+(h.vez>1?'.'+h.vez:''),plan=(p,k)=>p.plan&&p.plan[k]||{e:0,s:''};
const rotulo=(p,n,h)=>{const s=CON[h.tipo]?plan(p,clave(h,n)).s:'';return s==='hecho'?HECHO[h.tipo]:HALL[h.tipo]+(s==='proceso'?', en proceso':'')};
/* Cómo se dibuja: lo hecho cambia de color; una extracción hecha es una pieza ausente */
const dib=(p,n)=>(p.boca[n]||[]).map(h=>!CON[h.tipo]||plan(p,clave(h,n)).s!=='hecho'?h:h.tipo==='caries'?{...h,tipo:'resina'}:h.tipo==='extraccion'?{...h,tipo:'ausente'}:{...h,hecho:1});
const ponPlan=(p,k,x)=>{const v={...plan(p,k),...x};p.plan=p.plan||{};if(!v.e&&!v.s)delete p.plan[k];else p.plan[k]={e:v.e,s:v.s,f:v.s?Date.now():null}};
const quitaPlan=(p,k)=>{if(p.plan)delete p.plan[k]};
const DUR=30,uid=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join('');
if(D)for(const k in D.precios)CON[k][1]=D.precios[k];
const NADIE={id:0,nombre:'Sin paciente abierto',edad:null,alergia:'',motivo:'',boca:{},notas:[],extras:[],plan:{},precios:{},desc:{pct:0,monto:0},pagos:[]};
const anios=p=>p.edad===null?'':p.edad+(p.edad===1?' año':' años');

/* ---------- Datos inventados ---------- */
function inicial(){
  if(D)return D.estado;
  const p=(id,nombre,edad,alergia,motivo,codigo,previas)=>({id,nombre,edad,alergia,motivo,codigo,boca:{},notas:previas,extras:[],plan:{},precios:{},desc:{pct:0,monto:0},pagos:[],enviado:false});
  return{act:0,pac:[
    p(1,'Ana Torres',41,'Penicilina','Dolor al masticar','A-12',[{f:suma(cero(Date.now()),-182),t:'Limpieza y revisión general. Sin molestias.'}]),
    p(2,'Diego Luna',28,'','Revisión semestral','A-13',[]),
    p(3,'Mariana Solís',35,'Látex','Valoración de corona','A-14',[]),
    p(4,'Roberto Peña',56,'','Sensibilidad al frío','A-15',[])],
    citas:citasBase(),hoy:{acep:0,cob:0,
      sol:[{n:'Lucía Ramos',que:'Limpieza',txt:'¿Tienen espacio esta semana?'},{n:'Tomás Rey',que:'Valoración',txt:'Me duele una muela, ¿me pueden ver?'}],
      seg:[{n:'Carlos Medina',que:'Corona, pieza 11',monto:8500,dias:14},{n:'Elena Vargas',que:'Implante, pieza 46',monto:18000,dias:9},{n:'Jorge Paz',que:'Endodoncia, pieza 24',monto:4500,dias:21}],
      conf:[{n:'Sofía Gil',que:'Resina, mañana 10:00',monto:1200},{n:'Raúl Cano',que:'Limpieza, mañana 12:00',monto:900}],
      sal:[{n:'Hugo Sáenz',que:'Falta de su corona',monto:2500},{n:'Irma Díaz',que:'Falta de su guarda',monto:1200}]}};
}
const corto=n=>D?n:pila(n),rec=()=>D?E.hoy.acep:E.hoy.acep+E.hoy.cob,pila=n=>n.split(' ')[0],riesgo=()=>['seg','conf','sal'].reduce((t,k)=>t+E.hoy[k].reduce((x,i)=>x+i.monto,0),0);
function citasBase(){
  const N=['Lucía R.','Carlos M.','Elena V.','Jorge P.','Sofía G.','Raúl C.','Paty N.','Hugo S.','Irma D.','Luis A.'],M=['Limpieza','Revisión','Ortodoncia','Resina','Valoración','Endodoncia'],r=[];let id=100;const lunes=lunesDe(Date.now());
  for(let i=0;i<21;i++){const f=suma(lunes,i),d=new Date(f).getDay();if(!d)continue;
    (d===6?[540,630,690]:[[570,660,780,975,1050],[540,600,720,960,1080],[600,690,870,975],[555,660,840,960,1020],[540,630,810,1005]][(d+i)%5]).forEach((m,j)=>r.push({id:id++,pac:0,quien:N[(i*3+j*7)%N.length],t:enDia(f,m),dur:j%4===2?45:30,que:M[(i+j)%M.length]}))}
  return r;
}
function lunesDe(t){const d=new Date(cero(t));return suma(d.getTime(),-((d.getDay()+6)%7))}

/* ---------- Estado ---------- */
const mic=$("mic");
let E=inicial(),vista=D?'hoy':'inicio',pend=null,opc=null,hist=[],semana=lunesDe(Date.now()),nueva=null,lamina={z:1,x:.5,y:.5,pieza:null,num:false,inv:false},turno=0,resp='',oido='',enlace='',msj=null,sala=null,remoto=false;
const yo=()=>E.pac[E.act]||NADIE;
let futuro=[];const listos=new Set();
const guarda=()=>{hist.push(structuredClone(E));if(hist.length>50)hist.shift();futuro=[]};
/* De quién es el cambio entre dos estados: para no deshacer algo de otro paciente sin avisar */
const deQuien=(x,y)=>{const j=JSON.stringify,p=x.pac.find((p,i)=>j(p)!==j(y.pac[i]));if(p)return p;const dif=(m,n)=>m.citas.find(c=>c.pac&&!n.citas.some(d=>j(d)===j(c))),c=dif(x,y)||dif(y,x);return c?x.pac.find(p=>p.id===c.pac):null};
function regresa(de,a,verbo){if(!de.length)return di(verbo==='Deshice'?'No hay nada que deshacer.':'No hay nada que rehacer.');
  const p=deQuien(E,de[de.length-1]),otro=p&&p.id!==yo().id,hacer=()=>{const act=E.act,antes=structuredClone(E),va=de[de.length-1];E=structuredClone(va);E.act=act;manda(antes);de.pop();a.push(antes);nueva=null;return `${verbo} el último cambio${p?' de '+p.nombre:''}.`};
  if(otro)pide(`El cambio es de ${p.nombre}, no de ${yo().nombre}. ¿Lo ${verbo==='Deshice'?'deshago':'rehago'}?`,hacer,{directo:true});else di(hacer())}
/* Con datos reales, cada cambio se manda al servidor; si la cuenta no tiene permiso se regresa aquí mismo. */
const manda=a=>{if(!D)return;try{D.guardar(a,E)}catch(e){E=a;throw e}};
const ordenes=[],apunta=(t,r)=>{ordenes.push({h:Date.now(),t,r,p:yo().id?yo().nombre:''});if(ordenes.length>100)ordenes.shift()};
const cambia=f=>{guarda();f();try{manda(hist[hist.length-1])}catch(e){hist.pop();throw e}};
function partidas(p){
  const r=[];for(const n of Object.keys(p.boca).map(Number))for(const h of p.boca[n])if(CON[h.tipo])r.push({k:clave(h,n),con:h.tipo,pieza:n,nombre:CON[h.tipo][0],base:CON[h.tipo][1]});
  for(const k of p.extras){const c=k.split('.')[0];r.push({k,con:c,pieza:null,nombre:CON[c][0],base:CON[c][1]})}
  return r.map(x=>({...x,...plan(p,x.k),precio:p.precios[x.k]??x.base}));
}
function cuentas(p){const l=partidas(p),sub=cent(l.reduce((a,x)=>a+x.precio,0)),desc=Math.min(sub,cent(Math.round(sub*p.desc.pct/100)+p.desc.monto)),total=cent(sub-desc),pag=cent(p.pagos.reduce((a,x)=>a+x.monto,0));return{l,sub,desc,total,pag,saldo:cent(total-pag)}}
const abre=t=>{const d=new Date(t).getDay();if(D)return D.horario[d];return d===0?null:d===6?[540,840]:[540,1140]};
/* Dos citas chocan si se enciman, salvo que tengan doctor y consultorio distintos. Lo que no está asignado cuenta como ocupado. */
const dist=(a,b)=>!!a&&!!b&&a!==b,choca=(x,y)=>x.t<y.t+y.dur*6e4&&x.t+x.dur*6e4>y.t&&((!!x.pac&&x.pac===y.pac)||!(dist(x.doc,y.doc)&&dist(x.con,y.con)));
/* Doctor y consultorio libres a esa hora, o null */
function cabe(t,saltar){const v=E.citas.find(c=>c.id===saltar),dur=v?v.dur:DUR,a=abre(t),m=minDe(t);if(t<=Date.now()||!a||m<a[0]||m+dur>a[1])return null;const l=E.citas.filter(c=>c.id!==saltar&&t<c.t+c.dur*6e4&&t+dur*6e4>c.t);if(!D)return l.length?null:{};
  for(const doc of D.quienes(yo(),v))for(const con of[...new Set([v&&v.con,...D.consultorios.map((x,i)=>i+1)])].filter(Boolean))if(!l.some(c=>choca({t,dur,doc,con,pac:yo().id},c)))return{doc,con};return null}
const libre=(t,saltar)=>!!cabe(t,saltar);
const irA=(t,modo)=>{semana=lunesDe(t);if(D)D.irA(t,modo)};
function huecos(desde,min,n,saltar){const r=[];for(let i=0;i<30&&r.length<n;i++){const f=suma(cero(desde),i),a=abre(f);if(!a)continue;
    const c=[];for(let m=a[0];m+DUR<=a[1];m+=15)if(libre(enDia(f,m),saltar))c.push(m);if(min!==null)c.sort((x,y)=>Math.abs(x-min)-Math.abs(y-min));
    const mete=c.filter((m,j,l)=>min===null?!l.slice(0,j).some(q=>m-q<60&&m>q&&(q-a[0])%60===0)&&(m-a[0])%60===0:true).slice(0,min===null?n:i===0?2:1);
    for(const m of mete)if(r.length<n&&!r.some(q=>Math.abs(q-enDia(f,m))<DUR*6e4))r.push(enDia(f,m))}
  return r.sort((a,b)=>a-b)}
const miCita=()=>yo().id&&E.citas.filter(c=>c.pac===yo().id&&c.t>Date.now()).sort((a,b)=>a.t-b.t)[0]||undefined;

/* ---------- Vistas ---------- */
/* Pantallas que viven dentro de otra pestaña */
const raiz=v=>({plan:'presupuesto',encias:'odontograma',boca:'odontograma',...(D?{radiografia:'odontograma',cuenta:'presupuesto',inicio:'ficha',mensajes:'ficha',sala:'hoy',gestion:'mas',clinica:'mas',ordenes:'mas',ayuda:'mas'}:{})})[v]||v;
const sub=(l)=>`<div class="pest" role="group" aria-label="Vistas">${l.filter(x=>x&&deja(x[0])).map(([v,t,x])=>`<button type="button" class="b chico" data-ver="${v}"${x===undefined?'':` data-leche="${x}"`} aria-pressed="${v===vista&&(x===undefined||x===deLeche())}">${t}</button>`).join('')}</div>`;
let leche=null;const deLeche=()=>leche===null?yo().edad!==null&&yo().edad<6:leche;
const cuantas=l=>{const n=Object.keys(yo().boca).filter(n=>(n>50)===l).length;return n?` <small>${n}</small>`:''};
const subBoca=()=>sub([['odontograma','Permanentes'+cuantas(false),false],['odontograma','De leche'+cuantas(true),true],D&&['encias','Encías'],D&&['radiografia','Radiografías'],D&&['boca','Historial']]),subPres=()=>sub([['presupuesto','Presupuesto'],['plan','Plan por etapas'],D&&['cuenta','Pagos']]);
const arcos=(p,bor,l)=>`<div class="boca${l?' leche':''}">${(l?Dientes.leche:Dientes.arcos).map((a,i)=>`<div class="arco ${i?'inf':'sup'}">${a.map(n=>muela(p,n,bor[n]||[])).join('')}</div>`).join('')}</div>`;
const deja=v=>!D||D.deja(v),CASA=D?'pacientes':'inicio';
const VISTAS=[['hoy','Hoy'],D?['pacientes','Pacientes']:['inicio','Paciente'],['agenda','Agenda'],D?['mas','Más']:['sala','Sala de espera']].filter(x=>deja(x[0]));
/* Con datos reales el paciente tiene cuatro secciones; cada una abre la primera pantalla que esa persona puede ver */
const DELPAC=D?[['ficha','Resumen',['ficha','inicio']],['odontograma','Boca',['odontograma']],['expediente','Expediente',['expediente']],['presupuesto','Dinero',['presupuesto','cuenta']]].map(([k,t,l])=>[k,t,l.find(deja)]).filter(x=>x[2]):[['ficha','Ficha'],['radiografia','Radiografía'],['odontograma','Odontograma'],['presupuesto','Presupuesto'],['cuenta','Pagos']];
const IDEAS={inicio:['¿Cuánto dinero hay en riesgo?','Muestra la radiografía','Abre el odontograma','Arma el presupuesto','Muestra la agenda','Siguiente paciente','Muestra la sala de espera'],
 ficha:['Anota que refiere sensibilidad al frío','Muestra la radiografía','Siguiente paciente'],
 radiografia:D?['Acerca más','Invierte la imagen','Aleja la imagen']:['Agranda la pieza 25','Acerca más','Numera las piezas','Invierte la imagen','Radiografía completa'],
 odontograma:['Caries en la 36 oclusal','Corona en la 11','Implante en la 46','Borra la 11','Arma el presupuesto'],
 gestion:[],plan:['Pon la corona en la etapa 2','La limpieza ya quedó'],
 presupuesto:['Agrega una limpieza','Pon la limpieza en 800','Descuento del 10%','Mándalo por WhatsApp'],
 agenda:['Agéndalo mañana a las 4 y cuarto','Agéndale una cita','Agenda de la próxima semana','Cancela la cita'],
 cuenta:['Registra un pago de 1000 en efectivo','Arma el presupuesto'],sala:['Llama al siguiente'],whatsapp:['Arma el presupuesto','Agéndale una cita'],ayuda:['Muestra la radiografía','Muestra la agenda']};
const sugiere=()=>vista==='hoy'||(vista==='whatsapp'&&!msj.pdf)?[...['seg','conf','sal'].flatMap(k=>E.hoy[k].filter(x=>!x.listo).slice(0,1).map(x=>'Escríbele a '+corto(x.n))),...E.hoy.sol.slice(0,1).map(x=>'Agenda a '+corto(x.n)),'Muestra la agenda']:(IDEAS[vista]||[]).filter(t=>!D||(!/radiograf/i.test(t)&&yo().id)||/agenda$|siguiente$|riesgo/.test(t));
const ideas=()=>`<div class="ideas">${sugiere().map(t=>`<button type="button" class="b chico" data-di="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
const cab=(t,s)=>`<header class="cab"><h1>${t}</h1>${s?`<p>${s}</p>`:''}</header>`;

const LISTAS=[['sol','Llegaron por WhatsApp','Agendar','Agenda a'],['seg','Presupuestos sin respuesta','Escribirle','Escríbele a','Ya aceptó','aceptó'],['conf','Citas sin confirmar','Escribirle','Escríbele a','Ya confirmó','confirmó'],['sal','Saldos pendientes','Escribirle','Escríbele a','Ya pagó','pagó']];
/* Turnos reales: las citas de hoy que faltan por llamar */
const fila=()=>E.citas.filter(c=>cero(c.t)===cero(Date.now())&&!c.llamada&&!c.estado).sort((a,b)=>a.t-b.t);
const resumen=(p,c,m)=>{const t=(v,a,b,s)=>deja(v)?`<button type="button" class="tarjeta" data-ver="${v}"><span>${a}</span><strong>${b}</strong><small>${s}</small></button>`:'';return `<div class="tarjetas">${t('agenda','Siguiente cita',m?hm(minDe(m.t)):'Sin agendar',m?largo(m.t):'Toca para ver la agenda')}${deja('presupuesto')?t('presupuesto',c.saldo<0?'A favor':'Falta por pagar',dinero(Math.abs(c.saldo)),c.l.length?`Presupuesto de ${dinero(c.total)}`:'Sin presupuesto'):''}</div>`};
const V={
...(D?D.vistas:{}),
hoy(){const h=E.hoy;if(D)return D.hoy(h,riesgo(),rec(),fila());return `<header class="cab"><h1>Hoy en la clínica</h1><p>Solo para tu equipo. No la muestres frente al paciente.</p></header><div class="marcador"><div><span>En riesgo</span><strong class="riesgo">${dinero(riesgo())}</strong><small>Presupuestos, citas y saldos sin resolver</small></div><div><span>${D?'Aceptado':'Recuperado'} este mes</span><strong class="verde">${dinero(rec())}</strong><small>${D?`Presupuestos aceptados. Cobrado este mes: ${dinero(h.cob)}`:`Aceptado ${dinero(h.acep)}, por cobrar. Cobrado ${dinero(h.cob)}`}</small></div></div>
  <div class="listas">${LISTAS.filter(x=>!D||x[0]!=='sol').map(([k,t,b,di1,b2,di2])=>`<section><h2>${t} <b>${h[k].length}</b></h2>${h[k].map(i=>`<div class="pte"><div><strong>${esc(i.n)}</strong><small>${esc(i.que)}${i.dias!==undefined?(i.dias?`, hace ${i.dias} días`:', hoy'):''}${i.txt?`: “${esc(i.txt)}”`:''}</small>${i.listo?'<small class="listo">Mensaje preparado</small>':''}</div>${i.monto?`<span>${dinero(i.monto)}</span>`:''}<button type="button" class="b chico" data-di="${esc(i.listo?corto(i.n)+' '+di2:di1+' '+corto(i.n))}">${i.listo?b2:b}<i class="oculto"> ${esc(i.n)}</i></button></div>`).join('')||'<p class="nada">Nada pendiente</p>'}</section>`).join('')}</div>`+ideas()},
inicio(){const p=yo(),c=cuentas(p),m=miCita();if(D)return cab(esc(p.nombre),[anios(p),esc(p.motivo),p.telefono].filter(Boolean).join(' · '))+D.editar(p)+resumen(p,c,m)+ideas();const t=(v,a,b,s)=>!deja(v)?'':`<button type="button" class="tarjeta" data-ver="${v}"><span>${a}</span><strong>${b}</strong><small>${s}</small></button>`;
  return cab(`Atendiendo a ${esc(p.nombre)}`,esc(p.motivo))+`<div class="tarjetas">${D?t('ficha','Ficha',p.notas.length+(p.notas.length===1?' nota':' notas'),p.alergia?'Alergia: '+esc(p.alergia):'Sin alergias registradas'):t('radiografia','Radiografía','Panorámica','Pide una pieza y se acerca')}${t('odontograma','Odontograma',Object.values(p.boca).flat().length+' marcas','Díctalo pieza por pieza')}${t('presupuesto','Presupuesto',c.l.length?dinero(c.total):'Sin partidas',c.l.length?c.l.length+' por hacer':'Se arma del odontograma')}${t('agenda','Siguiente cita',m?hm(minDe(m.t)):'Sin agendar',m?largo(m.t):'Di el día y la hora')}</div>`+ideas()},
ficha(){const p=yo();return cab(esc(p.nombre),[anios(p),esc(p.motivo),p.telefono].filter(Boolean).join(' · '))+(D?D.editar(p)+resumen(p,cuentas(p),miCita()):'')+`<div class="dosc"><section><h2>Alergias</h2><p class="${p.alergia?'alerta':''}">${p.alergia?esc(p.alergia):'Ninguna registrada'}</p><h2>En la boca</h2><ul class="lista">${Object.keys(p.boca).sort().map(n=>`<li><b>${n}</b> ${p.boca[n].map(h=>rotulo(p,n,h)+(h.caras.length?' ('+h.caras.join(', ')+')':'')).join(', ')}</li>`).join('')||'<li>Sin marcas</li>'}</ul></section><section><h2>Notas</h2><ul class="lista">${p.notas.slice().reverse().map(n=>`<li><small>${largo(n.f)}${n.por?', '+esc(n.por):''}</small>${esc(n.t)}</li>`).join('')||'<li>Todavía no hay notas. Di “anota que…”.</li>'}</ul></section></div>`+ideas()},
radiografia(){if(D)return subBoca()+D.placa(yo())+(D.hayPlaca(yo())?ideas():'');return `<div class="placa"><div class="mueve" id="mueve"><img id="rx" alt="Radiografía panorámica real"><div id="marcas"></div></div><p class="etq">Radiografía real de muestra. No es de este paciente.</p><p class="etq zoomx" id="zoomx"></p></div>`+ideas()},
odontograma(){const p=yo(),bor=pend&&pend.boca||{},l=Object.keys(p.boca).map(Number).flatMap(n=>p.boca[n].filter(x=>x.tipo!=='ausente'||p.boca[n].length===1).map(x=>({n,x}))).concat(Object.keys(bor).map(Number).flatMap(n=>bor[n].map(x=>({n,x,b:1})))).reverse();
  return subBoca()+`<div class="odo"><div class="desliza" id="desliza">${arcos(p,bor,deLeche())}</div><aside class="hall">${cab('Odontograma',esc(p.nombre))}<ul>${l.map(({n,x,b})=>`<li class="${b?'bor':''}"><b>${n}</b><span>${b?HALL[x.tipo]:rotulo(p,n,x)}${x.caras.length?`<small>${x.caras.join(' y ')}</small>`:''}${b?'<small>Sin confirmar</small>':''}</span><i class="p-${x.tipo}${!b&&CON[x.tipo]&&plan(p,clave(x,n)).s==='hecho'?' hecho':''}"></i></li>`).join('')||'<li>Sin marcas</li>'}</ul>${deLeche()?'<p class="nota">Los dientes de leche se dibujan con una forma aproximada.</p>':''}</aside></div>`+ideas()},
presupuesto(){const p=yo(),c=cuentas(p);if(D)return cab('Presupuesto',esc(p.nombre))+subPres()+D.presupuesto(p,c)+ideas();if(!c.l.length)return cab('Presupuesto',esc(p.nombre))+`<p class="vacio">Todavía no hay tratamientos. Di “caries en la 36” o “agrega una limpieza”.</p>`+ideas();
  return cab('Presupuesto',esc(p.nombre))+subPres()+`<div class="tabla">${c.l.map(x=>`<div class="fila"><span>${x.nombre}${x.pieza?` <b>${x.pieza}</b>`:''}</span><span>${x.precio!==x.base?`<s>${dinero(x.base)}</s> `:''}${dinero(x.precio)}</span></div>`).join('')}${c.desc?`<div class="fila desc"><span>Descuento${p.desc.pct?` ${p.desc.pct}%`:''}</span><span>−${dinero(c.desc)}</span></div>`:''}<div class="fila total"><span>Total</span><span>${dinero(c.total)}</span></div></div>`+ideas()},
plan(){const p=yo(),c=cuentas(p),ed=!D||D.puede('clinico.editar');if(!c.l.length)return V.presupuesto();const g=[1,2,3,4,5,0].map(e=>[e,c.l.filter(x=>x.e===e)]).filter(x=>x[1].length),op=(l,v)=>l.map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${t}</option>`).join('');
  return cab('Plan por etapas',esc(p.nombre)+`. ${c.l.filter(x=>x.s==='hecho').length} de ${c.l.length} hechos`)+subPres()+`<div class="plan">${g.map(([e,l])=>`<section><h2>${e?'Etapa '+e:'Sin etapa'}<b>${dinero(l.reduce((a,x)=>a+x.precio,0))}</b></h2>${l.map(x=>`<div class="paso ${x.s}"><div><strong>${x.nombre}${x.pieza?' '+x.pieza:''}</strong><small>${dinero(x.precio)}</small></div><select data-etapa="${x.k}" aria-label="Etapa de ${x.nombre} ${x.pieza||''}"${ed?'':' disabled'}>${op([[0,'Sin etapa'],[1,'Etapa 1'],[2,'Etapa 2'],[3,'Etapa 3'],[4,'Etapa 4'],[5,'Etapa 5']],x.e)}</select><select data-avance="${x.k}" aria-label="Avance de ${x.nombre} ${x.pieza||''}"${ed?'':' disabled'}>${op(Object.entries(AVANCE),x.s)}</select></div>`).join('')}</section>`).join('')}</div>${c.desc?`<p class="nota">Las etapas se muestran sin el descuento de ${dinero(c.desc)}.</p>`:''}`+ideas()},
agenda(){if(D)return D.agenda(nueva)+(opc&&opc.l?opciones():'')+ideas();const hoy=cero(Date.now()),ds=[0,1,2,3,4,5].map(i=>suma(semana,i));
  return cab('Agenda',`Semana del ${largo(semana)}`)+`<div class="semana" tabindex="0" role="group" aria-label="Semana">${ds.map(f=>{const l=E.citas.filter(c=>cero(c.t)===f).sort((a,b)=>a.t-b.t);return `<section class="${f===hoy?'hoy':''}"><h2>${DIA[new Date(f).getDay()].slice(0,3)} <b>${new Date(f).getDate()}</b></h2>${l.map(c=>`<div class="cita${c.pac===yo().id?' mia':''}${c.t+c.dur*6e4<Date.now()?' pasada':''}${c.id===nueva?' nueva':''}"><b>${hm(minDe(c.t))}</b> ${esc(c.quien)}<small>${esc(c.que)}</small></div>`).join('')||'<p class="nada">Libre</p>'}</section>`}).join('')}</div>${opc&&opc.l?opciones():''}`+ideas()},
cuenta(){const p=yo(),c=cuentas(p);return cab('Pagos',esc(p.nombre))+(D?subPres():'')+`<div class="cifras"><div><span>Presupuesto</span><strong>${dinero(c.total)}</strong></div><div><span>Pagado</span><strong>${dinero(c.pag)}</strong></div><div><span>${c.saldo<0?'A favor':'Falta por pagar'}</span><strong>${dinero(Math.abs(c.saldo))}</strong></div></div>${D?D.cobros(p,c):`<div class="tabla">${p.pagos.map(x=>`<div class="fila"><span>${x.metodo}, ${largo(x.f)}</span><span>${dinero(x.monto)}</span></div>`).join('')||'<p class="vacio">Sin pagos registrados.</p>'}</div>`}`+ideas()},
sala(){const f=D&&fila(),l=D?f.map(c=>D.codigo(c)):E.pac.map(p=>p.codigo);if(D){const x=E.citas.find(c=>c.id===E.turno&&cero(c.t)===cero(Date.now()));return `<div class="sala"><p>Turno</p><strong>${x?D.codigo(x):'—'}</strong><p class="pasa">${x?'Pasa a '+esc(D.consultorios[x.con-1]||'consulta'):'En un momento te llamamos'}</p><div class="faltan"><span>Siguen</span>${l.slice(0,6).map(c=>`<b>${c}</b>`).join('')||'<span>nadie más por ahora</span>'}</div></div><p class="nota">En la sala solo se muestran números, nunca nombres.</p>`+ideas()}return `<div class="sala"><p>Turno</p><strong>${l[turno]}</strong><p class="pasa">Pasa al consultorio 1</p><div class="faltan"><span>Siguen</span>${l.slice(turno+1).map(c=>`<b>${c}</b>`).join('')||'<span>nadie más por ahora</span>'}</div></div><p class="nota">En la sala solo se muestran números, nunca nombres.</p>`+ideas()},
ordenes(){return cab('Órdenes de esta sesión','Lo que pediste y lo que hizo NUVIA. Se borra al cerrar.')+`<div class="filas" style="margin:0"><button type="button" class="b" data-di="deshacer"${hist.length?'':' disabled'}>Deshacer el último cambio</button><button type="button" class="b" data-di="rehacer"${futuro.length?'':' disabled'}>Rehacer</button></div><ul class="lista ordenes">${ordenes.slice().reverse().map(o=>`<li><small>${new Date(o.h).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})}${o.p?', '+esc(o.p):''}</small><strong>${o.t?'“'+esc(o.t)+'”':'Con el dedo'}</strong><p>${esc(o.r)}</p></li>`).join('')||'<li>Todavía no hay órdenes.</li>'}</ul>`},
whatsapp(){const m=msj;if(D)return D.whatsapp(m,enlace)+ideas();return cab(m.pdf?'Presupuesto listo':'Mensaje listo','Así le llegaría a '+esc(pila(m.n)))+`<div class="wa"><div class="tel"><div class="telcab">${D?esc(D.clinica):'Consultorio de muestra'}</div><div class="globo">${m.pdf?`<div class="pdf"><b>PDF</b> Presupuesto ${esc(m.n)}</div>`:''}${esc(m.texto).replace(/\n/g,'<br>')}</div></div><div class="wal"><p>${D?'NUVIA no lo envía sola. Ábrelo en WhatsApp, revisa a quién va y toca enviar.':'En la demostración no se envía solo. Ábrelo en WhatsApp, elige a quién mandarlo y revisa antes de enviar.'}</p><a class="b menta" target="_blank" rel="noopener noreferrer" href="${esc(enlace)}">Abrir en WhatsApp</a>${m.pdf?`<button type="button" class="b" id="imprime">${D?'Emitir el PDF':'Guardar el PDF'}</button>`:'<button type="button" class="b" data-ver="hoy">Volver a Hoy</button>'}</div></div>`+ideas()},
ayuda(){const g=[['Hoy','¿Cuánto dinero hay en riesgo?','Escríbele a Carlos'],['Radiografía','Agranda la pieza 25','Radiografía completa'],['Odontograma','Caries en la 36 oclusal y corona en la 11','Borra la 11'],['Presupuesto','La corona en vez de 8500 ponla en 7500','Descuento del 10%'],['Agenda','Agéndalo el jueves a las 4 y cuarto','Mueve la cita al viernes a las 11'],['Pagos','Registra un pago de 2000 con tarjeta','¿Cuánto debe?'],['Paciente','Anota que refiere sensibilidad al frío',D?'Siguiente paciente':'Abre la ficha de Diego'],['Órdenes','¿Qué hiciste?','Deshacer']];
  return cab('Qué puedes decirme')+`<div class="ayuda">${g.map(([t,...l])=>`<section><h2>${t}</h2>${l.map(x=>`<button type="button" class="b chico" data-di="${esc(x)}">${esc(x)}</button>`).join('')}</section>`).join('')}</div>`}
};
const opciones=()=>`<div class="opciones" role="group" aria-label="Horarios disponibles">${opc.l.map((t,i)=>`<button type="button" class="b" data-di="opción ${i+1}"><b>${i+1}</b> ${largo(t)}, ${hm(minDe(t))}</button>`).join('')}</div>`;
function muela(p,n,b){
  const h=p.boca[n]||[],txt=[...h.map(x=>rotulo(p,n,x)),...b.map(x=>HALL[x.tipo]+' sin confirmar')].join(', ');
  return `<button type="button" class="muela${b.length?' bor':h.length?' con':''}" style="flex-grow:${Dientes.ancho(n)}" data-n="${n}"${D?'':` data-di="Agranda la pieza ${n}"`} aria-label="Pieza ${n}${txt?': '+txt:''}${D?'':'. Ver en la radiografía'}"><b>${n}</b>${Dientes.dibuja(n,dib(p,n),b,D?'../asistente/':'')}</button>`;
}
const pacDe=m=>E.pac.find(p=>p.id===m.id),wa=p=>`https://wa.me/${p&&p.telefono?'52'+p.telefono:''}?text=`;
function mensaje(p){const c=cuentas(p);return `Hola ${p.nombre.split(' ')[0]}, te comparto el presupuesto que vimos hoy:\n${(c.l.some(x=>x.e)?[1,2,3,4,5,0]:[-1]).map(e=>{const l=e<0?c.l:c.l.filter(x=>x.e===e);return l.length?(e<0?'':e?`\nEtapa ${e}\n`:'\nSin etapa\n')+l.map(x=>`• ${x.nombre}${x.pieza?' (pieza '+x.pieza+')':''}: ${dinero(x.precio)}`).join('\n'):''}).filter(Boolean).join('\n')}${c.desc?`\nDescuento: −${dinero(c.desc)}`:''}\nTotal: ${dinero(c.total)}${D?'\n\n'+D.clinica:'\n\nMensaje de demostración con datos inventados.'}`}
function papel(){const p=yo(),c=cuentas(p);$('papel').innerHTML=`<h1>Presupuesto</h1><p>${D?esc(D.clinica):'Consultorio de muestra'}, ${largo(Date.now())} de ${new Date().getFullYear()}</p><h2>${esc(p.nombre)}</h2><table>${c.l.map(x=>`<tr><td>${x.nombre}${x.pieza?', pieza '+x.pieza:''}</td><td>${dinero(x.precio)}</td></tr>`).join('')}${c.desc?`<tr><td>Descuento</td><td>−${dinero(c.desc)}</td></tr>`:''}<tr><th>Total</th><th>${dinero(c.total)}</th></tr></table>${D?'':'<p>Documento de demostración con datos inventados.</p>'}`}

/* ---------- Radiografía ---------- */
function encuadra(){
  const m=$('mueve');if(!m)return;const caja=m.parentElement,w=caja.clientWidth,h=caja.clientHeight,R=Radiografia,z0=Math.min(w/R.W,h/R.H),z=z0*lamina.z,iw=R.W*z,ih=R.H*z;
  let x=w/2-lamina.x*iw,y=h/2-lamina.y*ih;x=iw>w?Math.min(0,Math.max(w-iw,x)):(w-iw)/2;y=ih>h?Math.min(0,Math.max(h-ih,y)):(h-ih)/2;
  lamina.x=(w/2-x)/iw;lamina.y=(h/2-y)/ih;m.style.width=R.W+'px';m.style.height=R.H+'px';m.style.transform=`translate(${x}px,${y}px) scale(${z})`;m.style.setProperty('--i',1/z);
  $('zoomx').textContent=lamina.z>1?'×'+lamina.z.toFixed(1):'';$('rx').style.filter=lamina.inv?'invert(1)':'';
  $('marcas').innerHTML=Object.keys(R.P).map(Number).filter(n=>lamina.num||n===lamina.pieza).map(n=>{const q=R.P[n];return `<span class="${n===lamina.pieza?'foco':''}" style="left:${q.x}px;top:${q.y+(q.sup?-1:1)*52}px">${n}</span>`}).join('');
}
function ponPlaca(){const i=$('rx');i.onerror=()=>di('No pude cargar la radiografía. Revisa el internet.');if(Radiografia.url)i.src=Radiografia.url;encuadra();
  const c=$('mueve').parentElement;c.onpointerdown=e=>{let x=e.clientX,y=e.clientY;c.setPointerCapture(e.pointerId);$('mueve').style.transition='none';c.onpointermove=m=>{const r=$('rx').getBoundingClientRect();lamina.x-=(m.clientX-x)/r.width;lamina.y-=(m.clientY-y)/r.height;x=m.clientX;y=m.clientY;encuadra()}};c.onpointerup=c.onpointercancel=()=>{c.onpointermove=null;if($('mueve'))$('mueve').style.transition=''}}

/* En celular el odontograma se recorre de lado: se coloca en la última pieza dictada */
let corrido=0;
function ponBoca(){const d=$('desliza'),m=d.querySelector('.muela.bor:last-of-type')||d.querySelector('.muela.bor');d.scrollLeft=corrido;if(m){const t=m.offsetLeft-d.clientWidth/2+m.offsetWidth/2;d.scrollTo({left:t,behavior:'smooth'});corrido=t}d.onscroll=()=>{corrido=d.scrollLeft}}

/* ---------- Pintar ---------- */
function alDia(){
  if(D){const L=(p,x)=>({pac:p.id,n:p.nombre,listo:listos.has(p.id+x.k),...x}),ya=Date.now(),mes=t=>{const a=new Date(t),b=new Date();return a.getMonth()===b.getMonth()&&a.getFullYear()===b.getFullYear()},h={sol:[],seg:[],conf:[],sal:[],acep:0,cob:0};
    for(const p of E.pac){const c=cuentas(p),q=c.l.length+(c.l.length===1?' tratamiento':' tratamientos');
      if(p.enviado&&!p.aceptado&&c.saldo>0)h.seg.push(L(p,{k:'seg',que:q,monto:c.saldo,dias:Math.floor((cero(ya)-cero(p.enviado))/864e5)}));
      if(p.aceptado&&c.saldo>0)h.sal.push(L(p,{k:'sal',que:'Saldo de '+q,monto:c.saldo}));
      if(p.aceptado&&mes(p.aceptado.f))h.acep+=p.aceptado.monto;for(const g of p.pagos)if(mes(g.f))h.cob+=g.monto}
    for(const c of E.citas)if(!c.confirmada&&c.t>ya&&c.t<suma(cero(ya),3)){const p=E.pac.find(p=>p.id===c.pac);if(p)h.conf.push(L(p,{k:'conf',que:`${c.que}, ${largo(c.t)} a las ${hm(minDe(c.t))}`,monto:0,cita:c.id}))}
    if(!D.puede('presupuesto.ver')){h.seg=[];h.sal=[];h.acep=0}if(!D.puede('agenda.ver'))h.conf=[];
    h.seg.sort((a,b)=>b.dias-a.dias);E.hoy=h;return}
  E.hoy.seg=E.hoy.seg.filter(x=>{if(!x.pac)return true;const c=cuentas(E.pac.find(p=>p.id===x.pac));x.monto=c.saldo;x.que=c.l.length+(c.l.length>1?' tratamientos':' tratamiento');return c.saldo>0})}
function pinta(){
  if(!deja(vista))vista='hoy';if(D&&!yo().id&&(vista==='inicio'||DELPAC.some(x=>x[0]===raiz(vista))))vista='pacientes';alDia();
  const p=yo(),e=$('escena');e.dataset.v=vista;e.innerHTML=V[vista]();if(vista==='radiografia'&&$('rx'))ponPlaca();if(vista==='odontograma')ponBoca();if(D){D.monta(vista,e);D.montaInicio(vista,e)}
  if(!quieto&&e.dataset.ant!==vista&&e.animate)e.animate([{opacity:.3},{opacity:1}],{duration:260});e.dataset.ant=vista;
  $('nav').innerHTML=(()=>{const v=vista==='whatsapp'?(msj.pdf?'presupuesto':'hoy'):raiz(vista),sub=DELPAC.some(x=>x[0]===v),b=([k,t],on)=>`<button type="button" data-ver="${k}"${on?' aria-current="'+(on===2?'true':'page')+'"':''}>${t}</button>`;
    
    if(D){const enPac=yo().id&&DELPAC.some(x=>x[0]===v);return '<div class="tres">'+VISTAS.map(x=>b(x,x[0]===v?1:x[0]==='pacientes'&&enPac?2:0)).join('')+'</div>'+(enPac?`<div class="sub" role="group" aria-label="${esc(yo().nombre)}">${DELPAC.map(x=>b([x[2],x[1]],x[0]===v?1:0)).join('')}</div>`:'')}
    return VISTAS.map(x=>b(x,x[0]===v?1:x[0]===CASA&&(sub||v==='inicio')?2:0)+(x[0]===CASA&&(sub||v==='inicio')?`<span class="sub">${(D?[['inicio',esc(pila(yo().nombre))],...DELPAC]:DELPAC).map(y=>b(y,y[0]===v?1:0)).join('')}</span>`:'')).join('')})();
  const ac=$('nav').querySelector('[aria-current=page]');if(ac)$('nav').scrollLeft=ac.offsetLeft-$('nav').offsetLeft-($('nav').clientWidth-ac.offsetWidth)/2;
  const s=vista==='sala';$('app').classList.toggle('publica',s);
  $('actual').innerHTML=`<h2>En atención</h2><strong>${esc(p.nombre)}</strong><span>${anios(p)}</span>${p.alergia?`<p class="alergia">Alergia: ${esc(p.alergia)}</p>`:''}`;
  $('siguen').innerHTML=E.citas.filter(c=>cero(c.t)===cero(Date.now())&&c.t>Date.now()).sort((a,b)=>a.t-b.t).slice(0,5).map(c=>`<li><b>${hm(minDe(c.t))}</b> ${esc(c.quien)}</li>`).join('')||'<li>Sin más citas hoy</li>';
  mic.dataset.fase=pend?'confirma':D&&D.guardando?'guarda':'';
  $('confirma').hidden=!pend;$('app').classList.toggle('conpend',!!pend);if(pend)$('confirmaTexto').textContent=pend.texto;
  $('oido').textContent=oido?'“'+oido+'”':'';$('respuesta').textContent=resp||'Toca el micrófono y dime qué necesitas.';
  avisa();
}
let voz=null,ultimoEstado='',enviando=false;
function avisa(){
  if(!sala)return;const e={paciente:vista==='sala'?'Sala de espera':['hoy','pacientes','clinica','gestion','mas'].includes(vista)?'':yo().nombre,respuesta:resp||'Toca el micrófono y habla.',pendiente:!!pend,opciones:!opc?[]:opc.p?opc.p.map(D.etiqueta):opc.l.map(t=>largo(t)+', '+hm(minDe(t))),enlace:vista==='whatsapp'?enlace:'',ideas:sugiere().slice(0,5)},j=JSON.stringify(e);
  if(j===ultimoEstado||enviando)return;ultimoEstado=j;enviando=true; // de uno en uno: si salen dos, el viejo puede llegar al final
  api('',{a:'estado',sala,e}).then(()=>{enviando=false;avisa()},()=>{enviando=false;ultimoEstado=''});
}
let espera=null;
function di(t,ver){if(D&&D.guardando){espera=[t,ver];resp='Guardando…';$('respuesta').textContent=resp;return}
  resp=ver||t;$('respuesta').textContent=resp;}

/* ---------- Acciones ---------- */
const pide=(texto,hacer,x)=>{pend={texto,hacer,...x};di(texto)};
const nombres=l=>l.map(h=>`${HALL[h.tipo].toLowerCase()} en la ${h.pieza}${h.caras.length?' '+h.caras.join(' y '):''}`).join(', ');
function agenda(t,que){const vieja=miCita(),a=cabe(t,vieja&&vieja.id)||{};irA(t);opc=null;
  pide(`${vieja?'Cambio la cita de '+yo().nombre+' al':'Agendo a '+yo().nombre+' el'} ${largo(t)} a las ${hm(minDe(t))}${D?D.donde(a):''}. ¿Confirmas?`,()=>{const p=yo(),id=uid();if(D&&vieja){Object.assign(E.citas.find(c=>c.id===vieja.id),{t,...a,confirmada:false,llamada:false});nueva=vieja.id;return `Listo. ${p.nombre.split(' ')[0]} tiene cita el ${largo(t)} a las ${hm(minDe(t))}.`}E.citas=E.citas.filter(c=>c!==vieja&&!(vieja&&c.id===vieja.id));E.citas.push({id,pac:p.id,quien:p.nombre.split(' ')[0]+(p.nombre.split(' ')[1]?' '+p.nombre.split(' ')[1][0]+'.':''),t,dur:DUR,que:que?que[0].toUpperCase()+que.slice(1).replace('cion','ción').replace('sion','sión'):'Seguimiento',...(D?{...a,confirmada:false,llamada:false,estado:''}:{})});nueva=id;return `Listo. ${p.nombre.split(' ')[0]} tiene cita el ${largo(t)} a las ${hm(minDe(t))}.`})}
/* Con datos reales, solo se mueve la imagen si el paciente tiene una */
function sinPlaca(){if(!D||(deja('radiografia')&&yo().id&&D.hayPlaca(yo())))return false;H.ver({vista:'radiografia'});return true}
/* Marca hallazgos. Si ese tratamiento ya se hizo antes en la pieza, abre uno nuevo en vez de borrar el anterior. */
function marca(p,l){for(const h of l){const a=p.boca[h.pieza]||[],i=a.filter(x=>x.tipo===h.tipo),v=i.find(x=>!CON[x.tipo]||plan(p,clave(x,h.pieza)).s!=='hecho'),vez=v?v.vez||1:Math.max(0,...i.map(x=>x.vez||1))+1;
  p.boca[h.pieza]=[...a.filter(x=>x!==v),{tipo:h.tipo,caras:h.caras,...(vez>1?{vez}:{})}]}}
/* Clave para agregar otra limpieza cuando la anterior ya se hizo; null si hay una pendiente */
function otra(p,c){const l=p.extras.filter(k=>k.split('.')[0]===c);if(l.some(k=>plan(p,k).s!=='hecho'))return null;const n=Math.max(0,...l.map(k=>+k.split('.')[1]||1))+1;return n>9?null:n>1?c+'.'+n:c}
function avanza(o,sirve,f,ya){vista='plan';const l=partidas(yo()).filter(x=>(!o.concepto||x.con===o.concepto)&&(!o.pieza||x.pieza===o.pieza));if(!l.length)return di('Ese tratamiento no está en el plan. Primero márcalo en el odontograma.');const q=l.filter(sirve);if(!q.length)return di(ya);
  if(q.length>1&&!o.pieza)return di(`¿De qué pieza? Hay en la ${q.map(x=>x.pieza).join(', ')}.`);const r=f(q.map(x=>x.nombre.toLowerCase()+(x.pieza?' de la '+x.pieza:'')).join(' y '));pide(r.texto,()=>{q.forEach(x=>ponPlan(yo(),x.k,r.pon));return r.fin})}
const H={
  corregir(o){const l=pend.lista.slice(),u={...l.pop()};if(o.pieza)u.pieza=o.pieza;if(o.concepto)u.tipo=o.concepto;if(o.caras.length)u.caras=o.caras;if(!['caries','resina'].includes(u.tipo))u.caras=[];pend=null;H.hallazgos({lista:[...l,u]})},
  ordenes(o){const u=ordenes[ordenes.length-1];if(o.ultima)return di(u?`${u.t?'Pediste “'+u.t+'”. ':''}${u.r}`:'Todavía no has pedido nada.');vista='ordenes';di('Estas son tus órdenes.')},
  noVigila(){if(voz)voz.vigila(false);di('Listo. Toca el micrófono cuando me necesites.')},gestos(o){const no=D&&o.on&&D.apagada('gestos');if(no)return di(no);manos(o.on)},
  imagen(o){if(sinPlaca())return;if(!D||!D.otraPlaca(o.dir))return di('No hay otra imagen.');vista='radiografia';lamina={...lamina,z:1,x:.5,y:.5,pieza:null};di('Listo.')},
  nada(){di('No te escuché. Inténtalo otra vez.')},nose(){const q=Cerebro.propone(oido);if(q)return pide(`Escuché “${oido.slice(0,80)}”. ¿Quieres “${q}”?`,null,{orden:q});di(`Escuché “${oido.slice(0,80)}”, pero no lo entendí. Dilo de otra forma o di “ayuda”.`)},
  varias(o){hechas='';luego=o.lista.slice(1);ejecuta(o.lista[0],oido)},
  cualOpcion(){di(opc&&opc.p?'¿Cuál? Di el número.':'¿Cuál? Di el número o la hora.')},
  faltaQue(o){falta={pieza:o.pieza};di(`¿Qué tiene la ${o.pieza}? Di, por ejemplo, “caries” o “corona”.`)},faltaPago(){falta={pago:true};di('¿De cuánto es el pago?')},fin(){di('Aquí estoy.')},
  si(){const f=pend;pend=null;let r;if(f.orden)return ejecuta(entender(f.orden,contexto()),f.orden);if(f.directo)r=f.hacer();else cambia(()=>{r=f.hacer()});di(r||'Guardado.')},
  cual(o){const l=E.pac.filter(p=>o.nombres.includes(p.nombre));opc={p:l.slice(0,6).map(p=>p.id)};vista='pacientes';di(`Hay ${l.length} pacientes que coinciden. Di el número o toca su nombre.`)},
  cualHoy(o){di(`Hay más de uno: ${o.nombres.slice(0,4).join(', ')}. Di nombre y apellido, o abre su ficha.`)},
  no(){const f=pend,k=luego.length;pend=null;opc=null;luego=[];di(f&&f.orden?'Va. Dímelo de otra forma.':'Cancelado. No guardé nada.'+(k?' Tampoco hice lo que seguía.':''))},
  deshacer(){regresa(hist,futuro,'Deshice')},rehacer(){regresa(futuro,hist,'Rehíce')},
  sinSoporte(o){di(`Todavía no sé registrar ${o.que}. No guardé nada.`)},
  pdf(){vista='presupuesto';if(!partidas(yo()).length)return di('Primero arma el presupuesto.');if(D){D.emitir();return di('Revisa el presupuesto y toca Emitir.')}papel();di('Aquí está el presupuesto. Elige guardar como PDF.');setTimeout(()=>print(),400)},
  ver(o){if(D){if(o.vista==='inicio')o.vista=!yo().id?'hoy':deja('ficha')?'ficha':'inicio';if(o.vista==='clinica'&&!o.pes)o.vista='mas';const no=o.vista==='gestion'&&D.apagada(o.pes);if(no)return di(no)}if(!deja(o.vista))return di('Tu cuenta no tiene permiso para ver eso.');if(D&&!yo().id&&(o.vista==='inicio'||DELPAC.some(x=>x[0]===raiz(o.vista)))){vista='pacientes';return di('Primero abre un paciente.')}
    vista=o.vista;opc=null;if(D){D.nuevo=!!o.nuevo;if(o.pes)(vista==='gestion'?D.ges:vista==='clinica'?D.cli:D.pes)(o.pes);if(vista==='mensajes')D.pl=o.pl||''}if(o.leche!==undefined)leche=o.leche;if(vista==='agenda')irA(o.fecha||suma(Date.now(),(o.semana?7:0)+(!D&&new Date().getDay()===0?1:0)),o.modo||(o.fecha?'dia':o.semana?'semana':''));
    const c=cuentas(yo());di({hoy:D&&!(D.yo.rol==='gerente'&&D.puede('presupuesto.ver'))?'Esto es lo de hoy.':`Hay ${dinero(riesgo())} ${D?'sin resolver':'en riesgo'}. Van ${dinero(rec())} ${D?'aceptados este mes':'recuperados'}.`,mas:'Aquí está todo lo demás.',inicio:'¿Qué sigue?',ficha:'Ficha de '+yo().nombre+(yo().alergia?'. Alergia a '+yo().alergia.toLowerCase():'')+'.',plan:c.l.length?'Este es el plan por etapas.':'Todavía no hay tratamientos.',encias:'Revisión de encías. Di, por ejemplo, “36 vestibular 3 2 4”.',boca:'Así ha cambiado su boca.',expediente:'Expediente de '+yo().nombre+'.',radiografia:!D?'Aquí está la panorámica.':D.hayPlaca(yo())?'Aquí están sus imágenes.':'Este paciente todavía no tiene radiografías.',odontograma:'Odontograma listo. Dime la pieza y lo que ves.',presupuesto:c.l.length?`El total es de ${dinero(c.total)}.`:'Todavía no hay tratamientos para presupuestar.',agenda:o.fecha?`Agenda del ${largo(o.fecha)}.`:'Esta es la agenda.',cuenta:c.saldo<0?`Tiene ${dinero(-c.saldo)} a favor.`:`Falta por pagar ${dinero(c.saldo)}.`,sala:'Sala de espera en pantalla.',mensajes:'Elige o escribe el mensaje. No se envía solo.',pacientes:o.nuevo?'Escribe los datos del paciente nuevo.':'Di el nombre del paciente o búscalo.',clinica:'Aquí administras tu clínica.',gestion:{whatsapp:'Este es tu asistente de WhatsApp.',interesados:'Estos son los interesados.',tareas:'Estas son las tareas.',caja:'Esta es la caja.',inventario:'Este es el inventario.',laboratorio:'Estos son los trabajos de laboratorio.',reportes:'Estos son los reportes.',tendencias:'Así han ido los últimos 12 meses.'}[o.pes]||'Gestión de la clínica.',ayuda:'Puedes decirme cualquiera de estas frases.'}[vista])},
  zoom(o){if(D&&!o.pieza&&sinPlaca())return;if(D&&o.pieza){if(vista==='radiografia')return di('En las radiografías de tus pacientes todavía no ubico cada pieza. Di “acerca más” o muévela con el dedo.');if(!deja('odontograma')||!yo().id)return H.ver({vista:'odontograma'});vista='odontograma';leche=o.pieza>50;const h=yo().boca[o.pieza]||[];return di(`Pieza ${o.pieza}: ${h.length?h.map(x=>rotulo(yo(),o.pieza,x).toLowerCase()).join(', '):'sin marcas'}.`)}
    if(o.pieza&&!Radiografia.P[o.pieza]){vista='odontograma';leche=o.pieza>50;return di(`La pieza ${o.pieza} no sale en esta radiografía.`)}
    const ya=vista==='radiografia';vista='radiografia';if(o.modo==='todo'){lamina={...lamina,z:1,x:.5,y:.5,pieza:null};return di('Radiografía completa.')}
    if(o.pieza){const q=Radiografia.P[o.pieza];Object.assign(lamina,{z:2.6,x:q.x/Radiografia.W,y:(q.y+(q.sup?-125:125))/Radiografia.H,pieza:o.pieza});return di(`Pieza ${o.pieza}.`)}
    if(!ya)lamina.z=1;lamina.z=Math.min(5,lamina.z*1.5);di('Más cerca.')},
  mover(o){if(sinPlaca())return;lamina.z=Math.max(lamina.z,1.6);const d=.28/lamina.z;lamina.x+=o.dir==='derecha'?d:o.dir==='izquierda'?-d:0;lamina.y+=o.dir==='abajo'?d:o.dir==='arriba'?-d:0;lamina.pieza=null;di('Listo.')},
  numeros(){if(D)return di('En las radiografías de tus pacientes todavía no numero las piezas.');vista='radiografia';lamina.num=!lamina.num;di(lamina.num?'Piezas numeradas.':'Quité los números.')},
  invertir(){if(sinPlaca())return;vista='radiografia';lamina.inv=!lamina.inv;di('Imagen invertida.')},
  hallazgos(o){vista='odontograma';const l=[...(pend&&pend.lista||[])];reciente={id:yo().id,pieza:o.lista[o.lista.length-1].pieza};for(const h of o.lista){const i=l.findIndex(x=>x.pieza===h.pieza&&x.tipo===h.tipo);if(i>=0)l[i]=h;else l.push(h)}
    leche=l[l.length-1].pieza>50;const boca={};for(const h of l)(boca[h.pieza]=boca[h.pieza]||[]).push(h);
    const s=(o.sobra||[])[0],q={2:12,3:13}[s];pide(`Marqué ${nombres(l)}.${s!==undefined?` También oí “${s}”, que no es una pieza${q?`; si era la ${q}, di “y la ${q}”`:''}.`:''} ¿Confirmas?`,()=>{marca(yo(),l);return l.some(h=>CON[h.tipo])?'Guardado en el odontograma y agregado al presupuesto.':'Guardado en el odontograma.'},{lista:l,boca})},
  negado(){di('Entendí que no lo tiene, así que no marqué nada.')},
  faltaPieza(o){falta={concepto:o.concepto};di(`¿En qué pieza? Di, por ejemplo, “${o.concepto==='caries'?'caries':o.concepto} en la 36”.`)},faltaDescuento(){falta={descuento:true};di('¿De cuánto? Di, por ejemplo, “descuento del 10%”.')},
  borrarPieza(o){vista='odontograma';leche=o.piezas[0]>50;const l=o.piezas.filter(n=>yo().boca[n]);if(!l.length)return di('Esa pieza no tiene marcas.');pide(`¿Borro las marcas de la ${l.join(' y la ')}?${l.some(n=>yo().boca[n].some(h=>plan(yo(),clave(h,n)).s))?' Incluye tratamientos empezados o hechos.':''}`,()=>{l.forEach(n=>{yo().boca[n].forEach(h=>quitaPlan(yo(),clave(h,n)));delete yo().boca[n]});return 'Marcas borradas.'})},
  agregar(o){vista='presupuesto';const k=otra(yo(),o.concepto);if(!k)return di('Ya está en el presupuesto.');cambia(()=>yo().extras.push(k));di(`Agregué ${CON[o.concepto][0].toLowerCase()}. Total ${dinero(cuentas(yo()).total)}.`)},
  quitar(o){vista='presupuesto';const p=yo();const ex=p.extras.filter(k=>k.split('.')[0]===o.concepto),q1=ex.find(k=>plan(p,k).s!=='hecho');if(ex.length&&!q1)return di('Ese tratamiento ya está hecho, así que no lo quité.');if(q1){cambia(()=>{yo().extras=yo().extras.filter(x=>x!==q1);quitaPlan(yo(),q1)});return di(`Lo quité. Total ${dinero(cuentas(yo()).total)}.`)}
    const l=partidas(p).filter(x=>x.con===o.concepto&&x.s!=='hecho'&&(!o.pieza||x.pieza===o.pieza));if(!l.length)return di('Eso no está pendiente en el presupuesto.');
    pide(`¿Quito ${CON[o.concepto][0].toLowerCase()} de la ${l.map(x=>x.pieza).join(' y la ')}? También se borra del odontograma.`,()=>{const q=yo();for(const x of l){q.boca[x.pieza]=q.boca[x.pieza].filter(h=>clave(h,x.pieza)!==x.k);quitaPlan(q,x.k);if(!q.boca[x.pieza].length)delete q.boca[x.pieza]}return 'Quitado.'})},
  precio(o){vista='presupuesto';let l=partidas(yo()).filter(x=>x.con===o.concepto&&(!o.pieza||x.pieza===o.pieza));if(l.some(x=>x.s!=='hecho'))l=l.filter(x=>x.s!=='hecho');
    if(!l.length){if(['limpieza','blanqueamiento','guarda'].includes(o.concepto)){const k=otra(yo(),o.concepto)||o.concepto;cambia(()=>{yo().extras.push(k);yo().precios[k]=o.monto});return di(`Agregué ${CON[o.concepto][0].toLowerCase()} en ${dinero(o.monto)}.`)}return di('Eso no está en el presupuesto. Primero márcalo en el odontograma.')}
    cambia(()=>l.forEach(x=>{yo().precios[x.k]=o.monto}));di(`${CON[o.concepto][0]}${l.length>1?', '+l.length+' piezas,':''} en ${dinero(o.monto)}. Total ${dinero(cuentas(yo()).total)}.`)},
  etapa(o){avanza(o,x=>x.e!==o.etapa,x=>({texto:`¿Pongo ${x} en la etapa ${o.etapa}?`,pon:{e:o.etapa},fin:`Listo. Quedó en la etapa ${o.etapa}.`}),'Ya está en esa etapa.')},
  avance(o){avanza(o,x=>x.s!==o.estado&&(o.estado==='hecho'||x.s!=='hecho'),x=>({texto:o.estado==='hecho'?`¿Marco como hecho: ${x}?`:`¿Marco en proceso: ${x}?`,pon:{s:o.estado},fin:o.estado==='hecho'?'Marcado como hecho.':'Marcado en proceso.'}),o.estado==='hecho'?'Ya está marcado como hecho.':'Ya está en proceso o hecho.')},
  encia(o){vista='encias';D.encia(o)},faltaEncia(){di('Di la pieza, el lado y tres medidas. Por ejemplo, “36 vestibular 3 2 4”.')},guardarEncias(){vista='encias';D.guardaEncias()},
  descuento(o){vista='presupuesto';if(!partidas(yo()).length)return di('Todavía no hay nada que descontar.');cambia(()=>{yo().desc={pct:o.pct||0,monto:o.monto||0}});di(`${o.pct||o.monto?'Descuento aplicado':'Quité el descuento'}. Total ${dinero(cuentas(yo()).total)}.`)},
  whatsapp(){if(!partidas(yo()).length){vista='presupuesto';return di('Primero arma el presupuesto.')}vista='presupuesto';pide(`¿Preparo el presupuesto de ${yo().nombre} por ${dinero(cuentas(yo()).total)} para WhatsApp?`,()=>{const p=yo(),c=cuentas(p);if(D)p.enviado=Date.now();msj={id:p.id,n:p.nombre,texto:mensaje(p),pdf:true,tipo:'presupuesto'};enlace=wa(pacDe(msj))+encodeURIComponent(msj.texto);papel();vista='whatsapp';if(D)D.anotaMensaje(msj);
      if(D)return 'Está listo. Ábrelo en WhatsApp para enviarlo. Queda en seguimiento.';E.hoy.seg=E.hoy.seg.filter(x=>x.n!==p.nombre);if(c.saldo>0)E.hoy.seg.unshift({pac:p.id,n:p.nombre,que:c.l.length+(c.l.length>1?' tratamientos':' tratamiento'),monto:c.saldo,dias:0});
      return 'Está listo. Ábrelo en WhatsApp para enviarlo. Lo dejé en seguimiento.'})},
  seguir(o){vista='hoy';const i=E.hoy[o.lista].find(x=>x.n===o.nombre),q=pila(i.n);pide(`¿Preparo el mensaje de WhatsApp para ${i.n}?`,()=>{const y=E.hoy[o.lista].find(x=>x.n===o.nombre);y.listo=true;listos.add(y.pac+o.lista);
      const t={seg:`Hola ${q}, ¿cómo estás? Quedó pendiente tu tratamiento: ${i.que.toLowerCase()}, por ${dinero(i.monto)}. ¿Te quedó alguna duda? Con gusto te la resolvemos.`,conf:`Hola ${q}, te esperamos para tu cita. ${i.que}. ¿Nos confirmas que vienes?`,sal:`Hola ${q}, te recordamos que queda un saldo de ${dinero(i.monto)}. ¿Cómo prefieres cubrirlo?`}[o.lista];
      msj={id:i.pac,n:i.n,texto:t+(D?'\n\n'+D.clinica:'\n\nMensaje de demostración con datos inventados.'),tipo:{seg:'seguimiento',conf:'cita',sal:'saldo'}[o.lista]};if(D)D.anotaMensaje(msj);enlace=wa(pacDe(msj))+encodeURIComponent(msj.texto);vista='whatsapp';return 'El mensaje está listo. Revísalo antes de enviarlo.'})},
  resuelto(o){vista='hoy';const i=E.hoy[o.lista].find(x=>x.n===o.nombre),m=o.lista==='sal'&&o.monto?Math.min(o.monto,i.monto):i.monto;
    pide({seg:`¿Marco que ${i.n} aceptó su presupuesto de ${dinero(m)}?`,conf:`¿Marco que ${i.n} confirmó su cita?`,sal:`¿Registro que ${i.n} pagó ${dinero(m)}${D?' en efectivo':''}?`}[o.lista],()=>{const l=E.hoy[o.lista],y=l.find(x=>x.n===o.nombre);if(D){const p=E.pac.find(p=>p.id===i.pac);if(o.lista==='seg'){p.aceptado={f:Date.now(),monto:cuentas(p).total};return `Listo. ${p.nombre} aceptó su presupuesto.`}if(o.lista==='conf'){E.citas.find(c=>c.id===i.cita).confirmada=true;return `${p.nombre} confirmó su cita.`}p.pagos.push({id:uid(),monto:m,metodo:'Efectivo',f:Date.now(),doc:D.cobraPor(p)});return `Pago registrado. Falta por pagar ${dinero(cuentas(p).saldo)}.`}
      if(m<y.monto)y.monto-=m;else E.hoy[o.lista]=l.filter(x=>x!==y);
      if(o.lista==='conf')return `${pila(i.n)} confirmó su cita.`;E.hoy[o.lista==='sal'?'cob':'acep']+=m;return `Listo. Van ${dinero(rec())} ${D?'aceptados':'recuperados'} este mes.`})},
  solicitud(o){vista='hoy';const i=E.hoy.sol.find(x=>x.n===o.nombre),hoy=cero(Date.now());let t=null;
    if(o.fecha!==null&&o.min!==null&&libre(enDia(o.fecha,Math.round(o.min/15)*15)))t=enDia(o.fecha,Math.round(o.min/15)*15);
    const pedida=o.min!==null,ex=t!==null;if(!ex)t=huecos(Math.max(o.fecha||0,suma(hoy,o.fecha===hoy?0:1)),o.min===null?660:o.min,1)[0];if(!t)return di('No encontré horarios libres en los próximos 30 días.');
    pide(`${pedida&&!ex?'Esa hora no está libre. ':''}¿Agendo a ${i.n} para ${i.que.toLowerCase()} el ${largo(t)} a las ${hm(minDe(t))}?`,()=>{E.hoy.sol=E.hoy.sol.filter(x=>x.n!==o.nombre);const id=uid(),p=i.n.split(' ');E.citas.push({id,pac:0,quien:p[0]+' '+p[1][0]+'.',t,dur:DUR,que:i.que});nueva=id;irA(t);return `Listo. ${p[0]} tiene cita el ${largo(t)} a las ${hm(minDe(t))}.`})},
  agendar(o){vista='agenda';const saltar=(miCita()||{}).id,hoy=cero(Date.now()),ofrece=(t,l)=>{if(!l.length)return di('No encontré horarios libres en los próximos 30 días.');opc={l,que:o.que};ofrecida={id:yo().id,f:o.fecha,a:Date.now()};irA(l[0]);di(t+' '+l.map((x,i)=>`${i+1}, ${largo(x)} a las ${hm(minDe(x))}`).join('. ')+'. Di el número.',t+' Elige un horario:')};
    if(o.fecha!==null&&o.fecha>suma(hoy,366))return di('Solo puedo agendar dentro del próximo año.');
    if(o.min===null)return ofrece('Tengo estos horarios.',huecos(o.fecha||suma(hoy,1),null,3,saltar));
    let f=o.fecha;if(f===null&&ofrecida&&ofrecida.id===yo().id&&Date.now()-ofrecida.a<12e4)f=ofrecida.f;if(f===null)f=enDia(hoy,o.min)>Date.now()?hoy:suma(hoy,1);const min=Math.round(o.min/15)*15,t=enDia(f,min),a=abre(f);
    if(libre(t,saltar))return agenda(t,o.que);
    ofrece(t<=Date.now()?'Esa hora ya pasó.':!a?`El ${DIA[new Date(f).getDay()]} no abrimos.`:min<a[0]||min+DUR>a[1]?`Ese día atendemos de ${hm(a[0])} a ${hm(a[1])}.`:`El ${largo(f)} a las ${hm(min)} está ocupado.`,huecos(Math.max(f,hoy),min,3,saltar))},
  opcion(o){if(opc&&opc.p){const id=opc.p[o.n-1];if(!id)return di('Esa opción no está.');opc=null;return abrePac(E.pac.findIndex(p=>p.id===id))}if(!opc||!opc.l[o.n-1])return di('Esa opción no está. Di uno de los números en pantalla.');agenda(opc.l[o.n-1],opc.que)},
  cancelarCita(){vista='agenda';const c=miCita();if(!c)return di(`${yo().nombre} no tiene una cita próxima.`);irA(c.t);pide(`¿Cancelo la cita de ${yo().nombre} del ${largo(c.t)} a las ${hm(minDe(c.t))}?`,()=>{E.citas=E.citas.filter(x=>x.id!==c.id);return 'Cita cancelada.'})},
  devolver(o){vista='cuenta';const c=cuentas(yo());if(o.monto>c.pag)return di(`No se puede devolver más de lo que ha pagado: ${dinero(c.pag)}.`);pide(`¿Registro una devolución de ${dinero(o.monto)}, ${o.metodo.toLowerCase()}, a ${yo().nombre}?`,()=>{yo().pagos.push({id:uid(),monto:-o.monto,metodo:o.metodo,f:Date.now(),tipo:'devolucion',doc:D.cobraPor(yo())});return `Devolución registrada. Ahora ha pagado ${dinero(cuentas(yo()).pag)}.`})},
  pago(o){vista='cuenta';const rep=yo().pagos.some(x=>x.monto===o.monto&&Date.now()-x.f<6e5);pide(rep?`Ya registraste un pago de ${dinero(o.monto)} hace unos minutos. ¿Registro otro igual, ${o.metodo.toLowerCase()}?`:`¿Registro un pago de ${dinero(o.monto)}, ${o.metodo.toLowerCase()}, de ${yo().nombre}?`,()=>{yo().pagos.push({id:uid(),monto:o.monto,metodo:o.metodo,f:Date.now(),...(D?{doc:D.cobraPor(yo())}:{})});const s=cuentas(yo()).saldo;return s<0?`Pago registrado. Quedan ${dinero(-s)} a favor.`:`Pago registrado. Falta por pagar ${dinero(s)}.`})},
  nota(o){vista='ficha';const t=o.texto[0].toUpperCase()+o.texto.slice(1);pide(`Nota: “${t}”. ¿La guardo?`,()=>{yo().notas.push({id:uid(),f:Date.now(),t});return 'Nota guardada.'})},
  paciente(o){if(!D)return abrePac(o.siguiente?(E.act+1)%E.pac.length:E.pac.findIndex(p=>p.nombre===o.nombre));
    if(o.siguiente){const l=E.citas.filter(c=>cero(c.t)===cero(Date.now())).sort((a,b)=>a.t-b.t),k=l.findIndex(c=>c.pac===yo().id),c=k>=0?l[k+1]:l.find(c=>c.t+c.dur*6e4>Date.now());return c?abrePac(E.pac.findIndex(p=>p.id===c.pac)):di('No hay más pacientes en la agenda de hoy.')}
    const l=E.pac.filter(p=>p.nombre===o.nombre);if(l.length>1)return H.cual({nombres:[o.nombre]});abrePac(E.pac.indexOf(l[0]))},
  llamar(){vista='sala';if(D){const c=fila()[0];if(!c)return di('Ya no hay más turnos en espera.');cambia(()=>{E.citas.find(x=>x.id===c.id).llamada=true;E.turno=c.id});return di(`Turno ${D.codigo(c).replace('-',' ')}, pasa a ${D.consultorios[c.con-1]||'consulta'}.`)}
    if(turno>=E.pac.length-1)return di('Ya no hay más turnos en espera.');turno++;di(`Turno ${E.pac[turno].codigo.replace('-',' ')}, pasa al consultorio 1.`)}
};
function abrePac(i){E.act=i;falta=reciente=ofrecida=null;leche=null;if(D)D.cierra();if(!D)turno=Math.max(turno,i);vista=deja('ficha')?'ficha':'inicio';opc=null;lamina={z:1,x:.5,y:.5,pieza:null,num:false,inv:false};enlace='';di(`Paciente: ${yo().nombre}.${yo().alergia?' Atención, alergia a '+yo().alergia.toLowerCase()+'.':''}`)}
/* Qué permiso pide cada orden y cuáles necesitan un paciente abierto */
const DEL_PAC={hallazgos:'clinico.editar',borrarPieza:'clinico.editar',nota:'clinico.editar',etapa:'clinico.editar',avance:'clinico.editar',encia:'clinico.editar',guardarEncias:'clinico.editar',agregar:'presupuesto.editar',quitar:'presupuesto.editar',precio:'presupuesto.editar',descuento:'presupuesto.editar',whatsapp:'presupuesto.ver',pdf:'presupuesto.ver',pago:'pagos.registrar',devolver:'pagos.anular',agendar:'agenda.editar',cancelarCita:'agenda.editar'};
/* Con algo por confirmar solo se puede consultar, sumar hallazgos o responder */
const LIBRES=['corregir','ordenes','gestos','noVigila','imagen','si','no','ver','zoom','mover','numeros','invertir','hallazgos','negado','nada','nose','faltaPieza','faltaDescuento'];
/* La conversación: qué acaba de preguntar, de qué pieza se hablaba, qué fecha se ofreció y qué órdenes esperan turno */
let falta=null,reciente=null,ofrecida=null,luego=[],hechas='';
const contexto=()=>({vista,real:!!D,pieza:D&&vista==='encias'?D.piezaEncia():null,pendiente:!!pend,lista:!!(pend&&pend.lista),ultimo:pend&&pend.lista?pend.lista[pend.lista.length-1].tipo:null,opciones:!!opc,horas:opc&&opc.l?opc.l.map(minDe):null,falta:falta,reciente:reciente&&reciente.id===yo().id?reciente.pieza:null,pacientes:E.pac.map(p=>p.nombre),hoy:Object.fromEntries(['sol','seg','conf','sal'].map(k=>[k,E.hoy[k].map(x=>x.n)]))});
/* Le dice al micrófono si la frase ya se entiende, para contestar rápido o esperar el resto.
   Si está atendiendo una respuesta sin que la llamen, solo cuenta lo que responde a su pregunta: lo demás es plática. */
let repite=false;
function valora(t,sigue){const o=entender(t,contexto()),k=o.tipo;if(k==='nose'||k==='nada')return{v:0};if(k.startsWith('falta'))return{v:sigue&&!repite?0:1};
  if(sigue&&!repite&&!(pend?['si','no','corregir',...(pend.lista?['hallazgos']:[])]:falta?['hallazgos','descuento','pago']:opc?['opcion','cualOpcion','agendar']:['fin']).includes(k)&&!Cerebro.dirigida(t,o))return{v:0};return{v:2,ms:k==='nota'?2500:k==='hallazgos'||k==='varias'?1100:0}}
/* Una orden hablada. Devuelve true si conviene seguir escuchando: preguntó algo o no entendió. */
const ocupada=()=>!!document.querySelector('dialog[open]:not(#dOpc)');let atenta=0;
function hablada(t){if(ocupada())return false;const antes=repite,fin=entender(t,contexto()).tipo;orden(t);repite=!pend&&!opc&&!antes&&/^(Escuché “|¿(?!Qué (necesitas|sigue)))/.test(resp);const si=!!(pend||opc||repite||falta||voz.vigilando&&!['fin','noVigila'].includes(fin)); // con “NUVIA” encendida la conversación sigue abierta unos segundos
  clearTimeout(atenta);document.body.classList.toggle('atenta',si&&voz.vigilando);if(si)atenta=setTimeout(()=>{document.body.classList.remove('atenta');repite=false;falta=null;vigia()},20200);vigia();return si}
const cola=[];
function orden(t){
  if(D&&D.guardando){cola.push(t);return}
  oido=t;const o=entender(t,contexto());falta=null;if(pend&&pend.orden&&!['si','no','nada'].includes(o.tipo))pend=null;
  ejecuta(o,t);if(o.tipo!=='ordenes')apunta(t,espera?espera[1]||espera[0]:resp);sigueLuego();pinta();
}
/* Varias órdenes en una frase van en fila: si una pide confirmar, las demás esperan al sí */
function sigueLuego(){while(luego.length&&!pend&&!opc&&!falta&&!(D&&D.guardando)){const o=luego.shift(),a=resp;oido='';ejecuta(o,'');if(!pend&&a&&a!==resp&&resp.length+a.length<140){resp=a+' '+resp;$('respuesta').textContent=resp}}}
function ejecuta(o,t){
  if(pend&&(!LIBRES.includes(o.tipo)||(o.tipo==='hallazgos'&&!pend.lista))){if(o.tipo==='fin')return di('Falta confirmar: '+pend.texto);luego.push(...(o.tipo==='varias'?o.lista:[o]));di('Eso va después. Primero: '+pend.texto)}
  else{if(!['opcion','cualOpcion','nada','nose','si','no'].includes(o.tipo))opc=null;
    const per=DEL_PAC[o.tipo],otros=per&&o.tipo!=='nota'?menciona(t,E.pac.map(p=>p.nombre)):[];
    if(per&&D&&!D.puede(per))di('Tu cuenta no tiene permiso para hacer eso.');
    else if(per&&otros.length&&!otros.includes(yo().nombre)&&yo().id)di(`Tienes abierto a ${yo().nombre} y nombraste a ${otros[0]}. Abre primero su ficha.`);
    else if(per&&!yo().id){vista='pacientes';di('Primero abre un paciente.')}
    else try{H[o.tipo](o)}catch(e){if(!e.aviso)throw e;pend=null;luego=[];di(e.aviso)}}
}

/* ---------- Conexión con el celular ---------- */
const PUENTE=D?'../asistente/api.php':'api.php';let dueno='';
const api=async(q,c)=>{const r=await fetch(PUENTE+q,c?{method:'POST',headers:{'Content-Type':'application/json','X-Clave':dueno},body:JSON.stringify(c)}:{cache:'no-store',headers:{'X-Clave':dueno}});if(!r.ok)throw Object.assign(new Error('red'),{c:r.status});return r.json()};
async function une(){
  try{const r=await api('',{a:'crear'});if(!/^[a-f0-9]{32}$/.test(r.sala))return;dueno=r.dueno;sala=r.sala}catch(e){return}
  if(!$('qr'))return; // ya se tocó Empezar
  remoto=false;const esta=sala;$('uneTexto').textContent=$('uneTexto').dataset.t=$('uneTexto').dataset.t||$('uneTexto').textContent;if($('suelta'))$('suelta').hidden=true;
  const u=new URL(D?'../asistente/control.html':'control.html',location.href);u.search='';u.hash='sala='+sala;const q=qrcode(0,'M');q.addData(u.href);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true});$('qr').dataset.url=u.href;$('une').hidden=false;ultimoEstado='';avisa();
  let de=0;(async function lee(){if(sala!==esta)return;try{const r=await api('?a=ordenes&sala='+sala+'&desde='+de);for(const x of r.o){de=x.i;if(x.t==='@hola'){remoto=true;if($('uneTexto'))$('uneTexto').textContent=D?'Celular conectado.':'Celular conectado. Toca Empezar en esta pantalla.';if($('suelta'))$('suelta').hidden=false}else{if($('entrada'))empieza();const l=x.t.split('\n').filter(Boolean);orden(l.find(t=>valora(t).v===2)||l[0])}}avisa()}catch(e){if(e.c===404){sala=null;remoto=false;return}}setTimeout(lee,remoto?600:1800)})();
}
function empieza(){$('entrada')?.remove();$('app').inert=false;di('¿Qué necesitas?');pinta()}

/* ---------- Eventos ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-di],[data-ver],#imprime');if(!b)return;if(b.id==='imprime'){if(D)D.emitir();else print();return}const v=b.dataset.ver;if(v){oido='';opc=null;H.ver({vista:v,fecha:null,...(b.dataset.pes?{pes:b.dataset.pes}:{}),...(b.dataset.leche?{leche:b.dataset.leche==='true'}:{})});pinta()}else orden(b.dataset.di)});
const oye=si=>{document.body.classList.toggle('oye',si);mic.setAttribute('aria-pressed',String(si))};
voz=Voz({valora,alParcial:t=>{$('oido').textContent=t},alEscuchar:hablada,alTerminar(){oye(false)},
  alEstado(e,sigue){mic.dataset.estado=e;if(['permiso','escuchando','procesando'].includes(e))oye(true);const t={permiso:'Abriendo el micrófono…',escuchando:'Te escucho…'}[e];if(t&&!sigue&&(e==='permiso'||!$('oido').textContent.trim()||/^“|…$/.test($('oido').textContent)))$('oido').textContent=t},
  alError:t=>{if(t){$('oido').textContent='';resp=t;$('respuesta').textContent=t}},
  alLlamar(){if(ocupada())return false;repite=false;if($('entrada'))empieza();document.querySelectorAll('dialog[open]').forEach(d=>d.id==='dOpc'&&d.close());oido='';$('oido').textContent='Te escucho…';$('respuesta').textContent='Dime.'},
  alLista(si,toca){document.body.classList.toggle('lista',si);document.body.classList.toggle('toca',!si&&!!toca);vigia()},
  alVigilar(si,m){if(si)setTimeout(afina,0);document.body.classList.toggle('vigila',si);const b=$('llama');if(b)b.checked=si;try{sessionStorage.setItem('nuvia-vigila',si?'1':'')}catch(e){}vigia();if(m){resp=m;$('respuesta').textContent=m}}});
/* El botón que dice si “NUVIA” está encendida. La primera vez abre Opciones, donde se explica a dónde va el audio. */
function vigia(){const b=$('vigia');if(!b)return;const si=!!(voz&&voz.vigilando),li=document.body.classList.contains('lista');b.setAttribute('aria-pressed',String(si));b.lastElementChild.textContent=!si?'Activar “NUVIA”':!li?(document.body.classList.contains('toca')?'Toca para seguir':'Un momento…'):document.body.classList.contains('atenta')?'Te escucho':'Di “NUVIA”'}
function habla(){if(!voz){resp='Este navegador no tiene dictado. Escribe la orden o usa Chrome.';$('respuesta').textContent=resp;$('texto').focus();return}if(voz.activo)return voz.parar();afina();if(PROPIO)Oido.prepara();repite=false;$('oido').textContent='';voz.iniciar()}
mic.onclick=habla;
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!$('entrada')&&!e.target.closest('input,button,a')){e.preventDefault();habla()}});
document.addEventListener('change',e=>{const s=e.target.closest('[data-etapa],[data-avance]');if(!s)return;if(pend){di('Primero confirma o cancela: '+pend.texto);return pinta()}const k=s.dataset.etapa||s.dataset.avance;directo(()=>ponPlan(yo(),k,s.dataset.etapa?{e:+s.value}:{s:s.value}),s.dataset.etapa?(+s.value?`Quedó en la etapa ${s.value}.`:'Quedó sin etapa.'):`Quedó como “${AVANCE[s.value].toLowerCase()}”.`)});
/* Cambios hechos con el dedo: ya son explícitos, así que no piden confirmar; se pueden deshacer */
function directo(f,t){if(D&&D.guardando){cola.push(()=>directo(f,t));return}try{cambia(f);di(t);apunta('',t)}catch(e){if(!e.aviso)throw e;di(e.aviso)}pinta()}
$('barra').onsubmit=e=>{e.preventDefault();const t=$('texto').value.trim();$('texto').value='';if(t)orden(t)};
/* El oído propio: en iPhone, iPad y Safari, donde el dictado del navegador se queda sordo, y donde no hay dictado. Se descarga hasta que se usa la voz. */
const PROPIO=!!(voz&&window.Oido&&Oido.puede()&&(/Apple/.test(navigator.vendor||'')||!(window.SpeechRecognition||window.webkitSpeechRecognition)||/[?&]oido=1/.test(location.search)));
if(PROPIO){Oido.esperando=()=>!!pend;Oido.quienes=()=>contexto().pacientes}
function afina(){if(!PROPIO||Oido.listo)return;Oido.prepara();const pon=t=>{const e=$('oidoVa');if(e)e.textContent=t;};pon('Preparando…');
  try{Oido.nombres(contexto().pacientes)}catch(e){}
  Oido.carga(x=>pon(x<1?`Preparando la escucha: ${Math.round(x*100)} %`:'Casi lista…')).then(()=>{pon('Lista. La voz se entiende en este equipo.');voz.cambia();vigia()},()=>pon('No se pudo descargar. Sigo con el dictado del navegador.'))}
if(PROPIO&&/[?&]voz=1/.test(location.search)){const p=document.createElement('pre');p.id='bitacora';p.style.cssText='position:fixed;left:0;right:0;top:0;z-index:99;margin:0;padding:.6em;max-height:30vh;overflow:auto;background:#000d;color:#fff;font:11px/1.4 monospace;white-space:pre-wrap';p.textContent='Bitácora de voz (solo en este equipo)';document.body.append(p);Oido.alApuntar=()=>{p.textContent=Oido.bitacora.slice().reverse().map(x=>x.join(' | ')).join('\n')}}
/* Opciones: palabra “NUVIA”, control con la mano e historial */
document.body.insertAdjacentHTML('beforeend',`<dialog id="dOpc" class="hoja" aria-labelledby="tOpc"><h2 id="tOpc">Opciones</h2>
  <label class="opc"><input type="checkbox" id="llama"${voz?'':' disabled'}><span><strong>Llamarla diciendo “NUVIA”</strong><small>${voz?(PROPIO?'La voz se entiende aquí mismo: el audio no sale de este equipo. La primera vez descarga unos 44 MB; mientras llegan usa el dictado del navegador, de Apple o Google.':'Mientras esté encendida, el navegador manda lo que oye en el consultorio a su servicio de dictado: Google en Chrome, Apple en Safari.')+' Avísale al paciente. Se detiene si cambias de pestaña y se apaga tras una hora sin usarse. Después de cada orden sigue atenta unos 20 segundos: puedes seguir hablando sin repetir su nombre.':'Este navegador no tiene dictado.'}</small><small id="oidoVa" role="status"></small></span></label>
  <label class="opc"><input type="checkbox" id="mano"><span><strong>Control con la mano</strong><small>Usa la cámara para mover y acercar radiografías sin tocar la pantalla. La imagen no se graba ni sale de este equipo. No puede guardar ni cambiar nada. La primera vez descarga unos 22 MB.</small></span></label>
  <div class="filas"><button type="button" class="b" id="verOrdenes">Historial de órdenes</button><button type="button" class="b menta" id="cierraOpc">Listo</button></div></dialog>
  <aside id="manos" class="manos" hidden aria-label="Control con la mano"><video id="camara" muted playsinline></video><p id="manoTexto" role="status"></p><label>Sensibilidad<input type="range" id="manoSens" min=".5" max="2" step=".1" value="1"></label><div><button type="button" class="b chico" id="manoCal">Calibrar</button><button type="button" class="b chico menta" id="manoNo">Apagar cámara</button></div></aside>`);
$('ajusta').insertAdjacentHTML('beforebegin','<button type="button" class="b vigia" id="vigia" aria-pressed="false"><i class="onda" aria-hidden="true"><i></i><i></i><i></i><i></i></i><span></span></button>');vigia();if(!voz)$('vigia').hidden=true;
$('vigia').onclick=()=>{if(PROPIO)Oido.prepara();if(voz.vigilando&&document.body.classList.contains('toca'))return;let v='';try{v=localStorage.getItem('nuvia-aviso')}catch(e){}if(v||voz.vigilando)voz.vigila(!voz.vigilando);else $('dOpc').showModal()};
$('ajusta').onclick=()=>$('dOpc').showModal();
try{if(voz&&sessionStorage.getItem('nuvia-vigila'))voz.vigila(true)}catch(e){}$('cierraOpc').onclick=()=>$('dOpc').close();$('verOrdenes').onclick=()=>{$('dOpc').close();H.ordenes({});pinta()};
$('llama').onchange=e=>{if(PROPIO)Oido.prepara();try{localStorage.setItem('nuvia-aviso','1')}catch(x){}voz.vigila(e.target.checked)};$('mano').onchange=e=>{manos(e.target.checked);if(e.target.checked)$('dOpc').close()};
const GUIA={'':'Pon la mano frente a la cámara.',abierta:'Mano abierta: sostenla para pausar.',pellizco:'Pellizco: sube para acercar, baja para alejar.',indice:'Índice: mueve la imagen o desliza de lado.',puno:'Puño: sostenlo para regresar.',otra:'Te veo la mano.'};let avisoMano=0;
function dice(t,ms){$('manoTexto').textContent=t;avisoMano=Date.now()+(ms||0)}
/* Lo único que un gesto puede hacer. Con algo por confirmar o una ventana abierta, nada. */
function gesto(a){if(a.t==='pausa')return dice(a.activo?'Control activado.':'En pausa. Abre la mano otra vez para seguir.',a.activo?1500:9e9);if(pend||document.querySelector('dialog[open]'))return;
  const rx=vista==='radiografia'&&$('mueve');
  if(a.t==='zoom'&&rx){lamina.pieza=null;lamina.z=Math.min(5,Math.max(1,lamina.z*a.v));$('mueve').style.transition='none';encuadra()}
  if(a.t==='mueve'){if(rx&&lamina.z>1.05){lamina.x-=a.dx*.22/lamina.z;lamina.y-=a.dy*.3/lamina.z;$('mueve').style.transition='none';encuadra()}else $('escena').scrollTop-=a.dy*160}
  if(a.t==='pasa'&&rx&&lamina.z<=1.05){H.imagen({dir:a.dir});pinta()}
  if(a.t==='regresa'){const v=vista==='radiografia'||DELPAC.some(x=>x[0]===raiz(vista))?'inicio':'hoy';if(v!==vista){H.ver({vista:v,fecha:null});pinta()}}}
let pidiendo=false;
async function manos(si){
  if(!si){if(window.Gestos)Gestos.apaga();$('manos').hidden=true;$('mano').checked=false;return di('Control con la mano apagado.')}
  if(pidiendo||window.Gestos&&Gestos.prendido)return;pidiendo=true;const B=D?'../asistente/':'';$('manos').hidden=false;$('mano').checked=true;dice('Preparando la cámara…',9e9);di('Voy a encender la cámara.');
  try{if(!window.Gestos)await new Promise((ok,mal)=>{const s=document.createElement('script');s.src=B+'gestos.js?v=2';s.onload=ok;s.onerror=()=>{s.remove();mal()};document.body.append(s)});
    await Gestos.enciende($('camara'),B,{accion:gesto,ve:g=>{if(Date.now()>avisoMano)dice(GUIA[g])},aviso:t=>{if(t){$('manos').hidden=true;$('mano').checked=false;di(t)}else{dice('Listo. Muestra tu mano.',1500);Gestos.m.sensible(+$('manoSens').value)}}})}
  catch(e){$('manos').hidden=true;$('mano').checked=false;di('No se pudo cargar el control con la mano. Revisa tu internet.')}pidiendo=false}
$('manoNo').onclick=()=>manos(false);$('manoSens').oninput=e=>{if(window.Gestos&&Gestos.m)Gestos.m.sensible(+e.target.value)};
$('manoCal').onclick=()=>dice(window.Gestos&&Gestos.calibra()?'Calibrada a esta distancia.':'Muestra la mano abierta desde donde vas a trabajar y toca Calibrar otra vez.',3500);
if(!D)$('empezar').onclick=empieza;
addEventListener('resize',encuadra);
const tic=()=>{const d=new Date();$('hora').textContent=hm(d.getHours()*60+d.getMinutes());$('dia').textContent=largo(d)};tic();setInterval(tic,5000);
if(D)window.Nuvia={
  mensaje(m){msj=m;enlace=wa(pacDe(m))+encodeURIComponent(m.texto);vista='whatsapp';di('El mensaje está listo. Revísalo antes de enviarlo.');pinta()},
  recarga(n){const id=yo().id;E=n;E.act=E.pac.findIndex(p=>p.id===id);hist=[];futuro=[];if(opc&&opc.p)opc=null;for(const k in D.precios)CON[k][1]=D.precios[k];pinta()},
  listo(error){const e=espera;espera=null;if(error){pend=null;luego=[];di(error)}else if(e)di(...e);if(!error)sigueLuego();pinta();if(D.guardando)return;const t=cola.shift();if(typeof t==='function')t();else if(t!==undefined)orden(t)},
  ocupado:()=>!!pend,pinta,pide(t,f){pide(t,f,{directo:true})},directo,choca,cuentas,dinero,largo,hm,uid,partidas,HALL,HECHO,CON,AVANCE,clave,plan,rotulo,arcos,dib,subBoca,cab,
  marca:(n,tipo,caras)=>pend?di('Primero confirma o cancela: '+pend.texto):directo(()=>marca(yo(),[{pieza:n,tipo,caras}]),`Pieza ${n}: ${HALL[tipo].toLowerCase()}. Guardado.`),
  borra:(n,k)=>directo(()=>{const p=yo();p.boca[n]=p.boca[n].filter(h=>clave(h,n)!==k);if(!p.boca[n].length)delete p.boca[n];quitaPlan(p,k)},'Marca borrada.'),avance:(k,s)=>directo(()=>ponPlan(yo(),k,{s}),`Quedó como “${AVANCE[s].toLowerCase()}”.`),
  centra(){lamina={...lamina,z:1,x:.5,y:.5,pieza:null}},abre(id){const i=E.pac.findIndex(p=>p.id===id);if(i>=0){oido='';abrePac(i);pinta()}},ver(v,o){H.ver({vista:v,fecha:null,...o});pinta()},di,estado:()=>E,opciones:()=>opc&&opc.p||null,
  une(){if(!sala)une()},suelta(){const s=sala;sala=null;remoto=false;if(s)api('',{a:'cerrar',sala:s}).catch(()=>{}).then(une)}
};
if(D){$('app').inert=false;di('¿Qué necesitas?')}
pinta();if(!D&&location.protocol.startsWith('http'))une();
})();
