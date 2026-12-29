import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {START,TREE_VIEW} from '../shared/birdSite.js'
import {groves,vegaEntry} from '../shared/vega.js'
import {vegaTurn,townReturn} from '../shared/vegaTravel.js'
import {scenes,filmMs,GOAL,entrance} from '../shared/woodLesson.js'
import {CHOP_MS,HIT_MS} from '../shared/poplar.js'

function game(done=true,duel=false){
 const results=[]
 const m=new Match({now:100000,crowd:false,duel,publicRewards:{
  async wood(id,now,token,elapsed){
   results.push({id,elapsed})
   return {coins:0,day:1,reward:{kind:'wood',first:true,coins:0,xp:80,level:2,elapsed}}
  }
 }})
 const user={id:'c'.repeat(24),name:'Carlos',fishingDone:true,crayfishDone:true,birdsDone:done,
  birdGear:{birds:[],cages:1,bait:0}}
 const p=m.join(user,'desktop',duel?'red':undefined)
 Object.assign(p,START,{shieldUntil:0})
 const act=type=>m.action(p,{type})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const here=tree=>Object.assign(p,{x:tree.x+1.1,y:0,z:tree.z,yaw:Math.PI/2})
 let logs=0
 if(m.wood)m.wood.bank={async hit(id,user,at,yaw,gift){
  assert.equal(user,p.id)
  const hits=(m.wood.trees[id]?.hits??0)+1
  assert.ok(hits<=10)
  m.wood.trees[id]={hits,at,yaw}
  return {logs:++logs,rev:logs,bench:gift}
 }}
 const cut=async()=>{
  act('woodChop')
  assert.ok(p.swing)
  assert.deepEqual(m.publicState(p).farmGesture,{action:'chop',started:p.swing.since,id:p.swing.id})
  assert.equal(m.publicState(p).wood,undefined)
  act('woodChop')
  tick(HIT_MS)
  await Promise.resolve()
  tick(CHOP_MS-HIT_MS)
  assert.ok(!p.swing)
 }
 return {m,p,user,act,tick,here,cut,results}
}

test('Chopera libre · exige misión terminada y hacha propia al empezar y al impactar',()=>{
 const {m,p,act,tick,here}=game()
 here(groves[1].trees[0])
 p.wood.bench=true
 for(const [woodDone,axe] of [[false,false],[false,true],[true,false]]){
  Object.assign(p,{woodDone,axe})
  act('woodChop')
  assert.ok(!p.swing)
 }
 p.axe=true
 act('woodChop')
 assert.ok(p.swing)
 p.axe=false
 tick(CHOP_MS)
 assert.deepEqual(m.wood.trees,{})
 assert.ok(!p.wood.logs)
})

test('Chopera libre · sin huerta, apuntar otra vez al impactar y solo diez abonos',async()=>{
 const {m,p,act,tick,cut,here}=game(false)
 act('woodStart')
 assert.equal(p.woodRun,undefined)
 Object.assign(p,{woodDone:true,axe:true})
 assert.equal(m.privateState(p).axe,true)
 assert.equal(m.publicState(p).axe,undefined)
 here(groves[1].trees[0])
 p.stance='prone'
 act('woodChop')
 assert.ok(!p.swing)
 p.stance='stand'
 act('woodChop')
 p.yaw=-Math.PI/2
 tick(CHOP_MS)
 assert.ok(!p.wood?.logs)
 p.yaw=Math.PI/2
 for(let n=1;n<=10;n++){
  await cut()
  assert.equal(m.privateState(p).wood.logs,n)
  assert.equal(p.wood.bench,false)
 }
 act('woodChop')
 assert.equal(p.swing,undefined)
 const duel=game(true,true)
 assert.equal(duel.m.wood,undefined)
 duel.act('woodStart')
 duel.here(groves[0].trees[0])
 duel.act('woodChop')
 assert.ok(!duel.p.woodRun&&!duel.p.swing)
})

