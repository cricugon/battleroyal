import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {createMini,LOAD,LIMIT_MS,atLoad,atDrop} from '../shared/forage.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export * from './shared/driving.js'
  export {installObstacles} from './shared/physics.js'
  export {ground,roads} from './world.js'
  export {traceShot} from './shared/ballistics.js'
  export {onlineCars} from './online/cars.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {createCars,drive,exitPoint,nearCar,carBlocks,installObstacles,roads,ground,traceShot,onlineCars}=bundle.exports
installObstacles()

test('La hora de la radio de la mini sigue al conductor y al aparcamiento incluso al retroceder en una repetición',()=>{
 const fleet=onlineCars(),mini=createMini('mini1')
 const initial=[mini]
 fleet.reset(initial)
 const car=fleet.cars[0]
 fleet.sync([{...mini,id:'a',vehicle:mini.id,radioStartedAt:12000}])
 assert.equal(car.radioStartedAt,12000)
 fleet.park({...mini,radioStartedAt:12000})
 fleet.sync([])
 assert.equal(car.driver,null)
 assert.equal(car.radioStartedAt,12000)
 fleet.sync([],null,initial,true)
 assert.equal(car.radioStartedAt,undefined)
 fleet.sync([])
 assert.equal(car.radioStartedAt,12000)
 fleet.reset(initial)
 assert.equal(car.radioStartedAt,undefined)
})

test('El conductor y los demás ven una recolocación de dos metros sin interpolar el salto',()=>{
 for(const local of [true,false]){
  const fleet=onlineCars(),mini=createMini('mini1')
  fleet.reset([mini])
  const driver={...mini,id:'a',vehicle:mini.id,yaw:0,speed:.5,steer:.3,fill:1}
  const sync=p=>fleet.sync([p],local?p:null)
  sync(driver)
  const car=fleet.cars[0]
  const moved={...driver,z:driver.z+2,yaw:1,speed:0,steer:0,recoveredAt:9000}
  sync(moved)
  assert.deepEqual([car.z,car.yaw,car.speed,car.steer,car.fill,car.recoveredAt],[moved.z,1+Math.PI,0,0,1,9000])
  sync({...moved,z:moved.z+.2})
  assert.equal(car.z,moved.z,'El siguiente movimiento normal vuelve a interpolarse')
 }
})

test('La mini se reserva hasta que el dueño monta y la carga se conserva al aparcar y en las repeticiones',()=>{
 const fleet=onlineCars(),mini={...createMini('mini1'),owner:'a'}
 fleet.reset(createCars())
 fleet.park(mini)
 fleet.sync([])
 const car=fleet.cars.at(-1),door=exitPoint(car,fleet.cars)
 assert.ok(door&&!carBlocks(fleet.cars,door.x,door.z))
 assert.equal(nearCar(fleet.cars,{...door,id:'b'}),null)
 assert.equal(nearCar(fleet.cars,{...door,id:'a'}),car)
 fleet.sync([{...mini,id:'a',vehicle:mini.id,yaw:mini.yaw-Math.PI,fill:1}])
 assert.equal(car.driver,'a')
 assert.equal(car.owner,null)
 assert.equal(car.fill,1)
 fleet.park({...mini,fill:1,owner:null})
 fleet.sync([])
 assert.equal(nearCar(fleet.cars,{...door,id:'b'}),car)
 assert.equal(car.fill,1)
 const replay=fleet.parked
 fleet.park({id:mini.id,removed:true})
 fleet.sync([])
 assert.ok(!fleet.cars.some(c=>c.mini))
 fleet.sync([],null,replay,true)
 assert.equal(fleet.cars.at(-1).fill,1)
})

