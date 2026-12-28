import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {hallPoint,hallLocal,hallNotice,hallFloor,hallDoor,hallDoorHeight,hallHeight,insideHall,isAtNotice} from '../shared/townHall.js'
import {safeZone,counterAt} from '../shared/shops.js'
import {anexoTop,alturaTejado} from '../shared/anexoMunicipal.js'
import {solarBarcelona,plazaPass,bendAsphalt} from '../shared/barcelona.js'

const api={exports:{}}
const bundle=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {installObstacles,canMove,moveStep,floorY,rayLimit} from './shared/physics.js'
  export {advanceHeight} from './shared/motion.js'
  export {street,blocked,ground,freePosition,houses,builtPlots,inside} from './world.js'
  export {drive} from './shared/driving.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
new Function('module',bundle.outputFiles[0].text)(api)
const {installObstacles,canMove,moveStep,floorY,rayLimit,advanceHeight,street}=api.exports
const {blocked,ground,freePosition,houses,builtPlots,drive,inside}=api.exports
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
 const trail=[[-55.5,-906.1],[-54.8,-908.18],[-52.56,-909.58],[-53.25,-910.61],
  [-54.3,-912.3],[-52,-915],[-49,-918],[-49,-925]]
 for(const [roam,team] of [[true,null],[false,null],[false,'red'],[false,'blue']]){
  const p={x:trail[0][0],z:trail[0][1],team}
  for(const [x,z] of [...trail.slice(1),...trail.slice(0,-1).reverse()]){
   moveStep(p,x-p.x,z-p.z,undefined,roam)
   assert.ok(Math.hypot(p.x-x,p.z-z)<.001,'Paso cortado en '+[x,z])
   if(roam)assert.deepEqual(freePosition(x,z,true),[x,z])
  }
 }
 for(const [x,z] of trail.slice(2,4)){
  assert.ok(inside(x,z,plazaPass))
  assert.equal(street(x,z),'Plaza Mayor')
  assert.equal(rayLimit(x,43,z,0,-1,0,12),12,'Queda tejado encima del paso')
  assert.ok(blocked(x,z,.93),'El paso no tiene ancho para un coche')
 }
})

test('Barcelona · la curva ensanchada y la tierra del solar no se solapan',()=>{
 for(const [x,z] of [[-54.3,-912.3],[-58,-920],[-49,-916],[-47,-919]]){
  assert.ok(inside(x,z,solarBarcelona)&&!inside(x,z,bendAsphalt))
  assert.equal(street(x,z),'Solar del Ayuntamiento')
  assert.deepEqual(freePosition(x,z,true),[x,z])
  assert.equal(rayLimit(x,43,z,0,-1,0,12),12)
 }
 for(const [x,z] of [[-50,-922],[-47,-921],[-43,-917]]){
  assert.ok(inside(x,z,bendAsphalt)&&!inside(x,z,solarBarcelona))
  assert.match(street(x,z),/^Calle (Barcelona|Huertas)$/)
  assert.deepEqual(freePosition(x,z,true),[x,z])
 }
})

test('Barcelona · la azotea llega al paso y el tejadillo desciende hacia la calle',()=>{
 const roof=(x,z)=>43-rayLimit(x,43,z,0,-1,0,12)
 for(const [x,z] of [[-47,-902],[-52.045,-907.62],[-50,-910],[-46,-910]]){
  assert.ok(blocked(x,z,.25,true))
  assert.ok(!inside(x,z,solarBarcelona))
  assert.ok(Math.abs(roof(x,z)-anexoTop)<.001)
 }
 for(const x of [-44.4,-43,-42]){
  assert.ok(blocked(x,-910,.25,true))
  assert.ok(Math.abs(roof(x,-910)-alturaTejado(x,-910))<.001)
 }
 assert.ok(roof(-42,-910)<roof(-44.4,-910)&&roof(-44.4,-910)<anexoTop)
 assert.ok(Math.abs(rayLimit(-49,31.9,-916,0,0,1,13)-2.61)<.02)
 assert.ok(Math.abs(rayLimit(-43,31.9,-917,0,0,1,13)-3.83)<.02)
})

test('Barcelona · se mantienen las dos viviendas de teja oscura junto al derribo',()=>{
 assert.deepEqual(builtPlots.filter(([i])=>i>=109&&i<=111).map(([i])=>i),[109,111])
 for(const i of [109,111]){
  const [x,z]=houses[i].ctr
  assert.ok(blocked(x,z,.25,true))
  assert.ok(rayLimit(x,43,z,0,-1,0,10)<10)
 }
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
