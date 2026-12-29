import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {julesStart,julesFence,julesParking,yardMachines} from '../shared/julesYard.js'
import {navaPlots,navaDemo} from '../shared/nava.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Scene,Vector3,PerspectiveCamera,Color} from 'three'
  export {julesWorkshop} from './julesWorkshop.js'
  export {townReflection} from './reflection.js'
  export {createJulesScene,createJulesEscort,createFieldTractor} from './julesScene.js'
  export {actorsReady} from './models.js'
  export {installObstacles} from './shared/physics.js'
  export {drive} from './shared/driving.js'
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
  const boy=vehicle.getObjectByName('Hijo de Jules')
  assert.ok(boy.visible)
  const head=boy.userData.joints.Head.getWorldPosition(new Vector3()).project(camera)
  assert.ok(Math.abs(head.x)<.9&&Math.abs(head.y)<.8&&head.z<1)
  assert.ok(scene.getObjectByName('Labor · '+(i===2?'bike':'plow')).visible)
 }
 movie.hide()
})

test('La Nava · el niño sigue al tractor, las cuatro labores admiten relieves distintos',async()=>{
 await actorsReady()
 const scene=new Scene(),ride=createJulesEscort(scene,ground)
 for(const point of [julesParking,navaDemo.gate]){
  ride.update(point,.06)
  const bike=scene.getObjectByName('Minimoto')
  assert.ok(bike.getObjectByName('Hijo de Jules'))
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
