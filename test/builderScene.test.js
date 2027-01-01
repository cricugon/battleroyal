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
