import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {START,TREE_VIEW} from '../shared/birdSite.js'
import {vegaEntry,canMoveVega,plotAt} from '../shared/vega.js'
import {vegaTurn,townReturn} from '../shared/vegaTravel.js'
import {DEMO,GOAL,scenes,filmMs,CHORE_MS,henAside} from '../shared/henLesson.js'
import {coopTask} from '../shared/coop.js'

function game(done=true,owned=['V01'],duel=false){
 const results=[]
 const m=new Match({now:100000,crowd:false,duel,publicRewards:{
  async hens(id,now,token,elapsed){
   results.push({id,elapsed})
   return {coins:0,day:1,reward:{kind:'hens',first:true,coins:0,xp:80,level:2,elapsed}}
  }
 }})
 const p=m.join({id:'c'.repeat(24),name:'Carlos',fishingDone:true,crayfishDone:true,birdsDone:true,woodDone:done,
  vegaOwned:owned,birdGear:{birds:[],cages:1,bait:0},level:1},'desktop',duel?'red':undefined)
 Object.assign(p,START,{shieldUntil:0})
 const act=(type,index)=>m.action(p,{type,index})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const drive=pos=>{Object.assign(p.woodCar,pos);m.seat(p,p.woodCar);tick()}
 return {m,p,act,tick,drive,results}
}

test('La cuenta de la vieja · requiere la lección anterior, huerta y acercarse al árbol, sin nivel de fabricación',()=>{
 for(const args of [[false], [true,[]], [true,['V01'],true]]){
  const {act,p}=game(...args)
  act('hensStart')
  assert.ok(!p.woodRun)
 }
 const {act,p,m}=game()
 p.x+=10
 act('hensStart')
 assert.ok(!p.woodRun)
 Object.assign(p,START)
 p.birdGear.birds.push({id:'jilguero'})
 act('hensStart')
 assert.ok(!p.woodRun)
 p.birdSellAt=m.now+1000
 act('hensStart')
 assert.equal(p.woodRun.kind,'hens')
 assert.equal(m.publicState(p).hensDone,undefined)
})

test('La cuenta de la vieja · al volver con la lección completada se conserva la cría y se bloquea otro inicio',()=>{
 const {m,p,results}=game()
 m.disconnect(p)
 const back=m.join({id:p.id,name:p.name,crayfishDone:true,birdsDone:true,woodDone:true,hensDone:true,
  vegaOwned:['V01'],henStock:{feed:7,eggs:3,value:23}},'desktop')
 Object.assign(back,START)
 m.action(back,{type:'hensStart'})
 assert.ok(!back.woodRun&&!back.woodCar)
 assert.equal(m.privateState(back).hensDone,true)
 assert.equal(m.privateState(back).henStock.eggs,3)
 assert.deepEqual(results,[])
})

test('La cuenta de la vieja · desde el camino se llega a pie a las tres tareas sin cruzar vallas ni huertas',()=>{
 const p={...vegaEntry,woodRun:{kind:'hens',demo:DEMO}}
 function walk(x,z){
  const steps=Math.ceil(Math.hypot(p.x-x,p.z-z)/.1)
  for(let n=steps;n>0;n--){
   const nextX=p.x+(x-p.x)/n,nextZ=p.z+(z-p.z)/n
   assert.equal(canMoveVega(p,nextX,nextZ),true,'Paso por '+nextX+' '+nextZ)
   assert.ok(!plotAt(nextX,nextZ))
   Object.assign(p,{x:nextX,z:nextZ})
  }
 }
 walk(vegaEntry.x,GOAL.z)
 walk(GOAL.x,GOAL.z)
 for(const i of [0,1,2]){
  const at=coopTask(DEMO,i)
  walk(DEMO.x,at.z)
  walk(at.x,at.z)
  walk(DEMO.x,at.z)
 }
 walk(GOAL.x,GOAL.z)
 walk(vegaEntry.x,GOAL.z)
})

