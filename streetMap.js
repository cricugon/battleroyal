import {houses,builtPlots,squares,grounds,roads,places,mapTrees,cemeteryRoad} from './world.js'
import {boleaPlots,paintBoleaRoads} from './shared/boleaPlots.js'
import {footprint} from './shared/obra.js'
import {serviceYard,inspectionYard,industrialTurn} from './shared/bonanza.js'
import {national,spur} from './shared/povedilla.js'
import {RIVER_ROAD,streamX} from './shared/river.js'
import {quarryRoad} from './shared/quarry.js'
import {buildings as southBuildings} from './shared/povedillaScenery.js'
import {shedFootprints} from './shared/cementerio.js'
import {ventaOutline} from './shared/ventaBonanza.js'
import {itv,almacen,canoil,vuelos} from './shared/bonanzaServicios.js'
import {patioOutline,palms,fountain} from './shared/casaRoja.js'
import {cruz,plinto,era,solarFragua,esquina} from './shared/calvario.js'
import {mapFences} from './shared/enclosures.js'
import {prado,cocheras,terraza} from './shared/bolea.js'
import {pradosAltos,corralAlto,carrilesAltos,sembrado} from './shared/caminoAlto.js'
import {mallaNave} from './shared/boleaInicio.js'
import {anexoPts,alaBarcelona} from './shared/anexoMunicipal.js'
import {solarBarcelona,plazaPass,bendAsphalt} from './shared/barcelona.js'
import {yardAsphalt,yardIsland} from './shared/cubillicoPatio.js'
import {chaletBolea} from './shared/boleaSalida.js'
import {apron,canopy,eye,eyeRadius,yard,annex,eastShed,laneWall} from './shared/fair.js'
import {fairBoundary} from './shared/fairWall.js'
import {openPlot,concrete,kerb,solarPlaceta} from './shared/mayor.js'
import lots from './geo/lots.json'
import {parkOutline,parkPaths,barracksGarden,parkMeadow,ironFence,stoneWalls} from './shared/parqueCorreos.js'
import {explanada} from './shared/fuenteCorreos.js'
import surfaces from './geo/roadSurface.json'
import cubillico from './geo/cubillico.json'
import {garden,railings,tableOutline} from './libraryGround.js'
import {schoolParcel} from './schoolGround.js'
import {gardenOutline,lawns} from './churchGround.js'
import {football,tennis,court,workout} from './sportsGround.js'
import {pond,meadow,walks as parkWalks,rim,rails} from './shared/charca.js'

const boundaries=mapFences(roads)
const cemeteryPlot=grounds.find(q=>q.type==='cemetery')

// Símbolos de los lugares destacados del pueblo en los tres modos.
export const pois=[
 [...houses[13].ctr,'★'],[...houses[12].ctr,'✝'],
 [...grounds[15].center,'◉'],[...grounds[13].center,'≈'],
 [...houses[77].ctr,'+'],[...houses[27].ctr,'B'],[cruz.x,cruz.z,'✝']
]
// Los destinos del modo individual son puntos de llegada transitables.
// En el plano marcamos el edificio, la pista o la plaza propiamente dichos.
const centres={
 0:[-39,-885],1:houses[12].ctr,2:grounds[15].center,3:grounds[13].center,9:[127.35,-661],
 12:[court.x,court.z],13:houses[27].ctr,14:[tennis.x,tennis.z],15:[football.x,football.z],17:[pond.x,pond.z],
 18:[cruz.x,cruz.z],20:[65.8,-618.2],21:houses[147].ctr,
 23:[5,-2350],24:[canoil.x,canoil.z],25:[itv.x,itv.z]
}
// Use the fairground's arrival point in the lane so its pin clears both
// the ring and the pool even at the multiplayer map's smaller scale.
export const pins=places.map((p,i)=>centres[i]||p)

