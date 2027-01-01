import {blocked,barrier as registerBarrier,solid as registerSolid,ground,terrainY,meshHeight,houses,builtPlots,groveTrees,dist} from '../world.js'
import {fenceSegments,cubillicoSegments,windowSpans} from './enclosures.js'
import {elementosAltos} from './caminoAlto.js'
import {boardEdges} from './boleaPlots.js'
import {houseBlocked} from './homes.js'
import {homeRay} from './homeRay.js'
import {ventaObstacles} from './ventaBonanza.js'
import {northTree} from './bonanza.js'
import {laneTrunk,roadFurniture,shedFootprints,farmSheds} from './cementerio.js'
import {bonanzaRails} from './bonanzaRails.js'
import {buildings as southBuildings,posts as southPosts,railSegments,enclosures} from './povedillaScenery.js'
import {serviciosObstacles} from './bonanzaServicios.js'
import {containerSolids} from './containers.js'
import {alero,cocheras,terraza,faldonesGaraje,cierresBolea,deposito} from './bolea.js'
import {chaletBolea} from './boleaSalida.js'
import {guardrailSegments,signPosts} from './guardrail.js'
import {forecourtSteps} from './forecourt.js'
import {fairWallObstacles} from './fairWall.js'
import {fairObstacles} from './fair.js'
import {stop,stopPosts,stopWalls,stopRoof,stopBuildings} from './shelter.js'
import {approach,underfoot,passable,x0,z0,uv,road,soffit,halfSpan,tunnelPanels,stairHeight,inLane} from './tunnel.js'
import {poolEnd} from './tunnelPlan.js'
import {churchPanels,gardenPosts,lampPosts} from '../churchGround.js'
import {houseShell} from './houseShell.js'
import {obstaculosSilo} from './cuadras.js'
import {barShell} from './barShell.js'
import {barRails,barPanels,barPosts} from './barWalk.js'
import {columnasPorche,cubiertaPorche} from './porcheZapateros.js'
import {panelesTerraza} from './terrazaZapateros.js'
import {inBounds,inSoloBounds} from './perimeter.js'
import {inLake,onBeach} from './arquillo.js'
import {inCubillo,cubilloClear,cubilloRay} from './cubillo.js'
import {inVega,canMoveVega,vegaHeight,hillStart} from './vega.js'
import {inNava,navaBlocked,navaRay} from './nava.js'
import {canEnterPigPen} from './pigBarn.js'
import {towerStep,towerRay} from './huntTowers.js'
import {cabinRay} from './cabin.js'
import eaves from '../terrain/eaves.json'
import obstacles from './obstacles.json'
import cubillico from '../geo/cubillico.json'
import {yardPosts} from './cubillicoPatio.js'
import {yardMachinePosts} from './julesYard.js'
import streetLamps from '../geo/streetLamps.json'
import {benchMayor,prunedTrees} from './mayor.js'
import {counters,furnitureDisplay,marketFootprint,poles,awning} from './streetMarket.js'
import {orchardProps} from './lorca.js'
import {patioCircles,patioSegments} from './casaRoja.js'
import {parkCircles,parkSegments,parkTrees} from './parqueCorreos.js'
import {libraryPosts,libraryObstacles} from './biblioteca.js'
import {workout} from '../sportsGround.js'
import {parkPosts,parkEdges,benchPosts} from './charca.js'
import {viverosObstacles} from './viveros.js'
import {naveObstacles} from './naveCalvario.js'
import {obstaculosEra} from './calvario.js'
import {bancosFragua} from './fraguaAlta.js'
import {nearSite,sitePanels,siteFloor} from './obra.js'
import {parapets,counterTop,counterBody,counterPoint,boxPanels} from './garage.js'
import {onLedge,withinLedge} from './ledges.js'
import {proneLength} from './stance.js'
import {storePlot,storePassage,storeY} from './superM.js'
import {passageTree} from './barcelona.js'
import {anexoPts,anexoTop,azotea,tejadillo} from './anexoMunicipal.js'
import {hallPlot,hallPassage,hallY} from './townHall.js'
import {estancoPlot,estancoPassage,estancoY} from './estanco.js'
import {barPlot,barPassage,barY} from './barNuevo.js'
import {nearChurch,churchY,churchPassage,churchDeck,churchLevel,churchInteriorPanels} from './church.js'
import {drum,drumX,drumZ,balconyPanels,join,point as balconyPoint} from './balconZapateros.js'

