import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {townBikeParks} from '../shared/bikeParks.js'
import {trailerPoint,truckCapacity,truckFor} from '../shared/woodTruck.js'
import {cargoVehicle} from '../shared/hunting.js'
import {RIVER_PARK} from '../shared/river.js'

const bundle={exports:{}}
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Match} from './server/match.js'
  export {ground} from './world.js'
  export * from './server/personalFleet.js'
  export {arrive,GATE} from './shared/fishing.js'
 `},platform:'node',bundle:true,format:'cjs',external:['mongodb'],write:false
})
new Function('module','require',outputFiles[0].text)(bundle,createRequire(import.meta.url))
const {Match,ground,personalFleet,applyPersonalFleet,arrive,GATE}=bundle.exports
const room=(now=100000)=>new Match({now,crowd:false})
const owner='a'.repeat(24)
const bike=(id=owner)=>({id:'vespino-'+id,owner:id,car:true,vespino:'plum',bikeParts:['seat','carb'],
 ...townBikeParks[0].spaces[0],driver:null,speed:0,steer:0})

test('Reinicio · conserva el 4×4 girado y la moto con su caza sin copiar los pasajeros ni duplicar los vehículos',()=>{
 const m=room(),motor=bike(),hunter='b'.repeat(24)
 const user={id:owner,name:'Ana',vespino:'plum',wood:{rev:5,trailer:truckCapacity}}
 const p=m.join(user),truck=truckFor(m.cars,owner)
 Object.assign(truck,{x:4000,z:-4080,y:ground(4000,-4080),yaw:Math.PI,trailerYaw:2.81,recoveredAt:m.now-500})
 m.mount(p,truck)
 assert.equal(truck.driver,p.id)
 truck.speed=8
 const animal={id:88,species:'deer',dead:true,value:{whole:324},catchInfo:{at:34000,hunter:'Ana'}}
 Object.assign(motor,{cargo:structuredClone(animal),cargoClaim:hunter})
 m.cars.push(motor)
 const snapshot=personalFleet(m,m.now)
 motor.cargo.value.whole=0
 motor.bikeParts.length=0
 const rows=JSON.parse(JSON.stringify(snapshot))
 assert.equal(rows.length,2)
 const next=room(m.now+1000)
 applyPersonalFleet(next,rows,next.now)
 applyPersonalFleet(next,rows,next.now)
 next.join(user)
 assert.equal(next.cars.filter(c=>c.owner===owner).length,2)
 const car=truckFor(next.cars,owner),v=next.cars.find(c=>c.id===motor.id)
 for(const key of ['x','z','yaw','trailerYaw','recoveredAt','logs'])assert.equal(car[key],truck[key])
 const hitch=trailerPoint(car)
 assert.equal(hitch.y,ground(hitch.x,hitch.z))
 assert.equal(car.driver,null)
 assert.equal(car.speed,0)
 assert.equal(v.vespino,'plum')
 assert.deepEqual(v.bikeParts,['seat','carb'])
 assert.deepEqual({...v.cargo,id:animal.id},animal)
 assert.notEqual(v.cargo.id,animal.id)
 assert.notEqual(v.cargo.id,next.hunting.wild.nextId())
 assert.equal(cargoVehicle([v],{...v,id:hunter},true),v)
 assert.equal(cargoVehicle([v],{...v,id:'otro'},true),undefined)
})

test('Reinicio · mantiene la reserva de la moto en el río y en el Arquillo entre dos arranques',()=>{
 const m=room(),first=bike(),second=bike('b')
 const p=m.join({id:owner,name:'Ana'})
 Object.assign(first,GATE)
 p.lakeTrip=arrive(p,first,3)
 Object.assign(second,RIVER_PARK,{riverOwner:second.owner,harinaRoute:'river',tripUntil:m.now+50000})
 m.cars.push(first,second)
 const rows=personalFleet(m,m.now),next=room(m.now+3000)
 applyPersonalFleet(next,rows,next.now)
 assert.deepEqual(personalFleet(next,next.now),rows)
 assert.equal(rows[0].lakeOwner,owner)
 assert.equal(rows[0].lakeOrigin.x,GATE.x)
 assert.equal(rows[0].lakeSlot,3)
 assert.equal(rows[1].riverOwner,'b')
 assert.equal(rows[1].tripUntil,second.tripUntil)
})

test('Reinicio · las motos y los remolques son personales y no intervienen en duelos ni encargos',()=>{
 const m=room(),duel=new Match({now:m.now,crowd:false,duel:true})
 m.cars.push({...bike(),owner:null},{...bike(),tractor:true},{...bike(),x:NaN})
 assert.deepEqual(personalFleet(m,m.now),[])
 const before=duel.cars.length
 applyPersonalFleet(duel,[bike()],duel.now)
 assert.equal(duel.cars.length,before)
 assert.deepEqual(personalFleet(duel,duel.now),[])
})
