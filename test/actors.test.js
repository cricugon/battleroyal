import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {Group,Vector3} from 'three'
import {fileURLToPath} from 'node:url'

// Exercise the real GLBs without a DOM. Three.js decodes the geometry,
// animation and skeleton. Only bitmap decoding is supplied by the test.
const {outputFiles}=buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {actorsReady,makePerson,makeCar} from './models.js'
    export {createMonteroModel} from './monteroModel.js'
    export {makePedalo,seatPedaller,pilot,remotePedaller,removePedalo} from './fishingModels.js'
    export {poseFall} from './fallPose.js'
    export {poseSmokingAvatar} from './smokingView.js'
    export {policeReaction,pulse,stand,talk} from './fiestaMotion.js'
    export {transfer} from './hunterGrip.js'
    export {fallDirection} from './shared/fall.js'
  `},
  bundle:true,platform:'node',format:'cjs',loader:{'.glb':'dataurl'},write:false
})
const init=new Function('module','self','globalThis','createImageBitmap','ProgressEvent',outputFiles[0].text)
async function load(profile){
  const module={exports:{}}
  init(module,globalThis,{location:{search:'?graficos='+profile}},async blob=>{
    assert.equal(blob.type,'image/webp')
    return {width:1,height:1}
  },class {})
  await module.exports.actorsReady()
  return module.exports
}
for(const profile of ['economico','alta']){
 test('Modelos y animación de marcha, carrera, reposo y caída en '+profile, async()=>{
  const {makePerson,makeCar,poseFall}=await load(profile)
  for(let i=0;i<12;i++){
   const a=makePerson(i),b=makePerson(i)
   const {joints,pose}=a.userData,mesh=a.children[0]
   assert.equal(mesh.geometry,b.children[0].geometry)
   assert.notEqual(joints.Pelvis,b.userData.joints.Pelvis)
   assert.equal(mesh.geometry.index.count<12000,profile==='economico')
   const foot=joints.R_Foot.position.clone()
   let min=Infinity,max=-Infinity
   for(let j=0;j<=60;j++){
    const speed=j<30?1.35:j<45?4:0
    a.position.z+=speed/20
    if(j<=50)pose(0,Number(speed>3),0,{time:j/20,dt:.05,speed})
    else poseFall(a,(j-50)/10,{zone:['head','torso','legs','feet'][i%4],angle:i*Math.PI/6,side:i%2?1:-1},
      {x:0,y:0,z:a.position.z,yaw:0,ground:()=>0})
    a.updateMatrixWorld(true)
    if(j<30){
     const reach=joints.R_Foot.getWorldPosition(foot).z-a.position.z
     min=Math.min(min,reach);max=Math.max(max,reach)
    }
    for(const bone of mesh.skeleton.bones)assert.ok(bone.matrixWorld.elements.every(Number.isFinite))
   }
   assert.ok(max-min>.39)
   for(const name of ['Head','Pelvis','L_Hand','R_Hand','L_Foot','R_Foot']){
    const height=joints[name].getWorldPosition(foot).y
    assert.ok(height>0&&height<.41,`${i} ${name} ${height}`)
   }
   pose(0,0,0,{time:4,speed:0})
   const standing=b.userData.joints.Head.getWorldPosition(foot).y
   assert.ok(Math.abs(joints.Head.getWorldPosition(foot).y-standing)<.02)
   assert.equal(mesh.boundingSphere.center.y,.92)
   const car=makeCar(i)
   for(const distance of [50,4,36]){
    car.userData.pose(.81,0,0,{distance,steer:.22,accel:-1.3,brake:.7,time:1,roll:.02,speed:2.4})
    car.updateMatrixWorld(true)
    car.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
   }
  }
 })
}

test('Arquillo · ambos tripulantes mantienen los pies en los pedales al avanzar, parar y retroceder',async()=>{
 const {makePerson,makePedalo,seatPedaller,pilot}=await load('alta')
 const boat=makePedalo(1),axle=boat.getObjectByName('Arquillo · bielas')
 const left=boat.getObjectByName('Arquillo · pedales 1')
 const investor=makePerson(4)
 investor.scale.set(.9,1,.93)
 const riders=[[makePerson(3),pilot.x],[investor,-pilot.x]]
 let t=0
 for(const moving of [true,false,-1]){
  for(let i=0;i<96;i++){
   const before=left.position.clone().sub(axle.position)
   t+=1/60
   boat.rotation.y=.72*t
   boat.userData.pedal(t,moving)
   const after=left.position.clone().sub(axle.position)
   // +X lleva el punto más alto hacia la proa (+Z).
   if(moving)assert.ok(before.cross(after).x*moving>0)
   else assert.deepEqual(after,before)
   const pin=new Vector3(0,0,.106).applyQuaternion(axle.quaternion).add(axle.position)
   assert.ok(left.position.distanceTo(pin)<1e-6)
   for(const [actor,x] of riders){
    const b=seatPedaller(boat,actor,t,moving,x)
    for(const side of [-1,1]){
     const pedal=boat.getObjectByName('Arquillo · pedales '+side)
     const toe=pedal.worldToLocal(b[side>0?'L_Toe0':'R_Toe0'].getWorldPosition(new Vector3()))
     assert.ok(Math.abs(toe.x-x-side*.12)<.02&&Math.abs(toe.z)<.05)
     assert.ok(Math.abs(toe.y-.0145)<.006)
    }
   }
  }
 }
})

test('Arquillo · los dos avatares comparten un casco y cada uno recoge su propio sedal',async()=>{
 const {makePerson,remotePedaller,removePedalo,pilot}=await load('economico')
 function rider(passenger){
  const body=makePerson(passenger?4:3),group=new Group()
  group.add(body)
  return {body,group,yaw:.71,target:{pedal:{dock:2,passenger,moving:false,casting:true}}}
 }
 const a=rider(false),b=rider(true)
 a.group.position.set(-4000,0,-4000)
 remotePedaller(a,1,7)
 remotePedaller(b,1,7,a.pedalo)
 assert.ok(a.group.getObjectByName('Hidropedal del Arquillo'))
 assert.ok(!b.group.getObjectByName('Hidropedal del Arquillo'))
 const first=a.pedalo.userData.tackle,second=b.pedalo.userData.tackle
 assert.ok(first.visible&&second.visible)
 assert.ok(first.userData.float.position.x<0&&second.userData.float.position.x>0)
 a.target.pedal.casting=false
 remotePedaller(a,2,7)
 assert.ok(!first.visible&&second.visible)
 // A bordo, el giro se aplica a la raíz del plano local en vez de al casco.
 for(const angle of [0,.45,-2.61]){
  a.group.rotation.y=angle
  remotePedaller(b,2,0,a.pedalo)
  const seat=a.pedalo.worldToLocal(b.body.getWorldPosition(new Vector3()))
  assert.ok(seat.distanceTo(new Vector3(-pilot.x,pilot.y,pilot.z))<1e-6)
 }
 removePedalo(a.pedalo)
 b.target.pedal.passenger=false
 remotePedaller(b,3,7)
 assert.ok(b.group.getObjectByName('Hidropedal del Arquillo'))
 assert.ok(b.pedalo.userData.tackle.userData.float.position.x<0)
 removePedalo(b.pedalo)
})

test('Montero · el copiloto conserva asiento, puntería y retroceso al cambiar de conductor',async()=>{
 const {makePerson,createMonteroModel}=await load('economico')
 const car=createMonteroModel(),glass=car.userData.passengerDoor.getObjectByName('Luna')
 car.rotation.set(.16,2.4,-.08,'YXZ')
 const rider={id:3},state={driver:1,copilot:rider.id,rider,driverModel:id=>makePerson(id),dt:.016}
 const pose=()=>{
  car.userData.pose(0,0,0,state)
  return car.getObjectByName('Copiloto')
 }
 const actor=pose()
 assert.equal(glass.visible,false)
 const head=actor.userData.joints.Head
 const local=car.worldToLocal(head.getWorldPosition(car.position.clone()))
 assert.ok(local.x<-.75&&local.y>1.3&&local.y<1.6&&Math.abs(local.z)<.25)
 for(const [driver,weapon,turn,pitch] of [[1,'rifle',0,0],[null,'pistol',1.33,.65],[4,'sniper',-1.33,-.65]]){
  state.driver=driver
  const yaw=car.rotation.y+Math.PI/2+turn
  Object.assign(rider,{weapon,yaw,pitch})
  assert.equal(pose(),actor)
  const gun=actor.getObjectByName('Equipo '+weapon)
  const expected=car.position.clone().set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
  assert.ok(gun.getWorldDirection(car.position.clone()).negate().angleTo(expected)<.001)
 }
 const grip=actor.getObjectByName('Equipo sniper').parent,rest=grip.quaternion.clone()
 car.userData.shot(rider.id)
 pose()
 assert.ok(grip.quaternion.angleTo(rest)>.05)
 state.rider=null // En primera persona la ventanilla sigue bajada.
 assert.equal(pose(),undefined)
 assert.equal(glass.visible,false)
 state.copilot=null
 pose()
 assert.equal(glass.visible,true)
 car.userData.dispose()
})

test('El observador ve la calada en la boca de ambos avatares al caminar o agacharse',async()=>{
 const {makePerson,poseSmokingAvatar}=await load('economico')
 for(const id of [3,4]){
  const body=makePerson(id)
  const {Spine2:chest,Head:head,R_UpperArm:armR,R_Forearm:foreR,L_UpperArm:armL,L_Forearm:foreL}=body.userData.joints
  const a={body,chest,armR,foreR,armL,foreL,target:{smoke:{kind:'cigar',started:10000}}}
  const mouth=head.position.clone()
  for(const posture of [0,1,2]){
   a.posture=posture
   body.userData.pose(0,0,0,{player:true,posture,time:3.2,speed:2,meters:.1})
   assert.equal(poseSmokingAvatar(a,13200,3),true)
   const cigar=body.getObjectByName('cigar')
   head.worldToLocal(cigar.getWorldPosition(mouth))
   assert.ok(Math.abs(mouth.x)<.001&&mouth.y>0&&mouth.y<.04&&mouth.z>.1&&mouth.z<.14)
   assert.equal(poseSmokingAvatar(a,17200,3),false)
   assert.equal(body.getObjectByName('cigar'),undefined)
   assert.equal(foreR.children[0].scale.x,1)
  }
  a.smoking.dispose()
 }
})

test('Venta de caza · el Cazador recibe ciervo y jabalí con ambas manos por debajo y sin saltos de muñeca',async()=>{
 const {makePerson,stand,transfer,pulse}=await load('alta')
 for(const boar of [false,true])for(const size of [.82,1.24]){
  const root=new Group(),piece=new Group(),hunter=makePerson(4),player=makePerson(4)
  hunter.children[0].scale.multiply(new Vector3(.822,1.02,.867))
  player.rotation.y=Math.PI
  player.position.z=.68
  piece.scale.setScalar(.621/size**.46)
  root.add(hunter,player,piece)
  const actors={cast:{root},piece,size,boar},previous={}
  for(let i=0;i<330;i++){
   const t=i/60,b=stand(hunter,t),seller=stand(player,t+.4)
   transfer(actors,seller,b,0,t,pulse(t,1.51,2.37,2.97,3.83),pulse(t,3.66,4.19,4.72,5.37))
   for(const side of ['L_','R_']){
    const hand=b[side+'Hand'].getWorldPosition(new Vector3())
    if(previous[side])assert.ok(previous[side].distanceTo(hand)<.06,'Salto de muñeca en '+t)
    previous[side]=hand
    if(t<1.14)continue
    const point=name=>b.Spine2.worldToLocal(b[side+name].getWorldPosition(new Vector3()))
    assert.ok(point('Forearm').y<point('UpperArm').y-.1,'Codo elevado en '+t)
    const wrist=point('Hand')
    assert.ok(wrist.z>.2&&wrist.x*(side==='L_'?1:-1)>.05,'Mano cruzada en '+t)
    if(t>=1.86)assert.ok(piece.worldToLocal(hand.clone()).x>.2*size,'Muñeca dentro de la pieza en '+t)
   }
  }
 }
})

test('Feria · los guardias levantan los codos hacia delante y mantienen las manos en la cabeza al girarse',async()=>{
 const {makePerson,stand,talk,policeReaction}=await load('alta')
 for(const red of [false,true]){
  const actor=makePerson(4),previous={}
  const from=red?7:3.8,until=red?11.4:7
  for(let i=0;i<=(until-from)*60;i++){
   const t=from+i/60
   const b=stand(actor,t)
   talk(b,t,1,{smile:0})
   if(red)b.Head.rotateY(-.39*Math.min(1,(t-7)/1.7))
   const left=b.L_UpperArm.quaternion.clone()
   policeReaction(b,t,red)
   if(!red)assert.ok(b.L_UpperArm.quaternion.angleTo(left)<.001)
   actor.updateMatrixWorld(true)
   const position=bone=>bone.getWorldPosition(bone.position.clone())
   for(const side of red?['L_','R_']:['R_']){
    const hand=position(b[side+'Hand'])
    if(previous[side])assert.ok(previous[side].distanceTo(hand)<.06,'Salto de muñeca en '+t)
    previous[side]=hand
    if(t<(red?8:4.7)||t>(red?10.3:6.1))continue
    const elbow=b.Spine2.worldToLocal(position(b[side+'Forearm']))
    const shoulder=b.Spine2.worldToLocal(position(b[side+'UpperArm']))
    assert.ok(elbow.z-shoulder.z>.12)
    const wrist=b.Head.worldToLocal(hand.clone())
    assert.ok(wrist.y>.09&&wrist.y<.14)
    if(red)assert.ok(Math.abs(wrist.x)>.1&&wrist.z<.08)
    else assert.ok(wrist.z>.12&&wrist.x<0)
   }
  }
 }
})

test('El impulso distingue cabeza y pierna, respeta el salto y converge aunque se pierdan fotogramas',async()=>{
 const {makePerson,poseFall,fallDirection}=await load('alta')
 const pose={player:true,x:0,y:0,z:0,ground:()=>0,yaw:0}
 const hit={zone:'head',angle:Math.PI/2,power:1,side:.7}
 const high=makePerson(2),low=makePerson(2)
 const hip=a=>a.userData.joints.Pelvis.position
 poseFall(high,.28,hit,pose)
 poseFall(low,.28,{...hit,zone:'legs'},pose)
 assert.ok(hip(high).y>hip(low).y+.15)
 assert.ok(high.userData.joints.Head.rotation.z<-.1)
 for(let i=8;i<=25;i++)poseFall(high,i/25,hit,pose)
 poseFall(low,1,hit,pose)
 assert.ok(hip(high).x>.7)
 for(const [name,bone] of Object.entries(high.userData.joints)){
  const other=low.userData.joints[name]
  assert.ok(bone.position.distanceTo(other.position)<1e-5,name)
  assert.ok(bone.quaternion.angleTo(other.quaternion)<.001,name)
 }
 const wall=(x,z,r)=>x+r>.67
 const angle=fallDirection(0,0,hit.angle,wall)
 assert.ok(Math.abs(Math.cos(angle))>.95)
 const jumping=makePerson(0)
 const before=hip(jumping).y
 const fromRoof={...pose,y:5,jump:5,ground:x=>.15*x}
 poseFall(jumping,0,hit,fromRoof)
 const y=()=>jumping.position.y+hip(jumping).y*jumping.children[0].scale.x
 assert.ok(Math.abs(y()-before)<.02)
 poseFall(jumping,.4,hit,fromRoof)
 assert.ok(Math.abs(jumping.rotation.z)<1e-6)
 const landing=poseFall(jumping,1,hit,fromRoof)
 const worldHip=jumping.userData.joints.Pelvis.getWorldPosition(hip(jumping).clone())
 assert.ok(Math.abs(worldHip.y+5-landing.y-.184)<.01)
 const prone=makePerson(3)
 poseFall(prone,1,hit,{...pose,posture:2})
 assert.ok(hip(prone).y<.25&&hip(prone).z<-.5)
})

test('La cuchillada recoge ambos brazos, dobla el torso y acaba en el suelo sin un gran desplazamiento',async()=>{
 const {makePerson,poseFall}=await load('alta')
 const pose={player:true,x:0,y:0,z:0,ground:()=>0,yaw:0}
 const hit={zone:'torso',angle:Math.PI,power:.48,side:0}
 const cut=makePerson(2),shot=makePerson(2)
 const a=cut.userData.joints,b=shot.userData.joints
 const position=o=>o.getWorldPosition(o.position.clone())
 poseFall(cut,.23,{...hit,knife:true},pose)
 poseFall(shot,.23,hit,pose)
 for(const hand of ['R_Hand','L_Hand']){
  assert.ok(position(a[hand]).distanceTo(position(a.Spine2))<position(b[hand]).distanceTo(position(b.Spine2)))
 }
 assert.ok(a.Neck.rotation.x>b.Neck.rotation.x+.1)
 poseFall(cut,1,{...hit,knife:true},pose)
 poseFall(shot,1,hit,pose)
 assert.ok(Math.abs(a.Pelvis.position.z)<Math.abs(b.Pelvis.position.z))
 for(const bone of [a.Head,a.Pelvis,a.R_Hand,a.L_Hand,a.L_Foot,a.R_Foot]){
  assert.ok(position(bone).y>0&&position(bone).y<.41)
 }
})
