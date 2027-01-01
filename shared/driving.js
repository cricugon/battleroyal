import {blocked,ground,clamp} from '../world.js'
import {buildingAt,homePlan,houseBlocked,localPoint,nearEstate,TILE} from './homes.js'
import {canMove,floorY,PLAYER_RADIUS} from './physics.js'
import {inBounds,outsideTown} from './perimeter.js'
import {approach,passable} from './tunnel.js'
import {crashDamage,enginePower,repairCar,missionVehicle} from './carDamage.js'
import {onShortcut} from './fiesta.js'
import {inCubillo,cubilloParking} from './cubillo.js'
import {inNava,navaPlotAt} from './nava.js'
import {touchesPigBarn} from './pigBarn.js'
import {bikeStats} from './vespino.js'
import {inVega,frontage,roadEdge,onVegaGround,accessibleGrove,vegaEntry,vegaEnd} from './vega.js'
import {nearbyTrees} from './poplar.js'
import {huntTowerFootprint} from './huntTowers.js'
import {canDriveMontero,monteroPark} from './montero.js'
import {trailerPoint,trailerHeading,trailerWidth,trailerLength,trailerAxle} from './woodTruck.js'
import {fishingParking} from './charca.js'

const {abs,min,max,sin,cos,hypot}=Math
const axle=1.218,bikeAxle=.55
const sedan={w:.93,l:2.12,r:2.36},mower={w:.81,l:1.21,r:1.45},mini={w:.81,l:1.78,r:1.96}
const pickup={w:.97,l:2.27,r:2.47},vespino={w:.33,l:.85,r:.92}
const tractor={w:1.16,l:2.03,r:2.34}
const trailer={w:trailerWidth/2,l:trailerLength/2,r:hypot(trailerWidth,trailerLength)/2}
const bounds=car=>car.trailerBody?trailer:car.tractor?tractor:car.vespino?vespino:car.mower?mower:car.mini?mini:car.pickup?pickup:sedan
const towed=car=>({...trailerPoint(car),yaw:car.trailerYaw??car.yaw,trailerBody:true,
 car:true,id:car.id,driver:car.driver})
export {missionVehicle}
// El segundo corte queda tres metros detrás del disparador de la escena.
// Si conduce otro, tampoco puede cruzarlo y devolver la pickup al otro lado.
const pastControl=(car,x,z)=>car.stopZ!=null&&(z>car.stopZ||onShortcut(x,z,3))
const southRoute=car=>car.harinaRoute==='river'||car.harinaRoute==='quarry'?car.harinaRoute:car.cupra&&car.harinaRoute
export function carInBounds(car,x,z,duel,yaw=car.yaw){
 if(car.farmPlot){
  const t=navaPlotAt(x,z)
  return !duel&&t?.id===car.farmPlot&&x>=t.x+3&&x<=t.x+t.width-3&&z>=t.z+3&&z<=t.z+t.depth-3
 }
 if(inNava(x,z))return !duel&&(!missionVehicle(car)||car.tractor===true)&&inNava(x,z,bounds(car).r)&&!touchesPigBarn(x,z,bounds(car).r)
 const cubillo=inCubillo(x,z)
 if(!cubillo&&!inVega(x,z))return !pastControl(car,x,z)&&inBounds(x,z,bounds(car).r,duel,southRoute(car))
 if(duel||missionVehicle(car)&&(!car.woodTrip||cubillo))return false
 // Al girar se comprueba la huella de cada vehículo por separado.
 const {w,l}=bounds(car),s=sin(yaw),c=cos(yaw)
 if(cubillo)return cubilloParking(x,z,w*abs(c)+l*abs(s),w*abs(s)+l*abs(c))
 return vegaSpace(x,z,s,c,w,l)
}

