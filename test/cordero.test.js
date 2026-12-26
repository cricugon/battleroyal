import test from 'node:test'
import assert from 'node:assert/strict'
import map from '../tools/mapa.cjs'
import {inBounds} from '../shared/perimeter.js'
import {shotDirection,traceShot} from '../shared/ballistics.js'
import {roadX} from '../shared/bonanza.js'
import {dialogue,partySeconds,sceneLines} from '../shared/corderoStory.js'
import * as lamb from '../shared/cordero.js'

const {FIELD,DOG,FLOCK,SHEPHERD,WOOD,FIRE,BAR,START,PARK,STOP,DURATIONS}=lamb
const at=({x,z})=>({x,z,y:map.ground(x,z)})
const carPoint={x:304,z:-1541,yaw:2.22}

test('San Antonio · paseo, prado y paradas son transitables en ambos modos',()=>{
 for(const point of [START,PARK,STOP,WOOD,FIRE,BAR,FIELD,...FLOCK,DOG,SHEPHERD,carPoint]){
  const {x,z,y}=point
  for(const solo of [false,true])assert.ok(map.canMove({},x,z,solo),JSON.stringify(point))
  if(y!=null)assert.ok(Math.abs(y-map.ground(x,z))<.01)
 }
 for(const {x,z} of [FIELD,...FLOCK,DOG,SHEPHERD]){
  assert.ok(inBounds(x,z,1))
  assert.ok(!inBounds(x,z,0,true))
 }
 // Seguir a pie desde la caja hasta la primera oveja y desde la leña al fuego.
 for(const solo of [false,true]){
  for(const [a,b] of [[carPoint,FLOCK[0]],[WOOD,FIRE]]){
   const p={...at(a)}
   for(let i=0;i<100;i++)map.moveStep(p,(b.x-a.x)/100,(b.z-a.z)/100,null,solo)
   assert.ok(Math.hypot(p.x-b.x,p.z-b.z)<.01)
  }
 }
})

test('San Antonio · subtítulos legibles y canción completa',()=>{
 const solo=sceneLines({phase:'thanks',fined:true,individual:true})
 assert.doesNotMatch(solo.flat().join(' '),/descuento|monedas/)
 assert.match(sceneLines({phase:'thanks',fined:true}).flat().join(' '),/descuento diez/)
 assert.doesNotMatch(sceneLines({phase:'thanks'}).flat().join(' '),/multa/)
 for(const scene of [...Object.values(dialogue),solo]){
  let t=0
  for(const [start,end,,line] of scene){
   assert.equal(start,t)
   assert.ok(end-start>=line.length/10+2,line)
   t=end
  }
 }
 assert.ok(partySeconds>=89.234)
})

function run(){
 let now=50100
 const m=lamb.beginCordero(now,'pickup-cordero-1'),car=lamb.createPickup(m.carId)
 m.individual=true
 const p={...at(START)}
 const tick=(ms=25)=>lamb.advanceCordero(m,now+=ms,car,p.vehicle===car,p)
 const skip=()=>{lamb.skipCordero(m);return tick()}
 const act=()=>lamb.act(m,now,p,car)
 assert.equal(tick(dialogue.intro.at(-1)[1]*1000),'spawn')
 p.vehicle=car
 tick()
 assert.equal(m.phase,'outbound')
 Object.assign(car,at(carPoint),{yaw:carPoint.yaw})
 Object.assign(p,at(carPoint),{vehicle:null})
 return {m,p,car,tick,skip,act,now:()=>now}
}

test('El pastor da diez segundos al descubrirte, basta huir a pie con la oveja',()=>{
 for(const success of [false,true]){
  const {m,p,tick,act,now}=run()
  Object.assign(p,at(FLOCK[0]))
  tick()
  assert.equal(m.alertAt,now())
  assert.equal(m.dogAttackAt,undefined)
  assert.ok(act())
  assert.equal(m.sheep,0)
  assert.ok(lamb.handsBusy(m))
  if(success)Object.assign(p,at(carPoint))
  tick(9999)
  if(success){
   assert.equal(m.escapedAt,now())
   tick(5000)
   assert.equal(m.phase,'carry')
  }else{
   assert.equal(tick(1),'failed')
   assert.equal(m.reason,'shepherd')
  }
 }
})

