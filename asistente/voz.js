/* Micrófono compartido por la pantalla y el celular.
   Estados: inactivo → permiso → escuchando → procesando → inactivo, o error.
   Los navegadores, sobre todo Safari, a veces no avisan que terminaron. Por eso cada estado tiene un límite
   y cada sesión un número: ninguna puede dejar el micrófono trabado ni contestar por otra. */
window.Voz=function({alEscuchar,alParcial,alTerminar,alError,alEstado,alLlamar,alVigilar}){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return null;
  const ERR={'not-allowed':'Permite el micrófono en el navegador.','service-not-allowed':'Este navegador no permite dictado aquí. Escribe la orden.','no-speech':'No te escuché. Inténtalo otra vez.','network':'El dictado necesita internet.','audio-capture':'No encontré un micrófono.'};
  const T=Object.assign({silencio:12000,cierre:1500,final:1200,arranque:4000,vigilia:9e5,ronda:400},window.VozTiempos);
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
  /* Espera la palabra “NUVIA”. El navegador no garantiza escucha continua: se corta solo cada tanto y aquí se vuelve a abrir.
     Solo con la pestaña a la vista, nunca mientras NUVIA habla, y se apaga sola si nadie la usa. */
  const LLAMA=/(?:^|[\s,.¡¿])(?:nuvia|nubia)(?![a-záéíóúñ])|^(?:oye |hola )?novia(?![a-záéíóúñ])/i;
  let guardia=null,quiere=false,fallas=0,turno=0,uso=0,ronda=0;
  const calla=()=>{const g=guardia;guardia=null;if(g){g.onresult=g.onerror=g.onend=null;try{g.abort()}catch(e){}}};
  function vigila(si,motivo){if(si===quiere)return;quiere=si;clearInterval(ronda);if(si){uso=Date.now();fallas=turno=0;ronda=setInterval(vuelta,T.ronda)}else calla();if(alVigilar)alVigilar(si,motivo||'')}
  function vuelta(){
    if(vivo()||document.hidden||('speechSynthesis' in window&&speechSynthesis.speaking))return calla();
    if(Date.now()-uso>T.vigilia)return vigila(false,'Dejé de esperar la palabra “NUVIA” porque pasó un rato sin usarse.');
    if(guardia||Date.now()<turno)return;const g=new R();guardia=g;g.lang='es-MX';g.continuous=true;g.interimResults=false;g.maxAlternatives=1;
    g.onresult=e=>{fallas=0;for(let i=e.resultIndex||0;i<e.results.length;i++){if(!e.results[i].isFinal)continue;const t=e.results[i][0].transcript.trim(),m=t.match(LLAMA);if(m){uso=Date.now();calla();turno=uso+300;alLlamar(t.slice(m.index+m[0].length).replace(/^[\s,.:;!?]+/,'').trim());return}}};
    g.onerror=e=>{if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error))vigila(false,ERR[e.error]);else if(e.error!=='no-speech'&&e.error!=='aborted')fallas++};
    g.onend=()=>{if(g!==guardia)return;guardia=null;if(fallas>5)return vigila(false,'No pude seguir esperando la palabra “NUVIA”. Revisa tu internet.');turno=Date.now()+(fallas?1000*2**fallas:200)};
    try{g.start()}catch(e){guardia=null;fallas++;turno=Date.now()+1000}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&vivo()&&estado!=='permiso'){fin=ult='';cierra()}});
  return{get activo(){return vivo()},get estado(){return estado},
    iniciar(){if(vivo())return;uso=Date.now();pon('permiso');if(guardia){calla();espera(250,()=>arranca(1))}else arranca(1)},
    vigila,get vigilando(){return quiere},
    parar(){if(!vivo())return;if(estado==='permiso'||!r)return cierra();pon('procesando');try{r.stop()}catch(e){}espera(T.cierre,()=>cierra())}};
};
