import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import * as rod from '../shared/fishing.js'
import {huntHouse} from '../shared/montero.js'
import {START as home} from '../shared/housing.js'
import {beach,docks,deep,inWater,onBeach} from '../shared/arquillo.js'
import {recordSoloFishing,readSoloFishing} from '../solo/missionStats.js'

function game(user={},duel=false){
 const m=new Match({now:100000,crowd:false,duel})
 const p=m.join({id:'c'.repeat(24),name:'Carmen',...user},'desktop',duel?'red':undefined)
 const act=(type='fishingAct',phase=p.fishing?.phase)=>m.action(p,{type,phase})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const skip=()=>act('missionSkip')
 return {m,p,act,tick,skip}
}

for(const paid of [false,true])test('Angelón y Arquillo · tutorial irrepetible '+(paid?'con':'sin')+' reserva',()=>{
 const {p,m,act,tick,skip}=game(paid?{housingReservation:{flat:'primero A'}}:{})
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
 tick(4500);skip()
 assert.equal(run.phase,'ride')
 tick(run.duration/2)
 assert.ok(inWater(p.x,p.z,1.8))
 assert.match(rod.dialogue(run).flat().join(' '),/El Cairo/)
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
 skip()
 assert.equal(run.phase,'outro')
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

test('Sin atajos al Arquillo en duelo, al cancelar ni al morir durante la lección',()=>{
 const d=game({fishingDone:true},true)
 Object.assign(d.p,rod.START);d.act('fishingStart')
 Object.assign(d.p,rod.GATE);d.act('lakeTravel')
 assert.ok(!d.p.fishing&&!d.p.lakeTrip)
 const {m,p,act,skip,tick}=game()
 Object.assign(p,rod.START)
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

test('El Montero de un pescador sigue en la playeta aunque otro vecino quiera empezar la caza',()=>{
 const {m,p,act}=game({fishingDone:true,huntUnlocked:true})
 const car=m.montero
 Object.assign(car,rod.GATE)
 m.mount(p,car)
 act('lakeTravel')
 const q=m.join({id:'vecino',name:'Luis',huntEligible:true})
 Object.assign(q,huntHouse)
 m.action(q,{type:'huntStart'})
 assert.ok(!m.huntMission.owner&&onBeach(car.x,car.z))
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

test('Pesca libre · no hay captura sin picada, a destiempo o sin espacio',()=>{
 let now=1000
 const p={weapons:[],bag:{}},run=rod.board(now,1)
 Object.assign(run,deep)
 const act=()=>rod.fishAction(run,now,p,run.phase,()=>.5)
 const advance=(ms,r=.5)=>rod.stepFishing(run,now+=ms,p,0,{},false,()=>r)
 function cast(r){
  act();act();advance(950);act();advance(13000,r)
 }
 cast(0)
 assert.equal(run.phase,'boat')
 cast(.8)
 assert.equal(run.phase,'bite')
 act();advance(3500)
 assert.equal(run.phase,'boat')
 assert.ok(!p.fishBag)
 for(const full of [false,true]){
  cast(.8);act()
  for(let i=0;i<5;i++){advance(300);act()}
  assert.equal(run.released,full)
  assert.equal(p.fishBag.length,1)
  advance(5000)
  p.fishBag[0].weight=16
 }
})

test('El registro de Individual es único y no otorga premios',()=>{
 const account='local-pesca'
 const result=recordSoloFishing(account,20000)
 assert.ok(result.individual&&!result.xp&&!result.coins)
 assert.equal(recordSoloFishing(account,15000),null)
 assert.equal(readSoloFishing(account).best,20000)
})
