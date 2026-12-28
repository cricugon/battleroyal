import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {createMontero,monteroId} from '../shared/montero.js'
import {KillReplay} from '../online/replay.js'

const {outputFiles}=buildSync({
 entryPoints:[fileURLToPath(new URL('../online/cars.js',import.meta.url))],
 platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const base={x:4000,y:0,z:100,pitch:0,jump:0,vehicle:monteroId,speed:0,steer:0,radioStartedAt:5000}
const driver={...base,id:'a',yaw:-Math.PI,name:'Alba'}
const passenger={...base,id:'b',yaw:Math.PI/2,name:'Bruno',copilot:true,weapon:'rifle'}

test('Solo el conductor mueve el Montero aunque el copiloto llegue primero en la trama',()=>{
 for(const players of [[driver,passenger],[passenger,driver]]){
  const fleet=bundle.exports.onlineCars()
  fleet.reset([createMontero()])
  const [car]=fleet.cars
  fleet.sync(players,passenger)
  assert.equal(car.driver,driver.id)
  assert.equal(car.rider,passenger)
  assert.equal(car.copilot,passenger.id)
  assert.equal(car.yaw,0)
  assert.equal(car.radioStartedAt,5000)
  assert.equal(fleet.update(.1,.05,passenger,{forward:1,right:1},players),null)
  assert.equal(car.yaw,0)
  assert.equal(car.speed,0)
  fleet.park({...createMontero(),x:4001,z:100,yaw:.3,radioStartedAt:5000,copilot:passenger.id})
  fleet.sync([passenger],passenger)
  assert.equal(car.driver,null)
  assert.equal(car.yaw,.3)
  assert.equal(car.x,4001)
  assert.equal(car.copilot,passenger.id)
  fleet.park(createMontero())
  fleet.sync([],null)
  assert.equal(car.radioStartedAt,undefined)
  assert.equal(car.rider,null)
  assert.equal(car.copilot,null)
 }
})

test('La repetición de una baja desde la ventanilla conserva el asiento y la trayectoria final',()=>{
 const replay=new KillReplay()
 const victim={id:'c',x:3990,y:0,z:100,yaw:0,pitch:0,jump:0}
 for(let at=1000;at<3500;at+=50)replay.state([driver,passenger,victim],at)
 replay.feed({killerId:'b',victimId:'c',weapon:'rifle'},victim.id,3500)
 replay.shot({id:'b',weapon:'rifle',vehicle:monteroId,x:3999.03,y:1.48,z:100.11,
  endX:3990.2,endY:1.48,endZ:100.11,hit:true,kill:true},3501)
 const dead={...victim,dead:true,respawn:4900}
 assert.ok(replay.begin(dead,[driver,passenger,dead],3550))
 const first=replay.frame(3550).view
 assert.equal(first.vehicle,monteroId)
 assert.equal(first.copilot,true)
 const final=replay.frame(9000).view
 assert.equal(final.x,3999.03)
 assert.equal(final.yaw,Math.PI/2)
})

test('El Montero de misión aparece y se retira sin llevarse el copiloto del público ni alterar la repetición',()=>{
 const fleet=bundle.exports.onlineCars()
 fleet.reset([createMontero()])
 const loan={...createMontero('montero-1'),huntOwner:'d',passenger:true}
 const owner={...driver,id:'d',vehicle:loan.id,x:4010}
 fleet.park(loan)
 fleet.sync([owner,driver,passenger],owner)
 const [normal,temp]=fleet.cars
 assert.equal(temp.driver,owner.id)
 assert.equal(temp.rider,null)
 assert.equal(temp.passenger,true)
 assert.equal(normal.rider,passenger)
 const replay=fleet.parked
 fleet.park({id:loan.id,removed:true,montero:true})
 fleet.sync([driver,passenger],passenger)
 assert.deepEqual(fleet.cars,[normal])
 fleet.sync([owner,driver,passenger],owner,replay,true)
 assert.equal(fleet.cars[1].huntOwner,owner.id)
 fleet.sync([driver,passenger],passenger)
 assert.deepEqual(fleet.cars,[normal])
})