test('Individual · el perro persigue, muerde y bloquea la recogida. Un tiro real lo detiene y alerta al pastor',()=>{
 for(const shoot of [false,true]){
  const {m,p,tick,act,now}=run()
  Object.assign(p,at(FLOCK[7]))
  tick()
  assert.equal(m.dogAttackAt,now())
  assert.ok(!act())
  const moves=[]
  for(let i=0;i<40;i++)moves.push(tick(50))
  assert.equal(moves.filter(x=>x==='bite').length,1)
  if(!shoot){
   assert.equal(tick(3000),'failed')
   assert.equal(m.reason,'dog')
   continue
  }
  const dogs=lamb.dogs(m,now(),map.ground),o={...p,y:p.y+1.62},dog=dogs[0]
  const d=shotDirection(Math.atan2(o.x-dog.x,o.z-dog.z),Math.atan2(dog.y+.48-o.y,Math.hypot(o.x-dog.x,o.z-dog.z)))
  const limit=map.rayLimit(o.x,o.y,o.z,d.x,d.y,d.z,100,false)
  const result=traceShot(o,d,limit,[],[],dogs)
  assert.equal(result.zone,'dog')
  assert.ok(lamb.killDog(m,now()))
  assert.ok(!lamb.killDog(m,now()))
  assert.ok(!lamb.dogs(m,now(),map.ground))
  assert.ok(m.alertAt!=null)
  assert.ok(act())
  assert.equal(m.sheep,7)
 }
})

for(const fined of [false,true])test('Individual · '+(fined?'Correos con multa':'N-322 sin multa')+', cocina y fiesta',()=>{
 const {m,p,car,tick,skip,act,now}=run()
 p.stance='crouch'
 Object.assign(p,at(FLOCK[0]))
 tick(660000)
 assert.ok(act())
 assert.ok(!act())
 Object.assign(p,at(lamb.tailgate(car)))
 tick()
 assert.equal(m.alertAt,undefined)
 assert.ok(act())
 assert.equal(car.fill,1)
 p.vehicle=car
 Object.assign(car,at(fined?STOP:{x:roadX(STOP.z),z:STOP.z}))
 if(fined){
  assert.equal(tick(),'film')
  assert.equal(m.phase,'stop')
  assert.equal(skip(),'resume')
  tick()
 }else tick()
 assert.equal(m.phase,'return')
 assert.equal(!!m.fined,fined)
 Object.assign(car,PARK,{speed:6,steer:.1})
 assert.equal(tick(),'film')
 assert.equal(m.phase,'handoff')
 assert.ok(lamb.isFilm(m.phase))
 assert.equal(car.speed,0)
 assert.equal(car.steer,0)
 assert.equal(car.fill,0)
 assert.ok(!act())
 if(fined)assert.equal(skip(),'resume')
 else{
  tick(7999)
  assert.equal(m.phase,'handoff')
  assert.equal(tick(1),'resume')
 }
 assert.equal(m.phase,'wood')
 assert.equal(p.vehicle,car)
 assert.equal(!!m.fined,fined)
 assert.ok(!act())
 p.vehicle=null
 assert.deepEqual(Object.keys(DURATIONS),['wood','logs','fire','oil','garlic','meat','salt',
  'stir1','stir2','wine','stir3','stir4','pan','carryPan'])
 assert.deepEqual([DURATIONS.wine,DURATIONS.stir3,DURATIONS.stir4],[4200,3300,3500])
 for(const [phase,duration] of Object.entries(DURATIONS)){
  assert.equal(m.phase,phase)
  assert.equal(car.fill,0)
  if(phase==='wine'||phase==='stir3'||phase==='stir4'){
   Object.assign(p,at(lamb.tailgate(car)))
   assert.ok(!act())
   skip()
   assert.equal(m.phase,phase)
  }
  Object.assign(p,at(phase==='wood'?WOOD:phase==='carryPan'?lamb.tailgate(car):FIRE))
  assert.ok(act())
  assert.equal(m.actionAt,now())
  assert.ok(!act())
  if(fined)assert.equal(skip(),'resume')
  else{
   tick(duration-1)
   assert.equal(m.phase,phase)
   assert.equal(tick(1),'resume')
  }
 }
 assert.equal(car.fill,2)
 assert.equal(m.phase,'deliver')
 Object.assign(car,BAR)
 tick()
 assert.equal(m.phase,'deliver')
 p.vehicle=car
 assert.equal(tick(),'outro')
 assert.equal(m.deliveredAt,now())
 assert.equal(m.phase,'thanks')
 const duration=dialogue[fined?'fined':'thanks'].at(-1)[1]*1000
 tick(duration-1)
 assert.equal(m.phase,'thanks')
 assert.equal(tick(1),'film')
 assert.equal(m.phase,'party')
 tick(partySeconds*1000-1)
 assert.equal(m.phase,'party')
 assert.equal(tick(1),'complete')
 assert.equal(tick(),undefined)
})