export function path(g,points,fill,stroke,width=1,loop=true){
 g.beginPath()
 for(const [x,z] of points)g.lineTo(x,z)
 if(loop)g.closePath()
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
export function dot(g,x,z,r,c,border,width=2){
 g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fillStyle=c;g.fill()
 if(border){g.lineWidth=width;g.strokeStyle=border;g.stroke()}
}

const fills={grass:'#455d52',dirt:'#5b5650',concrete:'#525b5f',gravel:'#525651'}
const landmarks=new Set([12,13,14,15,27,77,147])
const pitches=[[football,'#578255'],[tennis,'#808bab'],[court,'#b57762'],[workout,'#9b5654']]
const surfaceLayers=['asphalt','dirt'].map(type=>{
 const outline=new Path2D()
 for(const s of surfaces)if(s.type===type){
  outline.moveTo(...s.pts[0])
  for(let i=1;i<s.pts.length;i++)outline.lineTo(...s.pts[i])
  outline.closePath()
 }
 return [outline,type==='asphalt'?'#dcd7c6':'#b29a7d']
})

export function streetMap(g,x,z,size,harinaRoute=false){
 g.lineJoin=g.lineCap='round'
 const near=(a,b)=>Math.abs(a-x)<size+42&&Math.abs(b-z)<size+42
 for(const k of grounds){
  if(k!==grounds[23]&&['grassland','park','cemetery'].includes(k.type))path(g,k.pts,'#4a7763')
  if(k.type==='bullfighting')path(g,k.pts,k===grounds[15]?'#c5a16d':'#967858','#dbc59c',.75)
 }
 for(const q of lots)if(near(...q.pts[0]))path(g,q.pts,fills[q.type])
 if(near(cruz.x,cruz.z))path(g,era,'#ae906b')
 if(near(...solarFragua[0]))path(g,solarFragua,'#86855f')
 if(near(...prado[0]))path(g,prado,'#86855f')
 if(near(68,-640)||near(84,-580)){
  for(const pts of pradosAltos)path(g,pts,'#82865a')
  path(g,corralAlto,'#978265')
  path(g,sembrado,'#886345')
  for(const pts of carrilesAltos)path(g,pts,null,'#ac977d',2.92,false)
 }
 if(near(...mallaNave[0]))path(g,mallaNave,'#907c61')
 // Continue the lanes beyond the limits of the municipal survey.
 for(const r of roads){
  const dirt=r.type==='track'
  if(!r.tunnel)path(g,r.pts,null,dirt?'#ac977d':'#ddd8ca',dirt?3.2:2.55,false)
 }
 for(const [outline,color] of surfaceLayers){g.fillStyle=color;g.fill(outline)}
 path(g,solarBarcelona,'#ae815f')
 path(g,plazaPass,'#ddd8ca')
 path(g,bendAsphalt,'#c7c8c6')
 path(g,yardAsphalt,'#c7c8c6')
 path(g,yardIsland,'#b8ab82')
 path(g,cemeteryPlot.pts,'#4e7656','#e6e3d4',1.25)
 for(const outline of shedFootprints)path(g,outline,'#c9beb0','#4f4745',.7)
 path(g,cemeteryRoad,null,'#e1c390',5,false)
 if(near(...explanada[0]))path(g,explanada,'#c9bdae')
 if(near(...parkOutline[1])){
  for(const pts of [parkOutline,barracksGarden,parkMeadow])path(g,pts,'#64825c')
  for(const pts of parkPaths)path(g,pts,'#d7b59a')
  for(const run of [stoneWalls,ironFence])for(const [x,z,a,b] of run)
   path(g,[[x,z],[a,b]],null,run===stoneWalls?'#897664':'#334040',.44,false)
 }
 if(near(...kerb[1])){
  path(g,concrete,'#c9bdae')
  path(g,openPlot,'#86855f')
  path(g,kerb,null,'#ebe2cc',.27,false)
 }
 if(near(...eye)){
  path(g,apron,'#c9bdae')
  for(const outline of [canopy,yard,annex,eastShed])path(g,outline,'#868c94','#243c56',.8)
  dot(g,...eye,eyeRadius,'#79babf','#354454',.56)
  path(g,laneWall,null,'#8c8a7f',.57,false)
  path(g,fairBoundary,null,'#f8c644',.82,false)
 }
 if(near(0,-2380)){
  path(g,serviceYard,'#b4aea1')
  path(g,inspectionYard,'#858d90')
  path(g,industrialTurn,null,'#ccc8ba',7.4,false)
  path(g,ventaOutline,'#b27854','#473630',1)
  path(g,vuelos.map(p=>canoil.point(...p)),'#cc5646','#6b261b',1)
  for(const area of [itv,canoil,almacen])for(const {x,z,w,d,base} of area.boxes){
   if(base>0||w<.65||d<.65)continue
   path(g,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>area.point(x+u*w/2,z+v*d/2)),'#607c93','#253549',.75)
  }
  path(g,[[-11.1,16.2],[11.1,16.2],[11.1,-16.2],[-11.1,-16.2]].map(a=>itv.point(...a)),'#3879ab','#244960',1)
 }
 for(const r of roads)if(r.type==='trunk')path(g,r.pts,null,'#edaf54',9.5,false)
 if(harinaRoute){
  path(g,national,null,'#edaf54',9.5,false)
  path(g,quarryRoad,null,'#e1c390',8.5,false)
  path(g,[[-495,254],[-517,254],[-517,274],[-495,274]],'#b39e80')
  if(harinaRoute==='river'){
   path(g,RIVER_ROAD,null,'#e1c390',7.4,false)
   path(g,[[-677,1778],[-704,1778],[-704,1802],[-677,1802]],'#b39e80')
   const water=Array.from({length:34},(_,i)=>[streamX(1716+i*4),1716+i*4])
   path(g,water,null,'#58b1c6',8.5,false)
  }else if(harinaRoute!=='quarry')path(g,spur,null,'#e1c390',8.4,false)
  for(const {pts} of southBuildings)path(g,pts,'#c9beb0','#4f4745',.7)
 }
 for(const r of roads)if(r.tunnel){
  g.setLineDash([2,1.4]);path(g,r.pts,null,'#514c46',2.45,false);g.setLineDash([])
 }
 for(const s of squares)path(g,s.pts,'#ece5cc')
 path(g,garden,'#4e745d')
 for(const [a,b] of railings)path(g,[a,b],null,'#d1bd9b',.59,false)
 path(g,tableOutline,'#2975cf')
 path(g,schoolParcel,'#9b795a','#d2b88a',.787)
 path(g,gardenOutline,'#ddd1bb')
 for(const lawn of lawns)path(g,lawn,'#82a368','#bdaf8b',.26)
 path(g,grounds[13].pts,'#5595a8','#d0e7e4',.8)
 if(near(pond.x,pond.z)){
  path(g,meadow,'#62825c')
  for(const line of parkWalks)path(g,line,null,'#dcd0b6',1.74,false)
  for(const line of rails)path(g,line,null,'#9d754a',.48,false)
  path(g,rim,'#568d9b','#d5d1b3',.48)
 }
 for(const [pitch,color] of pitches){
  const {x:X,z:Z,dx,dz,L,W}=pitch
  if(!near(X,Z))continue
  const pt=(a,b)=>[X+dx*a-dz*b,Z+dz*a+dx*b]
  path(g,[pt(-L,-W),pt(-L,W),pt(L,W),pt(L,-W)],color,'#a2ac94',.667)
  if(pitch!==workout)path(g,[pt(0,W),pt(0,-W)],null,'#dcdac3',.583,false)
 }
 if(near(...patioOutline[0])){
  path(g,patioOutline,'#699659')
  for(const [a,b] of palms)dot(g,a,b,1.35,'#38654a','#83b26a',.3)
  dot(g,fountain[0],fountain[1],fountain[2],'#68c7cc','#eed9b3',.4)
 }
 if(boleaPlots.some(p=>near(...p.center))){
  paintBoleaRoads(g,'#e1dbbe','#a49b85')
  for(const {pts} of boleaPlots)path(g,pts,'#729079','#e4d7a8',.86)
 }
 for(const q of boundaries)if(near(...q.pts[0])){
  if(q.hedge)path(g,q.pts,null,'#375f46',1.8,false)
  path(g,q.pts,null,q.type==='gate'?'#d4b68e':'#8c8a7f',q.type==='gate'?.88:.535,false)
 }
 if(near(...grounds[4].center)){
  path(g,grounds[4].pts,'#767e78','#343d43',.92)
  for(const [a,b,c,d] of cubillico.walls.slice(0,5))path(g,[[a,b],[c,d]],null,'#8c8a7f',.535,false)
  for(const [a,b,r] of cubillico.circles.slice(0,5))dot(g,a,b,r,'#a2a19a')
 }
 for(const [a,b,r] of mapTrees)if(near(a,b))dot(g,a,b,r*1.12,'#517461')
 if(near(...footprint[0]))path(g,footprint,'#958577','#343d43',.92)
 for(const pts of [anexoPts,alaBarcelona])if(near(...pts[0]))path(g,pts,'#839899','#343d43',.45)
 for(const pts of [esquina,cocheras,terraza,chaletBolea.pts])if(near(...pts[0]))path(g,pts,'#676e70','#343d43',.92)
 if(near(cruz.x,cruz.z))path(g,plinto,'#f5e4ce','#6e4533',.57)
 for(const [i,h] of builtPlots){
  if(!near(...h.ctr))continue
  if(i===solarPlaceta){
   path(g,h.pts,'#645f50','#a29b84',.63)
   continue
  }
  path(g,h.pts,landmarks.has(i)?'#839899':'#676e70','#343d43',.92)
 }
}

