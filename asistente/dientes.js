/* Dientes: imágenes hechas a partir de modelos anatómicos reales.
   BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japón. Todas las medidas van en milímetros. */
(function(){
'use strict';
/* ancho, [caja de la vista oclusal], alto de corona, largo total */
const D={11:[9.2,[.21,3.43,9,10.57],10.5,26.9],12:[8.3,[.14,3.57,8.14,10.64],9.5,28.6],13:[9.1,[.14,2.86,8.93,11.14],10.3,30.4],14:[8.1,[.14,2.36,7.93,11.64],8.6,27.2],15:[8.9,[.21,2.57,8.71,11.43],8,24.9],16:[11.3,[.14,1.5,11.14,12.71],7.6,23.2],17:[10,[.14,1.36,9.86,12.21],7.3,22],41:[6.3,[.14,3.71,6.14,10.29],9,29.1],42:[6.3,[.14,3.07,6.07,10.86],9.4,28.3],43:[8.4,[.14,3,8.29,11],10.8,28.5],44:[8.3,[.14,2.57,8.14,11.5],8.7,23.9],45:[8,[.21,2.64,7.79,11.36],8.1,24.1],46:[12.4,[.14,1.5,12.29,12.5],7.6,21.1],47:[11.9,[.14,1.71,11.79,12.36],7.2,18.8]};
const AL=45,COL={caries:'#FF3B30',resina:'#0A84FF',sellador:'#30D158'};let serie=0;
/* El tercer molar usa la forma del segundo */
/* Los de leche (51 a 85) usan la forma del permanente que más se parece, más chica */
function dato(n){const q0=n/10|0,le=q0>4,q=le?q0-4:q0,k0=n%10,k=le&&k0>3?6:k0,m=k===8,b=(q<3?10:40)+(m?7:k),[w,c,cr,l]=D[b];return{b,w,w0:w,c,cr,l,sup:q<3,izq:q===2||q===3,mol:k>5}}
function dibuja(n,h=[],b=[],base=''){
  const d=dato(n),{w0:w,c,cr,l,sup}=d,id='z'+(++serie),t=(x,l2)=>l2.some(y=>y.tipo===x);
  const aus=t('ausente',h)||t('ausente',b),imp=t('implante',h)||t('implante',b),src=v=>`${base}assets/dientes/${v}.webp`;
  /* vista lateral: el borde de la corona cae en yB; s apunta hacia la raíz */
  const oy=sup?31:-1,ly=sup?-1:12,yB=sup?30:13,s=sup?-1:1,cx=w/2;
  const lat=`<image href="${src('v'+d.b)}" x="0" y="${ly}" width="${w}" height="32"/>`,ocl=`<image href="${src('o'+d.b)}" x="0" y="${oy}" width="${w}" height="14"/>`;
  const ry=(a,z)=>{const p=yB+s*a,q=yB+s*z;return`y="${Math.min(p,q)}" height="${Math.abs(q-p)}"`};
  const W=c[2]-c[0],H=c[3]-c[1],mx=(c[0]+c[2])/2,my=oy+(c[1]+c[3])/2,v=sup?-1:1;
  const sitio={oclusal:[mx,my,W*.25,H*.21],mesial:[c[2]-W*.1,my,W*.17,H*.27],distal:[c[0]+W*.1,my,W*.17,H*.27],vestibular:[mx,my+v*H*.39,W*.27,H*.15],lingual:[mx,my-v*H*.39,W*.27,H*.15]};
  const lado={mesial:[w*.86,yB+s*cr*.5,1.5,2.1],distal:[w*.14,yB+s*cr*.5,1.5,2.1],vestibular:[cx,yB+s*cr*.55,2,1.8]};
  const e=(p,f)=>p?`<ellipse cx="${p[0].toFixed(2)}" cy="${p[1].toFixed(2)}" rx="${p[2].toFixed(2)}" ry="${p[3].toFixed(2)}" fill="${f}" filter="url(#${id}f)"/>`:'';
  const marca=(x,bor)=>{const cl=`class="m ${x.tipo}${bor?' bor':''}"`,f=x.hecho&&COL[x.tipo]?'#0A84FF':COL[x.tipo],v2=x.hecho?'#0A84FF':'#7C5CFF';
    if(f)return(x.caras.length?x.caras:['oclusal']).map(z=>`<g ${cl} mask="url(#${id}m)">${e(sitio[z],f)}${e(lado[z],f)}</g>`).join('');
    if(x.tipo==='corona'||x.tipo==='implante')return`<g ${cl} mask="url(#${id}m)" fill="${v2}"><rect x="0" width="${w}" ${ry(-.5,cr+.2)} opacity=".55"/><rect x="0" y="${oy}" width="${w}" height="14" opacity=".5"/></g>`;
    if(x.tipo==='endodoncia')return`<g ${cl} stroke="${v2}" stroke-width=".95" stroke-linecap="round" fill="none">${(d.mol?[-.2,.2]:[0]).map(k=>`<path d="M${cx},${yB+s*cr*.6} Q${cx+k*w*.9},${yB+s*cr} ${cx+k*w},${yB+s*(l-3.2)}"/>`).join('')}</g>`;
    if(x.tipo==='extraccion')return`<path ${cl} d="M${cx-3},${yB+s*4} ${cx+3},${yB+s*(l-4)}M${cx+3},${yB+s*4} ${cx-3},${yB+s*(l-4)}" stroke="#FF3B30" stroke-width="1.1" stroke-linecap="round"/>`;
    if(x.tipo==='carilla')return`<g ${cl} mask="url(#${id}m)" fill="${v2}"><rect x="0" width="${w}" ${ry(-.5,cr*.85)} opacity=".45"/></g>`;
    if(x.tipo==='fractura')return`<path ${cl} d="M${cx-w*.36},${yB+s*cr*.75} l${w*.2},${-s*1.9} l${w*.13},${s*1.5} l${w*.2},${-s*2.1} l${w*.2},${s*1.2}" fill="none" stroke="#FF3B30" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round"/>`;
    return''};
  const tornillo=imp?`<image href="${src('implante')}" x="${cx-2.75}" y="${-1-(cr-8.4)}" width="5.5" height="32"${sup?'':' transform="translate(0 43) scale(1 -1)"'}/>`:'';
  const raiz=imp?` clip-path="url(#${id}c)"`:'';
  return`<svg class="diente" viewBox="0 0 ${w} ${AL-2}" aria-hidden="true"><defs><filter id="${id}f" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation=".28"/></filter><mask id="${id}m" style="mask-type:alpha">${lat}${ocl}</mask><clipPath id="${id}c"><rect x="0" width="${w}" ${ry(-2,cr)}/><rect x="0" y="${oy}" width="${w}" height="14"/></clipPath></defs><g${d.izq?` transform="translate(${w} 0) scale(-1 1)"`:''}>${tornillo}<g${raiz} class="${aus&&!imp?'falta':''}">${lat}${ocl}</g>${h.map(x=>marca(x,0)).join('')}${b.map(x=>marca(x,1)).join('')}</g></svg>`;
}
const orden=q=>(q===1||q===4?[8,7,6,5,4,3,2,1]:[1,2,3,4,5,6,7,8]).map(k=>q*10+k);
const leche=q=>(q===5||q===8?[5,4,3,2,1]:[1,2,3,4,5]).map(k=>q*10+k);
window.Dientes={dibuja,leche:[[...leche(5),...leche(6)],[...leche(8),...leche(7)]],ancho:n=>dato(n).w,arcos:[[...orden(1),...orden(2)],[...orden(4),...orden(3)]]};
})();