export const PLAYER_RADIUS=.328
export {PLAYER_HEIGHT} from './catalog.js'
export function canMove(p,x,z,roam=false,duel=!!p.team){
  if(inNava(p.x,p.z)||inNava(x,z))return !duel&&inNava(p.x,p.z)&&inNava(x,z,PLAYER_RADIUS)&&
    !navaBlocked(x,z,PLAYER_RADIUS)&&canEnterPigPen(p.pigPen,x,z,PLAYER_RADIUS)
  if(inCubillo(p.x,p.z)||inCubillo(x,z))return !duel&&inCubillo(p.x,p.z)&&cubilloClear(x,z,PLAYER_RADIUS)
  if(inLake(p.x,p.z)||inLake(x,z))return !duel&&inLake(p.x,p.z)&&onBeach(x,z)
  if(inVega(p.x,p.z)||inVega(x,z))return !duel&&canMoveVega(p,x,z)&&towerStep(p,x,z,PLAYER_RADIUS)!==false
  if(onLedge(p.deck))return withinLedge(p.deck,x,z)
  const bounds=roam?inSoloBounds(x,z,0,p.harinaRoute):inBounds(x,z,PLAYER_RADIUS,duel,p.harinaRoute)
  const feet=nearSite(x,z)&&Number.isFinite(p.x)?floorY(p)+(p.jump||0):undefined
  const entrance=storePassage(p,x,z,PLAYER_RADIUS)?houses[storePlot]:
   estancoPassage(p,x,z,PLAYER_RADIUS)?houses[estancoPlot]:
   barPassage(p,x,z,PLAYER_RADIUS)?houses[barPlot]:
   !duel&&hallPassage(p,x,z,PLAYER_RADIUS)?houses[hallPlot]:
   churchPassage(p,x,z,PLAYER_RADIUS)?houses[12]:null
  return bounds && passable(p,x,z) && !blocked(x,z,PLAYER_RADIUS,false,entrance,feet)&&
    !houseBlocked(p.homes,x,z,PLAYER_RADIUS,p.homeFloor,p)
}

export function floorY(p){
  return underfoot(p,p.x,p.z)
}

// La cabeza queda en el eje de la cámara. Comprobar el resto del
// cuerpo impide sacar los pies por una pared o fuera de una terraza.
export function proneRoom(p,x,z,occupied,roam=false){
  const sx=Math.sin(p.yaw)*proneLength/4,sz=Math.cos(p.yaw)*proneLength/4
  for(let i=1;i<=4;i++){
    const u=x+i*sx,v=z+i*sz
    if(!canMove(p,u,v,roam)||(!p.tunnel&&p.deck==null&&occupied?.(u,v)))return false
  }
  return true
}

// Pendiente en la dirección cabeza-pies. En Zapateros y en el túnel
// hay que usar la superficie de apoyo, no el terreno que queda debajo.
export function backSlope(p,floor){
  if(!(p.posture>1)||p.jump)return 0
  const x=p.x+Math.sin(p.yaw)*proneLength,z=p.z+Math.cos(p.yaw)*proneLength
  const foot=nearSite(x,z)&&p.deck!=null
    ?siteFloor(x,z,floor+.58,PLAYER_RADIUS)
    :floorY({x,z,deck:p.deck,tunnel:p.tunnel})
  const grade=(foot-floor)/proneLength
  return Math.abs(grade)<.5?grade*(p.posture-1):0
}

