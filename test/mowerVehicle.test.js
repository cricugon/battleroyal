import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {START,INTRO_MS,OUTRO_MS,DUMP,COLS,ROWS,cells,isCut,createMower,beginMowing,advanceMowing,unloadMowing} from '../shared/mowing.js'

// Use the real pitch and world collisions, plus the same rig as the game.
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
   export {Scene,PerspectiveCamera,Vector3} from 'three'
   export {football} from './sportsGround.js'
   export {createCarView} from './carView.js'
   export {actorsReady,makePerson} from './models.js'
   export {ground} from './world.js'
   export {installObstacles} from './shared/physics.js'
   export {traceShot} from './shared/ballistics.js'
   export {onlineCars} from './online/cars.js'
   export * from './shared/driving.js'
 `},bundle:true,platform:'node',format:'cjs',loader:{'.glb':'dataurl'},write:false
})
const bundle={exports:{}}
new Function('module','self','globalThis','createImageBitmap','ProgressEvent',outputFiles[0].text)(
 bundle,globalThis,{location:{search:'?graficos=economico'}},async()=>({width:1,height:1}),class {})
const {Scene,PerspectiveCamera,Vector3,createCarView,actorsReady,makePerson,ground,installObstacles,
 football:f,createCars,nearCar,exitPoint,drive,carBlocks,restoreCars,traceShot}=bundle.exports
installObstacles()

const vehicle=(u=0,v=0)=>({
 id:'mower:1',car:true,mower:true,owner:'Alba',driver:null,seed:0,speed:0,steer:0,integrity:100,
 x:f.x+f.dx*u-f.dz*v,z:f.z+f.dz*u+f.dx*v,y:f.y,yaw:Math.atan2(f.dx,f.dz)
})
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)

test('El cortacésped tiene su propia huella, asiento reservado y salida a pie',()=>{
 const m={...createMower('mower:1'),owner:'Alba'}
 const start={...START,id:'Alba'}
 assert.equal(nearCar([m],start),m)
 const p={...exitPoint(m,[m]),id:'Alba'}
 assert.ok(distance(p,m)<1.4&&!carBlocks([m],p.x,p.z))
 assert.equal(nearCar([m],p),m)
 const other={...p,id:'Luis'}
 assert.equal(nearCar([m],other),null)
 m.owner=null
 assert.equal(nearCar([m],other),m)
 m.driver='Luis'
 assert.equal(nearCar([m],p),null)
 assert.ok(distance(exitPoint(m,[m],[p]),p)>2)
 const ahead=vehicle(-14.2,10)
 assert.ok(!carBlocks([m],ahead.x,ahead.z))
 assert.ok(carBlocks([{...m,mower:false}],ahead.x,ahead.z))
})

test('Se puede segar todo el campo y descargar conduciendo con la física real, sin teletransportes',()=>{
 const m=createMower('mower:ruta'),state=beginMowing(0,m.id)
 let time=INTRO_MS
 advanceMowing(state,time)
 const step=input=>{
  assert.ok(time<600000,'Atasco durante la siega')
  drive(m,input,.05,[m])
  advanceMowing(state,time+=50,m,true)
 }
 // Seguir las líneas en zigzag con la palanca y el freno a 20 Hz.
 const axis=n=>Math.max(-1,Math.min(1,n))
 function go(p){
  const delta=()=>{
   const a=Math.atan2(p.x-m.x,p.z-m.z)-m.yaw
   return Math.atan2(Math.sin(a),Math.cos(a))
  }
  while(Math.abs(delta())>.018)step({right:axis(-2.9*delta()-.4*m.steer)})
  while(distance(p,m)>.12+m.speed*m.speed/24)step({forward:1,right:axis(-1.7*delta())})
  while(m.speed>.01)step({brake:true})
 }
 for(let row=0;row<ROWS;row++){
  const first=cells[row*COLS],last=cells[(row+1)*COLS-1]
  go(row%2?last:first)
  go(row%2?first:last)
  if(state.phase==='unload'){
   go(DUMP)
   assert.ok(unloadMowing(state,time,m))
  }
 }
 // La carga puede haberse llenado a mitad de una pasada.
 for(const [index,p] of cells.entries())if(!isCut(state.cut,index))go(p)
 assert.equal(state.count,cells.length)
 assert.equal(state.phase,'outro')
 assert.equal(advanceMowing(state,state.since+OUTRO_MS),'complete')
 assert.equal(state.phase,'done')
})

test('El cortacésped aparece, queda libre al morir y se conserva solo en la repetición al caducar',()=>{
 const fleet=bundle.exports.onlineCars(),cars=fleet.cars,base=createCars()
 fleet.reset(base)
 const m={...createMower('mower:1'),owner:'Alba'}
 fleet.park(m)
 const replay=fleet.parked
 fleet.sync([])
 assert.equal(cars.at(-1).owner,'Alba')
 fleet.sync([{...m,id:'Alba',vehicle:m.id,radioStartedAt:5250}])
 assert.equal(cars.at(-1).owner,'Alba')
 assert.equal(cars.at(-1).radioStartedAt,5250)
 fleet.park({...m,owner:null,radioStartedAt:5250})
 fleet.sync([])
 assert.equal(cars.at(-1).owner,null)
 assert.equal(cars.at(-1).radioStartedAt,5250)
 fleet.park({id:m.id,removed:true})
 fleet.sync([])
 assert.equal(cars.length,base.length)
 fleet.sync([],null,replay,true)
 assert.equal(cars.at(-1).owner,'Alba')
 assert.equal(cars.at(-1).radioStartedAt,undefined)
 fleet.sync([])
 assert.equal(cars.length,base.length)
 assert.equal(fleet.cars,cars)
})

test('Gira en parado, siega dentro del campo y retrocede tras llegar a la valla',()=>{
 const m=vehicle(-24,8),initial={...m}
 const run=(n,input)=>{for(let i=0;i<n;i++)assert.equal(drive(m,input,.05,[m]),undefined)}
 run(14,{right:1})
 assert.ok(distance(initial,m)<.001&&initial.yaw-m.yaw>1)
 Object.assign(m,initial)
 run(200,{forward:1})
 assert.ok(distance(initial,m)>48&&m.speed===5.2)
 run(45,{forward:1})
 assert.ok(m.speed===0&&distance(initial,m)<54)
 const wall={...m}
 run(35,{forward:-1})
 assert.ok(m.speed===-2.8&&distance(m,wall)>3)
})

test('Los vehículos permanentes vuelven a su plaza sin reponer el cortacésped',()=>{
 const m=vehicle(),cars=createCars(),first=cars[0],start={...first}
 first.x+=10
 first.returnAt=1
 m.returnAt=1
 m.destroyed=true
 const restored=[]
 restoreCars([m,...cars],[],1,c=>restored.push(c),100)
 assert.deepEqual(restored,[first])
 assert.equal(first.x,start.x)
 assert.ok(m.destroyed&&m.returnAt===1)
})

test('La máquina protege los pies pero permite impactos en el conductor y no tiene techo invisible',()=>{
 const m=vehicle(),p={id:'Alba',x:m.x,y:m.y,z:m.z,vehicle:m}
 m.yaw=0
 const shot=(height,z)=>traceShot({x:m.x+4,y:m.y+height,z:m.z+z},{x:-1,y:0,z:0},12,[p],[m])
 assert.equal(shot(.21,0).target,m)
 assert.equal(shot(1.48,.61).target,null)
 assert.equal(shot(1.57,-.34).target,p)
 assert.equal(shot(1.57,-.34).zone,'head')
})

test('El conductor, la hierba y las ruedas se animan y se retira la máquina sin borrar otros coches',async()=>{
 await actorsReady()
 const scene=new Scene(),cam=new PerspectiveCamera(65,1.6,.065,2500)
 const m=vehicle(),permanent=createCars()[1],removed=[]
 const cars=createCarView(scene,ground,id=>{
  const person=makePerson(1)
  person.userData.dispose=()=>{removed.push(id);person.children[0].skeleton.dispose()}
  return person
 })
 const draw=()=>cars.update([permanent,m],m,1/60,m.id)
 draw()
 const [other,a]=cars.agents
 const find=name=>a.group.getObjectByName(name)
 assert.ok(a.group.visible&&a.shadow.visible&&!find('Hierba recogida').visible)
 cars.update([permanent,m],m,1/60,null,[],true)
 assert.ok(!a.group.visible&&!a.shadow.visible)
 draw()
 assert.ok(a.group.visible&&a.shadow.visible)
 m.driver=m.owner;m.fill=.67;m.steer=.3;m.speed=3
 m.x+=f.dx*.3;m.z+=f.dz*.3
 draw()
 assert.ok(find('Delantera').rotation.x>0&&find('Volante').rotation.z<0)
 assert.ok(find('Hierba recogida').visible&&find('Hierba recogida').scale.y===m.fill)
 const pose=cars.camera(cam,m,.016)
 assert.ok(pose.y>f.y+5&&pose.pitch<-.6&&pose.pitch>-.9)
 cam.updateMatrixWorld()
 for(const w of [-.8,.8]){
  const blade=new Vector3(m.x-f.dz*w,m.y+.12,m.z+f.dx*w).project(cam)
  assert.ok(Math.abs(blade.x)<1&&Math.abs(blade.y)<1)
 }
 cars.update([permanent],m,1/60,null)
 assert.deepEqual(removed,['Alba'])
 assert.deepEqual(cars.agents,[other])
 assert.ok(!a.group.parent&&!a.shadow.parent)
})
