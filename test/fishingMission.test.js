import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import * as rod from '../shared/fishing.js'
import {RIVER_GATE} from '../shared/river.js'
import {west,east} from '../shared/n322.js'
import {inCubillo} from '../shared/cubillo.js'
import {monteroFishingNotice} from '../shared/montero.js'
import {START as home} from '../shared/housing.js'
import {beach,docks,deep,inWater,onBeach} from '../shared/arquillo.js'
import {recordSoloFishing,readSoloFishing} from '../solo/missionStats.js'
import {tackleOffers,practiceWeight} from '../shared/tackle.js'
import {restorePractice,savePractice,takePractice} from '../solo/tackle.js'

test('Las historias de carretera solo avanzan con el alumno al volante',()=>{
 const m={...rod.learn(0),phase:'drive',carId:'ribera'}
 const car={id:'ribera',investor:true,...rod.START}
 assert.equal(rod.roadAside(m,5000),undefined)
 rod.driveLesson(m,5000,car,true)
 const line=rod.roadAside(m,8500)
 assert.equal(line.speaker,'Inversor Misterioso')
 assert.match(line.text,/Brasil/)
 assert.equal(line.age,2000)
 rod.driveLesson(m,8500,car,false)
 assert.equal(rod.roadAside(m,99000),undefined)
 rod.driveLesson(m,100000,car,true)
 assert.deepEqual(rod.roadAside(m,100000),line)
 assert.equal(rod.roadAside(m,109000).speaker,'Tú')
 assert.ok(rod.driveLesson(m,110000,{...car,...rod.GATE},true))
 assert.equal(rod.roadAside(m,110000),undefined)
})

function game(user={},duel=false){
 const m=new Match({now:100000,crowd:false,duel})
 const p=m.join({id:'c'.repeat(24),name:'Carmen',...user},'desktop',duel?'red':undefined)
 const act=(type='fishingAct',phase=p.fishing?.phase)=>m.action(p,{type,phase})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const skip=()=>act('missionSkip')
 return {m,p,act,tick,skip}
}

function lessonCar(m,p){
 const act=(type='fishingAct')=>m.action(p,{type,phase:p.fishing?.phase})
 const tick=ms=>m.step(.025,m.now+ms)
 if(!p.fishing){
  Object.assign(p,rod.START)
  act('fishingStart')
 }
 act('missionSkip')
 act();tick(1000);act()
 tick(p.fishing.duration+1);act()
 for(let i=0;i<5;i++){tick(380);act()}
 tick(4500)
 assert.equal(p.fishing.phase,'invite')
 act('missionSkip')
 assert.equal(p.fishing.phase,'drive')
 return m.cars.find(c=>c.id===p.fishing.carId)
}

function enter(m,p,car){
 Object.assign(p,m.safeDoor(car,false))
 m.action(p,{type:'enter',id:car.id,radioStartedAt:1})
}

test('Saltar el barrido del Arquillo deja a los dos listos para pescar en aguas profundas',()=>{
 const {m,p,tick,skip}=game()
 const car=lessonCar(m,p)
 enter(m,p,car)
 Object.assign(car,rod.GATE)
 tick()
 assert.ok(rod.onShore(p.fishing))
 const radio=p.fishing.radioStartedAt
 skip()
 assert.equal(p.fishing.phase,'bait')
 assert.ok(!p.cinematic&&m.publicState(p).pedal)
 assert.equal(p.x,deep.x)
 assert.equal(p.z,deep.z)
 assert.equal(p.fishing.radioStartedAt,radio)
})

