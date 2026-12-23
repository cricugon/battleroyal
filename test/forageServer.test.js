import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {RESPAWN,distance} from '../shared/catalog.js'
import {START as FIELD} from '../shared/mowing.js'
import {START,START_RADIUS,MINI,LOAD,DROP,LIMIT_MS,INTRO_MS,OUTRO_MS} from '../shared/forage.js'

function room(options={},duel=false){
 const events=[]
 const m=new Match({now:100000,crowd:false,...options,
  emit:(event,value)=>events.push({event,value}),tell:(id,event,value)=>events.push({id,event,value})})
 const a=m.join({id:'a',name:'Ana'},'pc',duel?'red':undefined)
 const b=m.join({id:'b',name:'Bea'},'mobile',duel?'blue':undefined)
 for(const p of [a,b])Object.assign(p,FIELD,{shieldUntil:0})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const act=(p,type,data={})=>m.action(p,{type,...data})
 const start=p=>{Object.assign(p,START);act(p,'forageStart')}
 const board=(p,c)=>{
  Object.assign(p,{x:c.x+1.35*Math.cos(c.yaw),z:c.z-1.35*Math.sin(c.yaw),y:c.y})
  act(p,'enter',{id:c.id})
 }
 const drive=()=>{
  start(a)
  act(a,'missionSkip')
  tick()
  const c=m.forage.car
  board(a,c)
  assert.equal(a.vehicle,c)
  tick()
  return c
 }
 const results=()=>events.filter(e=>e.event==='missionResult')
 return {m,a,b,start,board,drive,tick,act,events,results}
}

test('El Caballista requiere estar junto a la puerta y confirmar. Reserva independiente del campo, solo en Todos contra todos',()=>{
 const duel=room({},true)
 duel.start(duel.a)
 assert.ok(!duel.m.forage.owner)
 const {m,a,b,start,act,tick}=room()
 act(a,'forageStart',START)
 Object.assign(a,START)
 tick()
 assert.ok(!m.forage.owner)
 start(a)
 start(b)
 assert.equal(m.forage.owner,a)
 assert.equal(m.privateState(a).mission.kind,'forage')
 assert.equal(m.privateState(b).forageBusy,true)
 assert.equal(m.publicState(a).cinematic,true)
 assert.equal(m.publicState(a).mission,undefined)
 assert.equal(m.eliminate(a,b,'knife'),false)
 act(b,'missionSkip')
 tick(INTRO_MS-1)
 assert.ok(!m.forage.car)
 tick(1)
 assert.ok(!a.cinematic)
 assert.equal(distance(m.forage.car,MINI),0)
 Object.assign(a,FIELD)
 act(a,'missionStart')
 assert.ok(!m.mowing.owner)
 Object.assign(b,FIELD)
 act(b,'missionStart')
 assert.equal(m.mowing.owner,b)
 assert.equal(m.privateState(a).missionBusy,true)
 assert.equal(m.privateState(b).mission.phase,'intro')
 act(a,'missionCancel')
 assert.ok(!m.forage.owner&&!m.cars.some(c=>c.mini))
 assert.equal(m.mowing.owner,b)
})

test('La primera subida se reserva al participante. Un segundo conductor no puede cargar ni validar la misión',()=>{
 const {m,a,b,start,tick,board,act,events}=room()
 start(a)
 tick(INTRO_MS)
 const car=m.forage.car
 assert.equal(m.carState(car).owner,a.id)
 board(b,car)
 assert.ok(!b.vehicle)
 assert.match(events.at(-1).value,/Mini reservada/)
 board(a,car)
 tick()
 assert.equal(m.carState(car).owner,null)
 act(a,'exit')
 board(b,car)
 assert.equal(b.vehicle,car)
 Object.assign(car,LOAD,{speed:1})
 tick()
 act(b,'forageLoad')
 act(a,'forageLoad')
 assert.equal(car.fill,0)
 assert.equal(m.forage.run.callAt,undefined)
 assert.equal(m.forage.run.drivingAt,undefined)
 m.disconnect(a)
 assert.ok(!b.vehicle&&!m.forage.owner&&!m.cars.includes(car))
})

test('La paja sigue visible al cambiar de conductor y solo el participante puede descargar y saltar el desenlace',()=>{
 const {m,a,b,drive,tick,board,act,events}=room()
 const car=drive()
 Object.assign(car,LOAD)
 act(a,'forageLoad')
 assert.equal(m.privateState(a).fill,1)
 act(a,'exit')
 assert.equal(events.at(-1).value.fill,1)
 board(b,car)
 assert.equal(m.publicState(b).fill,1)
 Object.assign(car,DROP)
 act(b,'forageUnload')
 assert.equal(car.fill,1)
 act(b,'exit')
 board(a,car)
 assert.equal(m.publicState(a).fill,1)
 act(a,'forageUnload')
 act(b,'missionSkip')
 tick()
 assert.ok(a.cinematic)
 act(a,'missionSkip')
 tick()
 assert.ok(!a.cinematic&&!m.forage.owner)
})

