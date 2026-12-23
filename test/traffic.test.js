import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {damageCar} from '../shared/carDamage.js'
import {fallSeconds} from '../shared/fall.js'

// Use the real map and collision shapes. Replace only the animated assets
// with empty Three.js groups so the tests never issue browser GLB requests.
const dir=fileURLToPath(new URL('../',import.meta.url))
const {outputFiles}=await build({
  stdin:{resolveDir:dir,contents:`
    export {Scene} from 'three'
    export {installObstacles} from './shared/physics.js'
    export {createCrowd,readMotion,beginLeg,moveActor,spawnHeading} from './shared/crowd.js'
    export {nearbyCrowd} from './server/nearbyCrowd.js'
    export {ground,blocked,roads} from './world.js'
    export {createTraffic as online} from './traffic.js'
    export {createTraffic as solo} from './solo/traffic.js'
  `},
  platform:'node',bundle:true,format:'cjs',write:false,
  plugins:[{name:'traffic-test',setup(builder){
    builder.onLoad({filter:/[\\/]models\.js$/},()=>({resolveDir:dir,contents:`
      import {Group} from 'three'
      export function makeCar(){
        const group=new Group()
        group.userData.pose=(phase,run,fall,motion)=>{group.userData.motion=motion}
        return group
      }
      export const makePerson=makeCar
    `}))
  }}]
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {Scene,installObstacles,createCrowd,readMotion,nearbyCrowd,ground,blocked,roads,online,solo}=bundle.exports
installObstacles()
const spawn={x:-41.39,z:-875.52}
const dt=.025

test('El conductor frena al ver al jugador y reanuda la marcha al quedar el carril libre',()=>{
  const {beginLeg,moveActor}=bundle.exports
  const edge={fx:0,fz:1}
  const car={id:5,car:true,x:0,z:0,speed:5,cruise:5,edge,next:edge,
    goalX:0,goalZ:45,yaw:0,reaction:0,run:0,fear:0}
  beginLeg(car)
  const players=[{x:0,z:10}]
  for(let i=0;i<320;i++){
    const speed=car.speed
    if(i===200)players.pop()
    moveActor(car,dt,players,[car],()=>{},()=>false,false)
    if(i<200)assert.ok(car.z<=7.05)
    if(i===199)assert.equal(car.speed,0)
    assert.ok(speed-car.speed<4.81*dt)
    assert.ok(car.speed-speed<2.41*dt)
  }
  assert.ok(car.z>10)
})

test('El tráfico sobre el puente no frena por un peatón del paso inferior',()=>{
  const {beginLeg,moveActor}=bundle.exports
  const edge={fx:0,fz:1}
  const car={id:5,car:true,x:0,z:0,speed:5,cruise:5,edge,next:edge,
    goalX:0,goalZ:45,yaw:0,reaction:0,run:0,fear:0}
  beginLeg(car)
  const players=[{x:0,z:7,tunnel:true}]
  for(let i=0;i<128;i++)moveActor(car,dt,players,[car],()=>{},()=>false,false)
  assert.ok(car.z>15)
})

test('El tráfico transmite las averías y la explosión sin alargar los paquetes y repone el coche',()=>{
 const c=createCrowd(),view=online({scene:new Scene(),ground})
 const car=c.actors.find(a=>a.car),actor=view.agents[car.id],{x,z}=car
 const sync=()=>{
  const frame=c.snapshot()
  assert.equal(frame.length,c.actors.length*3)
  view.sync(frame)
  view.update(dt,car)
  assert.equal(actor.integrity,car.integrity)
  assert.equal(actor.destroyed,car.destroyed)
 }
 sync()
 assert.ok(!damageCar(car,900))
 sync()
 assert.ok(damageCar(car,900))
 assert.ok(!damageCar(car,900))
 c.panic(x,z)
 c.step(10,[{x,z}])
 sync()
 assert.equal(actor.motion.driver,null)
 assert.equal(car.speed,0)
 assert.ok(car.x===x&&car.z===z)
 c.step(3,[{x,z}])
 sync()
 assert.equal(car.integrity,100)
 assert.ok(Math.hypot(car.x-x,car.z-z)>20)
 assert.notEqual(actor.motion.driver,null)
})

test('En la Fragua el coche aparece alineado con el carril si el giro mete la trasera en la fachada',()=>{
  const a={car:true,x:160.953,z:-788.232,goalX:160.63,goalZ:-789.213}
  const e={fx:.05413,fz:-.99853}
  const target=Math.atan2(a.goalX-a.x,a.goalZ-a.z)
  const yaw=bundle.exports.spawnHeading(a,e,blocked)
  assert.ok(blocked(a.x-1.23*Math.sin(target),a.z-1.23*Math.cos(target),.86))
  assert.equal(yaw,Math.atan2(e.fx,e.fz))
  for(const d of [-1.23,1.23])assert.ok(!blocked(a.x+d*Math.sin(yaw),a.z+d*Math.cos(yaw),.86))
  assert.equal(bundle.exports.spawnHeading(a,e,()=>false),target)
})

test('Los vehículos giran y aceleran progresivamente y comprueban ambos ejes',()=>{
  const c=createCrowd(),cars=c.actors.filter(a=>a.car)
  let turned=false,braked=false
  for(let i=0;i<480;i++){
    if(i===240)c.panic(-31,-888)
    const before=cars.map(({x,z,yaw,speed})=>({x,z,yaw,speed}))
    c.step(dt,[spawn])
    const frame=c.snapshot()
    assert.equal(frame.length,3*c.actors.length)
    for(const [j,a] of cars.entries()){
      const b=before[j],sample=readMotion(frame,a.id)
      assert.ok(Math.hypot(sample.x-a.x,sample.z-a.z)<.015)
      assert.ok(!blocked(a.x,a.z,.93))
      for(const d of [-1.23,1.23]){
        assert.ok(!blocked(a.x+d*Math.sin(a.yaw),a.z+d*Math.cos(a.yaw),.86))
      }
      if(Math.hypot(b.x-a.x,b.z-a.z)>2)continue // off-camera relocation
      const delta=a.yaw-b.yaw
      const turn=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))/dt
      assert.ok(turn<1.421)
      assert.ok(a.speed-b.speed<=3.901*dt)
      if(turn>.3)turned=true
      if(b.speed-a.speed>dt)braked=true
    }
  }
  assert.ok(turned&&braked)
})

