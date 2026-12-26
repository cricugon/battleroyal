import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {RESPAWN} from '../shared/catalog.js'
import {START,LOAD} from '../shared/forage.js'
import {START as FIELD} from '../shared/mowing.js'
import {START as ALTAR} from '../shared/harina.js'

test('El Cupra sigue reservado y conserva la hora de la primera subida al aparcar y volver a entrar',()=>{
 const m=new Match({now:100000,crowd:false})
 const a=m.join({id:'a',name:'Ana'},'pc')
 Object.assign(a,ALTAR)
 m.action(a,{type:'harinaStart'})
 m.action(a,{type:'missionSkip'})
 m.step(.025,100025)
 const car=m.harina.car
 assert.equal(m.carState(car).radioStartedAt,undefined)
 const board=()=>{
  Object.assign(a,{x:car.x+1.4*Math.cos(car.yaw),z:car.z-1.4*Math.sin(car.yaw),y:car.y})
  m.action(a,{type:'enter',id:car.id,radioStartedAt:4})
 }
 board()
 const start=m.now
 assert.equal(m.publicState(a).radioStartedAt,start)
 assert.equal(m.privateState(a).radioStartedAt,start)
 assert.equal(car.owner,a.id)
 m.step(.025,start+1500)
 m.action(a,{type:'exit'})
 assert.ok(!a.vehicle)
 assert.equal(m.carState(car).radioStartedAt,start)
 m.step(.025,start+160000)
 board()
 assert.equal(m.publicState(a).radioStartedAt,start)
})

function room(){
 const parked=[]
 const m=new Match({now:100000,crowd:false,emit:(event,value)=>{
  if(event==='parked'&&(value.mini||value.mower))parked.push(value)
 }})
 const a=m.join({id:'a',name:'Ana'},'pc')
 const b=m.join({id:'b',name:'Bea'},'mobile')
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const board=(p,c)=>{
  Object.assign(p,{x:c.x+1.35*Math.cos(c.yaw),z:c.z-1.35*Math.sin(c.yaw),y:c.y})
  m.action(p,{type:'enter',id:c.id,radioStartedAt:1})
 }
 Object.assign(a,START)
 m.action(a,{type:'forageStart'})
 m.action(a,{type:'missionSkip'})
 tick()
 return {m,a,b,car:m.forage.car,parked,tick,board}
}

test('La radio se inicia con la primera subida válida y conserva el reloj al aparcar, recolocar y cambiar de conductor',()=>{
 const {m,a,b,car,parked,tick,board}=room()
 board(b,car)
 assert.ok(!b.vehicle)
 assert.equal(parked.at(-1).radioStartedAt,undefined)
 assert.equal(m.carState(car).radioStartedAt,undefined)
 Object.assign(b,START)
 tick(4000)
 const start=m.now
 board(a,car)
 assert.equal(parked.at(-1).radioStartedAt,start)
 assert.equal(m.privateState(a).radioStartedAt,start)
 tick(5000)
 m.action(a,{type:'missionRecover'})
 assert.equal(car.recoveredAt,m.now)
 assert.equal(m.publicState(a).radioStartedAt,start)
 m.action(a,{type:'exit'})
 assert.equal(m.publicState(a).radioStartedAt,undefined)
 assert.equal(parked.at(-1).radioStartedAt,start)
 tick(3000)
 board(a,car)
 assert.equal(m.privateState(a).radioStartedAt,start)
 Object.assign(car,LOAD)
 tick()
 m.eliminate(a,b,'knife')
 assert.equal(parked.at(-1).radioStartedAt,start)
 tick()
 board(b,car)
 assert.equal(m.publicState(b).radioStartedAt,start)
 tick(RESPAWN)
 m.action(a,{type:'missionSkip'})
 tick()
 const fresh=m.forage.car
 assert.notEqual(fresh.id,car.id)
 assert.equal(m.carState(fresh).radioStartedAt,undefined)
 board(a,fresh)
 assert.equal(m.publicState(a).radioStartedAt,m.now)
 assert.equal(m.carState(car).radioStartedAt,start)
 assert.equal(m.publicState(b).radioStartedAt,start)
})

test('Una mini abandonada sin estrenar empieza a sonar cuando sube su primer conductor',()=>{
 const {m,a,b,car,parked,tick,board}=room()
 m.eliminate(a,b,'knife')
 assert.equal(parked.at(-1).radioStartedAt,undefined)
 tick(500)
 board(b,car)
 assert.equal(b.vehicle,car)
 assert.equal(parked.at(-1).radioStartedAt,m.now)
 assert.equal(m.carState(car).radioStartedAt,m.now)
 assert.equal(m.privateState(b).radioStartedAt,m.now)
})

test('El cortacésped mantiene su reserva y su propio reloj aunque la mini ya esté sonando',()=>{
 const {m,a,b,car,parked,tick,board}=room()
 board(a,car)
 const miniStart=m.now
 Object.assign(b,FIELD)
 m.action(b,{type:'missionStart'})
 m.action(b,{type:'missionSkip'})
 tick()
 const mower=m.mowing.car
 assert.equal(parked.at(-1).id,mower.id)
 assert.equal(parked.at(-1).radioStartedAt,undefined)
 tick(4000)
 board(b,mower)
 const start=m.now
 assert.equal(m.privateState(b).radioStartedAt,start)
 assert.equal(m.publicState(b).radioStartedAt,start)
 assert.equal(parked.at(-1).radioStartedAt,start)
 assert.equal(parked.at(-1).owner,b.id)
 assert.equal(m.publicState(a).radioStartedAt,miniStart)
 m.action(b,{type:'exit'})
 assert.equal(parked.at(-1).radioStartedAt,start)
 m.action(a,{type:'exit'})
 board(a,mower)
 assert.ok(!a.vehicle)
 tick(5000)
 board(b,mower)
 assert.equal(m.privateState(b).radioStartedAt,start)
 m.eliminate(b,a,'knife')
 assert.equal(parked.at(-1).owner,null)
 assert.equal(parked.at(-1).radioStartedAt,start)
 tick()
 board(a,mower)
 assert.equal(m.publicState(a).radioStartedAt,start)
 assert.equal(m.carState(car).radioStartedAt,miniStart)
})