// Both prediction and simulation slide along the same collision surfaces.
// Splitting long frames prevents crossing thin fences and tunnel entrances.
function stepTo(p,x,z,occupied,roam){
  if(!canMove(p,x,z,roam))return
  const elevated=p.deck!=null||p.jump>1.8
  if(!elevated&&occupied?.(x,z))return
  if(p.stance==='prone'&&!proneRoom(p,x,z,occupied,roam))return
  if(inVega(x,z)){
    const deck=towerStep(p,x,z,PLAYER_RADIUS)
    if(p.jump>0&&deck!==p.deck)p.jump=Math.max(0,floorY(p)+p.jump-(deck??vegaHeight(x,z)))
    p.deck=deck
  }else if(nearChurch(x,z)&&(p.deck==null||churchLevel(p.deck))){
    const deck=churchDeck(p,x,z)
    if(p.jump>0){
      const step=deck??churchY(x,z)
      if(step!=null)p.jump=Math.max(0,floorY(p)+p.jump-step)
    }
    p.deck=deck
  }else if(!onLedge(p.deck)&&(nearSite(x,z)||p.deck!=null)){
    const feet=floorY(p)+(p.jump||0),base=underfoot({},x,z)
    const support=siteFloor(x,z,feet,PLAYER_RADIUS)
    p.deck=support>base?support:null
    const gap=feet-Math.max(support,base)
    // Al perder el apoyo no se traslada la cámara al suelo de la calle.
    if(gap>.24||p.jump>0)p.jump=Math.max(0,gap)
  }
  p.x=x;p.z=z
}
export function moveStep(p,dx,dz,occupied,roam=false){
  const n=Math.ceil(Math.hypot(dx,dz)/.12)
  if(!Number.isFinite(n)||n>10000||!n)return false
  const oldX=p.x,oldZ=p.z
  for(let i=0;i<n;i++){
    const x=p.x+dx/n, z=p.z+dz/n
    if(dx)stepTo(p,x,p.z,occupied,roam)
    if(dz)stepTo(p,p.x,z,occupied,roam)
    if(onLedge(p.deck))p.tunnel=false
    else if(approach(p.x,p.z))p.tunnel=true
    else if((p.x-x0)**2+(p.z-z0)**2>7.64**2)p.tunnel=false
  }
  return p.x!==oldX || p.z!==oldZ
}

