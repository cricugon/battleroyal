import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {crashDamage,damageCar} from '../shared/carDamage.js'
import {vegaEntry,vegaEnd,frontage,roadEdge,plots,groves,ridgeX,trailHeads,trailZ,mountainEdge,vegaHeight,onVegaTrack} from '../shared/vega.js'
import {trailTrees} from '../shared/poplar.js'
import {huntTowers} from '../shared/huntTowers.js'
import {trailerPoint} from '../shared/woodTruck.js'
import {cubillo,cubilloEntry,atCubilloExit,mechanic,insideWorkshop,practice} from '../shared/cubillo.js'
import {vegaTurn,townReturn,atTurn,atEntry,travelPoint,farEnd} from '../shared/vegaTravel.js'
import {bikeParks,townBikeParks,vegaBikeParks,navaBikeParks,cubilloBikeParks,bikeParkAt,onBikePavement} from '../shared/bikeParks.js'
import {navaEntry,navaEnd} from '../shared/nava.js'
import {bonanzaGate,west,east,atBonanza,atRobledoExit,atArquilloExit,highwayPoint,roadSpaces} from '../shared/n322.js'

const bundle={exports:{}}
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export * from './shared/driving.js'
  export {traceShot} from './shared/ballistics.js'
  export {installObstacles,canMove,floorY,rayLimit} from './shared/physics.js'
  export {ground} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
new Function('module',outputFiles[0].text)(bundle)
const {createCars,drive,carBlocks,carInBounds,exitPoint,nearCar,missionVehicle,restoreCars,
 recoverySpace,traceShot,installObstacles,canMove,ground,floorY,rayLimit}=bundle.exports
installObstacles()

const owner='Ana'
const bike={id:'vespino-'+owner,vespino:'red',owner}
function vehicle(model={},x=vegaEntry.x,z=vegaEntry.z,yaw=Math.PI){
 return {...createCars()[0],...model,x,y:ground(x,z),z,yaw}
}
function dismount(car){
 const door=exitPoint(car,[car])
 assert.ok(door&&canMove(car,door.x,door.z))
 assert.equal(carBlocks([car],door.x,door.z),false)
 assert.equal(nearCar([car],{...door,id:owner,huntUnlocked:true}),car)
 return door
}

test('Viaje · el ramal de Huertas se alcanza conduciendo y la vuelta mira al pueblo',()=>{
 for(const model of [{},bike]){
  const x=163.26,z=-1139.3
  const car=vehicle(model,x,z,Math.atan2(vegaTurn.x-x,vegaTurn.z-z))
  for(let i=0;i<200&&!atTurn(car);i++)drive(car,{forward:1},.05,[car])
  assert.ok(atTurn(car))
  dismount(car)
  const back=vehicle(model,townReturn.x,townReturn.z,townReturn.yaw+Math.PI)
  assert.ok(recoverySpace(back,[back],[]))
  for(let i=0;i<80;i++)drive(back,{forward:1},.05,[back])
  assert.ok(back.x<townReturn.x-10&&back.z>townReturn.z+10)
 }
})

test('Vega · todo el camino en ambos sentidos, con salida a pie y marcha atrás en los extremos',()=>{
 for(const model of [{},bike])for(const out of [true,false]){
  const car=out?vehicle(model):vehicle(model,vegaEntry.x,vegaEnd+4,0)
  assert.ok(recoverySpace(car,[car],[]))
  let peak=0
  for(let i=0;i<1500;i++){
   drive(car,{forward:1},.1,[car])
   peak=Math.max(peak,car.speed)
   if(!car.speed)break
  }
  assert.equal(peak,(model.vespino?50:100)/3.6)
  assert.equal(car.speed,0)
  assert.ok(out?car.z-vegaEnd<3:atEntry(car))
  assert.ok(carInBounds(car,car.x,car.z,false))
  dismount(car)
  drive(car,{forward:-1},.2,[car])
  assert.ok(car.speed<0)
 }
})

test('Vega · Individual y sala pública, sin atravesar cancelas ni taludes entre sendas',()=>{
 const {x,z}=vegaEntry
 assert.equal(canMove(vegaEntry,x,z,true),true)
 assert.equal(canMove(vegaEntry,x,z,false,true),false)
 for(const model of [{mower:true},{cupra:true,harinaRoute:true},{mini:true},{pickup:true}]){
  assert.equal(carInBounds(vehicle(model),x,z,false),false)
 }
 for(const model of [{},bike]){
  assert.equal(carInBounds(vehicle(model),x,z,true),false)
  for(const sign of [-1,1]){
   const car=vehicle(model,x,plots[1].gate.z,sign*Math.PI/2)
   car.vegaOwned=[plots[1].id]
   car.speed=model.vespino?50/3.6:100/3.6
   for(let i=0;i<3&&car.speed;i++)drive(car,{forward:1},.25,[car])
   assert.equal(car.speed,0)
   const half=model.vespino?.85:2.12
   assert.ok(car.x-half>=frontage&&car.x+half<=roadEdge(car.z))
   assert.ok(dismount(car).x>frontage)
  }
 }
})

