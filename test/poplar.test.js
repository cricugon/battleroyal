import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {groves,frontage,plotAt} from '../shared/vega.js'
import {REGROW,nearPoplar,felled,poplars,visiblePoplars,CHOP_MS,HIT_MS} from '../shared/poplar.js'
import {scenes,entrance} from '../shared/woodLesson.js'
import {TREE_VIEW} from '../shared/birdSite.js'
import {lessonBird} from '../shared/birdSpecies.js'

// Probar el mismo movimiento que en el servidor y las mallas reales de
// la Vega, sin depender de un contexto WebGL ni de las texturas pintadas.
const bundle={exports:{}}
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export * as T from 'three'
  export {canMove} from './shared/physics.js'
  export {axeModel,createAxeView} from './poplarView.js'
  export {createPoplarStand,woodEffects} from './poplarGrove.js'
  export {createEntities} from './online/entities.js'
  export {createWoodView} from './woodView.js'
  export {createBirdView} from './birdView.js'
  export {makeAvatar} from './online/avatarModel.js'
  export {actorsReady} from './models.js'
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
const {T,canMove,createAxeView,axeModel,createPoplarStand,woodEffects,actorsReady,createEntities}=bundle.exports
const {createWoodView,createBirdView,makeAvatar}=bundle.exports

test('Más madera · el árbol sigue para vender aves y la tala indica qué falta para cortar',async()=>{
 await actorsReady(false)
 const scene=new T.Scene(),timber=createWoodView(scene),birds=createBirdView(scene)
 const p={...TREE_VIEW,crayfishDone:true,birdsDone:true,birdGear:{birds:[],cages:1,bait:0}}
 function paint(){
  const bird=birds.paint(p,null,true,0)
  return timber.paint(p,null,null,true,0)??bird
 }
 assert.equal(paint().action,'woodStart')
 assert.equal(p.birdMarker.mission,'wood')
 p.woodSaving=true
 assert.equal(paint(),undefined)
 assert.equal(p.birdMarker,null)
 p.woodSaving=false
 p.woodDone=true
 assert.equal(paint(),undefined)
 assert.equal(p.birdMarker,null)
 assert.ok(scene.getObjectByName('Axel').parent.visible)
 p.birdGear.birds.push(lessonBird())
 assert.equal(paint().details.op,'sell')
 assert.equal(p.birdMarker.kind,'return')
 const tree=poplars[0]
 Object.assign(p,{x:tree.x,y:0,z:tree.z+1,yaw:0})
 assert.equal(paint().action,undefined)
 assert.match(paint().line,/Compra el hacha.*Súper M.*Huerta.*Herramientas/)
 p.woodDone=false
 assert.equal(paint().action,undefined)
 assert.match(paint().line,/Completa «Más madera» con Axel/)
 p.woodDone=true
 p.axe=true
 assert.equal(paint().action,'woodChop')
 assert.equal(paint().prompt,'Cortar leña · 1/10')
 p.poplars={0:{hits:5,at:0}}
 assert.equal(paint().prompt,'Cortar leña · 6/10')
 p.poplars[0].hits=9
 assert.equal(paint().prompt,'Cortar leña · 10/10')
 p.poplars[0].hits=10
 assert.notEqual(paint()?.action,'woodChop')
 p.poplars[0].at=-REGROW
 assert.equal(paint().prompt,'Cortar leña · 1/10')
 p.axe=false
 p.chainsaw=true
 assert.equal(paint().action,'woodChop')
 assert.equal(paint().prompt,'Talar · 10 maderas')
 p.poplars[0]={hits:5,at:0}
 assert.equal(paint().prompt,'Talar · 5 maderas')
 p.axe=true
 p.woodTool='axe'
 assert.equal(paint().prompt,'Cortar leña · 6/10')
 assert.match(paint().line,/Quedan 5 en el chopo/)
 p.woodToolPending=true
 assert.equal(paint().action,undefined)
 p.woodToolPending=false
 p.woodTool='chainsaw'
 p.poplars[0].hits=9
 assert.equal(paint().prompt,'Talar · 1 madera')
 p.poplars[0].hits=10
 assert.notEqual(paint()?.action,'woodChop')
 timber.hide()
 birds.hide()
})

test('Más madera · Axel cierra la despedida recordando la compra del hacha',async()=>{
 await actorsReady(false)
 const view=createWoodView(new T.Scene(),()=>makeAvatar({body:0,skin:0,hair:0,hairColor:0,outfit:0}))
 const mission={kind:'wood',phase:'outro',since:0}
 const last=scenes.outro.at(-1)
 const {row,film}=view.paint({},mission,null,true,last[1]*1000-1000)
 assert.ok(film)
 assert.equal(row[2],'Axel')
 assert.match(row[3],/comprarte un hacha.*Súper M.*estanco.*25 monedas/)
 view.hide()
})

