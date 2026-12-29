import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'

// Conservar las dos mallas originales del familiar. Solo se simulan las
// operaciones de pintura del distintivo del Ribera en un canvas sin DOM.
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Scene,Box3,Vector3,PerspectiveCamera} from 'three'
  export {vehiclesReady,makeCar} from './vehicles.js'
  export {createCarView} from './carView.js'
  export {onlineCars} from './online/cars.js'
  export {createSphinx} from './sphinxModel.js'
  export {createSphinxRibera,riberaGranate,sphinxMount} from './riberaModel.js'
 `},bundle:true,format:'cjs',platform:'node',loader:{'.glb':'dataurl'},write:false
})
const bundle={exports:{}}
const init=new Function('module','self','globalThis','ProgressEvent','document',outputFiles[0].text)
init(bundle,globalThis,{location:{search:'?graficos=alta'}},class {},{
 createElement:()=>({getContext:()=>({beginPath(){},ellipse(){},fill(){},stroke(){},fillText(){},fillRect(){}})})
})
const {Scene,Box3,Vector3,PerspectiveCamera,vehiclesReady,makeCar,createCarView,onlineCars,
 createSphinx,createSphinxRibera,riberaGranate,sphinxMount}=bundle.exports
await vehiclesReady()

test('La peana de la esfinge apoya a ras de suelo y cada ejemplar comparte una sola malla',()=>{
 const a=createSphinx(),b=createSphinx(),box=new Box3().setFromObject(a)
 assert.notEqual(a,b)
 assert.equal(a.geometry,b.geometry)
 assert.equal(a.material,b.material)
 assert.ok(a.isMesh&&!a.children.length)
 assert.ok(box.min.distanceTo(new Vector3(-.42,0,-.97))<.001)
 assert.ok(box.max.distanceTo(new Vector3(.42,1.15,.97))<.001)
 assert.ok(a.geometry.attributes.normal.array.every(Number.isFinite))
})

test('El portón articula la carrocería cercana y lejana sin modificar los demás Ribera',()=>{
 const car=createSphinxRibera(),second=createSphinxRibera(),normal=makeCar(1,riberaGranate)
 const body=car.children[0],hinge=car.getObjectByName('Portón del Ribera')
 const cargo=car.getObjectByName('Esfinge de oro')
 assert.equal(normal.getObjectByName('Esfinge de oro'),undefined)
 assert.equal(cargo.parent.visible,false)
 for(const distance of [0,80,0]){
  for(const g of [car,second,normal])g.userData.pose(0,0,0,{driver:null,distance,time:0})
  const {geometry:g,skeleton}=body,bone=skeleton.bones.indexOf(hinge),base=normal.children[0]
  assert.equal(!!g.groups.length,!distance)
  assert.equal(g,second.children[0].geometry)
  assert.notEqual(g,base.geometry)
  assert.ok(base.geometry.attributes.skinIndex.array.every(i=>i<bone))
  const {position,skinIndex}=g.attributes
  let low=-1
  for(let i=0;i<position.count;i++){
   if(skinIndex.getX(i)===bone&&(low<0||position.getY(i)<position.getY(low)))low=i
  }
  assert.ok(low>=0)
  function edge(t){
   car.userData.hatch(t)
   car.updateMatrixWorld(true)
   return body.getVertexPosition(low,new Vector3())
  }
  assert.ok(edge(0).y<.65)
  assert.ok(edge(.5).z<-2.6)
  assert.ok(edge(1).y>1.92)
  assert.equal(second.getObjectByName(hinge.name).rotation.x,0)
  car.userData.loaded(true)
  assert.ok(cargo.parent.visible)
  assert.ok(cargo.getWorldPosition(new Vector3()).distanceTo(new Vector3().copy(sphinxMount))<.001)
  assert.ok(cargo.getWorldDirection(new Vector3()).z<-.99)
  car.userData.loaded(false)
 }
 for(const g of [car,second,normal])g.userData.dispose()
})

test('La carga viaja sin el Inversor y se actualiza al conducir, aparcar y retroceder en la repetición',()=>{
 const scene=new Scene(),view=createCarView(scene,()=>0),fleet=onlineCars()
 const car={id:'sphinx-1',investor:true,sphinx:true,seed:1,x:-41.39,z:-875.52,y:0,yaw:0,owner:7,sphinxLoaded:false}
 const me={id:7,vehicle:car.id,x:car.x,y:0,z:car.z,yaw:Math.PI,speed:0,steer:0,owner:7}
 const before=[car]
 fleet.reset(before)
 function render(loaded,own=false){
  view.update(fleet.cars,me,1/60,own?car.id:null)
  const a=view.agents[0],statue=a.group.getObjectByName('Esfinge de oro')
  assert.equal(a.motion.passenger,null)
  assert.equal(statue.parent.visible,loaded)
  assert.equal(a.group.getObjectByName('Portón del Ribera').rotation.x>2,loaded)
  if(own&&loaded){
   for(const aspect of [16/9,9/16]){
    const camera=new PerspectiveCamera(64,aspect,.065,2500)
    view.camera(camera,fleet.cars[0],.4)
    camera.updateMatrixWorld()
    for(const y of [0,1.15])for(const x of [-.42,.42]){
     const point=statue.localToWorld(new Vector3(x,y,.97)).project(camera)
     assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<1)
    }
   }
  }
 }
 fleet.sync([],me)
 render(false)
 fleet.sync([{...me,sphinxLoaded:true}])
 render(true)
 fleet.park({...car,sphinxLoaded:true})
 fleet.sync([me],me)
 render(true,true)
 fleet.sync([])
 render(true)
 fleet.sync([],null,before,true)
 render(false)
 fleet.park({id:car.id,removed:true})
 fleet.sync([])
 view.update(fleet.cars,me,1/60)
 assert.equal(view.agents.length,0)
 assert.equal(scene.getObjectByName('Esfinge de oro'),undefined)
})
