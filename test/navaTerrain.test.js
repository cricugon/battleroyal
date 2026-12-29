import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {inNava,navaEntry,navaEnd,navaDemo,navaPlots,navaPlotAt,navaRoad,navaRoadZ,
 navaHeight,navaTrees,navaSigns,navaLimit} from '../shared/nava.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {ground,blocked,street} from './world.js'
  export {drive,createCars,exitPoint,carInBounds,recoverySpace} from './shared/driving.js'
  export {canMove,floorY,rayLimit} from './shared/physics.js'
  export {voiceZone} from './shared/voiceZones.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {ground,blocked,street,drive,createCars,exitPoint,carInBounds,recoverySpace,
 canMove,floorY,rayLimit,voiceZone}=bundle.exports

test('La Nava · veinte secanos distintos a la izquierda, con acceso desde el camino y una era de prácticas aparte',()=>{
 assert.equal(navaPlots.length,20)
 assert.equal(navaLimit,2)
 assert.equal(new Set(navaPlots.map(t=>t.area)).size,20)
 assert.equal(navaPlotAt(...navaDemo.center),undefined)
 for(const [i,t] of navaPlots.entries()){
  assert.equal(t.id,'N'+String(i+1).padStart(2,'0'))
  assert.ok(t.x>(i?navaPlots[i-1]:navaDemo).pts[1][0])
  assert.equal(navaPlotAt(...t.center),t)
  assert.equal(navaPlotAt(t.gate.x,t.gate.z),undefined)
  const [[x,z],[b],[,d]]=t.pts
  assert.ok((b-x)*(d-z)===t.area&&t.area>=10000&&t.area<=20000)
  assert.ok(Number.isInteger(t.price)&&t.price===t.area/10)
  assert.match(street(...t.center),new RegExp(t.id))
  for(const [u,v] of t.pts)assert.ok(inNava(u,v,3)&&v<navaRoadZ(u))
  for(let u=x;u<b;u++)assert.ok(d<navaRoadZ(u)-8)
  for(let v=navaRoadZ(t.gate.x);v>=z+3;v-=1){
   assert.ok(!blocked(t.gate.x,v,2.4),t.id)
   assert.ok(canMove(t.gate,t.gate.x,v))
  }
 }
 for(const [x,z] of navaDemo.pts)assert.equal(ground(x,z),0)
 assert.ok(navaSigns.some(s=>s.plot===navaDemo))
 assert.equal(navaSigns.filter(s=>navaPlots.includes(s.plot)).length,20)
})

test('La Nava · peatones, voz, rasante, obstáculos y disparos comparten el terreno en ambos modos compatibles',()=>{
 for(const [x,z] of navaRoad){
  const p={x,z},y=navaHeight(x,z)
  assert.equal(floorY(p),y)
  assert.equal(ground(x,z),y)
  assert.equal(voiceZone(p),'la Nava')
  assert.equal(canMove(p,x,z),true)
  assert.equal(canMove(p,x,z,true),true)
  assert.equal(canMove(p,x,z,false,true),false)
  assert.equal(canMove(p,x,z+100),false)
  assert.equal(canMove(p,x,z-350),false)
  assert.ok(Math.abs(rayLimit(x,y+1.6,z,0,-1,0,10)-1.6)<.005)
 }
 assert.ok(!canMove(navaEntry,navaEntry.x-25,navaEntry.z))
 assert.ok(!canMove(navaEnd,navaEnd.x+25,navaEnd.z))
 for(const t of [...navaTrees,...navaSigns]){
  assert.ok(blocked(t.x,t.z))
  assert.ok(!canMove(t,t.x,t.z))
 }
 const tree=navaTrees[0]
 assert.ok(rayLimit(tree.x-3,tree.y+1,tree.z,1,0,0,12)<3)
})

test('La Nava · el tractor y un coche recorren las curvas, paran y permiten bajar en ambos extremos',()=>{
 for(const sign of [1,-1]){
  const spot=sign===1?navaEntry:navaEnd
  const car={...createCars()[0],...spot,tractor:sign===1,yaw:spot.yaw+(sign===1?Math.PI:0)}
  assert.ok(recoverySpace(car,[car],[]))
  assert.ok(exitPoint(car,[car]))
  assert.ok(!carInBounds(car,car.x,car.z,true))
  const goal=sign===1?navaEnd:navaEntry
  // Seguir el camino con los controles reales de acelerador y volante.
  for(let i=0;i<6900&&sign*(goal.x-car.x)>1;i++){
   const look=sign*(6+car.speed*.39)
   const theta=Math.atan2(look,navaRoadZ(car.x+look)-car.z)-car.yaw
   const impact=drive(car,{forward:car.speed<13?1:0,right:-2.1*Math.sin(theta)},.05,[car])
   assert.equal(impact,undefined)
   assert.ok(Math.abs(car.z-navaRoadZ(car.x))<2)
  }
  assert.ok(Math.hypot(goal.x-car.x,goal.z-car.z)<3)
  assert.ok(exitPoint(car,[car]))
 }
})
