import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {pigLines,taskMs,pigTasks} from '../shared/josua.js'
import {josuaStart,demoPen,pigPens,barnPoint} from '../shared/pigBarn.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Scene,PerspectiveCamera,Vector3} from 'three'
  export {createJosuaView} from './josuaView.js'
  export {actorsReady} from './models.js'
 `},bundle:true,format:'cjs',platform:'node',loader:{'.glb':'dataurl'},write:false
})
const ctx={
 createImageData:()=>({data:[]}),putImageData(){},roundRect(){},createLinearGradient:()=>({addColorStop(){}}),
 scale(){},save(){},restore(){},translate(){},beginPath(){},lineTo(){},closePath(){},
 moveTo(){},arc(){},fill(){},stroke(){},fillRect(){},strokeRect(){},fillText(){},strokeText(){}
}
function stage(w,h){
 const app={exports:{}}
 const init=new Function('module','self','globalThis','createImageBitmap','ProgressEvent','innerWidth','innerHeight','document',outputFiles[0].text)
 init(app,globalThis,{location:{search:'?graficos=economico'}},async()=>({width:1,height:1}),class {},w,h,
  {createElement:()=>({getContext:()=>ctx})})
 return app.exports
}
function validate(scene,view){
 assert.ok(Object.values(view).every(Number.isFinite))
 scene.updateMatrixWorld(true)
 scene.traverseVisible(node=>{
  assert.ok(node.matrixWorld.elements.every(Number.isFinite),node.name)
  if(node.isInstancedMesh)assert.ok(node.instanceMatrix.array.every(Number.isFinite),node.name)
 })
}

test('Josua · saludo, faenas y oferta en horizontal y vertical, en la práctica y en corrales de las dos naves',async()=>{
 for(const size of [[390,844],[1280,720]]){
  const {actorsReady,Scene,PerspectiveCamera,Vector3,createJosuaView}=stage(...size)
  await actorsReady(false)
  const scene=new Scene(),{paint}=createJosuaView(scene)
  const camera=new PerspectiveCamera(64,size[0]/size[1],.04,600)
  function inFrame(obj,view){
   camera.position.set(view.x,view.y,view.z)
   camera.rotation.set(view.pitch,view.yaw,0,'YXZ')
   camera.updateMatrixWorld(true)
   const q=obj.getWorldPosition(new Vector3()).project(camera)
   assert.ok(obj.visible&&Math.abs(q.x)<.94&&Math.abs(q.y)<.85&&q.z<1,obj.name)
  }
  const pens=pigPens.map(p=>({id:p.id,count:20,mask:0}))
  const show=(p,m,t)=>paint(p,m&&{kind:'pigs',since:0,...m},true,t,pens)
  assert.equal(show(josuaStart,null,240),undefined)
  const host=scene.getObjectByName('Josua')
  assert.ok(host.visible)
  const find=name=>scene.getObjectByName('Gorrinos · '+name)
  assert.equal(find('lomo y rabo').count+find('fondo').count,403)
  assert.equal(find('trote').count,4*find('hocicos').count)
  for(const [phase,rows] of Object.entries(pigLines)){
   for(const row of rows){
    assert.ok(row[1]-row[0]>=row[3].length/10+2)
    for(const delta of [.2,3.8]){
     const film=show(josuaStart,{phase},(row[0]+delta)*1000)
     assert.ok(film.film)
     assert.deepEqual(film.row,row)
     validate(scene,film.view)
     if(delta===.2&&row[2]==='Josua')inFrame(host.userData.joints.Head,film.view)
    }
   }
  }
  for(const pen of [demoPen,pigPens[0],pigPens[19]]){
   for(const [index,point] of pen.tasks.entries()){
    for(const ms of [200,taskMs/2,taskMs-80]){
     const film=show(point,{phase:'task',index,pen:pen.id},ms)
     assert.ok(film.task&&film.film)
     assert.equal(film.row[3],pigTasks[index].label)
     validate(scene,film.view)
     const tool=['Cubo de pienso','Pala de cuadra','Cepillo de raíces','Cubo de agua'][index]
     inFrame(scene.getObjectByName(tool),film.view)
     inFrame(scene.getObjectByName('Visitante de Josua').userData.joints.Head,film.view)
    }
   }
  }
  show(barnPoint(0,0),null,11000)
  assert.ok(host.visible)
  assert.equal(scene.getObjectByName('Visitante de Josua').visible,false)
  show({x:0,z:0},null,11200)
  assert.equal(scene.getObjectByName('Piara de la Nava').visible,false)
  assert.equal(scene.getObjectByName('Naves de Josua').visible,false)
 }
})
