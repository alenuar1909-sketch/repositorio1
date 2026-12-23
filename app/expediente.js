/* Expediente del paciente: historia clínica, notas, documentos, consentimientos y visor de sus radiografías. */
(function(){
'use strict';
const D=window.NuviaDatos;const{api,forma,esc,azar,refresca,entrada}=D.util,$=i=>document.getElementById(i);
const fecha=t=>new Date(t).toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'}),dia=s=>s?new Date(s+'T12:00').toLocaleDateString('es-MX',{dateStyle:'medium'}):'';
const hoy=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const SINO={si:'Sí',no:'No',nose:'No sabe'},MAX=15*1048576;
const PES=[['historia','Historia clínica'],['notas','Notas'],['consentimientos','Consentimientos'],['documentos','Documentos']];
let pes='historia',formato=null,vuelta=0,firmando=null;const borradores={};
const pac=()=>{const E=Nuvia.estado();return E.pac[E.act]},edita=()=>D.puede('clinico.editar');
const falla=(z,x)=>{if(x.tipo==='sesion')return entrada(x.message);if(z.isConnected)z.innerHTML=`<p class="mal" role="alert">${esc(x.message)}</p>`};
addEventListener('beforeunload',e=>{if(Object.keys(borradores).length||firmando)e.preventDefault()});

/* ---------- Archivos ---------- */
const copias=new Map();
async function trae(id){if(copias.has(id))return copias.get(id);let r;try{r=await fetch('archivo.php?id='+id,{cache:'no-store'})}catch(e){throw new Error('No se pudo cargar. Revisa tu internet.')}if(!r.ok){const j=await r.json().catch(()=>({}));throw Object.assign(new Error(j.error||'No se pudo cargar.'),{tipo:j.tipo})}
  const u=URL.createObjectURL(await r.blob());copias.set(id,u);if(copias.size>8){const[k,v]=copias.entries().next().value;URL.revokeObjectURL(v);copias.delete(k)}return u}
async function manda(p,f,tipo,nombre,tomada,uid){
  if(!f||!f.size)throw new Error('Elige un archivo.');if(f.size>MAX)throw new Error('El archivo pesa más de 15 MB.');let r,j;
  try{r=await fetch('archivo.php',{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Nuvia':'1','X-Datos':encodeURIComponent(JSON.stringify({pac:p,uid,tipo,nombre,tomada,yo:D.yo.id}))},body:f});j=await r.json()}catch(e){throw new Error('Se cortó la conexión. Vuelve a tocar Guardar: no se duplicará.')}
  if(!r.ok)throw Object.assign(new Error(j.error),{tipo:j.tipo})}
const subir=tipos=>`<form class="forma" id="fSube"><div class="par"><label>Archivo<input type="file" name="f" required accept="${tipos==='documento'?'application/pdf,image/jpeg,image/png,image/webp':'image/jpeg,image/png,image/webp'}"></label>${tipos==='documento'?'':'<label>Tipo<select name="tipo"><option value="radiografia">Radiografía</option><option value="foto">Foto clínica</option></select></label>'}</div><div class="par"><label>Nombre<input name="nombre" maxlength="160" required placeholder="${tipos==='documento'?'Por ejemplo, estudio de sangre':'Por ejemplo, panorámica'}"></label><label>Fecha en que se tomó<input type="date" name="tomada" required value="${hoy()}" max="${hoy()}"></label></div><p class="suave">Hasta 15 MB.</p><p class="mal" role="alert"></p><div class="filas" style="margin:0"><button class="b menta">Guardar</button><button type="button" class="b" id="noSube">Cancelar</button></div></form>`;
function montaSubir(p,tipo,listo){const f=$('fSube');if(!f)return;const uid=azar();$('noSube').onclick=()=>{subiendo=false;Nuvia.pinta()};forma(f,async()=>{await manda(p.id,f.f.files[0],tipo||f.tipo.value,f.nombre.value,f.tomada.value,uid);subiendo=false;listo&&listo(uid);await refresca();Nuvia.di('Archivo guardado.')})}
/* Pide un motivo antes de anular algo. Nada se borra de verdad. */
function motivo(titulo,hacer){const d=$('dMotivo');$('tMotivo').textContent=titulo;const f=$('fMotivo');f.reset();f.querySelector('.mal').textContent='';forma(f,async x=>{await hacer(x.motivo);d.close();await refresca()});d.showModal()}

/* ---------- Radiografías y fotos ---------- */
let placa=null,subiendo=false;
const actual=p=>p.placas.find(x=>x.id===placa)||p.placas[0];
D.hayPlaca=p=>!!(p&&p.placas&&p.placas.length);
D.placa=p=>{const x=actual(p);window.Radiografia=null;
  if(subiendo&&edita())return `<header class="cab"><h1>Agregar imagen</h1><p>${esc(p.nombre)}</p></header>`+subir('imagen');
  const mas=edita()?'<button type="button" class="b chico" id="subePlaca">Agregar imagen</button>':'';
  if(!x)return `<header class="cab"><h1>Radiografías</h1><p>${esc(p.nombre)}</p></header><p class="vacio">Este paciente todavía no tiene radiografías ni fotos.</p><div>${mas}</div>`;
  window.Radiografia={url:copias.get(x.id)||'',W:x.w,H:x.h,P:{}};
  return `<div class="placa"><div class="mueve" id="mueve"><img id="rx" alt="${esc(x.nombre)}"><div id="marcas"></div></div><p class="etq">${esc(x.nombre)}, ${dia(x.f)}</p><p class="etq zoomx" id="zoomx"></p></div><div class="pest" role="group" aria-label="Imágenes">${p.placas.map(y=>`<button type="button" class="b chico" data-placa="${y.id}" aria-pressed="${y===x}">${esc(y.nombre)}<small>${dia(y.f)}</small></button>`).join('')}${mas}${edita()?'<button type="button" class="b chico" id="quitaPlaca">Retirar esta imagen</button>':''}</div>`};
function montaPlaca(e){const p=pac(),x=actual(p);
  e.querySelectorAll('[data-placa]').forEach(b=>b.onclick=()=>{placa=b.dataset.placa;Nuvia.centra();Nuvia.pinta()});
  if($('subePlaca'))$('subePlaca').onclick=()=>{subiendo=true;Nuvia.pinta()};montaSubir(p,'',id=>{placa=id;Nuvia.centra()});
  if($('quitaPlaca'))$('quitaPlaca').onclick=()=>motivo(`Retirar “${x.nombre}” de ${p.nombre}`,m=>api('archivo_anular',{id:x.id,motivo:m}));
  const i=$('rx');if(i&&!copias.has(x.id))trae(x.id).then(u=>{if(i.isConnected){Radiografia.url=u;i.src=u}},err=>{if(err.tipo==='sesion')return entrada(err.message);if(i.isConnected)Nuvia.di(err.message)})}

/* ---------- Expediente ---------- */
D.pes=k=>{pes=k};
D.vistas.expediente=()=>`<header class="cab"><h1>Expediente</h1><p>${esc(pac().nombre)}</p></header><div class="pest" role="group" aria-label="Partes del expediente">${PES.map(([k,t])=>`<button type="button" class="b chico" data-exp="${k}" aria-pressed="${k===pes}">${t}</button>`).join('')}</div><div id="exp"><p class="suave">Cargando…</p></div>`;
const campo=(c,v)=>{const n=`name="${c.k}"`;
  if(c.tipo==='sino')return `<fieldset class="sino"><legend>${esc(c.t)}</legend>${Object.entries(SINO).map(([k,t])=>`<label><input type="radio" ${n} value="${k}"${v===k?' checked':''}><span>${t}</span></label>`).join('')}</fieldset>`;
  if(c.tipo==='opcion')return `<label>${esc(c.t)}<select ${n}><option value="">Sin contestar</option>${c.l.map(o=>`<option${o===v?' selected':''}>${o}</option>`).join('')}</select></label>`;
  return c.tipo==='area'?`<label class="ancho">${esc(c.t)}<textarea ${n} maxlength="4000" rows="2">${esc(v)}</textarea></label>`:`<label>${esc(c.t)}<input ${n} maxlength="300" value="${esc(v)}"></label>`};
const lee=(h,c)=>{const v=h[c.k];return v?c.tipo==='sino'?SINO[v]:v:''};
const lectura=h=>formato.historia.map(s=>{const l=s.c.filter(c=>h[c.k]);return l.length?`<h2>${esc(s.t)}</h2><dl class="datos">${l.map(c=>`<div><dt>${esc(c.t)}</dt><dd>${esc(lee(h,c))}</dd></div>`).join('')}</dl>`:''}).join('');
async function monta(z){
  const p=pac(),n=++vuelta;const[x,f]=await Promise.all([api('expediente',{id:p.id}),formato||fetch('formato.json?v=1').then(r=>r.json())]);formato=f;if(n!==vuelta||!z.isConnected||pac()!==p)return;PARTES[pes](z,p,x)}
const PARTES={
historia(z,p,x){const h=x.historia||{},base=x.versiones.length?x.versiones[0].version:0,b=borradores[p.id],v=b?b.d:h;
  const pie=x.versiones.length?`<h2 class="sep">Versiones</h2><ul class="gente">${x.versiones.map(y=>`<li><div class="q"><strong>Versión ${y.version}</strong><small>${esc(y.por)}, ${fecha(y.f)}</small></div>${y.version===base?'<span class="suave">Actual</span>':`<button type="button" class="b chico" data-version="${y.version}">Ver</button>`}</li>`).join('')}</ul>`:'';
  if(!edita())z.innerHTML=(x.historia?lectura(h):'<p class="vacio">Todavía no hay historia clínica.</p>')+pie;
  else z.innerHTML=`<p class="nota">${esc(formato.nota)} Lo que dejes sin contestar se guarda como “sin contestar”, no como “no”.</p>${b&&b.base!==base?'<p class="mal" role="alert">Alguien más guardó una versión nueva. Tu borrador sigue aquí: revisa la versión actual abajo antes de guardar.</p>':''}<form id="fHis" class="forma his">${formato.historia.map(s=>`<section><h2>${esc(s.t)}</h2><div class="campos">${s.c.map(c=>campo(c,v[c.k]||'')).join('')}</div></section>`).join('')}<div class="guardaya"><p class="mal" role="alert"></p><p class="suave" id="sucio">${b?'Tienes cambios sin guardar.':''}</p><button class="b menta">Guardar historia</button><button type="button" class="b" id="deja"${b?'':' hidden'}>Descartar cambios</button>${x.historia?'<button type="button" class="b" id="impHis">Imprimir expediente</button>':''}</div></form>${pie}`;
  const f=$('fHis');if(f){f.querySelectorAll('.sino input').forEach(i=>{i.onpointerdown=()=>{i.dataset.ya=i.checked?1:''};i.onclick=()=>{if(i.dataset.ya){i.checked=false;i.dataset.ya='';f.dispatchEvent(new Event('input'))}}});
    f.oninput=()=>{borradores[p.id]={d:Object.fromEntries(new FormData(f)),base:borradores[p.id]?.base??base};$('sucio').textContent='Tienes cambios sin guardar.';$('deja').hidden=false};
    $('deja').onclick=()=>{delete borradores[p.id];Nuvia.pinta()};
    forma(f,async d=>{const era=borradores[p.id];try{await api('historia',{id:p.id,base:era&&era.base===base?era.base:base,datos:d})}catch(e){if(e.tipo==='conflicto'){await refresca();Nuvia.di('Alguien más guardó una versión nueva. Tu borrador sigue aquí.')}throw e}delete borradores[p.id];await refresca();Nuvia.di('Historia guardada como versión nueva.')});
    if($('impHis'))$('impHis').onclick=()=>imprime(p,x)}
  z.querySelectorAll('[data-version]').forEach(b=>b.onclick=async()=>{try{const y=await api('historia_version',{id:p.id,version:+b.dataset.version});$('tVer').textContent='Versión '+b.dataset.version;$('verTexto').innerHTML=lectura(y.datos);$('dVer').showModal()}catch(e){Nuvia.di(e.message)}})},
notas(z,p,x){const lin=[...x.notas.map(n=>({f:n.f,n})),...x.citas.map(c=>({f:c.f,c}))].sort((a,b)=>b.f-a.f);z.innerHTML=`${edita()?`<form class="forma" id="fNota"><label>Nota nueva<textarea name="texto" rows="3" maxlength="4000" required></textarea></label><p class="mal" role="alert"></p><div><button class="b menta">Guardar nota</button></div></form>`:''}<ul class="lista notas">${lin.map(({n,c})=>c?`<li><small>${fecha(c.f)}${c.doctor?', '+esc(c.doctor):''}</small><p>${c.estado==='falto'?'No vino a su cita':'Consulta'}: ${esc(c.que)}</p></li>`:`<li class="${n.baja?'anulada':''}"><small>${fecha(n.f)}, ${esc(n.por)}</small><p>${esc(n.t)}</p>${n.baja?`<small>Anulada por ${esc(n.baja_por||'')}, ${fecha(n.baja)}${n.motivo?' · Motivo: '+esc(n.motivo):''}</small>`:edita()?`<button type="button" class="b chico" data-nota="${n.id}">Anular</button>`:''}</li>`).join('')||'<li>Todavía no hay notas.</li>'}</ul><p class="nota">Una nota guardada no se edita. Si tiene un error, anúlala y escribe otra: la anterior queda visible.</p>`;
  const f=$('fNota'),k='n'+p.id;if(f){const id=borradores[k]?.id||azar();f.texto.value=borradores[k]?.t||'';f.oninput=()=>{if(f.texto.value.trim())borradores[k]={id,t:f.texto.value};else delete borradores[k]};forma(f,async d=>{await api('nota_nueva',{pac:p.id,id,texto:d.texto});delete borradores[k];await refresca();Nuvia.di('Nota guardada.')})}
  z.querySelectorAll('[data-nota]').forEach(b=>b.onclick=()=>motivo('Anular nota de '+p.nombre,m=>api('nota_anular',{pac:p.id,id:b.dataset.nota,motivo:m})))},
documentos(z,p,x){const l=x.archivos.filter(a=>a.tipo==='documento'),com=D.puedeCompartir();z.innerHTML=(subiendo&&edita()?subir('documento'):edita()?'<div><button type="button" class="b menta" id="subeDoc">Agregar documento</button></div>':'')+(l.length>5?'<div class="busca"><input type="search" id="qDoc" placeholder="Buscar documento" aria-label="Buscar documento"></div>':'')+`<ul class="gente">${l.map((a,i)=>`<li data-doc="${esc(a.nombre.toLowerCase())}"><div class="q"><strong>${esc(a.nombre)}</strong><small>${dia(a.tomada)} · ${esc(a.por)} · ${a.bytes<1e6?Math.max(1,Math.round(a.bytes/1024))+' KB':(a.bytes/1048576).toFixed(1)+' MB'}</small></div>${a.mime==='application/pdf'?'':`<button type="button" class="b chico" data-mira="${i}">Ver</button>${edita()?`<button type="button" class="b chico" data-lee="${i}">Leer texto</button>`:''}`}${com?`<button type="button" class="b chico" data-comparte="${i}">Compartir</button>`:''}<a class="b chico" href="archivo.php?id=${a.id}&baja=1" download>Descargar</a>${edita()?`<button type="button" class="b chico" data-quita="${a.id}">Retirar</button>`:''}</li>`).join('')||'<li class="suave">Todavía no hay documentos. Las radiografías están en su propia pestaña.</li>'}</ul>`;
  if($('qDoc'))$('qDoc').oninput=e=>{const q=e.target.value.toLowerCase().trim();z.querySelectorAll('[data-doc]').forEach(l=>{l.hidden=!l.dataset.doc.includes(q)})};
  z.querySelectorAll('[data-mira]').forEach(b=>b.onclick=async()=>{const a=l[b.dataset.mira];try{const u=await trae(a.id);$('tVer').textContent=a.nombre;$('verTexto').innerHTML=`<img src="${u}" alt="${esc(a.nombre)}" style="width:100%;border-radius:14px">`;$('dVer').showModal()}catch(e){Nuvia.di(e.message)}});z.querySelectorAll('[data-lee]').forEach(b=>b.onclick=()=>D.leeDoc(p,l[b.dataset.lee]));z.querySelectorAll('[data-comparte]').forEach(b=>b.onclick=()=>D.comparteDoc(p,l[b.dataset.comparte]));
  if($('subeDoc'))$('subeDoc').onclick=()=>{subiendo=true;Nuvia.pinta()};montaSubir(p,'documento');
  z.querySelectorAll('[data-quita]').forEach(b=>b.onclick=()=>motivo('Retirar documento de '+p.nombre,m=>api('archivo_anular',{id:b.dataset.quita,motivo:m})))},
consentimientos(z,p,x){z.innerHTML=`${edita()?'<div><button type="button" class="b menta" id="firma">Firmar consentimiento</button></div>':''}<ul class="gente">${x.consentimientos.map((k,i)=>`<li><div class="q"><strong>${esc(k.titulo)}</strong><small>Firmó ${esc(k.firmante)} (${esc(k.relacion.toLowerCase())}), ${fecha(k.f)}</small>${k.revocado?`<small class="mal">Retirado el ${fecha(k.revocado)} · Motivo: ${esc(k.motivo)}</small>`:''}</div><button type="button" class="b chico" data-con="${i}">Ver</button>${edita()&&!k.revocado?`<button type="button" class="b chico" data-revoca="${k.id}">Retirar</button>`:''}</li>`).join('')||'<li class="suave">Todavía no hay consentimientos firmados.</li>'}</ul>`;
  if($('firma'))$('firma').onclick=()=>firma(p).catch(e=>Nuvia.di(e.message));
  z.querySelectorAll('[data-con]').forEach(b=>b.onclick=async()=>{const k=x.consentimientos[b.dataset.con];try{const u=await trae(k.firma);$('tVer').textContent=k.titulo;$('verTexto').innerHTML=hojaCon(k,u)+'<div class="filas"><button type="button" class="b" id="impCon">Imprimir</button></div>';$('impCon').onclick=()=>papel(`<h1>${esc(k.titulo)}</h1>${hojaCon(k,u)}`);$('dVer').showModal()}catch(e){Nuvia.di(e.message)}});
  z.querySelectorAll('[data-revoca]').forEach(b=>b.onclick=()=>motivo('Retirar consentimiento de '+p.nombre,m=>api('consentimiento_revocar',{id:b.dataset.revoca,motivo:m})))}
};
const hojaCon=(k,u)=>`<p class="legal">${esc(k.texto)}</p><img class="trazo" src="${u}" alt="Firma de ${esc(k.firmante)}"><p>${esc(k.firmante)}, ${esc(k.relacion.toLowerCase())}<br>${fecha(k.f)} · Registró: ${esc(k.por)}</p>${k.revocado?`<p><strong>Retirado el ${fecha(k.revocado)} · Motivo: ${esc(k.motivo)}</strong></p>`:''}<p class="huella">Código de verificación: ${k.huella}</p>`;
async function papel(h){$('papel').innerHTML=h;await Promise.all([...$('papel').querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));print()}
function imprime(p,x){papel(`<h1>Expediente clínico</h1><p>${esc(D.clinica)}, ${fecha(Date.now())}</p><h2>${esc(p.nombre)}</h2><p>${[p.nacimiento&&'Nacimiento: '+dia(p.nacimiento),p.telefono&&'Teléfono: '+p.telefono,'Alergias: '+(p.alergia||'ninguna registrada')].filter(Boolean).map(esc).join('<br>')}</p><p>Historia clínica, versión ${x.versiones[0].version}: ${esc(x.versiones[0].por)}, ${fecha(x.versiones[0].f)}</p>${lectura(x.historia)}<h2>Notas</h2>${x.notas.map(n=>`<p>${fecha(n.f)}, ${esc(n.por)}${n.baja?' (anulada'+(n.motivo?': '+esc(n.motivo):'')+')':''}<br>${esc(n.t)}</p>`).join('')||'<p>Sin notas.</p>'}`)}

/* ---------- Firma ---------- */
async function firma(p){
  const{l}=await api('formatos'),d=$('dFirma'),f=$('fFirma'),cv=$('trazo'),g=cv.getContext('2d'),uid=azar();let trazos=0;
  f.reset();f.querySelector('.mal').textContent='';f.formato.innerHTML=l.map(x=>`<option value="${x.id}"${x.revisado?'':' disabled'}>${esc(x.titulo)}${x.revisado?'':' (borrador sin revisar)'}</option>`).join('');const buenos=l.filter(x=>x.revisado);
  $('tFirma').textContent='Consentimiento de '+p.nombre;$('sinFormato').hidden=!!buenos.length;$('conFormato').hidden=!buenos.length;if(buenos.length)f.formato.value=buenos[0].id;f.firmante.value=p.nombre;
  const llena=()=>{const x=l.find(x=>x.id===+f.formato.value);if(!x)return;const q={clinica:D.clinica,fecha:new Date().toLocaleDateString('es-MX',{dateStyle:'long'}),paciente:p.nombre,odontologo:D.persona,tratamiento:f.tratamiento.value.trim()};$('pideTrat').hidden=!x.texto.includes('{tratamiento}');f.tratamiento.required=x.texto.includes('{tratamiento}');$('textoCon').textContent=x.texto.replace(/\{([a-z]+)\}/g,(m,k)=>q[k]||(k==='tratamiento'?'__________':m))};
  const limpia=()=>{g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);trazos=0};limpia();
  /* Si el texto cambia después de firmar, la firma ya no vale */
  f.formato.onchange=()=>{llena();limpia()};f.tratamiento.oninput=()=>{llena();if(trazos)limpia()};llena();$('otraFirma').onclick=limpia;
  const en=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
  cv.onpointerdown=e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);g.strokeStyle='#000';g.lineWidth=4;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(...en(e));cv.onpointermove=m=>{g.lineTo(...en(m));g.stroke();trazos++}};cv.onpointerup=cv.onpointercancel=()=>{cv.onpointermove=null};
  forma(f,async x=>{if(trazos<5)throw new Error('Falta la firma.');await api('consentimiento',{pac:p.id,uid,formato:+f.formato.value,texto:$('textoCon').textContent,firmante:x.firmante,relacion:x.relacion,firma:cv.toDataURL('image/png')});firmando=null;d.close();await refresca();Nuvia.di('Consentimiento guardado.')});
  firmando=p.id;d.onclose=()=>{firmando=null};d.showModal();
}

/* ---------- Formatos de la clínica ---------- */
D.formatos=async z=>{const{l}=await api('formatos');if(!z.isConnected)return;
  z.innerHTML=`<p class="suave">Los textos que trae NUVIA son borradores. Pide a tu odontólogo y a un abogado que los revisen. Solo se pueden firmar los que marques como revisados.</p>${[...l,{id:0,titulo:'',texto:''}].map(x=>`<details class="formato"><summary>${x.id?esc(x.titulo):'Agregar formato'}<small>${!x.id?'':x.revisado?'Revisado el '+fecha(x.revisado):'Borrador sin revisar'}</small></summary><form class="forma" data-id="${x.id}"><label>Título<input name="titulo" maxlength="160" required value="${esc(x.titulo)}"></label><label>Texto<textarea name="texto" rows="14" maxlength="12000" required>${esc(x.texto)}</textarea><small>Se llenan solos: {clinica}, {fecha}, {paciente}, {odontologo} y {tratamiento}.</small></label><label class="marca-ok"><input type="checkbox" name="revisado"${x.revisado?' checked':''}> Un profesional ya revisó este texto y se puede usar</label><p class="mal" role="alert"></p><div><button class="b menta">Guardar formato</button></div></form></details>`).join('')}`;
  z.querySelectorAll('form').forEach(f=>{f.texto.oninput=()=>{f.revisado.checked=false};forma(f,async d=>{const raro=(d.texto.match(/\{[a-z]+\}/g)||[]).find(k=>!['{clinica}','{fecha}','{paciente}','{odontologo}','{tratamiento}'].includes(k));if(raro)throw new Error(`No conozco ${raro}. Quítalo o corrígelo.`);await api('formato',{...(+f.dataset.id?{id:+f.dataset.id}:{}),titulo:d.titulo,texto:d.texto,revisado:!!d.revisado});await D.formatos(z);Nuvia.di('Formato guardado.')})})};

D.motivo=motivo;D.traeArchivo=trae;D.pasaPlaca=d=>{const p=pac(),i=p.placas.indexOf(actual(p));placa=p.placas[(i+d+p.placas.length)%p.placas.length].id};D.papel=papel;
let ultimo='';
D.montaExp=(v,e)=>{D.montaClin(v,e);const llave=v+(pac()?.id||'')+pes;if(ultimo&&ultimo!==llave&&subiendo){subiendo=false;ultimo=llave;return Nuvia.pinta()}ultimo=llave;
  if(v==='radiografia')montaPlaca(e);
  if(v==='expediente'){e.querySelectorAll('[data-exp]').forEach(b=>b.onclick=()=>{pes=b.dataset.exp;Nuvia.pinta()});const z=$('exp');monta(z).catch(x=>falla(z,x))}};
/* Mientras se llena o se firma algo, la pantalla no se actualiza sola */
D.escribiendo=()=>!!document.querySelector('dialog[open]')||subiendo||!!$('escena').querySelector('details[open]');
})();