function vegaSpace(x,z,s,c,w,l){
 const dx=w*abs(c)+l*abs(s),dz=w*abs(s)+l*abs(c)
 if(z-dz<vegaEnd||z+dz>vegaEntry.z+5)return false
 const sign=abs(z-vegaEntry.z+7.5)<dz+1.15
 if(x-dx<frontage+(sign?1.34:.4)){
  if(!accessibleGrove(x,z,dx+.16,dz+.16))return false
 }else{
  // El camino principal queda libre de troncos. El talud puede
  // acercarse hasta 13 cm por metro de longitud del vehículo.
  if(x+dx<=roadEdge(z)-.13*dz)return true
  if(!onVegaGround(x,z)||huntTowerFootprint(x,z,dx,dz))return false
  for(const d of [-l,l]){
   const u=x+d*s,v=z+d*c
   if(!onVegaGround(u+w*c,v-w*s)||!onVegaGround(u-w*c,v+w*s))return false
  }
 }
 // Cada mitad del vehículo cabe en el radio del índice de tala (1,70 m)
 // incluido el tronco. El tocón permanece incluso durante el rebrote.
 for(const d of [-l/2,l/2]){
  const rows=nearbyTrees(x+d*s,z+d*c)
  if(!rows)continue
  for(const tree of rows){
   if(bodyGap(tree.x-x,tree.z-z,s,c,w,l)<.20**2)return false
  }
 }
 return true
}
// World metres, heading along local +Z, then paint / model index. Keep the
// opening street and sight line from the plaza to the town hall clear.
const townParking=[
 [-36.72,-880,1.70,0],         // Plaza Mayor, facing Zapateros
 [-166.41,-1063.69,2.449,5],  // Camino de Viveros
 [79.36,-1058.60,-2.722,7],   // Av. del Ayuntamiento
 [115.42,-960.98,-.146,10],   // Correos
 [75.21,-850.55,.730,6],      // Mayor
 [229.68,-820.71,.847,9],     // Cubillico
 [130.75,-666.42,-2.93,3],    // Margen sur de la era, con salida a Mayor junto a la cruz
 [-92,-748,1.76,0],           // Apartadero frente al porche de la Bolea
 [-176.42,-878.39,2.335,8],   // N-322, by Huertas
 [-42.83,-1016.04,2.548,2],   // N-322, north of the underpass
 [18.8,-995.35,.65,7],        // Huertas, blue SUV facing the junction with Iglesia
 [101.13,-803,.287,9]         // Mayor, burgundy car opposite the tobacconist, uphill
]
// Las plazas del área de servicio se añaden al final para conservar los
// identificadores y las posiciones de retorno de todos los coches del casco.
const parking=[...townParking,
 [-14.947,-2357.04,-1.6607,3], // Cuarta plaza frente a la galería de Venta Bonanza
 [25.93,-2407.593,.252,7]     // ITV
]

export function createCars(duel=false){
 return (duel?townParking:parking).map(([x,z,yaw,seed],i)=>({
  id:'car'+(i+1),car:true,seed,x,y:ground(x,z),z,yaw,speed:0,steer:0,driver:null,
  integrity:100,destroyed:false,revive:0
 }))
}

// Squared distance to the body, including the bumpers at either end.
function gap(dx,dz,s,c,car){
 const {w,l}=bounds(car)
 return bodyGap(dx,dz,s,c,w,l)
}
function bodyGap(dx,dz,s,c,w,l){
 const across=max(0,abs(dx*c-dz*s)-w),along=max(0,abs(dx*s+dz*c)-l)
 return across*across+along*along
}
export function carBlocks(cars,x,z,r=.35,ignoreId=null){
 for(const car of cars){
  if(car.id===ignoreId)continue
  if(car.woodTruck&&abs(car.x-x)<7+r&&abs(car.z-z)<7+r){
   const t=towed(car)
   const s=sin(t.yaw),c=cos(t.yaw),dx=x-t.x,dz=z-t.z
   if(gap(dx,dz,s,c,t)<=r*r)return true
   // La lanza en A cierra el paso entre el portón y la caja.
   const link=trailerAxle-(dx*s+dz*c)
   if(link>=-r&&link<trailerAxle-trailer.l&&abs(dx*c-dz*s)<r+.08+.38*link)return true
  }
  if(abs(car.x-x)>2.5+r||abs(car.z-z)>2.5+r)continue
  if(gap(x-car.x,z-car.z,sin(car.yaw),cos(car.yaw),car)<=r*r)return true
 }
 return false
}