test('Más madera · el mango siempre está sujeto y Axel solo lo suelta al cogerlo el jugador',async()=>{
 await actorsReady(false)
 for(const body of [0,1]){
  let player
  const scene=new T.Scene(),view=createWoodView(scene,()=>player=makeAvatar({body,skin:0,hair:0,hairColor:0,outfit:0}))
  const m={kind:'wood',phase:'lesson',since:0,goal:entrance(groves[0])}
  const pass=scenes.lesson[1][0],end=scenes.lesson.at(-1)[1]
  let shared=0
  for(let i=0;i<end*30;i++){
   const t=i/30
   view.paint({},m,null,true,t*1000)
   const kid=scene.getObjectByName('Axel'),axe=scene.getObjectByName('Hacha de Axel')
   const contact=(actor,side,y)=>{
    const mitt=actor.userData.joints[side+'Forearm'].userData.woodGlove
    // Centro del hueco entre los dedos y el pulgar del guante, en mm.
    const point=axe.worldToLocal(mitt.localToWorld(new T.Vector3(0,0,-60)))
    return mitt.visible&&point.distanceTo(new T.Vector3(0,y,0))<.005
   }
   const axel=contact(kid,'L_',.195),driver=contact(player,'R_',0)
   assert.ok(axe.visible&&(axel||driver),'Hacha sin apoyo a los '+t+' s')
   if(t<pass)assert.ok(axel)
   if(t>pass+1)assert.ok(driver)
   if(axel&&driver)shared++
  }
  assert.ok(shared>=12)
  view.paint({x:3994,z:m.goal.z},{...m,phase:'cut'},null,true,0)
  assert.equal(scene.getObjectByName('Hacha de Axel').visible,false)
  assert.equal(scene.getObjectByName('Axel').userData.joints.L_Hand.scale.x,1)
  view.hide()
 }
})

test('Cuatro choperas con entrada a pie y los 288 chopos alcanzables desde el camino',()=>{
 assert.equal(groves.length,4)
 assert.equal(poplars.length,288)
 let id=0
 for(const grove of groves){
  const {gateZ,trees}=grove
  assert.equal(trees.length,72)
  const start={x:frontage+.41,y:0,z:gateZ}
  assert.ok(canMove(start,frontage+.28,gateZ))
  assert.ok(!canMove(start,frontage+.28,gateZ,true))
  for(const extra of [{team:1},{vehicle:'car'},{z:gateZ+1.5},{z:gateZ-1.5}]){
   const p={...start,...extra}
   assert.ok(!canMove(p,frontage+.28,p.z))
  }
  for(const tree of trees){
   const {x,z}=tree
   assert.equal(tree,poplars[id])
   assert.deepEqual(tree,{id,x:grove.x+3+5.5*(id%12),y:0,z:grove.z+3+5.5*(Math.floor(id/12)%6)})
   assert.ok(!plotAt(x,z))
   const p={...start,yaw:Math.PI}
   function walk(u,v){
    const steps=Math.ceil(Math.hypot(u-p.x,v-p.z)/.22)
    for(let i=steps;i>0;i--){
     const a=p.x+(u-p.x)/i,b=p.z+(v-p.z)/i
     assert.ok(canMove(p,a,b),'Pasillo hasta el chopo '+id)
     p.x=a;p.z=b
    }
   }
   walk(frontage-2,gateZ)
   walk(frontage-2,z-1.25)
   walk(x,z-1.25)
   assert.equal(nearPoplar(p,{},0),tree)
   assert.ok(!canMove({...p,z:z-.58},x,z-.5))
   id++
  }
 }
})

test('El hacha requiere alcance y orientación, y el décimo golpe inhabilita el árbol durante un día',()=>{
 const tree=poplars[0],at=20000000,p={...tree,z:tree.z+1.3,yaw:0}
 for(const extra of [{vehicle:1},{dead:true},{bot:true},{team:1},{z:tree.z+1.8},{x:NaN},
  {y:3},{yaw:Math.PI},{yaw:Math.PI/2},{yaw:NaN}])assert.equal(nearPoplar({...p,...extra},{},at),undefined)
 for(let hits=1;hits<10;hits++)assert.equal(nearPoplar({...p,yaw:.29},{0:{hits,at}},at),tree)
 const state={0:{hits:10,at}}
 assert.equal(REGROW,86400000)
 assert.equal(nearPoplar(p,state,at),undefined)
 assert.ok(felled(state[0],at+REGROW-1))
 assert.equal(nearPoplar(p,state,at+REGROW-1),undefined)
 assert.equal(nearPoplar(p,state,at+REGROW),tree)
})