for(const paid of [false,true])test('Angelón y Arquillo · tutorial irrepetible '+(paid?'con':'sin')+' reserva',()=>{
 const {p,m,act,tick,skip}=game(paid?{housingReservation:{flat:'primero A'}}:{})
 const parked=[]
 m.emit=(event,data)=>{if(event==='parked'&&data.investor)parked.push(data)}
 Object.assign(p,rod.GATE)
 act('lakeTravel')
 act('fishingStart')
 assert.ok(!p.lakeTrip&&!p.fishing)
 Object.assign(p,rod.START)
 act('fishingStart')
 const run=p.fishing
 assert.ok(p.cinematic&&m.publicState(p).cinematic)
 skip()
 assert.ok(!p.cinematic)
 assert.equal(run.phase,'bait')
 const cast=()=>{
  act();act()
  assert.equal(run.phase,'cast')
  tick(1000);act()
  assert.equal(run.phase,'wait')
  skip();assert.equal(run.phase,'wait')
  tick(run.duration+1)
 }
 cast()
 assert.equal(run.phase,'bite')
 tick(5000)
 assert.equal(run.phase,'bait')
 cast()
 act()
 assert.equal(run.phase,'reel')
 for(let i=0;i<5;i++){tick(380);act();act()}
 assert.equal(run.fish.species,'carp')
 assert.equal(run.released,true)
 assert.ok(!p.fishBag)
 tick(4500)
 assert.equal(run.phase,'invite')
 assert.ok(p.cinematic&&!m.eliminate(p))
 if(paid)skip()
 else tick(run.duration+1)
 assert.equal(run.phase,'drive')
 assert.ok(!p.cinematic&&!m.carrying(p)&&!p.vehicle&&!run.lake&&!run.boardedAt)
 const car=m.cars.find(c=>c.id===m.privateState(p).mission.carId)
 assert.ok(car.investor&&!car.montero&&car!==m.montero)
 assert.equal(m.carState(car).owner,p.id)
 assert.equal(m.carState(car).investor,true)
 assert.equal(m.carState(car).radioStartedAt,undefined)
 assert.deepEqual(parked,[m.carState(car)])
 assert.equal(m.harmCar(car,999999),false)
 skip();act();act('fishingStart')
 assert.equal(m.cars.filter(c=>c.investor).length,1)
 Object.assign(p,rod.GATE)
 act('lakeTravel');tick()
 assert.ok(rod.atGate(p)&&!p.lakeTrip&&!p.fishingDone)
 assert.equal(run.phase,'drive')
 m.input(p,{yaw:Math.PI,pitch:0,right:0,forward:1,aim:true})
 tick()
 assert.ok(p.z>rod.GATE.z&&m.publicState(p).aim)
 enter(m,p,car)
 assert.equal(p.vehicle,car)
 const radio=m.now
 assert.equal(m.publicState(p).investor,true)
 assert.equal(m.publicState(p).owner,p.id)
 assert.equal(m.publicState(p).radioStartedAt,radio)
 assert.equal(parked.at(-1).radioStartedAt,radio)
 m.input(p,{yaw:0,pitch:0,right:0,forward:1})
 tick()
 assert.ok(car.speed>0&&p.x===car.x&&p.z===car.z)
 assert.equal(run.phase,'drive')
 // Cruza el acceso conduciendo desde la ITV, sin colocar el coche en el destino.
 Object.assign(car,rod.GATE,{z:rod.GATE.z+45,x:rod.GATE.x-3,yaw:Math.PI-.066,speed:22})
 assert.ok(!rod.atGate(car))
 for(let i=0;i<80&&run.phase==='drive';i++){
  m.input(p,{yaw:0,pitch:0,right:0,forward:1})
  tick()
 }
 assert.equal(run.phase,'ride')
 const startPan=m.now
 assert.ok(p.cinematic&&!m.eliminate(p)&&!m.publicState(p).pedal)
 assert.ok(onBeach(p.x,p.z)&&rod.onShore(run))
 assert.equal(rod.dialogue(run)[0][3],'')
 tick(rod.PAN_SECONDS*1000-1)
 assert.ok(!m.publicState(p).pedal&&onBeach(p.x,p.z))
 tick(1)
 const boarded=m.now
 assert.ok(m.publicState(p).pedal.moving&&!rod.onShore(run))
 assert.equal(p.x,docks[0].x)
 assert.equal(p.z,docks[0].z)
 assert.ok(!p.vehicle&&!run.carId&&!p.investorCarId&&!m.cars.includes(car))
 assert.deepEqual(parked.at(-1),{id:car.id,investor:true,removed:true})
 assert.equal(m.privateState(p).mission.boardedAt,boarded)
 assert.equal(m.privateState(p).mission.radioStartedAt,radio)
 tick(startPan+run.duration/2-m.now)
 assert.ok(inWater(p.x,p.z,1.8))
 assert.match(rod.dialogue(run).flat().join(' '),/Amazonas.*Brasil/)
 skip()
 assert.equal(p.x,deep.x)
 for(let i=1;i<=3;i++){
  cast()
  assert.equal(run.tries,i)
  assert.equal(run.phase,'dry')
  assert.ok(!p.fishBag)
  skip()
 }
 assert.equal(run.phase,'return')
 assert.equal(run.boardedAt,boarded)
 assert.equal(run.radioStartedAt,radio)
 skip()
 assert.equal(run.phase,'outro')
 assert.equal(run.boardedAt,undefined)
 assert.equal(run.radioStartedAt,undefined)
 assert.equal(p.x,home.x)
 assert.equal(rod.dialogue(run).flat().join(' ').includes('tu piso sigue'),paid)
 assert.ok(!p.fishingDone)
 skip()
 assert.ok(p.fishingDone&&!p.fishing&&!p.cinematic)
 Object.assign(p,rod.START)
 act('fishingStart')
 assert.ok(!p.fishing)
 assert.equal(!!p.housingReserved,paid)
})