// Sweep a player's footprint from the seat outwards. A wall, another car
// or a change of road level must not turn entering/exiting into a shortcut.
function clearPath(car,cars,x,z,duel,p){
 if(p?.homeFloor)return false
 let walker=car
 if(p?.homes&&nearEstate(car.x,car.z)){
  // La invitación permite pasar a pie, no usar la cochera ajena.
  const {homes,homePlot,homePlots}=p
  const hit=buildingAt(homes,car.x,car.z)
  if(hit&&(car.driver!=null&&car.driver!==p.id||car.copilot!=null||
   homePlot!==hit.plot.id&&!homePlots?.includes(hit.plot.id)))return false
  walker={x:car.x,z:car.z,homes,homePlot,homePlots}
 }
 const steps=Math.ceil(hypot(x-car.x,z-car.z)/.24)
 for(let i=1;i<=steps;i++){
  const u=car.x+(x-car.x)*i/steps,v=car.z+(z-car.z)*i/steps
  if(!canMove(walker,u,v,false,duel)||approach(u,v)||carBlocks(cars,u,v,PLAYER_RADIUS,car.id))return false
 }
 return abs(floorY({x,z})-car.y)<.9
}

// El acompañante del tutorial ocupa la misma plaza que el segundo jugador.
export function canBoardCopilot(car,p){
 return car.montero&&car.driver!=null&&car.driver!==p.id&&car.copilot==null&&
  car.huntOwner==null&&car.expiresAt==null&&car.riverOwner==null&&!car.passenger&&!car.destroyed&&abs(car.speed)<=1&&
  p.huntUnlocked&&!p.huntPermit&&canDriveMontero(car,p)
}

export function nearCar(cars,p){
 if(p.dead||p.vehicle||p.vault||p.jump||p.vy||p.tunnel||p.deck!=null||p.homeFloor||p.homeVisit)return null
 let best=null,limit=Infinity
 for(const car of cars){
  if(p.investorCarId&&car.id!==p.investorCarId)continue
  if(car.destroyed||abs(car.x-p.x)>4||abs(car.z-p.z)>4)continue
  if(car.riverOwner!=null&&car.riverOwner!==p.id)continue
  if(car.driver!=null&&!canBoardCopilot(car,p))continue
  if(car.vespino&&car.owner==null||car.montero&&!canDriveMontero(car,p))continue
  const reserved=car.woodTruck||car.vespino||missionVehicle(car)&&car.owner!=null
  if(reserved&&car.owner!==p.id)continue
  const d=gap(p.x-car.x,p.z-car.z,sin(car.yaw),cos(car.yaw),car)
  if(d>=(car.mower||car.mini?1.9:1.55)**2||!clearPath(car,cars,p.x,p.z,!!p.team,p))continue
  // Prefer a reserved vehicle over a nearby, abandoned one.
  if(reserved||car.montero&&car.huntOwner!=null)return car
  if(d<limit){best=car;limit=d}
 }
 return best
}

// The driver's predicted car and the last network snapshot can be two
// different objects. A pedestrian in the underpass is below the road deck.
function ignore(car,a){
 return a.dead||a.homeFloor||a.tunnel||a.deck!=null||a.jump>1.8||(a.car?a.id===car.id:a.id!=null&&(a.id===car.driver||a.id===car.copilot))
}

