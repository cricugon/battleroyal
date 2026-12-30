import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {julesStart,julesFence,julesParking,yardMachines} from '../shared/julesYard.js'
import {navaPlots,navaDemo,navaHeight} from '../shared/nava.js'
import {tractors,tools} from '../shared/navaShop.js'
import {bikeShopSpot} from '../shared/vespino.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Scene,Vector3,PerspectiveCamera,Color} from 'three'
  export {julesWorkshop} from './julesWorkshop.js'
  export {townReflection} from './reflection.js'
  export {createJulesScene,createJulesEscort,createFieldTractor} from './julesScene.js'
  export {shopMachine} from './julesMachinery.js'
  export {createCarView} from './carView.js'
  export {createJulesView} from './julesView.js'
  export {actorsReady} from './models.js'
  export {installObstacles} from './shared/physics.js'
  export {drive} from './shared/driving.js'
  export {FieldWork} from './server/farmTractor.js'
  export {bikeLines} from './shared/bikeIntro.js'
  export {parkTractor,julesLines} from './shared/jules.js'
  export {ground,blocked} from './world.js'
 `},bundle:true,format:'cjs',platform:'node',loader:{'.glb':'dataurl'},write:false
})
const bundle={exports:{}}
const context={
 createImageData:()=>({data:[]}),putImageData(){},roundRect(){},createLinearGradient:()=>({addColorStop(){}}),
 scale(){},save(){},restore(){},translate(){},beginPath(){},lineTo(){},closePath(){},
 moveTo(){},arc(){},fill(){},stroke(){},fillRect(){},strokeRect(){},fillText(){},strokeText(){}
}
const init=new Function('module','self','globalThis','createImageBitmap','ProgressEvent','innerWidth','innerHeight','document',outputFiles[0].text)
init(bundle,globalThis,{location:{search:'?graficos=economico'}},async()=>({width:1,height:1}),class {},390,844,
 {createElement:()=>({getContext:()=>context})})
const {Scene,actorsReady,installObstacles,ground,blocked,parkTractor,drive,Vector3,PerspectiveCamera,
 createJulesScene,createJulesEscort,createFieldTractor,julesLines}=bundle.exports

test('Cubillico · el reflejo del pueblo admite la maquinaria de Jules al arrancar',()=>{
 const {julesWorkshop,townReflection,Color}=bundle.exports
 const yard=new Scene()
 julesWorkshop(yard)
 const mirror=townReflection(new Color())(julesStart.x,julesStart.z,1)
 assert.ok(mirror.children.some(mesh=>mesh.visible))
 assert.ok(yard.children.length>0)
 for(const {geometry,userData} of yard.children){
  assert.equal(geometry.index.count,geometry.attributes.position.count)
  assert.equal(geometry.index.count,3*userData.tris)
  assert.ok(geometry.index.array.every((i,n)=>i===n))
 }
})

test('Cubillico · hueco junto a la valla y salida del tractor entre los dos pilares',()=>{
 installObstacles()
 for(const {x,z} of yardMachines)assert.ok(blocked(x,z,.1))
 for(const {x,z} of [julesStart,julesFence])assert.ok(!blocked(x,z,.6))
 const car=parkTractor('tractor',[],[julesStart])
 assert.equal(car.x,julesParking.x)
 assert.equal(car.z,julesParking.z)
 const route=[[240,-868.5],[234,-867.4],[229.75,-865.45],[226.32,-859.4],[215.03,-836.34]]
 let next=0
 for(let i=0;i<900&&next<route.length;i++){
  const [x,z]=route[next]
  if(Math.hypot(x-car.x,z-car.z)<2.57){next++;continue}
  const angle=Math.atan2(x-car.x,z-car.z)-car.yaw
  const right=-3*Math.atan2(Math.sin(angle),Math.cos(angle))
  car.speed=3.8
  assert.ok(!drive(car,{forward:1,right},.025,[car])&&car.speed>0,[car.x,car.z,next])
 }
 assert.equal(next,route.length)
})

test('La Nava · las veinte parcelas permiten recorrer los surcos y girar sin salir de la linde',async()=>{
 installObstacles()
 for(const plot of navaPlots){
  const p={id:'a',navaOwned:[plot.id]}
  const m={cars:[],occupants:()=>[],mount(p,c){p.vehicle=c;c.driver=p.id},notice(){},park(){}}
  const field=new bundle.exports.FieldWork(m)
  let saved=0
  const save=async()=>{saved++;return {}}
  assert.ifError(field.start(p,plot,{field:{model:'sierra'},action:'plow'},0,0,save))
  const c=p.vehicle,r=p.farmWork.grid
  const targets=[]
  for(let i=0;i<r.cols;i++){
   const x=r.x+r.dx*i
   const side=i%2?1:-1,z=side>0?plot.z+plot.depth-16:plot.z+16
   targets.push([x,z])
   if(i+1<r.cols)for(let k=1;k<=10;k++){
    const a=k*Math.PI/10
    targets.push([x+r.dx/2*(1-Math.cos(a)),z+side*9.5*Math.sin(a)])
   }
  }
  let n=0
  for(let step=0;step<5200&&n<targets.length&&!saved;step++){
   const [x,z]=targets[n]
   if(Math.hypot(x-c.x,z-c.z)<2.6){n++;continue}
   const angle=Math.atan2(x-c.x,z-c.z)-c.yaw
   const right=-2*Math.atan2(Math.sin(angle),Math.cos(angle))
   drive(c,{forward:1,right},.04,[c],[])
   assert.ok(c.speed>0,plot.id)
   const result=field.step(p)
   if(result)await result
  }
  assert.equal(saved,1,plot.id)
  assert.equal(p.farmWork.done,r.total)
 }
})

function validate(scene,view){
 assert.ok(Object.values(view).every(Number.isFinite))
 scene.updateMatrixWorld(true)
 scene.traverseVisible(node=>assert.ok(node.matrixWorld.elements.every(Number.isFinite),node.name))
}

test('La Nava · cada escena se puede retomar desde su reloj y deja el escenario limpio',async()=>{
 await actorsReady()
 const scene=new Scene(),movie=createJulesScene(scene)
 for(const [phase,rows] of Object.entries(julesLines)){
  for(const row of rows){
   const t=row[0]+.59
   const view=movie.update({phase},t,row)
   validate(scene,view)
  }
  movie.hide()
  assert.equal(scene.children.length,0)
 }
})

test('La Nava · en vertical se ve al hijo al regañarlo en la minimoto y al clavar los araos',async()=>{
 await actorsReady()
 const scene=new Scene(),movie=createJulesScene(scene)
 const camera=new PerspectiveCamera(64,390/844,.04,600)
 for(const [i,name] of [[2,'Minimoto'],[5,'Tractor de Jules']]){
  const row=julesLines.arrival[i]
  const view=movie.update({phase:'arrival'},row[0]+.5,row)
  camera.position.set(view.x,view.y,view.z)
  camera.rotation.set(view.pitch,view.yaw,0,'YXZ')
  camera.updateMatrixWorld(true)
  const vehicle=scene.getObjectByName(name)
  const boy=vehicle.getObjectByName('Cristóbal')
  assert.ok(boy.visible)
  const head=boy.userData.joints.Head.getWorldPosition(new Vector3()).project(camera)
  assert.ok(Math.abs(head.x)<.9&&Math.abs(head.y)<.8&&head.z<1)
  assert.ok(scene.getObjectByName('Labor · '+(i===2?'bike':'plow')).visible)
 }
 movie.hide()
})

test('La Nava · el niño sigue al tractor, las cuatro labores admiten relieves distintos',async()=>{
 await actorsReady()
 const fleet=bundle.exports.createCarView(new Scene(),ground)
 const car={...julesParking,id:'jules',speed:0,tractor:true,owner:'Ana',driver:'Ana'}
 fleet.update([car],car,.05,car.id)
 assert.ok(fleet.agents[0].group.getObjectByName('Jules'))
 assert.ok(!fleet.agents[0].group.userData.spray)
 const scene=new Scene(),ride=createJulesEscort(scene,ground)
 for(const point of [julesParking,navaDemo.gate]){
  ride.update(point,.06)
  const bike=scene.getObjectByName('Minimoto')
  assert.ok(bike.getObjectByName('Cristóbal'))
  assert.ok(Math.hypot(bike.position.x-point.x,bike.position.z-point.z)<5)
 }
 ride.hide()
 const work=createFieldTractor(scene)
 for(const plot of [navaPlots[0],navaPlots.at(-1)])for(const tool of ['plow','sow','feed','harvest']){
  for(const t of [0,5,10]){
   validate(scene,work.update(plot,tool,t))
  }
 }
 work.hide()
 assert.equal(scene.children.length,0)
})

test('Jules · los tres tractores y cada apero del catálogo trabajan en la parcela',async()=>{
 await actorsReady()
 const {shopMachine}=bundle.exports
 const plot=navaPlots[13],rowZ=plot.z+17
 const scene=new Scene(),work=createFieldTractor(scene)
 const body=new Set()
 for(const [model,tractorSpec] of Object.entries(tractors)){
  // En las máquinas sin piloto automático se simula la contratación de Jules.
  const hired=tractorSpec.manual,passMs=hired?10000:tractorSpec.passMs
  const demo=shopMachine(model)
  body.add(demo.children[0].geometry)
  const wheels=demo.children.filter(o=>o.name.startsWith('Tractor · rueda'))
  assert.equal(wheels.length,model==='nava'?6:4)
  for(const item of Object.keys(tools)){
   const tool=['tank','spreader'].includes(item)?'feed':item
   const fertilizer=item==='spreader'?'poultry':'pig'
   validate(scene,work.update(plot,tool,passMs/2000,{rowZ,model,passMs,fertilizer,hired}))
   const tractor=scene.children[0]
   assert.equal(!!tractor.getObjectByName('Jules'),hired)
   assert.equal(tractor.name,demo.name)
   assert.equal(tractor.position.x,plot.center[0])
   assert.equal(tractor.position.z,rowZ)
   const apero=shopMachine(item)
   assert.equal(tractor.getObjectByName(apero.name).children[0].geometry,apero.children[0].geometry)
   if(item==='spreader')assert.ok(tractor.getObjectByName('Rotor · gallinaza').rotation.y)
   if(item==='harvest')assert.ok(tractor.getObjectByName('Molinete · siega').rotation.x)
  }
 }
 assert.equal(body.size,3)
 work.hide()
 assert.equal(scene.children.length,0)
})

test('Jules · Cristóbal saluda solo al dueño de una huerta con Vespino, antes o después del viaje',async()=>{
 await actorsReady()
 assert.ok(!blocked(bikeShopSpot.x,bikeShopSpot.z,.6))
 const scene=new Scene(),view=bundle.exports.createJulesView(scene,undefined,false)
 const p={...bikeShopSpot,vegaVisited:true,hasVespino:true,vegaOwned:[]}
 const paint=(m=null,t=0)=>view.paint(p,m,null,true,t)
 assert.equal(paint(),undefined)
 assert.ok(!p.bikeMarker&&!scene.getObjectByName('Minimoto'))
 p.vegaOwned=['V01']
 p.hasVespino=false
 assert.equal(paint(),undefined)
 assert.ok(!p.bikeMarker&&!scene.getObjectByName('Minimoto'))
 p.hasVespino=true
 assert.equal(paint().action,'bikeShop')
 assert.equal(p.bikeMarker.label,'Taller de Vespino')
 assert.equal(paint().prompt,'Hablar con Cristóbal')
 assert.equal(bundle.exports.bikeLines[0][2],'Cristóbal')
 assert.equal(p.julesMarker.label,'Por el surco')
 const cast=scene.getObjectByName('Taller de Cristóbal')
 assert.ok(cast.visible&&cast.getObjectByName('Cristóbal').visible)
 const m={kind:'bikeIntro',since:0}
 for(const row of bundle.exports.bikeLines){
  const film=paint(m,(row[0]+.65)*1000)
  assert.equal(film.row,row)
  assert.ok(film.film)
  assert.ok(row[1]-row[0]>=row[3].length/10+2)
  validate(scene,film.view)
 }
 p.navaUnlocked=true
 assert.equal(paint().action,'bikeShop')
 assert.equal(p.julesMarker.label,'Tienda de Jules')
 assert.equal(cast.getObjectByName('Cliente del Vespino').visible,false)
 p.vegaOwned=[]
 assert.equal(paint(),undefined)
 assert.ok(!cast.visible&&!p.bikeMarker)
})

test('Jules · después del viaje solo queda su tienda en Todos contra todos',async()=>{
 await actorsReady()
 for(const solo of [true,false]){
  const view=bundle.exports.createJulesView(new Scene(),undefined,solo)
  const p={...julesStart,vegaVisited:true}
  assert.equal(view.paint(p,null,null,true,1000).action,'navaStart')
  assert.equal(p.julesMarker.label,'Por el surco')
  p.navaUnlocked=true
  const next=view.paint(p,null,null,true,2000)
  if(solo){
   assert.equal(next,undefined)
   assert.equal(p.julesMarker,null)
  }else{
   assert.equal(next.action,'julesShop')
   assert.equal(p.julesMarker.label,'Tienda de Jules')
  }
  view.hide()
 }
})

test('La Nava · Jules recoge el saco y paga a la vista en vertical aun lejos del acceso',async()=>{
 await actorsReady()
 const scene=new Scene(),view=bundle.exports.createJulesView(scene)
 const plot=navaPlots[14],buyerAt={x:plot.x+20,z:plot.z+10,yaw:1.75}
 const field={tool:'sell',stage:'fallow',since:20,passMs:10000,buyerAt}
 const p={...buyerAt,navaFields:{[plot.id]:field}}
 const camera=new PerspectiveCamera(64,390/844,.04,600)
 camera.position.set(p.x,navaHeight(p.x,p.z)+1.62,p.z)
 camera.rotation.set(0,p.yaw,0,'YXZ')
 camera.updateMatrixWorld(true)
 const inFrame=o=>{
  const pos=o.getWorldPosition(new Vector3()).project(camera)
  assert.ok(Math.abs(pos.x)<.94&&Math.abs(pos.y)<.94&&pos.z<1,o.name)
 }
 const at=t=>view.paint(p,null,null,true,field.since+t)
 at(5100)
 const jules=scene.getObjectByName('Jules'),coins=scene.getObjectByName('Pago de Jules')
 const sack=scene.getObjectByName('Saco de cereal')
 const first=sack.getWorldPosition(new Vector3())
 inFrame(jules.userData.joints.Head)
 inFrame(coins)
 assert.ok(coins.visible)
 p.x+=2
 at(7200)
 assert.ok(!coins.visible)
 assert.ok(sack.getWorldPosition(new Vector3()).y-first.y>.3)
 at(10000)
 assert.equal(scene.getObjectByName('Jules'),undefined)
 Object.assign(field,{tool:'feed',model:'nava',fertilizer:'none',passMs:0})
 at(0)
 assert.equal(scene.getObjectByName('Tractor · nava'),undefined)
 Object.assign(field,{fertilizer:'pig',passMs:6000,rowZ:p.z+7})
 at(5900)
 assert.ok(scene.getObjectByName('Apero · feed'))
 at(6000)
 assert.equal(scene.getObjectByName('Apero · feed'),undefined)
 view.hide()
})
