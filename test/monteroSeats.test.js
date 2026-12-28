import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {Match} from '../dist/match.mjs'
import {copilotYaw,huntHouse,monteroPark,monteroReturnMs} from '../shared/montero.js'
import {vegaEntry} from '../shared/vega.js'
import {atCubilloExit,cubilloEntry} from '../shared/cubillo.js'
import {bonanzaGate,west,highwayPoint} from '../shared/n322.js'
import {vegaTurn,townReturn,atEntry,atFarEnd,farEnd} from '../shared/vegaTravel.js'

function scene(){
 const m=new Match({now:100000,crowd:false}),car=m.montero
 const join=(id,device='pc')=>m.join({id:id.repeat(24),name:id,huntEligible:true,huntUnlocked:true},device)
 const b=join('b','mobile'),a=join('a'),c=join('c')
 function enter(p){
  Object.assign(p,m.safeDoor(car,false))
  m.action(p,{type:'enter',id:car.id})
 }
 const exit=p=>m.action(p,{type:'exit'})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 return {m,car,a,b,c,enter,exit,tick}
}

test('Montero · segundo asiento libre solo con licencia y a coche parado, también durante otros encargos',()=>{
 const {m,car,a,b,c,enter,exit}=scene()
 enter(a)
 assert.equal(car.driver,a.id)
 b.huntUnlocked=false
 enter(b)
 assert.equal(b.vehicle,null)
 b.huntUnlocked=true
 car.speed=-3
 enter(b)
 assert.equal(b.vehicle,null)
 car.speed=0
 a.housing={phase:'climb'}
 enter(b)
 assert.equal(b.vehicle,car)
 delete a.housing
 enter(c)
 assert.equal(c.vehicle,null)
 assert.equal(car.driver,a.id)
 assert.equal(car.copilot,b.id)
 assert.equal(m.carState(car).copilot,b.id)
 assert.equal(m.publicState(a).copilot,undefined)
 assert.equal(m.publicState(b).copilot,true)
 assert.equal(m.publicState(b).vehicle,car.id)
 exit(b)
 assert.equal(car.driver,a.id)
 assert.equal(car.copilot,undefined)
 assert.equal(b.copilot,undefined)
 assert.equal(car.returnAt,undefined)
 const other=m.cars.find(v=>!v.montero)
 m.mount(b,other)
 m.mount(c,other)
 assert.equal(c.vehicle,null)
})

test('Montero · la plaza ocupada por un copiloto se respeta sin bloquear Doce puntas',()=>{
 const {m,car,a,b,c,enter,exit,tick}=scene()
 enter(a)
 enter(b)
 exit(a)
 Object.assign(c,huntHouse,{huntEligible:true,huntUnlocked:false})
 assert.ok(!m.privateState(c).huntBusy)
 assert.match(m.privateState(c).monteroNotice,/en uso · Robledo/)
 m.action(c,{type:'huntStart'})
 const loan=m.huntMission.car
 assert.equal(m.huntMission.owner,c)
 assert.ok(loan!==car&&loan.huntOwner===c.id)
 assert.equal(car.copilot,b.id)
 assert.equal(b.vehicle,car)
 m.action(c,{type:'missionSkip'})
 tick()
 assert.equal(loan.passenger,true)
 m.action(c,{type:'missionCancel'})
 assert.ok(!m.cars.includes(loan))
 exit(b)
 m.action(c,{type:'huntStart'})
 m.action(c,{type:'missionSkip'})
 tick()
 assert.equal(car.passenger,true)
 enter(c)
 enter(b)
 assert.equal(car.driver,c.id)
 assert.equal(car.copilot,undefined)
 assert.equal(b.vehicle,null)
})

test('Montero · el portal y la plaza informan de la zona actual al ir a buscarlo a pie',()=>{
 const {m,car,a,b,c,enter,exit}=scene()
 enter(a)
 Object.assign(b,monteroPark,{huntEligible:false})
 Object.assign(c,huntHouse)
 for(const [place,name] of [[monteroPark,'Robledo'],[vegaTurn,'Camino del cementerio'],[vegaEntry,'La Vega'],
  [cubilloEntry,'El Cubillo'],[bonanzaGate,'Venta Bonanza'],[{x:101,z:-1300},'N-322']]){
  Object.assign(car,place)
  m.seat(a,car)
  assert.equal(m.privateState(c).monteroNotice,'Montero en uso · '+name)
  assert.equal(m.privateState(b).monteroNotice,m.privateState(c).monteroNotice)
  assert.equal(m.publicState(c).monteroNotice,undefined)
 }
 Object.assign(car,vegaEntry)
 m.seat(a,car)
 exit(a)
 assert.equal(m.privateState(c).monteroNotice,'Montero aparcado · La Vega')
 Object.assign(c,vegaTurn)
 assert.equal(m.privateState(c).monteroNotice,undefined)
 Object.assign(car,monteroPark)
 assert.equal(m.privateState(b).monteroNotice,undefined)
})

