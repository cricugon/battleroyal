import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {createCupra,PARK} from '../shared/harina.js'
import {POVEDILLA,JUNCTION,HORCAJO,ALCARAZ} from '../shared/povedilla.js'
import {damageCar,crashDamage} from '../shared/carDamage.js'
import {missionStation} from '../carSound.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Scene,PerspectiveCamera} from 'three'
  export {actorsReady} from './models.js'
  export {createCarView} from './carView.js'
  export {onlineCars} from './online/cars.js'
  export {roads,ground} from './world.js'
  export {way,routeMetres} from './harinaRoute.js'
  export {installObstacles} from './shared/physics.js'
  export {turnCupra,recoverVehicle} from './shared/missionRecovery.js'
  export {traceShot} from './shared/ballistics.js'
  export * from './shared/driving.js'
 `},bundle:true,format:'cjs',loader:{'.glb':'dataurl'},write:false
})
const bundle={exports:{}}
new Function('module','self','globalThis','createImageBitmap','ProgressEvent','Path2D',outputFiles[0].text)(
 bundle,globalThis,{location:{search:'?graficos=economico'}},async()=>({width:1,height:1}),
 class {},class {moveTo(){} lineTo(){} closePath(){}})
const {Scene,PerspectiveCamera,actorsReady,createCarView,onlineCars,roads,ground,way,installObstacles,
 turnCupra,recoverVehicle,traceShot,createCars,drive,nearCar,exitPoint,carInBounds,restoreCars}=bundle.exports
installObstacles()
const {sin,hypot,atan2,atan,max,min,sqrt}=Math
const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])

// Conducir con los mismos ejes que teclado, mando y pantalla táctil. Apuntar
// unos metros por delante y frenar al acercarse a los dos cruces cerrados.
function follow(car,path,dt){
 const cars=[car,...createCars()],samples=[path[0]]
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[a,b]=path[i],n=Math.ceil(hypot(a-x,b-z))
  for(let u=1;u<=n;u++)samples.push([x+(a-x)*u/n,z+(b-z)*u/n])
 }
 let peak=0,j=1
 for(let t=0;t<180;t+=dt){
  const p=[car.x,car.z],v=car.speed
  if(distance(p,path.at(-1))<9){
   assert.equal(peak,200/3.6)
   return
  }
  while(j<samples.length-1&&distance(samples[j+1],p)<distance(samples[j],p))j++
  const [x,z]=samples[min(j+Math.round(3+.4*v),samples.length-1)]
  const curvature=2*sin(atan2(x-car.x,z-car.z)-car.yaw)/hypot(x-car.x,z-car.z)
  const right=-atan(curvature*2*1.218)*(1+(v/10)**2)/.59
  const fork=hypot(car.x-JUNCTION.x,car.z-JUNCTION.z)
  const town=distance(p,roads[43].pts.at(-1))
  const brake=v>min(sqrt(25+16*fork),sqrt(12+15*max(0,town-12)))
  drive(car,{forward:1,right,brake},dt,cars)
  assert.ok(car.speed>0,'Obstáculo en '+p)
  peak=max(peak,car.speed)
 }
 assert.fail('No se llegó al destino en tres minutos')
}

test('Cupra · los metros del radar siguen la carretera y cambian de destino en el control',()=>{
 const {routeMetres}=bundle.exports
 assert.ok(routeMetres(HORCAJO,'outbound')>2600)
 assert.equal(routeMetres(POVEDILLA,'outbound'),0)
 assert.ok(routeMetres(POVEDILLA,'return')>1500)
 assert.equal(routeMetres(ALCARAZ,'return'),0)
 assert.equal(routeMetres(PARK,'home'),0)
})

test('Cupra · de la iglesia a Povedilla y vuelta en menos de tres minutos por tramo, hasta 200 km/h',()=>{
 const car=createCupra('cupra-1')
 const path=way.slice()
 const cupra={tracks:[]}
 assert.equal(missionStation(car,{pickup:{},cupra}),cupra)
 follow(car,path,1/60)
 car.fill=1
 car.speed=car.steer=0
 turnCupra(car,[car],[])
 assert.equal(car.yaw,POVEDILLA.yaw)
 follow(car,path.reverse(),.05)
 assert.equal(car.integrity,100)
 assert.equal(car.fill,1)
 assert.equal(car.speed,60/3.6)
})

test('Cupra · ni choques ni disparos rompen el coche, el conductor y los demás coches siguen expuestos',()=>{
 const car={...createCupra('cupra-2'),x:-910,z:1990,yaw:Math.PI/2,speed:200/3.6}
 car.y=ground(car.x,car.z)
 const other={...createCars()[0],x:car.x+10,z:car.z,y:car.y,yaw:car.yaw}
 const crash=drive(car,{forward:1},.25,[car,other])
 assert.equal(crash.other,other)
 assert.equal(crash.otherDamage,300)
 assert.equal(crash.damage,0)
 assert.equal(car.speed,0)
 assert.equal(crashDamage(200/3.6,car),0)
 assert.equal(damageCar(car,100000),false)
 assert.equal(car.integrity,100)
 assert.equal(car.destroyed,false)
 car.yaw=0
 const driver={...car,id:'Pablo',vehicle:car,car:false}
 const shoot=h=>traceShot({x:car.x+4,y:car.y+h,z:car.z-.26},{x:-1,y:0,z:0},12,[driver],[car])
 assert.equal(shoot(.48).target,car)
 assert.equal(shoot(1.18).target,driver)
})

test('Cupra · el corredor requiere un encargo activo al conducir, bajar y desatascar con las bolsas',()=>{
 const car={...createCupra('cupra-3',true),...POVEDILLA,x:POVEDILLA.x+6,owner:'Alba'}
 const {x,z}=car
 assert.ok(carInBounds(car,x,z,false))
 assert.ok(!carInBounds(car,x,z,true))
 assert.ok(!carInBounds({...car,harinaRoute:false},x,z,false))
 assert.ok(!carInBounds(createCars()[0],x,z,false))
 const door=exitPoint(car,[car])
 assert.ok(door)
 assert.equal(nearCar([car],{...door,id:'Alba',harinaRoute:true}),car)
 assert.equal(nearCar([car],{...door,id:'Pablo'}),null)
 const m={kind:'harina',phase:'return',carId:car.id}
 assert.equal(recoverVehicle(m,car,1000,[car],[]),undefined)
 assert.ok(hypot(car.x-x,car.z-z)>=1.9)
 assert.equal(car.fill,1)
 assert.equal(car.recoveredAt,1000)
 car.returnAt=1
 restoreCars([car],[],.05,()=>assert.fail('El Cupra no es un coche permanente'),5000)
})

test('Cupra · reserva, portón, equipaje, cámara y permiso compartidos sin dejar el modelo al retirarlo',async()=>{
 await actorsReady()
 const fleet=onlineCars(),car=createCupra('cupra-4')
 const scene=new Scene(),cam=new PerspectiveCamera(65,1.6,.065,2500),view=createCarView(scene,ground)
 fleet.reset([])
 fleet.park({...car,owner:'Alba'})
 fleet.sync([])
 const live=fleet.cars[0]
 const draw=()=>view.update(fleet.cars,live,1/60,live.id)
 draw()
 const body=view.agents[0].group,{bags,open}=body.userData
 assert.equal(bags.length,2)
 assert.ok(bags.every(b=>!b.visible))
 assert.equal(live.radioStartedAt,undefined)
 const passenger={...car,...POVEDILLA,id:'Alba',owner:'Alba',vehicle:car.id,fill:1,cinematic:true,radioStartedAt:37000}
 fleet.sync([passenger])
 draw()
 assert.equal(live.radioStartedAt,37000)
 assert.ok(bags.every(b=>b.visible))
 assert.equal(live.owner,'Alba')
 assert.ok(live.cinematic&&live.harinaRoute)
 open(1)
 bags[0].userData.open(1)
 assert.ok(body.getObjectByName('Portón y alerón').rotation.x>1)
 assert.ok(bags[0].children[0].rotation.x>1)
 assert.equal(bags[1].children[0].rotation.x,0)
 view.camera(cam,live,.05)
 assert.ok(hypot(cam.position.x-live.x,cam.position.z-live.z)>4)
 const before=fleet.parked
 fleet.park({...car,owner:null,harinaRoute:false,radioStartedAt:37000})
 fleet.sync([])
 draw()
 assert.ok(!live.harinaRoute&&!live.cinematic)
 assert.equal(live.radioStartedAt,37000)
 fleet.sync([],null,before,true)
 assert.equal(live.radioStartedAt,undefined)
 fleet.sync([])
 assert.equal(live.radioStartedAt,37000)
 assert.equal(live.owner,null)
 assert.ok(bags.every(b=>!b.visible))
 fleet.park({id:car.id,removed:true})
 fleet.sync([])
 draw()
 assert.ok(!body.parent)
 assert.equal(view.agents.length,0)
})
