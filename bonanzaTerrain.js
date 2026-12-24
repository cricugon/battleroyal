import {approachN322,serviceYard,inspectionYard,industrialTurn} from './shared/bonanza.js'

// Máscara estrecha independiente, sin perder resolución en las calles
// del casco. R asfalto, G zahorra, B hormigón, A sombra de contacto.
export function northSurface(g,w,h){
 g.fillStyle='#000';g.fillRect(0,0,w,h)
 g.scale(w/320,h/1536);g.translate(160,2800)
 g.lineCap='round';g.lineJoin='round'
 function path(line,color,width){
  g.beginPath()
  for(const [x,z] of line)g.lineTo(x,z)
  if(width){g.lineWidth=width;g.strokeStyle=color;g.stroke()}
  else{g.closePath();g.fillStyle=color;g.fill()}
 }
 // Caminos de tierra, las dos entradas de camiones y el acceso a la ITV.
 for(const line of [
  [[84,-1392],[56,-1375],[2,-1362],[-44,-1402]],
  [[29,-1854],[64,-1862],[105,-1902],[144,-1977],[159,-2056]],
  [[-151,-2018],[-15,-2085],[94,-2146],[156,-2177]],
  [[-40,-2247],[6,-2210],[53,-2185],[146,-2181]]
 ])path(line,'#00cb00',3.8)
 path(industrialTurn,'#a70000',7.4)
 path([[-80,-2420],[-46,-2449],[-46,-2396]],'#a70000')
 path(serviceYard,'#00cf00',2)
 path(serviceYard,'#b30000')
 path([[-40,-2324],[-14,-2323],[-13,-2294],[-32,-2275],[-40,-2281]],'#00ba00')
 path([[-44,-2419],[-21,-2423],[-13,-2416],[-38,-2411]],'#a90000')
 path(inspectionYard,'#800000')
 path([[-28,-2424],[-6,-2410],[17,-2398],[17,-2369],[-34,-2372],[-39,-2382],[-37,-2410]],'#0000e6')
 path([[-29,-2432],[-18,-2479],[28,-2476],[32,-2450]],'#00c500')
 path(approachN322,'#00b700',11.4)
 path(approachN322,'#8f0000',9.4)
 path([[-49,-2306],[-37,-2271],[-46,-2270]],'#9e0000')
 // Arcenes rebajados, sin resaltes al girar.
 for(const pts of [
  [[-47,-2264],[-33,-2276],[-43,-2343],[-51,-2333]],
  [[-48,-2336],[-32,-2364],[-42,-2384]],
  [[-44,-2408],[-26,-2427],[-42,-2439]]
 ])path(pts,'#aa0000')
 // Entrada lateral, árbol y talud separan la playa de la calzada.
 path([[-36.5,-2372],[-31,-2370],[-29,-2382],[-27,-2405],[-30,-2411],[-36,-2407]],'#008500')
}

// El terreno distante original tiene celdas de hasta 80 m. Solo el
// corredor necesita la misma malla de 5 m que las calles. Coser sus
// dos orillas en abanico al campo adyacente sin fisuras ni solapes.
export function northCell(x,z,end,id,ix){
 if(z>=-1310||z< -2670||x< -125||x>155||end-z<=5)return false
 const a=id(x,z),b=id(x+5,z)
 for(let v=z;v<end;v+=5){
  const c=id(x,v+5),d=id(x+5,v+5)
  if(x===-125){
   ix.push(a,d,id(x+5,v))
   if(v+5===end)ix.push(a,c,d)
  }else if(x===155){
   ix.push(id(x,v),c,b)
   if(v+5===end)ix.push(c,d,b)
  }else ix.push(id(x,v),c,d,id(x,v),d,id(x+5,v))
 }
 return true
}
