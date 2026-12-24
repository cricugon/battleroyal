import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {storePoint,storeLocal,insideStore,atCounter,storeFloor,storeDestination,doorPosition} from '../shared/superM.js'

// Cargar las mismas colisiones que usa el servidor sin construir el mapa 3D.
const bundle=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {installObstacles,canMove,moveStep,floorY,rayLimit} from './shared/physics.js'
  export {advanceHeight} from './shared/motion.js'
  export {planVault} from './shared/vault.js'
  export {places,blocked,freePosition} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const api={exports:{}}
new Function('module',bundle.outputFiles[0].text)(api)
const {installObstacles,canMove,moveStep,floorY,rayLimit,advanceHeight,planVault,places,blocked,freePosition}=api.exports
installObstacles()

function walk(p,x,z,solo=false){
 const point=storePoint(x,z)
 moveStep(p,point.x-p.x,point.z-p.z,undefined,solo)
 assert.ok(Math.hypot(p.x-point.x,p.z-point.z)<.001,'Paso obstruido hacia '+x+', '+z)
 p.y=floorY(p)
}

test('Súper M · desde la calle se entra y sale a pie por la puerta en Individual y Todos contra todos',()=>{
 assert.deepEqual(places[21],storeDestination)
 const [x,z,,yaw]=storeDestination
 assert.deepEqual(freePosition(x,z),[x,z])
 for(const solo of [false,true]){
  const p={x,z,yaw}
  moveStep(p,-Math.sin(yaw)*7.10,-Math.cos(yaw)*7.10,undefined,solo)
  assert.ok(insideStore(p)&&atCounter(p))
  assert.equal(floorY(p),storeFloor)
  walk(p,0,-1.25,solo)
  assert.ok(insideStore(p)&&!atCounter(p))
  // Dar la vuelta por el fondo y regresar por cada pasillo.
  for(const u of [2.08,4.03,5.99]){
   walk(p,u,-1.25,solo);walk(p,u,-6.32,solo)
   assert.ok(insideStore(p)&&!atCounter(p))
   assert.equal(floorY(p),storeFloor)
   walk(p,4.03,-6.32,solo);walk(p,4.03,-1.25,solo)
  }
  walk(p,0,-1.25,solo)
  walk(p,0,2.4,solo)
  assert.ok(!insideStore(p))
 }
})

test('Súper M · se llega a la puerta cerrada entre el frutero y el mostrador sin atravesarla',()=>{
 for(const solo of [false,true]){
  const p=storePoint(0,1.4)
  walk(p,0,-3.40,solo)
  p.yaw+=Math.PI/2
  walk(p,-2.34,-3.40,solo)
  assert.ok(insideStore(p)&&!atCounter(p))
  const beyond=storePoint(-3.5,-3.40)
  moveStep(p,beyond.x-p.x,beyond.z-p.z,undefined,solo)
  assert.ok(storeLocal(p).x>=-2.353)
  assert.ok(!planVault(p))
  walk(p,0,-3.40,solo)
  walk(p,0,1.4,solo)
  assert.ok(!insideStore(p))
  // El frutero, el marco y las dos juntas deben seguir siendo sólidos.
  for(const [x,z] of [[-1.90,-1.25],[-2.39,-2.94],[-2.39,-3.40],[-2.39,-3.865],[-2.39,-4.1]]){
   const q=storePoint(x,z)
   assert.equal(canMove(q,q.x,q.z,solo),false)
  }
 }
})

test('Súper M · la puerta sigue cerrada en duelo y para vehículos y NPC',()=>{
 for(const actor of [{team:'red'},{team:'blue'},{bot:true},{car:true},{vehicle:'car1'}]){
  const p={...storePoint(0,1.8),...actor},end=storePoint(0,-3)
  moveStep(p,end.x-p.x,end.z-p.z)
  assert.ok(storeLocal(p).z>=.32)
  assert.ok(!insideStore(p))
  assert.ok(!planVault(p))
 }
 const p=storePoint(0,-3.3)
 assert.ok(blocked(p.x,p.z,.6),'La generación de botín sigue excluyendo la parcela')
 assert.ok(!insideStore({...p,y:storeFloor+5.9}))
 assert.ok(!insideStore({...p,deck:storeFloor+5.9}))
 assert.ok(!atCounter({...p,jump:.3}))
})

test('Súper M · las hojas abren progresivamente por los dos lados y esperan al siguiente jugador',()=>{
 const state={open:0,wait:0},street=storePoint(0,4),near=storePoint(0,2.4),out=storePoint(.4,-1.7)
 assert.equal(doorPosition(state,.5,street,[{...near,bot:true},{...out,dead:true}]),0)
 assert.equal(doorPosition(state,.16,street,[near]),.5)
 assert.equal(doorPosition(state,.16,street,[near]),1)
 assert.equal(doorPosition(state,.45,street,[]),1)
 assert.equal(doorPosition(state,.3,out),1)
 for(let i=0;i<15;i++)doorPosition(state,.1,street)
 assert.equal(state.open,0)
 assert.equal(doorPosition(state,.5,near,[out],true),0)
})

test('Súper M · los escaparates, el mostrador y los muebles son sólidos y el techo limita el salto',()=>{
 for(const [x,z] of [[-1.6,0],[1.04,0],[3.18,0],[6.04,0],[-2.2,-2.4],[0,-4.2],[0,-5.7],[3.03,-3.1],[5.04,-3.1],[6.9,-4.2],[4,-7.2]]){
  const q=storePoint(x,z)
  assert.equal(canMove(q,q.x,q.z),false)
 }
 for(const x of [0,3.18,6.04]){
  const q=storePoint(x,2),r=storePoint(x,1)
  const hit=rayLimit(q.x,q.y+1.62,q.z,r.x-q.x,0,r.z-q.z,7)
  assert.ok(Math.abs(hit-2)<.01,'Los disparos no pasan al interior')
 }
 for(const [z,headroom] of [[0,2.20],[-2,2.95]]){
  const q={...storePoint(0,z),jump:0,vy:9}
  for(let i=0;i<60;i++){
   advanceHeight(q,.025)
   assert.ok(q.jump+1.829<=headroom+.001)
  }
  assert.equal(q.jump,0)
 }
})
