import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {gate,offsetLane,junction} from '../shared/cementerio.js'
import {inBounds} from '../shared/perimeter.js'

// Probar la simulación del servidor y los pasos de Individual sobre el mismo
// terreno, con las vallas y troncos registrados y sin necesidad de WebGL.
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Match} from './server/match.js'
  export {cemeteryRoad,ground} from './world.js'
  export {createCars,drive} from './shared/driving.js'
  export {installObstacles,moveStep,canMove,rayLimit} from './shared/physics.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module','require',outputFiles[0].text)(bundle,createRequire(import.meta.url))
const {Match,cemeteryRoad,ground,createCars,drive,installObstacles,moveStep,canMove,rayLimit}=bundle.exports
installObstacles()

// Puntos de referencia a menos de un metro, también en las rectas largas.
// El jugador solo recibe órdenes de avanzar, girar y frenar.
function samples(path){
 const result=[path[0]]
 for(const [x,z] of path.slice(1)){
  const [a,b]=result.at(-1),n=Math.ceil(Math.hypot(x-a,z-b))
  for(let i=1;i<=n;i++)result.push([a+(x-a)*i/n,b+(z-b)*i/n])
 }
 return result
}

function follow(path,{walking,solo=false,duel=false}){
 const [[x,z],[a,b]]=path,y=ground(x,z),yaw=Math.atan2(a-x,b-z)
 const m=solo?null:new Match({now:100000,duel,crowd:false})
 const p=solo?{}:m.join({id:'1',name:'Ana'},'pc',duel?'blue':undefined)
 Object.assign(p,{x,y,z,yaw:yaw-Math.PI})
 const car=solo?createCars()[0]:m.cars[0]
 if(!walking){
  Object.assign(car,{x,y,z,yaw})
  if(m){
   m.action(p,{type:'enter',id:car.id})
   assert.equal(p.vehicle,car)
  }
 }
 const actor=walking?p:car,ahead=walking?1.5:9
 const distance=([u,v])=>Math.hypot(actor.x-u,actor.z-v)
 let k=1,peak=0
 for(let i=0;i<(duel?850:8000)&&distance(path.at(-1))>.5;i++){
  while(k+1<path.length&&distance(path[k])<ahead)k++
  const [u,v]=path[k],turn=Math.atan2(u-actor.x,v-actor.z)
  const input={yaw:turn-Math.PI,pitch:0,right:walking?0:-2.2*Math.sin(turn-car.yaw),forward:1}
  // En las rectas acelerar a fondo. Antes de una curva cerrada o al
  // acercarse al destino, frenar hasta la velocidad de la travesía.
  if(!walking){
   peak=Math.max(peak,car.speed)
   const [tx,tz]=path[Math.min(k+35,path.length-1)]
   const bend=Math.atan2(tx-actor.x,tz-actor.z)-car.yaw
   input.brake=car.speed>60/3.6&&(Math.abs(Math.sin(bend))>.14||distance(path.at(-1))<35)
  }
  if(m){
   m.input(p,input)
   m.step(.05,m.now+50)
  }else if(walking)moveStep(p,Math.sin(turn)*3.95*.05,Math.cos(turn)*3.95*.05,null,true)
  else assert.ok(!drive(car,input,.05,[car]))
  if(duel){
   assert.ok(inBounds(actor.x,actor.z,walking?.328:2.36,true))
   if(!walking&&!car.speed)break
  }else if(distance(path[k])>ahead+1||!walking&&!car.speed){
   assert.fail('Corte en el camino en '+[actor.x,actor.z])
  }
 }
 if(duel){
  // El borde antiguo cruza la subida después de la bifurcación de Huertas.
  assert.ok(actor.z< -1180&&actor.z> -1195)
  assert.ok(!inBounds(actor.x,actor.z-1,walking?.328:2.36,true))
 }else{
  assert.ok(distance(path.at(-1))<=.5&&k===path.length-1)
  if(m)assert.equal(p.hp,100)
  if(!walking){
   assert.equal(peak,100/3.6)
   assert.equal(car.integrity,100)
  }
 }
}

const route=samples(cemeteryRoad)
for(const walking of [true,false]){
 const how=walking?'a pie':'en coche'
 for(const solo of [true,false]){
  const mode=solo?'Individual':'Todos contra todos'
  test(mode+' · de Huertas a la N-322 por el cementerio y regreso '+how,()=>{
   assert.deepEqual(cemeteryRoad.at(-1),junction)
   follow(route,{walking,solo})
   follow(route.toReversed(),{walking,solo})
  })
 }
 test('Duelo por equipos · el límite del pueblo frena la subida '+how,()=>{
  follow(route,{walking,duel:true})
 })
}

test('Todos contra todos · los dos márgenes siguen las curvas y dejan los bancales fuera',()=>{
 // Medir donde la vía mantiene el ancho ordinario, entre empalmes.
 for(const side of [-1,1])for(const offset of [8,10,11]){
  for(const [x,z] of samples(offsetLane(side*offset).slice(2,-1))){
   if(side<0&&z< -1380&&z> -1480)continue // Explanada del cementerio.
   if(side<0&&z< -1527&&z> -1579){
    // El prado de San Antonio amplía el margen interior, sin estrecharlo.
    if(offset<=10)assert.ok(inBounds(x,z,.328))
    if(offset===8)assert.ok(inBounds(x,z,2.47))
    assert.ok(!inBounds(x,z,0,true))
    continue
   }
   assert.equal(inBounds(x,z,.328),offset<=10)
   assert.equal(inBounds(x,z,2.47),offset===8)
   assert.ok(!inBounds(x,z,0,true))
  }
 }
 for(const [x,z] of [[150,-1310],[200,-1600],[225,-1780],[200,-1930],[274,-1558],[296,-1577]]){
  assert.ok(!inBounds(x,z))
  assert.ok(!canMove({},x,z))
 }
})

test('La explanada arbolada se puede cruzar hasta la puerta del cementerio',()=>{
 const x=(gate[0][0]+gate[1][0])/2,z=(gate[0][1]+gate[1][1])/2
 assert.ok(inBounds(x,z,.328))
 for(const solo of [false,true]){
  const p={x,z:-1422}
  moveStep(p,0,-31,null,solo)
  assert.ok(p.z>z&&p.z<z+.65)
  assert.ok(!canMove(p,x,z,solo))
 }
 assert.ok(!inBounds(x,z-2))
})

test('El borde interior detiene al jugador y los tiros en la sala pública y permite el paseo libre en Individual',()=>{
 const x=296.49,z=-1535.95,y=ground(x,z)+3
 const p={x,z},solo={x,z}
 moveStep(p,0,20)
 moveStep(solo,0,20,null,true)
 const toEdge=rayLimit(x,y,z,0,0,1,20)
 assert.ok(toEdge>15&&toEdge<16)
 assert.ok(p.z-z>14&&p.z-z<toEdge)
 assert.ok(Math.abs(solo.z-z-20)<1e-6)
 assert.equal(rayLimit(x,y,z,0,0,1,20,false),20)
})
