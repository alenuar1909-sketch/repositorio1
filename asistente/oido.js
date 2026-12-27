/* El oído propio de NUVIA. Reconoce la voz dentro del equipo, sin mandar audio a ningún lado y con un solo micrófono abierto todo el tiempo.
   Nació porque el dictado del iPhone se queda sordo al reabrirse. Se comporta como el dictado del navegador, para que voz.js use cualquiera.
   Cada frase se lee dos veces: una sabiendo qué órdenes existen (palabras.js) y otra libre, para notas y nombres. */
(function(){
'use strict';
const BASE=new URL('.',document.currentScript.src).href+'oido/',PESO=40e6;
let motor=null,cargando=null,listo=false,num=0,nombres=[],avance=0,gram=null,libre=null,corto=null,ctx=null,flujo=null,nodo=null,abriendo=null,activo=null,cierre=0,ultimo=0;
const recs=new Map(),puede=()=>!!(window.Worker&&window.WebAssembly&&window.AudioContext&&window.AudioWorkletNode&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
async function baja(aviso){const url=BASE+'modelo-es-1.bin';let c=null,r=null;try{c=await caches.open('nuvia-oido-1');r=await c.match(url)}catch(e){}
  if(r){const b=await r.arrayBuffer();if(b.byteLength>3e7){aviso(1);return b}}
  r=await fetch(url);if(!r.ok||!r.body)throw new Error('modelo '+r.status);const total=+r.headers.get('content-length')||PESO,l=r.body.getReader(),p=[];let n=0;
  for(;;){const x=await l.read();if(x.done)break;p.push(x.value);n+=x.value.length;aviso(Math.min(.99,n/total))}
  if(n<3e7)throw new Error('modelo incompleto');const b=new Blob(p);try{if(c)await c.put(url,new Response(b,{headers:{'content-length':String(n)}}))}catch(e){}return b.arrayBuffer()}
function carga(aviso){if(listo)return Promise.resolve(true);if(!puede())return Promise.reject(new Error('sin soporte'));if(cargando)return cargando;
  return cargando=(async()=>{const datos=await baja(x=>{avance=x;if(aviso)aviso(x)});
    await new Promise((si,no)=>{motor=new Worker(BASE+'motor.js');const plazo=setTimeout(()=>no(new Error('tarda demasiado')),60000);motor.onerror=()=>{clearTimeout(plazo);no(new Error('motor'))};
      motor.onmessage=e=>{const m=e.data;if(!m)return;if(m.event==='load'){clearTimeout(plazo);return m.result?si():no(new Error('modelo'))}const r=recs.get(m.recognizerId);if(r)r.recibe(m);else if(m.event==='error'&&!m.recognizerId){clearTimeout(plazo);no(new Error(m.error))}};
      motor.postMessage({action:'load',modelUrl:'es',datos},[datos])});
    listo=true;return true})().catch(e=>{cargando=null;if(motor)motor.terminate();motor=null;throw e})}
/* Un lector: g con las órdenes, l libre */
function lector(frases){const id='r'+(++num),x={id,atraso:0,texto:'',parcial:'',alFinal:null,recibe(m){if(m.event==='partialresult'){x.atraso--;x.parcial=m.result.partial||'';if(x.cambio)x.cambio()}else if(m.event==='result'){const t=m.result.text||'';if(t)x.texto=(x.texto+' '+t).trim();x.parcial='';if(x.pidio){x.pidio=false;const f=x.alFinal;x.alFinal=null;if(f)f()}else{x.atraso--;if(x.cambio)x.cambio(!!t)}}else if(m.event==='error'&&x.pidio){x.pidio=false;const f=x.alFinal;x.alFinal=null;if(f)f()}},
    oye(d){x.atraso++;motor.postMessage({action:'audioChunk',recognizerId:id,data:d,sampleRate:ctx.sampleRate},[d.buffer])},cierra(f){x.alFinal=f;x.pidio=true;motor.postMessage({action:'retrieveFinalResult',recognizerId:id})},quita(){recs.delete(id);motor.postMessage({action:'remove',recognizerId:id})},todo(){return(x.texto+' '+x.parcial).trim()}};
  recs.set(id,x);motor.postMessage({action:'create',recognizerId:id,sampleRate:ctx.sampleRate,grammar:frases?JSON.stringify(frases):undefined});return x}
/* Un paciente recién dado de alta también se puede nombrar: la lista se renueva entre una frase y otra */
const alDia=()=>{let l=null;try{l=window.Oido.quienes&&window.Oido.quienes()}catch(e){}if(!l)return true;const s=[...new Set(l)].slice(0,400);if(s.join()===nombres.join())return true;nombres=s;if(gram){gram.quita();gram=null}return false};
function lectores(){alDia();if(!gram){gram=lector(window.Palabras.frases(nombres))}if(!libre)libre=lector(null);if(!corto)corto=lector(window.Palabras.RESPUESTAS)}
async function abre(){clearTimeout(cierre);
  const corre=async r=>{await Promise.race([r,new Promise(o=>setTimeout(o,1500))]);if(ctx.state!=='running'){const e=new Error('pausado');e.name='NotAllowedError';e.toque=true;throw e}};
  if(flujo&&flujo.getAudioTracks()[0].readyState==='live'){if(ctx.state!=='running')await corre(ctx.resume().catch(()=>{}));return}
  if(abriendo)return abriendo;
  return abriendo=(async()=>{if(!ctx||ctx.state==='closed')ctx=new AudioContext();const r=ctx.resume().catch(()=>{});const f=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});
    if(!ctx.nuvia){await ctx.audioWorklet.addModule(BASE+'micro.js');ctx.nuvia=true}try{await corre(r)}catch(e){f.getTracks().forEach(t=>t.stop());throw e}
    suelta();flujo=f;const s=ctx.createMediaStreamSource(f);nodo=new AudioWorkletNode(ctx,'nuvia-micro',{numberOfOutputs:1});nodo.fuente=s;nodo.port.onmessage=e=>{ultimo=Date.now();if(activo)activo._bloque(e.data)};s.connect(nodo);nodo.connect(ctx.destination);
    const t=f.getAudioTracks()[0];t.onended=()=>{if(flujo===f){suelta();if(activo)activo._corta()}}})().finally(()=>{abriendo=null})}
function suelta(){if(nodo){nodo.port.onmessage=null;try{nodo.fuente.disconnect();nodo.disconnect()}catch(e){}nodo=null}if(flujo){const f=flujo;flujo=null;f.getTracks().forEach(t=>t.stop())}}
/* Lo último que oyó cada lectura. Solo en memoria, para revisar fallas con ?voz=1 */
const bitacora=[],apunta=(...a)=>{bitacora.push([new Date().toTimeString().slice(0,8),...a.map(x=>x||'—')]);if(bitacora.length>40)bitacora.shift();if(window.Oido.alApuntar)window.Oido.alApuntar()};
const energia=d=>{let s=0;for(let i=0;i<d.length;i++)s+=d[i]*d[i];return Math.sqrt(s/d.length)};
/* Una llamada, Siri u otra app pueden quitar el sonido sin avisar: si dejan de llegar bloques, se cierra y voz.js vuelve a abrir */
setInterval(()=>{if(activo&&Date.now()-ultimo>2500&&Date.now()-activo.desde>2500){const a=activo;suelta();a._corta()}
  else if(activo&&!activo.habla&&!activo.cerrando&&!alDia()){const a=activo;lectores();gram.cambio=fin=>a._parcial(fin)}},1000);
/* Con el mismo trato que SpeechRecognition: start, stop, abort, onstart, onresult, onerror, onend */
class Dictado{constructor(){this.propio=true;this.res=[];this.previos=[];this.ruido=.004;this.habla=false;this.calla=0;this.firma='';this.dura=0}
  start(){this.vivo=true;abre().then(()=>{if(!this.vivo){if(!activo)this._descansa();return}lectores();activo=this;this.desde=Date.now();for(const x of[gram,libre,corto]){x.texto=x.parcial='';x.cambio=null}gram.cambio=fin=>this._parcial(fin);libre.cambio=()=>this._parcial();if(this.onstart)this.onstart({})},
    e=>{if(!this.vivo)return;this.vivo=false;const n=e&&e.name;apunta('no abrió: '+n);this._falla(e&&e.toque?'toque':n==='NotAllowedError'||n==='SecurityError'?'not-allowed':n==='NotFoundError'?'audio-capture':'aborted')})}
  _falla(error){if(this.onerror)this.onerror({error});if(this.onend)this.onend({})}
  _descansa(){clearTimeout(cierre);cierre=setTimeout(()=>{if(!activo)suelta()},400)} // la luz del micrófono no se queda prendida
  _fin(){if(activo===this){activo=null;gram.cambio=libre.cambio=null;if(this.habla){gram.cierra();libre.cierra();if(this.espera)corto.cierra()}this._descansa()}}
  _corta(){if(!this.vivo)return;this.vivo=false;this._fin();if(this.onend)this.onend({})}
  abort(){if(!this.vivo){return}this.vivo=false;this._fin();setTimeout(()=>{if(this.onend)this.onend({})},0)}
  stop(){if(!this.vivo)return;if(this.habla&&activo===this)this._cierra(()=>this._corta());else this._corta()}
  _bloque(d){const e=energia(d),ms=d.length/ctx.sampleRate*1000,hay=e>Math.max(.003,this.ruido*(this.habla?1.6:2.1));this.nivel=e;
    this.ruido=e<this.ruido?this.ruido*.6+e*.4:this.ruido+(e-this.ruido)*(this.habla?.004:.03);
    if(!this.habla){this.previos.push(d);if(this.previos.length>7)this.previos.shift();this.sube=hay?(this.sube||0)+1:0;if(this.sube<2)return;this.habla=true;this.calla=this.dura=this.crece=0;this.dicho='';const p=this.previos;this.previos=[];this.espera=!!(window.Oido.esperando&&window.Oido.esperando());for(const x of p)this._da(x);return}
    this.calla=hay?0:this.calla+ms;this.dura+=ms;this._da(d);
    if(!this.cerrando&&(this.calla>this._pausa()||this.dura>25000))this._cierra()}
  /* Cuánto silencio es “ya acabé”: poco si contesta una pregunta, más si dicta y mucho si la frase quedó a medias (“caries en la…”).
     Si las palabras siguen llegando, todavía está hablando aunque el nivel sea bajo. */
  _pausa(){const t=this.dicho||'';if(Date.now()-this.crece<350)return 1e9;return/(?:^| )(?:y|e|o|en|la|el|las|los|de|del|a|al|un|una|que|por|para|con|su|pieza|tiene|treinta|cuarenta|a las)$/.test(t)?1500:this.espera?520:/^(?:nuvia )?(?:anota|apunta|escribe)/.test(t)?1200:t?720:520}
  _da(d){d=d.map(x=>x*32768);if(libre.atraso<12)libre.oye(d.slice());if(this.espera)corto.oye(d.slice());gram.oye(d)} // en un equipo lento manda la lectura de órdenes
  _opciones(final){const E=window.Palabras.escribe,l=E(libre.todo(),true),g=window.Palabras.coteja(E(gram.todo()),l,final);if(final&&this.espera){const r=window.Palabras.responde(corto.todo(),l);if(r)return[r];if(/^(sí|así)$/.test(l)&&!/^(sí|se)$/.test(corto.todo()))return[]} // un sí guarda: tienen que coincidir
    return[...new Set(window.Palabras.elige(g,l))].filter(Boolean)}
  _parcial(fin){if(activo!==this||this.cerrando)return;const o=this._opciones();if(!o.length)return;
    if(/(?:^| )nuvia$/.test(o[0])){this.nombre=this.nombre||Date.now();if(Date.now()-this.nombre<230)return}else this.nombre=0; // puede ser el principio de otra palabra: “nublado”
    const f=o.join('|');if(f===this.firma)return;this.firma=f;this.dicho=o[0];this.crece=Date.now();this._emite(o,false)}
  _emite(o,final){const i=this.res.length&&!this.res[this.res.length-1].isFinal?this.res.length-1:this.res.length;this.res[i]=Object.assign(o.map(t=>({transcript:t})),{isFinal:final});if(this.onresult)this.onresult({resultIndex:i,results:this.res})}
  _cierra(f){if(this.cerrando)return;this.cerrando=true;let n=3;const ya=()=>{if(--n)return;const o=this._opciones(true);apunta(gram.todo(),libre.todo()+(this.espera?' · '+corto.todo():''),o[0]);for(const x of[gram,libre,corto])x.texto=x.parcial='';this.cerrando=false;this.firma=this.dicho='';this.habla=this.calla>0?false:this.habla;this.sube=this.dura=this.nombre=0;
      const pend=this.res.length&&!this.res[this.res.length-1].isFinal;if(this.vivo&&activo===this&&(o.length||pend))this._emite(o.length?o:['']  ,true);if(f)f()};
    gram.cierra(ya);libre.cierra(ya);if(this.espera)corto.cierra(ya);else ya()}
}
window.Oido={bitacora,puede,carga,Dictado,get listo(){return listo},get avance(){return avance},get nivel(){return activo?activo.nivel||0:0},
  /* Los nombres de los pacientes entran a la lista de lo que puede oír */
  nombres(l){const s=[...new Set(l||[])].slice(0,400);if(s.join()===nombres.join())return;nombres=s;if(gram&&!activo){gram.quita();gram=null}},
  /* Dentro del toque: el iPhone solo deja encender el sonido así */
  prepara(){try{if(puede()&&!ctx)ctx=new AudioContext();if(ctx&&ctx.state!=='running')ctx.resume()}catch(e){}}};
})();
