/* Micrófono compartido por la pantalla y el celular.
   Estados: inactivo → permiso → escuchando → procesando → inactivo, o error.
   Los navegadores, sobre todo Safari, a veces no avisan que terminaron. Por eso cada estado tiene un límite
   y cada sesión un número: ninguna puede dejar el micrófono trabado ni contestar por otra.
   Quién decide que la frase acabó es NUVIA, no el navegador: si ya se entiende, responde rápido; si quedó a medias, espera. */
(function(){
'use strict';
const plano=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
/* Cómo escribe el dictado la palabra “NUVIA”: nuvia, nubia, nuvía, nubya, nuevia, new via, nu bia… */
const CIERTA=/^n(?:u|ou|ew|ue|iu)[bv](?:i|y|ll|e(?=[ao]))[a-z]{0,2}$/,PARTIDA=/^(?:nu|new|niu|nou|nuu) (?:via|bia|vi|bi|ya|vea|villa)$/;
/* Palabras comunes que suenan parecido: solo valen al empezar y si lo que sigue es una orden */
const DUDOSA=/^(?:novia|lluvia|rubia|olivia|obvia|nuria|livia|bolivia|lubia|luvia|muvia|movia|tuvia|nueva|nube|via)$/,SALUDO=/^(?:oye|hola|ok|okey|hey|ey|a|ver)$/;
const VERBO=/^(?:por favor |me |puedes )*(?:abre|abrir|muestra|muestrame|ensena|ensename|pon|ponme|ponle|agrega|agregale|agenda|agendalo|agendale|marca|marcale|llama|manda|mandalo|mandale|busca|buscame|ve|vamos|regresa|cierra|siguiente|caries|corona|anota|apunta|registra|agranda|acerca|aleja|invierte|borra|quita|deshacer|deshaz|cancela|mueve|dame|quiero|cuanto|quien|que|ayuda|arma|haz|hazme|pasa)\b/;
const CUELGA=/(?:^|\s)(?:y|e|o|en|la|el|las|los|de|del|a|al|un|una|que|por|para|con|su|pieza|a las)$/;
function nombre(t){const p=String(t).trim().split(/\s+/),w=p.map(plano);let i=0;while(SALUDO.test(w[i]))i++;
  for(let k=0;k<w.length;k++){const dos=k+1<w.length&&PARTIDA.test(w[k]+' '+w[k+1]);if(dos||CIERTA.test(w[k])){const f=k+(dos?2:1);return{cierta:true,inicio:k<=i,ini:k,fin:f,antes:p.slice(i,k).join(' '),resto:p.slice(f).join(' ').replace(/^[\s,.:;!?]+/,'')}}}
  if(i<w.length&&(DUDOSA.test(w[i])||w[i]==='no'&&w[i+1]==='via')){const f=i+(w[i]==='no'?2:1);return{cierta:false,inicio:true,ini:i,fin:f,saludo:/^(oye|hola|ok|okey|hey|ey)$/.test(w[0]),pal:w[i],antes:'',resto:p.slice(f).join(' ').replace(/^[\s,.:;!?]+/,'')}}
  return null}
/* Une los pedazos. Android repite la frase completa en cada pedazo; ahí el nuevo reemplaza al anterior. */
function junta(l,k){let a='';for(const x of l){const t=((x[k]||x[0]).transcript||'').trim();if(!t)continue;a=a&&!(plano(t)+' ').startsWith(plano(a)+' ')?a+' '+t:t}return a}

window.Voz=function({alEscuchar,alParcial,alTerminar,alError,alEstado,alLlamar,alVigilar,alLista,valora}){
  const Nav=window.SpeechRecognition||window.webkitSpeechRecognition,propio=()=>window.Oido&&window.Oido.listo&&window.Oido.puede();if(!Nav&&!(window.Oido&&window.Oido.puede()))return null;
  const plazo=()=>T.sigue;let trozo=null,cabo=0; // la conversación queda abierta este tiempo
  const nuevo=()=>{if(propio())return new window.Oido.Dictado();if(!Nav)throw new Error('cargando');return new Nav()};
  const ERR={'not-allowed':'Permite el micrófono en el navegador.','service-not-allowed':'El dictado está apagado en este equipo. En iPad o iPhone se enciende en Ajustes, General, Teclado, Activar dictado.','no-speech':'No te escuché. Toca y háblame otra vez.','network':'El dictado necesita internet.','audio-capture':'No encontré un micrófono.'};
  const T=Object.assign({silencio:12000,cierre:1500,final:650,quieta:1300,duda:1500,cuelga:2500,despierta:14000,sigue:20000,tope:45000,arranque:4000,vigilia:36e5,vida:/Apple/.test((window.navigator||{}).vendor||'')?1e9:50000,suelta:1500,respiro:200,ronda:250,negado:5000},window.VozTiempos);
  /* Un solo micrófono a la vez. Soltarlo tarda, sobre todo en Safari; si se abre otro antes de que el navegador avise que
     terminó, el nuevo parece encendido pero queda sordo. Por eso todo lo que abre pasa por aquí y espera ese aviso. */
  const SAFARI=/Apple/.test((window.navigator||{}).vendor||'');let saliendo=null,sigueCon=null;
  function deja(v){if(!v)return;v.onstart=v.onresult=v.onerror=null;v.onend=null;if(v.acabo)return;saliendo=v;const ya=()=>{if(saliendo!==v)return;clearTimeout(v.plazo);saliendo=null;const f=sigueCon;sigueCon=null;if(f)f();else vuelta()};
    v.onend=()=>{v.onend=null;setTimeout(ya,SAFARI&&!v.propio?T.respiro:20)};v.plazo=setTimeout(ya,T.suelta);try{v.abort()}catch(e){ya()}}
  const libre=f=>{if(saliendo)sigueCon=f;else f()};
  /* Lo ya atendido de una escucha que sigue abierta se borra, para no obedecerlo dos veces. El mismo renglón puede seguir creciendo
     (se quita lo viejo), corregirse (“treinta y seis” pasa a “36”) o empezar de cero con otra frase, como hace Apple tras una pausa. */
  const pal=t=>t?t.split(' ').length:0;
  const resta=(v,l)=>{l=[...l];v.res=l;const h=v.hecho;if(!h)return l;
    const x=l[h.i];if(x&&!h.nuevo){const p=plano(x[0].transcript),a=p.split(' '),b=h.t.split(' ');
      if(p&&pal(p)<h.n){if(a.length>1&&a[0]===b[0]&&a[1]===b[1]&&Date.now()-h.a<1500){h.t=p;h.n=pal(p)}else if(Date.now()-h.a>400||a[1]&&a[1]!==b[1])h.nuevo=true}
      else if(a.length>1&&a[0]!==b[0]&&a[1]!==b[1])h.nuevo=true}
    const quita=t=>{const p=plano(t);return p===h.t&&Date.now()-h.a<1500?'':p.startsWith(h.t+' ')?t.trim().split(/\s+/).slice(pal(h.t)).join(' '):t}; // Android repite lo anterior al frente
    return l.map((x,i)=>i===h.i&&h.nuevo?x:Object.assign([...x].map(a=>({transcript:i>h.i?(h.t?quita(a.transcript):a.transcript):i<h.i?'':a.transcript.trim().split(/\s+/).slice(h.n).join(' ')})),{isFinal:x.isFinal}))};
  const atendido=v=>{const l=v.res||[],i=l.length-1;if(i>=0){const t=plano(l[i][0].transcript);v.hecho={i,a:Date.now(),t,n:l[i][0].transcript.trim().split(/\s+/).length}}};
  /* Qué tanto se entiende: v 0 nada, 1 falta un dato, 2 completa; ms, cuánto esperar por si sigue hablando */
  const juzga=(t,s)=>t&&valora?valora(t,s):{v:t?2:0};
  let r=null,estado='inactivo',n=0,reloj=0,yaAbrio=false,cands=[],previo='',ultima='',saca=null,limite=0,tope=0,vueltas=0,red=0,parando=false,sigue=false,llamada=false,antes='',seguidas=0;
  const pon=e=>{estado=e;if(alEstado)alEstado(e,sigue)},espera=(ms,f)=>{clearTimeout(reloj);reloj=setTimeout(f,Math.max(0,ms))};
  const vivo=()=>estado==='permiso'||estado==='escuchando'||estado==='procesando';
  const mejor=()=>{let b=cands[0]||'',v=Math.min(2,juzga(b,sigue).v);for(const c of cands.slice(1)){const w=Math.min(2,juzga(c,sigue).v);if(w>v){b=c;v=w}}return{t:b.trim(),v}};
  const suelta=()=>{const v=r;r=null;deja(v)};
  function cierra(error){ // único punto de salida
    if(!vivo())return;clearTimeout(reloj);n++;let m=error?{t:'',v:0}:mejor();
    if(!error&&!m.t&&antes&&juzga(antes).v===2)m={t:antes,v:2}; // “abre la agenda, NUVIA”
    const s=sigue,c=cands,q=llamada;
    const g=r;r=null;let guarda=g&&!g.acabo&&(!error||error===ERR['no-speech'])?g:null; // la misma escucha sirve para lo que sigue: en iPhone reabrir falla
    if(guarda){atendido(g);if(quiere){atiende(g);guarda=null}else{g.onstart=g.onresult=g.onerror=null;g.onend=()=>{g.acabo=true}}}else{if(quiere)lista(false);deja(g)}
    cands=[];previo=antes='';sigue=llamada=false;turno=Date.now()+150;
    pon(error&&!s?'error':'inactivo');alTerminar();let mas=false;
    if(error){if(!s&&!(q&&error===ERR['no-speech']))alError(error)}
    else if(m.t&&!(s&&m.v<2)){mas=alEscuchar(m.t,c)===true;
      if(mas&&quiere)sigueHasta=Date.now()+plazo();
      else if(mas&&seguidas++<3){sigue=true;pon('permiso');empieza(plazo());
        if(guarda&&!guarda.acabo){r=guarda;guarda=null;n++;saca=todo;conecta(r,n,2);pon('escuchando');espera(plazo(),()=>cierra())}else espera(200,()=>arranca(1))}
      else seguidas=0}
    if(guarda)deja(guarda);
  }
  function empieza(ms){cands=[];previo=antes=ultima='';limite=Date.now()+ms;tope=vueltas=red=0;parando=false}
  function otraVez(ms,intento){n++;const k=n;suelta();espera(ms,()=>{if(k===n)arranca(intento)})}
  function conecta(v,s,intento){
    const mio=f=>e=>{if(s===n)f(e)};let base=0;
    v.onresult=mio(e=>{const l=resta(v,e.results).slice(base),c=[...new Set(saca(l).map(t=>(previo+' '+t).trim()).filter(Boolean))],fin=l.length>0&&l[l.length-1].isFinal===true,t=c[0]||'';
      if(!t){cands=[];if(antes&&fin)espera(T.duda,()=>cierra());return}
      const firma=t+'|'+fin;cands=c;if(firma===ultima)return;ultima=firma;tope=tope||Date.now()+T.tope;alParcial(t);const j=juzga(t,sigue),m=fin&&j.v<2?juzga(mejor().t,sigue):j;
      if(fin)pon('procesando');else if(estado!=='escuchando')pon('escuchando');
      const ms=CUELGA.test(plano(t))?T.cuelga:m.v===2?Math.max(j.ms||0,fin?v.propio?Math.min(300,T.final):T.final:T.quieta):fin?T.duda:T.duda+500;
      espera(Math.min(ms,tope-Date.now()),()=>{if(sigue&&mejor().v<2){base+=l.length;cands=[];ultima='';if(Date.now()<limite){pon('escuchando');return espera(limite-Date.now(),()=>cierra())}}cierra()})});
    v.onerror=mio(e=>{const c=e.error;if(c==='no-speech'||c==='aborted')return; // sigue onend, que decide si reabre
      if(c==='network'&&!red++)return otraVez(400,1);cierra(ERR[c]||'El micrófono falló. Tócalo otra vez.')});
    v.onend=mio(()=>{v.acabo=true;const m=mejor();if(parando||(m.v===2&&!CUELGA.test(plano(m.t))))return cierra();
      if(vueltas++<2&&(m.t||Date.now()<limite)){previo=m.t;ultima='';n++;const k=n;suelta();
        if(m.t)espera(T.cuelga,()=>cierra());else espera(limite-Date.now(),()=>cierra(ERR['no-speech']));setTimeout(()=>{if(k===n&&vivo())arranca(2,!!m.t)},120);return}
      cierra(m.t?'':ERR['no-speech'])});
  }
  const todo=l=>[0,1,2,3,4].filter(k=>!k||[...l].some(x=>x[k])).map(k=>junta(l,k));
  function arranca(intento,conTexto){const k=n;libre(()=>{if(k===n&&vivo())abre(intento,conTexto)})}
  function abre(intento,conTexto){
    const s=++n;saca=todo;try{r=nuevo()}catch(e){return cierra('Estoy preparando mi oído. Intenta en unos segundos.')}r.lang='es-MX';r.interimResults=true;r.continuous=true;r.maxAlternatives=5;conecta(r,s,intento);
    r.onstart=e=>{if(s!==n)return;if(!vueltas&&!sigue&&!llamada)limite=Date.now()+T.silencio;yaAbrio=true;if(estado==='permiso')pon('escuchando');if(!conTexto)espera(limite-Date.now(),()=>cierra(ERR['no-speech']))};
    const otra=ms=>{if(conTexto)return;if(intento<2)otraVez(ms,intento+1);else cierra('El micrófono está ocupado. Tócalo otra vez.')};
    try{r.start();if(yaAbrio&&!conTexto)espera(T.arranque,()=>otra(300))}catch(e){otra(300)} // la primera vez se espera a que la persona dé permiso
  }
  /* Espera la palabra “NUVIA”. El navegador no garantiza escucha continua: se corta solo cada tanto y aquí se vuelve a abrir en el acto.
     Reacciona en cuanto la oye, sin esperar el final de la frase, y la misma escucha recibe la orden: no se pierde nada en medio.
     Solo con la pestaña a la vista, nunca mientras NUVIA habla, y se apaga sola si nadie la usa. */
  let negado=false,guardia=null,quiere=false,fallas=0,turno=0,uso=0,ronda=0,sigueHasta=0,avisado=false;
  const lista=b=>{if(b)negado=false;if(b!==avisado){avisado=b;if(alLista)alLista(b,negado)}};
  /* El iPhone a veces niega reabrir el micrófono si nadie tocó la pantalla. No es que hayan quitado el permiso: se espera un toque y se retoma. */
  const niega=()=>{negado=true;guardia=null;avisado=false;turno=Date.now()+T.negado;if(alLista)alLista(false,true)};
  const toque=()=>{if(!quiere||vivo())return;if(propio())window.Oido.prepara();const g=guardia;tocado=Date.now();if(SAFARI&&g&&g.solo&&!g.algo){g.solo=false;turno=0;calla();return} // reabierta sin toque y sin haber oído nada: puede estar sorda
    if(negado){fallas=turno=0;vuelta()}};let tocado=0,negadas=0,firmes=0;
  ['pointerup','click','keydown'].forEach(k=>document.addEventListener(k,toque,true));
  const calla=()=>{const g=guardia;guardia=null;if(g){clearTimeout(g.quieto);lista(false);deja(g)}};
  function vigila(si,motivo){si=!!si;if(si===quiere)return;quiere=si;clearInterval(ronda);sigueHasta=0;if(si){uso=Date.now();fallas=turno=negadas=firmes=0;negado=false;ronda=setInterval(vuelta,T.ronda);vuelta()}else{calla();if(vivo()&&llamada){cands=[];antes='';cierra()}lista(false)}if(alVigilar)alVigilar(si,motivo||'')}
  function despierta(g,i,h){ // la escucha de guardia se vuelve la de la orden
    clearTimeout(g.quieto);guardia=null;r=g;uso=Date.now();sigueHasta=0;trozo=null;empieza(T.despierta);llamada=true;antes=h.antes.split(/\s+/).length<=8?h.antes:'';
    saca=l=>{l=l.slice(i);const c=[];for(let k=0;k<5;k++){if(k&&!l.some(x=>x[k]))break;const t=junta(l,k),b=nombre(t);if(b)c.push(b.resto)}return c.length?c:g.propio?[junta(l,0)]:[junta(l,0).split(/\s+/).slice(h.fin).join(' ')]};
    conecta(g,++n,2);pon('escuchando');espera(T.despierta,()=>cierra());if(alLlamar&&alLlamar()===false){antes='';cierra()} // hay una ventana abierta
  }
  function oye(g,e,quieto){
    const l=resta(g,e.results);for(let i=quieto?Math.max(0,l.length-1):e.resultIndex||0;i<l.length;i++){const x=l[i],fin=x.isFinal||quieto;
      for(let k=0;k<5&&x[k];k++){const h=nombre(x[k].transcript);if(!h)continue;
        const sola=!h.resto&&!k&&(h.saludo||/^(novia|lluvia|lubia|luvia|muvia|movia|tuvia)$/.test(h.pal));
        if(h.cierta?!k||h.inicio:fin&&(sola||(VERBO.test(plano(h.resto))&&juzga(h.resto).v===2))){despierta(g,i,h);const f=r&&r.onresult;if(f)f(e);return}}
      if(fin&&Date.now()<sigueHasta){for(let k=0;k<5&&x[k];k++){let t=x[k].transcript.trim();if(!t)continue;
        /* Una pausa a media frase la parte en dos: “caries en la…” “…treinta y seis”. Se prueba junta con lo que quedó sin entender. */
        const jun=trozo&&Date.now()-trozo.a<6000?trozo.t+' '+t:'';if(jun&&juzga(jun,true).v===2&&(juzga(t,true).v<2||CUELGA.test(plano(trozo.t))))t=jun;
        else if(juzga(t,true).v<2){if(!k){const m=jun||t;trozo={t:m.split(/\s+/).slice(-30).join(' '),a:Date.now()};alParcial(t);if(CUELGA.test(plano(t)))sigueHasta=Math.max(sigueHasta,Date.now()+6000)}continue}
        clearTimeout(cabo);if(CUELGA.test(plano(t))&&!k){trozo={t,a:Date.now()};alParcial(t);sigueHasta=Math.max(sigueHasta,Date.now()+6000);cabo=setTimeout(()=>{if(trozo&&trozo.t===t&&!vivo()){trozo=null;if(alEscuchar(t,[t])===true)sigueHasta=Date.now()+plazo()}},T.cuelga);break}
        {trozo=null;uso=Date.now();atendido(g);sigueHasta=0;alParcial(t);if(alEscuchar(t,[t])===true)sigueHasta=Date.now()+plazo();return}}}}
  }
  function vuelta(){
    if(!quiere)return;if(vivo()||document.hidden||('speechSynthesis' in window&&speechSynthesis.speaking))return calla();
    const ya=Date.now();if(ya-uso>T.vigilia)return vigila(false,'Dejé de esperar la palabra “NUVIA” porque pasó una hora sin usarse.');
    if(guardia){const g=guardia; // hay navegadores que se quedan sordos sin avisar: se renueva en un silencio
      if((g.lista&&!g.propio&&ya-g.desde>T.vida&&ya-g.oyo>2500)||(!g.lista&&yaAbrio&&ya-g.desde>T.arranque)){calla();turno=ya+60}return}
    if(ya<turno||saliendo||!Nav&&!propio())return;const g=nuevo();g.desde=ya;g.solo=yaAbrio&&ya-tocado>1000;g.lang='es-MX';g.continuous=true;g.interimResults=true;g.maxAlternatives=5;
    atiende(g);try{g.start()}catch(e){guardia=null;fallas++;turno=Date.now()+Math.min(8000,400*fallas)}
  }
  function atiende(g){guardia=g;g.oyo=Date.now();
    g.onstart=()=>{g.lista=yaAbrio=true;lista(true)};
    g.onresult=e=>{g.algo=true;fallas=negadas=firmes=0;g.oyo=Date.now();lista(true);clearTimeout(g.quieto);oye(g,e);if(guardia===g&&e.results.length&&!e.results[e.results.length-1].isFinal)g.quieto=setTimeout(()=>{if(guardia===g)oye(g,e,true)},T.quieta)};
    g.onerror=e=>{if(e.error==='toque'){if(g!==guardia)return;g.acabo=true;g.onend=null;niega()}else if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error)){if(g!==guardia)return;g.acabo=true;if(yaAbrio&&++negadas<9&&!(tocado&&g.desde>=tocado&&g.desde-tocado<300&&++firmes>2)){g.onend=null;niega()}else vigila(false,ERR[e.error])}else if(e.error!=='no-speech'&&e.error!=='aborted'){fallas++;if(fallas>1)lista(false)}};
    g.onend=()=>{g.acabo=true;if(g!==guardia)return;clearTimeout(g.quieto);guardia=null;const ms=fallas?Math.min(8000,500*2**fallas):Date.now()-g.desde<1000?300:40;turno=Date.now()+ms;setTimeout(vuelta,ms+5)};
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(vivo()&&estado!=='permiso'){cands=[];previo=antes='';cierra()}}else{turno=0;vuelta()}});
  if(window.addEventListener)window.addEventListener('online',()=>{fallas=turno=0;vuelta()});
  return{get activo(){return vivo()},get estado(){return estado},
    iniciar(){if(vivo())return;uso=Date.now();sigue=llamada=false;seguidas=0;empieza(T.silencio);pon('permiso');
      if(guardia&&guardia.lista&&!guardia.acabo){const g=guardia;guardia=null;clearTimeout(g.quieto);atendido(g);r=g;n++;saca=todo;conecta(g,n,2);pon('escuchando');return espera(T.silencio,()=>cierra(ERR['no-speech']))}
      if(guardia)calla();arranca(1)},
    vigila,get vigilando(){return quiere},cambia(){if(guardia&&!guardia.propio&&!vivo()){turno=0;calla()}}, // ya está listo el oído propio
    parar(){if(!vivo())return;seguidas=9;if(estado==='permiso'||!r||llamada||sigue)return cierra();parando=true;pon('procesando');try{r.stop()}catch(e){}espera(T.cierre,()=>cierra())}};
};
window.Voz.nombre=nombre;
})();
