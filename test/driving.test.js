import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {crashDamage,damageCar} from '../shared/carDamage.js'

// Use the same town geometry as the server, without a renderer or socket.
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export * from './shared/driving.js'
  export {onlineCars} from './online/cars.js'
  export {createCrowd,createNetwork} from './shared/crowd.js'
  export {installObstacles,canMove,floorY} from './shared/physics.js'
  export {blocked,barrier,places,ground,dist,roads} from './world.js'
  export {inBounds} from './shared/perimeter.js'
  export {pt,si,co} from './shared/tunnel.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {createCars,nearCar,exitPoint,drive,carBlocks,createCrowd,installObstacles,canMove,floorY,
 blocked,barrier,places,ground,dist,inBounds,pt,si,co}=bundle.exports
installObstacles()

function local(car,ahead,side=0){
 const s=Math.sin(car.yaw),c=Math.cos(car.yaw)
 const x=car.x+s*ahead+c*side,z=car.z+c*ahead-s*side
 return {x,z,y:ground(x,z)}
}
const distance=(a,b)=>dist(a.x,a.z,b.x,b.z)
const huertasBay={x:18.8,z:-995.35}

test('El bidón de Zapateros 13 deja libre el giro en ambos sentidos',()=>{
 const {roads,createNetwork}=bundle.exports
 const [x,z]=roads[14].pts[2]
 const near=p=>dist(x,z,p.x,p.z)<.01
 const legs=createNetwork(roads,blocked).edges.filter(e=>near(e.from)||near(e.to))
 assert.equal(legs.length,4)
 for(const e of legs){
  assert.notEqual(e.drive,null)
  const {x,z}=e.from,car={...createCars()[0],x,z,y:ground(x,z),yaw:Math.atan2(e.fx,e.fz),speed:4}
  for(let i=0;i<60&&distance(car,e.from)<e.len;i++){
   assert.ok(!drive(car,{forward:1,right:0},.025,[car]))
  }
  assert.ok(distance(car,e.from)>=e.len)
 }
})

test('Los vehículos están aparcados en calles despejadas con las puertas accesibles',()=>{
 const cars=createCars(),[x,z]=places[0]
 assert.deepEqual(cars,createCars())
 assert.equal(new Set(cars.map(c=>c.id)).size,cars.length)
 assert.ok(cars.length>=6&&distance(cars[0],{x,z})<8)
 for(let i=0;i<16;i++)assert.equal(carBlocks(cars,x,z-i),false)
 for(const car of cars){
  assert.ok(car.car&&car.driver===null&&car.speed===0&&inBounds(car.x,car.z,2.4))
  assert.equal(car.y,ground(car.x,car.z))
  for(const d of [-1.22,0,1.22]){
   const p=local(car,d)
   assert.ok(!blocked(p.x,p.z,.97)&&carBlocks(cars,p.x,p.z))
   assert.ok(!carBlocks(cars,p.x,p.z,.35,car.id))
  }
  const seat=exitPoint(car,cars)
  assert.ok(seat&&canMove({},seat.x,seat.z)&&!carBlocks(cars,seat.x,seat.z))
  assert.equal(seat.y,floorY(seat))
  assert.equal(nearCar(cars,seat),car)
  const start={...car}
  // El del ensanche debe girar en el cruce antes de los 18 m. Su prueba
  // de salida a Iglesia mantiene la misma distancia y velocidad mínimas.
  if(distance(car,huertasBay)<.5)continue
  for(let i=0;i<60;i++)drive(car,{forward:1},.05,cars)
  assert.ok(distance(start,car)>18&&car.speed>10)
  Object.assign(car,start)
 }
})

test('El coche granate frente al estanco de Mayor deja libres los dos carriles',()=>{
 const cars=createCars(),car=cars.find(c=>distance(c,{x:101.13,z:-803})<.5)
 assert.ok(car&&car.seed===9&&Math.cos(car.yaw)>.9)
 for(const side of [-1.58,1.58])assert.equal(nearCar(cars,local(car,.22,side)),car)
 const {createNetwork,roads}=bundle.exports
 const directions=new Set()
 for(const e of createNetwork(roads,blocked).edges){
  if(e.drive===null||distance(car,e.from)>8)continue
  for(let d=0;d<=e.len;d+=.25){
   const x=e.from.x+e.fx*d-e.fz*e.drive,z=e.from.z+e.fz*d+e.fx*e.drive
   if(dist(x,z,car.x,car.z)>5)continue
   directions.add(Math.sign(e.fz))
   assert.equal(carBlocks([car],x,z,1.15),false)
  }
 }
 assert.deepEqual(directions,new Set([-1,1]))
})