test('El Ribera del Inversor admite bajar, volver a subir y desatascar sin reiniciar la radio ni la charla',()=>{
 const {m,p,act,tick}=game({huntUnlocked:true})
 const car=lessonCar(m,p)
 const other=m.join({id:'o',name:'Otro'})
 enter(m,other,car)
 assert.ok(!other.vehicle&&!car.radioStartedAt)
 enter(m,p,m.montero)
 enter(m,p,m.cars[0])
 assert.ok(!p.vehicle&&!m.montero.driver&&!m.cars[0].driver)
 enter(m,p,car)
 const start=m.now
 tick()
 tick(1800)
 const line=rod.roadAside(p.fishing,m.now)
 assert.ok(line)
 act('exit');tick()
 assert.ok(!p.vehicle&&!rod.roadAside(p.fishing,m.now))
 enter(m,other,car)
 assert.ok(!other.vehicle&&!car.driver)
 assert.equal(car.owner,p.id)
 tick(6000)
 enter(m,p,car);tick()
 assert.equal(rod.roadAside(p.fishing,m.now).text,line.text)
 const before={...car}
 act('missionRecover')
 assert.equal(m.publicState(p).recoveredAt,m.now)
 assert.ok(Math.hypot(car.x-before.x,car.z-before.z)>1)
 assert.equal(m.privateState(p).radioStartedAt,start)
 assert.equal(p.fishing.carId,car.id)
 assert.equal(p.vehicle,car)
 assert.equal(car.owner,p.id)
})

test('Dos alumnos tienen coches independientes y los devuelven al cancelar o desconectar',()=>{
 const {m,p,act}=game()
 const q=m.join({id:'d',name:'Dani'},'mobile')
 const a=lessonCar(m,p),b=lessonCar(m,q)
 assert.notEqual(a.id,b.id)
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>2)
 m.mount(q,a)
 m.mount(p,b)
 assert.ok(!p.vehicle&&!q.vehicle)
 enter(m,p,a)
 enter(m,q,b)
 assert.equal(p.vehicle,a)
 assert.equal(q.vehicle,b)
 act('missionCancel')
 assert.ok(!p.fishing&&!p.fishingDone&&!p.investorCarId&&!p.vehicle&&!m.cars.includes(a))
 assert.ok(m.cars.includes(b)&&q.vehicle===b&&q.fishing.carId===b.id)
 m.disconnect(q)
 assert.ok(!q.fishing&&!q.investorCarId&&!q.vehicle&&!m.cars.includes(b))
})

