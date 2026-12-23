(function(){
'use strict';
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const {entender,DIAS,MESES}=window.Cerebro,quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
const dinero=n=>'$'+Math.round(n).toLocaleString('es-MX'),dos=n=>String(n).padStart(2,'0');
const DIA=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],hm=m=>`${Math.floor(m/60)}:${dos(m%60)}`;
const cero=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()},suma=(t,n)=>{const d=new Date(t);d.setDate(d.getDate()+n);return d.getTime()};
const enDia=(t,min)=>{const d=new Date(t);d.setHours(0,min,0,0);return d.getTime()},minDe=t=>{const d=new Date(t);return d.getHours()*60+d.getMinutes()};
const largo=t=>{const d=new Date(t);return `${DIA[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`};
const CON={caries:['Resina por caries',1200],endodoncia:['Endodoncia',4500],corona:['Corona de porcelana',8500],implante:['Implante',18000],extraccion:['Extracción',1500],limpieza:['Limpieza',900],blanqueamiento:['Blanqueamiento',3800],guarda:['Guarda oclusal',2500]};
const HALL={caries:'Caries',endodoncia:'Endodoncia por hacer',corona:'Corona por hacer',implante:'Implante por hacer',extraccion:'Extracción por hacer',ausente:'Ausente',resina:'Resina existente'};
const DUR=30;