// Sigue un punto del trazado unos metros por delante con el mismo volante
// y acelerador que recibe el servidor. No se corrige la posición a mano.
test('El Cubillo · al final del camino se viaja a la N-322 y de vuelta, solo en Todos contra todos',()=>{
 assert.equal(travelPoint(vegaEntry,'cubillo',[]),undefined)
 assert.equal(travelPoint({...farEnd,team:'rojo'},'cubillo',[]),undefined)
 assert.equal(travelPoint(farEnd,'cubillo',[]),cubilloEntry)
 assert.equal(travelPoint(cubilloEntry,'vegaEnd',[]),farEnd)
 assert.equal(travelPoint(mechanic,'vegaEnd',[]),undefined)
 for(const model of [{},bike]){
  const car=vehicle(model,cubilloEntry.x,cubilloEntry.z,Math.PI)
  assert.ok(recoverySpace(car,[car],[]))
  assert.ok(atCubilloExit(dismount(car)))
  assert.equal(carInBounds(car,car.x,car.z,true),false)
  for(let i=0;i<240&&car.z>cubillo.z-15;i++)drive(car,{forward:1},.05,[car])
  assert.ok(car.z<cubillo.z-14)
  assert.ok(!carInBounds(car,mechanic.x,mechanic.z,false))
  assert.ok(!atCubilloExit(dismount(car)))
 }
})
test('El Cubillo · explanada despejada, límites, puertas a pie y obstáculos de la nave',()=>{
 const {x,z,width,depth}=practice
 const p={...cubillo}
 for(let i=-width/2;i<=width/2;i++)for(let j=-depth/2;j<=depth/2;j++){
  assert.ok(canMove(p,x+i,z+j))
  assert.equal(floorY({x:x+i,z:z+j}),0)
 }
 assert.ok(canMove(p,x,z,true)&&!canMove(p,x,z,false,true))
 assert.ok(!canMove(p,x+99,z)&&!canMove(p,x,z+57))
 for(let i=cubilloEntry.z;i>mechanic.z+1;i-=.25)assert.ok(canMove(p,mechanic.x,i))
 assert.ok(insideWorkshop(mechanic.x,mechanic.z))
 assert.ok(!canMove(p,mechanic.x,mechanic.z))
 assert.ok(!canMove(p,x-10,z-24))
 assert.ok(rayLimit(x-10,1.35,z,0,0,-1,50)<24)
 assert.ok(rayLimit(x,1.35,z,0,0,-1,50)>30)
})

test('N-322 · entradas separadas del aviso, con coche, Vespino, Montero y a pie',()=>{
 for(const [gate,to] of [[bonanzaGate,'cubillo'],[west,'bonanza']]){
  assert.ok(!highwayPoint({...gate,team:'rojo'},to))
  assert.ok(!highwayPoint({...gate,copilot:true},to))
  assert.ok(!highwayPoint({...gate,dead:true},to))
  const dest=highwayPoint(gate,to)
  assert.ok(dest&&!atBonanza(dest)&&!atRobledoExit(dest)&&!atArquilloExit(dest))
  assert.ok(canMove(dest,dest.x,dest.z,true)&&canMove(dest,dest.x,dest.z))
  const {x,z,yaw}=roadSpaces(dest).next().value
  for(const model of [{},bike,{montero:true}]){
   const car=vehicle(model,x,z,yaw)
   assert.ok(recoverySpace(car,[car],[]))
   dismount(car)
   for(let i=0;i<(to==='cubillo'?420:110);i++)drive(car,{forward:1},.05,[car])
   if(to==='cubillo')assert.ok(atArquilloExit(car),JSON.stringify(car))
   else assert.ok(car.z>z+15)
  }
 }
 assert.ok(!highwayPoint(bonanzaGate,'bonanza')&&!highwayPoint(west,'cubillo'))
 assert.ok(!highwayPoint(east,'bonanza')&&!atArquilloExit(west))
 const car=vehicle({},cubillo.x,cubillo.z+28,-Math.PI/2)
 for(let i=0;i<180;i++)drive(car,{forward:1},.05,[car])
 assert.ok(atRobledoExit(car))
})