test('Morir al volante reinicia en la charca y deja libre el coche justo dos minutos',()=>{
 const {m,p,tick}=game()
 const car=lessonCar(m,p)
 const q=m.join({id:'o',name:'Otro'})
 enter(m,p,car)
 Object.assign(q,rod.START)
 assert.equal(p.vehicle,car)
 assert.ok(m.damage(p,q,'rifle',q.life,{amount:100}))
 assert.ok(p.dead&&!p.fishing&&!p.fishingDone&&!p.investorCarId&&!p.vehicle)
 assert.equal(m.carState(car).owner,null)
 assert.equal(car.expiresAt,m.now+120000)
 enter(m,q,car)
 assert.equal(q.vehicle,car)
 assert.equal(m.publicState(q).owner,null)
 tick(6000)
 assert.equal(p.fishing.phase,'intro')
 assert.equal(p.x,rod.START.x)
 const fresh=lessonCar(m,p)
 assert.notEqual(fresh.id,car.id)
 tick(car.expiresAt-m.now-1)
 assert.ok(m.cars.includes(car)&&q.vehicle===car)
 tick(1)
 assert.ok(!m.cars.includes(car)&&!q.vehicle)
 assert.ok(m.cars.includes(fresh)&&p.fishing.carId===fresh.id)
})

test('Sin atajos al Arquillo en duelo, al cancelar ni al morir durante la lección',()=>{
 const d=game({fishingDone:true},true)
 Object.assign(d.p,rod.START);d.act('fishingStart')
 Object.assign(d.p,rod.GATE);d.act('lakeTravel')
 assert.ok(!d.p.fishing&&!d.p.lakeTrip)
 const {m,p,act,skip,tick}=game()
 Object.assign(p,rod.START)
 m.bless(p);act('fishingStart')
 assert.ok(!p.fishing)
 m.blessings.delete(p.id)
 act('fishingStart');skip()
 m.eliminate(p)
 assert.ok(!p.fishingDone)
 tick(6000)
 assert.equal(p.fishing.phase,'intro')
 skip()
 act('missionCancel')
 assert.ok(!p.fishingDone&&!p.fishing)
})

test('Hidropedales · vuelta por el embarcadero y recogida del mismo coche',()=>{
 const {m,p,act,tick}=game({fishingDone:true})
 const car=m.cars[0]
 Object.assign(car,rod.GATE)
 m.mount(p,car)
 act('lakeTravel')
 assert.ok(p.lakeTrip&&!p.vehicle&&onBeach(car.x,car.z)&&onBeach(p.x,p.z))
 const q=m.join({id:'d',name:'Dani',fishingDone:true})
 m.mount(q,car)
 assert.ok(!q.vehicle)
 act('lakeBoard')
 assert.equal(p.fishing.phase,'boat')
 assert.ok(m.publicState(p).pedal)
 Object.assign(p.fishing,deep)
 tick()
 for(const type of ['exit','missionCancel','lakeExit','lakeTravel'])act(type)
 assert.ok(p.lakeTrip&&p.fishing)
 for(let i=0;i<1000;i++)rod.moveBoat(p.fishing,.05,{forward:1})
 assert.ok(inWater(p.fishing.x,p.fishing.z,1.8))
 Object.assign(p.fishing,docks[1])
 act()
 assert.ok(!p.fishing&&onBeach(p.x,p.z))
 act('lakeExit')
 assert.ok(p.lakeTrip)
 p.z=beach.z-7
 act('lakeExit')
 assert.ok(!p.lakeTrip&&!car.lakeOwner)
 assert.equal(car,p.vehicle)
 assert.equal(car.z,rod.GATE.z)
 act('lakeTravel')
 m.disconnect(p)
 assert.ok(!p.lakeTrip&&!p.fishing&&!car.lakeOwner)
 assert.equal(car.z,rod.GATE.z)
})

test('El Montero queda fuera de la clase del Inversor hasta que se abandona',()=>{
 const {m,p,act,skip}=game({huntUnlocked:true})
 Object.assign(p,rod.START)
 act('fishingStart')
 skip()
 m.mount(p,m.montero)
 assert.ok(p.fishing&&!p.vehicle)
 act('missionCancel')
 m.mount(p,m.montero)
 assert.equal(p.vehicle,m.montero)
})