test('El cliente interpola sin sobrepasar el último paquete y descarta datos incompletos',()=>{
  const c=createCrowd(),view=online({scene:new Scene(),ground})
  const car=view.agents.find(a=>a.car)
  view.sync(c.snapshot())
  view.update(dt,spawn)
  const {x,z}=car
  c.step(.1,[spawn])
  const frame=c.snapshot(),goal=readMotion(frame,car.id)
  view.sync(frame)
  view.sync(frame.slice(3))
  view.update(dt,spawn)
  const moved=Math.hypot(car.x-x,car.z-z)
  assert.ok(moved>0&&moved<Math.hypot(goal.x-x,goal.z-z))
  for(let i=0;i<40;i++)view.update(dt,spawn)
  assert.equal(car.x,goal.x)
  assert.equal(car.z,goal.z)
  assert.ok(car.motion.speed<.01&&car.motion.brake>.95)
  assert.ok(c.kill(0))
  assert.ok(!c.kill(car.id))
  c.step(1,[spawn])
  view.sync(c.snapshot())
  view.update(.2,spawn)
  assert.equal(view.agents[0].fall,1)
  view.reset()
  assert.ok(view.agents.every(a=>!a.group.visible&&!a.shadow.visible))
})

test('El tráfico próximo conserva las miras, el entorno de la cámara de muerte y los vehículos audibles',()=>{
  const c=createCrowd(),frame=c.snapshot(),p={...spawn,connected:true,weapons:[null,null]}
  for(const a of c.actors){
    frame[a.id*3]=Math.round(p.x*50)
    frame[a.id*3+1]=Math.round((p.z-1000)*50)
  }
  const [car,nearCar]=c.actors.filter(a=>a.car).map(a=>a.id)
  for(const [id,d] of [[0,102],[1,150],[2,232],[3,443],[4,700],[car,142],[nearCar,57]]){
    frame[id*3+1]=Math.round((p.z-d)*50)
  }
  // El alcance se conserva también al cambiar al arma de reserva.
  for(const [gun,walkers] of [[null,[0]],['rifle',[0,1]],['marksman',[0,1,2]],['sniper',[0,1,2,3]]]){
    p.weapons[1]=gun&&{id:gun}
    const packet=nearbyCrowd(frame,p)
    assert.deepEqual(packet.ids,[...walkers,car,nearCar])
    assert.ok(JSON.stringify(packet).length<JSON.stringify(frame).length)
    packet.ids.forEach((id,i)=>assert.deepEqual(readMotion(packet.near,i),readMotion(frame,id)))
  }
  p.weapons[1]=null
  const killer={...p,z:p.z-430,weapons:[{id:'sniper'}]}
  assert.ok(nearbyCrowd(frame,p,[p,killer]).ids.includes(4))
  killer.connected=false
  assert.ok(!nearbyCrowd(frame,p,[p,killer]).ids.includes(4))
  assert.equal(nearbyCrowd(frame.map(()=>0),{x:0,z:0,weapons:[]}).length,frame.length)
})