// The server registers both movement obstacles and the ray index. Solo
// already registers movement obstacles when drawing the town, so it only
// needs the ray index. Cover is independent of the graphics preset.
// The safety overlap on each bucket is larger than one terrain sample.
const bins=new Map(),cell=x=>Math.floor(x/8)
let installed=false,serial=0
function index(shape,x,z,X,Z){
  for(let i=cell(x-.55);i<=cell(X+.55);i++)
    for(let j=cell(z-.55);j<=cell(Z+.55);j++){
      const k=i*1e4+j
      if(!bins.has(k))bins.set(k,[])
      bins.get(k).push(shape)
    }
}
function tri(x,y,z,a,b,c,u,v,w){
  index({stamp:0,x,y,z,ux:a-x,uy:b-y,uz:c-z,vx:u-x,vy:v-y,vz:w-z},
    Math.min(x,a,u),Math.min(z,c,w),Math.max(x,a,u),Math.max(z,c,w))
}
function quad(x,y,z,a,b,c,u,v,w,R,S,T){
  tri(x,y,z,a,b,c,u,v,w)
  tri(x,y,z,u,v,w,R,S,T)
}
function panel(x,z,a,b,H,K){
  quad(x,0,z,a,0,b,a,K,b,x,H,z)
}
function wall(x,z,X,Z,r,height,opening){
  // At the school the high pavement hides the lower part of the building.
  // Break the walls into short spans, rather than levelling a steep plot.
  const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz),n=Math.ceil(len/1.44)
  const nx=-r*dz/len,nz=r*dx/len
  if(opening){
    const base=meshHeight((x+X)/2,(z+Z)/2)
    const p=(u,v,s)=>[x+dx*u/len+s*nx,base+v,z+dz*u/len+s*nz]
    for(const [a,b,lo,hi] of windowSpans(len,height,opening)){
      for(const s of [-1,1])quad(...p(a,lo,s),...p(a,hi,s),...p(b,hi,s),...p(b,lo,s))
      for(const u of [a,b])quad(...p(u,lo,1),...p(u,hi,1),...p(u,hi,-1),...p(u,lo,-1))
      for(const v of [lo,hi])quad(...p(a,v,1),...p(b,v,1),...p(b,v,-1),...p(a,v,-1))
    }
    return
  }
  // El último tramo del guardarraíl desciende hasta el arcén.
  const [start,end]=Array.isArray(height)?height:[height,height]
  const h=(a,b,t=0)=>Math.max(meshHeight(a,b)+start+(end-start)*t,r===.118?24.26:0)
  let a=x,b=z,H=h(a,b)
  for(let j=1;j<=n;j++){
    const u=x+dx*j/n,v=z+dz*j/n,K=h(u,v,j/n)
    panel(a+nx,b+nz,u+nx,v+nz,H,K)
    panel(a-nx,b-nz,u-nx,v-nz,H,K)
    quad(a+nx,H,b+nz,u+nx,K,v+nz,u-nx,K,v-nz,a-nx,H,b-nz)
    if(j===1)panel(a-nx,b-nz,a+nx,b+nz,H,H)
    if(j===n)panel(u-nx,v-nz,u+nx,v+nz,K,K)
    a=u;b=v;H=K
  }
}
export function installObstacles({movement=true}={}){
  if(installed)return
  installed=true
  const ignore=()=>{}
  const solid=movement?registerSolid:ignore,barrier=movement?registerBarrier:ignore
  // circles = movement position/radius and optional sight-line column.
  // segments = movement capsule endpoints/radius and wall height.
  const lampHeight={huertas:6.51,poste:6.79,posteMayor:6.79,zapateros:5.72,fragua:5.72,travesia:6.22,bolea:6.13}
  const lamps=streetLamps.map(([x,z,kind])=>[x,z,.1,lampHeight[kind]??3.45,kind?.09:.054])
  const trunks=prunedTrees.map(([x,z,,r])=>[x,z,r,2.25,r*.87])
  const [bx,bz,dx,dz]=benchMayor
  const bench=[-.64,0,.64].map(u=>[bx+dx*u,bz+dz*u,.32,.938,.292]).concat(bancosFragua)
  const circles=obstacles.circles.map(c=>c[0]===-51.9&&c[1]===-902.6?[...passageTree,...c.slice(2)]:c)
  for(const [x,z,r,h,R=r] of [...circles,...cubillico.circles,...yardPosts,...yardMachinePosts,...containerSolids(),...lamps,...signPosts,...southPosts,...stopPosts,...barPosts,...trunks,...bench,...columnasPorche,...orchardProps,...patioCircles,...parkCircles,...libraryPosts,...parkPosts,...benchPosts,...workout.posts,...gardenPosts,...lampPosts,...elementosAltos]){
    solid(x,z,r)
    if(h)index({stamp:0,x,z,r:R,top:ground(x,z)+h},x-R,z-R,x+R,z+R)
  }
  for(const [x,z,,,,trunk] of [...groveTrees,...parkTrees]){
    if(dist(x,z,0,-936)>=380&&!northTree(x,z)&&!laneTrunk(x,z))continue
    const r=trunk||.12
    solid(x,z,trunk||.15)
    index({stamp:0,x,z,r,top:ground(x,z)+3},x-r,z-r,x+r,z+r)
  }
  for(const [x,z,r,h] of roadFurniture)index({stamp:0,x,z,r,top:meshHeight(x,z)+h},x-r,z-r,x+r,z+r)
  // El género y la lona no son blindaje. Sí lo son las mesas, los
  // montantes y las partes opacas de los muebles de exposición.
  for(const {x,z} of poles)index({stamp:0,x,z,r:.035,top:ground(x,z)+awning.edge},x,z,x,z)
  for(const p of [...counters,...furnitureDisplay]){
    const corners=marketFootprint(p),y=meshHeight(p.x,p.z)
    const top=h=>quad(...corners.flatMap(([x,z])=>[x,y+h,z]))
    top(p.height)
    if(p.kind==='table')continue
    const height=p.kind==='shelf'?.305:p.kind==='showcase'?.45:p.height
    if(p.kind)top(height)
    for(let i=0;i<4;i++){
      const h=y+(i===0&&p.kind==='shelf'?p.height:height)
      panel(...corners[i],...corners[(i+1)%4],h,h)
    }
  }
  for(const {x,z,h,pts} of southBuildings){
    const top=meshHeight(x,z)+h
    for(let j=0;j<4;j++)panel(...pts[j],...pts[(j+1)%4],top,top)
    quad(...pts.flatMap(([u,v])=>[u,top,v]))
  }
  for(const [i,pts] of shedFootprints.entries()){
    const [x,z,,,h]=farmSheds[i],top=meshHeight(x,z)+h
    for(let j=0;j<4;j++)panel(...pts[j],...pts[(j+1)%4],top,top)
    quad(...pts.flatMap(([u,v])=>[u,top,v]))
  }
  for(const [a,b] of barRails)barrier(a,b,.045)
  for(const [a,b] of boardEdges){
    barrier(a,b,.09)
    const [x,z]=a,[X,Z]=b,y=meshHeight((x+X)/2,(z+Z)/2)
    quad(x,y+.82,z,X,y+.82,Z,X,y+2.02,Z,x,y+2.02,z)
  }
  barPanels(points=>quad(...points.flat()))
  bonanzaRails({barrier,face:points=>quad(...points.flat()),post(x,y,z){
    index({stamp:0,x,z,r:.063,top:y+.795},x-.063,z-.063,x+.063,z+.063)
  }})
  for(const [x,z,X,Z,r,h,vault,opening] of [...obstacles.segments,...cubillicoSegments(cubillico.walls),...stopWalls,...fenceSegments(),...guardrailSegments(),...railSegments,...enclosures,...patioSegments,...parkSegments,...parkEdges,...workout.segments]){
    barrier([x,z],[X,Z],r,vault)
    if(h!==0)wall(x,z,X,Z,r,h,opening)
  }
  // La malla detiene al jugador en world.js, pero deja pasar los tiros.
  for(const [x,z,X,Z,h,r] of cierresBolea)if(h)wall(x,z,X,Z,r,h)
  {
    const [x,z,r]=deposito
    index({stamp:0,x,z,r,top:meshHeight(x,z)+.82},x-r,z-r,x+r,z+r)
  }
  for(const [pts,top] of [[cocheras,alero],[terraza,49.95],[chaletBolea.pts,chaletBolea.alto]]){
    for(let i=0;i<pts.length;i++)panel(...pts[i],...pts[(i+1)%pts.length],top,top)
  }
  const cara=pts=>(pts.length===3?tri:quad)(...pts.flat())
  faldonesGaraje(cara)
  for(const p of [...chaletBolea.tiles,...chaletBolea.gables])cara(p)
  cara(terraza.slice(0,4).map(([x,z])=>[x,49.95,z]))
  cara([terraza[0],...terraza.slice(3)].map(([x,z])=>[x,49.95,z]))
  quad(...stopRoof(meshHeight(...stop)).flat())
  stopBuildings(points=>quad(...points.flat()))
  for(const panel of cubiertaPorche())quad(...panel.flat())
  forecourtSteps(meshHeight,points=>quad(...points.flat()))
  tunnelPanels(points=>(points.length===3?tri:quad)(...points.flat()))
  const garagePanel=points=>quad(...points.flat())
  parapets(garagePanel)
  for(const box of [counterTop,counterBody])boxPanels(counterPoint,box,garagePanel)
  balconyPanels(points=>(points.length===3?tri:quad)(...points.flat()))
  const {top,r}=drum
  index({stamp:0,x:drumX,z:drumZ,r,top},drumX-r,drumZ-r,drumX+r,drumZ+r)
  const rim=i=>[drumX+r*Math.cos(i*Math.PI/10),top,drumZ+r*Math.sin(i*Math.PI/10)]
  for(let i=0;i<20;i++)tri(drumX,top,drumZ,...rim(i),...rim(i+1))
  churchPanels(points=>quad(...points.flat()),terrainY)
  churchInteriorPanels(cara)
  sitePanels(quad)
  // The fairground shares its geometry with the client in world metres.
  const fair={barrier,solid,ground,face(points){
    if(points.length===3)tri(...points.flat())
    else quad(...points.flat())
  }}
  ventaObstacles({face:fair.face})
  serviciosObstacles({face:fair.face})
  fairWallObstacles(fair)
  fairObstacles(fair)
  viverosObstacles(fair)
  naveObstacles(fair)
  obstaculosSilo(fair)
  obstaculosEra({...fair,meshHeight})
  libraryObstacles({barrier,meshHeight,face:fair.face},houses[27].pts)
  const bar=barShell(houses[barPlot].pts)
  for(const panel of [...bar.walls,...bar.tiles])fair.face(panel)
  // Coordinates stored in cm with three or four (x,y,z) vertices per face.
  for(const face of obstacles.mesh){
    const p=face.map(v=>v*.01)
    if(p.length===9)tri(...p)
    else quad(...p)
  }
  // The other houses use the same roof triangles and survey heights as
  // buildings.js. Walls extend below grade on the uphill side.
  anexoPts.forEach((p,i)=>panel(...p,...anexoPts[(i+1)%anexoPts.length],anexoTop,anexoTop))
  for(const roof of azotea)tri(...roof.flat())
  tejadillo.forEach(([x,y,z],i)=>{
    const [X,Y,Z]=tejadillo[(i+1)%tejadillo.length]
    panel(x,z,X,Z,y,Y)
  })
  quad(...tejadillo.flat())
  const bespoke=new Set([12,14,16,27,35,183,280,364,376,378])
  for(const [i,house] of builtPlots){
    if(bespoke.has(i))continue
    const e=eaves[i]
    const H=i===13?ground(-42.1,-895.61)+7.04:e.eave
    const {walls,tiles,gables}=houseShell(i,house,H,e.peak)
    if(i===153)for(const p of panelesTerraza(house.pts,H))quad(...p.flat())
    for(const [j,[a,b,height,,endHeight=height]] of walls.entries()){
      if(i===153&&(j===0||j===4))continue // Dos frentes de la terraza abierta.
      if(i===152&&j===10)continue
      if(i===152&&j===11){
        const [x,,z]=balconyPoint(join[0],height,join[1])
        panel(x,z,...b,height,height)
        continue
      }
      panel(...a,...b,height,endHeight)
    }
    for(const t of tiles)tri(...t.flat())
    if(gables)for(const p of gables)(p.length===3?tri:quad)(...p.flat())
  }
}