test('El Montero se queda en la nacional al intentar viajar al Arquillo o al río',()=>{
 for(const [gate,action,destination] of [[rod.GATE,'lakeTravel','lake'],[RIVER_GATE,'riverTravel','river']]){
  const {m,p,act}=game({fishingDone:true,crayfishDone:true,huntUnlocked:true})
  const car=m.montero
  let notice
  m.notice=(player,text)=>{if(player===p)notice=text}
  Object.assign(car,gate)
  m.mount(p,car)
  assert.equal(p.vehicle,car)
  act(action)
  assert.match(notice,/Montero/)
  assert.equal(notice,monteroFishingNotice(car.id,destination))
  assert.ok(!p.lakeTrip&&!p.riverTrip&&!p.harinaRoute&&!car.lakeOwner&&!car.riverOwner&&!car.harinaRoute)
  assert.equal(car.x,gate.x)
  assert.equal(car.z,gate.z)
  assert.equal(p.vehicle,car)
  m.park(p,true)
  const bike=Object.assign(m.cars[0],gate,{z:gate.z+5,vespino:'red',owner:p.id})
  m.mount(p,bike)
  act(action)
  if(destination==='lake')assert.equal(p.lakeTrip?.car,bike)
  else assert.equal(p.riverTrip?.carId,bike.id)
 }
})

test('Si la plaza original está ocupada se busca otra al regresar del Arquillo',()=>{
 const {m,p,act}=game({fishingDone:true})
 const car=m.cars[1]
 Object.assign(car,rod.GATE)
 m.mount(p,car)
 act('lakeTravel')
 assert.ok(onBeach(car.x,car.z))
 Object.assign(m.cars[0],rod.GATE)
 p.z=beach.z-7
 act('lakeExit')
 assert.equal(p.vehicle,car)
 assert.ok(Math.hypot(car.x-rod.GATE.x,car.z-rod.GATE.z)>2)
})

test('Un coche aparcado en la salida no bloquea la vuelta a pie',()=>{
 const {m,p,act}=game({fishingDone:true})
 Object.assign(p,rod.GATE)
 act('lakeTravel')
 Object.assign(m.cars[0],rod.GATE)
 p.z=beach.z-7
 act('lakeExit')
 assert.ok(!p.lakeTrip&&!m.carAt(p.x,p.z))
 assert.ok(rod.atGate(p))
})

test('N-322 · El Cubillo solo ofrece el Arquillo hacia Albacete y tras aprender con el Inversor',()=>{
 const {m,p,act}=game()
 Object.assign(p,east)
 act('lakeTravel')
 assert.ok(!p.lakeTrip)
 p.fishingDone=true
 Object.assign(p,west)
 act('lakeTravel')
 assert.ok(!p.lakeTrip)
 Object.assign(p,east)
 act('lakeTravel')
 assert.ok(p.lakeTrip&&m.privateState(p).lakeFromCubillo)
 p.z=beach.z-7
 act('lakeExit')
 assert.ok(!p.lakeTrip&&p.x===east.x&&p.z===east.z)
 assert.equal(m.privateState(p).lakeFromCubillo,undefined)
 const lesson={...rod.learn(0),phase:'drive',carId:'ribera'}
 assert.equal(rod.driveLesson(lesson,100,{...east,id:'ribera',investor:true},true),false)
 assert.equal(lesson.phase,'drive')
 assert.ok(rod.driveLesson(lesson,200,{...rod.GATE,id:'ribera',investor:true},true))
})

test('La vuelta del Arquillo con tráfico conserva el coche y el origen de El Cubillo',()=>{
 const {m,p,act}=game({fishingDone:true})
 const car=Object.assign(m.cars[0],east,{yaw:Math.PI/2})
 m.mount(p,car)
 act('lakeTravel')
 assert.ok(onBeach(car.x,car.z))
 Object.assign(m.cars[1],east,{yaw:Math.PI/2})
 p.z=beach.z-7
 act('lakeExit')
 assert.equal(p.vehicle,car)
 assert.ok(inCubillo(p.x,p.z)&&Math.hypot(car.x-east.x,car.z-east.z)>2)
 assert.ok(Math.sin(car.yaw)<-.9)
})

