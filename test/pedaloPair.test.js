import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {GATE,dockAt,dockCrew,nearestDock} from '../shared/fishing.js'
import {beach,deep,docks,inWater,onBeach} from '../shared/arquillo.js'
import {east} from '../shared/n322.js'

function lake(){
 const m=new Match({now:100000,crowd:false})
 function visit(id){
  const p=m.join({id,name:id,fishingDone:true,fishingRod:true})
  p.bag.bait=2
  Object.assign(p,GATE)
  m.action(p,{type:'lakeTravel'})
  return p
 }
 // El acompañante entra antes en la sala para que el servidor le dé su
 // turno antes de integrar el movimiento del piloto.
 const b=visit('Bruno'),a=visit('Ana')
 const board=p=>m.action(p,{type:'lakeBoard'})
 const act=p=>m.action(p,{type:'fishingAct',phase:p.fishing.phase})
 const move=(p,forward=1,right=0)=>m.input(p,{yaw:p.yaw,pitch:0,right,forward})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 board(a)
 board(b)
 const sail=()=>{
  Object.assign(a.fishing,deep)
  tick()
  assert.equal(dockAt(b.fishing),-1)
 }
 return {m,a,b,board,act,move,tick,visit,sail}
}

test('Arquillo · caben dos por hidropedal, el tercero puede elegir otro y la lección queda aparte',()=>{
 const {m,a,b,visit,board,sail}=lake()
 const dock=nearestDock(beach)
 assert.equal(a.fishing.mate,b.id)
 assert.equal(b.fishing.mate,a.id)
 assert.equal(b.fishing.passenger,true)
 const crew=[m.publicState(b),m.publicState(a)]
 assert.equal(crew[0].pedal.passenger,true)
 assert.equal(crew[1].pedal.mate,b.id)
 assert.equal(dockCrew(crew,dock).id,a.id)
 assert.equal(dockCrew([{...docks[dock],pedal:{dock}}],dock),undefined)
 const c=visit('Cati')
 board(c)
 assert.ok(!c.fishing)
 c.x=docks[3].x
 board(c)
 assert.equal(c.fishing.dock,3)
 assert.ok(!c.fishing.mate)
 sail()
 const d=visit('Daniel')
 board(d)
 assert.equal(d.fishing.dock,dock)
 assert.ok(!d.fishing.mate)
})

test('Arquillo · solo el piloto lleva el timón y cada jugador baja por separado en otro pantalán',()=>{
 const {a,b,move,tick,act,sail}=lake()
 sail()
 move(b,1,1)
 tick()
 assert.equal(a.z,deep.z)
 assert.equal(b.yaw,beach.yaw)
 move(a,1,-1)
 tick()
 assert.notEqual(a.z,deep.z)
 assert.notEqual(a.yaw,beach.yaw)
 for(const key of ['x','z','yaw'])assert.equal(a[key],b[key])
 Object.assign(a.fishing,docks[0],{speed:0})
 move(a,0)
 tick()
 act(a)
 assert.ok(!a.fishing&&onBeach(a.x,a.z))
 assert.equal(a.x,docks[0].x)
 assert.ok(b.fishing&&!b.fishing.passenger&&!b.fishing.mate)
 act(b)
 assert.ok(!b.fishing&&onBeach(b.x,b.z))
})

test('Arquillo · se puede pescar a la vez con dos cebos, dos capturas y dos mochilas',()=>{
 const {m,a,b,act,tick,move,sail}=lake()
 sail()
 act(b)
 assert.ok(a.fishing.mateFishing)
 move(a,1,1)
 tick()
 assert.equal(a.z,deep.z)
 assert.equal(a.yaw,beach.yaw)
 act(a)
 act(a)
 act(b)
 tick(850)
 act(a)
 assert.equal(a.bag.bait,1)
 assert.equal(b.bag.bait,2)
 act(b)
 assert.equal(b.bag.bait,1)
 const records=[]
 m.capture=(player,capture)=>records.push([player.id,capture.weight])
 for(const p of [a,b]){
  assert.equal(p.fishing.phase,'wait')
  // Fijar las dos picadas sin depender del sorteo de peces.
  Object.assign(p.fishing,{phase:'bite',since:m.now,duration:2700})
  act(p)
 }
 for(let i=0;i<5;i++){tick(300);act(a);act(b)}
 assert.equal(a.fishBag.length,1)
 assert.equal(b.fishBag.length,1)
 assert.notEqual(a.fishBag[0].id,b.fishBag[0].id)
 assert.deepEqual(records,[[a.id,a.fishBag[0].weight],[b.id,b.fishBag[0].weight]])
 tick(4400)
 move(a)
 tick()
 assert.notEqual(a.z,deep.z)
 assert.equal(a.z,b.z)
})