// Driver's side first. If parked tight against a wall use the other door,
// then try the rear doors and finally either end of the vehicle.
const exits=[[1.58,.22],[-1.58,.22],[1.5,-.87],[-1.5,-.87],[0,-2.79],[0,2.79]]
const mowerExits=[[1.26,0],[-1.26,0],[1.26,-.77],[-1.26,-.77],[0,-1.7],[0,1.7]]
const miniExits=[[1.29,-.25],[-1.29,-.25],[1.29,.79],[-1.29,.79],[0,-2.23],[0,2.23]]
const vespinoExits=[[.93,-.2],[-.93,-.2],[.86,.57],[-.86,.57],[0,-1.36],[0,1.36]]
export function exitPoint(car,cars,actors=[],duel=false,copilot=false,p){
 const s=sin(car.yaw),c=cos(car.yaw)
 for(const [offset,ahead] of car.vespino?vespinoExits:car.mower?mowerExits:car.mini?miniExits:exits){
  const side=copilot?-offset:offset
  const x=car.x+c*side+s*ahead,z=car.z-s*side+c*ahead
  if(car.woodTruck&&carBlocks([car],x,z,PLAYER_RADIUS))continue
  if(inVega(x,z)&&x>roadEdge(z)&&nearbyTrees(x,z)?.some(t=>(t.x-x)**2+(t.z-z)**2<.54**2))continue
  if(!clearPath(car,cars,x,z,duel,p))continue
  const y=floorY({x,z})
  if(actors.some(a=>{
   if(ignore(car,a))return false
   const dx=x-a.x,dz=z-a.z
   return a.car?gap(dx,dz,sin(a.yaw),cos(a.yaw),a)<.4**2:dx*dx+dz*dz<.72**2
  }))continue
  return {x,y,z}
 }
 return null
}

// Two oriented bodies overlap only if they overlap on all four axes.
function overlap(dx,dz,s,c,car,other){
 const u=sin(other.yaw),v=cos(other.yaw)
 const a=abs(s*u+c*v),b=abs(s*v-c*u)
 const A=bounds(car),B=bounds(other)
 return abs(dx*c-dz*s)<A.w+a*B.w+b*B.l&&abs(dx*v-dz*u)<B.w+a*A.w+b*A.l&&
        abs(dx*s+dz*c)<A.l+a*B.l+b*B.w&&abs(dx*u+dz*v)<B.l+a*A.l+b*A.w
}

// A stationary bumper must not drain health when the accelerator is held.
// One collision stops the car. A new hit needs a fresh run-up.
export function impactDamage(speed){
 const kmh=abs(speed)*3.6
 if(kmh<1)return 0
 return kmh>=25?100:Math.round(4+kmh*3)
}
const contacts=new WeakMap()

function occupied(car,x,z,s,c,actors,impact){
 for(const a of actors){
  if(ignore(car,a))continue
  const dx=a.x-x,dz=a.z-z,d2=dx*dx+dz*dz
  if(a.woodTruck&&d2<100){
   const t=towed(a)
   if(overlap(t.x-x,t.z-z,s,c,car,t))return a
  }
  if(d2>25)continue
  if(!(a.car?overlap(dx,dz,s,c,car,a):gap(dx,dz,s,c,car)<PLAYER_RADIUS**2))continue
  // Allow separation only if an NPC has already strayed into the footprint.
  // A corner can otherwise swing into a pedestrian as the centre moves away.
  const u=a.x-car.x,v=a.z-car.z
  if(d2>u*u+v*v){
   const S=sin(car.yaw),C=cos(car.yaw)
   if(a.car?overlap(u,v,S,C,car,a):gap(u,v,S,C,car)<PLAYER_RADIUS**2)continue
  }
  if(impact&&!a.car){
   const damage=impactDamage(car.speed)
   if(damage){
    let touching=contacts.get(car)
    if(!touching)contacts.set(car,touching=new Set())
    if(!touching.has(a)){
     touching.add(a)
     impact(a,damage)
    }
   }
   if(a.dead)continue
  }
  return a
 }
 return false
}