test('Una trama dispersa es autónoma, oculta sin dejar obstáculos y permite ver el tráfico de nuevo',()=>{
  const c=createCrowd(),view=online({scene:new Scene(),ground})
  const full=c.snapshot(),p={...spawn,weapons:[null,null]}
  const packet=nearbyCrowd(full,p)
  const car=view.agents.find(a=>a.car)
  view.sync(full)
  view.sync(packet)
  view.update(dt,p)
  assert.ok(car.group.visible&&car.shadow.visible)
  for(const a of view.agents){
    if(packet.ids.includes(a.id))assert.deepEqual(a.target,readMotion(full,a.id))
    else assert.equal(a.target,null)
  }
  for(const ids of [[1,1],[3,1],[-1],[.5],[view.agents.length]]){
    view.sync({ids,near:full.slice(0,ids.length*3)})
  }
  view.sync({ids:[1],near:[0,0]})
  assert.ok(car.target)
  view.sync({ids:[],near:[]})
  view.update(dt,p)
  assert.ok(view.agents.every(a=>a.x===Infinity&&a.z===Infinity&&!a.target&&!a.group.visible&&!a.shadow.visible))
  const i=car.id*3
  const previous=full.slice(i,i+3)
  previous[0]+=200
  view.sync({ids:[car.id],near:previous})
  view.update(dt,p)
  assert.equal(car.x,previous[0]/50)
  assert.ok(car.group.visible)
  // La repetición puede saltar a otra zona y alternar ambos formatos.
  view.sync(full)
  view.update(.2,p)
  assert.equal(car.x,full[i]/50)
  assert.ok(view.agents.every(a=>Number.isFinite(a.x+a.z)))
})

test('La caída de cada peatón conserva zona, dirección y fuerza sin alargar la trama ni girar sus pies',()=>{
  const c=createCrowd(),view=online({scene:new Scene(),ground})
  const hits=['head','torso','legs','feet'].map((zone,i)=>({
    zone,angle:2.2*i-.41,side:[-1,-.28,0,1][i],power:[1,.8,.56,.14][i]
  }))
  const facing=c.actors.map(a=>a.yaw)
  view.sync(c.snapshot())
  for(const [id,hit] of hits.entries()){
    assert.ok(c.kill(id,hit))
    assert.ok(!c.kill(id))
  }
  c.step(fallSeconds/2,[spawn])
  const frame=c.snapshot()
  assert.equal(frame.length,c.actors.length*3)
  view.sync(frame)
  view.update(.2,spawn)
  for(const [id,hit] of hits.entries()){
    const a=view.agents[id],replica=a.fallHit
    assert.equal(c.actors[id].yaw,facing[id])
    assert.equal(replica.zone,hit.zone)
    assert.ok(Math.cos(replica.angle-hit.angle)>.9996)
    assert.ok(Math.abs(replica.side-hit.side)<=1/6)
    assert.ok(Math.abs(replica.power-hit.power)<=1/14)
    assert.ok(Math.abs(a.fall-.5)<.02)
    assert.equal(a.speed,0)
    assert.equal(a.integrity,100)
    assert.equal(a.destroyed,false)
    assert.ok(a.shadow.position.toArray().every(Number.isFinite))
  }
  c.actors[0].revive=.01
  c.step(.1,[])
  view.sync(c.snapshot())
  view.update(.2,spawn)
  assert.equal(view.agents[0].fall,0)
  assert.equal(view.agents[0].fallHit,null)
  view.reset()
  assert.ok(view.agents.every(a=>a.fallHit===null))
})