test('El coche azul sale del ensanche de Huertas y se incorpora a Iglesia',()=>{
 const cars=createCars(),car=cars.find(c=>distance(c,huertasBay)<.5)
 assert.ok(car&&car.seed===7)
 const [[,crossingZ],[x,z]]=bundle.exports.roads[42].pts
 const start={...car}
 for(let i=0;i<60;i++){
  // Volante a la izquierda al llegar al cruce y soltarlo antes de
  // quedar alineado con Iglesia, porque el retorno es progresivo.
  const right=car.z>=crossingZ-1&&car.yaw<.94?-1:0
  drive(car,{forward:1,right},.05,cars)
  assert.ok(car.speed>0)
 }
 assert.ok(distance(start,car)>18&&car.speed>10)
 assert.ok(dist(car.x,car.z,x,z)<12)
})

function driveBothWays(path,maxSteps){
 for(const route of [path,path.toReversed()]){
  const [[x,z],[u,v]]=route,cars=createCars()
  const car=Object.assign(cars[0],{x,z,y:ground(x,z),yaw:Math.atan2(u-x,v-z)})
  let steps=0
  for(const [a,b] of route.slice(1)){
   while(dist(car.x,car.z,a,b)>3){
    const heading=Math.atan2(a-car.x,b-car.z)
    const right=1.8*Math.sin(car.yaw-heading)
    drive(car,{forward:car.speed<4.5?1:0,right},.05,cars)
    assert.ok(++steps<maxSteps&&car.speed>0,'Paso bloqueado en '+car.x+', '+car.z)
   }
  }
 }
}

test('Huertas se recorre en coche en ambos sentidos entre Mayor y García Lorca',()=>{
 const {roads}=bundle.exports
 const path=[...roads[25].pts,...roads[44].pts.slice(1)]
 // Centrar el coche entre la casa y el poste del nº 9.
 path.splice(4,0,[34.52,-1001.54])
 driveBothWays(path,1000)
})

test('Se puede doblar la esquina de Iglesia 3 en ambos sentidos con el solar cerrado',()=>{
 const [huertas,,,iglesia]=bundle.exports.roads[42].pts
 // Centrar el coche en el estrechamiento de entrada y abrirse antes de girar.
 driveBothWays([huertas,[36,-983.15],[39,-981.82],[44.25,-978.85],[47.74,-977.63],iglesia],700)
})

test('Correos permite conducir en los dos sentidos desde Mayor hasta García Lorca',()=>{
 const {roads}=bundle.exports
 const path=[...roads[12].pts,...roads[66].pts.slice(1)]
 // Abrirse a la altura del vehículo estacionado en el 12.
 path.splice(path.findIndex(([,z])=>z> -961),0,[118.27,-961])
 driveBothWays(path,1800)
})

test('El asiento es exclusivo, se entra a pie y se busca otra puerta si hay alguien',()=>{
 const cars=createCars(),[car]=cars,p=exitPoint(car,cars)
 assert.equal(nearCar(cars,local(car,0,3)),null)
 for(const state of [{dead:true},{tunnel:true},{jump:.1},{vy:4},{vault:{}}]){
  assert.equal(nearCar(cars,{...p,...state}),null)
 }
 car.driver='ana'
 assert.equal(nearCar(cars,p),null)
 const q=exitPoint(car,cars,[p])
 assert.ok(q&&distance(q,p)>2)
 const crowd=[]
 for(let i=0;i<6;i++)crowd.push(exitPoint(car,cars,crowd))
 assert.equal(exitPoint(car,cars,crowd),null)
})

test('El coche llega al final de García Lorca, frena ante la cancela y puede retroceder',()=>{
 const car={...createCars()[0],x:98.78,z:-1157.86,yaw:Math.atan2(2.33,-19.57)}
 car.y=ground(car.x,car.z)
 for(let i=0;i<100;i++)drive(car,{forward:1},.05,[car])
 assert.ok(car.z> -1177.75&&car.z< -1177.24)
 assert.equal(car.speed,0)
 assert.ok(exitPoint(car,[car]))
 for(let i=0;i<30;i++)drive(car,{forward:-1},.05,[car])
 assert.ok(car.z> -1174&&car.speed<0)
})

