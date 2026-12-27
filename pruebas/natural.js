// Frases como se dicen de verdad (natural*.txt) y plática que no debe obedecer. Uso: node natural.js
const fs=require('fs'),{entender,dirigida}=require('../asistente/cerebro.js'),P=['Ana Torres','Luis Medina','Mariana Ríos'],A=new Date(2026,11,28,11).getTime();
const X={pend:{pendiente:true,lista:true,ultimo:'caries'},rx:{vista:'radiografia'},opc:{opciones:true,horas:[960,1020,1080]}},J=o=>o.tipo==='varias'?o.lista.map(x=>JSON.stringify(x)).join(' + '):JSON.stringify(o);let n=0,f=0;const ok=(t,v,x='')=>{n++;if(!v){f++;console.log('FALLA',t,x)}};
for(const k of['','2','3','4'])for(const l of fs.readFileSync(__dirname+'/natural'+k+'.txt','utf8').split('\n')){if(!l||l[0]==='#')continue;const[t,q,c]=l.split('|').map(x=>x.trim()),x={pacientes:P,real:true,ahora:A,...X[c]};const a=J(entender(t,x)),b=q.split(' + ').map(z=>JSON.stringify(entender(z,x))).join(' + ');ok(t,a===b,a+' ≠ '+b)}
/* Con la conversación abierta: la plática nunca cambia datos */
for(const t of fs.readFileSync(__dirname+'/platica.txt','utf8').trim().split('\n')){const o=entender(t,{pacientes:P,real:true,ahora:A});ok('plática: '+t,!dirigida(t,o)||['ver','zoom'].includes(o.tipo),J(o))}
/* Un sí guarda, así que tiene que ser inequívoco */
for(const t of['claro es el','va a doler','sí pero no','está bien feo','ya','maría','sí me duele','todo el día','claro que no'])ok('no confirma: '+t,entender(t,{...X.pend}).tipo!=='si');
for(const t of['sí','sí claro','claro que sí','ajá, correcto','sí, guárdalo por favor','está bien','así es','va','confirmar'])ok('confirma: '+t,entender(t,{...X.pend}).tipo==='si');
/* Memoria de la conversación */
const L=o=>(o.lista||[]).map(x=>x.pieza+x.tipo).join();ok('¿en qué pieza?',L(entender('en la treinta y seis',{falta:{concepto:'caries'}}))==='36caries');ok('¿qué tiene la 36?',L(entender('una corona',{falta:{pieza:36}}))==='36corona');ok('¿de cuánto?',entender('del quince',{falta:{descuento:true}}).pct===15);ok('¿de cuánto es el pago?',entender('dos mil con tarjeta',{falta:{pago:true}}).monto===2000);ok('ahí mismo',L(entender('ponle ahí mismo una corona',{reciente:36}))==='36corona');
for(const t of['un supercalifragilistico raro','xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx y',''])ok('palabra rara no truena',!!entender(t,{}).tipo);
console.log(f?f+' de '+n+' fallan':'todo bien, '+n+' comprobaciones');process.exit(f?1:0);