test('Arquillo · el servidor descuenta un cebo por lance y deja volver sin material',()=>{
 const {p,act,tick,m}=game({fishingDone:true})
 Object.assign(p,rod.GATE)
 act('lakeTravel')
 act('lakeBoard')
 Object.assign(p.fishing,deep)
 tick()
 act()
 assert.equal(p.fishing.phase,'boat')
 p.bag.bait=1
 act()
 assert.equal(p.fishing.phase,'boat')
 p.fishingRod=true
 act();act();act()
 assert.equal(p.fishing.phase,'cast')
 assert.equal(p.bag.bait,1)
 tick(850)
 act();act('fishingAct','cast')
 assert.equal(p.fishing.phase,'wait')
 assert.equal(p.bag.bait,undefined)
 assert.equal(m.privateState(p).fishingRod,true)
 tick(15000);tick(3500)
 act()
 assert.equal(p.fishing.phase,'boat')
 Object.assign(p.fishing,docks[0])
 act()
 assert.ok(!p.fishing&&onBeach(p.x,p.z))
})

test('Individual · material de práctica local por perfil y consumo al lanzar',t=>{
 const saved=new Map()
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)
 }})
 t.after(()=>{
  if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor)
  else delete globalThis.localStorage
 })
 const p={wallet:55},next={fishingDone:true}
 restorePractice(p)
 const [pole,bait]=tackleOffers
 assert.ok(takePractice(p,null,pole))
 p.fishingDone=true
 assert.ok(!takePractice(p,null,pole))
 assert.ok(takePractice(p,null,pole))
 assert.ok(!takePractice(p,null,bait))
 const run=Object.assign(rod.board(0,0),deep)
 for(const phase of ['boat','bait'])rod.fishAction(run,100,p,phase)
 assert.equal(practiceWeight(p),.05)
 assert.equal(rod.fishAction(run,1000,p,'cast'),'launched')
 rod.fishAction(run,1001,p,'cast')
 savePractice(p)
 assert.equal(p.wallet,55)
 restorePractice(next,'otra-cuenta')
 assert.ok(!next.fishingRod&&!next.bag.bait)
 restorePractice(next)
 assert.equal(next.fishingRod,true)
 assert.equal(next.bag.bait,4)
 assert.equal(practiceWeight(next),.04)
})

test('Pesca libre · no hay captura sin picada o a destiempo, y sin espacio se puede devolver',()=>{
 let now=1000
 const p={fishingDone:true,fishingRod:true,weapons:[],bag:{bait:4}},run=rod.board(now,1)
 Object.assign(run,deep)
 const act=()=>rod.fishAction(run,now,p,run.phase,()=>.5)
 const advance=(ms,r=.5)=>rod.stepFishing(run,now+=ms,p,0,{},false,()=>r)
 function cast(r){
  act();act();advance(950);act();advance(13000,r)
 }
 cast(0)
 assert.equal(p.bag.bait,3)
 assert.equal(run.phase,'boat')
 cast(.8)
 assert.equal(run.phase,'bite')
 act();advance(3500)
 assert.equal(run.phase,'boat')
 assert.ok(!p.fishBag)
 for(const full of [false,true]){
  cast(.8);act()
  for(let i=0;i<5;i++){advance(300);act()}
  if(full){
   assert.equal(run.phase,'space')
   assert.equal(run.released,undefined)
   advance(60000)
   assert.equal(run.phase,'space')
   rod.chooseCatch(run,now,p,{phase:'space',fishId:run.fish.id,release:true})
  }
  assert.equal(run.released,full)
  assert.equal(p.fishBag.length,1)
  advance(5000)
  p.fishBag[0].weight=16
 }
 assert.equal(p.bag.bait,undefined)
 assert.equal(p.fishingRod,true)
 act()
 assert.equal(run.phase,'boat')
})

test('El registro de Individual es único y no otorga premios',()=>{
 const account='local-pesca'
 const result=recordSoloFishing(account,20000)
 assert.ok(result.individual&&!result.xp&&!result.coins)
 assert.equal(recordSoloFishing(account,15000),null)
 assert.equal(readSoloFishing(account).best,20000)
})
