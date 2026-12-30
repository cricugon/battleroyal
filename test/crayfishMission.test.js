import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import * as net from '../shared/crayfish.js'
import {RIVER_GATE,RIVER_PARK,RIVER_SPOTS,RIVER_ENTRY} from '../shared/river.js'
import {recordSoloFishing,recordSoloCrayfish,readSoloCrayfish} from '../solo/missionStats.js'

function game(done=false,duel=false,publicRewards){
 const m=new Match({now:100000,crowd:false,duel,publicRewards})
 const p=m.join({id:'c'.repeat(24),name:'Carmen',fishingDone:true,crayfishDone:done,traps:3},'desktop',duel?'red':undefined)
 const act=(type,op,spot)=>m.action(p,{type,op,spot})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const skip=()=>{act('missionSkip');tick()}
 const use=(op,spot)=>act('crayfishAct',op,spot)
 return {m,p,act,tick,skip,use}
}

test('Axel · exige completar El negocio del sedal y excluye el duelo',()=>{
 for(const duel of [true,false]){
  const {m,p,act}=game(duel,duel)
  if(!duel)delete p.fishingDone
  Object.assign(p,net.START)
  act('crayfishStart')
  assert.ok(!m.crayfish.owner&&!p.cinematic)
  const c=m.cars[0]
  Object.assign(c,RIVER_GATE)
  m.mount(p,c)
  act('riverTravel')
  assert.ok(!p.riverTrip&&!c.harinaRoute&&!p.harinaRoute)
 }
})

test('Axel · una lección por perfil de Individual, independiente de la sala y sin premios',()=>{
 const {m,p,act}=game()
 for(const id of [p.id,'otra-cuenta',undefined]){
  assert.equal(recordSoloCrayfish(id,45000),null)
  recordSoloFishing(id,60000)
  const first=recordSoloCrayfish(id,45000,100000)
  assert.ok(first.individual&&!first.coins&&!first.xp)
  assert.equal(recordSoloCrayfish(id,39000,200000),null)
  assert.deepEqual(readSoloCrayfish(id),{runs:1,best:45000,bestAt:100000,recent:[{at:100000,elapsed:45000}]})
 }
 Object.assign(p,net.START)
 act('crayfishStart')
 assert.equal(m.crayfish.owner,p)
})

test('El Montero no sustituye al coche de Axel en ninguna de sus dos plazas',()=>{
 const {m,p,act,skip}=game()
 p.huntUnlocked=true
 Object.assign(p,net.START)
 act('crayfishStart')
 skip()
 const car=m.crayfish.car
 assert.ok(car.crayfish&&!car.montero&&car!==m.montero)
 const snapshot=m.carState(car)
 assert.ok(snapshot.crayfish&&!snapshot.montero)
 assert.equal(snapshot.seed,1,'El Ribera usa el chasis familiar también en el cliente remoto')
 m.mount(p,m.montero)
 assert.ok(!p.vehicle&&!m.montero.driver)
 const q=m.join({id:'o',name:'Otro',huntUnlocked:true})
 m.mount(q,m.montero)
 assert.equal(q.vehicle,m.montero)
 m.mount(p,m.montero)
 assert.ok(!p.vehicle&&!m.montero.copilot)
 m.mount(p,car)
 assert.equal(p.vehicle,car)
})

