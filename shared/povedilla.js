import {RIVER_ROAD,riverGround} from './river.js'
import {quarryGround} from './quarry.js'

// Continuación abreviada desde la curva de la Bolea hacia Jaén.
// Los dos sitios de rodaje miran en el sentido de vuelta a Robledo.
export const POVEDILLA={x:-1580,z:1990,y:14,yaw:Math.PI/2}
export const ALCARAZ={x:-490,z:1530,y:8,yaw:Math.PI}
export const JUNCTION={x:-490,z:1990}
export const HORCAJO={x:-450,z:490}

// El eje municipal acaba al salir de la primera recta. Dos curvas amplias
// en la rambla antes de la travesía y una subida hasta el collado.
export const national=[
 // roads[59] desde el cruce de Huertas. Verifica la paridad la prueba
 // del trazado, sin arrastrar toda la cartografía a los módulos de red.
 [-172.56,-887.36],[-200.34,-860.71],[-215.9,-849.25],[-238.12,-835.72],
 [-291.05,-814.78],[-321.35,-801.92],[-341.37,-790.83],[-357.1,-780.42],
 [-372.55,-768.02],[-390.32,-748.65],[-410.34,-722.83],[-447.01,-671.76],
 [-469.87,-634.3],[-485.03,-599.04],[-492.16,-577.43],[-497.95,-552.19],
 [-501.46,-521.27],[-501.57,-402.86],[-501.61,-313.95],[-501.68,-191.64],
 [-501.69,-175.27],[-501.51,100],[-500,142],[-494,181],[-459,322],[-452,362],
 [-450,402],[-450,585],[-453,634],[-463,688],[-538,935],[-547,978],[-550,1025],
 [-550,1080],[-546,1124],[-538,1166],[-501,1300],[-493,1344],[-490,1382],
 [ALCARAZ.x,ALCARAZ.z],[-490,1570],[-490.87,1590],[-493.42,1610],[-497,1630],
 [-500.58,1650],[-503.13,1670],[-504,1690],[-503.13,1710],[-500.58,1730],
 [-497,1750],[-493.42,1770],[-490.87,1790],[-490,1810],[JUNCTION.x,JUNCTION.z]
]
// La comarcal serpentea entre parcelas. El último repecho descubre las
// primeras casas a mano derecha y se endereza antes de la huerta.
const approach=[
 [-683,1990],[-730,1988.7],[-782,1984.2],[-841,1980.2],[-880,1979.9],
 [-927,1982.6],[-982,1988],[-1030,1990],[-1174,1990],[-1212,1991.2],
 [-1290,1996.9],[-1348,1998.5],[-1380,1997.3],[-1418,1994],[-1451,1991.2],[-1481,1990]
]
export const spur=[[JUNCTION.x,JUNCTION.z],...approach,[POVEDILLA.x,POVEDILLA.z]]
const westward=spur.slice().reverse()
export const ROUTE=[...national,...spur.slice(1)]

// Las dos cunetas de la salida se incorporan al polígono público sin
// abrir los bancales. El ensanche del cruce deja espacio para girar.
const bend=national.slice(6,-1)
function shoulder(d){
 return bend.map(([x,z],i)=>{
  const [a,b]=national[i+5],[c,e]=national[i+7]
  const len=Math.hypot(c-a,e-b)
  return [x+d*(e-b)/len,z-d*(c-a)/len]
 })
}
export const southBounds=[
 [-323.7,-816.55],...shoulder(-14),[-504,1966],[-515,1976],
 ...approach.map(([x,z])=>[x,z-14]),[-1541,1976],[-1557,1970],[-1592,1970],[-1592,2010],[-1557,2010],
 [-1541,2004],...approach.map(([x,z])=>[x,z+14]).reverse(),[-503,2004],[-495,2013],[-476,2013],...shoulder(14).reverse(),
 [-307,-784.69]
]
// La excursión termina en la explanada del arroyo. La CM-3208 y el
// siguiente cruce siguen siendo exclusivos del viaje a Povedilla.
const roadside=RIVER_ROAD.slice(1,-1)
const rightShoulder=shoulder(-14)
rightShoulder.splice(rightShoulder.findIndex(([,z])=>z>264),0,
 [-490,255],[-496,251],[-521,251],[-521,277],[-496,277],[-485,273])
