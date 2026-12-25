import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {HOTEL,STOP,TURN,PARK,advanceFiesta,beginFiesta,createPickup,decide,dialogue,isFilm,skipFiesta} from '../shared/fiesta.js'
import {junction,lane,stationTurn,roadCheck} from '../shared/cementerio.js'
import {inSightOfPatrol,onShortcut} from '../shared/fiesta.js'
import {roadX} from '../shared/bonanza.js'

// Misma conducción y colisiones que en Individual, sin iniciar una sala.
const bundle=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {drive} from './shared/driving.js'
  export {stationExit,turnPickup} from './shared/missionRecovery.js'
  export {canMove,installObstacles} from './shared/physics.js'
  export {ground,street} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const api={exports:{}}
new Function('module',bundle.outputFiles[0].text)(api)
const {drive,stationExit,turnPickup,canMove,installObstacles,ground,street}=api.exports
installObstacles()

function loaded(){
 const m=beginFiesta(0,'pickup-solo'),car=createPickup(m.carId)
 let now=0
 function step(point,ms=25){
  if(point)Object.assign(car,point,{y:ground(point.x,point.z),speed:0,steer:0})
  const event=advanceFiesta(m,now+=ms,car,true)
  if(event==='turn')turnPickup(car,[car],[])
  return event
 }
 function skip(){skipFiesta(m);return step()}
 function shortcut(){
  step({x:stationTurn[0],z:stationTurn[1],yaw:roadCheck.yaw})
  for(let i=0;i<180&&!isFilm(m.phase);i++){
   drive(car,{right:0,forward:1},.025,[car])
   step()
  }
 }
 assert.equal(skip(),'spawn')
 assert.equal(step(HOTEL),'film')
 assert.equal(skip(),'resume')
 assert.equal(car.fill,1)
 function stop(pay){
  step(STOP);skip()
  assert.ok(decide(m,now,pay))
  assert.equal(skip(),pay?'resume':'turn')
 }
 return {m,car,step,skip,shortcut,stop}
}

test('La segunda patrulla queda oculta en toda la nacional y el alto espera a que se doble la curva de la nave',()=>{
 for(let z=-1240;z>=-2440;z-=2)for(const d of [-10,0,10]){
  const x=roadX(z)+d
  assert.ok(!inSightOfPatrol({x,z})&&!onShortcut(x,z))
 }
 const path=lane.slice(lane.indexOf(stationTurn)).reverse()
 for(const [x,z] of path)assert.ok(!onShortcut(x,z))
 assert.ok(!inSightOfPatrol({x:path[1][0],z:path[1][1]}))
 assert.ok(inSightOfPatrol({x:stationTurn[0],z:stationTurn[1]}))
 for(const d of [-9,0,9])assert.ok(onShortcut(roadCheck.x,roadCheck.z+d))
})

test('Feria en Individual · el atajo con músicos acaba en el cuartel incluso al saltar la película',()=>{
 for(const refuse of [true,false]){
  const {m,car,step,skip,shortcut,stop}=loaded()
  if(refuse)stop(false)
  shortcut()
  assert.equal(m.phase,'arrest')
  assert.equal(car.speed,0)
  assert.equal(refuse?skip():step(null,dialogue.arrest.at(-1)[1]*1000),'arrested')
  assert.equal(m.deliveredAt,undefined)
  assert.equal(step(PARK),undefined)
 }
 const exit=stationExit([],[])
 const next=stationExit([],[exit])
 assert.equal(street(exit.x,exit.z),'Calle Correos')
 assert.ok(canMove({},next.x,next.z,true)&&Math.hypot(next.x-exit.x,next.z-exit.z)>=1)
})

test('Feria en Individual · tras pagar o recibir el aviso de Rafa el camino permite volver a las casetas',()=>{
 for(const pay of [true,false]){
  const {m,car,step,skip,shortcut,stop}=loaded()
  stop(pay)
  if(!pay){
   assert.ok(TURN.z<junction[1])
   step(TURN)
   assert.ok(m.clearAt>0)
  }
  shortcut()
  assert.ok(car.x>roadCheck.x&&m.phase==='fair')
  assert.equal(step(PARK),'outro')
  assert.equal(skip(),'complete')
 }
})
