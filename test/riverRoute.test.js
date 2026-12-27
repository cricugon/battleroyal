import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {RIVER_SPOTS,RIVER_PARK,RIVER_WATER,RIVER_GATE,RIVER_TURN,RIVER_ENTRY} from '../shared/river.js'
import {START} from '../shared/crayfish.js'
import {inBounds,inSoloBounds,boundsFor,RIVER_BOUNDS,DUEL_BOUNDS} from '../shared/perimeter.js'
import {ALCARAZ,JUNCTION,POVEDILLA} from '../shared/povedilla.js'
import {mapViewport} from '../mapViewport.js'

const bundle={exports:{}}
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {carInBounds,exitPoint,nearCar,canBoardCopilot,drive,createCars} from './shared/driving.js'
  export {installObstacles,canMove} from './shared/physics.js'
  export {ground,blocked,meshHeight} from './world.js'
  export {riverHighway,riverWay} from './riverRoute.js'
  export {createCrayfishView} from './crayfishView.js'
  export {Scene} from 'three'
 `},bundle:true,format:'cjs',loader:{'.glb':'empty'},write:false
})
new Function('module','Path2D',outputFiles[0].text)(bundle,class {moveTo(){} lineTo(){} closePath(){}})
const {carInBounds,exitPoint,nearCar,canBoardCopilot,installObstacles,canMove,ground,blocked,meshHeight,riverHighway}=bundle.exports
const {drive,createCars,riverWay}=bundle.exports
installObstacles()
const car={id:'a',car:true,...RIVER_PARK,yaw:RIVER_PARK.yaw+Math.PI,harinaRoute:'river'}

test('Axel · tras la lección desaparecen el halo y la acción de la charca, queda el viaje al río',()=>{
 const {Scene,createCrayfishView}=bundle.exports
 const scene=new Scene(),view=createCrayfishView(scene)
 const p={...START,fishingDone:true}
 const paint=()=>view.paint(p,null,null,true,1000)
 assert.equal(paint().action,'crayfishStart')
 assert.equal(p.crayfishMarker.kind,'start')
 assert.ok(scene.children.some(c=>c.visible))
 p.savingCrayfish=true
 assert.ok(!paint()&&!p.crayfishMarker&&!p.riverMarker)
 Object.assign(p,{savingCrayfish:false,crayfishBusy:true,crayfishDone:true})
 assert.ok(!paint()&&!p.crayfishMarker)
 assert.ok(!scene.children.some(c=>c.visible))
 assert.equal(p.riverMarker.label,'Ir al río')
 Object.assign(p,RIVER_GATE,{vehicle:'car1'})
 assert.equal(paint().action,'riverTravel')
 assert.ok(scene.children.some(c=>c.visible))
 p.team='red'
 assert.ok(!paint()&&!p.riverMarker&&!p.crayfishMarker)
})

test('Villanueva · un permiso para cada desvío tras Alcaraz, nunca en Duelo',()=>{
 assert.ok(ALCARAZ.z<RIVER_TURN.z&&RIVER_TURN.z<JUNCTION.z)
 assert.equal(boundsFor(false,'river'),RIVER_BOUNDS)
 assert.equal(boundsFor(true,'river'),DUEL_BOUNDS)
 for(const {x,z} of [JUNCTION,POVEDILLA]){
  assert.ok(inBounds(x,z,2.4,false,true))
  assert.ok(!inBounds(x,z,0,false,'river'))
 }
 for(const {x,z} of [RIVER_PARK,...RIVER_SPOTS]){
  assert.ok(!inBounds(x,z))
  assert.ok(!inBounds(x,z,0,true,'river'))
  assert.ok(!inBounds(x,z,0,false,true))
 }
})

test('N-322 · con un coche normal se llega al acceso y se vuelve a montar antes de abrir el recorrido',()=>{
 for(const [check,gate,entry,solo] of [
  [inBounds,RIVER_GATE,RIVER_ENTRY,false],[inSoloBounds,RIVER_GATE,RIVER_ENTRY,true]
 ]){
  assert.ok(check(gate.x,gate.z,2.47))
  const normal={id:'a',car:true,...gate,yaw:gate.yaw+Math.PI,speed:0},fleet=[normal]
  assert.ok(!carInBounds(normal,entry.x,entry.z,false))
  for(let d=0;d<=17;d++){
   const x=gate.x+Math.sin(gate.yaw)*d,z=gate.z+Math.cos(gate.yaw)*d
   assert.ok(carInBounds(normal,x,z,false))
   assert.ok(!blocked(x,z,2.4))
  }
  const door=exitPoint(normal,fleet)
  assert.ok(door&&canMove({},door.x,door.z,solo))
  assert.equal(nearCar(fleet,{...door,id:3}),normal)
  for(const {x,y,z} of [gate,entry]){
   assert.ok(Math.abs(ground(x,z)-y)<.02)
   assert.ok(!blocked(x,z,2.47))
   assert.ok(carInBounds(car,x,z,false))
  }
 }
})

test('Villanueva · calzada libre y sin escalones en ambos modos hasta el aparcamiento',()=>{
 for(let i=1;i<riverHighway.length;i++){
  const [x,z]=riverHighway[i-1],[u,v]=riverHighway[i],steps=Math.ceil(Math.hypot(u-x,v-z))
  let prev=ground(x,z)
  for(let j=1;j<=steps;j++){
   const a=x+(u-x)*j/steps,b=z+(v-z)*j/steps,y=ground(a,b),where=a+','+b
   assert.ok(carInBounds(car,a,b,false),where)
   assert.ok(canMove(car,a,b)&&canMove(car,a,b,true),where)
   assert.ok(!blocked(a,b,2.4),where)
   assert.ok(Math.abs(y-prev)<.12,where+' desnivel '+(y-prev))
   prev=y
  }
 }
})

test('Río · el trazado del radar permite girar desde el parque y regresar sin chocar',()=>{
 const {hypot,sin,min,atan2,atan,sqrt}=Math
 function follow(path,yaw){
  const [x,z]=path[0],driver={...car,x,z,y:ground(x,z),yaw,speed:0,steer:0}
  const fleet=[driver,...createCars()],samples=[path[0]]
  for(let i=1;i<path.length;i++){
   const [u,v]=path[i-1],[a,b]=path[i],n=Math.ceil(hypot(a-u,b-v))
   for(let j=1;j<=n;j++)samples.push([u+(a-u)*j/n,v+(b-v)*j/n])
  }
  const gap=([a,b])=>hypot(a-driver.x,b-driver.z)
  let j=1
  for(let time=0;time<270;time+=.04){
   if(gap(path.at(-1))<5)return
   while(j<samples.length-1&&gap(samples[j+1])<gap(samples[j]))j++
   const v=driver.speed,target=samples[min(j+Math.round(3+.4*v),samples.length-1)]
   const angle=atan2(target[0]-driver.x,target[1]-driver.z)-driver.yaw
   const right=-atan(2*sin(angle)*2*1.218/gap(target))*(1+(v/10)**2)/.59
   const fork=gap([RIVER_TURN.x,RIVER_TURN.z])
   const brake=v>min(sqrt(25+16*fork),driver.z<-915?6:driver.z>1770?14:28)
   drive(driver,{forward:1,right,brake},.04,fleet)
   assert.ok(driver.speed>0,'Obstáculo en '+driver.x+','+driver.z)
  }
  assert.fail('No se llegó al destino')
 }
 follow(riverWay,2.449)
 follow(riverWay.filter(([,z])=>z>RIVER_GATE.z).reverse(),Math.PI/2)
})

test('Río · salida, regreso, reserva del vehículo y tres orillas practicables',()=>{
 const parked={...car,riverOwner:8,speed:0},fleet=[parked]
 const door=exitPoint(parked,fleet)
 assert.ok(door)
 assert.equal(nearCar(fleet,{...door,id:8}),parked)
 assert.equal(nearCar(fleet,{...door,id:6}),null)
 assert.ok(!canBoardCopilot({...parked,montero:true,driver:8},{id:6,huntUnlocked:true}))
 for(const {x,y,z} of RIVER_SPOTS){
  assert.equal(ground(x,z),y)
  assert.ok(Math.abs(meshHeight(x-.65,z)-.022-RIVER_WATER)<.03)
  assert.ok(meshHeight(x-1.6,z)<RIVER_WATER-.5)
  for(let i=0;i<=30;i++)assert.ok(canMove(car,door.x+(x-door.x)*i/30,door.z+(z-door.z)*i/30))
  assert.ok(!canMove(car,x-1,z))
 }
})

test('Río · el plano conserva el destino bajo el dedo en pantalla reducida',()=>{
 const canvas={width:1180,height:1020,getBoundingClientRect:()=>({left:9,top:4,width:354,height:306})}
 const {marker,click,worldPoint}=mapViewport(canvas,false,'river')
 for(const [x,z] of [...RIVER_BOUNDS,...riverHighway]){
  const [a,b]=marker([x,z])
  assert.ok(a>=30&&a<=1150&&b>=30&&b<=990)
  const [u,v]=worldPoint(...click({clientX:9+.3*a,clientY:4+.3*b}))
  assert.ok(Math.hypot(x-u,z-v)<1e-8)
 }
})
