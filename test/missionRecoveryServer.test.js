import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {distance} from '../shared/catalog.js'
import {START as FIELD,fieldPoint} from '../shared/mowing.js'
import {START,LOAD,DROP,LIMIT_MS} from '../shared/forage.js'

function room(duel=false){
 const results=[]
 const m=new Match({now:100000,crowd:false,tell:(id,event,value)=>{
  if(event==='missionResult')results.push(value)
 }})
 const a=m.join({id:'a',name:'Ana'},'pc',duel?'red':undefined)
 const b=m.join({id:'b',name:'Bea'},'mobile',duel?'blue':undefined)
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const act=(p,type,data={})=>m.action(p,{type,...data})
 const board=(p,c)=>{
  const side=c.mower?1.26:c.mini?1.35:1.65
  Object.assign(p,{x:c.x+side*Math.cos(c.yaw),z:c.z-side*Math.sin(c.yaw),y:c.y})
  act(p,'enter',{id:c.id})
  assert.equal(p.vehicle,c)
 }
 const drive=mission=>{
  Object.assign(a,mission===m.mowing?FIELD:START,{shieldUntil:0})
  Object.assign(b,mission===m.mowing?START:FIELD)
  act(a,mission===m.mowing?'missionStart':'forageStart')
  act(a,'missionSkip')
  tick()
  board(a,mission.car)
  tick()
  return mission.car
 }
 const progress=()=>{
  const {started,since,phase,carId,cut,count,drivingAt,callAt}=m.privateState(a).mission
  return {started,since,phase,carId,cut,count,drivingAt,callAt,fill:a.vehicle.fill,
   integrity:a.vehicle.integrity,wallet:a.wallet,level:a.level}
 }
 const recover=c=>{
  const from=m.carState(c),before=progress()
  const others=()=>m.cars.filter(v=>v!==c).map(v=>m.carState(v))
  const parked=others()
  act(a,'missionRecover',{...DROP,id:m.cars[0].id})
  assert.ok(distance(from,c)>0&&distance(from,c)<20)
  assert.equal(a.vehicle,c)
  assert.equal(c.driver,a.id)
  assert.deepEqual([a.x,a.y,a.z,c.speed,c.steer],[c.x,c.y,c.z,0,0])
  assert.equal(m.publicState(a).vehicle,c.id)
  assert.deepEqual(others(),parked)
  assert.deepEqual(progress(),before)
  assert.deepEqual(results,[])
 }
 return {m,a,b,act,tick,board,drive,progress,recover,results}
}

test('La mini se recoloca con la paja y el daño originales sin renovar los diez minutos',()=>{
 const {m,a,drive,act,tick,recover,results}=room()
 const car=drive(m.forage)
 Object.assign(car,LOAD,{speed:1,integrity:61})
 tick()
 act(a,'forageLoad')
 assert.equal(car.fill,1)
 assert.equal(m.forage.run.phase,'return')
 const deadline=m.forage.run.started+LIMIT_MS
 recover(car)
 tick(deadline-m.now-1)
 assert.equal(a.vehicle,car)
 assert.deepEqual(results,[])
 tick(1)
 assert.ok(!m.forage.owner&&!a.vehicle&&!m.cars.includes(car))
 assert.deepEqual(results,[{kind:'forage',timeout:true}])
})

test('Recolocar el cortacésped no siega sectores nuevos y exige esperar cinco segundos entre usos',()=>{
 const {m,a,drive,act,tick,progress,recover}=room()
 const car=drive(m.mowing)
 Object.assign(car,fieldPoint(0,0),{speed:1.6})
 tick()
 const before=progress()
 assert.ok(before.count>0&&before.fill>0)
 for(const speed of [1.01,-1.01]){
  car.speed=speed
  const moving={...car}
  act(a,'missionRecover')
  assert.deepEqual(car,moving)
 }
 Object.assign(car,{speed:.4,steer:.45})
 recover(car)
 tick(4999)
 assert.deepEqual(progress(),before)
 const parked=m.carState(car)
 act(a,'missionRecover')
 assert.deepEqual(m.carState(car),parked)
 tick(1)
 recover(car)
 tick()
 assert.deepEqual(progress(),before)
})

test('La mini prestada no se puede recolocar ni desde otro coche ni por el conductor ajeno a la misión',()=>{
 const {m,a,b,drive,board,act}=room()
 const mini=drive(m.forage)
 act(a,'exit')
 board(b,mini)
 const before={...mini}
 act(b,'missionRecover')
 act(a,'missionRecover',{id:mini.id})
 board(a,m.cars[0])
 const other={...a.vehicle}
 act(a,'missionRecover',{id:mini.id})
 assert.deepEqual(a.vehicle,other)
 assert.deepEqual(mini,before)
 assert.equal(m.forage.owner,a)
 assert.equal(b.vehicle,mini)
})

test('Duelo por equipos ignora la petición de restablecer vehículo de misión',()=>{
 const {m,a,board,act}=room(true)
 board(a,m.cars[0])
 const before={...a.vehicle}
 act(a,'missionRecover')
 assert.deepEqual(a.vehicle,before)
})
