import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {START,LESSON,AXEL_WAIT,WAIT_VIEW,TREE_VIEW} from '../shared/birdSite.js'
import {species,sizes,lessonBird} from '../shared/birdSpecies.js'
import {duration,lines} from '../shared/birdDialogue.js'
import {BIRD_FLIGHT_MS,FLIGHT,REACH,birdFlight,distance} from '../shared/birds.js'

// Modelos del juego y suelo real. Simulamos la pintura de la ropa,
// la lectura de bitmaps y el tamaño de pantalla de un móvil.
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Scene,Vector3,Box3,PerspectiveCamera} from 'three'
  export {makeSongbird,stickHeight,perch} from './birdModels.js'
  export {createBirdField,createBirdScene} from './birdScene.js'
  export {createBirdView} from './birdView.js'
  export {actorsReady} from './models.js'
  export {installObstacles} from './shared/physics.js'
  export {ground,blocked} from './world.js'
 `},bundle:true,format:'cjs',platform:'node',loader:{'.glb':'dataurl'},write:false
})
const bundle={exports:{}}
const context={
 scale(){},save(){},restore(){},translate(){},beginPath(){},lineTo(){},closePath(){},
 moveTo(){},arc(){},fill(){},stroke(){},fillRect(){},strokeRect(){},fillText(){},strokeText(){}
}
const init=new Function('module','self','globalThis','createImageBitmap','ProgressEvent','innerWidth','innerHeight','document',outputFiles[0].text)
init(bundle,globalThis,{location:{search:'?graficos=economico'}},async()=>({width:1,height:1}),class {},390,844,
 {createElement:()=>({getContext:()=>context})})
const {Scene,Box3,Vector3,PerspectiveCamera,makeSongbird,stickHeight,perch,createBirdField,createBirdScene,createBirdView,
 actorsReady,installObstacles,ground,blocked}=bundle.exports

test('El árbol y la práctica tienen suelo firme y espacio para el jugador',()=>{
 installObstacles()
 assert.ok(distance(START,LESSON)>6&&distance(START,LESSON)<10)
 for(const p of [START,LESSON]){
  assert.ok(Math.abs(ground(p.x,p.z)-p.y)<.001)
  assert.ok(!blocked(p.x,p.z,.84))
 }
 for(const p of [AXEL_WAIT,WAIT_VIEW,TREE_VIEW]){
  assert.ok(Math.abs(ground(p.x,p.z)-p.y)<.001)
  assert.ok(!blocked(p.x,p.z,.6))
 }
 assert.ok(distance(TREE_VIEW,START)<REACH&&distance(WAIT_VIEW,LESSON)<REACH)
 assert.ok(distance(AXEL_WAIT,LESSON)>REACH&&distance(AXEL_WAIT,LESSON)<3)
})

function bounds(node,spread){
 node.userData.pose(0,spread)
 node.updateMatrixWorld(true)
 const box=new Box3()
 node.traverseVisible(mesh=>{
  if(!mesh.geometry)return
  const g=mesh.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  box.union(g.boundingBox.clone().applyMatrix4(mesh.matrixWorld))
 })
 return box
}

test('Cada plumaje comparte mallas entre tamaños, cabe en la jaula y extiende las alas',()=>{
 for(const [key,row] of Object.entries(species))for(const color of row.colors){
  let prev
  for(const size of sizes){
   const model=makeSongbird({species:key,name:row.name,color,size})
   const rest=bounds(model,0),flight=bounds(model,1)
   assert.ok(Math.abs(rest.min.y)<.004&&rest.max.y+perch<.474,key)
   assert.ok(rest.min.z>-.232&&rest.max.z<.232,key)
   assert.ok(flight.max.x-flight.min.x>2*(rest.max.x-rest.min.x),key)
   if(prev){
    assert.ok(prev.scale.x<model.scale.x)
    assert.equal(prev.children[0].geometry,model.children[0].geometry)
   }
   prev=model
  }
 }
})

test('El ejemplar solo aparece durante la llegada y se posa al completar el plazo',()=>{
 const scene=new Scene(),field=createBirdField(scene),bird=lessonBird(),readyAt=40000
 const sticks=[{...LESSON,id:'lesson',since:0,readyAt,bird}]
 const show=t=>field.update(START,sticks,t)
 show(readyAt-FLIGHT-1)
 assert.ok(scene.getObjectByName('Palo con cebo')&&scene.getObjectByName('Jaula de Axel'))
 assert.equal(scene.getObjectByName(bird.name),undefined)
 show(readyAt-FLIGHT)
 const node=scene.getObjectByName(bird.name),tip=new Vector3().copy(LESSON)
 tip.y+=stickHeight
 assert.ok(node.getWorldPosition(new Vector3()).y>tip.y+2)
 show(readyAt)
 assert.ok(node.getWorldPosition(new Vector3()).distanceTo(tip)<.001)
 assert.equal(scene.getObjectByName(bird.name),node)
 show(readyAt-FLIGHT-1)
 assert.equal(node.visible,false)
 field.update({x:0,z:0},sticks,readyAt)
 assert.equal(scene.children.length,0)
 show(readyAt+1)
 field.hide()
 assert.equal(scene.children.length,0)
})

test('Al soltar el ave despega desde el posadero o ante la cámara y se aleja batiendo las alas',()=>{
 const since=30000,p={x:5,y:2,z:5,yaw:1.28}
 const scene=new Scene(),field=createBirdField(scene)
 const point=node=>node.getWorldPosition(new Vector3())
 const watch=age=>field.update(p,[],since+age)
 const bird=lessonBird(),stick={...p,x:p.x-.92*Math.sin(p.yaw),z:p.z-.92*Math.cos(p.yaw),id:'puesto',bird,readyAt:since}
 field.update(p,[stick],since)
 const tip=point(scene.getObjectByName(bird.name))
 p.birdFlights=[birdFlight(bird,'stick',stick,since)]
 watch(0)
 assert.equal(scene.getObjectByName('Palo con cebo'),undefined)
 const released=scene.getObjectByName(bird.name)
 assert.ok(point(released).distanceTo(tip)<.001)
 watch(230)
 const wing=released.getObjectByName(bird.species+' '+bird.color+' · Remeras'),first=wing.rotation.z
 assert.ok(wing.visible&&point(released).y>tip.y)
 watch(285)
 assert.notEqual(wing.rotation.z,first)
 watch(750)
 const mid=point(released)
 assert.ok(mid.y>tip.y+1&&distance(mid,p)>3)
 watch(BIRD_FLIGHT_MS-1)
 assert.ok(distance(point(released),p)>18)
 watch(BIRD_FLIGHT_MS)
 assert.equal(scene.children.length,0)
 watch(750)
 assert.ok(point(scene.getObjectByName(bird.name)).distanceTo(mid)<.001)
 field.hide()
 assert.equal(scene.children.length,0)

 for(const [key,row] of Object.entries(species)){
  const bird={id:key,species:key,color:row.colors[0],name:row.name,size:'grande'}
  p.birdFlights=[birdFlight(bird,'cage',p,since)]
  for(const ms of [0,150,500,1100]){
   watch(ms)
   assert.equal(scene.getObjectByName('Jaula de Axel'),undefined)
   const pos=point(scene.getObjectByName(bird.name))
   for(const aspect of [390/844,16/9]){
    const camera=new PerspectiveCamera(65,aspect,.04,110)
    camera.position.copy(p).y+=1.6
    camera.rotation.y=p.yaw
    camera.updateMatrixWorld()
    const {x,y,z}=pos.clone().project(camera)
    assert.ok(Math.abs(x)<.9&&Math.abs(y)<.9&&Math.abs(z)<1,key)
   }
  }
  field.update({...p,x:200},[],since+1200)
  assert.equal(scene.children.length,0)
 }
})

test('Axel observa el palo durante la espera y después sigue sentado en la rama',async()=>{
 await actorsReady(false)
 const scene=new Scene(),field=createBirdField(scene)
 const sticks=[{...LESSON,id:'lesson',since:0,readyAt:30000,bird:lessonBird()}]
 const position=node=>node.getWorldPosition(new Vector3())
 function inView(p,point){
  for(const aspect of [390/844,16/9]){
   const camera=new PerspectiveCamera(65,aspect,.04,110)
   camera.position.copy(p).y+=1.6
   camera.rotation.set(p.pitch,p.yaw,0,'YXZ')
   camera.updateMatrixWorld()
   const {x,y,z}=point.clone().project(camera)
   assert.ok(Math.abs(x)<.87&&Math.abs(y)<.87&&Math.abs(z)<1)
  }
 }
 const wait=t=>field.update(WAIT_VIEW,sticks,t,true,true)
 wait(0)
 const kid=scene.getObjectByName('Axel'),{Head,L_Hand,R_Hand}=kid.userData.joints
 const left=position(L_Hand),right=position(R_Hand)
 assert.ok(position(kid).distanceTo(AXEL_WAIT)<.001)
 wait(3200)
 assert.ok(position(L_Hand).distanceTo(left)>.25)
 inView(WAIT_VIEW,position(Head))
 wait(30400)
 assert.ok(position(R_Hand).distanceTo(right)>.22)
 assert.ok(position(kid).distanceTo(AXEL_WAIT)<.001)
 inView(WAIT_VIEW,position(scene.getObjectByName('Jilguero')))
 inView(WAIT_VIEW,position(Head))
 field.update(TREE_VIEW,[],35000,true)
 assert.deepEqual(scene.getObjectsByProperty('name','Axel'),[kid])
 assert.ok(position(kid).y>START.y+1&&distance(position(kid),START)<REACH)
 inView(TREE_VIEW,position(Head))
 field.update({x:0,z:0},[],37000,true)
 assert.equal(kid.parent.visible,false)
 field.update(TREE_VIEW,[],38000,true)
 assert.equal(kid.parent.visible,true)
 inView(TREE_VIEW,position(Head))
 field.hide()
 assert.equal(scene.children.length,0)
})

test('La espera, la vuelta al parque y las ventas muestran un solo Axel en ambos modos',async()=>{
 await actorsReady(false)
 for(const solo of [false,true]){
  const scene=new Scene(),view=createBirdView(scene),now=32000
  const p={...WAIT_VIEW,crayfishDone:true,...(solo&&{birdClock:now})}
  const lesson={kind:'birds',phase:'wait',bird:lessonBird(),since:15000,readyAt:48000,solo}
  function paint(m){
   view.paint(p,m,true,now)
   const kids=[]
   scene.traverseVisible(node=>{if(node.name==='Axel')kids.push(node)})
   assert.equal(kids.length,1)
   return kids[0].getWorldPosition(new Vector3())
  }
  assert.ok(paint(lesson).distanceTo(AXEL_WAIT)<.001)
  paint({...lesson,phase:'collect',since:now})
  const branch=paint({...lesson,phase:'return'})
  assert.ok(branch.y>START.y+1&&distance(branch,START)<REACH)
  Object.assign(p,TREE_VIEW)
  paint({...lesson,phase:'outro',since:now})
  p.birdsDone=true
  for(const mission of [null,{kind:'mowing',phase:'drive'}]){
   assert.ok(paint(mission).distanceTo(branch)<.001)
  }
  paint({...lesson,kind:'birdSale',phase:'sale',since:now})
  assert.ok(paint(null).distanceTo(branch)<.001)
  view.hide()
  assert.equal(scene.getObjectByName('Axel'),undefined)
 }
})

test('El marcador de la lección desaparece y el árbol solo ofrece entregar aves tras completarla',async()=>{
 await actorsReady(false)
 for(const solo of [false,true]){
  const scene=new Scene(),view=createBirdView(scene)
  const p={...TREE_VIEW,crayfishDone:true,...(solo&&{birdClock:0})}
  const show=()=>view.paint(p,null,true,0)
  assert.deepEqual(show().details,{op:'start'})
  assert.equal(p.birdMarker.kind,'start')
  Object.assign(p,{birdsDone:true,birdsBusy:true,birdGear:{birds:[],cages:1,bait:2}})
  assert.equal(show(),undefined)
  assert.equal(p.birdMarker,null)
  const axel=scene.getObjectByName('Axel')
  assert.ok(axel.parent.visible)
  const bird=lessonBird()
  p.birdGear.birds.push(bird)
  const offer=show()
  assert.equal(offer.prompt,solo?'Entregar a Axel':'Vender a Axel')
  assert.deepEqual(offer.details,{op:'sell',id:bird.id})
  assert.equal(p.birdMarker.kind,'return')
  p.birdGear.birds.shift()
  p.birdsBusy=false
  assert.equal(show(),undefined)
  assert.equal(p.birdMarker,null)
  assert.ok(axel.parent.visible)
  view.hide()
 }
})

test('Axel · el aviso sustituye a la venta hasta el segundo exacto y no limita la práctica',async()=>{
 await actorsReady(false)
 const view=createBirdView(new Scene()),bird=lessonBird()
 const p={...TREE_VIEW,crayfishDone:true,birdsDone:true,birdGear:{birds:[bird],cages:1,bait:0},woodDone:true,birdSellAt:60500}
 const show=now=>view.paint(p,null,true,now)
 assert.match(show(0).line,/9\/9.*1:01/)
 assert.equal(p.birdMarker.kind,'busy')
 assert.equal(show(60499).action,null)
 assert.match(show(60499).line,/0:01/)
 assert.equal(show(60500).details.op,'sell')
 assert.equal(p.birdMarker.kind,'return')
 p.woodDone=false
 show(0)
 assert.equal(p.birdMarker,null)
 p.birdClock=0
 assert.equal(show(0).prompt,'Entregar a Axel')
 assert.equal(lines({phase:'outro',solo:true}).some(r=>r[3].includes('9 pájaros')),false)
 assert.ok(lines({phase:'outro'}).some(r=>r[3].includes('9 pájaros por hora')))
 view.hide()
})

test('El diálogo respeta la pausa de lectura, la variante y el precio de cada captura',()=>{
 for(const solo of [true,false])for(const [key,row] of Object.entries(species)){
  const bird={species:key,price:row.prices[0][0]},remarks=new Set()
  for(let variant=0;variant<3;variant++){
   const m={phase:'sale',bird,variant,solo},dialogue=lines(m)
   remarks.add(dialogue[0][3])
   assert.deepEqual(lines({...m,variant:variant+3}),dialogue)
   assert.equal(dialogue[1][3].includes(bird.price+' monedas'),!solo)
   assert.equal(Math.round(dialogue.at(-1)[1]*1000),duration(m))
  }
  assert.equal(remarks.size,3)
 }
 for(const solo of [true,false])for(const phase of ['intro','place','collect','outro','sale']){
  const m={phase,solo,bird:lessonBird()}
  let end=0
  for(const [a,b,,text] of lines(m)){
   assert.equal(a,end)
   assert.ok(b-a>=2+text.length/10)
   end=b
  }
  assert.equal(duration(m),Math.round(end*1000))
 }
})

test('Axel, la jaula y las dos entregas se recrean al saltar de plano y al repetir',async()=>{
 await actorsReady(false)
 const scene=new Scene(),movie=createBirdScene(scene),field=createBirdField(scene)
 field.update(START,[],100,true)
 assert.ok(scene.getObjectByName('Axel'))
 field.hide()
 for(const phase of ['intro','place','collect','outro','sale']){
  const m={phase,bird:lessonBird()}
  for(const t of [0,duration(m)/1000-.01,4.2,9.1]){
   assert.ok(Object.values(movie.update(m,t)).every(Number.isFinite))
   scene.updateMatrixWorld(true)
   scene.traverseVisible(node=>assert.ok(node.matrixWorld.elements.every(Number.isFinite)))
  }
 }
 assert.equal(scene.getObjectByName('El pago de Axel').visible,true)
 const bird={id:'otra',species:'mirlo',color:'negro',size:'pequeño',name:'Mirlo',price:35}
 movie.update({phase:'sale',bird,solo:true},3)
 assert.ok(scene.getObjectByName('Mirlo'))
 assert.equal(scene.getObjectByName('El pago de Axel'),undefined)
 movie.hide()
 assert.equal(scene.children.length,0)
})