for(const skip of [true,false])test('La cuenta de la vieja · viaje, tareas simuladas y cierre definitivo '+(skip?'saltando':'sin saltar'),async()=>{
 const {m,p,act,tick,drive,results}=game()
 const film=phase=>{
  assert.equal(m.privateState(p).mission.phase,phase)
  assert.ok(p.cinematic)
  assert.equal(m.eliminate(p),false)
  for(const [a,b,,text] of scenes[phase]??[])assert.ok(b-a>text.length/10+2)
  if(skip)act('missionSkip')
  tick(skip?25:filmMs(phase))
 }
 const stock=structuredClone(p.wood)
 act('hensStart')
 const car=p.woodCar
 assert.ok(car?.woodTrip)
 film('intro')
 assert.equal(m.wood.canTravel(p,'vega'),false)
 m.mount(p,car)
 assert.ok(m.wood.canTravel(p,'vega'))
 drive(vegaTurn)
 assert.match(henAside(p.woodRun,m.now+1700,{vehicle:car.id}).text,/Huertas/)
 drive(vegaEntry)
 assert.equal(p.woodRun.phase,'drive')
 assert.deepEqual(m.privateState(p).mission.demo,DEMO)
 m.park(p,true)
 tick()
 assert.equal(p.woodRun.phase,'drive')
 Object.assign(p,GOAL)
 tick()
 film('lesson')
 assert.equal(m.wood.canTravel(p,'town'),false)
 m.mount(p,car)
 assert.ok(!p.vehicle)
 for(let i=0;i<3;i++){
  act('hensAct',i)
  assert.equal(p.woodRun.phase,'work')
  Object.assign(p,coopTask(DEMO,i))
  act('hensAct',(i+1)%3)
  assert.equal(p.woodRun.phase,'work')
  act('hensAct',i)
  act('hensAct',i)
  assert.equal(p.woodRun.index,i)
  assert.equal(filmMs('task'),CHORE_MS)
  film('task')
  film(['water','eggs','made'][i])
 }
 assert.equal(p.woodRun.phase,'return')
 assert.deepEqual(p.wood,stock)
 assert.ok(!p.hensDone)
 assert.equal(results.length,0)
 m.mount(p,car)
 tick()
 assert.equal(p.woodRun.demo,undefined)
 assert.ok(m.wood.canTravel(p,'town'))
 drive(townReturn)
 drive(p.woodRun.park)
 film('outro')
 assert.equal(m.privateState(p).woodSaving,true)
 await m.publicCoins.flush()
 assert.equal(m.privateState(p).hensDone,true)
 assert.equal(p.x,TREE_VIEW.x)
 assert.ok(!p.woodRun&&!p.cinematic&&!p.vehicle&&p.woodDone)
 assert.ok(!m.cars.includes(car))
 assert.equal(results.length,1)
 assert.ok(results[0].elapsed>0)
 Object.assign(p,START)
 act('hensStart')
 assert.ok(!p.woodRun&&!p.woodCar)
 p.retryMission={kind:'wood',lesson:'hens',started:m.now}
 m.wood.restart(p,m.now)
 assert.ok(!p.woodRun&&!p.woodCar)
 assert.ok(p.hensDone)
 assert.equal(results.length,1)
})

test('La cuenta de la vieja · muerte durante la práctica, reintento con otro Ribera y abandono',()=>{
 const {m,p,act,tick,drive,results}=game()
 act('hensStart')
 const car=p.woodCar,started=p.woodRun.started
 act('missionSkip')
 tick()
 m.mount(p,car)
 drive(vegaEntry)
 m.park(p,true)
 Object.assign(p,GOAL)
 tick()
 act('missionSkip')
 tick()
 assert.equal(p.woodRun.phase,'work')
 m.eliminate(p)
 assert.equal(p.dead,true)
 assert.ok(!p.woodRun)
 assert.equal(car.owner,null)
 assert.equal(car.expiresAt,m.now+120000)
 tick(5500)
 assert.equal(p.woodRun.kind,'hens')
 assert.equal(p.woodRun.phase,'intro')
 assert.equal(p.woodRun.started,started)
 const next=p.woodCar
 assert.notEqual(next,car)
 act('missionSkip')
 tick()
 act('missionCancel')
 assert.ok(!p.woodRun&&!p.hensDone&&!m.cars.includes(next)&&m.cars.includes(car))
 tick(120000)
 assert.ok(!m.cars.includes(car))
 assert.deepEqual(results,[])
 Object.assign(p,START)
 act('hensStart')
 assert.equal(p.woodRun.kind,'hens')
})
