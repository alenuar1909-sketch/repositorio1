/* Micrófono compartido por la pantalla y el celular.
   Estados: inactivo → permiso → escuchando → procesando → inactivo, o error.
   Los navegadores, sobre todo Safari, a veces no avisan que terminaron. Por eso cada estado tiene un límite
   y cada sesión un número: ninguna puede dejar el micrófono trabado ni contestar por otra. */
window.Voz=function({alEscuchar,alParcial,alTerminar,alError,alEstado}){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return null;
  const ERR={'not-allowed':'Permite el micrófono en el navegador.','service-not-allowed':'Este navegador no permite dictado aquí. Escribe la orden.','no-speech':'No te escuché. Inténtalo otra vez.','network':'El dictado necesita internet.','audio-capture':'No encontré un micrófono.'};
  const T=Object.assign({silencio:12000,cierre:1500,final:1200,arranque:4000},window.VozTiempos);
  let r=null,estado='inactivo',n=0,fin='',ult='',reloj=0,yaAbrio=false;
  const pon=e=>{estado=e;if(alEstado)alEstado(e)},espera=(ms,f)=>{clearTimeout(reloj);reloj=setTimeout(f,ms)};
  const vivo=()=>estado==='permiso'||estado==='escuchando'||estado==='procesando';
  function cierra(error){ // único punto de salida
    if(!vivo())return;clearTimeout(reloj);n++;const v=r,t=error?'':(fin||ult).trim();r=null;
    if(v){v.onstart=v.onresult=v.onerror=v.onend=null;try{v.abort()}catch(e){}}
    pon(error?'error':'inactivo');alTerminar();if(error)alError(error);else if(t)alEscuchar(t);
  }
  function arranca(intento){
    const s=++n,mio=f=>e=>{if(s===n)f(e)};fin=ult='';r=new R();r.lang='es-MX';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
    r.onstart=mio(()=>{yaAbrio=true;pon('escuchando');espera(T.silencio,()=>cierra(ERR['no-speech']))});
    r.onresult=mio(e=>{ult='';let ya=false;for(const x of e.results){ult+=x[0].transcript;if(x.isFinal){fin=ult;ya=true}}alParcial(ult);
      if(ya)pon('procesando');espera(ya?T.final:T.silencio,()=>cierra())});
    r.onerror=mio(e=>{if(e.error==='aborted')cierra();else cierra(ERR[e.error]||'El micrófono falló. Tócalo otra vez.')});
    r.onend=mio(()=>cierra());
    const otra=ms=>{n++;const k=n,v=r;r=null;if(v){v.onstart=v.onresult=v.onerror=v.onend=null;try{v.abort()}catch(e){}}
      if(intento<2)espera(ms,()=>{if(k===n)arranca(intento+1)});else cierra('El micrófono está ocupado. Tócalo otra vez.')};
    try{r.start();if(yaAbrio)espera(T.arranque,()=>otra(300))}catch(e){otra(300)} // la primera vez se espera a que la persona dé permiso
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&vivo()&&estado!=='permiso'){fin=ult='';cierra()}});
  return{get activo(){return vivo()},get estado(){return estado},
    iniciar(){if(vivo())return;pon('permiso');arranca(1)},
    parar(){if(!vivo())return;if(estado==='permiso'||!r)return cierra();pon('procesando');try{r.stop()}catch(e){}espera(T.cierre,()=>cierra())}};
};