test('Axel · viaje, clase, dos esperas y una sola captura de aprendizaje por jugador',()=>{
 const {m,p,act,tick,skip,use}=game()
 const log=[]
 m.capture=(player,row)=>log.push([player.id,row])
 const other=m.join({id:'o',name:'Otro',fishingDone:true})
 Object.assign(p,net.START)
 Object.assign(other,net.START)
 act('crayfishStart')
 m.action(other,{type:'crayfishStart'})
 const run=m.crayfish.run
 assert.equal(m.crayfish.owner,p)
 assert.equal(p.harinaRoute,'river')
 assert.ok(!other.harinaRoute&&m.privateState(other).crayfishBusy)
 assert.ok(p.cinematic&&!m.eliminate(p))
 assert.equal(net.line(run,0)[2],'¿?')
 skip()
 const car=m.crayfish.car
 assert.equal(run.phase,'drive')
 assert.equal(car.harinaRoute,'river')
 assert.equal(m.harmCar(car,999999),false)
 assert.equal(m.carState(car).radioStartedAt,undefined)
 Object.assign(p,{x:car.x+1.5,z:car.z+1.1,y:car.y})
 m.action(p,{type:'enter',id:car.id})
 assert.equal(p.vehicle,car)
 const firstRide=m.now
 tick()
 assert.equal(m.publicState(p).radioStartedAt,firstRide)
 assert.equal(m.privateState(p).radioStartedAt,firstRide)
 assert.equal(m.publicState(p).nico,true)
 assert.match(net.aside(run,run.boardedAt+4000,car).text,/mi padre/)
 assert.match(net.aside(run,run.boardedAt+57000,car).text,/Amazonas/)
 Object.assign(car,RIVER_PARK,{yaw:-Math.PI/2})
 m.seat(p,car)
 act('exit');tick()
 assert.ok(!p.vehicle&&!car.nico)
 assert.equal(m.carState(car).radioStartedAt,firstRide)
 assert.equal(run.phase,'meet')
 Object.assign(p,RIVER_SPOTS[0])
 tick()
 assert.equal(run.phase,'demo')
 assert.equal(net.line(run,0)[2],'Axel')
 skip()
 assert.ok(!p.cinematic)
 assert.equal(run.phase,'watch')
 assert.equal(net.aside(run,m.now).speaker,'Axel')
 assert.match(net.aside(run,m.now).text,/mi padre/)
 use('show',0)
 assert.equal(run.phase,'watch')
 tick(net.DEMO_WAIT)
 assert.equal(net.interaction(run,p,m.now).prompt,'Revisar con Axel')
 use('show',0)
 assert.equal(run.phase,'show')
 skip()
 use('bait',1)
 assert.equal(run.phase,'bait')
 Object.assign(p,RIVER_SPOTS[1])
 use('set',1)
 assert.ok(!run.nets[1])
 use('bait',1);skip()
 use('set',1);skip()
 assert.equal(run.phase,'wait')
 use('lift',1)
 assert.ok(!p.bag.crayfish)
 tick(net.MIN_WAIT)
 use('lift',1)
 assert.equal(run.phase,'finish')
 assert.ok(!p.bag.crayfish&&p.cinematic)
 skip()
 assert.ok(!p.cinematic&&!p.harinaRoute&&p.crayfishDone)
 assert.ok(!m.cars.includes(car)&&!p.traps&&!p.bag.liver)
 assert.ok(p.bag.crayfish>=5&&p.bag.crayfish<=10)
 assert.equal(p.bag.crayfish,run.catchCount)
 assert.deepEqual(log,[[p.id,{at:m.now,kind:'crayfish',species:'crayfish',tutorial:true,
  count:run.catchCount,weight:run.catchCount/20}]])
 assert.equal(p.x,net.START.x)
 act('crayfishStart')
 assert.ok(!m.crayfish.owner&&!p.cinematic&&!net.canStart(p))
 m.action(other,{type:'crayfishStart'})
 assert.equal(m.crayfish.owner,other)
 assert.ok(!m.privateState(p).crayfishBusy)
})

test('Axel · cancelar permite reintentar, una victoria anterior solo deja la salida por libre',()=>{
 const {m,p,act,skip}=game()
 Object.assign(p,net.START)
 act('crayfishStart');skip()
 act('missionCancel')
 assert.ok(!p.crayfishDone&&net.canStart(p))
 act('crayfishStart')
 assert.equal(m.crayfish.owner,p)
 m.disconnect(p)
 m.join({id:p.id,name:p.name,fishingDone:true,crayfishDone:true,traps:2})
 act('crayfishStart')
 assert.ok(!m.crayfish.owner&&!p.cinematic)
 assert.equal(m.privateState(p).traps,2)
 const car=Object.assign(m.cars[0],RIVER_GATE)
 m.mount(p,car)
 act('riverTravel')
 assert.equal(p.riverTrip.phase,'free')
})

test('Axel · la confirmación pendiente bloquea el reenvío del final y no duplica capturas',async()=>{
 for(const error of [null,'locked','completed']){
  let confirm,requests=0
  const captures=[]
  const {m,p,act,skip}=game(false,false,{crayfish:()=>new Promise(resolve=>{requests++;confirm=resolve})})
  m.capture=(player,row)=>captures.push(row)
  Object.assign(p,net.START)
  act('crayfishStart')
  Object.assign(m.crayfish.run,{phase:'finish',catchCount:7})
  skip();skip();act('crayfishStart')
  assert.equal(requests,1)
  assert.ok(m.privateState(p).savingCrayfish&&!p.bag.crayfish&&!captures.length)
  let current=p
  if(error==='completed'){
   m.leave(p)
   current=m.join({id:p.id,name:p.name,fishingDone:true})
   Object.assign(current,net.START)
   m.action(current,{type:'crayfishStart'})
   assert.ok(!m.crayfish.owner&&m.privateState(current).savingCrayfish)
  }
  confirm({coins:0,day:1,amount:0,reward:error?{error}:{level:1,elapsed:60000,xp:80}})
  await m.publicCoins.flush()
  assert.ok(!m.crayfish.owner&&!m.privateState(current).savingCrayfish)
  assert.equal(!!current.crayfishDone,error!=='locked')
  assert.equal(current.bag.crayfish??0,error?0:7)
  assert.equal(captures.length,error?0:1)
  m.action(current,{type:'crayfishStart'})
  assert.equal(!!m.crayfish.owner,error==='locked')
 }
})

