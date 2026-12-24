(function(){
'use strict';
const $=i=>document.getElementById(i),sala=(location.hash.match(/sala=([a-f0-9]{32})/)||[])[1];let ver='',fallos=0,viva=true,clave='';try{clave=sessionStorage.getItem('nuvia-'+sala)||''}catch(e){}
const di=t=>{$('respuesta').textContent=t};
const pide=async(q,cuerpo)=>{const r=await fetch('api.php'+(q||''),cuerpo?{method:'POST',headers:{'Content-Type':'application/json','X-Clave':clave},body:JSON.stringify(cuerpo)}:{cache:'no-store',headers:{'X-Clave':clave}});if(!r.ok)throw Object.assign(new Error('red'),{c:r.status});return r.json()};
async function manda(t,otras){t=t.trim();if(!t||!viva)return;$('oido').textContent='“'+t+'”';try{await pide('',{a:'orden',sala,texto:Array.isArray(otras)?[...new Set([t,...otras])].join('\n').slice(0,300):t})}catch(e){di('No se pudo enviar. Revisa tu internet e inténtalo otra vez.')}}
function boton(txt,cls,f){const b=document.createElement('button');b.type='button';b.className='b '+cls;b.textContent=txt;b.onclick=f;return b}
function pinta(e){
  const j=JSON.stringify(e);if(j===ver||!e)return;ver=j;$('pac').textContent=e.paciente||'';di(e.respuesta||'');const a=$('acciones');a.replaceChildren();
  if(e.pendiente)a.append(boton('Confirmar','menta',()=>manda('sí')),boton('Cancelar','',()=>manda('no')));
  (e.opciones||[]).forEach((o,i)=>a.append(boton((i+1)+'. '+o,'',()=>manda('opción '+(i+1)))));
  if(typeof e.enlace==='string'&&e.enlace.startsWith('https://wa.me/')){const l=document.createElement('a');l.className='b menta';l.textContent='Abrir en WhatsApp';l.href=e.enlace;l.target='_blank';l.rel='noopener noreferrer';a.append(l)}
  $('ideas').replaceChildren(...(a.childElementCount?[]:e.ideas||[]).map(t=>boton(t,'chico',()=>manda(t))));
}
async function ciclo(){
  if(!viva)return;
  if(!document.hidden)try{const r=await pide('?a=estado&sala='+sala);fallos=0;$('conexion').textContent='Conectado';pinta(r.e)}
  catch(e){if(e.c===404||e.c===400||e.c===403){viva=false;$('conexion').textContent='Sin conexión';di('Este código ya venció. Escanea otra vez el de la pantalla.');$('acciones').replaceChildren();return}if(++fallos>2)$('conexion').textContent='Sin señal';}
  setTimeout(ciclo,800);
}
const oye=si=>{document.body.classList.toggle('oye',si);$('mic').setAttribute('aria-pressed',String(si))};
const voz=Voz({alParcial:t=>{$('oido').textContent=t},alEscuchar:(t,o)=>{manda(t,o)},alTerminar(){oye(false)},alEstado:e=>{if(['permiso','escuchando','procesando'].includes(e))oye(true);const t={permiso:'Abriendo el micrófono…',escuchando:'Te escucho…'}[e];if(t&&(e==='permiso'||/^“|…$|^$/.test($('oido').textContent)))$('oido').textContent=t},alError:t=>{if(t){$('oido').textContent='';di(t)}}});
$('mic').onclick=()=>{if(!voz){di('Este navegador no tiene dictado. Usa el micrófono de tu teclado en el campo de abajo.');$('texto').focus();return}
  if(voz.activo)voz.parar();else voz.iniciar()};
$('barra').onsubmit=e=>{e.preventDefault();manda($('texto').value);$('texto').value=''};
if(!sala){viva=false;$('conexion').textContent='Sin conexión';di('Abre la demostración en la pantalla grande y escanea su código.')}else (async()=>{
  if(!clave)try{clave=(await pide('',{a:'unir',sala})).clave;try{sessionStorage.setItem('nuvia-'+sala,clave)}catch(e){}}
    catch(e){viva=false;$('conexion').textContent='Sin conexión';di(e.c===409?'Ya hay otro celular conectado a esa pantalla. Desconéctalo o recarga la pantalla y escanea otra vez.':e.c?'Este código ya venció. Escanea otra vez el de la pantalla.':'No hay internet. Recarga esta página.');return}
  ciclo()})()
})();