test('Arquillo · al perder al compañero se conserva el lance y el timón pasa al que queda',()=>{
 for(const exit of ['death','disconnect','leave']){
  const {m,a,b,act,tick,move,sail}=lake()
  sail()
  act(b)
  act(b)
  tick(850)
  act(b)
  const since=b.fishing.since
  if(exit==='death')assert.ok(m.eliminate(a))
  else m[exit](a)
  assert.ok(!b.fishing.mate&&!b.fishing.passenger&&!b.fishing.mateFishing)
  assert.equal(b.fishing.phase,'wait')
  assert.equal(b.fishing.since,since)
  assert.equal(b.bag.bait,1)
  tick(13000)
  tick(3500)
  move(b)
  tick()
  assert.notEqual(b.z,deep.z)
 }
})

test('Arquillo · una preparación abandonada no inmoviliza al piloto ni gasta cebo',()=>{
 const {m,a,b,act,move,tick,sail}=lake()
 sail()
 act(b)
 act(b)
 tick(45000)
 assert.equal(b.fishing.phase,'boat')
 assert.equal(b.bag.bait,2)
 move(a)
 tick()
 assert.notEqual(a.z,deep.z)
 m.disconnect(b)
 assert.ok(!a.fishing.mate&&!a.fishing.passenger)
})

const angler=id=>({id,name:id,fishingDone:true,fishingRod:true})

test('Arquillo · una desconexión a medio lance recupera la plaza sin cobrar otro cebo ni revivir la picada',()=>{
 const {m,a,b,act,tick,sail}=lake()
 sail()
 for(const p of [a,b]){act(p);act(p)}
 tick(850)
 for(const p of [a,b])act(p)
 const since=b.fishing.since
 m.disconnect(a,'transport close')
 assert.ok(!a.fishing&&!a.lakeTrip)
 const p=m.join(angler(a.id))
 assert.equal(p.fishing.phase,'boat')
 assert.equal(p.fishing.mate,b.id)
 assert.ok(p.fishing.passenger&&p.fishing.mateFishing)
 assert.equal(p.bag.bait,1)
 assert.ok(!p.fishBag)
 assert.equal(b.fishing.since,since)
 assert.equal(b.fishing.phase,'wait')
 assert.equal(b.x,deep.x)
 assert.equal(p.z,deep.z)
 assert.equal(p.x,b.x)
})

test('Arquillo · al volver en cualquier orden a una sala nueva se recupera una sola embarcación',()=>{
 for(const first of ['Ana','Bruno']){
  const {m,a,b,sail}=lake()
  sail()
  m.leave(a)
  m.leave(b)
  const other=new Match({now:200000,crowd:false})
  const enter=id=>other.join({...angler(id),carried:structuredClone(m.inventory.recent.get(id))})
  const pilot=enter(first),passenger=enter(first===a.id?b.id:a.id)
  assert.equal(pilot.fishing.mate,passenger.id)
  assert.ok(passenger.fishing.passenger)
  assert.equal(pilot.x,deep.x)
  assert.equal(passenger.z,deep.z)
 }
})

test('Arquillo · se respeta la posición del antiguo compañero y las barcas ajenas',()=>{
 const {m,a,b,visit,board,tick,sail}=lake()
 sail()
 m.disconnect(a)
 Object.assign(b.fishing,docks[0])
 tick()
 const c=visit('Clara')
 board(c)
 Object.assign(c.fishing,deep)
 tick()
 const p=m.join(angler(a.id))
 assert.ok(p.fishing&&!p.fishing.mate&&!c.fishing.mate)
 assert.ok(inWater(p.x,p.z,1.8)&&Math.hypot(p.x-c.x,p.z-c.z)>=3)
 assert.equal(c.x,deep.x)
 assert.equal(b.x,docks[0].x)
})

test('Arquillo · regreso a la playeta sin reclamar el coche y salida por El Cubillo o la N-322',()=>{
 for(const origin of [east,GATE]){
  const m=new Match({now:100000,crowd:false})
  const user=angler('Carmen'),p=m.join(user)
  const car=Object.assign(m.cars[0],origin,{yaw:Math.PI/2})
  m.mount(p,car)
  m.action(p,{type:'lakeTravel'})
  Object.assign(p,{x:beach.x+1,z:beach.z-7,yaw:.25,pitch:-.5})
  m.leave(p)
  const saved=m.inventory.recent.get(p.id).location
  assert.ok(!('car' in saved.origin)&&!car.lakeOwner)
  const q=m.join(user)
  assert.ok(q.lakeTrip&&!q.lakeTrip.car&&!q.fishing)
  assert.equal(q.x,beach.x+1)
  assert.equal(q.z,beach.z-7)
  assert.equal(q.pitch,-.5)
  m.action(q,{type:'lakeExit'})
  assert.ok(!q.lakeTrip&&!q.vehicle)
  assert.ok(Math.hypot(q.x-origin.x,q.z-origin.z)<9)
 }
})