function follow(car,x,z,cars=[car]){
 const angle=Math.atan2(x-car.x,z-car.z)-car.yaw
 const right=-2*Math.atan2(Math.sin(angle),Math.cos(angle))
 drive(car,{forward:car.speed<4?1:0,right},.05,cars)
 assert.ok(car.speed>0,'Obstáculo en '+[car.x,car.z,car.yaw])
}

const woodTruck={woodTruck:true,owner,logs:750}
const forestVehicles=[{},bike,{montero:true},{crayfish:true,woodTrip:true,owner},woodTruck]
test('Vega · desde el camino se gira y se aparca entre las seis filas de cada chopera',()=>{
 for(const model of forestVehicles)for(const g of groves)for(let i=0;i<5;i++){
  const lane=g.z+5.75+i*5.5,x=vegaEntry.x
  const car=vehicle(model,x,lane-14,0)
  function to(u,v){
   for(let j=0;j<90;j++){
    if(Math.hypot(u-car.x,v-car.z)<3)return
    follow(car,u,v)
   }
   assert.fail('No se alcanza el pasillo '+lane)
  }
  to(x,lane-4)
  for(let j=1;j<=16;j++){
   const a=j*Math.PI/32
   to(x-4+4*Math.cos(a),lane-4+4*Math.sin(a))
  }
  for(let u=x-5;u>=g.x+6;u--)to(u,lane)
  assert.ok(car.x<g.x+10)
  if(car.woodTruck)assert.ok(trailerPoint(car).x<g.x+16)
  car.speed=0
  dismount(car)
 }
})

test('Vega · salir de la vereda para cargar en el monte respeta árboles, torretas, postes y lindes',()=>{
 for(const model of forestVehicles){
  const z=-4172,car=vehicle(model,ridgeX(z),z,-Math.PI/2)
  for(let n=0;n<100&&car.x>4016;n++)follow(car,4012,z)
  assert.ok(car.x<=4016&&!onVegaTrack(car.x,car.z))
  car.speed=0
  dismount(car)
  assert.ok(!carInBounds(car,car.x,car.z,true))
  for(const g of groves){
   assert.ok(!carInBounds(car,frontage,g.gateZ+14,false))
   assert.ok(!carInBounds(car,frontage,g.gateZ-14,false))
   assert.ok(!carInBounds(car,g.x,g.gateZ,false))
   assert.ok(!carInBounds(car,g.trees[0].x,g.trees[0].z,false))
  }
  for(const plot of plots)assert.ok(!carInBounds(car,frontage,plot.gate.z,false))
  for(const t of huntTowers){
   assert.ok(!carInBounds(car,t.x,t.z,false))
   assert.ok(!carInBounds(car,t.x,t.entryZ-.2,false))
  }
  for(const t of trailTrees)assert.ok(!carInBounds(car,t.x,t.z,false))
 }
})

test('Vega · las nueve sendas permiten subir, aparcar y bajar en turismo, Montero y Vespino',()=>{
 for(const model of [{},{montero:true},bike])for(const head of trailHeads){
  for(const direction of [1,-1]){
   const x=direction>0?vegaEntry.x:ridgeX(trailZ(head,vegaEntry.x+28))
   const z=trailZ(head,x),aim=x+direction*3
   const car=vehicle(model,x,z,Math.atan2(aim-x,trailZ(head,aim)-z))
   for(let i=0;i<200&&(direction>0?car.x<ridgeX(car.z)-.4:car.x>vegaEntry.x);i++){
    const ahead=car.x+direction*3
    follow(car,ahead,trailZ(head,ahead))
   }
   assert.ok(direction>0?car.y>6:car.y===0)
   dismount(car)
  }
 }
})

test('Vega · desde el camino se sube por V01, se recorre la vereda y se baja por V20 sin salir al escarpe',()=>{
 for(const model of [{},{montero:true},bike]){
  const first=trailHeads[0],last=trailHeads.at(-1),start=vegaEntry.x
  const car=vehicle(model,start,first+10,Math.PI)
  function to(x,z){
   for(let i=0;i<80;i++){
    if(Math.hypot(car.x-x,car.z-z)<4)return
    follow(car,x,z)
   }
   assert.fail('No se alcanza '+[x,z])
  }
  for(let z=first+10;z>first;z--)to(start,z)
  for(let x=start;x<ridgeX(trailZ(first,x));x++)to(x,trailZ(first,x))
  for(let z=trailZ(first,car.x);z>trailZ(last,car.x);z--)to(ridgeX(z),z)
  assert.ok(car.y>6)
  assert.ok(!carInBounds(car,mountainEdge(car.z),car.z,false))
  assert.ok(!carInBounds(car,ridgeX(vegaEnd+4),vegaEnd+4,false))
  assert.ok(!carInBounds(car,car.x,car.z,true))
  for(let x=car.x;x>=start-3;x--)to(x,trailZ(last,x))
  assert.equal(car.y,0)
  dismount(car)
 }
})

