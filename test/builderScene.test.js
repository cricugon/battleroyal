import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import test from 'node:test'
import {builderEntry,builderLines,quarryShot,TITLE} from '../shared/builder.js'
import {boleaPlots} from '../shared/boleaPlots.js'

const code=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Scene,PerspectiveCamera,Vector3} from 'three'
  export {actorsReady} from './models.js'
  export {makeAvatar} from './online/avatarModel.js'
  export {createBuilderView} from './builderView.js'
  export {quarryYard} from './quarryModel.js'
  export {ground} from './world.js'
 `},bundle:true,format:'cjs',platform:'node',loader:{'.glb':'dataurl'},write:false
}).outputFiles[0].text
const ctx={
 createImageData:()=>({data:[]}),putImageData(){},roundRect(){},createLinearGradient:()=>({addColorStop(){}}),
 scale(){},save(){},restore(){},translate(){},beginPath(){},lineTo(){},closePath(){},
 moveTo(){},arc(){},fill(){},stroke(){},fillRect(){},strokeRect(){},fillText(){},strokeText(){}
}
function stage(w,h){
 const app={exports:{}}
 const init=new Function('module','self','globalThis','createImageBitmap','ProgressEvent','innerWidth','innerHeight','document',code)
 init(app,globalThis,{location:{search:'?graficos=economico'}},async()=>({width:1,height:1}),class {},w,h,
  {createElement:()=>({getContext:()=>ctx})})
 return app.exports
}
test('De piedra y madera · los veinte solares tienen halo, rótulo y acción solo para el dueño pendiente',()=>{
 const {ground,Scene,createBuilderView}=stage(1280,720)
 const {paint}=createBuilderView(new Scene())
 for(const {id,entry:[x,z]} of boleaPlots){
  const p={x,y:ground(x,z),z}
  assert.equal(paint(p,null,true,0),undefined)
  p.homePlot=id
  assert.equal(paint(p,null,true,10).action,'builderStart')
  assert.equal(p.builderMarker.label,TITLE+' · '+id)
  assert.deepEqual([p.builderMarker.x,p.builderMarker.z],[x,z])
  p.x+=3
  assert.equal(paint(p,null,true,20),undefined)
  assert.ok(p.builderMarker)
  p.x=x
  p.builderDone=true
  assert.equal(paint(p,null,true,30),undefined)
  assert.equal(p.builderMarker,null)
 }
})

test('De piedra y madera · el Albañil conserva la coronilla despejada, los mechones castaños y las gafas graduadas',async()=>{
 const {Scene,actorsReady,makeAvatar,createBuilderView}=stage(1280,720)
 await actorsReady(false)
 const scene=new Scene(),{paint,hide}=createBuilderView(scene)
 const p={...builderEntry('B01'),homePlot:'B01',y:50.5},m={kind:'builder',plot:'B01',since:0}
 paint(p,m,true,1000)
 const master=scene.getObjectByName('Albañil')
 const reference=makeAvatar({body:0,skin:2,hair:'echato',hairColor:2,glasses:3,outfit:'labourer'})
 const accessories=person=>person.userData.joints.Head.children.filter(n=>n.isMesh)
 const head=accessories(master),expected=accessories(reference)
 assert.equal(head.length,2)
 for(const [i,part] of head.entries()){
  for(const key of ['position','color'])assert.deepEqual(part.geometry.attributes[key].array,expected[i].geometry.attributes[key].array)
 }
 // Comparar en la postura de reposo para que los gestos no alteren la medida.
 const body=master.children[0],position=body.geometry.attributes.position
 assert.ok(body.scale.y<scene.getObjectByName('Peón').children[0].scale.y)
 const normal=reference.children[0].geometry.attributes.position,base=body.skeleton.boneInverses[0].elements
 let belly=0
 for(let i=0;i<position.count;i++)belly=Math.max(belly,(position.getZ(i)-normal.getZ(i))*base[10])
 assert.ok(belly>.035&&belly<.07,'Volumen del abdomen en metros: '+belly)
 const [start]=builderLines.find((_,i)=>quarryShot(i))
 paint(p,m,true,(start+1)*1000)
 assert.equal(scene.getObjectByName('Albañil'),master)
 reference.userData.dispose()
 hide()
})

test('De piedra y madera · cuadrilla, puerta y demostración del pico en vertical y horizontal',async()=>{
 for(const [w,h] of [[390,844],[1280,720]]){
  const {Scene,PerspectiveCamera,Vector3,actorsReady,quarryYard,createBuilderView}=stage(w,h)
  await actorsReady(false)
  const scene=new Scene(),{paint}=createBuilderView(scene)
  scene.add(quarryYard())
  const camera=new PerspectiveCamera(64,w/h,.04,600)
  const entry=builderEntry('B01'),p={...entry,homePlot:'B01',y:50.5}
  const m={kind:'builder',plot:'B01',since:0}
  const named=name=>scene.getObjectByName(name)
  for(const [i,row] of builderLines.entries()){
   for(const time of [row[0]+.1,row[0]+3.6,row[1]-.1]){
    const film=paint(p,m,true,time*1000)
    assert.ok(film.film)
    assert.deepEqual(film.row,row)
    const {view}=film
    assert.ok(Object.values(view).every(Number.isFinite))
    camera.position.set(view.x,view.y,view.z)
    camera.rotation.set(view.pitch,view.yaw,0,'YXZ')
    camera.updateMatrixWorld(true)
    scene.updateMatrixWorld(true)
    scene.traverseVisible(obj=>assert.ok(obj.matrixWorld.elements.every(Number.isFinite),obj.name))
    assert.equal(named('Furgoneta de obra').visible,!quarryShot(i))
    assert.equal(named('Puerta de muestra').visible,!quarryShot(i))
    if(i===7&&time>row[0]+3)assert.ok(named('Piedra 2').visible)
    if(i===10)assert.equal(named('Piedra 0').visible,false)
    const focus=i===6?named('Pico de cantera'):i===7?named('Remolque de piedra'):named(row[2])?.userData.joints.Head
    if(!focus)continue
    const q=focus.getWorldPosition(new Vector3()).project(camera)
    assert.ok(Math.abs(q.x)<.96&&Math.abs(q.y)<.9&&q.z<1,[w,i,time,q.x,q.y].join(' '))
   }
  }
  paint({...p,builderDone:true},null,true,300000)
  assert.equal(named(TITLE),undefined)
 }
})