test('El tráfico evita el fondo sin salida del nº 1 y los peatones pueden dar la vuelta',()=>{
 const {roads,createNetwork}=bundle.exports
 const [x,z]=roads[12].pts[0]
 for(const online of [true,false]){
  const {edges}=createNetwork(roads,blocked,online)
  const incoming=edges.filter(e=>e.to.x===x&&e.to.z===z)
  assert.equal(incoming.length,1)
  const [e]=incoming
  assert.equal(e.drive,null)
  assert.notEqual(e.walk,null)
  assert.notEqual(e.reverse.walk,null)
  assert.ok(e.from.z>z)
 }
})

test('El volante gira en el sentido de la marcha, con freno y velocidad limitada',()=>{
 for(const forward of [-1,1])for(const right of [-1,1]){
  const cars=createCars(),[car]=cars,{yaw}=car
  for(let i=0;i<8;i++)drive(car,{forward,right},.1,cars)
  assert.ok(car.speed*forward>2&&(yaw-car.yaw)*right*forward>.25)
  for(let i=0;i<5;i++)drive(car,{forward,right,brake:true},.1,cars)
  assert.equal(car.speed,0)
  const stopped={...car}
  drive(car,{right:-right},.1,cars)
  assert.equal(distance(stopped,car),0)
  assert.equal(car.yaw,stopped.yaw)
 }
 const cars=createCars(),car=cars[1]
 for(let i=0;i<100;i++)drive(car,{forward:15},.05,cars)
 assert.ok(Math.abs(car.speed*3.6-60)<1e-6)
 for(let i=0;i<100;i++)drive(car,{forward:-1},.05,cars)
 assert.equal(car.speed,-5)
 const before={...car}
 drive(car,{forward:NaN,right:NaN},Infinity,cars)
 assert.deepEqual(car,before)
})

test('Los peatones y los otros vehículos frenan el coche y permiten dar marcha atrás',()=>{
 for(const kind of ['player','traffic','parked']){
  const [car,b]=createCars(),cars=[car],actors=[]
  car.driver='ana'
  actors.push({...local(car,1),id:'ana'},{...local(car,2),dead:true})
  const p=local(car,9)
  if(kind==='player')actors.push(p)
  else (kind==='parked'?cars:actors).push({...b,...p,yaw:car.yaw+Math.PI/2})
  car.speed=16
  for(let i=0;i<8;i++)drive(car,{forward:1},.25,cars,actors)
  assert.equal(car.speed,0)
  const stop=distance(car,p)
  assert.ok(stop>(kind==='player'?2.4:3)&&stop<3.4)
  for(let i=0;i<5;i++)drive(car,{forward:-1},.2,cars,actors)
  assert.ok(distance(car,p)>stop+1)
 }
})

test('Los peatones rodean los coches aunque estén aparcados en su ruta',()=>{
 const cars=createCars(),crowd=createCrowd(cars),[x,z]=places[0]
 const players=[{x,z}],walkers=crowd.actors.filter(a=>!a.car)
 // Situar a un peatón en la subida a Correos. Al añadir calles u obstáculos
 // cambian los sorteos de la multitud y puede no pasar nadie por Mayor.
 const {roads,createNetwork}=bundle.exports
 const [u,v]=roads[67].pts[2]
 const mayor=cars[4],walker=walkers[0]
 const edge=createNetwork(roads,blocked).edges.find(e=>e.from.x===u&&e.from.z===v&&e.fx>0)
 const next=edge.to.out.find(e=>e!==edge.reverse)
 const offset=edge.walk*walker.side
 Object.assign(walker,{edge,next,x:u-edge.fz*offset,z:v+edge.fx*offset,
  yaw:Math.atan2(edge.fx,edge.fz),goalX:edge.to.x-edge.fz*offset,goalZ:edge.to.z+edge.fx*offset})
 assert.ok(carBlocks([mayor],walker.goalX,walker.goalZ,.327))
 let closest=Infinity
 for(let i=0;i<1400;i++){
  crowd.step(.025,players)
  for(const a of walkers)assert.ok(!carBlocks(cars,a.x,a.z,.327))
  closest=Math.min(closest,distance(walker,mayor))
 }
 assert.ok(closest<2.7)
 assert.ok((walker.x-mayor.x)*edge.fx+(walker.z-mayor.z)*edge.fz>7)
})

