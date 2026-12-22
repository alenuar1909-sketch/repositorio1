/* Micrófono compartido por la pantalla y el celular */
window.Voz=function({alEscuchar,alParcial,alTerminar,alError}){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return null;
  let r=null,activo=false,fin='';
  return{get activo(){return activo},
    iniciar(){if(activo)return;fin='';let ult='';r=new R();r.lang='es-MX';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;activo=true;
      r.onresult=e=>{ult='';for(const x of e.results){ult+=x[0].transcript;if(x.isFinal)fin=ult}alParcial(ult)};
      r.onerror=e=>{alError({'not-allowed':'Permite el micrófono en el navegador.','service-not-allowed':'Este navegador no permite dictado aquí. Escribe la orden.','no-speech':'No te escuché. Inténtalo otra vez.','network':'El dictado necesita internet.','audio-capture':'No encontré un micrófono.'}[e.error]||'')};
      r.onend=()=>{activo=false;const t=(fin||ult).trim();alTerminar();if(t)alEscuchar(t)};
      try{r.start()}catch(e){activo=false;alTerminar()}},
    parar(){if(activo)r.stop()}};
};
