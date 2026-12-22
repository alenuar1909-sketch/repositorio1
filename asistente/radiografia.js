/* Dibuja una panorámica ilustrada. No es la imagen de ninguna persona. */
(function(){
'use strict';
const W=1600,H=800,AN=[46,50,56,54,56,84,82,74],ANI=[38,42,52,54,58,86,84,76];
const mezcla=i=>{let x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)};
function lugares(){
  const r={};
  for(const q of [1,2,3,4]){const sup=q<3,izq=q===1||q===4,a=sup?AN:ANI;let x=0;
    for(let n=1;n<=8;n++){const w=a[n-1]*(sup?1:1.02);x+=w/2;const u=x/560,s=izq?-1:1;
      const sonrisa=440-58*u*u;
      r[q*10+n]={x:800+s*x,y:sonrisa+(sup?-5:5),w:w*.97,sup,n,giro:s*(sup?-1:1)*(n>6?u*13:u*5)+(n===8&&!sup?s*-24:0)};x+=w/2-1.5}}
  return r;
}
const P=lugares();
function diente(id,extra){
  const p=P[id],{w,n}=p,k=n<4?1:n<6?.92:.86,hc=(n===3?78:n<3?74:n<6?64:62)*k,hr=(n===3?146:n<3?132:n<6?132:112)*(n===8?.75:1)*(p.sup?1:1.04)*(1+(mezcla(id)-.5)*.08);
  const a=w/2,c=a*.76,s=p.sup?1:-1,Y=v=>(-v*s).toFixed(1);let d,pulpa;
  const borde=n<3?`L${a*.92},${Y(4)} Q0,${Y(-2)} ${-a*.92},${Y(4)}`:n===3?`L${a*.84},${Y(12)} Q${a*.25},${Y(-6)} 0,${Y(-5)} Q${-a*.25},${Y(-6)} ${-a*.84},${Y(12)}`:n<6?`L${a*.86},${Y(8)} Q${a*.45},${Y(-5)} 0,${Y(7)} Q${-a*.45},${Y(-5)} ${-a*.86},${Y(8)}`:`L${a*.94},${Y(8)} Q${a*.6},${Y(-6)} ${a*.3},${Y(4)} Q0,${Y(10)} ${-a*.3},${Y(4)} Q${-a*.6},${Y(-6)} ${-a*.94},${Y(8)}`;
  if(n<6){const t=hc+hr;
    d=`M${c},${Y(hc)} Q${a*1.06},${Y(hc*.5)} ${a*.92},${Y(6)} ${borde} Q${-a*1.06},${Y(hc*.5)} ${-c},${Y(hc)} Q${-c*.8},${Y(hc+hr*.6)} ${-a*.12},${Y(t)} Q0,${Y(t+5)} ${a*.12},${Y(t)} Q${c*.8},${Y(hc+hr*.6)} ${c},${Y(hc)}Z`;
    pulpa=`M0,${Y(hc*.55)} Q${a*.2},${Y(hc)} ${a*.07},${Y(t-14)} L${-a*.07},${Y(t-14)} Q${-a*.2},${Y(hc)} 0,${Y(hc*.55)}Z`;
  }else{const t=hc+hr,f=hc+hr*.28;
    d=`M${c},${Y(hc)} Q${a*1.08},${Y(hc*.5)} ${a*.94},${Y(8)} ${borde} Q${-a*1.08},${Y(hc*.5)} ${-c},${Y(hc)} Q${-a*.98},${Y(hc+hr*.55)} ${-a*.6},${Y(t)} Q${-a*.44},${Y(t+4)} ${-a*.36},${Y(t-10)} Q${-a*.16},${Y(f+20)} 0,${Y(f)} Q${a*.16},${Y(f+20)} ${a*.36},${Y(t-10)} Q${a*.44},${Y(t+4)} ${a*.6},${Y(t)} Q${a*.98},${Y(hc+hr*.55)} ${c},${Y(hc)}Z`;
    pulpa=`M${-a*.34},${Y(hc*.6)} Q0,${Y(hc*.76)} ${a*.34},${Y(hc*.6)} Q${a*.5},${Y(hc*1.1)} ${a*.5},${Y(t-16)} L${a*.44},${Y(t-16)} Q${a*.34},${Y(hc*1.2)} 0,${Y(hc*1.02)} Q${-a*.34},${Y(hc*1.2)} ${-a*.44},${Y(t-16)} L${-a*.5},${Y(t-16)} Q${-a*.5},${Y(hc*1.1)} ${-a*.34},${Y(hc*.6)}Z`;}
  const con=extra.conductos.includes(id),res=extra.resinas.includes(id),g=p.sup?'gs':'gi';
  return `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.giro.toFixed(1)})">
<path d="${d}" fill="none" stroke="#14161a" stroke-width="7" opacity=".55"/><path d="${d}" fill="none" stroke="#c9ccd0" stroke-width="2" opacity=".28" transform="scale(1.1 1.05)"/>
<path d="${d}" fill="url(#${g})"/><clipPath id="c${id}"><path d="${d}"/></clipPath><g clip-path="url(#c${id})">
<path d="M${-a*1.1},${Y(-10)}H${a*1.1}V${Y(hc*.5)} Q0,${Y(hc*.16)} ${-a*1.1},${Y(hc*.5)}Z" fill="#fff" opacity=".42" filter="url(#b3)"/>
<path d="${pulpa}" fill="${con?'#fff':'#33363b'}" opacity="${con?1:.62}" filter="url(#b1)"/>
${res?`<path d="M${-a*.5},${Y(-4)} Q${-a*.42},${Y(hc*.36)} 0,${Y(hc*.32)} Q${a*.5},${Y(hc*.36)} ${a*.42},${Y(-4)}Z" fill="#fff"/>`:''}
<path d="${d}" fill="none" stroke="#fff" stroke-width="3" opacity=".25"/></g></g>`;
}
function svg(e){
  const orden=[8,7,6,5,4,3,2,1],ids=[1,2,3,4].flatMap(q=>orden.map(n=>q*10+n)).filter(i=>!e.ausentes.includes(i));
  const lado=s=>`<g transform="translate(800 0) scale(${s} 1)">
<path d="M0,742 C190,744 380,706 520,610 C600,552 622,430 640,300 C648,230 668,170 690,150 C712,136 728,160 722,196 C716,262 742,300 716,430 C694,560 610,668 470,734 C330,790 150,796 0,794Z" fill="#aeb2b7" opacity=".5" filter="url(#b8)"/>
<path d="M0,770 C210,772 420,730 560,620 C640,552 676,440 690,250" fill="none" stroke="#e6e8ea" stroke-width="15" opacity=".5" filter="url(#b3)"/>
<path d="M660,330 C640,470 590,560 470,628 C400,664 320,672 262,664" fill="none" stroke="#17191d" stroke-width="13" opacity=".5" filter="url(#b3)"/>
<path d="M90,210 C170,120 400,110 500,190 C560,250 520,300 430,296 C300,290 160,300 90,210Z" fill="#0b0c0f" opacity=".62" filter="url(#b8)"/><path d="M80,262 C200,306 400,316 540,262" fill="none" stroke="#dfe2e5" stroke-width="7" opacity=".45" filter="url(#b3)"/>
<ellipse cx="64" cy="150" rx="46" ry="84" fill="#0b0c0f" opacity=".6" filter="url(#b8)"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W*2}" height="${H*2}" viewBox="0 0 ${W} ${H}"><defs>
<filter id="b05"><feGaussianBlur stdDeviation=".9"/></filter>${[1,3,8,30].map(v=>`<filter id="b${v}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${v}"/></filter>`).join('')}
<linearGradient id="gs" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#eceef0"/><stop offset=".32" stop-color="#cdd0d4"/><stop offset="1" stop-color="#85898f"/></linearGradient>
<linearGradient id="gi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eceef0"/><stop offset=".32" stop-color="#cdd0d4"/><stop offset="1" stop-color="#8d9197"/></linearGradient>
<radialGradient id="v" cx=".5" cy=".52" r=".62"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></radialGradient>
<filter id="hueso" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".05 .07" numOctaves="4" seed="4"/><feColorMatrix values="0 0 0 0 .8  0 0 0 0 .82  0 0 0 0 .85  1.5 0 0 0 -.55"/></filter>
<filter id="grano" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 .5 0 -.2"/></filter></defs>
<rect width="${W}" height="${H}" fill="#1b1d21"/>
<ellipse cx="800" cy="440" rx="650" ry="250" fill="#6f7379" opacity=".55" filter="url(#b30)"/><rect x="710" y="-20" width="180" height="840" fill="#8b8f95" opacity=".28" filter="url(#b30)"/>
${lado(1)}${lado(-1)}
<path d="M250,330 C500,455 1100,455 1350,330 L1330,250 C1100,300 500,300 270,250Z" fill="#9da1a7" opacity=".32" filter="url(#b8)"/>
<path d="M240,440 C500,560 1100,560 1360,440 L1310,620 C1100,740 500,740 290,620Z" fill="#9da1a7" opacity=".3" filter="url(#b8)"/>
<rect width="${W}" height="${H}" filter="url(#hueso)" opacity=".2"/>
<path d="M170,374 Q800,506 1430,374" stroke="#08090b" stroke-width="13" fill="none" opacity=".8" filter="url(#b3)"/>
<g filter="url(#b05)" opacity=".94">${ids.map(i=>diente(i,e)).join('')}</g>
<rect width="${W}" height="${H}" fill="url(#v)"/><rect width="${W}" height="${H}" filter="url(#grano)" opacity=".16"/></svg>`;
}
const listas={};
/* Se convierte a imagen una sola vez para que el zoom sea fluido */
function imagen(e){
  const k=JSON.stringify(e);
  return listas[k]=listas[k]||new Promise((ok,mal)=>{const i=new Image(),u=URL.createObjectURL(new Blob([svg(e)],{type:'image/svg+xml'}));
    i.onload=()=>{const c=document.createElement('canvas');c.width=W*2;c.height=H*2;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(URL.createObjectURL(b)):mal(new Error('imagen')),'image/jpeg',.9)};i.onerror=mal;i.src=u});
}
window.Radiografia={imagen,P,W,H};
})();
