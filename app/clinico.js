/* Herramientas odontológicas: panel por pieza, revisión de encías e historial de la boca. */
(function(){
'use strict';
const D=window.NuviaDatos,{api,esc,refresca,entrada}=D.util,$=i=>document.getElementById(i);
const fecha=t=>new Date(t).toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'});
const pac=()=>{const E=Nuvia.estado();return E.pac[E.act]},edita=()=>D.puede('clinico.editar');
const error=x=>{if(x.tipo==='sesion')return entrada(x.message);Nuvia.di(x.message)};

/* ---------- Encías ---------- */
const LADO=n=>n<30?'palatino':'lingual',TODAS=[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28,48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38];
const trabajo={};let sel=16; // trabajo[paciente]={base,datos,sucio,versiones,vieja}
const W=()=>trabajo[pac().id];
const copia=x=>JSON.parse(JSON.stringify(x||{}));
/* Sin pieza: ausente, o extraída, y sin implante */
const falta=(p,n)=>{const d=Nuvia.dib(p,n);return d.some(h=>h.tipo==='ausente')&&!d.some(h=>h.tipo==='implante'&&h.hecho)};
function resumen(d,p){let sitios=0,hondos=0,sangra=0,nic=0,piezas=0;for(const n of TODAS){const x=d[n];if(!x||falta(p,n))continue;let hay=false;for(const l of['v','l']){const y=x[l]||{};for(let i=0;i<3;i++){const s=y.s?.[i];if(s==null)continue;hay=true;sitios++;if(s>=4)hondos++;if(y.b?.[i])sangra++;if(y.r?.[i]!=null)nic=Math.max(nic,s+y.r[i])}}if(hay)piezas++}
  return{piezas,sitios,hondos,sangra,nic}}
const tres=(x,l)=>{const y=x?.[l]||{};return `<span class="tres">${[0,1,2].map(i=>{const s=y.s?.[i];return `<i class="${s>=6?'muy':s>=4?'hondo':''}${y.b?.[i]?' sang':''}">${s??'·'}</i>`}).join('')}</span>`};
const describe=(n,x)=>{if(!x)return 'sin medir';const l=[];for(const[k,t]of[['v','vestibular'],['l',LADO(n)]])if(x[k]?.s)l.push(`${t} ${x[k].s.map(s=>s??'sin medir').join(', ')}${x[k].b?.some(Boolean)?', sangra':''}`);if(x.m)l.push('movilidad '+x.m);if(x.f)l.push('furca '+x.f);return l.join('. ')||'sin medir'};
function celda(p,n,d){const x=d[n],f=falta(p,n);return `<b>${n}</b>${tres(x,n<30?'v':'l')}${Dientes.dibuja(n,f?[{tipo:'ausente',caras:[]}]:[],[],'../asistente/')}${tres(x,n<30?'l':'v')}<small>${x?.m?'M'+x.m:''}${x?.f?' F'+x.f:''}</small>`}
const cifras=(d,p)=>{const r=resumen(d,p);return `<div><span>Piezas medidas</span><strong>${r.piezas}</strong></div><div><span>Sitios que sangran</span><strong>${r.sitios?Math.round(r.sangra/r.sitios*100)+'%':'—'}</strong></div><div><span>Sitios de 4 mm o más</span><strong>${r.sitios?r.hondos+' de '+r.sitios:'—'}</strong></div>`};
D.vistas.encias=()=>{const p=pac(),w=W();if(!w)return Nuvia.subBoca()+'<p class="suave">Cargando…</p>';
  const d=w.vieja?w.vieja.datos:w.datos,ed=edita()&&!w.vieja;
  return Nuvia.subBoca()+`<div class="cifras enc-cif" id="encCif">${cifras(d,p)}</div>${w.choque?'<p class="mal" role="alert">Alguien más guardó una revisión nueva. Tu captura sigue aquí: compárala con la versión actual antes de guardar.</p>':''}${w.vieja?`<p class="avisos">Estás viendo la versión ${w.vieja.version}. <button type="button" class="b chico" id="encHoy">Volver a la actual</button></p>`:''}
  <div class="desliza encias" id="desliza"><div>${[TODAS.slice(0,16),TODAS.slice(16)].map(a=>`<div class="arco">${a.map(n=>`<button type="button" class="enc" data-enc="${n}" style="flex-grow:${Dientes.ancho(n)}" aria-pressed="${n===sel}" aria-label="Pieza ${n}: ${esc(falta(p,n)?'ausente':describe(n,d[n]))}"${falta(p,n)?' disabled':''}>${celda(p,n,d)}</button>`).join('')}</div>`).join('')}</div></div>
  ${ed?`<form class="forma ficha-enc" id="fEnc">${editor(d)}</form><div class="filas" style="margin:0"><button type="button" class="b menta" id="encGuarda"${w.sucio?'':' disabled'}>Guardar revisión</button><button type="button" class="b" id="encDeja"${w.sucio?'':' hidden'}>Descartar cambios</button></div>`:''}
  <p class="nota">Las medidas van de izquierda a derecha, como se ven en pantalla. Naranja: 4 o 5 mm. Rojo: 6 mm o más. Punto rojo: sangra. Son solo tus medidas; NUVIA no da un diagnóstico. Borrador: falta que un odontólogo revise esta herramienta.</p>
  ${w.versiones.length?`<h2 class="sep">Revisiones guardadas</h2><ul class="gente">${w.versiones.map((v,i)=>`<li><div class="q"><strong>Versión ${v.version}</strong><small>${esc(v.por)}, ${fecha(v.f)}</small></div>${i?`<button type="button" class="b chico" data-encver="${v.version}">Ver</button>`:'<span class="suave">Actual</span>'}</li>`).join('')}</ul>`:''}`};
const num=(l,k,i,v,t,mi)=>`<input type="number" inputmode="numeric" min="${mi}" max="15" step="1" data-l="${l}" data-k="${k}" data-i="${i}" value="${v??''}" aria-label="${t}, sitio ${i+1}">`;
function editor(d){const x=d[sel]||{},molar=sel%10>5,lados=[['v','Vestibular'],['l',LADO(sel)==='palatino'?'Palatino':'Lingual']];
  return `<div class="enc-cab"><button type="button" class="b chico" data-paso="-1">Anterior</button><strong>Pieza ${sel}</strong><button type="button" class="b chico" data-paso="1">Siguiente</button></div><div class="enc-lados">${lados.map(([l,t])=>{const y=x[l]||{};return `<fieldset><legend>${t}</legend><span>Sondaje</span>${[0,1,2].map(i=>num(l,'s',i,y.s?.[i],t+', sondaje',0)).join('')}<span>Recesión</span>${[0,1,2].map(i=>num(l,'r',i,y.r?.[i],t+', recesión',-5)).join('')}<span>Sangra</span>${[0,1,2].map(i=>`<label class="chk"><input type="checkbox" data-l="${l}" data-k="b" data-i="${i}"${y.b?.[i]?' checked':''} aria-label="${t}, sangra, sitio ${i+1}"></label>`).join('')}</fieldset>`}).join('')}</div><div class="par"><label>Movilidad<select data-k="m">${[0,1,2,3].map(k=>`<option value="${k}"${(x.m||0)===k?' selected':''}>${k?'Grado '+k:'Sin movilidad'}</option>`).join('')}</select></label>${molar?`<label>Furca<select data-k="f">${[0,1,2,3].map(k=>`<option value="${k}"${(x.f||0)===k?' selected':''}>${k?'Grado '+k:'Sin lesión'}</option>`).join('')}</select></label>`:''}</div>`}
function pon(n,l,k,i,v){const d=W().datos,x=d[n]=d[n]||{};if(k==='m'||k==='f'){if(v)x[k]=v;else delete x[k]}else{const y=x[l]=x[l]||{},t=y[k]=y[k]||[null,null,null];if(i===null)y[k]=v;else t[i]=v;if(y[k].every(q=>q===null||(k==='b'&&!q)))delete y[k];if(!Object.keys(y).length)delete x[l]}if(!Object.keys(x).length)delete d[n];W().sucio=true}
function refleja(){const p=pac(),d=W().datos,b=document.querySelector(`[data-enc="${sel}"]`);if(b){b.innerHTML=celda(p,sel,d);b.setAttribute('aria-label',`Pieza ${sel}: ${describe(sel,d[sel])}`)}$('encCif').innerHTML=cifras(d,p);$('encGuarda').disabled=false;$('encDeja').hidden=false}
async function carga(p,forzar){try{const r=await api('encias_ver',{id:p.id}),base=r.versiones[0]?.version||0,w=trabajo[p.id];
    if(w&&w.sucio&&!forzar){w.choque=w.base!==base;w.versiones=r.versiones;w.base=base}else if(!w||forzar||w.base!==base)trabajo[p.id]={base,datos:copia(r.datos),versiones:r.versiones,sucio:false};else return;
    if(pac()===p&&$('escena').dataset.v==='encias')Nuvia.pinta()}catch(x){error(x)}}
let vistoEn=0,vistoRev=null;
function montaEncias(e){const p=pac(),w=W();const E=Nuvia.estado();if(!w||vistoRev!==E||vistoEn!==p.id){vistoRev=E;vistoEn=p.id;carga(p)}if(!w)return;
  e.querySelectorAll('[data-enc]').forEach(b=>b.onclick=()=>{sel=+b.dataset.enc;Nuvia.pinta();$('fEnc')?.querySelector('input').focus()});
  e.querySelectorAll('[data-encver]').forEach(b=>b.onclick=async()=>{try{const v=+b.dataset.encver,r=await api('encias_ver',{id:p.id,version:v});w.vieja={version:v,datos:r.datos};Nuvia.pinta();$('escena').scrollTop=0}catch(x){error(x)}});
  if($('encHoy'))$('encHoy').onclick=()=>{w.vieja=null;Nuvia.pinta()};
  const s=$('desliza'),a=e.querySelector('[data-enc][aria-pressed=true]');if(a&&s.scrollWidth>s.clientWidth)s.scrollLeft=a.offsetLeft-s.clientWidth/2+a.offsetWidth/2;
  const f=$('fEnc');if(!f)return;f.onsubmit=x=>x.preventDefault();
  const paso=k=>{const l=TODAS.filter(n=>!falta(p,n));sel=l[(l.indexOf(sel)+k+l.length)%l.length]||sel;Nuvia.pinta();$('fEnc').querySelector('input').focus()};f.querySelectorAll('[data-paso]').forEach(b=>b.onclick=()=>paso(+b.dataset.paso));
  f.oninput=x=>{const t=x.target,k=t.dataset.k;if(!k)return;if(k==='m'||k==='f')pon(sel,null,k,null,+t.value);else if(k==='b')pon(sel,t.dataset.l,k,+t.dataset.i,t.checked?1:0);
    else{if(t.value===''&&!t.validity.badInput){pon(sel,t.dataset.l,k,+t.dataset.i,null);t.removeAttribute('aria-invalid')}else if(t.validity.valid){pon(sel,t.dataset.l,k,+t.dataset.i,+t.value);t.removeAttribute('aria-invalid')}else{t.setAttribute('aria-invalid','true');if(t.value!=='-')Nuvia.di(`Revisa la pieza ${sel}: la medida debe ir de ${t.min} a 15.`)}}refleja()};
  f.onkeydown=x=>{if(x.key==='Enter'&&x.target.type==='number'){x.preventDefault();const l=[...f.querySelectorAll('input[type=number]')],i=l.indexOf(x.target);i<l.length-1?l[i+1].focus():paso(1)}};
  $('encGuarda').onclick=()=>D.guardaEncias();$('encDeja').onclick=()=>{delete trabajo[p.id];Nuvia.pinta()}}

D.piezaEncia=()=>sel;
D.encia=o=>{const p=pac(),n=o.pieza;if(falta(p,n))return Nuvia.di(`La pieza ${n} está marcada como ausente.`);const w=W();if(!w)return carga(p).then(()=>{if(W()&&pac()===p){D.encia(o);Nuvia.pinta()}});
  w.vieja=null;sel=n;o.campo==='m'?pon(n,null,'m',null,o.valores[0]):pon(n,o.lado,o.campo,null,[...o.valores]);const L=o.lado==='v'?'vestibular':LADO(n);
  Nuvia.di(o.campo==='m'?`Pieza ${n}: ${o.valores[0]?'movilidad '+o.valores[0]:'sin movilidad'}. Sin guardar.`:o.campo==='b'?`Pieza ${n} ${L}: ${o.valores[0]?'sangra':'no sangra'}. Sin guardar.`:`Pieza ${n} ${L}${o.campo==='r'?', recesión':''}: ${o.valores.join(', ')}. Sin guardar.`)};
D.guardaEncias=()=>{const p=pac(),w=W();if(!w||!w.sucio)return Nuvia.di('No hay medidas nuevas que guardar.');if(document.querySelector('#fEnc [aria-invalid]'))return Nuvia.di('Corrige la medida marcada antes de guardar.');
  Nuvia.pide(`¿Guardo la revisión de encías de ${p.nombre}? ${resumen(w.datos,p).piezas} piezas medidas.`,()=>{manda(p,w);return 'Guardando la revisión…'});Nuvia.pinta()};
async function manda(p,w){try{await api('encias',{id:p.id,base:w.base,datos:w.datos});delete trabajo[p.id];await refresca();Nuvia.di('Revisión de encías guardada.')}catch(x){if(x.tipo==='conflicto')await carga(p);error(x)}}

/* ---------- Historial de la boca ---------- */
let hist=null,punto=null,vuelta=0;
D.vistas.boca=()=>{const p=pac();if(!hist||hist.id!==p.id||hist.de!==Nuvia.estado())return Nuvia.subBoca()+`<div id="bocaZ"><p class="suave">Cargando…</p></div>`;
  const l=hist.l,i=l.findIndex(x=>x.f===punto),x=l[i<0?0:i];if(!x)return Nuvia.subBoca()+'<p class="vacio">Todavía no hay cambios en su odontograma.</p>';const q=enFecha(p,x.f),lec=Object.keys(q.boca).some(n=>n>50)&&x.n>50;
  return Nuvia.subBoca()+`<div class="odo"><div class="desliza" id="desliza">${Nuvia.arcos(q,{},lec)}</div><aside class="hall">${Nuvia.cab('Historial',esc(p.nombre))}<p class="suave">Así estaba el ${fecha(x.f)}.</p><ul class="momentos">${l.map(y=>`<li><button type="button" data-punto="${y.f}" aria-pressed="${y===x}"><strong>${y.t.map(esc).join('<br>')}</strong><small>${fecha(y.f)}, ${esc(y.por)}</small></button></li>`).join('')}</ul></aside></div>`};
function enFecha(p,f){const boca={},plan={};for(const h of hist.r.hallazgos)if(h.f<=f&&(!h.baja||h.baja>f))(boca[h.n]=boca[h.n]||[]).push({tipo:h.tipo,caras:h.caras,...(h.vez>1?{vez:h.vez}:{})});for(const a of hist.r.avances)if(a.f<=f)plan[a.k]={e:a.e,s:a.s};return{...p,boca,plan}}
async function cargaBoca(p){const n=++vuelta,de=Nuvia.estado();try{const r=await api('boca',{id:p.id});if(n!==vuelta||pac()!==p||$('escena').dataset.v!=='boca')return;const m=new Map(),pone=(f,por,n,t)=>{const k=f+por;if(!m.has(k))m.set(k,{f,por,n,t:[]});m.get(k).t.push(t)};
    /* Cambiar las caras de un hallazgo da de baja uno y crea otro: se muestra como un solo cambio */
    for(const h of r.hallazgos){const nom=Nuvia.HALL[h.tipo]+` en la ${h.n}`+(h.caras.length?` (${h.caras.join(', ')})`:''),previo=r.hallazgos.some(x=>x!==h&&x.n===h.n&&x.tipo===h.tipo&&x.vez===h.vez&&x.baja===h.f);pone(h.f,h.por,h.n,(previo?'Cambió: ':'')+nom);if(h.baja&&!r.hallazgos.some(x=>x!==h&&x.n===h.n&&x.tipo===h.tipo&&x.vez===h.vez&&x.f===h.baja))pone(h.baja,h.baja_por||'',h.n,'Se quitó: '+nom)}
    for(const a of r.avances){if(a.s===a.era)continue;const k=a.k.match(/^([a-z]+)(\d\d)?/);if(k[2])pone(a.f,a.por,+k[2],`${Nuvia.CON[k[1]][0]} de la ${k[2]}: ${Nuvia.AVANCE[a.s].toLowerCase()}`)}
    hist={id:p.id,de,r,l:[...m.values()].sort((a,b)=>b.f-a.f)};if(!hist.l.some(x=>x.f===punto))punto=null;Nuvia.pinta()}catch(x){error(x)}}

/* ---------- Panel de una pieza ---------- */
let cual=null,caras=new Set();
const TIPOS=['caries','resina','endodoncia','corona','carilla','sellador','implante','extraccion','fractura','ausente'],CON_CARAS=['caries','resina'];
function abrePieza(n){cual=n;caras=new Set();pintaPieza();$('dPieza').showModal()}
function pintaPieza(){const p=pac(),n=cual,l=p.boca[n]||[],ed=edita(),frente=n%10<4,q=n/10|0,izq=[2,3,6,7].includes(q),arriba=[1,2,5,6].includes(q),cara=(k,t,z)=>`<button type="button" class="b chico cara-${z}" data-cara="${k}" aria-pressed="${caras.has(k)}">${t}</button>`;
  $('tPieza').textContent=`Pieza ${n}${n>50?', de leche':''}`;
  $('pieza').innerHTML=`<ul class="gente">${l.map(h=>{const k=Nuvia.clave(h,n),c=Nuvia.CON[h.tipo];return `<li><div class="q"><strong>${esc(Nuvia.rotulo(p,n,h))}</strong><small>${esc(h.caras.join(', '))}</small></div>${c?`<select data-av="${k}" aria-label="Avance de ${esc(c[0])}"${ed?'':' disabled'}>${Object.entries(Nuvia.AVANCE).map(([v,t])=>`<option value="${v}"${v===Nuvia.plan(p,k).s?' selected':''}>${t}</option>`).join('')}</select>`:''}${ed?`<button type="button" class="b chico" data-borra="${k}">Quitar</button>`:''}</li>`}).join('')||'<li class="suave">Sin marcas.</li>'}</ul>
  ${ed?`<h2 class="sep">Agregar</h2><p class="suave">Para caries o resina, elige primero las caras.</p><div class="caras">${cara(arriba?'vestibular':'lingual',arriba?'Vestibular':'Lingual','ar')}${cara(izq?'mesial':'distal',izq?'Mesial':'Distal','iz')}${cara('oclusal',frente?'Incisal':'Oclusal','ce')}${cara(izq?'distal':'mesial',izq?'Distal':'Mesial','de')}${cara(arriba?'lingual':'vestibular',arriba?'Palatina':'Vestibular','ab')}</div><div class="pest">${TIPOS.map(t=>`<button type="button" class="b chico" data-tipo="${t}">${{caries:'Caries',resina:'Resina existente',endodoncia:'Endodoncia',corona:'Corona',carilla:'Carilla',sellador:'Sellador',implante:'Implante',extraccion:'Extracción',fractura:'Fractura',ausente:'Ausente'}[t]}</button>`).join('')}</div><p class="suave" id="pAviso" role="status"></p>`:''}<p class="nota">Borrador: falta que un odontólogo revise esta herramienta.</p>`}
$('dPieza').onclick=e=>{const t=e.target.closest('button'),n=cual;if(!t)return;const luego=m=>{pintaPieza();if($('pAviso'))$('pAviso').textContent=m};
  if(t.dataset.cara){const k=t.dataset.cara;caras.has(k)?caras.delete(k):caras.add(k);t.setAttribute('aria-pressed',caras.has(k))}
  else if(t.dataset.tipo){if(D.guardando)return;const k=t.dataset.tipo;Nuvia.marca(n,k,CON_CARAS.includes(k)?[...caras]:[]);caras.clear();luego('')}
  else if(t.dataset.borra){if(D.guardando)return;if(!t.dataset.seguro){t.dataset.seguro=1;t.textContent='Toca otra vez';return}Nuvia.borra(n,t.dataset.borra);luego('Quitado. Puedes decir “deshacer”.')}};
$('dPieza').onchange=e=>{const k=e.target.dataset.av;if(k&&!D.guardando){Nuvia.avance(k,e.target.value);pintaPieza()}};
D.cierra=()=>{if($('dPieza').open)$('dPieza').close()};
/* El resultado del guardado se muestra también dentro del panel */
new MutationObserver(()=>{if($('dPieza').open){pintaPiezaSuave()}}).observe($('respuesta'),{childList:true,characterData:true,subtree:true});
function pintaPiezaSuave(){const a=$('pAviso');if(D.guardando){if(a)a.textContent='Guardando…';return}const s=[...caras];pintaPieza();caras=new Set(s);if($('pAviso'))$('pAviso').textContent=$('respuesta').textContent}

D.montaClin=(v,e)=>{
  if(v==='encias')montaEncias(e);
  if(v==='boca'){const p=pac();if(!hist||hist.id!==p.id||hist.de!==Nuvia.estado())cargaBoca(p);e.querySelectorAll('[data-punto]').forEach(b=>b.onclick=()=>{punto=+b.dataset.punto;const y=e.querySelector('.hall').scrollTop;Nuvia.pinta();$('escena').querySelector('.hall').scrollTop=y})}
  if(v==='odontograma')e.querySelectorAll('.muela').forEach(b=>b.onclick=()=>{if(Nuvia.ocupado())return Nuvia.di('Primero confirma o cancela lo que está pendiente.');abrePieza(+b.dataset.n)})};
D.sinGuardar=()=>Object.values(trabajo).some(w=>w.sucio);
addEventListener('beforeunload',e=>{if(D.sinGuardar())e.preventDefault()});
})();