// Test both axles and the middle, plus the outer corners of the bumpers.
// As with ambient traffic, the N-322 deck is the road surface here.
function clear(x,z,s,c,car){
 if(blocked(x,z,1.02))return false
 for(const sign of [-1,1]){
  const wheel=car.tractor?(sign<0?1.082:1.18):axle
  const u=x+sign*s*wheel,v=z+sign*c*wheel
  if(blocked(u,v,.97)||!passable({},u,v)||approach(u,v))return false
  // El tren trasero del tractor sobresale a ambos lados del capó.
  if(car.tractor){
   const side=sign<0?.69:.56,r=sign<0?.47:.41
   for(const a of [-1,1]){
    if(blocked(u+a*c*side,v-a*s*side,r))return false
    if(blocked(u+sign*s*.408+a*c*side,v+sign*c*.408-a*s*side,r))return false
   }
   continue
  }
  const end=car.pickup?.58:.45,side=car.pickup?.48:.47,r=car.pickup?.49:.45
  const a=u+sign*s*end,b=v+sign*c*end
  if(blocked(a+c*side,b-s*side,r)||blocked(a-c*side,b+s*side,r))return false
 }
 return true
}

// El ciclomotor y el cortacésped tienen tres apoyos de colisión, con
// el mayor ancho en el centro y un apoyo en cada extremo.
function clearNarrow(x,z,s,c,car){
 const distance=car.vespino?.52:.65,radius=car.vespino?vespino.w:.56
 if(blocked(x,z,bounds(car).w))return false
 for(const sign of [-1,1]){
  const u=x+sign*s*distance,v=z+sign*c*distance
  if(blocked(u,v,radius)||!passable({},u,v)||approach(u,v))return false
 }
 return true
}

// Las dos esquinas de la pala pueden rozar un muro al girar en el sitio.
// Comprobarlas también por detrás permite maniobrar marcha atrás en la era.
function clearMini(x,z,s,c){
 if(blocked(x,z,mini.w))return false
 for(const sign of [-1,1]){
  const u=x+sign*s*.89,v=z+sign*c*.89
  if(blocked(u,v,mini.w)||!passable({},u,v)||approach(u,v))return false
  const a=u+sign*s*.48,b=v+sign*c*.48
  if(blocked(a+c*.4,b-s*.4,.41)||blocked(a-c*.4,b+s*.4,.41))return false
 }
 return true
}

// Comprobar la huella también al dar marcha atrás. Una moto no puede
// colarse por la puerta peatonal, aunque en esa casa haya cochera.
export function garageBlocked(car,homes,x,z,yaw,homePlot,parked=false){
 if(!homes||!nearEstate(x,z))return false
 const {w,l}=bounds(car),s=sin(yaw),c=cos(yaw)
 for(const d of [0,l-.45,.45-l]){
  const u=x+d*s,v=z+d*c
  if(houseBlocked(homes,u,v,w))return true
  const hit=buildingAt(homes,u,v,w)
  if(!hit)continue
  if(!homePlan(hit.home.level).garage||hit.x<TILE/2+w||hit.z< -3*TILE+w)return true
  if(parked||homePlot===hit.plot.id&&car.copilot==null)continue
  // Si cambia el titular con el morro dentro, permitir solo retirarlo.
  const prev=localPoint(hit.plot,car.x+d*sin(car.yaw),car.z+d*cos(car.yaw))
  if(hit.z<=prev.z)return true
 }
 return false
}

// Frenar ante el control sin registrar un choque ni dañar la carrocería.
const stopLine={car:false}
function trailerSweep(car,x,z,yaw,cars,actors,homes,homePlot){
 const prev=towed(car)
 const trailerYaw=trailerHeading(prev,x,z,yaw)
 const q=trailerPoint({x,z,yaw,trailerYaw}),s=sin(trailerYaw),c=cos(trailerYaw)
 if(!carInBounds(prev,q.x,q.z,false,trailerYaw)||blocked(q.x,q.z,trailer.w))return
 if(garageBlocked(prev,homes,q.x,q.z,trailerYaw,homePlot))return
 if(inVega(q.x,q.z)){
  // La lanza también debe librar los troncos y los postes al girar.
  const l=(trailerAxle-trailer.l)/2,d=trailer.l+l
  if(!vegaSpace(q.x+s*d,q.z+c*d,s,c,.25,l))return
 }
 if(blocked(q.x+s*1.94,q.z+c*1.94,.34))return
 for(const sign of [-1,1]){
  const u=q.x+sign*s*(trailer.l-.45),v=q.z+sign*c*(trailer.l-.45)
  if(!passable({},u,v)||approach(u,v)||blocked(u+c*.47,v-s*.47,.46)||blocked(u-c*.47,v+s*.47,.46))return
 }
 if(occupied(prev,q.x,q.z,s,c,cars)||occupied(prev,q.x,q.z,s,c,actors))return
 return trailerYaw
}

