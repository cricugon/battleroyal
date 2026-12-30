import {trafficView} from './traffic.js'
import {blocked} from './world.js'
import {inBounds} from './shared/perimeter.js'
import {inCubillo} from './shared/cubillo.js'
import {inVega} from './shared/vega.js'
import {inNava} from './shared/nava.js'
import {carEffects} from './carEffects.js'
import {makeMower} from './mowerModel.js'
import {makeMini} from './miniModel.js'
import {createPickup} from './fiestaVehicles.js'
import {createAxel,seatAxel} from './crayfishModels.js'
import {createCupra} from './cupraModel.js'
import {makeCar} from './vehicles.js'
import {ribera,riberaGranate,investorPassenger,createSphinxRibera} from './riberaModel.js'
import {createMonteroModel,monteroWheelRadius} from './monteroModel.js'
import {createWoodTruck} from './woodTruckModel.js'
import {tractorModel} from './julesMachinery.js'
import {fieldRig} from './julesField.js'
import {monteroId} from './shared/montero.js'
import {createHunter,seatHunter} from './hunter.js'
import {makeVespino,wheelRadius} from './vespinoModel.js'
import {makeWildlife} from './vegaWildlife.js'
import {missionVehicle} from './shared/driving.js'
import {sheep,seatSheep} from './corderoAnimals.js'
import {skillet,seatPan} from './corderoMeal.js'

const {abs,atan2,cos,exp,max,min,PI,sin}=Math
const damp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))
const axel={create:createAxel,pose:seatAxel}

function specialModel(car){
 if(car.tractor)return car.farmModel?fieldRig(null,car.farmTool,car.farmModel):tractorModel()
 if(car.woodTruck)return createWoodTruck()
 if(car.montero)return createMonteroModel()
 if(car.vespino)return makeVespino(car.vespino,car.bikeParts)
 if(car.mower)return makeMower()
 if(car.mini)return makeMini()
 if(car.pickup)return createPickup()
 if(car.cupra)return createCupra()
 if(car.sphinx)return createSphinxRibera()
 if(car.investor)return makeCar(car.seed,riberaGranate)
 if(car.crayfish)return makeCar(car.seed,ribera)
}

// Sweep a small disc from the vehicle to the desired camera position. Its
// diameter exceeds the sampling interval, even at a thin fence. Refine the
// first contact so the view doesn't advance in steps when backing up.
function clearance(x,z,u,v,length,duel,harinaRoute){
 // En la Vega el terreno bajo la cámara determina su altura. Acortar
 // el brazo en el borde del camino la metería en el coche al subir.
 if(inVega(x,z)||inNava(x,z))return length
 const clear=d=>(inCubillo(x,z)||inBounds(x-u*d,z-v*d,.24,duel,harinaRoute))&&!blocked(x-u*d,z-v*d,.24)
 let safe=0
 while(safe<length){
  let end=min(safe+.3,length)
  if(!clear(end)){
   for(let i=0;i<7;i++){
    const mid=(end+safe)*.5
    if(clear(mid))safe=mid
    else end=mid
   }
   break
  }
  safe=end
 }
 return safe
}