test('El hacha coincide con la corteza al contacto y se retira de la cámara en móvil y escritorio',()=>{
 const first=axeModel(),second=axeModel()
 assert.notEqual(first,second)
 assert.equal(first.geometry,second.geometry)
 const edge=new T.Vector3(0,.596,-.161)
 assert.ok(new T.Box3().setFromObject(first).containsPoint(edge))
 for(const aspect of [390/844,16/9]){
  const camera=new T.PerspectiveCamera(72,aspect,.04,200),pose=createAxeView(camera)
  const tree=poplars[35],p={...tree,z:tree.z+1.32,yaw:0,swing:{id:tree.id},chop:{id:12}}
  camera.position.set(p.x,1.61,p.z)
  camera.rotation.x=-.16
  const axe=camera.getObjectByName(first.name),point=new T.Vector3()
  function blade(t){
   pose(t,p)
   camera.updateMatrixWorld()
   assert.ok(axe.parent.visible)
   assert.ok(axe.parent.children.every(m=>m.matrixWorld.elements.every(Number.isFinite)))
   return point.copy(edge).applyMatrix4(axe.matrixWorld).project(camera).clone()
  }
  const up=blade(.27),hit=blade(HIT_MS/CHOP_MS),pull=blade(.84),down=blade(1)
  const expected=new T.Vector3(tree.x,1.28,tree.z+.17).project(camera)
  assert.ok(Math.hypot(hit.x-expected.x,hit.y-expected.y)<.035)
  assert.ok(up.y>hit.y+.45&&pull.distanceTo(hit)>.16&&down.y< -1)
  pose(null,p)
  assert.ok(!axe.parent.visible)
 }
})

test('Caída independiente de tronco y copa, astillas, madera personal, tocón y rebrote',()=>{
 const scene=new T.Scene(),trees=poplars.slice(0,3),t=trees[1],at=10400
 const shadow=[new T.PlaneGeometry(1,1),new T.MeshBasicMaterial()]
 const effects=woodEffects(scene)
 const stand=createPoplarStand(scene,trees.map(tree=>({tree,r:2.9})),13,shadow)
 const [trunk,crown]=scene.getObjectByName('Chopos de la Vega').children
 const scars=scene.getObjectByName('Cortes en la corteza'),stumps=scene.getObjectByName('Tocones')
 const chips=scene.getObjectByName('Astillas'),label=scene.getObjectByName('Madera recogida')
 const pos=m=>m.geometry.attributes.position.array
 const before=[trunk,crown].map(m=>pos(m).slice())
 function show(hits,elapsed,personal=true){
  const poplars={1:{at,hits,yaw:.5}},now=at+elapsed
  effects.begin()
  stand(poplars,now,effects.scatter)
  effects.finish({...t,z:t.z+1,poplars,chop:personal?{id:1,at}:null},now)
 }
 for(let hit=1;hit<10;hit++){
  show(hit,170,false)
  assert.ok(scars.visible&&!label.visible&&chips.count>0)
  assert.equal(stumps.count,0)
 }
 show(10,170)
 assert.ok(!scars.visible&&label.visible&&chips.count>0)
 show(10,1650)
 assert.ok(!label.visible&&!chips.count)
 for(const [i,m] of [trunk,crown].entries()){
  const n=before[i].length/3
  assert.deepEqual(pos(m).slice(0,n),before[i].slice(0,n))
  assert.notDeepEqual(pos(m).slice(n,2*n),before[i].slice(n,2*n))
  assert.deepEqual(pos(m).slice(2*n),before[i].slice(2*n))
 }
 show(10,4000)
 assert.equal(stumps.count,1)
 const v=pos(crown),n=v.length/3
 for(let i=n+1;i<2*n;i+=3)assert.ok(v[i]<0)
 show(10,REGROW)
 assert.equal(stumps.count,0)
 assert.deepEqual(pos(trunk),before[0])
 assert.deepEqual(pos(crown),before[1])
})