function move(car,travel,turn,cars,actors,impact,duel,homes,homePlot){
 const yaw=car.yaw+turn,s=sin(yaw),c=cos(yaw)
 // El cortacésped y la mini de orugas pueden girar sobre su eje.
 const pivot=car.mower||car.mini?0:car.vespino?bikeAxle:axle
 const x=car.x+sin(yaw-turn*.5)*travel+pivot*(s-sin(car.yaw))
 const z=car.z+cos(yaw-turn*.5)*travel+pivot*(c-cos(car.yaw))
 if(!carInBounds(car,x,z,duel,yaw))return car.farmPlot||pastControl(car,x,z)?stopLine:true
 if(garageBlocked(car,homes,x,z,yaw,homePlot))return true
 const other=occupied(car,x,z,s,c,cars)
 if(other)return other
 if(!(car.mower||car.vespino?clearNarrow:car.mini?clearMini:clear)(x,z,s,c,car))return true
 const y=ground(x,z)
 if(abs(y-car.y)>.36)return true
 const trailerYaw=car.woodTruck?trailerSweep(car,x,z,yaw,cars,actors,homes,homePlot):null
 if(trailerYaw===undefined)return true
 const actor=occupied(car,x,z,s,c,actors,impact)
 if(actor)return actor
 car.x=x;car.z=z;car.y=y;car.yaw=Math.atan2(s,c)
 if(car.woodTruck)car.trailerYaw=Math.atan2(sin(trailerYaw),cos(trailerYaw))
 return null
}

// Ensayar sobre una copia para no provocar impactos, daños ni cambios de
// estado. Además de caber, hay que poder bajar y maniobrar en ambos sentidos.
export function recoverySpace(car,cars,actors,homes){
 const probe={...car}
 const obstructed=d=>move(probe,d,0,cars,actors,undefined,false,homes)
 if(obstructed(0)||!exitPoint(car,cars,actors,false,false,{homes}))return false
 for(let i=0;i<2;i++)if(obstructed(-.25))return false
 Object.assign(probe,car)
 for(let i=0;i<10;i++)if(obstructed(.25))return false
 return true
}

export function spawnInvestorCar(id,cars,actors=[],parking=fishingParking()){
 for(const spot of parking){
  const car={id,...spot,y:ground(spot.x,spot.z),car:true,investor:true,seed:1,
   speed:0,steer:0,driver:null,integrity:100,destroyed:false}
  if(recoverySpace(car,cars,actors))return car
 }
}

