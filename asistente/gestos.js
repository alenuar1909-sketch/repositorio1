/* Control con la mano frente a la cámara. Solo sirve para ver y moverse: aquí no existe ninguna acción que guarde datos.
   La imagen se analiza en este equipo; no se graba ni se manda a ningún lado. */
(function(raiz){
'use strict';
/* De 21 puntos de la mano a un gesto. Todo se mide contra el tamaño de la palma, para que funcione cerca o lejos. */
function lee(p,ancho=4/3){
  const d=(a,b)=>Math.hypot((p[a].x-p[b].x)*ancho,p[a].y-p[b].y),tam=d(0,9);if(!tam)return null;
  const largo=(punta,medio)=>d(punta,0)>d(medio,0)*1.12&&d(punta,0)>tam*1.25,i=largo(8,6),m=largo(12,10),a=largo(16,14),q=largo(20,18),pinza=d(4,8)/tam;
  const g=pinza<.3&&d(8,0)>tam*1.15?'pellizco':i&&m&&a&&q&&pinza>.5?'abierta':i&&!m&&!a&&!q?'indice':!i&&!m&&!a&&!q&&d(8,0)<tam*1.25?'puno':'otra';
  const x=g==='indice'?p[8].x:(p[0].x+p[9].x)/2,y=g==='indice'?p[8].y:(p[0].y+p[9].y)/2;return{g,x:(1-x)*ancho,y,tam}; // en espejo, como la ve la persona
}
/* Convierte la serie de gestos en acciones. Un gesto cuenta hasta que se sostiene, para que un movimiento al pasar no haga nada. */
function maquina(accion){
  let activo=true,g='',cand='',veces=0,desde=0,hecho=false,ini=null,ant=null,eje='',pausa=0,base=0,sens=1;
  const empieza=(n,m,t)=>{g=n;desde=t;hecho=false;ini=ant=m;eje=''};
  return{get activo(){return activo},calibra(b){base=b},sensible(s){sens=s},reinicia(){activo=true;g=cand='';veces=0},
    paso(m,t){
      if(m&&base&&m.tam<base*.6)m=null; // otra persona al fondo
      const n=m?m.g:'';if(n!==cand){cand=n;veces=0}veces++;if(n!==g){if(veces>=3)empieza(n,m,t);return}if(!m)return;
      if(g==='abierta'&&!hecho&&t-desde>800){hecho=true;activo=!activo;return accion({t:'pausa',activo})}
      if(!activo||t<pausa)return;const dx=(m.x-ant.x)/m.tam,dy=(m.y-ant.y)/m.tam;
      if(g==='pellizco'){ant=m;if(Math.abs(dy)>.01)accion({t:'zoom',v:Math.exp(-dy*.9*sens)})}
      else if(g==='indice'){const tx=(m.x-ini.x)/m.tam,ty=(m.y-ini.y)/m.tam;if(!eje){if(Math.hypot(tx,ty)<.35/sens)return;eje=Math.abs(tx)>Math.abs(ty)?'x':'y'}ant=m;accion({t:'mueve',dx:dx*sens,dy:dy*sens});
        if(eje==='x'&&!hecho&&Math.abs(tx)>1.1/sens){hecho=true;pausa=t+500;accion({t:'pasa',dir:tx<0?1:-1})}}
      else if(g==='puno'&&!hecho&&t-desde>900){hecho=true;accion({t:'regresa'})}}};
}
let modelo=null,flujo=null,serie=0,ultima=null;
async function carga(ruta){
  const V=await import(new URL(ruta+'vision/vision_bundle.mjs',document.baseURI).href),u=new URL(ruta+'vision/',document.baseURI).href,f={wasmLoaderPath:u+'vision_wasm_internal.js',wasmBinaryPath:u+'vision_wasm_internal.wasm'};
  const o=d=>({baseOptions:{modelAssetPath:u+'mano.task',delegate:d},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.6,minTrackingConfidence:.6});
  try{return await V.HandLandmarker.createFromOptions(f,o('GPU'))}catch(e){return V.HandLandmarker.createFromOptions(f,o('CPU'))}
}
const Gestos={lee,maquina,get prendido(){return !!flujo},
  async enciende(video,ruta,{accion,ve,aviso}){
    const mio=++serie,fin=t=>{if(mio===serie){Gestos.apaga();aviso(t)}};let f;
    if(!navigator.mediaDevices?.getUserMedia)return fin('Este navegador no permite usar la cámara.');
    try{f=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:640},height:{ideal:480},facingMode:'user'}})}
    catch(e){return fin(e.name==='NotAllowedError'?'No diste permiso para usar la cámara.':e.name==='NotFoundError'?'No encontré una cámara.':'La cámara está ocupada o no responde.')}
    if(mio!==serie){f.getTracks().forEach(t=>t.stop());return}flujo=f;f.getTracks()[0].onended=()=>fin('La cámara se desconectó.');video.srcObject=f;await video.play().catch(()=>{});
    try{modelo=modelo||await carga(ruta)}catch(e){console.warn(e);return fin('No se pudo cargar el control con la mano. Revisa tu internet.')}
    if(mio!==serie)return;const m=maquina(accion);Gestos.m=m;aviso('');let marca=-1,errores=0;
    (function ciclo(){if(mio!==serie)return;
      if(!document.hidden&&video.readyState>=2&&video.currentTime!==marca){marca=video.currentTime;const t=performance.now();
        try{const r=modelo.detectForVideo(video,t),l=r.landmarks[0];ultima=l?lee(l,video.videoWidth/video.videoHeight):null;errores=0;m.paso(ultima,t);ve(ultima?ultima.g:'')}catch(e){if(++errores>10){console.warn(e);return fin('El control con la mano dejó de responder. Enciéndelo otra vez.')}}}
      setTimeout(ciclo,55)})();
  },
  /* Guarda qué tan grande se ve la mano desde donde se va a usar */
  calibra(){if(!ultima||ultima.g!=='abierta')return false;Gestos.m.calibra(ultima.tam);return true},
  apaga(){serie++;ultima=null;if(flujo){flujo.getTracks().forEach(t=>{t.onended=null;t.stop()});flujo=null}}
};
raiz.Gestos=Gestos;if(typeof module!=='undefined')module.exports=Gestos;
})(typeof window!=='undefined'?window:globalThis);