export function createCarView(scene,ground,driverModel,duel=false){
 const {create,pose}=trafficView(scene,ground)
 const effects=carEffects(scene,ground)
 const agents=[],byId=new Map(),view={}
 let time=0,frame=0,following,heading,reach,reverse,lift
 function hide(a){
  a.group.visible=a.shadow.visible=false
  a.placed=true
  a.x=a.z=Infinity
  a.smokeTime=null
  a.phase=0
  if(a.mini)a.motion.trackTurn=0
 }
 function reset(){
  following=null
  time=0
  effects.reset()
  for(const a of agents){
   if(a.montero||a.woodTruck)a.group.userData.dispose()
   hide(a)
  }
 }
 function shot(event){byId.get(event.vehicle)?.group.userData.shot?.(event.id)}
 function update(cars,p,dt,ownId,traffic,cinematic=false,loadingId){
  if(cinematic||ownId!==following)following=null
  time+=dt
  frame++
  for(const car of cars){
   let a=byId.get(car.id)
   if(!a){
    a=create(true,car.seed,car.id,specialModel(car))
    a.vespino=car.vespino
    a.bikeParts=car.bikeParts
    a.montero=!!car.montero
    a.woodTruck=!!car.woodTruck
    a.tractor=!!car.tractor
    a.mower=!!car.mower
    a.mini=!!car.mini
    a.pickup=!!car.pickup
    a.cupra=!!car.cupra
    a.crayfish=!!car.crayfish
    a.investor=!!car.investor
    a.fall=a.run=0
    a.motion.driverModel=driverModel
    byId.set(car.id,a)
    agents.push(a)
    hide(a)
   }
   if(a.vespino&&(a.vespino!==car.vespino||a.bikeParts!==car.bikeParts)){
    a.vespino=car.vespino
    a.bikeParts=car.bikeParts
    a.group.userData.paint(car.vespino,car.bikeParts)
   }
   if(a.vespino&&a.cargoId!==car.cargo?.id){
    a.cargo?.removeFromParent()
    a.cargoId=car.cargo?.id
    a.cargo=car.cargo&&makeWildlife(car.cargo)
    if(a.cargo){
     a.group.children[0].add(a.cargo)
     a.cargo.userData.pose(time,car.cargo,'bike')
    }
   }
   a.frame=frame
   // Una máquina abandonada puede quedar justo entre la cámara y el
   // alguacil al reiniciar. Sólo se oculta en el plano del participante.
   if(cinematic){hide(a);continue}
   const dx=car.x-a.x,dz=car.z-a.z
   if(a.recoveredAt!==car.recoveredAt){
    a.recoveredAt=car.recoveredAt
    a.placed=true
    if(ownId===car.id)following=null
   }
   // Project displacement onto the chassis. Lateral network corrections
   // don't spin the tyres, and reversing naturally turns them backwards.
   if(dx*dx+dz*dz>36)a.placed=true
   if(!a.placed){
    const travel=dx*sin(car.yaw)+dz*cos(car.yaw)
    if(a.mini){
     // Distancia real de cada oruga, incluso al girar sin avanzar.
     a.phase+=travel
     const angle=car.yaw-a.yaw
     a.motion.trackTurn+=atan2(sin(angle),cos(angle))
    }else a.phase=car.tractor?a.phase+travel/.76:a.mower?a.phase+travel/.275:(a.phase+travel/(a.vespino?wheelRadius:car.montero||car.woodTruck?monteroWheelRadius:a.pickup?.354:.31))%(2*PI)
   }
   a.x=car.x;a.y=car.y;a.z=car.z;a.yaw=car.yaw
   a.speed=car.speed;a.steer=car.steer
   a.motion.driver=car.destroyed?null:car.driver??null
   if(car.crayfish)a.motion.passenger=car.nico?axel:null
   if(car.tractor){
    a.motion.jules=!car.farmModel&&car.owner!=null&&car.driver!=null
    a.motion.tool=car.farmTool
    a.motion.working=!!car.farmTool&&a.motion.driver!=null&&abs(car.speed)>=.12
   }
   if(car.investor)a.motion.passenger=car.sphinx||car.owner===null?null:investorPassenger
   if(car.sphinx&&a.group.userData.loaded){
    a.group.userData.loaded(!!car.sphinxLoaded)
    a.group.userData.hatch(car.sphinxLoaded?1:0)
   }
   if(car.montero){
    // Durante el tutorial el Cazador ocupa el asiento. En primera persona
    // solo se ve el arma propia, sin una segunda cabeza delante de la cámara.
    const local=p.copilot&&p.vehicle===car.id
    a.motion.copilot=car.huntOwner==null?car.copilot:null
    a.motion.rider=!local&&a.motion.copilot!=null&&car.rider?.id===car.copilot?car.rider:null
   }
   if(a.pickup||a.cupra)a.motion.cinematic=!!car.cinematic
   if(missionVehicle(a))a.motion.fill=car.destroyed||car.cordero?0:car.fill
   if(car.cordero){
    // Durante el gesto de carga el objeto aún está pasando de las manos a la caja.
    const fill=car.destroyed||car.id===loadingId?0:car.fill
    if(fill===1&&!a.sheep)a.group.children[0].add(a.sheep=sheep())
    if(fill===2&&!a.pan)a.group.children[0].add(a.pan=skillet())
    if(a.sheep)a.sheep.visible=fill===1
    if(a.pan)a.pan.visible=fill===2
    if(fill===1)seatSheep(a.sheep,time)
    if(fill===2)seatPan(a.pan,time)
   }
   pose(a,p,dt,time)
   if(car.woodTruck)a.group.userData.tow(car,ground,a.shadow,a.motion)
   if(car.farmModel){
    const {spray}=a.group.userData
    spray.visible=a.group.visible&&a.motion.working&&a.motion.distance<58
    if(spray.visible)spray.userData.pose(time)
   }
   if(car.tractor&&car.id===p.hiddenTractor)a.group.visible=false
   if(car.montero){
    const riding=car.huntOwner!=null&&car.passenger!==false&&a.group.visible&&a.motion.distance<68
    if(riding&&!a.hunter){
     a.hunter=createHunter()
     a.hunter.position.set(-.405,.652,.15)
     a.group.children[0].add(a.hunter)
    }
    if(a.hunter)a.hunter.visible=riding
    if(riding)seatHunter(a.hunter,time)
   }
   effects.apply(a,car,dt)
  }
  if(traffic)for(const a of traffic)if(a.car)effects.apply(a,a,dt)
  effects.draw(p,dt)
  for(let i=agents.length-1;i>=0;i--){
   const a=agents[i]
   if(a.frame===frame)continue
   hide(a)
   if(!a.vespino&&!a.woodTruck&&!missionVehicle(a)&&!(a.montero&&a.id!==monteroId))continue
   // Dynamic ids are never recycled. Release the seated avatar and the
   // wreck paint reference without resetting the town's permanent cars.
   effects.apply(a,{integrity:100},0)
   a.sheep?.userData.dispose?.()
   a.pan?.userData.dispose()
   a.hunter?.userData.dispose()
   a.group.userData.removeTrailer?.()
   a.group.userData.dispose?.()
   scene.remove(a.group,a.shadow)
   byId.delete(a.id)
   agents.splice(i,1)
  }
 }

 // Return the same world pose for preview.render with an eye offset of 0,
 // keeping reflections, culling, rain and shadows on the actual camera.
 function camera(cam,car,dt,focus){
  const {x,z,yaw,speed}=car,body=byId.get(car.id)?.group
  const snap=following!==car.id||dt>.35
  following=car.id
  const portrait=max(0,.9/max(.45,cam.aspect)-1)
  // En vertical, abrir el encuadre hacia el carro al girar sin perder
  // el morro del todoterreno ni cambiar el eje de los controles.
  const bend=car.woodTruck?(car.trailerYaw??yaw)-yaw:0
  const direction=bend?yaw+.34*portrait*atan2(sin(bend),cos(bend)):yaw
  const delta=direction-heading
  heading=snap?direction:heading+atan2(sin(delta),cos(delta))*(1-exp(-9*dt))
  const u=sin(heading),v=cos(heading)
  // Mantener la conducción y encuadrar al tirador solo si queda por delante.
  const sight=focus?focus.weight*min(1,max(0,((focus.site.x-x)*u+(focus.site.z-z)*v-1)/7)):0
  // Lift the view in reverse to show the lane behind the bumper without
  // flipping the controls. Leave more space on narrow portrait screens.
  const backing=min(1,max(0,-speed*.8))
  reverse=snap?backing:damp(reverse,backing,5,dt)
  // Desde arriba se ven la franja, el apero y la tierra recién trabajada.
  // La cuba y el esparcidor sobresalen tres metros por detrás. Para segar
  // interesa ver el molinete delantero por encima de la cabina del Vega.
  const trailer=car.farmTool==='feed'||car.farmTool==='spreader'
  const harvest=car.farmTool==='harvest'
  // Con la pala vacía se ve más carretera. Al elevarla, la cámara sube
  // gradualmente para mantener las cuatro alpacas por encima del techo.
  const distance=car.farmModel?(trailer?11.8:harvest?6.9:9.3)+1.4*reverse+2*portrait:
   car.woodTruck?10.7+min(.9,abs(speed)*.05)+1.25*reverse+2*portrait:
   car.vespino?3.9+min(.58,abs(speed)*.043)+reverse+portrait:
   car.mower?4.7+reverse+portrait:car.mini?(car.fill?4.6+1.5*sight:6.1)+reverse+portrait:
   car.tractor||car.pickup||car.montero?6.65+min(.77,abs(speed)*.05)+1.4*reverse+1.4*portrait:
   6.1+min(.9,abs(speed)*.05)+1.45*reverse+1.3*portrait
  // Test the actual (smoothed) endpoint, including when a corner grazes
  // the camera while the boom is extending away from the car.
  reach=clearance(x,z,u,v,snap?distance:damp(reach,distance,5,dt),duel,car.harinaRoute)
  view.x=x-u*reach
  view.z=z-v*reach
  const y=body?.visible?body.position.y:ground(x,z)
  const slope=body?.visible?sin(body.rotation.x):0
  const height=car.farmModel?(trailer?9.8:harvest?11.8:8.6)+1.5*reverse+2*portrait+slope*reach*.7:
   car.woodTruck?5.45+1.7*reverse+portrait+max(-.9,min(1.2,slope*reach*.7)):
   car.vespino?2.36+1.18*reverse+max(-.45,min(.65,slope*reach*.7)):
   car.mower?5.4+reverse+.8*portrait:car.mini?(car.fill?7.3-2.7*sight:5.2)+reverse+portrait:
   car.tractor||car.pickup||car.montero?3.44+(car.fill?.66:0)+1.28*reverse+max(-.65,min(.86,slope*reach*.7)):
   2.98+1.64*reverse+max(-.65,min(.86,slope*reach*.7))
  lift=snap?height:damp(lift,height,7,dt)
  view.y=max(y+lift,ground(view.x,view.z)+1.7)
  view.yaw=heading+PI
  const room=min(1,max(0,(reach-3)*.4))
  const ahead=car.woodTruck?-.7-1.6*reverse*room:car.farmModel?(trailer?-.5:1)-1.5*reverse:car.mower?1.4-2*reverse*room:car.mini?1.75-2.5*reverse*room:1.28-2.85*reverse*room
  const target=car.farmModel?.7:car.vespino?1.06+.21*room*(1-reverse):car.mower?.46:car.mini?.9:1.11+.42*room*(1-reverse)
  view.pitch=-atan2(view.y-y-target,reach+ahead)
  if(sight){
   const dx=focus.site.x-view.x,dz=focus.site.z-view.z
   const angle=atan2(dx*v-dz*u,dx*u+dz*v)
   view.yaw+=sight*max(-.16,min(.16,angle*.45))
   const pitch=atan2(focus.site.y+1.35-view.y,Math.hypot(dx,dz))-.21+.09*portrait
   view.pitch+=sight*max(0,min(.36,pitch-view.pitch))
  }
  cam.position.set(view.x,view.y,view.z)
  cam.rotation.set(view.pitch,view.yaw,0,'YXZ')
  return view
 }
 return {update,camera,reset,shot,agents,explode:effects.explode}
}
