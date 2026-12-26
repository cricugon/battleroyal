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
  export {street} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
new Function('module',bundle.outputFiles[0].text)(api)
const {installObstacles,canMove,moveStep,floorY,rayLimit,advanceHeight,street}=api.exports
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
