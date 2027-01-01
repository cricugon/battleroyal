import {schoolGround,schoolParcel} from './schoolGround.js'
import {anexoPts,alaBarcelona} from './shared/anexoMunicipal.js'
import {passageTree,solarPlot,medianera,curveBarcelona,bendAsphalt,solarBarcelona,plazaPass} from './shared/barcelona.js'
import {hunterFence,hunterFootprint,hunterPlot} from './shared/hunterHouse.js'
import {sportsGround,inSports,inWorkout,workout} from './sportsGround.js'
import {poolLaneY,poolTrees} from './shared/poolLane.js'
import {viverosTrees} from './shared/viveros.js'
import {shadeTrees,meadow,rim} from './shared/charca.js'
import {libraryGround,garden,tableOutline} from './libraryGround.js'
import {pollard} from './shared/biblioteca.js'
import lots from './geo/lots.json'
import closed from './geo/closed.json'
import {arbolesAltos,llegadaCuadras,almendro} from './shared/caminoAlto.js'
import {nivelar} from './nivelar.js'
import {yardAsphalt,yardTrees} from './shared/cubillicoPatio.js'
import {fairTerrain,room,yard,annex,eastShed,apron} from './shared/fair.js'
import {churchGround,buttress,gardenOutline,churchTrees,churchOutline,nearChurch} from './churchGround.js'
import {gardenTrees,counterOutline} from './shared/tunnelPlan.js'
import {drum,drumX,drumZ} from './shared/balconZapateros.js'
import {prunedTrees,concrete,openPlot,estancoTree} from './shared/mayor.js'
import {marketStalls,counters,poles,furnitureDisplay,marketFootprint} from './shared/streetMarket.js'
import {veraCruzYard} from './shared/veraCruz.js'
import {cocheras,terraza,cierresBolea,deposito} from './shared/bolea.js'
import {boleaPlots,boleaStreets,boleaTurn} from './shared/boleaPlots.js'
import {arbolesSalida,chaletBolea} from './shared/boleaSalida.js'
import {makeRelief} from './terrain/relief.js'
import {municipalStreets} from './streetNames.js'
import {cruz,era,esquina,solarFragua} from './shared/calvario.js'
import {LOAD as eraBar} from './shared/forage.js'
import {naveGround} from './shared/naveCalvario.js'
import {nearSite,siteBlocked} from './shared/obra.js'
import {storeDestination,insideStore} from './shared/superM.js'
import {estancoDestination,insideEstanco} from './shared/estanco.js'
import {insideHall} from './shared/townHall.js'
import {insideBar,barPlot,barCorner} from './shared/barNuevo.js'
import {bonanzaGround,bonanzaPlaces,continuation,roadX,bonanzaTrees} from './shared/bonanza.js'
import {southGround,alongPovedilla} from './shared/povedilla.js'
import {onRiverRoad} from './shared/river.js'
import {inQuarry} from './shared/quarry.js'
import {buildings as southBuildings,countryside} from './shared/povedillaScenery.js'
import {ventaObstacles} from './shared/ventaBonanza.js'
import {serviciosObstacles} from './shared/bonanzaServicios.js'
import {lane,laneTrees,nearestLane,roadFurniture,shedFootprints,stationTurn} from './shared/cementerio.js'
import {inLake} from './shared/arquillo.js'
import {inCubillo,cubilloClear,insideWorkshop} from './shared/cubillo.js'
import {inVega,vegaHeight,roadEdge} from './shared/vega.js'
import {inNava,navaHeight,navaBlocked,navaPlotAt} from './shared/nava.js'
import {inPigBarn} from './shared/pigBarn.js'
import * as T from 'three';
import data from './data.json';
import streetTrees from './geo/streetTrees.json'
import {parkTrees} from './shared/parqueCorreos.js'
export const {squares,grounds,sites,trees}=data
export const roads=[...data.roads,{type:'trunk',name:'Carretera de Jaén',pts:continuation}]
// Conservar al norte de la nave la salida a la estación. El camino
// jugable gira allí hacia la nacional y al sur baja por el eje de Huertas.
curveBarcelona(roads)
const bend=lane.indexOf(stationTurn)
roads[11]={...roads[11],pts:[...lane.slice(0,bend+1),...roads[11].pts.slice(26)]}
roads.push({type:'track',name:'',pts:lane.slice(bend)})
export const cemeteryRoad=[...roads[0].pts.slice(-7).reverse(),...lane.slice(1)]
// Las dos últimas huellas dibujaban casas en el patio del 31 de Mayor.
export const houses=data.houses.filter((_,i)=>i!==396&&i!==397)
// Ensanchar el salón del Bar Nuevo sobre el solar contiguo sin mover el
// portal ni las demás esquinas de la parcela catastral.
const bar=houses[barPlot]
houses[barPlot]={...bar,pts:bar.pts.map((p,i)=>i===16?barCorner:p)}
houses[12]={...houses[12],pts:churchOutline}
houses[hunterPlot]={...houses[hunterPlot],pts:hunterFootprint}
for(const i of [109,111]){
 const h=houses[i]
 houses[i]={...h,pts:h.pts.map(medianera),roof:h.roof.map(t=>t.map(medianera))}
}
// Mantener los índices de aleros y fachadas. El 60 es el solar vallado
// de la subida desde el puente. Del 379 al 385 son del recinto ferial.
export const builtPlots=Array.from(houses.entries()).filter(([i])=>i!==60&&i!==solarPlot&&(i<379||i>385))
// This narrow entrance opens into a yard behind the avenue.
roads[47].type='pedestrian'
export const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)), mix=(a,b,t)=>a+t*(b-a);
export function prng(s){return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
export const rand=prng(291);
export const pick=arr=>arr[Math.floor(rand()*arr.length)];
export const dist=(x,z,a,b)=>Math.hypot(x-a,z-b);
function heightmap({x0,z0,n,step,h}){
 let buf=atob(h),val=new Int16Array(Uint8Array.from(buf,c=>c.charCodeAt(0)).buffer);
 return (x,z)=>{
  x=clamp((x-x0)/step,0,n-1.00001); z=clamp((z-z0)/step,0,n-1.00001)
  let a=Math.floor(x),b=Math.floor(z),i=b*n+a;
  return mix(mix(val[i],val[i+1],x-a),mix(val[i+n],val[i+n+1],x-a),z-b)*.01;
 }
}
const near=heightmap(data.near),far=heightmap(data.far);
export function terrainY(x,z){
 if(inNava(x,z))return navaHeight(x,z)
 if(inLake(x,z)||inCubillo(x,z))return 0
 if(inVega(x,z))return vegaHeight(x,z)
 if(Math.abs(x+124.885)<29&&Math.abs(z+1031.29)<29){
  const a=x+124.885,b=z+1031.29,edge=Math.max(Math.abs(.847*a+.531*b)-17,Math.abs(.847*b-.531*a)-11)
  return sportsGround(x,z,mix(18.41,near(x,z),clamp(edge/7)))
 }
 const t=clamp((Math.max(Math.abs(x-50),Math.abs(z+950))-540)/55);
 const base=nivelar(x,z,t===0?near(x,z):t===1?far(x,z):mix(near(x,z),far(x,z),t))
 if(z< -1230)return bonanzaGround(x,z,base)
 if(z> -795&&(x< -320||z> -525))return southGround(x,z,base)
 return sportsGround(x,z,poolLaneY(x,z,fairTerrain(x,z,base)))
}
const churchDatum=terrainY(...houses[12].pts[0])
export function ground(x,z){
 return naveGround(x,z,churchGround(x,z,libraryGround(x,z,schoolGround(x,z,terrainY(x,z))),churchDatum))
}
export const {meshHeight,reliefCell}=makeRelief(terrainY)
export function lineDist(x,z,[a,b],[c,d]){
 let u=c-a,v=d-b,p=clamp(((x-a)*u+(z-b)*v)/((u*u+v*v)||1));
 return Math.hypot(x-a-u*p,z-b-v*p)
}
export function inside(x,z,pts) {
 let odd=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){let [a,b]=pts[i],[c,d]=pts[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)odd=!odd}
 return odd
}
export function inChurchGarden(x,z){
 return x>84&&x<125&&z< -1023&&z> -1070&&inside(x,z,gardenOutline)
}
export function pip(x,z,r,pts){
 if(inside(x,z,pts))return true;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){if(lineDist(x,z,pts[i],pts[j])<r)return true}
 return false
}
const buckets=new Map(),cell=x=>Math.floor(x/20)
function put(block,x,z,X,Z){
 for(let i=cell(x-2);i<=cell(X+2);i++)for(let j=cell(z-2);j<=cell(Z+2);j++){
 let k=i*1e4+j; if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(block)
 }
}
export function solid(x,z,r){put({x,z,r},x-r,z-r,x+r,z+r)}
solid(drumX,drumZ,drum.r)
for(const [,h] of builtPlots){
 const a=h.pts.map(p=>p[0]),b=h.pts.map(p=>p[1]);put(h,Math.min(...a),Math.min(...b),Math.max(...a),Math.max(...b))
}
put(grounds[9],71,-1106,109,-1058)
export function solidFootprint(pts){
 const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1])
 put({pts},Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs))
}
// No generar botín, vehículos ni reapariciones detrás de la cancela cerrada.
solidFootprint(anexoPts)
solidFootprint(alaBarcelona)
solidFootprint(hunterFence.pts)
for(const p of [...counters,...furnitureDisplay])solidFootprint(marketFootprint(p))
for(const p of marketStalls)solid(p.x,p.z,.29)
for(const p of poles)solid(p.x,p.z,.04)
for(const pts of [room,yard,annex,eastShed,tableOutline,rim,esquina,counterOutline,cocheras,terraza,chaletBolea.pts])solidFootprint(pts)
export function barrier(a,b,r=.106,vault){
 put({a,b,r,vault},Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r)
}
ventaObstacles({solid,solidFootprint})
for(const p of shedFootprints)solidFootprint(p)
for(const {pts} of southBuildings)solidFootprint(pts)
for(const [x,z,r] of roadFurniture)solid(x,z,r)
serviciosObstacles({solidFootprint})
barrier(...buttress)
solid(...deposito)
for(const [x,z,X,Z,,r,height] of cierresBolea)barrier([x,z],[X,Z],r,{height,spacing:1.26,post:0})
export const nearbyObstacles=(x,z)=>buckets.get(cell(x)*1e4+cell(z))
export function blocked(x,z,r=.32,onlyHouses=false,ignore,feet){
 if(inNava(x,z))return navaBlocked(x,z,r)
 if(inCubillo(x,z))return !cubilloClear(x,z,r)
 if(!onlyHouses&&nearSite(x,z)&&siteBlocked(x,z,r,feet??ground(x,z)))return true
 let list=nearbyObstacles(x,z);if(!list)return false;
 for(let h of list)if(h!==ignore&&(h.pts?pip(x,z,r,h.pts):!onlyHouses&&(h.a?lineDist(x,z,h.a,h.b):dist(x,z,h.x,h.z))<h.r+r))return true;
 return false
}
export const namedRoads=municipalStreets(roads)
export function closestRoad(x,z,named=false){
 let best=Infinity,road=null;
 for(let r of named?namedRoads:roads){
 let p=r.pts;
 for(let i=1;i<p.length;i++){
 let d=lineDist(x,z,p[i-1],p[i]);if(d<best){best=d;road=r}
 }}
 return {d:best,road}
}
// Keep the recorded rural canopy. In the streets use the tree pits instead
// of generating trunks every few metres regardless of doors or driveways.
export const groveTrees=[]
// Several crowns straddle walls. Put their trunks on the planted side,
// including the row between the pool lawn and the fairground.
const trunks={
 // Los centros de copa de la ortofoto caían en el agua y en los paseos.
 287:[-202.88,-1050.68],289:[-193.72,-1061.25],317:[-203.65,-1074.13],329:[-211.78,-1060.3],
 355:[-217.92,-1064.95],369:[-220.24,-1072.82],447:[-244.52,-1103.29],
 114:estancoTree,
 132:[-130.58,-996.38],140:[-141.6,-997.06],168:[-155.78,-997.65],
 217:[-206,-839.2],275:[-216.44,-776.16],281:[97.6,-670.02],285:[107.6,-673.26],
 218:[168.53,-758.5,2.24], // Fondo del solar, fuera del acceso desde la Fragua.
  // Olivo de la entrada, arbolado de la isla y olivar al otro lado de la malla.
  239:[226.85,-865.16,3.52],297:[256,-897.2],333:[261.82,-867.03],357:[266.61,-869.44],
 406:[50.15,-611.37],417:[84.72,-599.43] // Dejar libre la entrada a los boxes.
}
for(let i=13;i<trees.length;i++){
 if(i===75||i===105||i===152)continue // Patio del 31, obra y parterre de la iglesia.
 const [x,z,r=trees[i][2]]=trunks[i]||trees[i]
 if(inSports(x,z,1.3)||x>48&&x<87&&z< -1090&&z> -1155||x>56&&x<110&&z> -1106&&z< -1057)continue
 if(dist(x,z,-164,-965.08)<20.46||dist(x,z,-124.885,-1031.29)<17.78||dist(x,z,-68.59,-985.89)<16||blocked(x,z,.43,true)||dist(x,z,110,-1026)<16||dist(x,z,-40,-884)<20)continue
 const {d,road}=closestRoad(x,z)
 if(d<2.96||d<5&&road.type==='trunk'||streetTrees.some(([a,b])=>dist(a,b,x,z)<2.6))continue
 const street=d<5&&road.type==='residential'
 groveTrees.push([x,z,Math.min(r,dist(x,z,0,-936)<380?street?2.16:3.52:4.7),street,false])
}
// Street trees use 0 for deciduous, 1 for plum, 2 for conifers and
// 3 for pollards. The last field is the thin trunk's collision radius.
for(const [x,z,r,kind] of streetTrees)groveTrees.push([x,z,r,kind!==2,kind===1,kind===3?.073:undefined])
// Broadleaf trees between the darker conifers. Append after the other
// groves to preserve the seeded branch shapes throughout the village.
groveTrees.push(
 [-161.74,-999.04,3.31,true,false],[-148.51,-997.51,3.91,true,false],
 [-136.19,-998.39,3.69,true,false],[-122.06,-996.48,3.51,true,false],
 [-115.82,-993.58,3.94,false,false],[-105.84,-995.22,3.55,true,false],
 // The crowns overlap above the rear service fence and the approach.
 // Keep the trunks behind the walls and off the public paths.
 [-174.06,-1001.28,5.1,false],[-179.55,-997.17,5.4,true],[-181.92,-992.37,5.12,false],
 [-183.48,-988.09,4.52,true],[-186.6,-983.21,5.92,false],[-189.8,-978.8,4.42,true],
 [-191.81,-990.82,5.63,true],[-184.06,-995.53,4.88,false],[-176.65,-1004.91,4.1,true],
 [-151.8,-996.17,4.71,false],[-159.02,-997.46,5.22,false],[-144.96,-996.22,4.47,true],
 [-134.53,-994.91,4.28,false],[-118.87,-992.14,4.51,true],
 [-143.07,-966.45,5.3,true],[-138.55,-965.43,5.82,true],[-133.73,-967.77,4.84,true],
 [-129.68,-968.84,4.69,false],[-124.31,-970.38,4.51,true],[-120.01,-971.32,4.81,false],
 [-113.95,-973.05,4.21,true],[-132.39,-959.44,4.31,true],[-145.12,-955.82,4.91,false],
 // Clumps on both sides of the ring leave the two gates and the road open.
 [-111.43,-975.04,4.68,false],[-108.39,-969.69,5.08,true],[-104.54,-974.16,4.27,true],
 [-116.56,-963.67,4.18,false],[-123.44,-963.42,5.52,true],[-129.65,-963.59,4.95,true],
 [-137.99,-960.71,5.34,false],[-145.17,-962.10,4.34,true],[-142.08,-950.88,4.82,true],
 [-152.31,-948.58,4.81,false],[-157.39,-946.99,4.97,true],[-162.32,-945.33,4.65,true],
 [-173.92,-948.68,4.71,false],[-179.86,-952.59,5.12,true],[-181.81,-959.43,5.29,false],
 [-183.16,-966.06,5.62,true],[-185.67,-972.82,4.99,true],[-192.83,-969.27,5.09,false],
 ...gardenTrees,
 // Árbol podado en la finca baja de García Lorca, detrás de la malla.
 [95.04,-1163.07,1.56,true,false,.115],
 // Los dos árboles del corral de Zapateros asoman tras la tapia de piedra.
 [102.98,-999.84,2.38,true,false,.124],[102.11,-996.04,2.13,true,false,.115],
 // Entre la hiedra y el tejado del chalet que da a la carretera.
 [77.76,-1171.52,4.2,true,false],
 [64.75,-1137.19,3.95,true,false],[68.5,-1147.72,2.4,true,false],
 [...pollard,1.67,true,false,.133],
 ...poolTrees,...shadeTrees,workout.tree,...viverosTrees,...arbolesSalida,
 [-139.66,-781.88,1.63,true],[-194.08,-777.93,1.46,true]
)
export const plazaTrees=trees.slice(0,11).flatMap(([x,z,r],i)=>
 i===2?[[...passageTree,r,i]]:i>=7&&i<=9?[]:[[x+(i===5?-2.1:i===0?.5:i===6?1.17:0),z,r,i]])