test('El tocón rebrota en tres tamaños con más ramas, hojas y sombra antes de recuperar el chopo entero',()=>{
 const scene=new T.Scene(),at=10000,tree=poplars[0]
 const stand=createPoplarStand(scene,[{tree,r:3}],21,[new T.PlaneGeometry(),new T.MeshBasicMaterial()])
 const state={0:{hits:10,at,yaw:.7}},stumps=scene.getObjectByName('Tocones')
 const shadow=scene.getObjectByName('Sombra de la chopera')
 const [trunk,crown]=scene.getObjectByName('Chopos de la Vega').children
 const original=crown.geometry.attributes.position.array.slice()
 const shoots=()=>scene.children.filter(m=>m.isInstancedMesh&&m.count&&m.geometry.hasAttribute('branchFlex'))
 const draw=time=>stand(state,at+time,()=>assert.fail('Un rebrote no lanza astillas'))
 draw(REGROW/4-1)
 assert.equal(stumps.count,1)
 assert.equal(shoots().length,0)
 let height=0,branches=0,leaves=0,width=shadow.instanceMatrix.array[0]
 for(let stage=1;stage<=3;stage++){
  draw(stage*REGROW/4)
  const [stem,leaf]=shoots()
  assert.equal(shoots().length,2)
  assert.equal(stem.material,trunk.material)
  assert.ok(leaf.geometry.hasAttribute('leafFlex')&&leaf.customDepthMaterial)
  leaf.geometry.computeBoundingBox()
  assert.ok(leaf.geometry.boundingBox.max.y>height)
  assert.ok(stem.geometry.index.count>branches&&leaf.geometry.index.count>leaves)
  assert.ok(shadow.instanceMatrix.array[0]>width)
  height=leaf.geometry.boundingBox.max.y
  branches=stem.geometry.index.count
  leaves=leaf.geometry.index.count
  width=shadow.instanceMatrix.array[0]
  const version=leaf.instanceMatrix.version
  draw((stage+1)*REGROW/4-1)
  assert.equal(leaf.instanceMatrix.version,version)
  assert.equal(leaf.count,1)
 }
 draw(REGROW)
 assert.equal(shoots().length,0)
 assert.equal(stumps.count,0)
 assert.ok(shadow.instanceMatrix.array[0]>width)
 assert.deepEqual(crown.geometry.attributes.position.array,original)
})

test('Los dos chopos de Axel sustituyen solo sus rebrotes y devuelven la chopera pública al terminar',()=>{
 const scene=new T.Scene(),rows=poplars.slice(0,3).map(tree=>({tree,r:3}))
 const stand=createPoplarStand(scene,rows,18,[new T.PlaneGeometry(),new T.MeshBasicMaterial()])
 const trees={0:{hits:10,at:0},1:{hits:10,at:0},2:{hits:9,at:0,yaw:.42}}
 const lesson={practice:{0:{hits:0},1:{hits:0}}}
 const stumps=scene.getObjectByName('Tocones'),cuts=scene.getObjectByName('Cortes en la corteza')
 const crown=scene.getObjectByName('Chopos de la Vega').children[1].geometry.attributes.position
 const adult=crown.array.slice()
 stand(trees,REGROW/2)
 const leaves=scene.children.find(m=>m.isInstancedMesh&&m.geometry.hasAttribute('leafFlex'))
 assert.equal(leaves.count,2)
 assert.equal(stumps.count,2)
 const publicCrowns=crown.array.slice()
 stand(visiblePoplars(trees,lesson),REGROW/2)
 assert.equal(leaves.count,0)
 assert.equal(stumps.count,0)
 assert.deepEqual(crown.array,adult)
 stand(trees,REGROW/2)
 assert.equal(leaves.count,2)
 assert.deepEqual(crown.array,publicCrowns)
 stand(trees,REGROW*10)
 assert.ok(cuts.visible)
 assert.equal(rows[2].hits,9)
})

test('El observador ve al otro jugador asir el hacha, acertar en el chopo y volver a su arma',async()=>{
 await actorsReady()
 const tree=poplars[0],started=6400
 for(const [d,angle,avatarCode] of [[.55,0,1],[1.23,.72,2],[1.68,-2.14,1]]){
  const scene=new T.Scene(),actors=createEntities(scene),stage=scene.children[0]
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
  const joints=stage.children.find(g=>g.isGroup).children[0].userData.joints
  assert.ok(carry.visible)
  player.farmGesture={action:'chop',id:tree.id,started}
  function blade(ms){
   draw(ms)
   const axe=scene.getObjectByName('Hacha de Axel')
   assert.ok(axe.visible&&!carry.visible)
   for(const wrist of [joints.L_Hand,joints.R_Hand]){
    const v=axe.worldToLocal(wrist.getWorldPosition(new T.Vector3()))
    assert.ok(v.y>-.1&&v.y<.3&&Math.hypot(v.x,v.z)<.09)
   }
   return axe.localToWorld(new T.Vector3(0,.596,-.161))
  }
  const up=blade(320),hit=blade(HIT_MS),away=blade(CHOP_MS-190)
  assert.ok(up.y>hit.y+.5)
  assert.ok(hit.distanceTo(new T.Vector3(tree.x+.2*Math.sin(angle),1.28,tree.z+.2*Math.cos(angle)))<.005)
  assert.ok(away.distanceTo(hit)>.22)
  draw(CHOP_MS)
  assert.ok(!scene.getObjectByName('Hacha de Axel').visible&&carry.visible)
  actors.clear()
 }
})
