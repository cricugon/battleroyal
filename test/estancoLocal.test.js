import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {estancoPoint,estancoLocal,estancoFloor,estancoDestination,insideEstanco,atEstancoCounter,estancoDoor,ceiling,entranceTop} from '../shared/estanco.js'

const bundle=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {installObstacles,canMove,moveStep,floorY,rayLimit} from './shared/physics.js'
  export {advanceHeight} from './shared/motion.js'
  export {planVault} from './shared/vault.js'
  export {places,blocked,freePosition,street} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const api={exports:{}}
new Function('module',bundle.outputFiles[0].text)(api)
const {installObstacles,canMove,moveStep,floorY,rayLimit,advanceHeight,planVault,places,blocked,freePosition,street}=api.exports
installObstacles()

function walk(p,x,z,solo){
 const pt=estancoPoint(x,z)
 moveStep(p,pt.x-p.x,pt.z-p.z,undefined,solo)
 assert.ok(Math.hypot(p.x-pt.x,p.z-pt.z)<.001,'Paso obstruido hacia '+x+', '+z)
 p.y=floorY(p)
}

test('Estanco · desde el punto 23 se llega al mostrador, al rincón de las neveras y de vuelta a Mayor',()=>{
 assert.deepEqual(places[22],estancoDestination)
 const [x,z,title,yaw]=estancoDestination
 assert.deepEqual(freePosition(x,z),[x,z])
 for(const solo of [false,true]){
  const p={x,z,yaw}
  moveStep(p,-Math.sin(yaw)*5.42,-Math.cos(yaw)*5.42,undefined,solo)
  assert.ok(insideEstanco(p)&&atEstancoCounter(p))
  assert.equal(street(p.x,p.z),title)
  assert.equal(floorY(p),estancoFloor)
  walk(p,-1.54,-1.62,solo)
  walk(p,-1.54,-3.25,solo)
  assert.ok(insideEstanco(p)&&!atEstancoCounter(p))
  assert.ok(!planVault(p))
  walk(p,-1.54,-1.62,solo)
  walk(p,0,-1.62,solo)
  walk(p,0,1.30,solo)
  assert.ok(!insideEstanco(p))
 }
})

test('Estanco · sin paso a la trastienda, a través de la vitrina, ni por la puerta privada',()=>{
 for(const [x,z] of [[-1.6,0],[1.23,0],[1.6,-1.58],[.87,-1.41],[0,-2.80],[0,-3.79],[-1.54,-3.78],[-2.08,-2.14],[-2.36,-1.2],[1.11,-6.50]]){
  const pt=estancoPoint(x,z)
  assert.equal(canMove(pt,pt.x,pt.z),false)
 }
 const p=estancoPoint(0,-1.56)
 assert.ok(blocked(p.x,p.z,.6),'La parcela sigue cerrada para la generación de objetos')
 assert.ok(!insideEstanco({...p,y:estancoFloor+4}))
 assert.ok(!atEstancoCounter({...p,jump:.3}))
 for(const [x,z] of [[0,-6],[5,-1.56],[-1.54,-7]]){
  const pt=estancoPoint(x===-1.54?x:0,-1.56),end=estancoPoint(x,z)
  moveStep(pt,end.x-pt.x,end.z-pt.z)
  const local=estancoLocal(pt)
  assert.ok(local.x<=.46&&local.z>=(x===-1.54?-3.38:-2.32))
 }
})

test('Estanco · en duelo se cierra, los coches y NPC no entran y los disparos no cruzan la puerta',()=>{
 for(const actor of [{team:'red'},{team:'blue'},{bot:true},{car:true},{vehicle:'car1'}]){
  const p={...estancoPoint(0,1.8),...actor},end=estancoPoint(0,-3)
  moveStep(p,end.x-p.x,end.z-p.z)
  assert.ok(estancoLocal(p).z>=.32)
  assert.ok(!insideEstanco(p)&&!planVault(p))
 }
 const from=estancoPoint(0,2),dir=estancoPoint(0,1)
 const hit=rayLimit(from.x,from.y+1.62,from.z,dir.x-from.x,0,dir.z-from.z,8)
 assert.ok(Math.abs(hit-2)<.01)
 for(const [z,height] of [[0,entranceTop],[-1.62,ceiling]]){
  const p={...estancoPoint(0,z),jump:0,vy:9}
  for(let i=0;i<60;i++){
   advanceHeight(p,.025)
   assert.ok(p.jump+1.829<=height+.001)
  }
  assert.equal(p.jump,0)
 }
})

test('Estanco · las hojas abren suavemente desde ambos lados y también para los demás clientes',()=>{
 const state={open:0,wait:0},street=estancoPoint(0,4),near=estancoPoint(0,2.4),out=estancoPoint(.4,-1.7)
 assert.equal(estancoDoor(state,.5,street,[{...near,bot:true},{...out,dead:true}]),0)
 assert.equal(estancoDoor(state,.16,street,[near]),.5)
 assert.equal(estancoDoor(state,.16,street,[near]),1)
 assert.equal(estancoDoor(state,.45,street,[]),1)
 assert.equal(estancoDoor(state,.3,out),1)
 for(let i=0;i<15;i++)estancoDoor(state,.1,street)
 assert.equal(state.open,0)
 assert.equal(estancoDoor(state,.5,near,[out],true),0)
})
