import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {vegaHeight} from '../shared/vega.js'
import {trailTrees,nearPoplar,REGROW,CHOP_MS,HIT_MS,SAW_HIT_MS,SAW_MS} from '../shared/poplar.js'

// Las vistas reales, sin necesidad de renderer ni de abrir un navegador.
const bundle={exports:{}}
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export * as T from 'three'
  export {createAxeView} from './poplarView.js'
  export {createWoodView} from './woodView.js'
  export {createEntities} from './online/entities.js'
  export {actorsReady} from './models.js'
  export {manual} from './vegaField.js'
 `},bundle:true,format:'cjs',platform:'node',loader:{'.glb':'dataurl'},write:false
})
const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
const gradient=()=>({addColorStop(){}})
const canvas=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),measureText:()=>({width:80}),
 createLinearGradient:gradient,createRadialGradient:gradient},{get:(target,key)=>target[key]??(()=>{})})
const init=new Function('module','globalThis','innerWidth','innerHeight','document','self','createImageBitmap',
 'ProgressEvent',outputFiles[0].text)
init(bundle,{location:{search:'?graficos=economico'}},390,844,{createElement:()=>({getContext:()=>canvas})},
 globalThis,async()=>({width:1,height:1}),class {})
const {T,createWoodView,createAxeView,createEntities,actorsReady,manual}=bundle.exports

function playerAt(tree){
 const x=tree.x,z=tree.z+1.23
 return {x,z,y:vegaHeight(x,z),yaw:0,woodDone:true,axe:true,poplars:{}}
}
function isolated(limit){
 return trailTrees.find(tree=>{
  if(tree.limit!==limit||tree.y<4)return false
  const p=playerAt(tree),fallen={[tree.id]:{limit,hits:limit,at:0}}
  return Math.abs(tree.y-p.y)<.15&&nearPoplar(p,{},0)===tree&&!nearPoplar(p,fallen,0)
 })
}

test('Senda · el control de tala muestra los golpes y la leña restantes y espera la regeneración completa',()=>{
 const view=createWoodView(new T.Scene())
 assert.match(manual(),/árboles de las sendas.*de 5 a 10/)
 for(let limit=5;limit<=10;limit++){
  const tree=isolated(limit),p=playerAt(tree)
  const paint=(now=0)=>view.paint(p,null,null,true,now)
  assert.equal(nearPoplar(p,{},0,true),undefined)
  assert.equal(paint().action,'woodChop')
  assert.equal(paint().prompt,'Cortar leña · 1/'+limit)
  assert.ok(paint().line.includes('Quedan '+limit+' en el árbol'))
  const state=p.poplars[tree.id]={limit,hits:2,at:0}
  assert.equal(paint(2*REGROW).prompt,'Cortar leña · 3/'+limit)
  p.chainsaw=true
  p.woodTool='chainsaw'
  assert.equal(paint().prompt,'Talar · '+(limit-2)+' maderas')
  state.hits=limit-1
  assert.equal(paint().prompt,'Talar · 1 madera')
  state.hits=limit
  assert.equal(paint(REGROW-1)?.action,undefined)
  assert.equal(paint(REGROW).prompt,'Talar · '+limit+' maderas')
 }
})

test('Senda · hacha y motosierra apuntan al tronco en altura, en móvil y escritorio',()=>{
 const tree=isolated(5),p=playerAt(tree)
 for(const aspect of [390/844,16/9]){
  const camera=new T.PerspectiveCamera(72,aspect,.04,200),pose=createAxeView(camera)
  camera.position.set(p.x,p.y+1.61,p.z)
  camera.rotation.x=-.16
  for(const chainsaw of [false,true]){
   p.swing={id:tree.id,chainsaw}
   pose(chainsaw?SAW_HIT_MS/SAW_MS:HIT_MS/CHOP_MS,p)
   camera.updateMatrixWorld()
   const tool=camera.getObjectByName(chainsaw?'Motosierra':'Hacha de Axel')
   // Al final del barrido la cadena toca la corteza por el borde inferior de la espada.
   const point=chainsaw?new T.Vector3(.064,-.094,-.62):new T.Vector3(0,.596,-.161)
   const hit=tool.localToWorld(point).project(camera)
   const target=new T.Vector3(tree.x,tree.y+1.28,tree.z+(chainsaw?0:.17)).project(camera)
   const error=Math.hypot(hit.x-target.x,hit.y-target.y)
   assert.ok(tool.visible&&error<.035,tool.name+' a '+aspect+' · error de '+error)
  }
 }
})

test('Senda · el observador ve las dos herramientas cortar a la altura de la ladera',async()=>{
 await actorsReady()
 const scene=new T.Scene(),actors=createEntities(scene),tree=isolated(10)
 const player={...playerAt(tree),id:'a',name:'Ana',pitch:-.1,jump:0,shield:0,dead:false,weapon:'knife',armor:0,avatarCode:1}
 const me={id:'me',x:tree.x+3,z:tree.z+3,y:tree.y}
 function draw(t){
  actors.sync([me,player],[],me.id)
  actors.update(1/60,me,false,t)
  scene.updateMatrixWorld(true)
 }
 draw(6400)
 player.farmGesture={action:'chop',id:tree.id,started:6400}
 draw(6400+HIT_MS)
 const axe=scene.getObjectByName('Hacha de Axel')
 const hit=axe.localToWorld(new T.Vector3(0,.596,-.161))
 assert.ok(axe.visible&&hit.distanceTo(new T.Vector3(tree.x,tree.y+1.28,tree.z+.2))<.005)
 player.farmGesture={action:'chainsaw',id:tree.id,started:10000}
 draw(10000+SAW_HIT_MS)
 const saw=scene.getObjectByName('Motosierra')
 const point=saw.localToWorld(new T.Vector3(.064,-.025,-.62))
 assert.ok(saw.visible&&Math.abs(point.y-tree.y-1.28)<.025&&Math.hypot(point.x-tree.x,point.z-tree.z)<.2)
 actors.clear()
})
