import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {poplars,SAW_MS,SAW_HIT_MS} from '../shared/poplar.js'

// Las poses se comprueban contra el esqueleto real. Solo se simulan las
// texturas de la escena y el lienzo que pinta el recibo de madera.
const bundle={exports:{}},labels=[]
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export * as T from 'three'
  export {createAxeView} from './poplarView.js'
  export {sawGrips} from './chainsawModel.js'
  export {woodEffects} from './poplarGrove.js'
  export {createEntities} from './online/entities.js'
  export {actorsReady} from './models.js'
 `},bundle:true,format:'cjs',platform:'node',loader:{'.glb':'dataurl'},write:false
})
const gradient=()=>({addColorStop(){}})
const canvas=new Proxy({measureText:()=>({width:80}),fillText:text=>labels.push(text),
 createLinearGradient:gradient,createRadialGradient:gradient},{get:(target,key)=>target[key]??(()=>{})})
const init=new Function('module','globalThis','innerWidth','innerHeight','document','self','createImageBitmap',
 'ProgressEvent',outputFiles[0].text)
init(bundle,{location:{search:'?graficos=economico'}},390,844,{createElement:()=>({getContext:()=>canvas})},
 globalThis,async()=>({width:1,height:1}),class {})
const {T,sawGrips,createAxeView,createEntities,actorsReady,woodEffects}=bundle.exports
const tree=poplars[26],started=6400
const gripError=(saw,hand,index)=>saw.worldToLocal(hand.localToWorld(new T.Vector3(0,0,-60))).distanceTo(sawGrips[index].point)

test('Motosierra · agarre a dos manos, cadena móvil y virutas en móvil y escritorio',()=>{
 for(const aspect of [390/844,16/9]){
  const camera=new T.PerspectiveCamera(72,aspect,.04,200),pose=createAxeView(camera)
  const p={...tree,z:tree.z+1.31,yaw:0,swing:{id:tree.id,chainsaw:true}}
  camera.position.set(p.x,1.61,p.z)
  camera.rotation.x=-.18
  const draw=t=>{pose(t,p);camera.updateMatrixWorld()}
  draw(.12)
  const axe=camera.getObjectByName('Hacha de Axel'),saw=camera.getObjectByName('Motosierra')
  const chips=saw.getObjectByName('Virutas'),chain=saw.getObjectByName('Cadena')
  const first=chain.instanceMatrix.array.slice()
  assert.ok(!axe.visible&&!chips.count)
  for(const t of [.22,.42,.68,SAW_HIT_MS/SAW_MS]){
   draw(t)
   assert.ok(saw.visible&&chips.count>0)
   assert.notDeepEqual(chain.instanceMatrix.array,first)
   assert.ok(chain.instanceMatrix.array.every(Number.isFinite))
   const hands=axe.parent.children.filter(c=>c.name==='closed-hand')
   assert.equal(hands.length,2)
   for(const [i,hand] of hands.entries()){
    assert.ok(gripError(saw,hand,i)<.001)
    const pt=saw.localToWorld(sawGrips[i].point.clone()).project(camera)
    assert.ok(Math.max(Math.abs(pt.x),Math.abs(pt.y))<1)
   }
  }
  draw(1)
  assert.ok(!chips.count)
  assert.ok(saw.getWorldPosition(new T.Vector3()).project(camera).y< -1)
  pose(null,p)
  assert.equal(axe.parent.visible,false)
  p.swing.chainsaw=false
  draw(.5)
  assert.ok(axe.visible&&!saw.visible)
 }
})

test('Motosierra · el observador ve el corte y los dos guantes sujetos hasta recoger la máquina',async()=>{
 await actorsReady()
 for(const [d,angle,avatarCode] of [[.55,0,1],[1.23,.72,2],[1.68,-2.14,1]]){
  const scene=new T.Scene(),actors=createEntities(scene)
  const player={id:'a',name:'Ana',x:tree.x+d*Math.sin(angle),z:tree.z+d*Math.cos(angle),y:0,
   yaw:angle+.32,pitch:-.1,jump:0,shield:0,dead:false,weapon:'knife',armor:0,avatarCode}
  const me={id:'me',x:tree.x+3,z:tree.z+3,y:0}
  function draw(ms){
   actors.sync([me,player],[],me.id)
   actors.update(1/60,me,false,started+ms)
   scene.updateMatrixWorld(true)
  }
  draw(0)
  const carry=scene.getObjectByName('knife').parent
  const {joints}=scene.children[0].children.find(g=>g.isGroup).children[0].userData
  const gloves=[joints.R_Forearm,joints.L_Forearm].map(fore=>fore.getObjectByName('closed-hand'))
  const normal=gloves.map(g=>g.quaternion.clone())
  player.farmGesture={action:'chainsaw',id:tree.id,started}
  draw(0)
  const saw=scene.getObjectByName('Motosierra')
  for(let ms=0;ms<SAW_MS;ms+=50){
   draw(ms)
   assert.ok(saw.visible&&!carry.visible)
   for(const [i,glove] of gloves.entries()){
    const error=gripError(saw,glove,i)
    assert.ok(glove.visible&&error<.005,`D=${d} a ${ms} ms, mano ${i} a ${error} m`)
   }
   if(ms===SAW_HIT_MS){
    const point=saw.localToWorld(new T.Vector3(.064,-.025,-.62))
    assert.ok(Math.abs(point.y-1.28)<.025&&Math.hypot(point.x-tree.x,point.z-tree.z)<.2)
   }
  }
  draw(SAW_MS)
  assert.ok(!saw.visible&&carry.visible&&gloves.every((g,i)=>g.quaternion.equals(normal[i])))
  let freed=0
  for(const name of ['Cadena','Virutas'])saw.getObjectByName(name).addEventListener('dispose',()=>freed++)
  actors.clear()
  assert.equal(freed,2)
 }
})

test('Motosierra · al caer el chopo solo muestra la madera restante acreditada al jugador',()=>{
 const scene=new T.Scene(),effects=woodEffects(scene)
 const label=scene.getObjectByName('Madera recogida')
 const show=(amount,ms)=>effects.finish({...tree,z:tree.z+1.3,
  chop:{id:tree.id,at:started,...(amount&&{chainsaw:true,amount})}},started+ms)
 for(const amount of [10,4,undefined]){
  show(amount,170)
  assert.ok(label.visible)
  assert.equal(labels.at(-1),'+'+(amount??1)+' madera')
  const rev=label.material.map.version
  show(amount,230)
  assert.equal(label.material.map.version,rev)
  show(amount,1900)
  assert.equal(label.visible,false)
 }
})