test('Montero · caben dos junto a Huertas y conservan la salida aunque esté ocupada la plaza contigua',()=>{
 for(const blocked of [false,true]){
  const {m,car,a,c,enter,tick}=scene()
  enter(a)
  Object.assign(c,huntHouse)
  if(blocked)Object.assign(m.cars[0],{x:126.1,y:26.2,z:-1081.27,yaw:monteroPark.yaw})
  m.action(c,{type:'poachingStart'})
  const loan=m.huntMission.car
  assert.ok(loan&&loan.id!==car.id&&!m.carAt(huntHouse.x,huntHouse.z))
  assert.ok(Math.hypot(car.x-loan.x,car.z-loan.z)>3)
  m.action(c,{type:'missionSkip'})
  tick()
  Object.assign(c,m.safeDoor(loan,false))
  m.action(c,{type:'enter',id:loan.id})
  assert.equal(c.vehicle,loan)
  const starts=[car.z,loan.z]
  for(let i=0;i<80;i++){
   for(const p of [a,c])m.input(p,{yaw:0,pitch:0,right:0,forward:1})
   tick()
  }
  for(const [i,v] of [car,loan].entries())assert.ok(v.speed>8&&v.z<starts[i]-7)
 }
})

test('Montero · el copiloto puede apuntar, equipar y recargar sin alterar la conducción',()=>{
 const {m,car,a,b,enter,exit,tick}=scene()
 b.weapons=[{id:'pistol',mag:5},{id:'rifle',mag:27},{id:'knife'}]
 b.slot=2;b.bag.heavy=3;b.holstered=true
 enter(a)
 enter(b)
 assert.equal(m.publicState(b).weapon,'pistol')
 m.action(b,{type:'equip',slot:1})
 const yaw=copilotYaw(car)+.3,pitch=.27
 m.input(b,{yaw,pitch,right:-1,forward:-1,run:true,brake:true,aim:true})
 m.action(b,{type:'jump'})
 tick()
 assert.equal(car.speed,0)
 assert.equal(b.jump,0)
 assert.equal(m.publicState(b).aim,1)
 assert.equal(m.publicState(b).weapon,'rifle')
 assert.equal(m.publicState(a).weapon,null)
 m.action(b,{type:'reload'})
 assert.ok(b.reloadAt>m.now)
 m.input(a,{yaw:0,pitch:0,right:1,forward:1})
 for(let i=0;i<12;i++)tick()
 assert.ok(car.speed>1)
 assert.notEqual(car.yaw,monteroPark.yaw)
 assert.ok(Math.abs(b.yaw-copilotYaw(car)-.3)<1e-6)
 assert.equal(b.pitch,pitch)
 for(const axis of ['x','y','z'])assert.equal(b[axis],car[axis])
 exit(b)
 assert.equal(b.vehicle,car)
 tick(b.reloadAt-m.now)
 assert.equal(b.weapons[1].mag,30)
 assert.equal(b.bag.heavy,undefined)
})

test('Montero · bajar, desconectar o morir libera solo la plaza afectada y el retorno espera a la última',()=>{
 const {m,car,a,b,c,enter,exit,tick}=scene()
 enter(a)
 enter(b)
 car.speed=6
 m.disconnect(a)
 assert.equal(car.speed,0)
 assert.equal(car.driver,null)
 assert.equal(car.copilot,b.id)
 assert.equal(car.returnAt,undefined)
 tick(monteroReturnMs)
 enter(c)
 assert.equal(car.driver,c.id)
 assert.equal(car.copilot,b.id)
 car.speed=9
 m.eliminate(b,null,'fall')
 assert.ok(b.dead)
 assert.equal(b.copilot,undefined)
 assert.equal(car.copilot,undefined)
 assert.equal(car.driver,c.id)
 assert.equal(car.speed,9)
 assert.equal(car.returnAt,undefined)
 car.speed=0
 exit(c)
 assert.equal(car.returnAt,m.now+monteroReturnMs)
})