test('En los límites del mapa se puede retroceder después de frenar',()=>{
 const cars=createCars(),car=cars[1]
 for(let i=0;i<90;i++)drive(car,{forward:1},.25,cars)
 assert.equal(car.speed,0)
 assert.ok(inBounds(car.x,car.z,2.35)&&!inBounds(car.x,car.z,2.7))
 for(let i=0;i<8;i++)drive(car,{forward:-1},.25,cars)
 assert.ok(car.speed<0&&inBounds(car.x,car.z,6))
})

test('La predicción de un coche en la N-322 no atraviesa el límite de duelo entre dos paquetes',()=>{
 const {onlineCars}=bundle.exports
 for(const duel of [true,false]){
  for(const local of [false,true]){
   const fleet=onlineCars(duel),car=fleet.cars[0]
   const q={id:'a',x:97,z:-1237.6,y:ground(97,-1237.6),vehicle:car.id,yaw:0,speed:14,steer:0}
   const me=local?q:{id:'b'}
   fleet.reset(fleet.cars.map(c=>({...c})))
   fleet.sync([q],me)
   fleet.update(.11,.12,me,{forward:1},[q])
   assert.ok(inBounds(car.x,car.z,2.35,duel))
   assert.ok(duel?car.z>=-1237.9:car.z< -1238.5)
  }
 }
})

test('La N-322 queda transitable aunque haya peatones en el paso inferior',()=>{
 const [x,,z]=pt(0,0,-13),[u,,v]=pt(0,0,0)
 const car={...createCars()[0],x,z,y:ground(x,z),yaw:Math.atan2(-si,co)}
 const snapshot={...car},actors=[{x:u,z:v,tunnel:true}]
 for(let i=0;i<32;i++)drive(car,{forward:1},.1,[snapshot],actors)
 assert.ok(distance(car,snapshot)>22)
})

test('Aparcar no desgasta el coche y una avería reduce la aceleración y la velocidad punta',()=>{
 assert.equal(crashDamage(5),0)
 assert.ok(crashDamage(9)>0&&crashDamage(9)<crashDamage(14))
 assert.equal(crashDamage(25/3.6),75)
 assert.equal(crashDamage(40/3.6),300)
 assert.equal(crashDamage(100/3.6),300)
 assert.equal(crashDamage(100/3.6,{pickup:true}),6)
 assert.equal(crashDamage(27/3.6,{mini:true}),315)
 assert.equal(crashDamage(18/3.6,{mower:true}),0)
 const car=createCars()[1],damaged={...car}
 damageCar(damaged,1350)
 for(let i=0;i<50;i++){
  for(const c of [car,damaged])drive(c,{forward:1},.1,[c])
  if(i===3)assert.ok(damaged.speed<car.speed)
 }
 assert.ok(damaged.speed>0&&damaged.speed<car.speed*.7)
})

test('Tres choques graves dejan al turismo con 25 disparos de fusil de resistencia',()=>{
 const car=createCars()[0]
 for(let i=0;i<3;i++)assert.equal(damageCar(car,crashDamage(100/3.6,car)),false)
 assert.equal(car.integrity,50)
 for(let i=0;i<24;i++)assert.equal(damageCar(car,36),false)
 assert.equal(damageCar(car,36),true)
})

test('Una verja delgada bloquea el paso a toda velocidad y el acceso al asiento',()=>{
 const cars=createCars(),car=cars[5],start={...car}
 const a=local(car,10,5),b=local(car,10,-5)
 barrier([a.x,a.z],[b.x,b.z],.03)
 car.speed=16
 const crashes=[]
 for(let i=0;i<5;i++){
  const hit=drive(car,{forward:1},.25,cars)
  if(hit)crashes.push(hit)
 }
 assert.deepEqual(crashes,[{damage:300,other:null}])
 assert.equal(car.speed,0)
 assert.ok(distance(start,car)>7&&distance(start,car)<8)
 const across=local(start,10.6)
 assert.ok(canMove({},across.x,across.z))
 assert.equal(nearCar(cars,across),null)
})