test('El techo y la carga de la pala protegen del fuego, los laterales abiertos dejan al conductor expuesto',()=>{
 const car={...createMini('mini1'),yaw:0},driver={x:car.x,z:car.z,vehicle:car}
 function hit(x,y,z,dx,dy,dz){
  return traceShot({x:car.x+x,y:car.y+y,z:car.z+z},{x:dx,y:dy,z:dz},10,[driver],[car])
 }
 assert.equal(hit(0,5,-.44,0,-1,0).target,car)
 assert.equal(hit(-5,1.84,-.44,1,0,0).target,driver)
 assert.equal(hit(0,1.36,5,0,0,-1).target,driver)
 car.fill=1
 assert.equal(hit(0,1.36,5,0,0,-1).target,car)
})

test('La mini pivota sin avanzar, frena y limita la velocidad con la pala cargada',()=>{
 const car=createMini('mini1'),cars=[...createCars(),car],{x,z,yaw}=car
 for(let i=0;i<20;i++)drive(car,{right:1},.05,cars)
 assert.deepEqual([car.x,car.z],[x,z])
 assert.ok(Math.cos(car.yaw-yaw)<.3)
 for(const fill of [0,1]){
  Object.assign(car,createMini('mini1'),{fill})
  for(let i=0;i<45;i++)drive(car,{forward:1},.05,cars)
  assert.equal(Math.round(car.speed*3.6),fill?24:27)
  for(let i=0;i<15;i++)drive(car,{brake:true},.05,cars)
  assert.equal(car.speed,0)
 }
})

// Conducción continua con los controles normales, los obstáculos del
// pueblo y los doce coches aparcados. Ningún ajuste de pose entre puntos.
function follow(car,destinations){
 const cars=[...createCars(),car],points=[]
 let x=car.x,z=car.z
 for(const [u,v] of destinations){
  const n=Math.ceil(Math.hypot(u-x,v-z))
  for(let i=1;i<=n;i++)points.push([x+(u-x)*i/n,z+(v-z)*i/n])
  x=u;z=v
 }
 const dist=([a,b])=>Math.hypot(a-car.x,b-car.z)
 let i=0,steps=0
 while(dist(points.at(-1))>1.3&&steps++<6000){
  while(i+1<points.length&&dist(points[i])<3.8)i++
  const [a,b]=points[i],angle=Math.atan2(a-car.x,b-car.z)-car.yaw
  const right=-2.3*Math.atan2(Math.sin(angle),Math.cos(angle))
  const forward=Math.abs(right)<1.9&&car.speed<4.7?1:0
  drive(car,{right,forward},.05,cars)
  if(forward)assert.ok(car.speed>0,'Paso bloqueado en '+[car.x,car.z]+' hacia '+[a,b])
 }
 assert.ok(dist(points.at(-1))<=1.3,'Sin llegar a '+points.at(-1)+' desde '+[car.x,car.z])
 for(let i=0;i<10;i++)drive(car,{brake:true},.05,cars)
 return (steps+10)*50
}

const route=i=>roads[i].pts
const upper=[...route(37).slice().reverse(),...route(68).slice(10),...route(4).slice(1,3)]
for(const fill of [0,1])test('Camino de las cuadras de '+(fill?'Mayor a Bolea con cuatro alpacas':'Bolea a Mayor con la mini vacía'),()=>{
 const path=fill?upper.slice().reverse():upper
 const [[x,z],[u,v]]=path
 const car={...createMini('mini1'),x,z,y:ground(x,z),yaw:Math.atan2(u-x,v-z),fill}
 follow(car,path.slice(1))
})

test('Ruta completa desde el Calvario hasta la N-322 y de vuelta a la puerta de las cuadras',()=>{
 const car=createMini('mini1')
 const routeToEra=[...route(4).slice(2),...route(66).slice(2,-1).reverse(),...route(43),route(29)[9]]
 const ida=follow(car,[[132,-696],[124,-703],...routeToEra,[LOAD.x,LOAD.z]])
 assert.ok(atLoad(car))
 car.fill=1
 const vuelta=follow(car,[...routeToEra.reverse(),...route(4).slice(0,2).reverse(),...route(68).slice(9,-1).reverse(),route(37)[1],[60.4,-607.3]])
 assert.ok(atDrop(car))
 assert.ok(ida+vuelta<LIMIT_MS)
})
