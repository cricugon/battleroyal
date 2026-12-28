import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {hallPoint,hallLocal,hallNotice,hallFloor,hallDoor,hallDoorHeight,hallHeight,insideHall,isAtNotice} from '../shared/townHall.js'
import {safeZone,counterAt} from '../shared/shops.js'

const api={exports:{}}
const bundle=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {installObstacles,canMove,moveStep,floorY,rayLimit} from './shared/physics.js'
  export {advanceHeight} from './shared/motion.js'
  export {street,blocked,ground,freePosition,houses,builtPlots} from './world.js'
  export {drive} from './shared/driving.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
new Function('module',bundle.outputFiles[0].text)(api)
const {installObstacles,canMove,moveStep,floorY,rayLimit,advanceHeight,street}=api.exports
const {blocked,ground,freePosition,houses,builtPlots,drive}=api.exports
installObstacles()

test('Ayuntamiento · de la plaza por la puerta derecha al tablón y vuelta, también en Individual',()=>{
 for(const solo of [true,false]){
  const p=hallPoint(0,2.4)
  for(const end of [hallPoint(0,-1.7),hallNotice,hallPoint(0,-1.7),hallPoint(0,2.4)]){
   moveStep(p,end.x-p.x,end.z-p.z,undefined,solo)
   assert.ok(Math.hypot(p.x-end.x,p.z-end.z)<.001)
   p.y=floorY(p)
   const inside=hallLocal(p).z<0
   assert.equal(safeZone(p),inside)
   assert.equal(isAtNotice(p),end===hallNotice)
   assert.equal(counterAt(p),null)
   if(inside){
    assert.equal(street(p.x,p.z),'Ayuntamiento de Robledo')
    assert.equal(p.y,hallFloor)
   }
  }
 }
})

test('Ayuntamiento · no se atraviesa la escalera, el despacho cerrado, la barra ni los muros',()=>{
 for(const [x,z] of [[0,-3.18],[-1.60,-1.7],[1.55,-.4],[2,-3.24],[4,-4.62],[6.3,-1.7],[5,-.05]]){
  const p=hallPoint(x,z)
  assert.equal(canMove(p,p.x,p.z),false)
  assert.equal(isAtNotice(p),false)
 }
 for(const prop of [{team:'red'},{team:'blue'},{bot:true},{car:true},{vehicle:'car1'}]){
  const p={...hallPoint(0,2),...prop},end=hallPoint(0,-1.7)
  moveStep(p,end.x-p.x,end.z-p.z)
  assert.ok(hallLocal(p).z>.3)
  assert.ok(!insideHall(p)&&!isAtNotice({...hallNotice,...prop}))
 }
 const p=hallPoint(0,2),q=hallPoint(0,1)
 assert.ok(Math.abs(rayLimit(p.x,p.y+1.62,p.z,q.x-p.x,0,q.z-p.z,8)-2)<.01)
 for(const [x,z,height] of [[0,0,hallDoorHeight],[1.59,-1.7,hallDoorHeight],[5,-1.7,hallHeight]]){
  const player={...hallPoint(x,z),jump:0,vy:9}
  for(let i=0;i<60;i++){
   advanceHeight(player,.025)
   assert.ok(player.jump+1.829<=height+.001)
  }
  assert.equal(player.jump,0)
 }
})

test('Ayuntamiento · la puerta responde a ambos lados y se cierra en duelo',()=>{
 const state={open:0,wait:0},out=hallPoint(0,4),near=hallPoint(0,2),inside=hallPoint(0,-1.5)
 assert.equal(hallDoor(state,.5,out,[{...near,bot:true}]),0)
 assert.equal(hallDoor(state,.16,out,[near]),.5)
 assert.equal(hallDoor(state,.16,inside),1)
 assert.equal(hallDoor(state,.5,near,[inside],true),0)
})

test('Barcelona · de la plaza a Huertas por el paso del Ayuntamiento y el solar, ida y vuelta',()=>{
 const trail=[[-52.3,-901],[-51.76,-902.97],[-49.8,-904.35],[-47.7,-906],[-46,-910],[-50,-918],[-49,-925]]
 for(const [roam,team] of [[true,null],[false,null],[false,'red'],[false,'blue']]){
  const p={x:trail[0][0],z:trail[0][1],team}
  for(const [x,z] of [...trail.slice(1),...trail.slice(0,-1).reverse()]){
   moveStep(p,x-p.x,z-p.z,undefined,roam)
   assert.ok(Math.hypot(p.x-x,p.z-z)<.001,'Paso cortado en '+[x,z])
   if(roam)assert.deepEqual(freePosition(x,z,true),[x,z])
  }
 }
})

test('Barcelona · el solar abarca las dos cubiertas claras, incluida la cochera de la plaza',()=>{
 assert.deepEqual(builtPlots.filter(([i])=>i>=109&&i<=111).map(([i])=>i),[109,111])
 for(const [x,z] of [[-52.045,-907.62],[-47,-919]]){
  assert.equal(street(x,z),'Solar del Ayuntamiento')
  assert.deepEqual(freePosition(x,z,true),[x,z])
  assert.equal(rayLimit(x,43,z,0,-1,0,10),10)
 }
 const p={x:-53,z:-904}
 for(const [x,z] of [[-52.045,-907.62],[-50,-913],[-49,-920],[-49,-926]]){
  moveStep(p,x-p.x,z-p.z)
  assert.ok(Math.hypot(p.x-x,p.z-z)<.001,'Queda un muro en '+[x,z])
 }
 assert.equal(rayLimit(-51,32,-903,0,0,-1,12),12)
})

test('Barcelona · el anexo y las dos viviendas de teja oscura siguen cerrados',()=>{
 for(const i of [109,111]){
  assert.ok(blocked(...houses[i].ctr,.25,true))
  const [x,z]=houses[i].ctr
  assert.ok(rayLimit(x,43,z,0,-1,0,10)<10)
 }
 assert.ok(blocked(-47,-902,.25,true))
 assert.ok(!blocked(-47,-919,.25))
 assert.equal(rayLimit(-46,31.9,-921,0,0,1,13),13)
 const hit=rayLimit(-47,31.9,-910,0,0,1,16)
 assert.ok(hit>5.9&&hit<6,'La fachada trasera debe detener el disparo')
})

test('Barcelona · el turismo baja de la plaza, gira a la izquierda y cruza el ensanche de Huertas',()=>{
 for(const duel of [true,false]){
  const car={x:-38.61,z:-912,y:ground(-38.61,-912),yaw:-2.77,speed:5,steer:0,car:true,integrity:100,id:'solar'}
  for(let i=0;i<130;i++){
   const right=i>=51&&i<98?-.57:0
   drive(car,{forward:car.speed<5?1:0,right},.04,[car],[],undefined,duel)
   assert.ok(car.speed>4.5,'Colisión en '+[car.x,car.z])
  }
  assert.ok(car.x< -56&&car.z< -926&&car.z> -929)
 }
 // Dos turismos en paralelo frente a la antigua esquina.
 for(const z of [-925,-926.97])assert.ok(!blocked(-49.8,z,.97))
})
