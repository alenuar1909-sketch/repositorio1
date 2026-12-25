/* NUVIA con datos reales: entrada, guardado en el servidor, pacientes y administración de la clínica. */
(function(){
'use strict';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const azar=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join('');
const limpio=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const PUESTOS={gerente:'Gerente',odontologo:'Odontólogo',asistente:'Asistente dental',recepcion:'Recepción',finanzas:'Finanzas'};
const MODULOS={pacientes:'Pacientes',clinico:'Expediente y odontograma',presupuesto:'Presupuestos',pagos:'Pagos',agenda:'Agenda',gastos:'Gastos',inventario:'Inventario',laboratorio:'Laboratorio',reportes:'Reportes'},HACER={ver:'ver',editar:'editar',registrar:'registrar',anular:'anular'};
const CONCEPTOS={caries:'Resina por caries',endodoncia:'Endodoncia',corona:'Corona de porcelana',implante:'Implante',extraccion:'Extracción',sellador:'Sellador',carilla:'Carilla',limpieza:'Limpieza',blanqueamiento:'Blanqueamiento',guarda:'Guarda oclusal'};

const CUENTA=['entrar','salir','invitacion','aceptar','instalar'];
async function api(a,datos){
  let r,j;try{r=await fetch('api.php',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-Nuvia':'1'},body:JSON.stringify({a,...datos,...(D.yo&&!CUENTA.includes(a)?{yo:D.yo.id}:{})}),signal:AbortSignal.timeout(20000)});j=await r.json()}
  catch(e){throw Object.assign(new Error('Sin conexión. Revisa tu internet e inténtalo otra vez.'),{tipo:'red'})}
  if(j.tipo==='sucursal'){location.reload();return new Promise(()=>{})}
  if(!r.ok)throw Object.assign(new Error(j.error||'Algo falló.'),{tipo:j.tipo,http:r.status});return j;
}
/* Formularios: junta los campos, evita el doble envío y muestra el error junto al botón */
function forma(f,hacer){f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button:not([type=button])'),mal=f.querySelector('.mal');if(b.disabled)return;b.disabled=true;mal.textContent='';
  try{await hacer(Object.fromEntries(new FormData(f)))}catch(x){if(x.tipo==='sesion')return entrada(x.message);mal.textContent=x.message}finally{b.disabled=false}}}
const enlaceDe=t=>new URL('./#invita='+t,location.href).href;
const cajaEnlace=(t,n)=>`<div class="enlace-nuevo" role="status"><strong>Enlace para ${esc(n)}</strong><p class="suave">Mándaselo solo a esa persona. Con él crea su contraseña. Sirve una vez y vence en 3 días. No lo volverás a ver.</p><input readonly value="${esc(enlaceDe(t))}" aria-label="Enlace"><div><button type="button" class="b menta" data-copia>Copiar enlace</button></div></div>`;
document.addEventListener('click',async e=>{const c=e.target.closest('[data-copia]');if(c){const i=c.closest('.enlace-nuevo').querySelector('input');i.select();try{await navigator.clipboard.writeText(i.value);c.textContent='Copiado'}catch(x){c.textContent='Cópialo del cuadro'}}if(e.target.closest('[data-cierra]'))e.target.closest('dialog').close()});

/* ---------- Entrada ---------- */
const caja=h=>{$('app').hidden=true;$('acceso').hidden=false;$('caja').innerHTML='<p class="marca">nuvia<i></i></p>'+h};
function entrada(aviso){
  if(window.Nuvia){location.reload();return} // la sesión terminó con el sistema abierto: se limpia todo de la pantalla
  caja(`<h1>Entra a tu clínica</h1>${aviso?`<p class="suave" role="status">${esc(aviso)}</p>`:''}<form class="forma" id="fEntra"><label>Correo<input type="email" name="correo" autocomplete="username" required></label><label>Contraseña<input type="password" name="clave" autocomplete="current-password" required></label><p class="mal" role="alert"></p><button class="b menta grande">Entrar</button></form><p class="nota">¿Olvidaste tu contraseña? Pide un enlace nuevo al gerente de tu clínica.</p>`);
  forma($('fEntra'),async d=>{await api('entrar',d);await abre()});$('fEntra').correo.focus();
}
async function invitado(token){
  try{const i=await api('invitacion',{token});
    caja(`<h1>Hola, ${esc(i.nombre)}</h1><p>${i.clinica?'Crea tu contraseña para entrar a '+esc(i.clinica)+'.':'Crea tu contraseña.'}</p><form class="forma" id="fCrea"><label>Correo<input type="email" name="correo" autocomplete="username" value="${esc(i.correo)}" readonly></label><label>Contraseña<input type="password" name="clave" autocomplete="new-password" minlength="10" required><small>Al menos 10 caracteres.</small></label><p class="mal" role="alert"></p><button class="b menta grande">Crear y entrar</button></form>`);
    forma($('fCrea'),async d=>{await api('aceptar',{token,clave:d.clave});history.replaceState(null,'',location.pathname);await abre()});
  }catch(e){history.replaceState(null,'',location.pathname);entrada(e.message)}
}
const guion=s=>new Promise((ok,mal)=>{const x=document.createElement('script');x.src=s;x.onload=ok;x.onerror=()=>mal(new Error('No se pudo cargar NUVIA. Recarga la página.'));document.body.append(x)});
async function abre(){
  let s;try{s=await api('estado')}catch(e){return entrada(e.tipo==='sesion'?'':e.message)}
  window.NuviaDatos=D;D.util={api,forma,esc,azar,refresca,entrada,cajaEnlace};
  if(s.admin){await guion('organizacion.js?v=3');await guion('whatsapp.js?v=1');return D.administra()}
  recibe(s);$('acceso').remove();$('app').hidden=false;
  $('quien').textContent=`${s.yo.nombre}, ${PUESTOS[s.yo.rol].toLowerCase()}`;$('miCorreo').textContent=s.yo.correo;$('fClave').correo.value=s.yo.correo;
  $('cuenta').onclick=()=>{D.sucursales();$('dCuenta').showModal()};$('salir').onclick=async()=>{try{await api('salir')}finally{location.reload()}};
  forma($('fClave'),async d=>{await api('cambiar_clave',d);$('fClave').reset();$('fClave').querySelector('.mal').textContent='';$('dCuenta').close();Nuvia.di('Contraseña cambiada. Se cerraron tus otras sesiones.')});
  $('conecta').onclick=()=>{$('dCel').showModal();Nuvia.une()};$('suelta').onclick=()=>Nuvia.suelta();
  D.persona=s.yo.nombre;await guion('organizacion.js?v=3');D.aviso(s);await guion('expediente.js?v=5');await guion('clinico.js?v=1');await guion('gestion.js?v=6');await guion('automatico.js?v=2');await guion('inicio.js?v=3');await guion('interesados.js?v=2');await guion('whatsapp.js?v=1');
  for(const f of['assets/qrcode.js','cerebro.js?v=14','dientes.js?v=6','palabras.js?v=2','oido.js?v=3','voz.js?v=11','app.js?v=21'])await guion('../asistente/'+f);
  setTimeout(vigila,4000);
}

/* ---------- Datos ---------- */
let permisos=new Set(),versiones={},nums={},folios={},revision=0,filtro='',editando=null,pesta='equipo',serie=0;
const edad=n=>{if(!n)return null;const[a,m,d]=n.split('-').map(Number),h=new Date();return h.getFullYear()-a-(h.getMonth()+1<m||(h.getMonth()+1===m&&h.getDate()<d)?1:0)};
function recibe(s){permisos=new Set(s.yo.permisos);revision=s.revision;versiones={};nums={};folios={};D.yo=s.yo;D.locales=s.sucursales;if(D.aviso)D.aviso(s);for(const k of['doctores','consultorios','horario','metodos'])D[k]=s.clinica[k];D.clinica=s.clinica.nombre;D.precios=s.clinica.precios;D.modulos=s.clinica.modulos;D.guia=s.guia;
  for(const p of s.pac){versiones[p.id]=p.ver;delete p.ver;p.edad=edad(p.nacimiento)}for(const c of s.citas)nums[c.id]=c.num;
  D.estado={act:-1,pac:s.pac,citas:s.citas,turno:s.turno,hoy:{sol:[],seg:[],conf:[],sal:[],acep:0,cob:0}};return D.estado}
async function refresca(){const n=serie,s=await api('estado');if(n!==serie)return false;Nuvia.recarga(recibe(s));return true}
/* Compara antes y después, y manda solo lo que cambió */
function cambios(a,b){
  const o=[],j=JSON.stringify,faltan=(x,y)=>{const s=new Set(y.map(z=>z.id));return x.filter(z=>!s.has(z.id))};
  for(const p of b.pac){const q=a.pac.find(x=>x.id===p.id);if(!q||j(p)===j(q))continue;const pac=p.id;
    for(const n of new Set([...Object.keys(p.boca),...Object.keys(q.boca)]))if(j(p.boca[n]||[])!==j(q.boca[n]||[]))o.push({t:'pieza',pac,pieza:+n,h:p.boca[n]||[]});
    for(const n of faltan(q.notas,p.notas))o.push({t:'nota-',pac,id:n.id});for(const n of faltan(p.notas,q.notas))o.push({t:'nota+',pac,id:n.id,texto:n.t});
    if(j(p.extras)!==j(q.extras))o.push({t:'extras',pac,v:p.extras});
    for(const k of new Set([...Object.keys(p.plan),...Object.keys(q.plan)])){const x=p.plan[k],y=q.plan[k];if((x?.e||0)!==(y?.e||0)||(x?.s||'')!==(y?.s||''))o.push({t:'plan',pac,k,v:x?{e:x.e,s:x.s}:null})}
    for(const k of new Set([...Object.keys(p.precios),...Object.keys(q.precios)]))if(p.precios[k]!==q.precios[k])o.push({t:'precio',pac,k,monto:p.precios[k]??null});
    if(j(p.desc)!==j(q.desc))o.push({t:'desc',pac,pct:p.desc.pct,monto:p.desc.monto});
    if(p.enviado!==q.enviado)o.push({t:'enviado',pac,v:!!p.enviado});if(j(p.aceptado)!==j(q.aceptado))o.push({t:'aceptado',pac,monto:p.aceptado?p.aceptado.monto:null});
    for(const g of faltan(q.pagos,p.pagos))o.push({t:'pago-',pac,id:g.id});for(const g of faltan(p.pagos,q.pagos))o.push({t:g.tipo==='devolucion'||g.monto<0?'devol+':'pago+',pac,id:g.id,monto:Math.abs(g.monto),metodo:g.metodo,nota:g.nota||'',doc:g.doc??null})}
  for(const c of faltan(a.citas,b.citas))o.push({t:'cita-',id:c.id});
  for(const c of b.citas){const d=a.citas.find(x=>x.id===c.id);if(!d)continue;if(['t','dur','que','doc','con'].some(k=>(d[k]??null)!==(c[k]??null)))o.push({t:'cita~',id:c.id,era:d.t,inicio:c.t,dur:c.dur,que:c.que,doc:c.doc??null,con:c.con??null});
    if(!!d.confirmada!==!!c.confirmada||!!d.llamada!==!!c.llamada||(d.estado||'')!==(c.estado||''))o.push({t:'cita=',id:c.id,confirmada:!!c.confirmada,llamada:!!c.llamada,estado:c.estado||''})}
  for(const c of faltan(b.citas,a.citas))o.push({t:'cita+',id:c.id,pac:c.pac,inicio:c.t,dur:c.dur,que:c.que,doc:c.doc??null,con:c.con??null});
  if(a.turno!==b.turno)o.push({t:'turno',v:b.turno});return o;
}
const PIDE={pieza:'clinico.editar','nota+':'clinico.editar','nota-':'clinico.editar',extras:'presupuesto.editar',plan:'clinico.editar',precio:'presupuesto.editar',desc:'presupuesto.editar',enviado:'presupuesto.ver',aceptado:'presupuesto.ver','pago+':'pagos.registrar','pago-':'pagos.anular','devol+':'pagos.anular','cita~':'agenda.editar','cita+':'agenda.editar','cita-':'agenda.editar','cita=':'agenda.editar',turno:'agenda.editar'};
const VE={hoy:'pacientes.ver',mas:'pacientes.ver',pacientes:'pacientes.ver',inicio:'pacientes.ver',ficha:'clinico.ver',expediente:'clinico.ver',radiografia:'clinico.ver',odontograma:'clinico.ver',encias:'clinico.ver',boca:'clinico.ver',plan:'presupuesto.ver',presupuesto:'presupuesto.ver',whatsapp:'pacientes.ver',mensajes:'pacientes.ver',ordenes:'pacientes.ver',cuenta:'pagos.ver',agenda:'agenda.ver',sala:'agenda.ver',clinica:'equipo.administrar',gestion:'pacientes.ver',ayuda:'pacientes.ver'};
const D={
  estado:null,clinica:'',precios:{},guardando:false,nuevo:false,
  puede:p=>permisos.has(p),deja:v=>!!VE[v]&&permisos.has(VE[v]),
  cli:k=>{pesta=k},
  folio:g=>g.folio||folios[g.id]||null,
  codigo:c=>'A-'+(nums[c.id]?nums[c.id]%900+100:'…'),
  etiqueta:id=>{const p=Nuvia.estado().pac.find(p=>p.id===id);return p.nombre+(p.edad===null?'':', '+p.edad+' años')+(p.telefono?', tel. termina en '+p.telefono.slice(-4):'')},
  guardar(a,b){
    const ops=cambios(a,b);if(!ops.length)return;const no=ops.find(o=>!permisos.has(PIDE[o.t]));if(no)throw Object.assign(new Error(),{aviso:'Tu cuenta no tiene permiso para hacer eso.'});
    const ver={};for(const o of ops)if(o.pac&&o.t!=='cita=')ver[o.pac]=versiones[o.pac];
    D.guardando=true;serie++;
    api('guardar',{ops,ver}).then(r=>{Object.assign(versiones,r.ver);Object.assign(nums,r.num);Object.assign(folios,r.folios);const ajeno=r.revision!==revision+1;revision=ajeno?-1:r.revision;D.guardando=false;Nuvia.listo()},
      async e=>{serie++;if(e.tipo==='sesion')return entrada(e.message);try{await refresca()}catch(x){const v=structuredClone(a);D.estado=v;revision=-1;Nuvia.recarga(v)}D.guardando=false;Nuvia.listo(e.tipo==='red'?'Se cortó la conexión y no pude confirmar que se guardara. Cuando vuelva el internet, revisa antes de repetirlo.':e.message)});
  },
  editar:p=>(p.avisos&&p.avisos.length?`<p class="avisos"><strong>Avisos de su historia clínica:</strong> ${p.avisos.map(esc).join(', ')}</p>`:'')+`<div class="filas" style="margin:0"><button type="button" class="b chico" data-ver="mensajes">Mensajes</button>${D.puede('pacientes.editar')?'<button type="button" class="b chico" id="editaPac">Editar datos</button>':''}</div>`,
  vistas:{
    pacientes(){
      if((D.nuevo||editando)&&D.puede('pacientes.editar')){const p=editando||{nombre:'',nacimiento:'',telefono:'',motivo:'',alergia:''};
        return `<header class="cab"><h1>${editando?'Editar datos':'Paciente nuevo'}</h1></header><form class="forma" id="fPac"><label>Nombre completo<input name="nombre" maxlength="120" required value="${esc(p.nombre)}"></label><div class="par"><label>Fecha de nacimiento<input type="date" name="nacimiento" value="${esc(p.nacimiento)}"></label><label>Teléfono, 10 dígitos<input type="tel" name="telefono" inputmode="tel" value="${esc(p.telefono)}"></label></div><label>Motivo de consulta<input name="motivo" maxlength="300" value="${esc(p.motivo)}"></label>${D.puede('clinico.ver')?`<label>Alergias<input name="alergia" maxlength="300" value="${esc(p.alergia)}" placeholder="Déjalo vacío si no tiene"></label>`:''}<p class="mal" role="alert"></p><div class="filas" style="margin:0"><button class="b menta">Guardar</button><button type="button" class="b" id="noPac">Cancelar</button></div></form>`}
      const op=Nuvia.opciones?.();return `<header class="cab"><h1>${op?'¿Cuál paciente?':'Pacientes'}</h1></header>${op?'':`<div class="busca"><input id="buscaPac" type="search" placeholder="Buscar por nombre o teléfono" aria-label="Buscar paciente" value="${esc(filtro)}">${D.puede('pacientes.editar')?'<button type="button" class="b menta" id="nuevoPac">Nuevo</button>':''}</div>`}<ul class="gente" id="listaPac">${D.lista(op)}</ul>`},
    clinica:()=>`<header class="cab"><h1>${D.parte(pesta)}</h1><p>${esc(D.clinica)}</p></header>${D.volver}<div id="pes"><p class="suave">Cargando…</p></div>`
  },
  lista(op){const E=window.Nuvia?Nuvia.estado():D.estado,f=limpio(filtro).trim(),dig=f.replace(/\D/g,''),l=op?op.map(id=>E.pac.find(p=>p.id===id)):E.pac.filter(p=>!f||f.split(/\s+/).every(w=>limpio(p.nombre).includes(w))||(dig.length>2&&p.telefono.includes(dig)));
    return l.slice(0,60).map((p,i)=>`<li><button type="button" class="fila-pac" data-pac="${p.id}">${op?`<span class="num">${i+1}</span>`:''}<span class="q"><strong>${esc(p.nombre)}</strong><small>${[p.edad===null?'':p.edad+' años',p.telefono,esc(p.motivo)].filter(Boolean).join(' · ')||'Sin más datos'}</small></span></button></li>`).join('')+(l.length>60?`<li class="suave">Hay ${l.length-60} más. Escribe el nombre para encontrarlos.</li>`:'')||`<li class="suave">${E.pac.length?'Nadie coincide con esa búsqueda.':'Todavía no hay pacientes. Agrega el primero.'}</li>`},
  monta(v,e){
    D.montaExp(v,e);D.montaGes(v,e);D.montaAuto(v);
    if(v!=='pacientes'){editando=null;D.nuevo=false}
    if(v==='pacientes'){
      const f=$('fPac');if(f){f.nombre.focus();let aviso=false;const id=azar(),ed=editando,ver=ed&&versiones[ed.id];$('noPac').onclick=()=>{editando=null;D.nuevo=false;ed?Nuvia.abre(ed.id):Nuvia.ver('pacientes')};
        forma(f,async d=>{let r;serie++;try{r=await api('paciente',{...d,...(ed?{id:ed.id,ver}:{uid:id,repetido:aviso})})}catch(x){if(x.tipo==='repetido')aviso=true;throw x}editando=null;D.nuevo=false;filtro='';serie++;await refresca();Nuvia.abre(r.id)})}
      const b=$('buscaPac');if(b)b.oninput=()=>{filtro=b.value;$('listaPac').innerHTML=D.lista()};if($('nuevoPac'))$('nuevoPac').onclick=()=>Nuvia.ver('pacientes',{nuevo:true});
      if($('listaPac'))$('listaPac').onclick=x=>{const p=x.target.closest('[data-pac]');if(p){filtro='';Nuvia.abre(+p.dataset.pac)}}}
    if($('editaPac'))$('editaPac').onclick=()=>{const E=Nuvia.estado();const p=E.pac[E.act];editando=p;Nuvia.ver('pacientes');};
    if(v==='clinica'){clinica($('pes')).catch(x=>{if(x.tipo==='sesion')return entrada(x.message);if($('pes'))$('pes').innerHTML=`<p class="mal">${esc(x.message)}</p>`})}
  }
};
/* Revisa si otra pantalla cambió algo. No interrumpe si estás confirmando o escribiendo. */
async function vigila(){
  try{if(!document.hidden&&!D.guardando){const n=serie,r=await api('revision'),ocupa=Nuvia.ocupado()||D.escribiendo()||D.guardando||$('fPac')||$('escena').contains(document.activeElement)&&document.activeElement.matches('input,select,textarea');if(n===serie&&r.revision!==revision&&!ocupa)await refresca()}$('quien').classList.remove('mal')}
  catch(e){if(e.tipo==='sesion'||e.tipo==='pausada')return entrada(e.message);$('quien').classList.add('mal')}
  setTimeout(vigila,4000);
}

/* ---------- Clínica: equipo, permisos, precios y actividad ---------- */
async function clinica(z){
  if(pesta==='funciones')return D.funciones(z);if(pesta==='formatos')return D.formatos(z);if(pesta==='datos')return D.datosClinica(z);if(pesta==='plan')return D.miPlan(z);if(pesta==='automatico')return D.automatico(z);
  if(pesta==='actividad'){const pinta=async(antes)=>{const r=await api('actividad',antes?{antes}:{});return r};let r=await pinta();if(!z.isConnected)return;
    const fila=x=>`<li><div class="q"><strong>${esc(x.accion[0].toUpperCase()+x.accion.slice(1))}${x.paciente?', '+esc(x.paciente):''}</strong><small>${esc(x.quien||'Sin cuenta')} · ${new Date(x.en).toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'})}</small>${detalle(x)?`<small style="display:block">${esc(detalle(x))}</small>`:''}</div></li>`;
    z.innerHTML=`<ul class="gente">${r.l.map(fila).join('')}</ul><button type="button" class="b" id="masAct"${r.l.length<50?' hidden':''}>Ver más</button>`;
    $('masAct').onclick=async()=>{r=await pinta(r.l[r.l.length-1].id);z.querySelector('ul').insertAdjacentHTML('beforeend',r.l.map(fila).join(''));if(r.l.length<50)$('masAct').hidden=true};return}
  const c=await api('equipo');if(!z.isConnected)return;const puestos=r=>Object.entries(PUESTOS).map(([k,t])=>`<option value="${k}"${k===r?' selected':''}>${t}</option>`).join('');
  if(pesta==='equipo'){
    z.innerHTML=`<div id="enl"></div><ul class="gente">${c.gente.map(g=>`<li class="${g.activo?'':'baja'}" data-id="${g.id}"><div class="q"><strong>${esc(g.nombre)}${g.yo?' (tú)':''}</strong><small>${esc(g.correo)}${!g.activo?' · Sin acceso':g.pendiente?' · Falta que cree su contraseña':''}</small></div>${g.activo?`<label class="atiende"><input type="checkbox" data-atiende${g.atiende?' checked':''}>Atiende pacientes</label>`:''}${g.yo?`<span class="suave">${PUESTOS[g.rol]}</span>`:`<select aria-label="Puesto de ${esc(g.nombre)}">${puestos(g.rol)}</select>${g.activo?'<button type="button" class="b chico" data-h="enlace">Enlace nuevo</button><button type="button" class="b chico" data-h="baja">Quitar acceso</button>':'<button type="button" class="b chico" data-h="alta">Devolver acceso</button>'}`}</li>`).join('')}</ul><p class="mal" role="alert" id="malEq"></p>
    <h2 style="margin-top:1.6em">Agregar a alguien</h2>${D.locales.length>1?'<p class="suave">Si ya trabaja en otra de tus sucursales, escribe el mismo correo.</p>':''}<form class="forma" id="fInv"><div class="par"><label>Nombre<input name="nombre" maxlength="120" required></label><label>Puesto<select name="rol">${puestos('odontologo')}</select></label></div><label>Correo<input type="email" name="correo" required></label><p class="mal" role="alert"></p><div><button class="b menta">Crear su enlace</button></div></form>`;
    const otra=async t=>{await clinica(z);if(t)$('enl').innerHTML=t};forma($('fInv'),async d=>{const r=await api('invitar',d);await otra(r.token?cajaEnlace(r.token,d.nombre):`<p role="status">${esc(d.nombre)} ya puede entrar aquí con su misma contraseña.</p>`)});
    z.querySelector('ul').onchange=async e=>{const l=e.target.closest('li');if(e.target.matches('[data-atiende]')){try{await api('persona',{id:+l.dataset.id,atiende:e.target.checked});e.target.blur();await refresca();Nuvia.di('Guardado.')}catch(x){await otra();$('malEq').textContent=x.message}return}try{await api('persona',{id:+l.dataset.id,rol:e.target.value});Nuvia.di('Puesto actualizado.')}catch(x){await otra();$('malEq').textContent=x.message}};
    z.querySelector('ul').onclick=async e=>{const b=e.target.closest('[data-h]');if(!b)return;const l=b.closest('li'),id=+l.dataset.id,g=c.gente.find(x=>x.id===id);if(b.dataset.h==='baja'&&!b.dataset.seguro){b.dataset.seguro=1;b.textContent='Toca otra vez para confirmar';return}b.disabled=true;
      try{const r=await api('persona',{id,...(b.dataset.h==='enlace'?{}:{activo:b.dataset.h==='alta'})});await otra(r.token?cajaEnlace(r.token,g.nombre):'')}catch(x){b.disabled=false;$('malEq').textContent=x.message}};return}
  if(pesta==='permisos'){const rs=Object.keys(c.roles);
    z.innerHTML=`<p class="suave">El gerente siempre puede hacer todo. Quien puede editar también puede ver.</p><form id="fPer"><div class="matriz" tabindex="0" role="group" aria-label="Permisos por puesto"><table><thead><tr><th scope="col">Permiso</th>${rs.map(r=>`<th scope="col">${PUESTOS[r]}</th>`).join('')}</tr></thead><tbody>${c.permisos.map(p=>{const[m,h]=p.split('.'),t=`${MODULOS[m]}: ${HACER[h]}`;return `<tr><th scope="row">${t}</th>${rs.map(r=>`<td><label><input type="checkbox" data-r="${r}" value="${p}" aria-label="${t}, ${PUESTOS[r]}"${c.roles[r].includes(p)?' checked':''}></label></td>`).join('')}</tr>`}).join('')}</tbody></table></div><p class="mal" role="alert"></p><div class="filas"><button class="b menta">Guardar permisos</button></div></form>`;
    forma($('fPer'),async()=>{const roles={};for(const r of rs)roles[r]=[...z.querySelectorAll(`[data-r=${r}]:checked`)].map(x=>x.value);await api('clinica',{roles});Nuvia.di('Permisos guardados.');await clinica(z)});return}
  z.innerHTML=`<form class="forma" id="fPre"><label>Nombre de la clínica<input name="nombre" maxlength="120" required value="${esc(c.nombre)}"></label><p class="suave">Estos precios se usan en los tratamientos nuevos. Los presupuestos que ya existen no cambian.</p><div class="par">${Object.entries(CONCEPTOS).map(([k,t])=>`<label>${t}<input type="number" name="p_${k}" min="0" max="9999999" step="1" required value="${c.precios[k]}"></label>`).join('')}</div><p class="mal" role="alert"></p><div><button class="b menta">Guardar</button></div></form>`;
  forma($('fPre'),async d=>{const precios={};for(const k in CONCEPTOS)precios[k]=+d['p_'+k];serie++;await api('clinica',{nombre:d.nombre,precios});document.activeElement.blur();serie++;await refresca();Nuvia.di('Guardado.')});
}
function detalle(x){const d=x.despues||x.antes;if(!d)return'';if(/suscripción/.test(x.accion)&&d.vence)return (d.monto?'$'+Number(d.monto).toLocaleString('es-MX')+'. ':'')+'Vence el '+d.vence;if(d.etapa&&/interesado/.test(x.accion)){const n={nuevo:'Nuevo',conversacion:'En conversación',persona:'Lo atiende una persona',cerrado:'Cerrado'};return x.antes?.etapa&&x.antes.etapa!==d.etapa?n[x.antes.etapa]+' → '+n[d.etapa]:n[d.etapa]}if(d.monto)return '$'+Number(d.monto).toLocaleString('es-MX')+(d.metodo?', '+d.metodo.toLowerCase():'')+(d.folio?', folio '+d.folio:'')+(d.concepto?', '+d.concepto:'')+(d.motivo?'. Motivo: '+d.motivo:'');if(d.texto)return d.texto.slice(0,140);if(d.k!==undefined&&d.s!==undefined){const m=d.k.match(/^([a-z]+)(\d\d)?/);return `${CONCEPTOS[m[1]]}${m[2]?' '+m[2]:''}: ${{'':'por hacer',proceso:'en proceso',hecho:'hecho'}[d.s]}${d.e?', etapa '+d.e:''}`}if(d.pieza){const t=h=>Object.keys(h||{}).join(', ')||'sin marcas';return `Pieza ${d.pieza}: ${t(x.antes?.h)} → ${t(x.despues?.h)}`}if(d.inicio)return new Date(d.inicio*1000).toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'});if(d.cantidad!==undefined)return `${d.nombre}: ${d.cantidad>0?'+':''}${d.cantidad}, quedan ${d.hay}`;if(d.desde)return `${d.desde} a ${d.hasta}`;if(d.vence!==undefined)return (d.vence?'Vence el '+d.vence:'Sin fecha');if(d.laboratorio)return `${d.tipo}, ${d.laboratorio}: ${d.estado}`;return d.nombre?d.nombre+(PUESTOS[d.rol]?', '+PUESTOS[d.rol].toLowerCase():''):''}

/* Primera vez: quien tiene la llave escribe sus propios datos */
function instala(llave){caja(`<h1>Crea tu cuenta de administrador</h1><p>Con ella das de alta clínicas. No ves pacientes.</p><form class="forma" id="fIns"><label>Tu nombre<input name="nombre" autocomplete="name" maxlength="120" required></label><label>Tu correo<input type="email" name="correo" autocomplete="username" required></label><p class="mal" role="alert"></p><button class="b menta grande">Continuar</button></form>`);
  forma($('fIns'),async d=>{const r=await api('instalar',{llave,...d});history.replaceState(null,'','#invita='+r.token);await invitado(r.token)})}
const ins=(location.hash.match(/^#instalar=([a-f0-9]{48})$/)||[])[1];
const t=(location.hash.match(/^#invita=([a-f0-9]{64})$/)||[])[1];if(ins)instala(ins);else if(t)invitado(t);else abre();
})();
