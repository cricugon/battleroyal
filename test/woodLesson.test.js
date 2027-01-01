import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {START,TREE_VIEW} from '../shared/birdSite.js'
import {groves,vegaEntry} from '../shared/vega.js'
import {vegaTurn,townReturn} from '../shared/vegaTravel.js'
import {scenes,filmMs,GOAL,entrance} from '../shared/woodLesson.js'
import {CHOP_MS,HIT_MS,SAW_MS,SAW_HIT_MS,REGROW,poplars,visiblePoplars,nearPoplar} from '../shared/poplar.js'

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
  return {logs:(p.wood?.logs??0)+1,rev:++logs,bench:gift}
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

test('Motosierra · la herramienta elegida determina la animación y se abona el resto en un impacto',async()=>{
 const {m,p,act,tick,here}=game()
 const tree=groves[1].trees[0]
 here(tree)
 m.wood.sync(p,{woodDone:true,chainsaw:true})
 assert.equal(m.privateState(p).woodTool,'chainsaw')
 assert.equal(m.privateState(p).chainsaw,true)
 assert.equal(m.publicState(p).chainsaw,undefined)
 m.wood.trees[tree.id]={hits:4,at:m.now-REGROW*2}
 const cuts=[]
 m.wood.bank.saw=async(id,user,at,yaw)=>{
  cuts.push({id,user,at,yaw})
  const amount=10-m.wood.trees[id].hits
  m.wood.trees[id]={hits:10,at,yaw}
  return {amount,wood:{logs:amount,rev:1,bench:false}}
 }
 const start=m.now
 act('woodChop')
 assert.deepEqual(p.swing,{id:tree.id,since:start,chainsaw:true})
 assert.deepEqual(m.publicState(p).farmGesture,{action:'chainsaw',id:tree.id,started:start})
 tick(SAW_HIT_MS-1)
 assert.equal(cuts.length,0)
 assert.ok(p.swing)
 act('woodChop')
 tick(1)
 await Promise.resolve()
 const at=start+SAW_HIT_MS
 assert.deepEqual(cuts,[{id:tree.id,user:p.id,at,yaw:p.yaw}])
 assert.deepEqual(m.privateState(p).chop,{id:tree.id,at,chainsaw:true,amount:6})
 assert.equal(m.privateState(p).wood.logs,6)
 tick(SAW_MS-SAW_HIT_MS-1)
 assert.ok(p.swing)
 tick(1)
 assert.ok(!p.swing)
 act('woodChop')
 assert.ok(!p.swing)
 assert.equal(cuts.length,1)
})

test('Motosierra · se comprueba la misión, el cambio de herramienta y la puntería hasta el impacto',async()=>{
 const {m,p,act,tick,here,cut}=game()
 here(groves[1].trees[0])
 let cuts=0
 m.wood.bank.saw=async()=>{cuts++}
 m.wood.sync(p,{axe:true,chainsaw:true,woodTool:'chainsaw'})
 assert.equal(m.privateState(p).woodTool,'chainsaw')
 act('woodChop')
 assert.ok(!p.swing)
 p.woodDone=true
 p.woodToolPending=true
 assert.equal(m.privateState(p).woodToolPending,true)
 act('woodChop')
 assert.ok(!p.swing)
 delete p.woodToolPending
 act('woodChop')
 assert.ok(p.swing.chainsaw)
 p.yaw=-Math.PI/2
 tick(SAW_MS)
 p.yaw=Math.PI/2
 act('woodChop')
 assert.ok(p.swing.chainsaw)
 p.woodTool='axe'
 tick(SAW_MS)
 assert.equal(cuts,0)
 assert.deepEqual(m.wood.trees,{})
 assert.equal(m.privateState(p).woodTool,'axe')
 await cut()
 assert.equal(p.wood.logs,1)
 assert.equal(p.chop.chainsaw,undefined)
})

