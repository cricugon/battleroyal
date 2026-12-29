import fences from '../geo/fences.json'
import {partyLine,fenceCorner} from './barcelona.js'
import {yardFences} from './cubillicoPatio.js'
import {hunterFence} from './hunterHouse.js'
import {laneFences} from './cementerio.js'
import {cierresAltos} from './caminoAlto.js'
import {fairBoundary} from './fairWall.js'
import {townWalls,garageFront} from './tunnelPlan.js'
import {veraCruzWalls} from './veraCruz.js'
import {patioFences} from './casaRoja.js'
import {vallaPorche} from './porcheZapateros.js'
import {poolFences} from './poolLane.js'
import {gate,fence} from './calvario.js'
import {gateA,gateB} from './barWalk.js'
import {eras} from './bolea.js'
import {mallaNave,ribazos} from './boleaInicio.js'
import {frenteAdosados,vueltaAdosados,bloquesSalida,fondoPinar} from './boleaSalida.js'

// Both the rendered walls and the server use the same surveyed spans.
const extra=[
 {pts:[[-87.94,-998.38],[-90.67,-1000.57]],type:'rail',height:1.04,baseHeight:.72,baseColor:0xa74435,color:0x973b2d},
 {pts:[[62.6,-1081.63],[62.02,-1083.06]],type:'wall',height:2.49,color:0xf0debb},
 {pts:[[62.02,-1083.06],[60.515,-1086.60]],type:'gate',height:2.71,color:0x50342b,grille:true},
 {pts:[[60.515,-1086.60],[57.54,-1093.61]],type:'wall',height:2.39,color:0xe8dec4,blocks:true},
 {pts:[[50.49,-1110],gateB],type:'wall',height:1.885,color:0xfaf8f2,blocks:true,coping:true},
 {pts:[gateB,gateA],type:'gate',height:1.93,color:0x465c3a},
 {pts:[gateA,[32.11,-1113.86],[26.27,-1103.66]],type:'wall',height:1.889,color:0xfaf8f2,blocks:true,coping:true,curve:true},
 // Short return from the existing white wall to the corner of the pool lawn.
 {pts:[[-105.4,-986],fairBoundary.at(-1)],type:'wall',height:.91,color:0xefefeb,hedge:4.18},
 // Iglesia 3. Las dos hojas cierran el solar entre las casas 175 y 144.
 {pts:[[50.57,-977.24],[47.98,-975.14]],type:'gate',height:4.18,color:0xa76e4c,iglesia:true}
]
// Los extremos entran en las medianeras para cerrar también las esquinas
// oblicuas. La tapia de piedra del otro lado del ensanche está en fences.
const corrales=[
 // Veracruz, entre las casas 237 y 239 y frente al giro hacia Mayor (222 y 220).
 {pts:[[-.96,-843.83],[-1.53,-841.34]],type:'wall',height:2.42,color:0xe5d7c3,base:'white',coping:true},
 {pts:[[21.31,-862.53],[28.21,-862.42]],type:'wall',height:2.22,color:0xf0e8da,base:'white',coping:true},
 // Linderos de los dos corrales de hierba por detrás de las casas bajas.
 // Se conserva libre el solar de tierra al otro lado de las tapias.
 {pts:[[-15.7,-838.29],[-4.7,-834.16]],type:'stone',height:2.17,color:0xc9bfad,coping:true},
 {pts:[[5.98,-829.06],[10,-827.64]],type:'stone',height:2.17,color:0xc9bda5,coping:true},
 {pts:[[12.96,-830.53],[14.46,-832.22]],type:'stone',height:2.17,color:0xc9bda5,coping:true},
 // Zapateros, detrás del damero entre la casa baja 221 y la 214.
 {pts:[[-1.95,-884.54],[-.16,-886.14]],type:'wall',height:2.36,color:0xeee4d3,base:'white',coping:true},
 // Milagros. Separar el patio del prado, sin cerrar el paso por Zapateros.
 {pts:[[-49.3,-842.75],[-47.75,-849.54]],type:'stone',height:2.26,color:0xc1bba7,coping:true},
 // Veracruz. La tapia de enfrente dobla al fondo del callejón en fences.
 {pts:[[65.15,-907.36],[68.02,-904.23]],type:'wall',height:2.31,color:0xe9dfcf,base:'white',coping:true},
 // La Fragua, entre las bajantes de la casa baja y la de los balcones.
 {pts:[[148.23,-885.76],[148.23,-888.04]],type:'wall',height:2.36,color:0xebe4d9,base:'white',coping:true},
 // Cubillico. Portón entre tapias y vuelta por detrás de la acera hasta la cochera.
 {pts:[[190.52,-821.44],[188.41,-818.76]],type:'wall',height:2.36,color:0xe4ddcf,coping:true},
 {pts:[[188.41,-818.76],[186.29,-816.08]],type:'gate',height:2.31,color:0x385247},
 {pts:[[186.29,-816.08],[184.3,-813.56],[182.96,-811.82],[180.88,-813.6]],type:'wall',height:2.36,color:0xe4ddcf,coping:true,curve:true}
]
export const allFences=[...cierresAltos([...fences,...extra,...veraCruzWalls,...vallaPorche,...poolFences,...corrales]),...laneFences]
// Desaparece la tapia de Barcelona. El cierre de Huertas rodea el solar vecino.
allFences[105]={pts:[[-57.2,-926.31],fenceCorner,partyLine[3]],type:'stone',color:0xbcae94,height:2.1,coping:true}
allFences[233]=hunterFence
// Abrir el paso entre los ribazos, sin renumerar el resto de cierres.
const wall=allFences[235]
export const boleaWalls=[
 {...wall,pts:[...wall.pts.slice(0,2),[-74.7,-730.19]]},
 {...wall,pts:[[-65.3,-727.2],...wall.pts.slice(2)]}
]
allFences[235]=boleaWalls[0]
allFences.push(boleaWalls[1])
// El quiebro del antiguo lindero catastral detrás del nº 21 no divide la explanada.
allFences[225]=yardFences[0]
allFences.push(...yardFences.slice(1))
// The ramp has its own two-level geometry and collision surfaces.
export function mapFences(roads){
 const {pts,back}=garageFront
 return [...allFences,...patioFences,...townWalls(roads),{pts:[pts[0],...back,pts[1]],type:'wall'},
  {pts:gate,type:'gate'},{pts:fence,type:'wall'},
  {pts:mallaNave,type:'mesh'},{pts:fondoPinar,type:'mesh'},
  ...[...ribazos,...eras].map(([,,pts])=>({pts,type:'low'})),
  ...[frenteAdosados,vueltaAdosados,bloquesSalida].map(pts=>({pts,type:'wall'}))]
}
export function halfWidth(q){
 if(q.camino==='piedra')return .26
 return q.type==='stone'||q.type==='low'?.145:.105
}
// Include the coping and rail tips, not just the height of the plinth.
// Only surveyed walls and fences participate. Other barriers stay solid.
export function vaultProfile(q){
 if(q.hedge||q.welded||q.porche||q.hunter)return
 const k=q.type
 if(k==='gate'&&!q.grille&&!q.wire)return
 if(!['stone','low','wall','rail','mesh','gate'].includes(k))return
 let cap=0
 if(q.rough)cap=.13
 else if(k==='rail')cap=q.plain?.01:.081
 else if(k==='gate')cap=q.grille?.086:.029
 else if(k==='mesh'||q.coping||k==='wall'&&!q.cap&&!q.blocks)cap=.014
 return {height:q.height+cap,spacing:k==='rail'?2.36:k==='mesh'?2.871:1.648,
  level:k==='gate',post:k==='mesh'?.058:0,
  pillars:q.base==='brick'||k==='rail'&&q.base==='white'}
}
export function* cubillicoSegments(walls){
 // Four wire runs and the mesh gate. The remaining panels are the tank.
 for(const [i,row] of walls.entries()){
  const profile=i<5?{height:row[5]+.022,spacing:i===4?0:2.95,post:.038}:undefined
  yield [...row,profile]
 }
}
export function* fenceSegments(){
 for(const q of allFences){
  const h=q.permeable?q.baseHeight:q.height
  for(let i=1;i<q.pts.length;i++)yield [...q.pts[i-1],...q.pts[i],halfWidth(q),h,vaultProfile(q),q.opening]
 }
}

// Huertas 7. The window is open but the sill remains solid. Both the
// renderer and ray tests use metres from the first end of the panel.
export function* windowSpans(length,height,[left,right,sill,head]){
 yield [0,left,-.3,height]
 yield [left,right,-.3,sill]
 yield [left,right,head,height]
 yield [right,length,-.3,height]
}
