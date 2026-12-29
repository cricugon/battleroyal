import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {START,LESSON} from '../shared/birdSite.js'
import {species,sizes,lessonBird} from '../shared/birdSpecies.js'
import {duration,lines} from '../shared/birdDialogue.js'
import {FLIGHT,distance} from '../shared/birds.js'

// Modelos del juego y suelo real. Simulamos la pintura de la ropa,
// la lectura de bitmaps y el tamaño de pantalla de un móvil.
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Scene,Vector3,Box3} from 'three'
  export {makeSongbird,stickHeight,perch} from './birdModels.js'
  export {createBirdField,createBirdScene} from './birdScene.js'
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
const {Scene,Box3,Vector3,makeSongbird,stickHeight,perch,createBirdField,createBirdScene,
 actorsReady,installObstacles,ground,blocked}=bundle.exports

test('El árbol y la práctica tienen suelo firme y espacio para el jugador',()=>{
 installObstacles()
 assert.ok(distance(START,LESSON)>6&&distance(START,LESSON)<10)
 for(const p of [START,LESSON]){
  assert.ok(Math.abs(ground(p.x,p.z)-p.y)<.001)
  assert.ok(!blocked(p.x,p.z,.84))
 }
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