// Sin el viaje de Axel solo se abre la carretera hasta la cantera.
export const quarryBounds=[
 [-323.7,-816.55],...rightShoulder.filter(([,z])=>z<340),
 ...shoulder(14).filter(([,z])=>z<340).reverse(),[-307,-784.69]
]
export const riverBounds=[
 [-323.7,-816.55],...rightShoulder,[-504,1812],[-513,1819],
 ...roadside.map(([x,z])=>[x,z-10]),[-680,1774],[-704,1774],
 [-713.65,1779],[-713.65,1801],[-704,1806],[-680,1806],
 ...roadside.map(([x,z])=>[x,z+10]).reverse(),[-514,1840],[-504,1851],
 [-476,1851],...shoulder(14).reverse(),[-307,-784.69]
]

// Interpolación de ejes monótonos y de la rasante longitudinal.
function sample(table,value,k=0){
 let lo=0,hi=table.length-1
 while(hi-lo>1){
  const mid=(lo+hi)>>1
  if(value<table[mid][k])hi=mid
  else lo=mid
 }
 const a=table[lo],b=table[hi]
 return a[1-k]+(b[1-k]-a[1-k])*(value-a[k])/(b[k]-a[k])
}
export const southX=z=>sample(national,z,1)
export const spurZ=x=>sample(westward,x)
export function alongPovedilla(x,z){
 return z>=-817&&z<=2015&&x< -290&&(
  Math.abs(x-southX(z))<=26||z>=1965&&x>=-1593&&x<=-490)
}
const levels=[[-815,37.36],[-770,40.93],[-720,41.73],[-620,44.38],[-550,44.6],
 [-460,42.92],[-240,35.87],[-135,34.8],[5,36.64],[170,34.37],[365,26.5],
 [450,25],[555,25],[630,23.5],[810,15.3],[910,14.4],[1030,17.4],[1100,17.56],
 [1260,13.2],[1410,8.64],[1470,8],[1590,8],[1670,8.69],[1820,12.79],
 [1930,13],[2050,13]]
const westLevels=[[460,13],[560,13],[720,16.9],[810,17],[1025,10.6],
 [1135,10.5],[1380,11.38],[1430,12.39],[1510,14],[1620,14]]
function smooth(t){
 return t<=0?0:t>=1?1:t*t*(3-2*t)
}
export function southGround(x,z,base){
 if(z< -795||x> -115&&z< -280)return base
 // Incluir los collados del fondo más allá del recorte de la ortofoto.
 if(z>900){
  const slope=Math.sin(.011*x+.004*z)+Math.cos(.016*z-.013*x)
  let hill=34+21*slope+13*Math.sin(.023*x+.025*z)
  // La travesía de Alcaraz discurre a los pies del cerro del castillo.
  if(x> -492&&z>1190&&z<1840){
   const ridge=21+5*Math.sin(.013*z+.015*x)+3*Math.cos(.035*z-.061*x)
    +36*Math.exp(-((x+369)**2+(z-1605)**2)/6470)
    +16*Math.exp(-((x+316)**2+(z-1470)**2)/5600)
   hill+=(ridge-hill)*smooth((x+492)/54)*smooth((-212-x)/86)
    *smooth((z-1190)/180)*smooth((1840-z)/135)
  }
  base+=(hill-base)*smooth((z-900)/320)
 }
 // Tras el collado de Alcaraz se abren las tierras de labor y el valle.
 const valley=smooth((z-1700)/170)
 if(valley){
  const plateau=16+.29*(base-22)
  // Relieve alrededor del enlace. Dejar libre la rasante bajo las dos
  // calzadas y elevar progresivamente el fondo hasta el cerro rojizo.
  const enter=.66*smooth((z-1750)/210)*smooth((x+1220)/460)
  const ridge=48+15*Math.cos(.013*x+.009*z)+17*Math.sin(.006*x-.014*z)
    +9*Math.cos(.024*x-.016*z)+27*Math.exp(-((x+584)**2+(z-2220)**2)/18000)
  base+=(plateau+(ridge-plateau)*enter-base)*valley
 }
 const shoulder=19+10*smooth((z-1330)/110)*smooth((1690-z)/110)
 const north=Math.max(Math.abs(x-southX(z))-shoulder,z-2140)
 const west=Math.max(Math.abs(z-1990)-32,-x-1600,x+482)
 const t=smooth((z+795)/75)*smooth(1-Math.min(north,west)/(95+72*valley))
 const grade=west<north?sample(westLevels,-x):sample(levels,z)
 return quarryGround(x,z,riverGround(x,z,base+(grade-base)*t))
}