// Double-sided ray/triangle intersection. No dependency on rendering quality,
// client camera frustum, or which distant objects the client has culled.
function intersect(o,x,y,z,dx,dy,dz){
  const a=x-o.x,c=z-o.z
  if(o.r){
    const A=dx*dx+dz*dz,B=a*dx+c*dz,C=a*a+c*c-o.r*o.r
    const D=B*B-A*C
    if(D<0||A<1e-10)return Infinity
    const t=(-B-Math.sqrt(D))/A
    return t>0&&y+t*dy<=o.top?t:Infinity
  }
  const b=y-o.y
  const P=dy*o.vz-dz*o.vy,Q=dz*o.vx-dx*o.vz,R=dx*o.vy-dy*o.vx
  const det=o.ux*P+o.uy*Q+o.uz*R
  if(Math.abs(det)<1e-10)return Infinity
  const u=(a*P+b*Q+c*R)/det
  if(u< -1e-8||u>1.00000001)return Infinity
  const U=b*o.uz-c*o.uy,V=c*o.ux-a*o.uz,W=a*o.uy-b*o.ux
  const v=(dx*U+dy*V+dz*W)/det
  if(v< -1e-8||u+v>1.00000001)return Infinity
  const t=(o.vx*U+o.vy*V+o.vz*W)/det
  return t>0?t:Infinity
}

