import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {woodBuyer} from '../shared/woodBuyer.js'
import {truckFor,truckAtBuyer,atTrailer,trailerPoint,truckCapacity,trailerAxle,hitchDistance,canResetWoodTruck} from '../shared/woodTruck.js'
import {groves,inVega,vegaEntry,vegaHeight,vegaEnd,trailHeads,trailZ,onVegaTrack} from '../shared/vega.js'
import {townReturn,atEntry} from '../shared/vegaTravel.js'
import {cargoVehicle} from '../shared/hunting.js'
import {monteroFishingNotice} from '../shared/montero.js'
import {traceShot} from '../shared/ballistics.js'

const bundle={exports:{}}
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Match} from './server/match.js'
  export * from './shared/driving.js'
  export * from './server/woodTruck.js'
  export {moveTraveller} from './server/vega.js'
  export {onlineCars} from './online/cars.js'
 `},platform:'node',bundle:true,format:'cjs',external:['mongodb'],write:false
})
new Function('module','require',outputFiles[0].text)(bundle,createRequire(import.meta.url))
const {Match,carBlocks,exitPoint,nearCar,drive,recoverySpace,restoreCars,
 loanTruck,returnTruck,turnTruck,rescueTruck,moveTraveller,onlineCars}=bundle.exports

function game(){
 const m=new Match({now:100000,crowd:false})
 const user={id:'a'.repeat(24),name:'Ana'}
 const p=m.join(user)
 Object.assign(p,woodBuyer)
 const {car}=loanTruck(m,p)
 assert.ok(car)
 return {m,p,user,car}
}

test('El alguacil presta un solo conjunto por vecino, con salida a Milagros y sin emplear el Montero de caza',()=>{
 const {m,p,car}=game()
 assert.equal(truckCapacity,750)
 assert.equal(loanTruck(m,p).car,car)
 assert.equal(car.owner,p.id)
 assert.ok(truckAtBuyer(car))
 assert.ok(!carBlocks([car],woodBuyer.x,woodBuyer.z,2.1))
 assert.ok(recoverySpace(car,m.cars,m.occupants()))
 const t=trailerPoint(car)
 assert.ok(carBlocks(m.cars,t.x,t.z))
 assert.ok(carBlocks([car],t.x+Math.sin(car.yaw)*1.95,t.z+Math.cos(car.yaw)*1.95))
 assert.ok(atTrailer({...p,x:t.x+1.6,z:t.z},car))
 assert.ok(monteroFishingNotice(car.id,'river'))
 assert.ok(monteroFishingNotice(car,'lake'))
 assert.equal(cargoVehicle([car],{...p,...t},false),undefined)
 Object.assign(p,exitPoint(car,m.cars))
 assert.equal(nearCar(m.cars,p),car)
 const q=m.join({id:'b'.repeat(24),name:'Bea'})
 Object.assign(q,{x:p.x,y:p.y,z:p.z})
 assert.notEqual(nearCar(m.cars,q),car)
 m.mount(q,car)
 assert.equal(q.vehicle,null)
 Object.assign(q,woodBuyer)
 const another=loanTruck(m,q)
 assert.ok(another.car&&another.car!==car)
 assert.ok(returnTruck(m,q).returned)
 Object.assign(q,{x:300,z:-270})
 m.action(p,{type:'enter',id:car.id})
 assert.equal(p.vehicle,car)
 assert.ok(returnTruck(m,p).error)
 assert.equal(m.carState(car).woodTruck,true)
 assert.equal(m.publicState(p).owner,p.id)
 const start={...car}
 for(let i=0;i<60;i++)drive(car,{forward:1},.05,m.cars)
 assert.ok(Math.hypot(car.x-start.x,car.z-start.z)>13)
})

test('El rescate respeta conductores, obstáculos y otros dueños, incluso con el carro guardado',()=>{
 const {m,p,car}=game(),away=new Map()
 const from={x:4038,z:-4302},to={x:4028,z:-4301}
 const order={owner:p.id,from,to,at:Date.now()}
 Object.assign(car,from,{logs:750,driver:p.id})
 rescueTruck(m,away,order)
 assert.equal(car.x,from.x)
 car.driver=null
 const row={...car}
 m.cars.splice(m.cars.indexOf(car),1)
 away.set(p.id,[row])
 Object.assign(p,to,{z:to.z-4.85})
 rescueTruck(m,away,order)
 assert.deepEqual(row,car)
 Object.assign(p,woodBuyer)
 for(const change of [{owner:'otro'},{to:{...to,z:-4350}},{at:0}]){
  rescueTruck(m,away,{...order,...change})
  assert.deepEqual(row,car)
 }
 rescueTruck(m,away,order)
 assert.deepEqual({x:row.x,z:row.z},to)
 assert.equal(row.logs,750)
 assert.equal(truckFor(m.cars,p.id),undefined)
 assert.ok(recoverySpace(row,m.cars,m.occupants()))
})

test('Restablecer el 4×4 en la ladera endereza el remolque y conserva al conductor y la leña',()=>{
 const {m,p,car}=game(),fleet=onlineCars()
 Object.assign(car,{x:4038.2,z:-4302.4,y:9.26,yaw:-.92,trailerYaw:-1.89,logs:704,steer:.6})
 p.wood={rev:12,trailer:704,logs:5}
 m.mount(p,car)
 fleet.reset([m.carState(car)])
 const update=()=>{
  const me=m.publicState(p)
  fleet.sync([me],me)
  assert.ok(canResetWoodTruck(me,fleet.cars[0]))
 }
 update()
 car.speed=3
 const request={type:'resetWoodTruck',x:woodBuyer.x,z:woodBuyer.z,logs:1}
 m.action(p,request)
 assert.equal(car.x,4038.2)
 car.speed=0
 m.action(p,request)
 assert.ok(onVegaTrack(car.x,car.z)&&car.x>4020)
 assert.ok(Math.hypot(car.x-4038.2,car.z+4302.4)<15)
 assert.ok(recoverySpace(car,m.cars,m.occupants()))
 assert.equal(car.trailerYaw,car.yaw)
 assert.equal(car.recoveredAt,m.now)
 assert.equal(car.steer,0)
 assert.equal(p.vehicle,car)
 assert.equal(p.x,car.x)
 assert.equal(p.z,car.z)
 assert.equal(car.logs,704)
 assert.deepEqual(p.wood,{rev:12,trailer:704,logs:5})
 update()
 assert.ok(Math.abs(fleet.cars[0].x-car.x)<.01)
 assert.equal(fleet.cars[0].recoveredAt,m.now)
 const z=car.z
 for(let i=0;i<24;i++)drive(car,{forward:1},.05,m.cars)
 assert.ok(car.z>z+3)
})

test('Restablecer a pie funciona desde el carro y solo para su dueño cerca, incluso sin poder subir',()=>{
 const {m,p,car}=game(),other=m.join({id:'b'.repeat(24),name:'Bea'}),fleet=onlineCars()
 const act=who=>m.action(who,{type:'resetWoodTruck',id:car.id})
 assert.ok(!canResetWoodTruck(p,car))
 Object.assign(car,{x:4038.2,z:-4302.4,y:9.26,yaw:-.92,trailerYaw:-1.89,logs:750})
 const axle=trailerPoint(car)
 Object.assign(other,axle)
 fleet.reset([m.carState(car)])
 const before={...car}
 act(other)
 act(p)
 assert.deepEqual(car,before)
 Object.assign(p,{...axle,x:axle.x+3.1})
 assert.ok(canResetWoodTruck(p,car))
 assert.equal(nearCar(m.cars,p),null)
 const pos=[p.x,p.y,p.z]
 act(p)
 assert.equal(car.recoveredAt,m.now)
 assert.equal(p.vehicle,null)
 assert.deepEqual([p.x,p.y,p.z],pos)
 assert.equal(car.logs,750)
 fleet.park(m.carState(car))
 fleet.sync([])
 assert.equal(fleet.cars[0].recoveredAt,m.now)
 assert.equal(fleet.cars[0].x,car.x)
 assert.equal(fleet.cars[0].logs,750)
 Object.assign(p,exitPoint(car,m.cars,m.occupants()))
 assert.equal(nearCar(m.cars,p),car)
 m.now+=4999
 act(p)
 assert.equal(car.recoveredAt,m.now-4999)
 m.now++
 act(p)
 assert.equal(car.recoveredAt,m.now)
})

test('Si no hay hueco para el 4×4 y el carro, se mantiene todo en su sitio hasta que quede libre',()=>{
 const {m,p,car}=game()
 Object.assign(car,{x:4000,z:-4210,y:0,yaw:0,trailerYaw:.22,logs:750})
 m.mount(p,car)
 const original={...car}
 const crowd=[]
 for(let x=3998;x<=4002;x++)for(let z=-4220;z<=-4200;z+=2)crowd.push({x,z})
 m.occupants=()=>crowd
 m.action(p,{type:'resetWoodTruck'})
 assert.deepEqual(car,original)
 m.now+=1000
 crowd.splice(0,crowd.length,{x:4000,z:-4214.85})
 m.action(p,{type:'resetWoodTruck'})
 assert.equal(car.recoveredAt,m.now)
 assert.equal(car.logs,750)
 assert.ok(!carBlocks([car],crowd[0].x,crowd[0].z))
 assert.ok(recoverySpace(car,m.cars,crowd))
})

test('Restablecer en los ramales, los extremos y las cuatro choperas deja espacio para arrancar y bajar',()=>{
 const {m,p,car}=game()
 m.mount(p,car)
 function reset(x,z){
  m.now+=6000
  Object.assign(car,{x,y:vegaHeight(x,z),z,yaw:1.9,trailerYaw:1,logs:750,speed:0})
  m.seat(p,car)
  m.action(p,{type:'resetWoodTruck'})
  assert.equal(car.recoveredAt,m.now,'Sin hueco en '+[x,z])
  assert.ok(Math.hypot(car.x-x,car.z-z)<=25)
  assert.ok(recoverySpace(car,m.cars,m.occupants()))
  assert.equal(car.yaw,car.trailerYaw)
  assert.equal(car.logs,750)
 }
 for(const head of trailHeads){
  reset(4015,trailZ(head,4015))
  assert.ok(onVegaTrack(car.x,car.z)&&Math.sin(car.yaw)<0)
 }
 for(const z of [vegaEnd+3,vegaEntry.z-1])reset(4000,z)
 for(const g of groves){
  reset(g.x+5,g.gateZ)
  assert.equal(car.yaw,Math.PI/2)
  for(let i=0;i<400&&car.x<3998;i++)drive(car,{forward:car.speed<4?1:0},.05,m.cars)
  assert.ok(car.x>=3998)
 }
})

test('El remolque sigue los giros y detiene la marcha atrás ante un peatón o un coche',()=>{
 const {m,car}=game()
 Object.assign(car,{x:4000,z:-4080,y:0,yaw:Math.PI,trailerYaw:Math.PI})
 for(let i=0;i<17;i++)drive(car,{forward:1,right:.35},.05,m.cars)
 assert.ok(Math.abs(Math.sin(car.trailerYaw-car.yaw))>.05)
 const t=trailerPoint(car)
 assert.ok(Math.abs(Math.hypot(t.x-car.x+hitchDistance*Math.sin(car.yaw),
  t.z-car.z+hitchDistance*Math.cos(car.yaw))-trailerAxle)<1e-8)
 Object.assign(car,{x:4000,z:-4080,y:0,yaw:Math.PI,trailerYaw:Math.PI,speed:0,steer:0})
 const spot={id:'peatón',x:4000,z:-4072}
 for(let i=0;i<35;i++)drive(car,{forward:-1},.05,m.cars,[spot])
 assert.ok(car.z> -4080&&car.z< -4078)
 assert.equal(car.speed,0)
 const other={...m.cars[0],x:4000,z:-4068,y:0,yaw:Math.PI}
 for(let i=0;i<32;i++)drive(other,{forward:1},.05,m.cars)
 assert.ok(other.z< -4069&&other.z>trailerPoint(car).z+3)
 assert.equal(other.speed,0)
})

test('El conjunto cruza a la Vega, da la vuelta al pulsar R y regresa entero con la carga',()=>{
 const {m,p,car}=game()
 const trips=[]
 m.wood.truckTrip=(owner,c)=>trips.push([owner.id,c.id])
 m.mount(p,car)
 car.trailerYaw=.48
 assert.ok(moveTraveller(m,p,vegaEntry).point)
 assert.ok(atEntry(p))
 assert.equal(car.yaw,car.trailerYaw)
 assert.ok(recoverySpace(car,m.cars,m.occupants()))
 const cruise=z=>{
  for(let n=0;n<800;n++){
   const remaining=(z-car.z)*Math.cos(car.yaw)
   if(remaining<2&&car.speed<.2)break
   drive(car,{forward:1,brake:remaining<car.speed**2/24+1.6},.05,m.cars)
  }
  m.seat(p,car)
  assert.ok(Math.abs(car.z-z)<=2)
 }
 cruise(groves[0].gateZ-4.85)
 m.park(p)
 assert.equal(p.vehicle,null)
 assert.ok(Math.abs(trailerPoint(car).z-groves[0].gateZ)<2)
 car.logs=p.wood.trailer=121
 m.enter(p,car.id)
 assert.equal(p.vehicle,car)
 assert.equal(m.carState(car).logs,121)
 assert.equal(m.publicState(p).logs,121)
 m.action(p,{type:'missionRecover'})
 assert.ok(Math.cos(car.yaw)>.99)
 assert.equal(car.yaw,car.trailerYaw)
 assert.ok(turnTruck(m,p).error)
 cruise(vegaEntry.z)
 assert.ok(atEntry(p))
 assert.ok(moveTraveller(m,p,townReturn).point)
 assert.equal(car.yaw,car.trailerYaw)
 assert.ok(!inVega(car.x,car.z))
 assert.equal(car.logs,121)
 assert.deepEqual(trips,[[p.id,car.id],[p.id,car.id]])
 m.park(p)
 assert.equal(car.returnAt,undefined)
 restoreCars(m.cars,[],1,()=>{},m.now+3600000)
 assert.equal(truckFor(m.cars,p.id),car)
 Object.assign(p,woodBuyer)
 assert.ok(loanTruck(m,p).error)
 assert.ok(!truckAtBuyer(car))
})

test('Entre chopos se puede invertir el conjunto cargado en el mismo pasillo y volver al camino',()=>{
 const {m,p,car}=game(),g=groves[2],lane=g.z+16.75
 const yaw=-Math.PI/2
 Object.assign(car,{x:g.x+30,y:0,z:lane,yaw,trailerYaw:yaw,logs:truckCapacity})
 p.wood={rev:12,trailer:truckCapacity}
 m.mount(p,car)
 assert.equal(turnTruck(m,p).car,car)
 assert.ok(car.x<g.x+36&&Math.sin(car.yaw)>.99)
 assert.ok(Math.abs(trailerPoint(car).z-lane)<.01)
 for(let i=0;i<340&&car.x<3998;i++)drive(car,{forward:car.speed<4?1:0},.05,m.cars)
 assert.ok(car.x>=3998)
 assert.equal(car.logs,truckCapacity)
})

test('En las pendientes se puede cargar al lado del eje aunque el 4×4 esté más alto',()=>{
 const x=4020.09,z=-5390.236,yaw=1.6025
 const car={woodTruck:true,x,z,y:vegaHeight(x,z),yaw,trailerYaw:yaw}
 const t=trailerPoint(car),y=vegaHeight(t.x,t.z)
 assert.ok(car.y-y>2.1)
 const player={x:t.x,z:t.z+1.6,y:vegaHeight(t.x,t.z+1.6)}
 assert.ok(atTrailer(player,car))
 assert.ok(atTrailer(player,{...car,trailerY:y}))
 assert.ok(!atTrailer({...player,y:y+3},car))
})

test('La caja articulada y los troncos cubren a la altura de su propio eje, incluso en pendiente',()=>{
 const car={woodTruck:true,x:0,y:1,z:0,yaw:0,trailerYaw:Math.PI/4,trailerY:0,logs:0}
 const {x,z}=trailerPoint(car),s=Math.sin(car.trailerYaw),c=Math.cos(car.trailerYaw)
 function side(y){
  return traceShot({x:x-2*c,y,z:z+2*s},{x:c,y:0,z:-s},3,[],[car])
 }
 assert.equal(side(.78).target,car)
 assert.equal(side(1.13).target,null)
 car.logs=truckCapacity/2
 assert.equal(side(1.13).target,null)
 car.logs=truckCapacity
 assert.equal(side(1.13).target,car)
 assert.equal(side(1.5).target,null)
})

test('Desconexión, cambio de modo y reingreso retiran el coche y restituyen solo la carga guardada',()=>{
 for(const inTown of [false,true]){
  const {m,p,user,car}=game()
  p.wood={rev:12,trailer:truckCapacity,inTown}
  car.logs=truckCapacity
  m.mount(p,car)
  m.disconnect(p,'transport close')
  assert.equal(truckFor(m.cars,p.id),undefined)
  const back=m.join({...user,wood:p.wood})
  const next=truckFor(m.cars,p.id)
  assert.ok(next&&next!==car)
  assert.equal(next.logs,truckCapacity)
  assert.equal(truckAtBuyer(next),inTown)
  assert.equal(inVega(next.x,next.z),!inTown)
  m.leave(back)
  assert.equal(truckFor(m.cars,p.id),undefined)
 }
 const {m,p,user}=game()
 m.leave(p)
 m.join(user)
 assert.equal(truckFor(m.cars,p.id),undefined)
})
