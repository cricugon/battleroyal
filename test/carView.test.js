import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {trailHeads,trailZ,vegaHeight} from '../shared/vega.js'
import {navaPlots} from '../shared/nava.js'
import {bikeColors,bikeParts} from '../shared/vespino.js'
import {truckCapacity,hitchDistance,trailerAxle,trailerLength,trailerWidth} from '../shared/woodTruck.js'

// Exercise the real two vehicle LODs, driver rig and camera without WebGL.
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
   export {Scene,PerspectiveCamera,Vector3} from 'three'
   export {createCarView} from './carView.js'
   export {onlineCars} from './online/cars.js'
   export {actorsReady,makePerson} from './models.js'
   export {barrier,blocked,ground} from './world.js'
 `},
 bundle:true,platform:'node',format:'cjs',loader:{'.glb':'dataurl'},write:false
})
const init=new Function('module','self','globalThis','createImageBitmap','ProgressEvent',outputFiles[0].text)
const bundle={exports:{}}
init(bundle,globalThis,{location:{search:'?graficos=alta'}},async()=>({width:1,height:1}),class {})
const {Scene,PerspectiveCamera,Vector3,createCarView,actorsReady,makePerson,barrier,blocked,ground}=bundle.exports
await actorsReady()
const vehicle=()=>({id:'c',seed:0,x:-41.39,z:-875.52,yaw:0,speed:0,steer:0,driver:null})

test('El carro acompaña al todoterreno, mantiene el enganche y muestra la carga proporcional al peso',()=>{
 const net=bundle.exports.onlineCars(),scene=new Scene(),fleet=createCarView(scene,(x,z)=>.085*(x-4000)+.07*(z+4000))
 const car={...vehicle(),id:'leña',x:4000,z:-4000,woodTruck:true,owner:'a',logs:0,trailerYaw:0}
 net.reset([])
 net.park(car)
 net.sync([],null)
 const draw=()=>fleet.update(net.cars,car,.05,car.id)
 draw()
 const {group}=fleet.agents[0],cart=group.getObjectByName('Remolque de leña')
 const logs=cart.getObjectByName('Leña de chopo'),wheel=cart.getObjectByName('Rueda del remolque')
 assert.equal(logs.visible,false)
 for(const [n,pieces] of [[1,1],[49,17],[375,125],[truckCapacity,250],[8,3]]){
  car.logs=n
  net.park({...car})
  net.sync([],null)
  draw()
  assert.equal(logs.count,pieces)
  assert.equal(logs.visible,true)
 }
 const driver={...car,id:car.owner,vehicle:car.id,yaw:-Math.PI,speed:4,logs:truckCapacity}
 driver.z+=.2
 net.sync([driver],driver)
 draw()
 assert.ok(wheel.rotation.x>0)
 const phase=wheel.rotation.x
 draw()
 assert.equal(wheel.rotation.x,phase)
 for(const trailerYaw of [0,.83,-.93]){
  driver.trailerYaw=trailerYaw
  net.sync([driver],driver,net.parked,true)
  draw()
  group.updateMatrixWorld()
  const hitch=group.localToWorld(new Vector3(0,.397,-hitchDistance))
  const head=cart.localToWorld(new Vector3(0,.397,trailerAxle))
  assert.ok(head.distanceTo(hitch)<.00001)
  for(const aspect of [390/844,16/9]){
   const cam=new PerspectiveCamera(64,aspect,.065,2500)
   fleet.camera(cam,net.cars[0],.4)
   cam.updateMatrixWorld()
   for(const side of [-.5,.5]){
    const tail=cart.localToWorld(new Vector3(side*trailerWidth,.48,-trailerLength*.5)).project(cam)
    assert.ok(Math.abs(tail.y)<.96&&Math.abs(tail.x)<.96,tail.toArray())
   }
  }
 }
 let disposed=false
 logs.addEventListener('dispose',()=>{disposed=true})
 net.park({id:car.id,removed:true})
 net.sync([],null)
 draw()
 assert.ok(disposed&&!group.parent&&!fleet.agents.length)
})

test('La Nava · al conducir se ve el apero completo en móvil y escritorio. Al frenar se detiene la labor',()=>{
 const scene=new Scene(),fleet=createCarView(scene,ground,()=>makePerson(2))
 const [x,z]=navaPlots[7].center
 for(const farmModel of ['sierra','vega'])for(const farmTool of ['plow','sow','feed','spreader','harvest']){
  const car={...vehicle(),id:'labor-'+farmModel+'-'+farmTool,x,z,tractor:true,farmModel,farmTool,
   owner:'Ana',driver:'Ana',yaw:Math.PI,speed:5}
  const draw=()=>fleet.update([car],car,.05,car.id)
  draw()
  const {group,motion}=fleet.agents[0],spray=group.userData.spray
  assert.equal(group.name,'Tractor · '+farmModel)
  assert.ok(group.getObjectByName('Apero · '+farmTool)?.visible)
  assert.ok(!motion.jules&&!group.getObjectByName('Jules'))
  for(const speed of [5,-3]){
   car.speed=speed
   car.z-=speed*.05
   draw()
   assert.ok(spray.visible&&spray.instanceMatrix.version)
   for(const aspect of [390/844,16/9]){
    const camera=new PerspectiveCamera(64,aspect,.065,2500)
    fleet.camera(camera,car,.4)
    camera.updateMatrixWorld()
    group.updateMatrixWorld()
    const back=['spreader','feed'].includes(farmTool)?-6.2:-4
    for(const side of [-1.7,1.7])for(const end of [back,4]){
     const point=group.localToWorld(new Vector3(side,0,end)).project(camera)
     assert.ok(Math.abs(point.x)<.92&&Math.abs(point.y)<.8&&point.z<1,point.toArray())
    }
   }
  }
  car.speed=0
  draw()
  assert.ok(!spray.visible&&!motion.working)
  let disposed=false
  spray.addEventListener('dispose',()=>{disposed=true})
  fleet.update([],car,.05,null)
  assert.ok(disposed&&!group.parent&&!fleet.agents.length)
 }
})

test('En la Vega la cámara sigue detrás del vehículo aunque salga del perímetro del pueblo',()=>{
 const view=createCarView(new Scene(),ground),cam=new PerspectiveCamera(64,16/9,.065,2500)
 for(const vespino of ['red',undefined]){
  const car={...vehicle(),vespino,x:4000,z:-4000,yaw:Math.PI}
  const pose=view.camera(cam,car,.4)
  assert.ok(pose.z>car.z+3)
  assert.ok(pose.pitch>-.5&&pose.pitch<0)
 }
})

test('La cámara de la senda permanece detrás del vehículo y sobre la ladera al subir y bajar',()=>{
 const view=createCarView(new Scene(),ground),cam=new PerspectiveCamera(64,16/9,.065,2500)
 for(const vespino of ['red',undefined])for(const head of trailHeads)for(const dir of [-1,1]){
  for(let d=5;d<=27;d+=2){
   const x=4000+d,z=trailZ(head,x),yaw=Math.atan2(dir,trailZ(head,x+dir)-z)
   const car={...vehicle(),vespino,x,z,yaw}
   const pose=view.camera(cam,car,.4)
   assert.ok((x-pose.x)*Math.sin(yaw)+(z-pose.z)*Math.cos(yaw)>3.8)
   assert.ok(pose.y>=vegaHeight(pose.x,pose.z)+1.7)
  }
 }
})

test('Aparcado sin luces ni conductor. Al entrar se ve el ocupante y las ruedas giran en ambos sentidos',()=>{
 const created=[],removed=[]
 const cars=createCarView(new Scene(),ground,id=>{
  const person=makePerson(1)
  created.push(id)
  person.userData.dispose=()=>removed.push(id)
  return person
 })
 const car=vehicle()
 const draw=()=>cars.update([car],car,1/60,car.driver?car.id:null)
 draw()
 const a=cars.agents[0],mesh=a.group.children[0]
 const lights=mesh.material[0].emissiveMap.image.data
 assert.ok(a.group.visible&&a.shadow.visible)
 assert.equal(lights[16]+lights[20],0)
 assert.deepEqual(created,[])
 car.driver='Ana';car.speed=5;car.steer=.3;car.z+=.1
 draw()
 assert.ok(lights[16]&&lights[20])
 assert.ok(a.motion.steer>0&&a.phase>0)
 car.speed=-2;car.z-=.2
 draw()
 assert.ok(a.phase<0)
 car.driver='José'
 draw()
 assert.deepEqual(created,['Ana','José'])
 assert.deepEqual(removed,['Ana'])
 car.driver=null;car.speed=0
 draw()
 assert.equal(lights[16]+lights[20],0)
 assert.deepEqual(removed,['Ana','José'])
 cars.update([car],{x:car.x+75,z:car.z},.1,null)
 assert.ok(a.group.visible&&!a.shadow.visible&&!Array.isArray(mesh.material))
 cars.reset()
 assert.ok(!a.group.visible&&!a.shadow.visible)
})

test('El Vespino conserva su color y lleva al avatar con los pies en los pedales y las manos en el manillar',()=>{
 const scene=new Scene(),cam=new PerspectiveCamera(64,16/9,.065,2500)
 const bike={...vehicle(),id:'vespino-A',vespino:'red'}
 let actor
 const view=createCarView(scene,ground,()=>actor=makePerson(4))
 const draw=()=>view.update([bike],bike,1/60,bike.driver?bike.id:null)
 draw()
 const a=view.agents[0],get=name=>a.group.getObjectByName(name)
 const frame=get('Chasis y guardabarros'),front=get('Rueda delantera'),rear=get('Rueda trasera')
 assert.ok(!actor&&!get('Faro').visible&&a.shadow.scale.x<1)
 const paint=frame.material
 bike.driver='Conductor'
 draw()
 assert.ok(actor.visible&&get('Faro').visible)
 assert.equal(frame.material,paint)
 const at=bone=>frame.worldToLocal(actor.userData.joints[bone].getWorldPosition(new Vector3()))
 assert.ok(at('L_Foot').y<.18)
 bike.speed=6
 for(let i=0;i<30;i++){bike.z+=.1;draw()}
 assert.ok(at('L_Foot').y>.45)
 assert.ok(at('L_Hand').distanceTo(new Vector3(.265,1.061,.218))<.1)
 assert.equal(front.rotation.x,rear.rotation.x)
 assert.ok(front.rotation.x>0)
 const z=at('L_Hand').z
 bike.steer=.34
 for(let i=0;i<20;i++)draw()
 assert.ok(at('L_Hand').z<z-.04)
 assert.ok(view.camera(cam,bike,1/60).z>bike.z-5)
 bike.driver=null
 bike.vespino='blue'
 draw()
 assert.ok(!actor.parent&&!get('Faro').visible)
 assert.notEqual(frame.material,paint)
 assert.equal(frame.material,get('Horquilla').material)
 view.update([],bike,1/60,null)
 assert.ok(!a.group.parent&&!a.shadow.parent)
})

test('Vespino · el taller actualiza solo la moto elegida y mantiene las piezas móviles al cambiar de acabado',()=>{
 const scene=new Scene(),fleet=createCarView(scene,ground)
 const original={...vehicle(),id:'uno',vespino:'red'}
 const other={...vehicle(),id:'dos',vespino:'red',x:original.x+3}
 const draw=()=>fleet.update([original,other],original,1/60,null)
 draw()
 const [one,two]=fleet.agents.map(a=>a.group)
 const get=name=>one.getObjectByName(name),stock=name=>two.getObjectByName(name)
 const frame=get('Chasis y guardabarros'),front=get('Rueda delantera'),rear=get('Rueda trasera')
 assert.ok(!get('Cúpula corta').visible)
 const wheels=new Set()
 for(const parts of [[],['tyres'],['rims'],['tyres','rims']]){
  original.bikeParts=parts
  draw()
  wheels.add(front.geometry)
  assert.equal(rear.geometry,front.geometry)
 }
 assert.equal(wheels.size,4)
 original.bikeParts=Object.keys(bikeParts)
 draw()
 for(const name of ['Cúpula corta','Filtro del carburador','Pipa de bujía','Variador deportivo']){
  assert.ok(get(name).visible&&!stock(name).visible)
 }
 assert.equal(get('Cúpula corta').parent,get('Horquilla'))
 assert.ok(get('Parabrisas').material.transparent)
 const changes=['Asiento','Amortiguadores','Rueda delantera','Rueda trasera']
 for(const name of changes)assert.notEqual(get(name).geometry,stock(name).geometry)
 for(const [color,{hex}] of Object.entries(bikeColors)){
  original.vespino=color
  draw()
  assert.equal(frame.material.color.getHex(),hex)
  assert.equal(get('Horquilla').material,frame.material)
  assert.equal(stock('Chasis y guardabarros').material.color.getHex(),bikeColors.red.hex)
 }
 original.bikeParts=[]
 draw()
 for(const name of changes)assert.equal(get(name).geometry,stock(name).geometry)
 assert.ok(!get('Cúpula corta').visible)
})

test('El humo aumenta al arder el coche y al reponerlo vuelve la pintura original',()=>{
 const scene=new Scene(),cars=createCarView(scene,ground),car=vehicle()
 const draw=()=>cars.update([car],car,1/30,null)
 draw()
 const body=cars.agents[0].group.children[0],paint=body.material
 const layer=()=>scene.getObjectByName('Humo y fuego de vehículos')
 assert.equal(layer(),undefined)
 car.integrity=55
 draw()
 const smoke=layer().geometry.instanceCount
 assert.ok(smoke>0)
 assert.equal(body.material,paint)
 car.destroyed=true
 cars.explode(car)
 draw()
 assert.ok(layer().geometry.instanceCount>smoke)
 assert.notEqual(body.material,paint)
 car.integrity=100;car.destroyed=false
 for(let i=0;i<90;i++)draw()
 assert.equal(layer().visible,false)
 assert.equal(body.material,paint)
})

test('La cámara respeta un muro fino, se aleja suavemente al salir y eleva la vista en marcha atrás',()=>{
 const cars=createCarView(new Scene(),ground),cam=new PerspectiveCamera(64,16/9,.065,2500)
 const car=vehicle()
 const draw=()=>cars.camera(cam,car,1/60)
 const initial=draw().z
 assert.ok(car.z-initial>6)
 barrier([car.x-1,car.z-3],[car.x+1,car.z-3],.02)
 const behind=draw().z
 assert.ok(behind>car.z-3&&!blocked(car.x,behind,.24))
 car.x+=2
 const next=draw().z
 assert.ok(next<behind&&next>initial)
 for(let i=0;i<120;i++)draw()
 assert.ok(Math.abs(cam.position.z-initial)<.001)
 const level=cam.position.y
 car.speed=-3
 for(let i=0;i<60;i++)draw()
 assert.ok(cam.position.y>level+1)
 assert.ok(cam.getWorldDirection(new Vector3()).z>.7)
})