for(const skip of [true,false])test('Más madera · ida, dos chopos, leñero y regreso '+(skip?'saltando':'sin saltar'),async()=>{
 const {m,p,act,tick,cut,here,results}=game()
 const film=phase=>{
  assert.equal(m.privateState(p).mission.phase,phase)
  assert.ok(p.cinematic)
  assert.equal(m.eliminate(p),false)
  for(const [a,b,,line] of scenes[phase])assert.ok(b-a>line.length/10+2)
  if(skip)act('missionSkip')
  tick(skip?25:filmMs(phase))
 }
 act('woodStart')
 const car=p.woodCar
 assert.ok(car?.woodTrip)
 film('intro')
 assert.equal(p.woodRun.phase,'travel')
 assert.equal(car.nico,true)
 assert.equal(m.wood.canTravel(p,'vega'),false)
 m.mount(p,car)
 assert.ok(m.wood.canTravel(p,'vega'))
 assert.equal(m.wood.canTravel(p,'town'),false)
 const drive=pos=>{Object.assign(car,pos);m.seat(p,car);tick()}
 drive(vegaTurn)
 drive(vegaEntry)
 assert.equal(p.woodRun.phase,'drive')
 const grove=groves[0],gate=entrance(grove)
 drive({...gate,x:4000})
 m.park(p,true)
 Object.assign(p,gate)
 tick()
 assert.equal(car.nico,false)
 film('lesson')
 m.mount(p,car)
 assert.equal(p.vehicle,null)
 for(let i=0;i<GOAL;i++){
  here(grove.trees[Math.floor(i/10)])
  await cut()
  assert.equal(p.woodRun.cut,i+1)
 }
 assert.ok(p.wood.bench)
 assert.deepEqual(Object.values(m.wood.trees).map(t=>t.hits),[10,10])
 here(grove.trees[5])
 act('woodChop')
 assert.ok(!p.swing)
 tick(3000)
 film('gift')
 m.wood.crafted(p,'shed')
 assert.equal(p.woodRun.phase,'craft')
 m.wood.crafted(p,'rack')
 film('made')
 assert.ok(car.nico)
 m.mount(p,car)
 assert.ok(m.wood.canTravel(p,'town'))
 drive(townReturn)
 assert.equal(p.woodRun.phase,'home')
 drive(p.woodRun.park)
 film('outro')
 assert.equal(m.privateState(p).woodSaving,true)
 await m.publicCoins.flush()
 assert.equal(p.x,TREE_VIEW.x)
 assert.ok(!p.woodRun&&!p.cinematic&&!p.vehicle&&p.woodDone)
 assert.ok(!m.cars.includes(car))
 assert.equal(results.length,1)
 assert.ok(results[0].elapsed>GOAL*CHOP_MS)
 Object.assign(p,START)
 act('woodStart')
 assert.ok(!p.woodRun&&!p.woodCar)
 assert.equal(m.privateState(p).woodDone,true)
 // El hacha prestada no se conserva tras el regreso.
 here(grove.trees[5])
 assert.ok(!m.privateState(p).axe)
 act('woodChop')
 assert.ok(!p.swing)
 p.axe=true
 await cut()
 assert.equal(p.wood.logs,21)
})

test('Más madera · prioridad de aves, muerte, préstamo de dos minutos y cancelación',()=>{
 const {m,p,act,tick}=game()
 p.birdGear.birds.push({id:'ave'})
 act('woodStart')
 assert.ok(!p.woodRun)
 p.birdGear.birds.length=0
 act('woodStart')
 const car=p.woodCar
 act('missionSkip')
 tick()
 m.mount(p,car)
 m.eliminate(p)
 assert.equal(p.dead,true)
 assert.ok(!p.woodRun)
 assert.equal(car.owner,null)
 assert.equal(car.expiresAt,m.now+120000)
 tick(5500)
 assert.equal(p.woodRun.phase,'intro')
 const other=p.woodCar
 assert.notEqual(other,car)
 act('missionSkip')
 tick()
 act('missionCancel')
 assert.ok(!m.cars.includes(other)&&m.cars.includes(car))
 tick(120000)
 assert.ok(!m.cars.includes(car))
 assert.ok(!p.woodDone)
 Object.assign(p,START)
 act('woodStart')
 assert.equal(p.woodRun.phase,'intro')
})

test('Más madera · conseguir la mesa y el leñero sin terminar permite volver a intentarlo',()=>{
 const {m,p,user}=game()
 m.disconnect(p)
 const wood={bench:true,logs:7,rack:1,armory:0,shed:0,rev:28}
 const back=m.join({...user,wood})
 Object.assign(back,START)
 m.action(back,{type:'woodStart'})
 assert.equal(back.woodRun.phase,'intro')
 m.disconnect(back)
 const done=m.join({...user,wood,woodDone:true})
 Object.assign(done,START)
 m.action(done,{type:'woodStart'})
 assert.ok(!done.woodRun&&!done.woodCar)
 assert.deepEqual(done.wood,wood)
 assert.equal(m.privateState(done).woodDone,true)
})

test('Más madera · reconectar mientras se guarda bloquea el reinicio hasta conocer el resultado',async()=>{
 for(const error of [undefined,'completed','locked']){
  const {m,p,user}=game()
  let finish
  m.publicCoins.store.wood=()=>new Promise(resolve=>{finish=resolve})
  m.publicCoins.mission(p,150000,'wood')
  m.disconnect(p)
  m.leave(p)
  const back=m.join(user)
  assert.notEqual(back,p)
  Object.assign(back,START)
  assert.equal(m.privateState(back).woodSaving,true)
  m.action(back,{type:'woodStart'})
  assert.ok(!back.woodRun)
  finish({coins:0,day:1,reward:error?{error}:{coins:0,xp:80,level:2,elapsed:150000}})
  await m.publicCoins.flush()
  assert.ok(!m.privateState(back).woodSaving)
  assert.equal(!!back.woodDone,error!=='locked')
  m.action(back,{type:'woodStart'})
  assert.equal(!!back.woodRun,error==='locked')
 }
})
