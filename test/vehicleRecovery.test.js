import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {createMini,LOAD} from '../shared/forage.js'
import {createMower,fieldPoint} from '../shared/mowing.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export * from './shared/driving.js'
  export {installObstacles} from './shared/physics.js'
  export {inBounds} from './shared/perimeter.js'
  export {ground,roads,barrier} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {createCars,drive,exitPoint,recoverMissionVehicle,installObstacles,inBounds,ground,roads,barrier}=bundle.exports
installObstacles()

function recover(car,cars,actors=[]){
 const {x,y,z,yaw,speed,steer,...before}=car
 assert.equal(recoverMissionVehicle(car,cars,actors),true)
 const d=Math.hypot(car.x-x,car.z-z)
 assert.ok(d>=1.99&&d<=6.51)
 assert.ok(inBounds(car.x,car.z,car.mini?1.96:1.45))
 assert.deepEqual(car,{...before,x:car.x,y:ground(car.x,car.z),z:car.z,yaw:car.yaw,speed:0,steer:0})
 assert.ok(exitPoint(car,cars,actors))
 const probe={...car}
 for(let i=0;i<4;i++)assert.equal(drive(probe,{forward:1},.2,cars,actors,()=>assert.fail('Atropello')),undefined)
 assert.ok(Math.hypot(probe.x-car.x,probe.z-car.z)>.7)
}

test('El cortacésped atascado junto a una pared se orienta hacia el campo con la carga intacta',()=>{
 const car={...createMower('m'),...fieldPoint(1,2),yaw:0,driver:'p',fill:.76,integrity:42,speed:3,steer:.3}
 const {x,z}=car
 barrier([x-5,z+1.35],[x+5,z+1.35])
 recover(car,[car],[{id:'p',x,z}])
 assert.ok(car.z<z&&Math.cos(car.yaw)<0)
})

test('La mini atravesada en el camino de las cuadras puede volver a circular entre las tapias',()=>{
 const [[a,b],[u,v]]=roads[37].pts.slice(1,3)
 const x=(a+u)/2,z=(b+v)/2,heading=Math.atan2(a-u,b-v)
 const car={...createMini('mini'),x,z,y:ground(x,z),yaw:heading+1.2,driver:'p',fill:1}
 recover(car,[...createCars(),car])
 assert.ok(Math.abs((car.x-x)*Math.cos(heading)-(car.z-z)*Math.sin(heading))<1)
 assert.ok(Math.abs(Math.cos(car.yaw-heading))>.95)
})

test('La recolocación evita coches aparcados, tráfico y peatones sin moverlos',()=>{
 const car={...createMini('mini'),...LOAD,yaw:0,driver:'p'}
 const {x,z}=car
 const [parked,traffic]=createCars()
 Object.assign(parked,{x,z:z-4,yaw:0})
 Object.assign(traffic,{x:x+2,z,yaw:0})
 const actors=[traffic,{id:'b',x:x-1.6,z}]
 const before=structuredClone([parked,actors])
 recover(car,[car,parked],actors)
 assert.ok(car.z>z)
 assert.deepEqual([parked,actors],before)
})

test('Junto al límite del mapa se descarta retroceder fuera de la zona jugable',()=>{
 const car={...createMini('mini'),x:88,z:-549,y:ground(88,-549),yaw:Math.PI}
 assert.ok(!inBounds(car.x,car.z+2,1.96))
 recover(car,[car])
})

test('No se puede atravesar un grupo de jugadores para llegar al espacio libre detrás',()=>{
 const car=createMini('mini')
 const actors=Array.from({length:12},(_,i)=>({
  id:i,x:car.x+2.8*Math.sin(i*Math.PI/6),z:car.z+2.8*Math.cos(i*Math.PI/6)
 }))
 const before={...car}
 assert.equal(recoverMissionVehicle(car,[car],actors),false)
 assert.deepEqual(car,before)
})

test('No se recuperan turismos, vehículos destruidos ni posiciones inválidas',()=>{
 for(const car of [createCars()[0],{...createMower('m'),destroyed:true},{...createMini('mini'),x:Infinity},null]){
  const before=structuredClone(car)
  assert.equal(recoverMissionVehicle(car,[car]),false)
  assert.deepEqual(car,before)
 }
})

test('Sin hueco dentro del recinto la mini queda intacta y no atraviesa los muros',()=>{
 const car={...createMini('mini'),...LOAD,yaw:0,driver:'p',fill:1,speed:-1,steer:.2}
 const {x,z}=car
 for(const i of [-1,1]){
  barrier([x+1.2*i,z-2.1],[x+1.2*i,z+2.1])
  barrier([x-1.2,z+2.1*i],[x+1.2,z+2.1*i])
 }
 const before={...car}
 assert.equal(recoverMissionVehicle(car,[car]),false)
 assert.deepEqual(car,before)
})