test('Más madera · la herramienta de la lección siempre es el hacha prestada',async()=>{
 const {m,p,act,here,cut}=game()
 act('woodStart')
 m.wood.phase(p,'cut')
 Object.assign(p,{chainsaw:true,woodTool:'chainsaw'})
 here(groves[1].trees[0])
 await cut()
 assert.equal(p.wood.logs,1)
 assert.equal(p.woodRun.cut,1)
 assert.equal(p.chop.chainsaw,undefined)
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

test('Tala libre · respeta la mochila antes de gastar el corte y al dar el golpe',async()=>{
 const {m,p,act,tick,here}=game()
 const tree=groves[0].trees[0]
 here(tree)
 Object.assign(p,{woodDone:true,chainsaw:true,axe:true,woodTool:'chainsaw'})
 p.wood.logs=7
 act('woodChop')
 assert.ok(!p.swing)
 p.wood.logs=6
 act('woodChop')
 assert.ok(p.swing)
 p.bag.medkit=1
 tick(SAW_HIT_MS)
 tick(SAW_MS-SAW_HIT_MS)
 assert.equal(p.wood.logs,6)
 assert.ok(!m.wood.trees[tree.id])
 p.bigBag=true
 act('woodChop')
 assert.ok(p.swing)
})

test('Más madera · con la Vega talada solo el alumno ve y corta dos chopos enteros hasta reunir las veinte maderas',async()=>{
 const {m,p,act,tick,here,cut}=game()
 for(const {id} of poplars)m.wood.trees[id]={hits:10,at:m.now-REGROW/2,seq:10}
 const original=structuredClone(m.wood.trees)
 const receipts=new Set()
 m.wood.bank.practiceHit=async(user,token,gift)=>{
  assert.equal(user,p.id)
  assert.ok(!receipts.has(token))
  receipts.add(token)
  return {logs:receipts.size,rev:receipts.size,bench:gift}
 }
 act('woodStart')
 const grove=groves[1],gate=entrance(grove)
 m.wood.phase(p,'drive')
 Object.assign(p.woodCar,{...gate,x:4000})
 Object.assign(p,gate)
 tick()
 assert.equal(p.woodRun.phase,'lesson')
 act('missionSkip')
 tick()
 assert.equal(p.woodRun.phase,'cut')
 const mission=m.privateState(p).mission
 const pair=Object.keys(mission.practice).map(id=>poplars[id])
 assert.equal(pair.length,2)
 assert.ok(pair.every(t=>grove.trees.includes(t)&&mission.practice[t.id].hits===0))
 const neighbor=m.join({id:'b'.repeat(24),name:'Lucía',woodDone:true,axe:true})
 assert.ok(!m.privateState(neighbor).mission&&!m.publicState(p).practice)
 for(const tree of pair){
  here(tree)
  Object.assign(neighbor,{x:p.x,y:0,z:p.z,yaw:p.yaw})
  assert.equal(nearPoplar(p,visiblePoplars(m.wood.trees,mission),m.now).id,tree.id)
  assert.equal(nearPoplar(neighbor,m.wood.trees,m.now),undefined)
  m.action(neighbor,{type:'woodChop'})
  assert.ok(!neighbor.swing)
  Object.assign(neighbor,START)
  for(let hit=1;hit<=10;hit++){
   await cut()
   assert.equal(p.woodRun.practice[tree.id].hits,hit)
   assert.equal(p.wood.logs,p.woodRun.cut)
  }
  act('woodChop')
  assert.ok(!p.swing)
 }
 assert.equal(receipts.size,GOAL)
 assert.equal(p.wood.bench,true)
 assert.deepEqual(m.wood.trees,original)
 tick(3100)
 assert.equal(p.woodRun.phase,'gift')
 assert.equal(m.privateState(p).mission.practice,undefined)
 assert.equal(nearPoplar(p,visiblePoplars(m.wood.trees,p.woodRun),m.now),undefined)
})

test('Más madera · si otro jugador agota la chopera durante la prueba, la pareja privada se crea una sola vez',()=>{
 const {m,p,act,tick}=game()
 const g=groves[2],[a,b]=g.trees
 for(const t of g.trees.slice(2))m.wood.trees[t.id]={hits:10,at:m.now}
 act('woodStart')
 p.woodRun.goal=entrance(g)
 m.wood.phase(p,'cut')
 tick()
 assert.equal(p.woodRun.practice,undefined)
 m.wood.trees[a.id]={hits:9,at:m.now}
 tick()
 const pair=p.woodRun.practice
 assert.equal(Object.keys(pair).length,2)
 assert.ok(!pair[a.id]&&!pair[b.id])
 const visible=visiblePoplars(m.wood.trees,p.woodRun)
 assert.equal(visible[a.id].hits,9)
 m.wood.trees[b.id]={hits:10,at:m.now}
 tick()
 assert.equal(visible[b.id].hits,10)
 assert.equal(p.woodRun.practice,pair)
 m.wood.release(p)
 assert.equal(visiblePoplars(m.wood.trees,p.woodRun),m.wood.trees)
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
 p.wood.logs-=GOAL // En la partida, el taller descuenta la receta antes de avisar a Axel.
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
 assert.equal(p.wood.logs,1)
})

test('Más madera · con el cupo de Axel lleno se puede empezar con aves y reanudar al recuperar el cupo',()=>{
 const {m,p,act,tick}=game()
 p.birdGear.birds.push({id:'ave'})
 p.birdSellAt=m.now+1000
 act('woodStart')
 assert.equal(p.woodRun.phase,'intro')
 act('missionSkip')
 tick()
 m.eliminate(p)
 tick(5500)
 assert.ok(m.now>=p.birdSellAt)
 assert.equal(p.woodRun.phase,'intro')
 assert.deepEqual(p.birdGear.birds,[{id:'ave'}])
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
 const wood={bench:true,logs:7,rack:1,armory:0,shed:0,coop:0,cabin:0,rev:28}
 const back=m.join({...user,wood})
 Object.assign(back,START)
 m.action(back,{type:'woodStart'})
 assert.equal(back.woodRun.phase,'intro')
 m.disconnect(back)
 const done=m.join({...user,wood,woodDone:true})
 Object.assign(done,START)
 m.action(done,{type:'woodStart'})
 assert.ok(!done.woodRun&&!done.woodCar)
 assert.deepEqual(done.wood,{...wood,aviary:0,table:0,showcase:0,shelf:0,bed:0,sofa:0})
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