export function recoverMissionVehicle(car,cars,actors=[],homes){
 const onRoute=car?.woodTruck?(x,z)=>carInBounds(car,x,z,false):
  car?.tractor&&inNava(car.x,car.z)?inNava:(x,z,w)=>inBounds(x,z,w,false,southRoute(car))
 if(!(missionVehicle(car)||car?.woodTruck||car?.montero&&car.huntOwner!=null)||car.destroyed||!onRoute(car.x,car.z,0)||
    !Number.isFinite(car.yaw)||!Number.isFinite(car.y))return false
 const {w}=bounds(car)
 const nearby=cars.concat(actors).filter(a=>!ignore(car,a)&&abs(a.x-car.x)<14&&abs(a.z-car.z)<14)
 // Seguir el centro con el ancho de la máquina. La pala puede estar encajada
 // en un rincón, pero nunca se busca al otro lado de un muro o un desnivel.
 const rays=[]
 for(let i=0;i<24;i++){
  const yaw=car.yaw+Math.PI+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12
  rays.push({yaw,s:sin(yaw),c:cos(yaw),y:car.y})
 }
 const distances=[2,3.5,5,6.5]
 for(let d=.25;d<=distances.at(-1);d+=.25){
  for(const ray of rays){
   if(ray.closed)continue
   const x=car.x+d*ray.s,z=car.z+d*ray.c,y=ground(x,z)
   if(!onRoute(x,z,w)||blocked(x,z,w)||houseBlocked(homes,x,z,w)||!passable({},x,z)||approach(x,z)||abs(y-ray.y)>.36||
      nearby.some(a=>{
       const dx=a.x-x,dz=a.z-z
       return a.car?gap(dx,dz,sin(a.yaw),cos(a.yaw),a)<w*w:dx*dx+dz*dz<(w+PLAYER_RADIUS)**2
      })){
    ray.closed=true
    continue
   }
   ray.y=y
   // Primero dos metros hacia atrás, después otros ángulos y distancias
   // hasta 6,5 m. Si no queda salida de frente, orientar hacia el hueco.
   if(!distances.includes(d))continue
   for(const yaw of [car.yaw,ray.yaw]){
    if(!recoverySpace({...car,x,y,z,yaw,...(car.woodTruck&&{trailerYaw:yaw})},cars,actors,homes))continue
    if(car.woodTruck)car.trailerYaw=yaw
    Object.assign(car,{x,y,z,yaw:Math.atan2(sin(yaw),cos(yaw)),speed:0,steer:0})
    contacts.delete(car)
    return true
   }
  }
 }
 return false
}

// Los restos usan tiempo de simulación. Solo la sala pública programa
// devoluciones de coches abandonados, con el reloj del servidor.
export function restoreCars(cars,actors,dt,onRestore,now){
 const ready=new Map()
 let index=0
 for(const car of cars){
  if(car.woodTruck||car.vespino||missionVehicle(car))continue // Solo los coches públicos tienen plaza fija.
  const i=car.montero?-1:index++
  if(car.driver!=null||car.copilot!=null||car.montero&&(car.huntOwner!=null||car.expiresAt!=null))continue
  if(car.returnAt!=null){
   if(now==null||now<car.returnAt)continue
  }else if(!car.destroyed||(car.revive-=dt)>0)continue
  if(car.montero){
   ready.set(car,{id:car.id,...monteroPark})
   continue
  }
  const [x,z,yaw]=parking[i]
  ready.set(car,{id:car.id,x,z,yaw})
 }
 if(!ready.size)return
 // Dos coches pueden haber intercambiado sus plazas. Se devuelven juntos,
 // salvo si alguno tiene que quedarse y con ello bloquea otra devolución.
 const obstacles=cars.filter(c=>!ready.has(c)).concat(actors)
 let changed
 do{
  changed=false
  for(const [car,space] of ready){
   const {x,z,yaw}=space
   if(!occupied(space,x,z,sin(yaw),cos(yaw),obstacles))continue
   // En el servidor agrupamos los reintentos al inicio de cada segundo.
   if(now==null)car.revive=1
   else car.returnAt=(Math.floor(now/1000)+1)*1000
   ready.delete(car)
   obstacles.push(car)
   changed=true
  }
 }while(changed)
 for(const [car,space] of ready){
  Object.assign(car,space,{y:ground(space.x,space.z),speed:0,steer:0})
  delete car.returnAt
  if(car.montero)delete car.radioStartedAt
  repairCar(car)
  contacts.delete(car)
  onRestore?.(car)
 }
}

const townSpeed=60/3.6,roadSpeed=100/3.6,cupraSpeed=200/3.6
const approachBrake=4.5
// A 100 km/h hacen falta unos 55 m para volver a 60 sin un salto en la
// velocidad. Al salir, el propio motor tarda más en ganar esos 40 km/h.
function carSpeedLimit(car,duel){
 if(duel)return townSpeed
 const distance=outsideTown(car.x,car.z)
 if(!distance)return townSpeed
 return min(car.cupra?cupraSpeed:roadSpeed,Math.sqrt(townSpeed**2+2*approachBrake*distance))
}