/* ---------- Datos inventados ---------- */
function inicial(){
  const p=(id,nombre,edad,alergia,motivo,codigo,previas)=>({id,nombre,edad,alergia,motivo,codigo,boca:{},notas:previas,extras:[],precios:{},desc:{pct:0,monto:0},pagos:[],enviado:false});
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
const rec=()=>E.hoy.acep+E.hoy.cob,pila=n=>n.split(' ')[0],riesgo=()=>['seg','conf','sal'].reduce((t,k)=>t+E.hoy[k].reduce((x,i)=>x+i.monto,0),0);
function citasBase(){
  const N=['Lucía R.','Carlos M.','Elena V.','Jorge P.','Sofía G.','Raúl C.','Paty N.','Hugo S.','Irma D.','Luis A.'],M=['Limpieza','Revisión','Ortodoncia','Resina','Valoración','Endodoncia'],r=[];let id=100;const lunes=lunesDe(Date.now());
  for(let i=0;i<21;i++){const f=suma(lunes,i),d=new Date(f).getDay();if(!d)continue;
    (d===6?[540,630,690]:[[570,660,780,975,1050],[540,600,720,960,1080],[600,690,870,975],[555,660,840,960,1020],[540,630,810,1005]][(d+i)%5]).forEach((m,j)=>r.push({id:id++,pac:0,quien:N[(i*3+j*7)%N.length],t:enDia(f,m),dur:j%4===2?45:30,que:M[(i+j)%M.length]}))}
  return r;
}
function lunesDe(t){const d=new Date(cero(t));return suma(d.getTime(),-((d.getDay()+6)%7))}

/* ---------- Estado ---------- */
let E=inicial(),vista='inicio',pend=null,opc=null,hist=[],semana=lunesDe(Date.now()),nueva=null,lamina={z:1,x:.5,y:.5,pieza:null,num:false,inv:false},turno=0,resp='',oido='',enlace='',msj=null,hablar=true,sala=null,remoto=false;
const yo=()=>E.pac[E.act];
let futuro=[];
const guarda=()=>{hist.push(structuredClone(E));if(hist.length>50)hist.shift();futuro=[]};
/* De quién es el cambio entre dos estados: para no deshacer algo de otro paciente sin avisar */
const deQuien=(x,y)=>{const j=JSON.stringify,p=x.pac.find((p,i)=>j(p)!==j(y.pac[i]));if(p)return p;const dif=(m,n)=>m.citas.find(c=>c.pac&&!n.citas.some(d=>j(d)===j(c))),c=dif(x,y)||dif(y,x);return c?x.pac.find(p=>p.id===c.pac):null};
function regresa(de,a,verbo){if(!de.length)return di(verbo==='Deshice'?'No hay nada que deshacer.':'No hay nada que rehacer.');
  const p=deQuien(E,de[de.length-1]),otro=p&&p.id!==yo().id,hacer=()=>{const act=E.act;a.push(structuredClone(E));E=de.pop();E.act=act;nueva=null;return `${verbo} el último cambio${p?' de '+p.nombre:''}.`};
  if(otro)pide(`El cambio es de ${p.nombre}, no de ${yo().nombre}. ¿Lo ${verbo==='Deshice'?'deshago':'rehago'}?`,hacer,{directo:true});else di(hacer())}
const cambia=f=>{guarda();f()};
function partidas(p){
  const r=[];for(const n of Object.keys(p.boca).map(Number))for(const h of p.boca[n])if(CON[h.tipo])r.push({k:h.tipo+n,con:h.tipo,pieza:n,nombre:CON[h.tipo][0],base:CON[h.tipo][1]});
  for(const c of p.extras)r.push({k:c,con:c,pieza:null,nombre:CON[c][0],base:CON[c][1]});
  return r.map(x=>({...x,precio:p.precios[x.k]??x.base}));
}
function cuentas(p){const l=partidas(p),sub=l.reduce((a,x)=>a+x.precio,0),desc=Math.min(sub,sub*p.desc.pct/100+p.desc.monto),total=sub-desc,pag=p.pagos.reduce((a,x)=>a+x.monto,0);return{l,sub,desc,total,pag,saldo:total-pag}}
const abre=t=>{const d=new Date(t).getDay();return d===0?null:d===6?[540,840]:[540,1140]};
const libre=(t,saltar)=>{const a=abre(t),m=minDe(t);return t>Date.now()&&!!a&&m>=a[0]&&m+DUR<=a[1]&&!E.citas.some(c=>c.id!==saltar&&t<c.t+c.dur*6e4&&t+DUR*6e4>c.t)};
function huecos(desde,min,n,saltar){const r=[];for(let i=0;i<30&&r.length<n;i++){const f=suma(cero(desde),i),a=abre(f);if(!a)continue;
    const c=[];for(let m=a[0];m+DUR<=a[1];m+=15)if(libre(enDia(f,m),saltar))c.push(m);if(min!==null)c.sort((x,y)=>Math.abs(x-min)-Math.abs(y-min));
    const mete=c.filter((m,j,l)=>min===null?!l.slice(0,j).some(q=>m-q<60&&m>q&&(q-a[0])%60===0)&&(m-a[0])%60===0:true).slice(0,min===null?n:i===0?2:1);
    for(const m of mete)if(r.length<n&&!r.some(q=>Math.abs(q-enDia(f,m))<DUR*6e4))r.push(enDia(f,m))}
  return r.sort((a,b)=>a-b)}
const miCita=()=>E.citas.find(c=>c.pac===yo().id&&c.t>Date.now());

/* ---------- Vistas ---------- */
const VISTAS=[['hoy','Hoy'],['inicio','Paciente'],['agenda','Agenda'],['sala','Sala de espera']],DELPAC=[['ficha','Ficha'],['radiografia','Radiografía'],['odontograma','Odontograma'],['presupuesto','Presupuesto'],['cuenta','Pagos']];
const IDEAS={inicio:['¿Cuánto dinero hay en riesgo?','Muestra la radiografía','Abre el odontograma','Arma el presupuesto','Muestra la agenda','Siguiente paciente','Muestra la sala de espera'],
 ficha:['Anota que refiere sensibilidad al frío','Muestra la radiografía','Siguiente paciente'],
 radiografia:['Agranda la pieza 25','Acerca más','Numera las piezas','Invierte la imagen','Radiografía completa'],
 odontograma:['Caries en la 36 oclusal','Corona en la 11','Implante en la 46','Borra la 11','Arma el presupuesto'],
 presupuesto:['Agrega una limpieza','Pon la limpieza en 800','Descuento del 10%','Mándalo por WhatsApp'],
 agenda:['Agéndalo mañana a las 4 y cuarto','Agéndale una cita','Agenda de la próxima semana','Cancela la cita'],
 cuenta:['Registra un pago de 1000 en efectivo','Arma el presupuesto'],sala:['Llama al siguiente'],whatsapp:['Arma el presupuesto','Agéndale una cita'],ayuda:['Muestra la radiografía','Muestra la agenda']};
const sugiere=()=>vista==='hoy'||(vista==='whatsapp'&&!msj.pdf)?[...['seg','conf','sal'].flatMap(k=>E.hoy[k].filter(x=>!x.listo).slice(0,1).map(x=>'Escríbele a '+pila(x.n))),...E.hoy.sol.slice(0,1).map(x=>'Agenda a '+pila(x.n)),'Muestra la agenda']:IDEAS[vista]||[];
const ideas=()=>`<div class="ideas">${sugiere().map(t=>`<button type="button" class="b chico" data-di="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
const cab=(t,s)=>`<header class="cab"><h1>${t}</h1>${s?`<p>${s}</p>`:''}</header>`;

const LISTAS=[['sol','Llegaron por WhatsApp','Agendar','Agenda a'],['seg','Presupuestos sin respuesta','Escribirle','Escríbele a','Ya aceptó','aceptó'],['conf','Citas sin confirmar','Escribirle','Escríbele a','Ya confirmó','confirmó'],['sal','Saldos pendientes','Escribirle','Escríbele a','Ya pagó','pagó']];
const V={
hoy(){const h=E.hoy;return `<header class="cab"><h1>Hoy en la clínica</h1><p>Solo para tu equipo. No la muestres frente al paciente.</p></header><div class="marcador"><div><span>En riesgo</span><strong class="riesgo">${dinero(riesgo())}</strong><small>Presupuestos, citas y saldos sin resolver</small></div><div><span>Recuperado este mes</span><strong class="verde">${dinero(rec())}</strong><small>Aceptado ${dinero(h.acep)}, por cobrar. Cobrado ${dinero(h.cob)}</small></div></div>
  <div class="listas">${LISTAS.map(([k,t,b,di1,b2,di2])=>`<section><h2>${t} <b>${h[k].length}</b></h2>${h[k].map(i=>`<div class="pte"><div><strong>${esc(i.n)}</strong><small>${esc(i.que)}${i.dias!==undefined?(i.dias?`, hace ${i.dias} días`:', hoy'):''}${i.txt?`: “${esc(i.txt)}”`:''}</small>${i.listo?'<small class="listo">Mensaje preparado</small>':''}</div>${i.monto?`<span>${dinero(i.monto)}</span>`:''}<button type="button" class="b chico" data-di="${esc(i.listo?pila(i.n)+' '+di2:di1+' '+pila(i.n))}">${i.listo?b2:b}<i class="oculto"> ${esc(i.n)}</i></button></div>`).join('')||'<p class="nada">Nada pendiente</p>'}</section>`).join('')}</div>`+ideas()},
inicio(){const p=yo(),c=cuentas(p),m=miCita(),t=(v,a,b,s)=>`<button type="button" class="tarjeta" data-ver="${v}"><span>${a}</span><strong>${b}</strong><small>${s}</small></button>`;
  return cab(`Atendiendo a ${esc(p.nombre)}`,esc(p.motivo))+`<div class="tarjetas">${t('radiografia','Radiografía','Panorámica','Pide una pieza y se acerca')}${t('odontograma','Odontograma',Object.values(p.boca).flat().length+' marcas','Díctalo pieza por pieza')}${t('presupuesto','Presupuesto',c.l.length?dinero(c.total):'Sin partidas',c.l.length?c.l.length+' por hacer':'Se arma del odontograma')}${t('agenda','Siguiente cita',m?hm(minDe(m.t)):'Sin agendar',m?largo(m.t):'Di el día y la hora')}</div>`+ideas()},
ficha(){const p=yo();return cab(esc(p.nombre),`${p.edad} años · ${esc(p.motivo)}`)+`<div class="dosc"><section><h2>Alergias</h2><p class="${p.alergia?'alerta':''}">${p.alergia?esc(p.alergia):'Ninguna registrada'}</p><h2>En la boca</h2><ul class="lista">${Object.keys(p.boca).sort().map(n=>`<li><b>${n}</b> ${p.boca[n].map(h=>HALL[h.tipo]+(h.caras.length?' ('+h.caras.join(', ')+')':'')).join(', ')}</li>`).join('')||'<li>Sin marcas</li>'}</ul></section><section><h2>Notas</h2><ul class="lista">${p.notas.slice().reverse().map(n=>`<li><small>${largo(n.f)}</small>${esc(n.t)}</li>`).join('')||'<li>Todavía no hay notas. Di “anota que…”.</li>'}</ul></section></div>`+ideas()},
radiografia(){return `<div class="placa"><div class="mueve" id="mueve"><img id="rx" alt="Radiografía panorámica real"><div id="marcas"></div></div><p class="etq">Radiografía real de muestra. No es de este paciente.</p><p class="etq zoomx" id="zoomx"></p></div>`+ideas()},
odontograma(){const p=yo(),bor=pend&&pend.boca||{},l=Object.keys(p.boca).map(Number).flatMap(n=>p.boca[n].filter(x=>x.tipo!=='ausente'||p.boca[n].length===1).map(x=>({n,x}))).concat(Object.keys(bor).map(Number).flatMap(n=>bor[n].map(x=>({n,x,b:1})))).reverse();
  return `<div class="odo"><div class="desliza" id="desliza"><div class="boca">${Dientes.arcos.map((a,i)=>`<div class="arco ${i?'inf':'sup'}">${a.map(n=>muela(n,p.boca[n]||[],bor[n]||[])).join('')}</div>`).join('')}</div></div><aside class="hall">${cab('Odontograma',esc(p.nombre))}<ul>${l.map(({n,x,b})=>`<li class="${b?'bor':''}"><b>${n}</b><span>${HALL[x.tipo]}${x.caras.length?`<small>${x.caras.join(' y ')}</small>`:''}${b?'<small>Sin confirmar</small>':''}</span><i class="p-${x.tipo}"></i></li>`).join('')||'<li>Sin marcas</li>'}</ul></aside></div>`+ideas()},
presupuesto(){const p=yo(),c=cuentas(p);if(!c.l.length)return cab('Presupuesto',esc(p.nombre))+`<p class="vacio">Todavía no hay tratamientos. Di “caries en la 36” o “agrega una limpieza”.</p>`+ideas();
  return cab('Presupuesto',esc(p.nombre))+`<div class="tabla">${c.l.map(x=>`<div class="fila"><span>${x.nombre}${x.pieza?` <b>${x.pieza}</b>`:''}</span><span>${x.precio!==x.base?`<s>${dinero(x.base)}</s> `:''}${dinero(x.precio)}</span></div>`).join('')}${c.desc?`<div class="fila desc"><span>Descuento${p.desc.pct?` ${p.desc.pct}%`:''}</span><span>−${dinero(c.desc)}</span></div>`:''}<div class="fila total"><span>Total</span><span>${dinero(c.total)}</span></div></div>`+ideas()},
agenda(){const hoy=cero(Date.now()),ds=[0,1,2,3,4,5].map(i=>suma(semana,i));
  return cab('Agenda',`Semana del ${largo(semana)}`)+`<div class="semana">${ds.map(f=>{const l=E.citas.filter(c=>cero(c.t)===f).sort((a,b)=>a.t-b.t);return `<section class="${f===hoy?'hoy':''}"><h2>${DIA[new Date(f).getDay()].slice(0,3)} <b>${new Date(f).getDate()}</b></h2>${l.map(c=>`<div class="cita${c.pac===yo().id?' mia':''}${c.t+c.dur*6e4<Date.now()?' pasada':''}${c.id===nueva?' nueva':''}"><b>${hm(minDe(c.t))}</b> ${esc(c.quien)}<small>${esc(c.que)}</small></div>`).join('')||'<p class="nada">Libre</p>'}</section>`}).join('')}</div>${opc?`<div class="opciones" role="group" aria-label="Horarios disponibles">${opc.l.map((t,i)=>`<button type="button" class="b" data-di="opción ${i+1}"><b>${i+1}</b> ${largo(t)}, ${hm(minDe(t))}</button>`).join('')}</div>`:''}`+ideas()},
cuenta(){const p=yo(),c=cuentas(p);return cab('Pagos',esc(p.nombre))+`<div class="cifras"><div><span>Presupuesto</span><strong>${dinero(c.total)}</strong></div><div><span>Pagado</span><strong>${dinero(c.pag)}</strong></div><div><span>${c.saldo<0?'A favor':'Falta por pagar'}</span><strong>${dinero(Math.abs(c.saldo))}</strong></div></div><div class="tabla">${p.pagos.map(x=>`<div class="fila"><span>${x.metodo}, ${largo(x.f)}</span><span>${dinero(x.monto)}</span></div>`).join('')||'<p class="vacio">Sin pagos registrados.</p>'}</div>`+ideas()},
sala(){const l=E.pac.map(p=>p.codigo);return `<div class="sala"><p>Turno</p><strong>${l[turno]}</strong><p class="pasa">Pasa al consultorio 1</p><div class="faltan"><span>Siguen</span>${l.slice(turno+1).map(c=>`<b>${c}</b>`).join('')||'<span>nadie más por ahora</span>'}</div></div><p class="nota">En la sala solo se muestran números, nunca nombres.</p>`+ideas()},
whatsapp(){const m=msj;return cab(m.pdf?'Presupuesto listo':'Mensaje listo','Así le llegaría a '+esc(pila(m.n)))+`<div class="wa"><div class="tel"><div class="telcab">Consultorio de muestra</div><div class="globo">${m.pdf?`<div class="pdf"><b>PDF</b> Presupuesto ${esc(m.n)}</div>`:''}${esc(m.texto).replace(/\n/g,'<br>')}</div></div><div class="wal"><p>En la demostración no se envía solo. Ábrelo en WhatsApp, elige a quién mandarlo y revisa antes de enviar.</p><a class="b menta" target="_blank" rel="noopener noreferrer" href="${esc(enlace)}">Abrir en WhatsApp</a>${m.pdf?'<button type="button" class="b" id="imprime">Guardar el PDF</button>':'<button type="button" class="b" data-ver="hoy">Volver a Hoy</button>'}</div></div>`+ideas()},
ayuda(){const g=[['Hoy','¿Cuánto dinero hay en riesgo?','Escríbele a Carlos'],['Radiografía','Agranda la pieza 25','Radiografía completa'],['Odontograma','Caries en la 36 oclusal y corona en la 11','Borra la 11'],['Presupuesto','La corona en vez de 8500 ponla en 7500','Descuento del 10%'],['Agenda','Agéndalo el jueves a las 4 y cuarto','Mueve la cita al viernes a las 11'],['Pagos','Registra un pago de 2000 con tarjeta','¿Cuánto debe?'],['Paciente','Anota que refiere sensibilidad al frío','Abre la ficha de Diego']];
  return cab('Qué puedes decirme')+`<div class="ayuda">${g.map(([t,...l])=>`<section><h2>${t}</h2>${l.map(x=>`<button type="button" class="b chico" data-di="${esc(x)}">${esc(x)}</button>`).join('')}</section>`).join('')}</div>`}
};
function muela(n,h,b){
  const txt=[...h.map(x=>HALL[x.tipo]),...b.map(x=>HALL[x.tipo]+' sin confirmar')].join(', ');
  return `<button type="button" class="muela${b.length?' bor':h.length?' con':''}" style="flex-grow:${Dientes.ancho(n)}" data-n="${n}" data-di="Agranda la pieza ${n}" aria-label="Pieza ${n}${txt?': '+txt:''}. Ver en la radiografía"><b>${n}</b>${Dientes.dibuja(n,h,b)}</button>`;
}
function mensaje(p){const c=cuentas(p);return `Hola ${p.nombre.split(' ')[0]}, te comparto el presupuesto que vimos hoy:\n${c.l.map(x=>`• ${x.nombre}${x.pieza?' (pieza '+x.pieza+')':''}: ${dinero(x.precio)}`).join('\n')}${c.desc?`\nDescuento: −${dinero(c.desc)}`:''}\nTotal: ${dinero(c.total)}\n\nMensaje de demostración con datos inventados.`}
function papel(){const p=yo(),c=cuentas(p);$('papel').innerHTML=`<h1>Presupuesto</h1><p>Consultorio de muestra, ${largo(Date.now())}</p><h2>${esc(p.nombre)}</h2><table>${c.l.map(x=>`<tr><td>${x.nombre}${x.pieza?', pieza '+x.pieza:''}</td><td>${dinero(x.precio)}</td></tr>`).join('')}${c.desc?`<tr><td>Descuento</td><td>−${dinero(c.desc)}</td></tr>`:''}<tr><th>Total</th><th>${dinero(c.total)}</th></tr></table><p>Documento de demostración con datos inventados.</p>`}

/* ---------- Radiografía ---------- */
function encuadra(){
  const m=$('mueve');if(!m)return;const caja=m.parentElement,w=caja.clientWidth,h=caja.clientHeight,R=Radiografia,z0=Math.min(w/R.W,h/R.H),z=z0*lamina.z,iw=R.W*z,ih=R.H*z;
  let x=w/2-lamina.x*iw,y=h/2-lamina.y*ih;x=iw>w?Math.min(0,Math.max(w-iw,x)):(w-iw)/2;y=ih>h?Math.min(0,Math.max(h-ih,y)):(h-ih)/2;
  lamina.x=(w/2-x)/iw;lamina.y=(h/2-y)/ih;m.style.width=R.W+'px';m.style.height=R.H+'px';m.style.transform=`translate(${x}px,${y}px) scale(${z})`;m.style.setProperty('--i',1/z);
  $('zoomx').textContent=lamina.z>1?'×'+lamina.z.toFixed(1):'';$('rx').style.filter=lamina.inv?'invert(1)':'';
  $('marcas').innerHTML=Object.keys(R.P).map(Number).filter(n=>lamina.num||n===lamina.pieza).map(n=>{const q=R.P[n];return `<span class="${n===lamina.pieza?'foco':''}" style="left:${q.x}px;top:${q.y+(q.sup?-1:1)*52}px">${n}</span>`}).join('');
}
function ponPlaca(){const i=$('rx');i.onerror=()=>di('No pude cargar la radiografía. Revisa el internet.');i.src=Radiografia.url;encuadra()}

/* En celular el odontograma se recorre de lado: se coloca en la última pieza dictada */
let corrido=0;
function ponBoca(){const d=$('desliza'),m=d.querySelector('.muela.bor:last-of-type')||d.querySelector('.muela.bor');d.scrollLeft=corrido;if(m){const t=m.offsetLeft-d.clientWidth/2+m.offsetWidth/2;d.scrollTo({left:t,behavior:'smooth'});corrido=t}d.onscroll=()=>{corrido=d.scrollLeft}}

/* ---------- Pintar ---------- */
function alDia(){E.hoy.seg=E.hoy.seg.filter(x=>{if(!x.pac)return true;const c=cuentas(E.pac.find(p=>p.id===x.pac));x.monto=c.saldo;x.que=c.l.length+(c.l.length>1?' tratamientos':' tratamiento');return c.saldo>0})}
function pinta(){
  alDia();  const p=yo(),e=$('escena');e.dataset.v=vista;e.innerHTML=V[vista]();if(vista==='radiografia')ponPlaca();if(vista==='odontograma')ponBoca();
  if(!quieto&&e.dataset.ant!==vista&&e.animate)e.animate([{opacity:.3},{opacity:1}],{duration:260});e.dataset.ant=vista;
  $('nav').innerHTML=(()=>{const v=vista==='whatsapp'?(msj.pdf?'presupuesto':'hoy'):vista,sub=DELPAC.some(x=>x[0]===v),b=([k,t],on)=>`<button type="button" data-ver="${k}"${on?' aria-current="'+(on===2?'true':'page')+'"':''}>${t}</button>`;
    return VISTAS.map(x=>b(x,x[0]===v?1:x[0]==='inicio'&&sub?2:0)+(x[0]==='inicio'&&(sub||v==='inicio')?`<span class="sub">${DELPAC.map(y=>b(y,y[0]===v?1:0)).join('')}</span>`:'')).join('')})();
  const ac=$('nav').querySelector('[aria-current=page]');if(ac)$('nav').scrollLeft=ac.offsetLeft-$('nav').offsetLeft-($('nav').clientWidth-ac.offsetWidth)/2;
  const s=vista==='sala';$('app').classList.toggle('publica',s);
  $('actual').innerHTML=`<h2>En atención</h2><strong>${esc(p.nombre)}</strong><span>${p.edad} años</span>${p.alergia?`<p class="alergia">Alergia: ${esc(p.alergia)}</p>`:''}`;
  $('siguen').innerHTML=E.citas.filter(c=>cero(c.t)===cero(Date.now())&&c.t>Date.now()).sort((a,b)=>a.t-b.t).slice(0,5).map(c=>`<li><b>${hm(minDe(c.t))}</b> ${esc(c.quien)}</li>`).join('')||'<li>Sin más citas hoy</li>';
  $('confirma').hidden=!pend;$('app').classList.toggle('conpend',!!pend);if(pend)$('confirmaTexto').textContent=pend.texto;
  $('oido').textContent=oido?'“'+oido+'”':'';$('respuesta').textContent=resp||'Toca el micrófono y dime qué necesitas.';
  avisa();
}
const mic=$('mic');let voz=null,ultimoEstado='';
function avisa(){
  if(!sala)return;const e={paciente:vista==='sala'?'Sala de espera':vista==='hoy'?'Hoy en la clínica':yo().nombre,respuesta:resp||'Toca el micrófono y habla.',pendiente:!!pend,opciones:opc?opc.l.map(t=>largo(t)+', '+hm(minDe(t))):[],enlace:vista==='whatsapp'?enlace:'',ideas:sugiere().slice(0,5)},j=JSON.stringify(e);
  if(j===ultimoEstado)return;ultimoEstado=j;api('',{a:'estado',sala,e}).catch(()=>{ultimoEstado=''});
}
function di(t,ver){resp=ver||t;$('respuesta').textContent=resp;
  if(hablar&&!voz?.activo&&'speechSynthesis' in window&&!$('entrada')){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='es-MX';const v=speechSynthesis.getVoices().find(v=>/^es[-_](MX|US|419)/i.test(v.lang))||speechSynthesis.getVoices().find(v=>/^es/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}}

/* ---------- Acciones ---------- */
const pide=(texto,hacer,x)=>{pend={texto,hacer,...x};di(texto)};
const nombres=l=>l.map(h=>`${HALL[h.tipo].toLowerCase()} en la ${h.pieza}${h.caras.length?' '+h.caras.join(' y '):''}`).join(', ');
function agenda(t,mover){const vieja=miCita();semana=lunesDe(t);opc=null;
  pide(`${vieja?'Cambio la cita de '+yo().nombre+' al':'Agendo a '+yo().nombre+' el'} ${largo(t)} a las ${hm(minDe(t))}. ¿Confirmas?`,()=>{const p=yo(),id=Date.now();E.citas=E.citas.filter(c=>c!==vieja&&!(vieja&&c.id===vieja.id));E.citas.push({id,pac:p.id,quien:p.nombre.split(' ')[0]+' '+p.nombre.split(' ')[1][0]+'.',t,dur:DUR,que:'Seguimiento'});nueva=id;return `Listo. ${p.nombre.split(' ')[0]} tiene cita el ${largo(t)} a las ${hm(minDe(t))}.`})}
const H={
  nada(){di('No te escuché. Inténtalo otra vez.')},nose(){di('No entendí esa orden. Di “ayuda” para ver ejemplos.')},
  si(){const f=pend;pend=null;let r;if(f.directo)r=f.hacer();else cambia(()=>{r=f.hacer()});di(r||'Guardado.')},
  no(){pend=null;opc=null;di('Cancelado. No guardé nada.')},
  deshacer(){regresa(hist,futuro,'Deshice')},rehacer(){regresa(futuro,hist,'Rehíce')},
  sinSoporte(o){di(`Todavía no sé registrar ${o.que}. No guardé nada.`)},
  pdf(){vista='presupuesto';if(!partidas(yo()).length)return di('Primero arma el presupuesto.');papel();di('Aquí está el presupuesto. Elige guardar como PDF.');setTimeout(()=>print(),400)},
  ver(o){vista=o.vista;opc=null;if(vista==='agenda')semana=lunesDe(o.fecha||suma(Date.now(),(o.semana?7:0)+(new Date().getDay()===0?1:0)));
    const c=cuentas(yo());di({hoy:`Hay ${dinero(riesgo())} en riesgo. Van ${dinero(rec())} recuperados.`,inicio:'¿Qué sigue?',ficha:'Ficha de '+yo().nombre+(yo().alergia?'. Alergia a '+yo().alergia.toLowerCase():'')+'.',radiografia:'Aquí está la panorámica.',odontograma:'Odontograma listo. Dime la pieza y lo que ves.',presupuesto:c.l.length?`El total es de ${dinero(c.total)}.`:'Todavía no hay tratamientos para presupuestar.',agenda:o.fecha?`Agenda del ${largo(o.fecha)}.`:'Esta es la agenda.',cuenta:c.saldo<0?`Tiene ${dinero(-c.saldo)} a favor.`:`Falta por pagar ${dinero(c.saldo)}.`,sala:'Sala de espera en pantalla.',ayuda:'Puedes decirme cualquiera de estas frases.'}[vista])},
  zoom(o){const ya=vista==='radiografia';vista='radiografia';if(o.modo==='todo'){lamina={...lamina,z:1,x:.5,y:.5,pieza:null};return di('Radiografía completa.')}
    if(o.pieza){const q=Radiografia.P[o.pieza];Object.assign(lamina,{z:2.6,x:q.x/Radiografia.W,y:(q.y+(q.sup?-125:125))/Radiografia.H,pieza:o.pieza});return di(`Pieza ${o.pieza}.`)}
    if(!ya)lamina.z=1;lamina.z=Math.min(5,lamina.z*1.5);di('Más cerca.')},
  mover(o){lamina.z=Math.max(lamina.z,1.6);const d=.28/lamina.z;lamina.x+=o.dir==='derecha'?d:o.dir==='izquierda'?-d:0;lamina.y+=o.dir==='abajo'?d:o.dir==='arriba'?-d:0;lamina.pieza=null;di('Listo.')},
  numeros(){vista='radiografia';lamina.num=!lamina.num;di(lamina.num?'Piezas numeradas.':'Quité los números.')},
  invertir(){vista='radiografia';lamina.inv=!lamina.inv;di('Imagen invertida.')},
  hallazgos(o){vista='odontograma';const l=[...(pend&&pend.lista||[])];for(const h of o.lista){const i=l.findIndex(x=>x.pieza===h.pieza&&x.tipo===h.tipo);if(i>=0)l[i]=h;else l.push(h)}
    const boca={};for(const h of l)(boca[h.pieza]=boca[h.pieza]||[]).push(h);
    pide(`Marqué ${nombres(l)}. ¿Confirmas?`,()=>{const p=yo();for(const h of l){const a=(p.boca[h.pieza]||[]).filter(x=>x.tipo!==h.tipo);p.boca[h.pieza]=[...a,{tipo:h.tipo,caras:h.caras}]}return 'Guardado en el odontograma y agregado al presupuesto.'},{lista:l,boca})},
  negado(){di('Entendí que no lo tiene, así que no marqué nada.')},
  faltaPieza(o){di(`¿En qué pieza? Di, por ejemplo, “${o.concepto==='caries'?'caries':o.concepto} en la 36”.`)},faltaDescuento(){di('¿De cuánto? Di, por ejemplo, “descuento del 10%”.')},
  borrarPieza(o){vista='odontograma';const l=o.piezas.filter(n=>yo().boca[n]);if(!l.length)return di('Esa pieza no tiene marcas.');pide(`¿Borro las marcas de la ${l.join(' y la ')}?`,()=>{l.forEach(n=>delete yo().boca[n]);return 'Marcas borradas.'})},
  agregar(o){vista='presupuesto';if(yo().extras.includes(o.concepto))return di('Ya está en el presupuesto.');cambia(()=>yo().extras.push(o.concepto));di(`Agregué ${CON[o.concepto][0].toLowerCase()}. Total ${dinero(cuentas(yo()).total)}.`)},
  quitar(o){vista='presupuesto';const p=yo();if(p.extras.includes(o.concepto)){cambia(()=>{yo().extras=yo().extras.filter(x=>x!==o.concepto)});return di(`Lo quité. Total ${dinero(cuentas(yo()).total)}.`)}
    const l=partidas(p).filter(x=>x.con===o.concepto&&(!o.pieza||x.pieza===o.pieza));if(!l.length)return di('Eso no está en el presupuesto.');
    pide(`¿Quito ${CON[o.concepto][0].toLowerCase()} de la ${l.map(x=>x.pieza).join(' y la ')}? También se borra del odontograma.`,()=>{const q=yo();for(const x of l){q.boca[x.pieza]=q.boca[x.pieza].filter(h=>h.tipo!==x.con);if(!q.boca[x.pieza].length)delete q.boca[x.pieza]}return 'Quitado.'})},
  precio(o){vista='presupuesto';const l=partidas(yo()).filter(x=>x.con===o.concepto&&(!o.pieza||x.pieza===o.pieza));
    if(!l.length){if(['limpieza','blanqueamiento','guarda'].includes(o.concepto)){cambia(()=>{yo().extras.push(o.concepto);yo().precios[o.concepto]=o.monto});return di(`Agregué ${CON[o.concepto][0].toLowerCase()} en ${dinero(o.monto)}.`)}return di('Eso no está en el presupuesto. Primero márcalo en el odontograma.')}
    cambia(()=>l.forEach(x=>{yo().precios[x.k]=o.monto}));di(`${CON[o.concepto][0]}${l.length>1?', '+l.length+' piezas,':''} en ${dinero(o.monto)}. Total ${dinero(cuentas(yo()).total)}.`)},
  descuento(o){vista='presupuesto';if(!partidas(yo()).length)return di('Todavía no hay nada que descontar.');cambia(()=>{yo().desc={pct:o.pct||0,monto:o.monto||0}});di(`${o.pct||o.monto?'Descuento aplicado':'Quité el descuento'}. Total ${dinero(cuentas(yo()).total)}.`)},
  whatsapp(){if(!partidas(yo()).length){vista='presupuesto';return di('Primero arma el presupuesto.')}vista='presupuesto';pide(`¿Preparo el presupuesto de ${yo().nombre} por ${dinero(cuentas(yo()).total)} para WhatsApp?`,()=>{const p=yo(),c=cuentas(p);msj={n:p.nombre,texto:mensaje(p),pdf:true};enlace='https://wa.me/?text='+encodeURIComponent(msj.texto);papel();vista='whatsapp';
      E.hoy.seg=E.hoy.seg.filter(x=>x.n!==p.nombre);if(c.saldo>0)E.hoy.seg.unshift({pac:p.id,n:p.nombre,que:c.l.length+(c.l.length>1?' tratamientos':' tratamiento'),monto:c.saldo,dias:0});
      return 'Está listo. Ábrelo en WhatsApp para enviarlo. Lo dejé en seguimiento.'})},
  seguir(o){vista='hoy';const i=E.hoy[o.lista].find(x=>x.n===o.nombre),q=pila(i.n);pide(`¿Preparo el mensaje de WhatsApp para ${i.n}?`,()=>{const y=E.hoy[o.lista].find(x=>x.n===o.nombre);y.listo=true;
      const t={seg:`Hola ${q}, ¿cómo estás? Quedó pendiente tu tratamiento: ${i.que.toLowerCase()}, por ${dinero(i.monto)}. ¿Te quedó alguna duda? Con gusto te la resolvemos.`,conf:`Hola ${q}, te esperamos para tu cita. ${i.que}. ¿Nos confirmas que vienes?`,sal:`Hola ${q}, te recordamos que queda un saldo de ${dinero(i.monto)}. ¿Cómo prefieres cubrirlo?`}[o.lista];
      msj={n:i.n,texto:t+'\n\nMensaje de demostración con datos inventados.'};enlace='https://wa.me/?text='+encodeURIComponent(msj.texto);vista='whatsapp';return 'El mensaje está listo. Revísalo antes de enviarlo.'})},
  resuelto(o){vista='hoy';const i=E.hoy[o.lista].find(x=>x.n===o.nombre),m=o.lista==='sal'&&o.monto?Math.min(o.monto,i.monto):i.monto;
    pide({seg:`¿Marco que ${i.n} aceptó su presupuesto de ${dinero(m)}?`,conf:`¿Marco que ${i.n} confirmó su cita?`,sal:`¿Registro que ${i.n} pagó ${dinero(m)}?`}[o.lista],()=>{const l=E.hoy[o.lista],y=l.find(x=>x.n===o.nombre);if(m<y.monto)y.monto-=m;else E.hoy[o.lista]=l.filter(x=>x!==y);
      if(o.lista==='conf')return `${pila(i.n)} confirmó su cita.`;E.hoy[o.lista==='sal'?'cob':'acep']+=m;return `Listo. Van ${dinero(rec())} recuperados este mes.`})},
  solicitud(o){vista='hoy';const i=E.hoy.sol.find(x=>x.n===o.nombre),hoy=cero(Date.now());let t=null;
    if(o.fecha!==null&&o.min!==null&&libre(enDia(o.fecha,Math.round(o.min/15)*15)))t=enDia(o.fecha,Math.round(o.min/15)*15);
    const pedida=o.min!==null,ex=t!==null;if(!ex)t=huecos(Math.max(o.fecha||0,suma(hoy,o.fecha===hoy?0:1)),o.min===null?660:o.min,1)[0];if(!t)return di('No encontré horarios libres en los próximos 30 días.');
    pide(`${pedida&&!ex?'Esa hora no está libre. ':''}¿Agendo a ${i.n} para ${i.que.toLowerCase()} el ${largo(t)} a las ${hm(minDe(t))}?`,()=>{E.hoy.sol=E.hoy.sol.filter(x=>x.n!==o.nombre);const id=Date.now(),p=i.n.split(' ');E.citas.push({id,pac:0,quien:p[0]+' '+p[1][0]+'.',t,dur:DUR,que:i.que});nueva=id;semana=lunesDe(t);return `Listo. ${p[0]} tiene cita el ${largo(t)} a las ${hm(minDe(t))}.`})},
  agendar(o){vista='agenda';const saltar=(miCita()||{}).id,hoy=cero(Date.now()),ofrece=(t,l)=>{if(!l.length)return di('No encontré horarios libres en los próximos 30 días.');opc={l};semana=lunesDe(l[0]);di(t+' '+l.map((x,i)=>`${i+1}, ${largo(x)} a las ${hm(minDe(x))}`).join('. ')+'. Di el número.',t+' Elige un horario:')};
    if(o.fecha!==null&&o.fecha>suma(hoy,366))return di('Solo puedo agendar dentro del próximo año.');
    if(o.min===null)return ofrece('Tengo estos horarios.',huecos(o.fecha||suma(hoy,1),null,3,saltar));
    let f=o.fecha;if(f===null)f=enDia(hoy,o.min)>Date.now()?hoy:suma(hoy,1);const min=Math.round(o.min/15)*15,t=enDia(f,min),a=abre(f);
    if(libre(t,saltar))return agenda(t);
    ofrece(t<=Date.now()?'Esa hora ya pasó.':!a?`El ${DIA[new Date(f).getDay()]} no abrimos.`:min<a[0]||min+DUR>a[1]?`Ese día atendemos de ${hm(a[0])} a ${hm(a[1])}.`:`El ${largo(f)} a las ${hm(min)} está ocupado.`,huecos(Math.max(f,hoy),min,3,saltar))},
  opcion(o){if(!opc||!opc.l[o.n-1])return di('Esa opción no está. Di uno de los números en pantalla.');agenda(opc.l[o.n-1])},
  cancelarCita(){vista='agenda';const c=miCita();if(!c)return di(`${yo().nombre} no tiene una cita próxima.`);semana=lunesDe(c.t);pide(`¿Cancelo la cita de ${yo().nombre} del ${largo(c.t)} a las ${hm(minDe(c.t))}?`,()=>{E.citas=E.citas.filter(x=>x.id!==c.id);return 'Cita cancelada.'})},
  pago(o){vista='cuenta';const rep=yo().pagos.some(x=>x.monto===o.monto&&Date.now()-x.f<6e5);pide(rep?`Ya registraste un pago de ${dinero(o.monto)} hace unos minutos. ¿Registro otro igual, ${o.metodo.toLowerCase()}?`:`¿Registro un pago de ${dinero(o.monto)}, ${o.metodo.toLowerCase()}?`,()=>{yo().pagos.push({monto:o.monto,metodo:o.metodo,f:Date.now()});const s=cuentas(yo()).saldo;return s<0?`Pago registrado. Quedan ${dinero(-s)} a favor.`:`Pago registrado. Falta por pagar ${dinero(s)}.`})},
  nota(o){vista='ficha';const t=o.texto[0].toUpperCase()+o.texto.slice(1);pide(`Nota: “${t}”. ¿La guardo?`,()=>{yo().notas.push({f:Date.now(),t});return 'Nota guardada.'})},
  paciente(o){const i=o.siguiente?(E.act+1)%E.pac.length:E.pac.findIndex(p=>p.nombre===o.nombre);E.act=i;turno=Math.max(turno,i);vista='ficha';lamina={z:1,x:.5,y:.5,pieza:null,num:false,inv:false};enlace='';di(`Paciente: ${yo().nombre}.${yo().alergia?' Atención, alergia a '+yo().alergia.toLowerCase()+'.':''}`)},
  llamar(){vista='sala';if(turno>=E.pac.length-1)return di('Ya no hay más turnos en espera.');turno++;di(`Turno ${E.pac[turno].codigo.replace('-',' ')}, pasa al consultorio 1.`)}
};
/* Con algo por confirmar solo se puede consultar, sumar hallazgos o responder */
const LIBRES=['si','no','ver','zoom','mover','numeros','invertir','hallazgos','negado','nada','nose','faltaPieza','faltaDescuento'];
function orden(t){
  oido=t;const o=entender(t,{vista,pendiente:!!pend,opciones:!!opc,pacientes:E.pac.map(p=>p.nombre),hoy:Object.fromEntries(['sol','seg','conf','sal'].map(k=>[k,E.hoy[k].map(x=>x.n)]))});
  if(pend&&(!LIBRES.includes(o.tipo)||(o.tipo==='hallazgos'&&!pend.lista)))di('Primero confirma o cancela: '+pend.texto);
  else{if(!['opcion','nada','nose','si','no'].includes(o.tipo))opc=null;H[o.tipo](o)}
  pinta();
}

/* ---------- Conexión con el celular ---------- */
const api=async(q,c)=>{const r=await fetch('api.php'+q,c?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(c)}:{cache:'no-store'});if(!r.ok)throw Object.assign(new Error('red'),{c:r.status});return r.json()};
async function une(){
  try{const r=await api('',{a:'crear'});if(!/^[a-f0-9]{32}$/.test(r.sala))return;sala=r.sala}catch(e){return}
  const u=new URL('control.html',location.href);u.search='';u.hash='sala='+sala;const q=qrcode(0,'M');q.addData(u.href);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true});$('qr').dataset.url=u.href;$('une').hidden=false;avisa();
  let de=0;(async function lee(){try{const r=await api('?a=ordenes&sala='+sala+'&desde='+de);for(const x of r.o){de=x.i;if(x.t==='@hola'){remoto=true;$('uneTexto').textContent='Celular conectado. Toca Empezar en esta pantalla.'}else{if($('entrada'))empieza();orden(x.t)}}avisa()}catch(e){if(e.c===404){sala=null;return}}setTimeout(lee,remoto?600:1800)})();
}
function empieza(){$('entrada').remove();$('app').inert=false;di('¿Qué necesitas?');pinta()}