test('Vega · la ladera detiene los disparos a ras del camino y sostiene a los peatones',()=>{
 const z=trailHeads[0]-43,x=ridgeX(z),y=vegaHeight(x,z)
 assert.ok(y>6)
 assert.equal(ground(x,z),y)
 assert.equal(floorY({x,z}),y)
 const distance=rayLimit(vegaEntry.x,1.6,z,1,0,0,70)
 assert.ok(distance>2&&distance<10)
 assert.ok(Math.abs(vegaHeight(vegaEntry.x+distance,z)-1.6)<.02)
 assert.equal(rayLimit(x,y+1.6,z,-1,0,0,50),50)
})

test('Vega · el coche y el Vespino pueden dar media vuelta a baja velocidad',()=>{
 for(const model of [{},bike]){
  const car=vehicle(model,frontage+1.6,-4100)
  for(let i=0;i<200&&Math.abs(car.yaw)>.04;i++){
   drive(car,{forward:car.speed<2.5?1:0,right:1},.025,[car])
   assert.ok(car.speed>0&&carInBounds(car,car.x,car.z,false))
  }
  assert.ok(Math.abs(car.yaw)<=.04)
  dismount(car)
 }
})

test('Vespino · la velocidad de cada montaje coincide con el taller y nunca supera los 90 km/h',()=>{
 for(const [bikeParts,top] of [[[],50],[['carb'],65],[['variator'],75],[['seat','rims','screen'],50],
  [['carb','variator'],90],[['carb','variator','plug','tyres','shocks','brakes','carb'],90]]){
  const m=vehicle({...bike,bikeParts})
  for(let i=0;i<200;i++){
   drive(m,{forward:1},.1,[m])
   assert.ok(m.speed<=top/3.6)
  }
  assert.equal(m.speed,top/3.6)
 }
})

test('Vespino · bujía, neumáticos, muelles y frenos cambian la salida, el giro y la frenada',()=>{
 function simulate(bikeParts,speed,input){
  const m=vehicle({...bike,bikeParts,speed},vegaEntry.x,-4100)
  drive(m,input,.2,[m])
  return m
 }
 const start=parts=>simulate(parts,0,{forward:1}).speed
 const brake=parts=>simulate(parts,12,{brake:true}).speed
 const turn=parts=>Math.abs(simulate(parts,9,{right:.78,forward:.4}).steer)
 assert.ok(start(['plug'])>start([]))
 assert.ok(turn(['shocks'])>turn([]))
 assert.ok(turn(['tyres'])>turn([]))
 assert.ok(brake(['tyres'])<brake([]))
 assert.ok(brake(['brakes'])<brake([]))
 assert.ok(brake(['brakes','tyres'])<brake(['brakes']))
 assert.equal(turn(['rims','seat','screen']),turn([]))
})

test('Vespino · solo monta el propietario y no se ocupa una plaza pública al restaurar la flota',()=>{
 const cars=createCars(),first={...cars[0]}
 const m=vehicle({...bike,returnAt:1})
 const door=dismount(m)
 assert.equal(missionVehicle(m),undefined)
 assert.equal(nearCar([m],{...door,id:'Luis'}),null)
 assert.equal(nearCar([{...m,owner:null}],door),null)
 assert.equal(carBlocks([m],m.x+.75,m.z),false)
 assert.equal(carBlocks([m],m.x,m.z+.7),true)
 Object.assign(cars[0],{x:4000,z:-4150,returnAt:1})
 const returned=[]
 restoreCars([m,...cars],[],.05,c=>returned.push(c),100)
 assert.deepEqual(returned,[first])
 assert.equal(m.x,vegaEntry.x)
})

