import {approachN322,serviceYard,inspectionYard,industrialTurn,roadX,layBy,extraShoulder} from './shared/bonanza.js'
import {lane,offsetLane,stationTurn} from './shared/cementerio.js'

// Máscara estrecha independiente, sin perder resolución en las calles
// del casco. R asfalto, G zahorra, B hormigón, A sombra de contacto.
export function northSurface(g,w,h){
 g.fillStyle='#000';g.fillRect(0,0,w,h)
 g.scale(w/640,h/1536);g.translate(160,2800)
 g.lineCap='round';g.lineJoin='round'
 function path(line,color,width){
  g.beginPath()
  for(const [x,z] of line)g.lineTo(x,z)
  if(width){g.lineWidth=width;g.strokeStyle=color;g.stroke()}
  else{g.closePath();g.fillStyle=color;g.fill()}
 }
 // Parcelas de cereal y tierra roja. El rojo al máximo marca los
 // cultivos, que se combinan con el relieve y la textura de la ortofoto.
 const east=offsetLane(4.5),west=offsetLane(-4.6)
 for(const [a,b,side,other,color] of [
  [1,11,east,[[456,-1565],[452,-1291]],'#ff00ff'],
  [7,11,west,[[233,-1545],[240,-1477]],'#ffff00'],
  [11,17,west,[[236,-1821],[224,-1600]],'#ff00ff'],
  [12,16,east,[[489,-1782],[489,-1631]],'#ffff00'],
  [17,22,east,[[360,-2100],[489,-1923]],'#ff00ff'],
  [18,25,west,[[176,-1851],[295,-1824]],'#ffff00'],
  [24,31,west,[[162,-1877],[218,-1873]],'#ff00ff']
 ])path([...side.slice(a,b+1),...other],color)
 path([[161,-1381],[195,-1372],[215,-1411],[184,-1445]],'#ffff00')
 // Caminos de tierra, las dos entradas de camiones y el acceso a la ITV.
 for(const line of [
  [[84,-1392],[56,-1375],[2,-1362],[-44,-1402]],
  [stationTurn,[129.68,-1979.9],[134.2,-2017.4],[151,-2110]],
  [[313.89,-1549.5],[335.33,-1553.69],[375.3,-1566.59],[397.68,-1577.27],[446.79,-1623.33],[492,-1647]],
  [[409.94,-1687.87],[436.86,-1728.63],[456.58,-1752.87],[482,-1785]],
  [[-151,-2018],[-15,-2085],[94,-2146],[156,-2177]],
  [[-40,-2247],[6,-2210],[53,-2185],[146,-2181]]
 ])path(line,'#00cb00',3.8)
 // Firme viejo con grava en los márgenes y dos bandas de rodadura.
 path([[191,-1446],[236,-1449],[217,-1416],[193,-1378]],'#00bf00')
 path([[414,-1711],[425,-1707],[443,-1689],[434,-1675],[405,-1672]],'#00be00')
 path([[321,-1915],[346,-1930],[362,-1902],[337,-1887]],'#00bd00')
 path([[124,-1971],[183,-2002],[191,-1970]],'#00c000')
 path(lane,'#00f500',5.38)
 path(lane,'#b09500',4.24)
 for(const d of [-.88,.88])path(offsetLane(d),'#aa7400',.79)
 path([[20,-1860],[34,-1855.75],[23,-1845]],'#a45200')
 // El ensanche de la media vuelta queda entre la calzada y la bionda.
 path(layBy.map(m=>[roadX(-m)+4.9+extraShoulder(m),-m]),'#00ed00')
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
export function northCell(x,z,end,id,ix,width){
 if(z>=-1310||z< -2670||x< -125||x>=470||end-z<=5||x>155&&z< -2110)return false
 if(width>5){
  // Al este de X=410 la celda original mide 15 m de ancho. Conservar
  // el borde exterior sin subdividir y coser los tres paños de 5 m.
  for(let u=x;u<x+width;u+=5)for(let v=z;v<end;v+=5){
   const a=id(u,v),b=id(u+5,v),c=id(u,v+5),d=id(u+5,v+5)
   if(v+5===-1310){
    // En el extremo sur se vuelve a la malla de 15 m, también en la esquina.
    const left=id(x,end),right=id(x+width,end)
    if(u===465)ix.push(a,left,right,a,right,id(470,z))
    else{
     ix.push(a,left,b)
     if(u+5===x+width)ix.push(left,right,b)
    }
   }else if(u===465){
    ix.push(v===-2110?id(x,v):a,c,id(470,z))
    if(v+5===end)ix.push(c,d,id(470,z))
   }else if(v===-2110){
    ix.push(id(x,v),c,d)
    if(u+5===x+width)ix.push(id(x,v),d,b)
   }else ix.push(a,c,d,a,d,b)
  }
  return true
 }
 const a=id(x,z),b=id(x+5,z)
 for(let v=z;v<end;v+=5){
  const c=id(x,v+5),d=id(x+5,v+5)
  if(x===-125){
   ix.push(a,d,id(x+5,v))
   if(v+5===end)ix.push(a,c,d)
  }else if(x===155&&z< -2110){
   ix.push(id(x,v),c,b)
   if(v+5===end)ix.push(c,d,b)
  }else ix.push(id(x,v),c,d,id(x,v),d,id(x+5,v))
 }
 return true
}