test('En individual el impacto se desvía ante un muro, conserva su rumbo en el suelo y se limpia al reiniciar',()=>{
  let wall=Infinity
  const view=solo({scene:new Scene(),ground,roads,blocked:(x,z,r)=>x+r>wall||blocked(x,z,r),spawn})
  const walker=view.agents[0],initial=walker.yaw
  wall=walker.x+.65
  const hit={zone:'legs',angle:Math.PI/2,side:1,power:.65}
  assert.ok(view.kill(walker,hit))
  assert.ok(Math.sin(walker.fallHit.angle)<.5)
  wall=Infinity
  view.update(fallSeconds/2,spawn)
  assert.ok(Math.abs(walker.fall-.5)<.01)
  assert.equal(walker.yaw,initial)
  view.update(fallSeconds/2,spawn)
  const settled=walker.shadow.position.clone()
  view.update(.2,spawn)
  assert.equal(walker.fall,1)
  assert.ok(walker.shadow.position.equals(settled))
  view.reset()
  assert.equal(walker.fallHit,null)
})

test('La mira permite ver un peatón lejano sin animar a los que están detrás de la cámara',()=>{
  const c=createCrowd(),view=online({scene:new Scene(),ground})
  const frame=c.snapshot(),walker=view.agents.find(a=>!a.car)
  const {x,z}=readMotion(frame,walker.id)
  view.sync(frame)
  const camera={x,z:z+200,yaw:0,weapon:'pistol',zoom:1.4}
  view.update(dt,camera)
  assert.equal(walker.group.visible,false)
  camera.weapon='sniper';camera.zoom=5
  view.update(dt,camera)
  assert.equal(walker.group.visible,true)
  camera.yaw=Math.PI
  view.update(dt,camera)
  assert.equal(walker.group.visible,false)
})

test('El modo individual aplica el desnivel del suelo y conserva las reacciones de los peatones',()=>{
  const slope=(x,z)=>.075*x-.035*z
  const view=solo({scene:new Scene(),ground:slope,roads,blocked,spawn})
  const car=view.agents.find(a=>a.car),walker=view.agents[0]
  view.panic(spawn.x,spawn.z)
  for(let i=0;i<30;i++)view.update(dt,spawn)
  assert.ok(walker.run>.9)
  assert.ok(Math.abs(car.group.position.y-slope(car.x,car.z)+.023)<.00001)
  assert.ok(Math.hypot(car.group.rotation.x,car.group.rotation.z)>.05)
  for(const a of [walker,car]){
    assert.equal(a.group.userData.motion,a.motion)
    assert.ok(Object.values(a.motion).every(Number.isFinite))
    assert.equal(a.motion.dt,dt)
    assert.ok(Math.abs(a.motion.distance-Math.hypot(spawn.x-a.x,spawn.z-a.z))<.00001)
  }
  assert.ok(view.kill(walker))
  assert.ok(!view.kill(car))
  view.update(1,spawn)
  assert.equal(walker.fall,1)
  view.reset()
  assert.equal(walker.fall,0)
})

test('Un fotograma largo conserva los pasos del tráfico y anima cada modelo una sola vez',()=>{
  const view=solo({scene:new Scene(),ground,roads,blocked,spawn})
  const walker=view.agents[0],x=walker.x,z=walker.z
  const updates=[]
  walker.group.userData.pose=(_phase,_run,_fall,motion)=>updates.push(motion.dt)
  view.update(dt,spawn,null)
  assert.ok(Math.hypot(walker.x-x,walker.z-z)>0)
  assert.deepEqual(updates,[])
  view.update(dt,spawn,2*dt)
  assert.deepEqual(updates,[2*dt])
  assert.equal(walker.group.position.x,walker.x)
  assert.equal(walker.group.position.z,walker.z)
})