test('Río · el mínimo es 20 s y esperar más de un minuto no modifica la tirada',()=>{
 assert.equal(net.catchCount(19999,.99),0)
 assert.equal(net.catchCount(20000,0),5)
 assert.equal(net.catchCount(40000,0),10)
 assert.equal(net.catchCount(60000,.9999),20)
 for(const luck of [.05,.73,.92])assert.equal(net.catchCount(610000,luck),net.catchCount(60000,luck))
})

test('Río libre · redes y cebos propios, sin duplicados al recoger o reenviar',()=>{
 const {m,p,act,tick,skip,use}=game(true)
 const car=m.cars[0]
 Object.assign(car,RIVER_GATE)
 m.mount(p,car)
 act('riverTravel')
 assert.equal(p.riverTrip.phase,'free')
 assert.equal(car.x,RIVER_ENTRY.x)
 Object.assign(car,RIVER_PARK,{yaw:-Math.PI/2})
 m.seat(p,car)
 act('exit')
 const other=m.join({id:'o',name:'Otro',fishingDone:true,crayfishDone:true})
 m.mount(other,car)
 assert.ok(!other.vehicle&&!car.returnAt)
 const nets=p.riverTrip.nets
 Object.assign(p,RIVER_SPOTS[0])
 use('bait',0)
 assert.ok(!p.cinematic)
 p.traps=0
 p.bag.liver=3
 use('bait',0)
 assert.ok(!p.cinematic)
 p.traps=1
 for(let i=0;i<3;i++){
  Object.assign(p,RIVER_SPOTS[i])
  use('bait',i)
  if(i){
   assert.ok(!p.cinematic)
   p.traps++
   use('bait',i)
  }
  skip()
  use('set',i)
  use('set',i)
  tick(1800)
  use('set',i)
  assert.equal(p.bag.liver??0,2-i)
  assert.equal(nets.filter(Boolean).length,i+1)
 }
 use('lift',2)
 assert.ok(!p.bag.crayfish)
 tick(60000)
 use('lift',0)
 assert.ok(!p.bag.crayfish)
 p.bag.bait=1600
 use('lift',2)
 assert.ok(nets[2]&&!p.bag.crayfish)
 p.bigBag=true
 p.bag.bait=3000
 use('lift',2)
 assert.ok(nets[2]&&!p.bag.crayfish)
 p.bag.bait=1600
 use('lift',2)
 assert.ok(nets[0]&&nets[1]&&!nets[2])
 const n=p.bag.crayfish
 assert.ok(n>=15&&n<=20)
 skip()
 use('lift',2)
 assert.equal(p.bag.crayfish,n)
 act('missionCancel')
 assert.ok(!p.harinaRoute&&!p.riverTrip&&!car.harinaRoute&&!car.riverOwner)
 assert.equal(p.traps,3)
 assert.equal(car.z,RIVER_GATE.z)
})

test('Axel · morir libera la reserva y no abre el ramal a terceros',()=>{
 const {m,p,act,tick,skip}=game()
 Object.assign(p,net.START)
 act('crayfishStart')
 skip()
 const car=m.crayfish.car
 m.mount(p,car);tick()
 Object.assign(car,RIVER_PARK)
 m.seat(p,car)
 m.eliminate(p)
 assert.ok(!car.nico&&!car.harinaRoute&&!car.owner&&!m.crayfish.owner)
 assert.ok(!p.crayfishDone&&!p.harinaRoute)
 tick(6000)
 assert.equal(m.crayfish.run.phase,'intro')
})

test('Río libre · dos vehículos pueden salir y regresar a la vez sin solaparse',()=>{
 const {m,p,act}=game(true)
 const q=m.join({id:'o',name:'Otro',crayfishDone:true,fishingDone:true,traps:1})
 for(const [i,user] of [p,q].entries()){
  Object.assign(m.cars[i],RIVER_GATE)
  m.mount(user,m.cars[i])
  m.action(user,{type:'riverTravel'})
 }
 assert.ok(p.riverTrip&&q.riverTrip)
 assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>5)
 act('missionCancel')
 assert.ok(!p.riverTrip&&q.riverTrip)
 m.action(q,{type:'missionCancel'})
 assert.ok(!q.riverTrip&&p.vehicle&&q.vehicle)
 assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>5)
})

test('Río libre · cierre al volver por carretera, baja y desconexión',()=>{
 for(const end of ['drive','death','leave']){
  const {m,p,act,tick}=game(true)
  const c=m.cars[0]
  Object.assign(c,RIVER_GATE)
  m.mount(p,c)
  act('riverTravel')
  assert.equal(p.harinaRoute,'river')
  if(end==='leave')m.disconnect(p)
  else if(end==='death')m.eliminate(p)
  else{
   Object.assign(c,RIVER_GATE,{x:RIVER_GATE.x+2})
   m.seat(p,c);tick()
   assert.equal(p.vehicle,c)
  }
  assert.ok(!c.riverOwner&&!c.harinaRoute&&!p.harinaRoute&&!p.riverTrip)
 }
})
