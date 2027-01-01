import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {boleaPlots} from '../shared/boleaPlots.js'
import {localPoint,worldPoint} from '../shared/homes.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {createCars,drive,exitPoint,nearCar} from './shared/driving.js'
  export {onlineCars} from './online/cars.js'
  export {Match} from './server/match.js'
  export {applyPublicFleet} from './server/parkedFleet.js'
  export {applyPersonalFleet} from './server/personalFleet.js'
  export {installObstacles} from './shared/physics.js'
  export {ground} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module','require',outputFiles[0].text)(bundle,createRequire(import.meta.url))
const {createCars,drive,exitPoint,nearCar,onlineCars,applyPublicFleet,installObstacles,ground,Match}=bundle.exports
installObstacles()

function garage(plot=boleaPlots[0],level=8){
 const homes={[plot.id]:{level,items:[]}}
 const owner={id:'ana',homes,homePlot:plot.id}
 const visitor={id:'luis',homes,homeVisit:plot.id}
 function vehicle(z=7,x=2.3){
  const at=worldPoint(plot,x,z)
  return {...createCars()[0],...at,yaw:at.yaw+Math.PI,y:ground(at.x,at.z)}
 }
 function move(car,p,forward,actors=[]){
  for(let i=0;i<60;i++)drive(car,{forward},.05,[car],actors,undefined,false,homes,p.homePlot)
  return localPoint(plot,car.x,car.z).z
 }
 return {homes,owner,visitor,vehicle,move}
}

test('La Bolea · el titular puede aparcar, bajar, subir y salir en las dos hileras',()=>{
 for(const plot of boleaPlots){
  const {owner,vehicle,move}=garage(plot,10)
  const car=vehicle()
  const depth=move(car,owner,1,[{...worldPoint(plot,2.3,-1),homeFloor:1}])
  assert.ok(depth< -2.12&&depth> -2.4,plot.id+' · '+depth)
  const door=exitPoint(car,[car],[],false,false,owner)
  assert.ok(door)
  assert.equal(nearCar([car],{...owner,...door}),car)
  assert.ok(move(car,owner,-1)>5,plot.id)
 }
})

test('La Bolea · ni visitas, ni pasajeros, ni vehículos por la puerta peatonal',()=>{
 const {owner,visitor,vehicle,move}=garage()
 for(const p of [visitor,{homePlot:'B02'},{}])assert.ok(move(vehicle(),p,1)>2.12)
 assert.ok(move({...vehicle(),montero:true,copilot:visitor.id},owner,1)>2.12)
 const bike={...vehicle(6,0),vespino:'red',owner:owner.id}
 assert.ok(move(bike,owner,1)>.7)
 const car=vehicle(-1.7)
 const door=exitPoint(car,[car],[],false,false,owner)
 assert.ok(door)
 for(const p of [visitor,{...owner,homeFloor:-1},{...owner,homeFloor:1}]){
  assert.equal(nearCar([car],{...p,...door}),null)
  assert.equal(exitPoint(car,[car],[],false,false,p),null)
 }
 // El tabique separa el pasillo del coche incluso para el titular.
 assert.equal(nearCar([car],{...owner,...worldPoint(boleaPlots[0],.1,-1.7)}),null)
})

test('La Bolea · al cambiar de titular con el morro dentro solo se puede retroceder',()=>{
 const {visitor,vehicle,move}=garage()
 const car=vehicle(1.5)
 assert.ok(Math.abs(move(car,visitor,1)-1.5)<.001)
 assert.ok(move(car,visitor,-1)>5)
})

test('La Bolea · la caja del remolque comprueba la cochera marcha atrás',()=>{
 const {vehicle,owner,visitor,move}=garage()
 const truck=vehicle(8)
 truck.yaw-=Math.PI
 truck.trailerYaw=truck.yaw
 truck.woodTruck=true
 assert.ok(move({...truck},visitor,-1)>6.2)
 assert.ok(move({...truck},owner,-1)<4)
})

test('La Bolea · la sala protege el vehículo y permite al titular volver a conducirlo',()=>{
 const {homes,owner,vehicle}=garage()
 const m=new Match({now:100000,crowd:false})
 m.homes=homes
 const driver=m.join({id:owner.id,name:'Ana',homePlot:owner.homePlot})
 const outsider=m.join({id:'luis',name:'Luis'})
 const car=Object.assign(m.cars[0],vehicle(-2))
 const door=exitPoint(car,m.cars,[],false,false,driver)
 assert.ok(door)
 Object.assign(outsider,door,{homeVisit:owner.homePlot})
 m.action(outsider,{type:'enter',id:car.id})
 assert.equal(car.driver,null)
 m.mount(outsider,car)
 assert.equal(car.driver,null)
 Object.assign(outsider,worldPoint(boleaPlots[0],2.3,4),{homeVisit:null})
 assert.equal(m.harmCar(car,2000,outsider),false)
 Object.assign(driver,door,{shieldUntil:0})
 m.action(driver,{type:'enter',id:car.id})
 assert.equal(car.driver,driver.id)
 assert.equal(m.harmCar(car,2000,outsider),false)
 assert.equal(car.integrity,100)
 m.action(driver,{type:'exit'})
 assert.equal(car.driver,null)
 assert.equal(nearCar(m.cars,driver),car)
 m.action(driver,{type:'enter',id:car.id})
 assert.equal(car.driver,driver.id)
})

test('La Bolea · predicción sin adelantar la ventanilla de un acompañante al interior',()=>{
 const {owner,visitor,vehicle,homes}=garage()
 for(const withRider of [false,true]){
  const fleet=onlineCars(),car={...vehicle(2.7),montero:true}
  const me={...owner,...car,id:owner.id,vehicle:car.id,yaw:car.yaw-Math.PI,speed:14}
  const players=withRider?[me,{...visitor,vehicle:car.id,copilot:true}]:[me]
  fleet.reset([car])
  fleet.sync(players,me)
  const q=fleet.update(.1,.1,me,{forward:1},players,[],homes)
  const at=localPoint(boleaPlots[0],q.x,q.z)
  assert.ok(withRider?at.z>2.12:at.z<2.12)
 }
})

test('La Bolea · la moto y la carga del carro se conservan al recuperar un garaje que cambió de dueño',()=>{
 const plot=boleaPlots[0],{vehicle,homes}=garage(plot)
 for(const own of [true,false])for(const truck of [true,false]){
  const m=new Match({now:100000,crowd:false})
  m.homes=homes
  const row={...vehicle(-2.2),owner:'ana',homePlots:own?[plot.id]:[],
   ...(truck?{woodTruck:true,logs:198}:{vespino:'plum'})}
  bundle.exports.applyPersonalFleet(m,[row],m.now)
  const car=m.cars.at(-1)
  assert.equal(car.owner,'ana')
  if(truck)assert.equal(car.logs,198)
  if(own)assert.equal(car.x,row.x)
  else assert.ok(localPoint(plot,car.x,car.z).z>4)
 }
})

test('La Bolea · un reinicio mantiene el aparcamiento válido y libera una habitación ocupada',()=>{
 for(const level of [7,8]){
  const {vehicle,homes}=garage(boleaPlots[0],level)
  const car=vehicle(-2),match={cars:createCars(),homes,occupants:()=>[],now:1000}
  const start={...match.cars[0]}
  applyPublicFleet(match,[{...car,returnAt:100000}])
  const parked=match.cars[0]
  assert.equal(parked.x,level===8?car.x:start.x)
  assert.equal(parked.z,level===8?car.z:start.z)
  assert.equal(parked.returnAt,level===8?100000:undefined)
 }
})