// Label anchors follow the long axis of each block, leaving room for the
// numbered destinations. Distances are in world metres, angles in degrees.
const labels=[
 [-220,-846,-27,'N-322'],[48,-1150,-55,'N-322'],
 [-114,-1079,37,'Cno. de Viveros'],[-103,-913,-32,'Huertas'],
 [-161,-829,87,'Nueva'],[-112,-779,-44,'Milagros'],
 [-84,-739,23,'Bolea'],[76,-742,-19,'Bolea'],
 [-53,-804,5,'Tr. Milagros'],[5,-769,48,'Tr. Zapateros'],
 [43,-754,-73,'Tr. Mayor'],[118,-757,77,'Mayor'],
 [142,-786,83,'Caracol'],[159,-814,-87,'Fragua'],
 [142,-847,-7,'Cubillico'],[142,-909,65,'Fragua'],
 [83,-894,-48,'Veracruz'],[118,-956,-83,'Correos'],
 [67,-951,-43,'Zapateros'],[45,-884,47,'Mayor'],
 [63,-991,-40,'Iglesia'],[28,-992,-53,'Huertas'],
 [-40,-976,16,'Mayor'],[-15,-911,-33,'Horno'],
 [27,-673,82,'Camino alto'],[105,-609,-66,'Mayor'],[-91,-648,13,'Solares · La Bolea'],
 [-45,-929,70,'Barcelona'],[101,-1166,-80,'García Lorca']
]

export function streetLabels(g,marker,player){
 const avoid=[...pins.map(marker),marker([player.x,player.z])]
 g.save()
 g.textAlign='center';g.textBaseline='middle'
 g.font='18px Cond, sans-serif';g.lineJoin='round';g.lineWidth=4
 g.strokeStyle='#233039';g.fillStyle='#fffbec'
 for(const [a,b,degrees,label] of labels){
  const [x,y]=marker([a,b]),angle=degrees*Math.PI/180
  const w=g.measureText(label).width*.5,c=Math.cos(angle),s=Math.sin(angle)
  if(avoid.some(([u,v])=>{
   const dx=u-x,dy=v-y
   return Math.hypot(Math.max(0,Math.abs(dx*c+dy*s)-w),Math.max(0,Math.abs(dy*c-dx*s)-9))<25
  }))continue
  g.save();g.translate(x,y);g.rotate(angle)
  g.strokeText(label,0,0);g.fillText(label,0,0)
  g.restore()
 }
 g.restore()
}
