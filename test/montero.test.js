import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {createMontero,huntHouse,monteroId,monteroPark,monteroReturnMs} from '../shared/montero.js'
import {crashDamage,damageCar} from '../shared/carDamage.js'
import {bikeParks} from '../shared/bikeParks.js'
import {sitePoint,streetPoint,ux,uz} from '../shared/hunterHouse.js'

const bundle={exports:{}}
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export * from './shared/driving.js'
  export {installObstacles,canMove,rayLimit} from './shared/physics.js'
  export {ground} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
new Function('module',outputFiles[0].text)(bundle)
const {createCars,drive,carBlocks,exitPoint,nearCar,missionVehicle,restoreCars,recoverySpace,
 recoverMissionVehicle,installObstacles,canMove,ground,rayLimit}=bundle.exports
installObstacles()

test('La escalera del Cazador queda tras la cancela y el portal sigue a pie de calle',()=>{
 for(const [solo,team] of [[true,null],[false,null],[false,'red']]){
  const walk=(u,v)=>{
   const [x,z]=streetPoint(u,v)
   return canMove({x,z,team},x,z,solo)
  }
  assert.ok(walk(-.13,2.9))
  assert.ok(!walk(-.13,2.4)&&!walk(-.13,1.7))
  for(let v=.55;v<=4;v+=.1)assert.ok(walk(4.49,v))
 }
 const [x,z]=streetPoint(4.49,1.81)
 assert.ok(Math.hypot(x-huntHouse.x,z-huntHouse.z)<.03)
 // Las balas encuentran el mirador curvo, sin cruzar la planta alta.
 const hit=rayLimit(...sitePoint(-1.54,4.3,4),uz,0,-ux,6)
 assert.ok(Math.abs(hit-2.46)<.01)
})

test('La puerta de Huertas queda libre y el Montero sale en dirección al cementerio',()=>{
 const c=createMontero(),{x,y,z,yaw}=huntHouse
 const cars=[...createCars(),c,...bikeParks[0].spaces.map((p,i)=>({...p,car:true,id:'moto'+i,vespino:'red'}))]
 assert.equal(c.id,monteroId)
 assert.equal(missionVehicle(c),undefined)
 assert.ok([...createCars(true),...createCars()].every(car=>!car.montero))
 assert.ok(Math.abs(ground(x,z)-y)<.01)
 assert.ok(Math.abs(ground(c.x,c.z)-c.y)<.01)
 for(let d=-1;d<=4;d+=.1){
  const u=x+d*Math.sin(yaw),v=z+d*Math.cos(yaw)
  assert.ok(canMove({x,z},u,v)&&!carBlocks(cars,u,v))
 }
 // Desde el halo se alcanza la fachada sin topar con la tapia del patio.
 const hit=rayLimit(x,y+1,z,-Math.sin(yaw),0,-Math.cos(yaw),5)
 assert.ok(hit>1.5&&hit<2.1)
 assert.ok(recoverySpace(c,cars,[]))
 for(let i=0;i<60;i++)drive(c,{forward:1},.05,cars)
 assert.ok(c.z<monteroPark.z-14&&c.x>monteroPark.x+10)
})

test('El permiso temporal y el desbloqueo respetan la reserva del Cazador',()=>{
 const c=createMontero(),cars=[c],p={id:'a',...exitPoint(c,cars,[])}
 assert.equal(nearCar(cars,p),null)
 assert.equal(nearCar(cars,{...p,huntUnlocked:true}),c)
 assert.equal(nearCar(cars,{...p,huntUnlocked:true,team:'red'}),null)
 assert.equal(recoverMissionVehicle(c,cars),false)
 c.huntOwner=p.id
 assert.equal(nearCar(cars,p),null)
 assert.equal(nearCar(cars,{...p,huntPermit:true}),c)
 assert.equal(nearCar(cars,{...p,huntUnlocked:true,id:'b'}),null)
 assert.equal(nearCar(cars,{...p,huntPermit:true,id:'b'}),null)
 assert.ok(recoverMissionVehicle(c,cars))
})

test('Los choques y los disparos no rompen el Montero',()=>{
 const c=createMontero()
 assert.equal(crashDamage(37,c),0)
 assert.equal(damageCar(c,20000),false)
 assert.equal(c.integrity,100)
 assert.equal(c.destroyed,false)
})

test('A los treinta minutos vuelve con la carga, sin desplazar a nadie ni alterar las otras plazas',()=>{
 const c=createMontero(),cars=[c,...createCars()],returned=[]
 const [other]=createCars()
 const tick=(now,players=[])=>restoreCars(cars,players,.05,v=>returned.push(v.id),now)
 assert.equal(monteroReturnMs,1800000)
 c.x=4000;c.z=-4020;c.y=0;c.returnAt=monteroReturnMs
 c.cargo={id:1};c.extraCargo=[{id:2},{id:3}]
 cars[1].x=-91;cars[1].z=-748;cars[1].returnAt=120000
 tick(monteroReturnMs-1)
 assert.equal(c.x,4000)
 assert.equal(cars[1].x,other.x)
 c.driver='a'
 tick(monteroReturnMs)
 c.driver=null;c.huntOwner='a'
 tick(monteroReturnMs)
 delete c.huntOwner
 tick(monteroReturnMs,[{...monteroPark,id:'b'}])
 assert.equal(c.x,4000)
 tick(monteroReturnMs+1000)
 assert.deepEqual(returned,[other.id,monteroId])
 assert.equal(c.x,monteroPark.x)
 assert.equal(c.z,monteroPark.z)
 assert.equal(c.returnAt,undefined)
 assert.deepEqual([c.cargo,...c.extraCargo].map(lot=>lot.id),[1,2,3])
})