const axis=value=>Number.isFinite(value)?clamp(value,-1,1):0
export function drive(car,input,dt,cars,actors=[],impact,duel=false,homes,homePlot){
 if(car.destroyed||!Number.isFinite(dt)||dt<=0)return
 // At the last safe substep the bumper can be a few cm away. Require
 // actual separation before letting the same person take another hit.
 const touching=contacts.get(car)
 if(touching?.size)for(const a of touching){
  if(a.dead||!carBlocks([car],a.x,a.z,.72))touching.delete(a)
 }
 const forward=axis(input.forward),right=axis(input.right)
 const power=enginePower(car),compact=car.mower||car.mini
 const narrow=!!car.farmPlot||inVega(car.x,car.z)&&!car.vespino
 const bike=car.vespino&&bikeStats(car.bikeParts)
 const maxSpeed=bike?bike.speed/3.6:car.tractor?9.5:car.mini?(car.fill?24:27)/3.6:car.mower?5.2:carSpeedLimit(car,duel)
 // Mantener los barridos por debajo de 28 cm incluso a 200 km/h.
 dt=min(dt,.25)
 const speed=max(maxSpeed,car.speed)
 const n=Math.ceil(dt*(speed>roadSpeed?200:speed>townSpeed?100:60)),step=dt/n
 const steeringRate=1-Math.exp(-10*step*(bike?bike.handling:1))
 for(let i=0;i<n;i++){
  // Más recorrido de volante al maniobrar entre las vallas y el monte.
  // En marcha rápida se recupera progresivamente el giro habitual.
  const v=car.speed,angle=narrow?.59+.33*max(0,1-(v/8)**2):.59
  // El manillar conserva su tope físico. Las mejoras reducen el radio
  // de giro en marcha y el retraso al cambiar de dirección.
  const steer=bike?-right*min(angle,angle*bike.handling/(1+(v/7)**2)):-right*angle/(compact?1:1+(v/10)**2)
  car.steer+=(steer-car.steer)*steeringRate
  if(!compact&&v>maxSpeed&&!input.brake&&forward>=0){
   // Al volver al pueblo se puede frenar más fuerte con el freno manual.
   car.speed=max(maxSpeed,v-(approachBrake+.5)*step)
  }else if(input.brake||!forward||v*forward<0){
   const decel=input.brake||forward?12*(bike?bike.braking:1):compact?5:2.4
   car.speed=v<0?min(0,v+decel*step):max(0,v-decel*step)
  }else{
   const accel=car.mini?3.6:forward<=0?3.5:bike?3.8*bike.accel-.13*v:car.cupra?7.8-.102*v:5.2-.12*v
   const limit=(maxSpeed-(compact?2.7*abs(car.steer):0))*power
   car.speed=v>limit?max(limit,v-(compact?6:3)*step):clamp(v+accel*forward*step*power,car.vespino?-1.7:compact?-2.8:-5,limit)
  }
  const travel=(v+car.speed)*.5*step
  const turn=compact?(input.brake||!right?0:step*car.steer*(car.mini?2.7:3.4)*Math.sign(forward||v||1))
   :travel*Math.tan(car.steer)/(2*(car.vespino?bikeAxle:axle))
  if(!travel&&!turn)continue
  // Only a failed sweep counts. An unsuccessful steering attempt followed
  // by a valid straight movement is not a second collision.
  let obstacle=move(car,travel,turn,cars,actors,impact,duel,homes,homePlot)
  if(!obstacle)continue
  if(turn&&travel&&(obstacle===true||obstacle.car)){
   obstacle=move(car,travel,0,cars,actors,impact,duel,homes,homePlot)
   if(!obstacle)continue
  }
  const damage=obstacle===true||obstacle.car?crashDamage(car.speed,car):0
  const otherDamage=obstacle.car?crashDamage(car.speed,obstacle):0
  car.speed=0
  // El Cupra conserva la carrocería, pero el vehículo al que embiste sí puede romperse.
  if(damage||otherDamage)return obstacle.car?{damage,other:obstacle,otherDamage}:{damage,other:null}
  break
 }
}
