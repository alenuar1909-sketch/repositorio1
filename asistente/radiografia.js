/* Radiografía panorámica real, con las 32 piezas.
   "X-ray of all 32 human teeth", de Ruhrfisch (Wikimedia Commons), CC BY-SA 4.0. Se recortó y se le subió el contraste; esta versión conserva la misma licencia. */
(function(){
'use strict';
/* Punto donde muerde cada pieza, en pixeles de la imagen */
const L={18:[410,490],17:[528,500],16:[642,510],15:[743,522],14:[813,530],13:[880,542],12:[960,538],11:[1046,535],21:[1145,535],22:[1232,530],23:[1305,530],24:[1375,520],25:[1453,505],26:[1552,495],27:[1668,490],28:[1780,490],48:[448,545],47:[590,565],46:[718,578],45:[822,585],44:[893,590],43:[975,570],42:[1046,575],41:[1107,575],31:[1163,572],32:[1223,570],33:[1290,565],34:[1357,575],35:[1425,570],36:[1520,560],37:[1650,545],38:[1775,535]},P={};
for(const n in L)P[n]={x:L[n][0],y:L[n][1],sup:n<30};
window.Radiografia={url:'assets/radiografia.webp',P,W:2260,H:1020};
})();