/* ---------- Eventos ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-di],[data-ver],#imprime');if(!b)return;if(b.id==='imprime'){print();return}const v=b.dataset.ver;if(v){oido='';opc=null;H.ver({vista:v,fecha:null});pinta()}else orden(b.dataset.di)});
voz=Voz({alParcial:t=>{$('oido').textContent=t},alEscuchar:orden,alTerminar(){document.body.classList.remove('oye');mic.setAttribute('aria-pressed','false')},alEstado:e=>{const t={permiso:'Abriendo el micrófono…',escuchando:'Te escucho…',procesando:'Un momento…'}[e];mic.dataset.estado=e;if(t&&(e!=='procesando'||!$('oido').textContent.trim()||/…$/.test($('oido').textContent)))$('oido').textContent=t},alError:t=>{if(t){$('oido').textContent='';resp=t;$('respuesta').textContent=t}}});
function habla(){if(!voz){resp='Este navegador no tiene dictado. Escribe la orden o usa Chrome.';$('respuesta').textContent=resp;$('texto').focus();return}if(voz.activo)return voz.parar();if('speechSynthesis' in window)speechSynthesis.cancel();document.body.classList.add('oye');mic.setAttribute('aria-pressed','true');voz.iniciar()}
mic.onclick=habla;
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!$('entrada')&&!e.target.closest('input,button,a')){e.preventDefault();habla()}});
$('barra').onsubmit=e=>{e.preventDefault();const t=$('texto').value.trim();$('texto').value='';if(t)orden(t)};
$('sonido').onclick=()=>{hablar=!hablar;$('sonido').setAttribute('aria-pressed',hablar);$('sonido').textContent=hablar?'Voz activada':'Voz apagada';if(!hablar&&'speechSynthesis' in window)speechSynthesis.cancel()};
$('empezar').onclick=empieza;
addEventListener('resize',encuadra);
const tic=()=>{const d=new Date();$('hora').textContent=hm(d.getHours()*60+d.getMinutes());$('dia').textContent=largo(d)};tic();setInterval(tic,5000);
pinta();if(location.protocol.startsWith('http'))une();
})();
