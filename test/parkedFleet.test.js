import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {createMontero,monteroPark,monteroReturnMs} from '../shared/montero.js'
import {vegaEntry} from '../shared/vega.js'

const bundle={exports:{}}
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Match} from './server/match.js'
  export * from './server/parkedFleet.js'
 `},platform:'node',bundle:true,format:'cjs',external:['mongodb'],write:false
})
new Function('module','require',outputFiles[0].text)(bundle,createRequire(import.meta.url))
const {Match,publicFleet,applyPublicFleet}=bundle.exports
const start=1_800_000_000_000
const room=(elapsed=0,duel=false)=>new Match({now:start+elapsed,crowd:false,duel})
const freeze=m=>JSON.parse(JSON.stringify(publicFleet(m,m.now)))
const animal=id=>({id,species:'deer',dead:true,size:1.3,points:12,value:{whole:585},
 catchInfo:{hunter:'Lola',at:start-88000,weight:92,zone:'head'},coto:{owner:'vecino',plot:2}})
const restore=(rows,elapsed)=>{
 const m=room(elapsed)
 applyPublicFleet(m,rows,m.now)
 return m
}

test('Reinicio · conductor y copiloto dejan su coche parado y se conserva la carga del Montero',()=>{
 const m=room(),c=m.montero,sedan=m.cars[0]
 Object.assign(c,vegaEntry,{driver:'a',copilot:'b',speed:9,steer:.12,cargo:animal(91),
  extraCargo:[animal(92),animal(93)],radioStartedAt:start-180000})
 Object.assign(sedan,{x:sedan.x+8,driver:'c',speed:5,integrity:42.5,cargo:animal(94)})
 const rows=publicFleet(m)
 c.cargo.catchInfo.weight=0
 c.extraCargo.length=0
 assert.equal(c.driver,'a')
 assert.equal(sedan.speed,5)
 const next=restore(rows,1800),car=next.montero,other=next.cars[0]
 assert.equal(car.driver,null)
 assert.equal(car.copilot,undefined)
 assert.equal(car.speed,0)
 assert.equal(car.steer,0)
 assert.equal(car.radioStartedAt,start-180000)
 assert.equal(car.returnAt,start+monteroReturnMs)
 assert.equal(car.z,vegaEntry.z)
 assert.equal(other.returnAt,start+120000)
 assert.equal(other.x,sedan.x)
 assert.equal(other.integrity,42.5)
 assert.equal(other.driver,null)
 const all=[car.cargo,...car.extraCargo,other.cargo]
 assert.equal(new Set([...all.map(a=>a.id),next.hunting.wild.nextId()]).size,5)
 for(const a of all)assert.deepEqual(a,animal(a.id))
})

test('Reinicio · dos reinicios respetan el plazo inicial y las plazas caducadas vuelven con la carga',()=>{
 const m=room(),[car]=m.cars,home={...car}
 Object.assign(car,{x:car.x+8,integrity:44,returnAt:start+1200})
 Object.assign(m.montero,vegaEntry,{cargo:animal(90),returnAt:start+5100})
 const one=restore(freeze(m),800)
 assert.equal(one.cars[0].returnAt,start+1200)
 assert.equal(one.cars[0].x,car.x)
 const two=restore(freeze(one),2100)
 assert.deepEqual(two.cars[0],home)
 assert.equal(two.montero.z,vegaEntry.z)
 assert.equal(two.montero.returnAt,start+5100)
 const three=restore(freeze(two),5100)
 assert.equal(three.montero.z,monteroPark.z)
 assert.equal(three.montero.returnAt,undefined)
 assert.equal(three.montero.cargo.value.whole,585)
})

test('Reinicio · los restos de un coche destruido descuentan el tiempo que estuvo apagado',()=>{
 const m=room(),car=m.cars[0],home={...car}
 Object.assign(car,{x:car.x+15,destroyed:true,integrity:0,revive:4.5})
 const one=restore(freeze(m),1500)
 assert.equal(one.cars[0].revive,3)
 assert.equal(one.cars[0].destroyed,true)
 const two=restore(freeze(one),5000)
 assert.deepEqual(two.cars[0],home)
})

test('Reinicio · el coche que ya debe volver espera a que se retire el Vespino de su plaza',()=>{
 const prev=room(),car=prev.cars[0],home={...car}
 Object.assign(car,{x:car.x+8,returnAt:start+1200})
 const next=room(1500)
 next.cars.push({...home,id:'vespino-a',owner:'a',vespino:'red'})
 applyPublicFleet(next,freeze(prev))
 assert.equal(next.cars[0].x,car.x)
 assert.equal(next.cars[0].returnAt,start+2000)
 next.cars.pop()
 next.step(.025,start+2000)
 assert.deepEqual(next.cars[0],home)
})

test('Reinicio · la reserva de la laguna guarda su salida y el vehículo del río conserva su ruta',()=>{
 const m=room(),[lake,river]=m.cars
 const origin={x:lake.x,y:lake.y,z:lake.z,yaw:lake.yaw}
 m.players.set('a',{lakeTrip:{car:lake,...origin,slot:2}})
 Object.assign(lake,{lakeOwner:'a',z:-4110})
 Object.assign(river,{driver:'b',riverOwner:'b',harinaRoute:'river'})
 const one=restore(freeze(m),1000)
 one.cars[0].tripUntil=start+8000
 const two=restore(freeze(one),2000)
 assert.equal(two.cars[0].lakeOwner,'a')
 assert.equal(two.cars[0].lakeSlot,2)
 assert.equal(two.cars[0].tripUntil,start+8000)
 assert.deepEqual(two.cars[0].lakeOrigin,origin)
 assert.equal(two.cars[1].harinaRoute,'river')
 assert.equal(two.cars[1].riverOwner,'b')
 assert.equal(two.cars[1].driver,null)
 assert.equal(two.cars[1].returnAt,undefined)
})

test('Reinicio · sin vehículos de misión, privados ni de duelo en las plazas compartidas',()=>{
 const m=room(),duel=room(0,true)
 Object.assign(m.montero,{huntOwner:'a',passenger:true,cargo:animal(2)})
 m.cars.push({...createMontero('montero-2'),expiresAt:start+8000,cargo:animal(3)},
  {id:'bike',vespino:'red',cargo:animal(4)},{id:'truck',woodTruck:true,logs:750},{id:'mission',tractor:true})
 assert.deepEqual(freeze(m),[])
 Object.assign(duel.cars[0],{driver:'b',integrity:50})
 assert.deepEqual(freeze(duel),[])
 const before={...duel.cars[1]}
 applyPublicFleet(duel,[{...before,x:0,integrity:0}])
 assert.deepEqual(duel.cars[1],before)
})