function buried(x,y,z){
  if(Math.abs(x-x0)<22&&Math.abs(z-z0)<22){
    const [u,v]=uv(x,z)
    if(stairHeight(u,v)!==null)return false // exact stair panels are indexed
    if(inLane(u,v)&&u>poolEnd&&u<19&&(Math.abs(u)>5.7||Math.abs(v)<halfSpan&&y<soffit(u,v)))
      return y<road(u,v)
    return y<meshHeight(x,z)-.022
  }
  return y<(storeY(x,z)??estancoY(x,z)??hallY(x,z)??barY(x,z)??churchY(x,z)??ground(x,z))
}

// The supplied direction is a unit vector. Distances use world metres.
// The barrier around the playable area exists only in online matches.
export function rayLimit(x,y,z,dx,dy,dz,max,bounded=true,duel=false,harinaRoute=false,cabins,homes,floor=0){
  if(!(max>0)||!Number.isFinite(max+x+y+z+dx+dy+dz))return 0
  // El Arquillo tiene su propio espacio fuera del mapa urbano. Un rayo
  // desde la playa o el hidropedal termina en la superficie del agua.
  if(!duel&&inCubillo(x,z))return cubilloRay(x,y,z,dx,dy,dz,max)
  if(!duel&&inNava(x,z))return navaRay(x,y,z,dx,dy,dz,max)
  if(!duel&&inLake(x,z))return dy<0?Math.min(max,Math.max(0,-y/dy)):max
  if(!duel&&inVega(x,z)){
    // El llano sigue a cota cero. En los disparos que llegan al monte,
    // la misma superficie del apoyo de los pies detiene los proyectiles.
    const cabinsLimit=cabinRay(cabins,x,y,z,dx,dy,dz,dy<0?Math.min(max,Math.max(0,-y/dy)):max)
    const limit=towerRay(x,y,z,dx,dy,dz,cabinsLimit)
    if(Math.max(x,x+dx*limit)<hillStart)return limit
    const below=d=>y+d*dy<vegaHeight(x+dx*d,z+dz*d)
    for(let t=dx>0?Math.max(0,(hillStart-x)/dx):0;t<limit;t+=.48){
      if(x+t*dx<hillStart&&dx<0)break
      let a=t,b=Math.min(limit,t+.48)
      if(!below(b))continue
      for(let j=0;j<6;j++){
        const mid=(a+b)*.5
        if(below(mid))b=mid
        else a=mid
      }
      return b
    }
    return limit
  }
  if(!duel&&homes)max=homeRay(homes,floor,x,y,z,dx,dy,dz,max,ground)
  let last=Infinity
  const stamp=++serial
  for(let t=0;;t+=.48){
    const s=Math.min(t,max),a=x+dx*s,b=z+dz*s
    const key=cell(a)*1e4+cell(b)
    if(key!==last){
      last=key
      const nearby=bins.get(key)
      if(nearby)for(const obj of nearby){
        if(obj.stamp===stamp)continue
        obj.stamp=stamp
        const hit=intersect(obj,x,y,z,dx,dy,dz)
        if(hit<max)max=hit
      }
    }
    if((bounded&&!inBounds(a,b,0,duel,harinaRoute))||buried(a,y+s*dy,b)){
      let lo=Math.max(0,s-.48),hi=s
      for(let j=0;j<6;j++){
        const d=(lo+hi)*.5,A=x+dx*d,B=z+dz*d
        if((bounded&&!inBounds(A,B,0,duel,harinaRoute))||buried(A,y+d*dy,B))hi=d
        else lo=d
      }
      return Math.min(max,hi)
    }
    if(t>=max)return max
  }
}
