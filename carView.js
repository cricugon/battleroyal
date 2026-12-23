import {trafficView} from './traffic.js'
import {blocked} from './world.js'
import {inBounds} from './shared/perimeter.js'
import {carEffects} from './carEffects.js'
import {makeMower} from './mowerModel.js'

const {abs,atan2,cos,exp,max,min,PI,sin}=Math
const damp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))

// Sweep a small disc from the vehicle to the desired camera position. Its
// diameter exceeds the sampling interval, even at a thin fence. Refine the
// first contact so the view doesn't advance in steps when backing up.
function clearance(x,z,u,v,length){
 const clear=d=>inBounds(x-u*d,z-v*d,.24)&&!blocked(x-u*d,z-v*d,.24)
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

export function createCarView(scene,ground,driverModel){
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
 }
 function reset(){
  following=null
  time=0
  effects.reset()
  for(const a of agents)hide(a)
 }
 function update(cars,p,dt,ownId,traffic,cinematic=false){
  if(ownId!==following)following=null
  time+=dt
  frame++
  for(const car of cars){
   let a=byId.get(car.id)
   if(!a){
    a=create(true,car.seed,car.id,car.mower?makeMower():undefined)
    a.mower=!!car.mower
    a.fall=a.run=0
    a.motion.driverModel=driverModel
    byId.set(car.id,a)
    agents.push(a)
    hide(a)
   }
   a.frame=frame
   // Una máquina abandonada puede quedar justo entre la cámara y el
   // alguacil al reiniciar. Sólo se oculta en el plano del participante.
   if(cinematic){hide(a);continue}
   const dx=car.x-a.x,dz=car.z-a.z
   // Project displacement onto the chassis. Lateral network corrections
   // don't spin the tyres, and reversing naturally turns them backwards.
   if(dx*dx+dz*dz>36)a.placed=true
   if(!a.placed){
    const travel=dx*sin(car.yaw)+dz*cos(car.yaw)
    // The mower has different radii on the front and rear axles.
    a.phase=a.mower?a.phase+travel/.275:(a.phase+travel/.31)%(2*PI)
   }
   a.x=car.x;a.y=car.y;a.z=car.z;a.yaw=car.yaw
   a.speed=car.speed;a.steer=car.steer
   a.motion.driver=car.destroyed?null:car.driver??null
   if(a.mower)a.motion.fill=car.fill
   pose(a,p,dt,time)
   effects.apply(a,car,dt)
  }
  if(traffic)for(const a of traffic)if(a.car)effects.apply(a,a,dt)
  effects.draw(p,dt)
  for(let i=agents.length-1;i>=0;i--){
   const a=agents[i]
   if(a.frame===frame)continue
   hide(a)
   if(!a.mower)continue
   // Dynamic ids are never recycled. Release the seated avatar and the
   // wreck paint reference without resetting the town's permanent cars.
   effects.apply(a,{integrity:100},0)
   a.group.userData.dispose()
   scene.remove(a.group,a.shadow)
   byId.delete(a.id)
   agents.splice(i,1)
  }
 }

 // Return the same world pose for preview.render with an eye offset of 0,
 // keeping reflections, culling, rain and shadows on the actual camera.
 function camera(cam,car,dt){
  const {x,z,yaw,speed}=car,body=byId.get(car.id)?.group
  const snap=following!==car.id||dt>.35
  following=car.id
  const delta=yaw-heading
  heading=snap?yaw:heading+atan2(sin(delta),cos(delta))*(1-exp(-9*dt))
  const u=sin(heading),v=cos(heading)
  // Lift the view in reverse to show the lane behind the bumper without
  // flipping the controls. Leave more space on narrow portrait screens.
  const backing=min(1,max(0,-speed*.8))
  reverse=snap?backing:damp(reverse,backing,5,dt)
  const portrait=max(0,.9/max(.45,cam.aspect)-1)
  const distance=car.mower?4.7+reverse+portrait:6.1+min(.9,abs(speed)*.05)+1.45*reverse+1.3*portrait
  // Test the actual (smoothed) endpoint, including when a corner grazes
  // the camera while the boom is extending away from the car.
  reach=clearance(x,z,u,v,snap?distance:damp(reach,distance,5,dt))
  view.x=x-u*reach
  view.z=z-v*reach
  const y=body?.visible?body.position.y:ground(x,z)
  const slope=body?.visible?sin(body.rotation.x):0
  const height=car.mower?5.4+reverse+.8*portrait:2.98+1.64*reverse+max(-.65,min(.86,slope*reach*.7))
  lift=snap?height:damp(lift,height,7,dt)
  view.y=max(y+lift,ground(view.x,view.z)+1.7)
  view.yaw=heading+PI
  const room=min(1,max(0,(reach-3)*.4))
  const ahead=car.mower?1.4-2*reverse*room:1.28-2.85*reverse*room
  const target=car.mower?.46:1.11+.42*room*(1-reverse)
  view.pitch=-atan2(view.y-y-target,reach+ahead)
  cam.position.set(view.x,view.y,view.z)
  cam.rotation.set(view.pitch,view.yaw,0,'YXZ')
  return view
 }
 return {update,camera,reset,agents,explode:effects.explode}
}