for(const [x,z,r] of arbolesAltos)groveTrees.push([x,z,r,true,false])
groveTrees.push(...bonanzaTrees.filter(([x,z])=>!nearestLane(x,z,5)),...laneTrees)
groveTrees.push(...countryside)
groveTrees.push(...yardTrees)
export const mapTrees=[...plazaTrees,...groveTrees,...prunedTrees,...parkTrees,...churchTrees,[...almendro,2.1]]
export const places=[
 [-41.39,-875.52,'Plaza Mayor',-.056,'town'],[101.68,-1007.66,'Iglesia de la Purísima',-.41,'church'],[-168.28,-943.62,'Plaza de toros',-.196,'arena'],
 [-142,-1032,'Piscina municipal',-1.52,'pool'],[13,-1047,'Travesía Huertas',-2.37,'food'],[88,-837,'Calle Mayor',-1.69,'pin'],
 [-143.1,-886.3,'Calle Huertas',-1.00,'pin'],[-52.6,-1013,'N-322 · Ctra. de Jaén',2.52,'pin'],[111,-1074,'C. Federico García Lorca',3.03,'pin'],
 [126.65,-670,'Calle Mayor (sur)',.085,'pin'],[254,-808.77,'Calle Cubillico',1.31,'pin'],
 [67.32,-1079.22,'Av. del Ayuntamiento',-1.953,'pin'],[-168.32,-1018.78,'Pista polideportiva',-.361,'pin'],
 [53.5,-1116.6,'Biblioteca municipal',-1.101,'pin'],[-194.407,-1097.55,'Pista de tenis',-.981,'pin'],
 [-218.28,-1097.29,'Campo de fútbol',-.374,'pin'],
 [-136.75,-989.55,'Recinto ferial',1.64,'pin'],
 [-207.5,-1059.36,'Charca del parque',-26*Math.PI/180,'pin'],
 [125.01,-698.5,'Cruz del Calvario',-137*Math.PI/180,'pin'],
 [-78.47,-994.51,'Puente de la N-322',-137*Math.PI/180,'pin'],
 llegadaCuadras,storeDestination,estancoDestination,...bonanzaPlaces
];
function inCubillicoYard(x,z){
 return x>215&&x<309&&z> -894&&z< -813&&inside(x,z,yardAsphalt)
}
export function street(x,z){
 if((z< -859.5||x>231)&&inCubillicoYard(x,z))return 'Explanada de Cubillico'
 if(inQuarry(x,z))return 'Cantera de El Horcajo'
 if(onRiverRoad(x,z))return x< -675?'Río · Pesca de cangrejos':'Carretera de Villanueva de la Fuente'
 if(inLake(x,z))return 'Laguna del Arquillo'
 if(inCubillo(x,z))return insideWorkshop(x,z)?'Taller García González':'El Cubillo · N-322'
 if(inPigBarn(x,z))return 'La Nava · Granja de Josua'
 if(inNava(x,z))return 'La Nava · '+(navaPlotAt(x,z)?.id??'Camino de la Vega')
 if(inVega(x,z))return x>roadEdge(z)?'La Vega · Monte de carrascas':'La Vega · Río El Cubillo'
 if(alongPovedilla(x,z)){
  if(z>1965&&x< -500)return x< -1540?'Povedilla · Iglesia':'Carretera de Povedilla'
  if(z>385&&z<602)return 'N-322 · El Horcajo'
  if(z>1380&&z<1680)return 'N-322 · Alcaraz'
  return 'N-322 · Carretera de Jaén'
 }
 if(z< -1167&&z> -1984&&x>23&&nearestLane(x,z,9))return 'Camino del Cementerio'
 if(z< -1236){
  if(Math.abs(x-roadX(z))<6)return 'N-322 · Carretera de Jaén'
  if(z< -2270&&z>=-2486&&x>roadX(z)&&x<=95){
   if(z> -2370)return bonanzaPlaces[0][2]
   if(z> -2412&&x<12)return bonanzaPlaces[1][2]
   return bonanzaPlaces[2][2]
  }
 }
 if(insideStore({x,z}))return 'Súper M · Huertas 16'
 if(insideEstanco({x,z}))return estancoDestination[2]
 if(insideHall({x,z}))return 'Ayuntamiento de Robledo'
 if(insideBar({x,z}))return 'Bar Nuevo'
 if(x>=-61&&x<=-39&&z>=-924&&z<=-898){
  if(inside(x,z,solarBarcelona))return 'Solar del Ayuntamiento'
  if(inside(x,z,plazaPass))return 'Plaza Mayor'
 }
 if(nearChurch(x,z)&&inside(x,z,churchOutline))return 'Iglesia de la Purísima'
 if(x> -189&&x<27&&z> -731&&z< -620){
  const lot=boleaPlots.find(p=>inside(x,z,p.pts))
  if(lot)return 'La Bolea · Solar '+lot.id
  if(dist(x,z,boleaTurn.x,boleaTurn.z)<9||
   boleaStreets.some(pts=>pts.some((b,i)=>i>0&&lineDist(x,z,pts[i-1],b)<4.2)))return 'Solares de la Bolea'
 }
 if(z> -717&&z< -564&&x>17&&x<133){
  if(dist(x,z,64,-614)<15)return 'Cuadras de caballos'
  const {road,d}=closestRoad(x,z)
  if(d<9&&road===roads[37])return 'Camino alto · La Bolea'
  if(d<9&&road===roads[68])return 'Calle Mayor'
 }
 if(inside(x,z,era))return dist(x,z,cruz.x,cruz.z)<10?'Cruz del Calvario':'Era del Calvario'
 if(dist(x,z,eraBar.x,eraBar.z)<12)return 'Era frente a Bar Nuevo'
 if(inChurchGarden(x,z))return 'Jardines de la iglesia'
 if(pip(x,z,1,squares[0].pts))return squares[0].name
 if(x< -106&&x> -182&&z< -969&&z> -1000&&inside(x,z,apron))return 'Recinto ferial'
 if(inWorkout(x,z))return 'Calistenia'
 if(x< -174&&z< -1045&&inside(x,z,meadow))return 'Parque de la piscina'
 if(inSports(x,z,1.3)&&x< -145)return z> -1062?'Pista polideportiva':(x+210)*.815+(z+1126)*.58>21?'Pista de tenis':'Campo de fútbol'
 if(dist(x,z,...grounds[13].center)<26)return 'Piscina municipal'
 if(dist(x,z,...grounds[15].center)<24)return 'Plaza de toros'
 if(pip(x,z,2.4,grounds[4].pts))return grounds[4].name
 const {d,road}=closestRoad(x,z,true)
 if(road.type==='trunk'&&d<5)return 'N-322 · Carretera de Jaén'
 if(inside(x,z,squares[1].pts))return squares[1].name
 if(d>2&&inside(x,z,garden))return 'Biblioteca municipal'
 if(d>2&&inside(x,z,schoolParcel))return 'Colegio Sierra de Alcaraz'
 return d<23?road.name:d<135?'Robledo':'Campo de Robledo'
}
// Incluir todo el ancho del paso peatonal, incluso entre muestras del plano.
function behindTownHall(x,z){
 return x>=-61&&x<=-34&&z>=-930&&z<=-898&&(inside(x,z,solarBarcelona)||pip(x,z,.65,plazaPass)||inside(x,z,bendAsphalt))
}
// Scanlines of the component connected to Plaza Mayor. Generated at
// half-metre spacing with the full collision model, sampled at 1 m.
function accessible(x,z){
 if(behindTownHall(x,z))return true
 const row=closed[Math.round(z)+1189]
 if(!row)return true
 x=Math.round(x)
 for(let i=0;i<row.length;i+=2){
  if(x<row[i])return true
  if(x<row[i+1])return false
 }
 return true
}
export function freePosition(x,z,map=false,allowed){
 if(map){
  // Clicking behind a continuous wall must still lead to an accessible street.
  const reachable=accessible(x,z)&&!inside(x,z,veraCruzYard)
  let d=reachable?21:80,p=null
  for(let road of roads)for(let i=1;i<road.pts.length;i++){
   let [a,b]=road.pts[i-1],[u,v]=road.pts[i],dx=u-a,dz=v-b
   let t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)),X=a+t*dx,Z=b+t*dz,dd=dist(x,z,X,Z)
   if(dd<d){d=dd;p=[X,Z]}
  }
  const openLot=inCubillicoYard(x,z)||behindTownHall(x,z)||inside(x,z,solarFragua)
  const publicSpace=openLot||inside(x,z,squares[0].pts)||inside(x,z,concrete)||inside(x,z,openPlot)||inChurchGarden(x,z)||inside(x,z,era)
  if(p&&d>2.42&&(!reachable||blocked(x,z,.63)||!openLot&&lots.some(l=>inside(x,z,l.pts))||d<9&&!publicSpace)) [x,z]=p
 }
 const valid=(u,v)=>(!map||accessible(u,v))&&!blocked(u,v,.56)&&(!allowed||allowed(u,v))
 if(valid(x,z))return [x,z]
 for(let r=.4;r<17;r+=.4)for(let t=0;t<6.28;t+=.42){
  const u=x+Math.cos(t)*r,v=z+Math.sin(t)*r
  if(valid(u,v))return [u,v]
 }
 return [-40,-875]
}