test('La radio del Montero conserva su reloj al cambiar de plaza y se apaga al volver a casa',()=>{
 const {m,car,a,b,enter,exit,tick}=scene()
 assert.equal(car.radioStartedAt,undefined)
 enter(a)
 const start=m.now
 tick(7000)
 enter(b)
 assert.equal(m.privateState(b).radioStartedAt,start)
 exit(a)
 tick(5000)
 enter(a)
 assert.equal(m.publicState(a).radioStartedAt,start)
 exit(b)
 exit(a)
 assert.equal(m.carState(car).radioStartedAt,start)
 tick(monteroReturnMs+1000)
 assert.equal(m.carState(car).radioStartedAt,undefined)
})

test('Montero · el conductor lleva al copiloto y la carga entre Robledo, la Vega y El Cubillo',async()=>{
 const {m,car,a,b,enter,exit}=scene()
 const {outputFiles}=buildSync({
  entryPoints:[fileURLToPath(new URL('../server/vega.js',import.meta.url))],
  platform:'node',external:['mongodb'],format:'cjs',bundle:true,write:false
 })
 const glue={exports:{}}
 new Function('module','require',outputFiles[0].text)(glue,createRequire(import.meta.url))
 const users={createIndex(){},updateMany(){},findOne:query=>query._id?{vegaPlots:[String(query._id)===b.id?'V06':'V04']}:null,find:()=>[]}
 await glue.exports.setupVega({collection:()=>users},m)
 async function travel(p,to){
  let reply
  await m.vega(p,{type:'travel',to},res=>{reply=res})
  return reply
 }
 enter(a)
 b.housing={phase:'climb'}
 enter(b)
 Object.assign(car,vegaTurn,{cargo:{id:1},extraCargo:[{id:2},{id:3}]})
 m.seat(a,car)
 assert.equal(car.copilot,b.id)
 assert.ok((await travel(a,'vega')).error)
 delete b.housing
 a.housing={phase:'climb'}
 assert.ok((await travel(a,'vega')).error)
 delete a.housing
 for(const to of ['vega','cubillo','vegaEnd','town']){
  if(to==='cubillo'||to==='town'){
   assert.ok((await travel(a,to)).error)
   const end=to==='cubillo'?farEnd:vegaEntry
   Object.assign(car,end)
   m.seat(a,car)
  }
  assert.ok((await travel(b,to)).error)
  assert.ok((await travel(a,to)).point)
  const reached={vega:atEntry,cubillo:atCubilloExit,vegaEnd:atFarEnd,town:p=>Math.hypot(p.x-townReturn.x,p.z-townReturn.z)<6}
  assert.ok(reached[to](car))
  for(const axis of ['x','y','z'])assert.equal(b[axis],car[axis])
  assert.equal(car.driver,a.id)
  assert.equal(car.copilot,b.id)
  assert.deepEqual(m.privateState(a).vegaOwned,['V04'])
  assert.deepEqual(m.privateState(b).vegaOwned,['V06'])
  assert.ok(Math.abs(b.yaw-copilotYaw(car))<1e-6)
  assert.equal(b.vehicle,car)
  assert.deepEqual([car.cargo,...car.extraCargo].map(lot=>lot.id),[1,2,3])
 }
 for(const [from,to] of [[bonanzaGate,'cubillo'],[west,'bonanza']]){
  assert.ok((await travel(a,to)).error)
  Object.assign(car,from)
  m.seat(a,car)
  assert.ok((await travel(b,to)).error)
  b.fishing={kind:'fishing',phase:'drive'}
  assert.ok((await travel(a,to)).error)
  delete b.fishing
  assert.ok((await travel(a,to)).point)
  const dest=highwayPoint(from,to)
  assert.ok(Math.hypot(car.x-dest.x,car.z-dest.z)<3)
  for(const axis of ['x','y','z'])assert.equal(b[axis],car[axis])
  assert.equal(car.driver,a.id)
  assert.equal(car.copilot,b.id)
  assert.deepEqual([car.cargo,...car.extraCargo].map(lot=>lot.id),[1,2,3])
 }
 exit(a)
 assert.equal(car.returnAt,undefined)
 m.leave(b)
 assert.equal(car.returnAt,m.now+monteroReturnMs)
})