// Pasos de la mini por ambas rutas de subida a las cuadras.
const calvario={x:124,y:49.14,z:-698,yaw:.062}
const bolea={x:26.2,y:49.32,z:-710,yaw:0}
function loadedMini(){
 const r=room(),car=r.drive()
 Object.assign(car,LOAD)
 r.act(r.a,'forageLoad')
 assert.equal(r.m.forage.run.phase,'return')
 return {...r,car}
}

for(const [site,point] of Object.entries({calvario,bolea})){
 test('Una sola emboscada al participante al regresar por '+(site==='calvario'?'el Calvario':'Bolea'),()=>{
  const {m,a,b,car,tick}=loadedMini()
  a.armor=50
  Object.assign(car,point)
  tick(30000)
  const start=m.now
  assert.equal(m.privateState(a).mission.ambushSite,site)
  assert.equal(m.privateState(b).mission,undefined)
  for(const [age,shots] of [[749,0],[750,1],[1319,1],[1320,2],[1949,2],[1950,3]]){
   tick(start+age-m.now)
   const state=m.privateState(a)
   assert.equal(state.mission.ambushShots,shots)
   assert.equal(state.hp,100-8*shots)
   assert.ok(!state.cinematic&&!state.dead)
  }
  Object.assign(car,site==='calvario'?bolea:calvario)
  tick(30000)
  tick(2500)
  assert.equal(m.forage.run.ambushAt,start)
  assert.equal(m.forage.run.ambushSite,site)
  assert.deepEqual([a.hp,a.armor,b.hp,car.integrity,car.fill],[76,50,100,100,1])
  assert.equal(a.vehicle,car)
 })
}

test('Javier ignora la ida y no dispara si otro jugador conduce la mini cargada',()=>{
 const {m,a,b,drive,tick,act,board}=room()
 const car=drive()
 Object.assign(car,calvario)
 tick()
 tick(2500)
 assert.equal(m.forage.run.ambushAt,undefined)
 Object.assign(car,LOAD)
 act(a,'forageLoad')
 act(a,'exit')
 board(b,car)
 assert.equal(b.vehicle,car)
 Object.assign(car,bolea)
 tick(30000)
 tick(2500)
 assert.equal(m.forage.run.ambushAt,undefined)
 assert.deepEqual([a.hp,b.hp,car.fill],[100,100,1])
})

test('La ráfaga deja un punto de vida. Una baja en combate reinicia la emboscada',()=>{
 const {m,a,b,car,tick}=loadedMini()
 a.hp=7
 Object.assign(car,calvario)
 tick(30000)
 tick(2000)
 assert.equal(a.hp,1)
 assert.ok(!a.dead&&!a.deaths&&!b.kills)
 assert.equal(a.vehicle,car)
 assert.ok(m.damage(a,b,'pistol',b.life,{amount:1}))
 assert.ok(a.dead&&b.kills===1)
 tick(RESPAWN)
 const state=m.privateState(a)
 assert.equal(state.hp,100)
 assert.equal(state.mission.phase,'intro')
 assert.equal(state.mission.ambushAt,undefined)
})

for(const action of ['exit','forageUnload']){
 test('Se interrumpen los disparos al '+(action==='exit'?'bajar de la mini':'entregar la paja'),()=>{
  const {a,car,tick,act,board}=loadedMini()
  Object.assign(car,calvario)
  tick(30000)
  tick(750)
  assert.equal(a.hp,92)
  if(action==='forageUnload')Object.assign(car,DROP)
  act(a,action)
  assert.ok(!a.vehicle)
  tick(100)
  if(action==='exit'){
   board(a,car)
   assert.equal(a.vehicle,car)
  }else assert.ok(a.cinematic)
  tick(2000)
  assert.equal(a.hp,92)
 })
}

