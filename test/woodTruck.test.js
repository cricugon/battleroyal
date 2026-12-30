import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {woodBuyer} from '../shared/woodBuyer.js'
import {truckFor,truckAtBuyer,atTrailer,trailerPoint,truckCapacity,trailerAxle,hitchDistance} from '../shared/woodTruck.js'
import {groves,inVega,vegaEntry,vegaHeight} from '../shared/vega.js'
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
 `},platform:'node',bundle:true,format:'cjs',external:['mongodb'],write:false
})
new Function('module','require',outputFiles[0].text)(bundle,createRequire(import.meta.url))
const {Match,carBlocks,exitPoint,nearCar,drive,recoverySpace,restoreCars,
 loanTruck,returnTruck,turnTruck,rescueTruck,moveTraveller}=bundle.exports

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