test('Vespino · los once aparcamientos tienen cinco plazas accesibles y salida con las contiguas ocupadas',()=>{
 assert.equal(townBikeParks.length,4)
 assert.equal(bikeParks.length,11)
 const group=bikeParks.flatMap(park=>{
  assert.equal(park.spaces.length,5)
  for(const p of park.spaces){
   assert.equal(bikeParkAt(p),park)
   assert.ok(onBikePavement(p.x,p.z))
   assert.ok(canMove(p,p.x,p.z))
  }
  return park.spaces
 }).map(({x,z,yaw},owner)=>vehicle({...bike,owner,id:'vespino-'+owner},x,z,yaw))
 const fleet=[...group,...createCars()]
 for(const m of group){
  assert.ok(recoverySpace(m,fleet,[]))
  const door=exitPoint(m,fleet)
  assert.equal(nearCar(fleet,{...door,id:m.owner}),m)
  const moving={...m}
  if(vegaBikeParks.includes(bikeParkAt(m))){
   // Antes del otro lado del camino hay que girar para seguir la valla.
   for(const direction of [1,-1]){
    const v={...m}
    for(let i=0;i<80&&Math.abs(v.z-m.z)<9;i++){
     follow(v,vegaEntry.x,v.x>vegaEntry.x+2.35?m.z:v.z+direction*3,fleet)
    }
    assert.ok(direction*(v.z-m.z)>=9)
   }
   continue
  }
  for(let i=0;i<45;i++)drive(moving,{forward:1},.05,fleet)
  // Al acelerar en línea recta se sale de la explanada.
  assert.ok((moving.x-m.x)*Math.sin(m.yaw)+(moving.z-m.z)*Math.cos(m.yaw)>8)
 }
})

test('Vespino · los aparcamientos rurales quedan fuera del viaje y no obstruyen las llegadas',()=>{
 const entries=[
  [vegaBikeParks[0],vegaEntry,6],
  [vegaBikeParks[1],farEnd,6],
  [navaBikeParks[0],navaEntry,7],
  [navaBikeParks[1],navaEnd,7],
  [cubilloBikeParks[0],cubilloEntry,8],
  [cubilloBikeParks[1],west,12,highwayPoint(bonanzaGate,'cubillo')],
  [cubilloBikeParks[2],east,12,{...east,z:east.z-3,yaw:Math.PI/2}]
 ]
 const fleet=entries.flatMap(([park])=>park.spaces).map(({x,z,yaw},owner)=>vehicle({...bike,owner,id:'moto'+owner},x,z,yaw))
 for(const [park,p,radius,point=p] of entries){
  const distance=Math.hypot(p.x-park.x,p.z-park.z)
  assert.ok(distance<25&&distance>=radius+4.6)
  assert.equal(bikeParkAt(p),undefined)
  for(let j=0;j<=32;j++){
   const x=p.x+(park.x-p.x)*j/32,z=p.z+(park.z-p.z)*j/32
   assert.ok(canMove(p,x,z))
  }
  const slot=roadSpaces(point).next().value
  for(const model of [bike,{}])assert.ok(recoverySpace(vehicle(model,slot.x,slot.z,slot.yaw),fleet,[]))
 }
})

test('Vespino · el bastidor resiste impactos y balas pero el piloto queda expuesto',()=>{
 const m=vehicle(bike,4000,-4100,0)
 assert.equal(crashDamage(30,m),0)
 assert.equal(damageCar(m,100000),false)
 assert.equal(m.integrity,100)
 const pilot={id:owner,x:m.x,y:m.y,z:m.z,vehicle:m}
 const shoot=(y,z)=>traceShot({x:m.x-7,y,z:m.z+z},{x:1,y:0,z:0},20,[pilot],[m])
 const frame=shoot(.45,-.5)
 assert.equal(frame.target,m)
 assert.equal(frame.zone,'car')
 assert.equal(shoot(1.61,-.13).zone,'head')
 assert.equal(shoot(1.19,-.13).zone,'torso')
 assert.equal(shoot(.62,0).zone,'legs')
 assert.equal(shoot(1.48,.78).target,null)
 const behind=dx=>traceShot({x:m.x+dx,y:1.6,z:m.z-6},{x:0,y:0,z:1},15,[pilot],[m])
 assert.equal(behind(0).zone,'head')
 for(const sign of [-1,1]){
  m.speed=11;m.steer=.15*sign
  assert.equal(behind(0).target,null)
  assert.equal(behind(.34*sign).zone,'head')
 }
 m.speed=m.steer=0
 const car=vehicle({},4000,-4105,0)
 car.speed=100/3.6
 const crash=drive(car,{forward:1},.2,[m,car])
 assert.equal(crash.other,m)
 assert.equal(crash.otherDamage,0)
 assert.equal(crash.damage,300)
})