test('Las frases se disparan una vez al conducir y al acercarse. Entregar a 9:59,999 congela la marca y la escena completa paga una vez',async()=>{
 const paid=[]
 const {m,a,b,tick,drive,act,results}=room({publicRewards:{
  async forage(id,now,token,elapsed){
   paid.push({id,elapsed})
   return {coins:10,amount:10,day:1,reward:{coins:10,xp:80,first:true,level:2,elapsed}}
  }
 }})
 const deadline=m.now+LIMIT_MS
 const car=drive(),run=m.forage.run
 assert.equal(run.phase,'load')
 assert.equal(run.drivingAt,undefined)
 act(a,'forageLoad',LOAD)
 assert.equal(car.fill,0)
 car.speed=2
 tick()
 const moving=m.now
 assert.equal(run.drivingAt,moving)
 Object.assign(car,LOAD,{x:LOAD.x+66})
 tick()
 assert.equal(run.callAt,undefined)
 Object.assign(car,LOAD,{x:LOAD.x+64})
 tick()
 const phone=m.now
 assert.equal(run.callAt,phone)
 Object.assign(car,LOAD,{speed:0})
 tick()
 act(a,'forageUnload')
 assert.equal(run.phase,'load')
 act(a,'forageLoad')
 assert.equal(run.phase,'return')
 assert.equal(m.publicState(a).fill,1)
 assert.equal(run.drivingAt,moving)
 assert.equal(run.callAt,phone)
 act(a,'forageUnload',DROP)
 assert.equal(run.phase,'return')
 Object.assign(car,DROP)
 tick(deadline-m.now-1)
 act(a,'forageUnload')
 assert.equal(run.phase,'outro')
 assert.ok(!a.vehicle&&!m.cars.includes(car)&&a.cinematic)
 assert.equal(m.eliminate(a,b,'vehicle'),false)
 tick(OUTRO_MS-1)
 assert.equal(paid.length,0)
 tick(1)
 act(a,'missionSkip')
 tick()
 await m.publicCoins.flush()
 assert.deepEqual(paid,[{id:a.id,elapsed:LIMIT_MS-1}])
 assert.equal(results()[0].value.kind,'forage')
 assert.equal(a.wallet,10)
 assert.equal(a.level,2)
 assert.ok(!a.cinematic&&!m.forage.owner)
})

test('Tras morir se libera la mini durante dos minutos. Reiniciar no renueva el plazo ni conserva la paja o los diálogos',()=>{
 const {m,a,b,drive,tick,board,act,results}=room()
 const began=m.now
 const old=drive()
 Object.assign(old,LOAD,{speed:1})
 tick()
 act(a,'forageLoad')
 assert.equal(old.fill,1)
 m.eliminate(a,b,'knife')
 const expires=m.now+120000
 assert.ok(a.dead&&!m.forage.owner)
 board(b,old)
 assert.equal(b.vehicle,old)
 tick(RESPAWN)
 const run=m.privateState(a).mission
 assert.ok(a.cinematic&&distance(a,START)<=START_RADIUS)
 assert.equal(run.started,began)
 assert.equal(run.callAt,undefined)
 assert.equal(run.drivingAt,undefined)
 tick(INTRO_MS)
 const fresh=m.forage.car
 assert.notEqual(fresh.id,old.id)
 assert.equal(fresh.fill,0)
 tick(expires-m.now-1)
 assert.equal(b.vehicle,old)
 tick(1)
 assert.ok(!b.vehicle&&!m.cars.includes(old))
 board(a,fresh)
 tick(began+LIMIT_MS-m.now-1)
 assert.equal(a.vehicle,fresh)
 tick(1)
 assert.ok(!a.vehicle&&!m.forage.owner&&!m.cars.includes(fresh))
 assert.deepEqual(results(),[{id:a.id,event:'missionResult',value:{kind:'forage',timeout:true}}])
})

test('Una baja antes de subir permite que otra persona tome el turno y conduzca la mini abandonada',()=>{
 const {m,a,b,start,board,tick,act}=room()
 start(a)
 tick(INTRO_MS)
 const old=m.forage.car
 m.eliminate(a,b,'knife')
 assert.equal(old.owner,null)
 start(b)
 tick(RESPAWN)
 assert.ok(!a.dead&&!a.cinematic&&m.privateState(a).forageBusy)
 assert.equal(m.forage.owner,b)
 tick(INTRO_MS)
 assert.ok(distance(old,m.forage.car)>4)
 board(b,old)
 assert.equal(b.vehicle,old)
 Object.assign(old,LOAD)
 tick()
 act(b,'forageLoad')
 assert.equal(old.fill,0)
 assert.equal(m.forage.run.phase,'board')
})

test('Destruir la mini tampoco amplía el plazo. Al vencer se libera la puerta incluso durante el nuevo inicio',()=>{
 const {m,a,b,start,tick,results}=room()
 start(a)
 tick(LIMIT_MS-100)
 m.harmCar(m.forage.car,2000,b)
 tick()
 assert.ok(a.cinematic)
 tick(75)
 assert.ok(!a.cinematic&&!m.forage.owner)
 assert.equal(results().length,1)
 start(b)
 assert.equal(m.forage.owner,b)
})
