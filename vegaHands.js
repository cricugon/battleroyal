import * as T from 'three'
import {machineParts} from './machineParts.js'
import {closedHand,guardSleeve} from './firstPersonGloves.js'
import {finish} from './finish.js'
import {cellSize} from './shared/vega.js'

// Las dos vistas comparten geometría. En milímetros, el eje del mango es +Y,
// la palma está en el origen y la azada y la regadera apuntan a -Z.
const models=new Map()
const steel=0x8496a1,edge=0xd4e1e3,brass=0xe6ac51,wood=0xb46a32,leather=0x583119
const green=0x258468,rim=0x95c6aa
const rose=new T.Vector3(0,78,-512)

function buildModel(action){
 const {part,rod,box,join}=machineParts()
 function ring(y,r,h,color){
  part(new T.CylinderGeometry(r,r,h,16),color,0,y,0)
 }
 function plate(shape,color,y,z,depth,tilt=0){
  const g=new T.ExtrudeGeometry(shape,{depth,bevelThickness:1,bevelSize:1,bevelSegments:1,curveSegments:12})
  part(g.translate(0,0,-depth/2).rotateX(tilt),color,0,y,z)
 }
 if(action==='till'||action==='dig'||action==='harvest'){
  const hoe=action==='till',sickle=action==='harvest'
  const end=sickle?103:hoe?650:576
  ring((end-70)/2,15,end+70,wood)
  ring(-5,16,112,leather)
  for(let i=-5;i<=5;i++)ring(i*10,16.5,2,0x855634)
  ring(-62,17,7,brass)
  ring(53,17,7,brass)
  ring(end-14,18,45,steel)
  ring(end-36,19,6,brass)
  rod(edge,-19,end-15,0,19,end-15,0,5)
  if(hoe){
   ring(end,26,38,0x46525b)
   const face=new T.Shape()
   face.moveTo(-20,0).lineTo(20,0).quadraticCurveTo(23,65,68,99)
    .lineTo(77,177).quadraticCurveTo(0,186,-77,177).lineTo(-68,99).quadraticCurveTo(-23,65,-20,0)
   plate(face,steel,end,0,8,-1.47)
   rod(0x46525b,0,end+6,0,0,end+15,-97,9)
   box(edge,0,end+19,-181,155,6,15,2)
  }else if(sickle){
   const blade=new T.Shape()
   blade.moveTo(-11,0).bezierCurveTo(-5,94,58,287,-235,284)
    .bezierCurveTo(-56,337,112,257,17,0).closePath()
   plate(blade,steel,end,0,5)
   const bevel=new T.Shape()
   bevel.moveTo(-11,0).bezierCurveTo(-5,94,58,287,-235,284)
    .bezierCurveTo(32,313,39,170,0,0).closePath()
   plate(bevel,edge,end,0,6)
  }else{
   const face=new T.Shape()
   face.moveTo(-90,0).lineTo(90,0).lineTo(87,141)
    .quadraticCurveTo(83,190,0,242).quadraticCurveTo(-83,190,-87,141).closePath()
   plate(face,steel,end,-7,7,-.12)
   for(const side of [-1,1]){
    rod(edge,side*90,end,0,side*87,end+140,-15,5)
    rod(edge,side*86,end+147,-25,side*66,end+187,-29,5)
    rod(edge,side*66,end+187,-29,0,end+240,-36,5)
    box(0x445462,side*53,end,0,74,14,24,3)
   }
   rod(0x495767,0,end,0,0,end+166,-26,13,12)
  }
 }else if(action==='water'){
  // Regadera de chapa con asa trasera, arco de transporte y alcachofa de latón.
  part(new T.CylinderGeometry(97,107,196,24),green,0,-31,-183)
  for(const [y,r] of [[-126,109],[-95,107],[35,101],[66,100]])
   part(new T.CylinderGeometry(r,r,6,24),rim,0,y,-183)
  part(new T.CylinderGeometry(90,90,3,24),0x143933,0,68,-183)
  rod(green,0,-63,0,0,63,0,13)
  for(const s of [-1,1]){
   rod(green,0,62*s,0,0,52*s,-102,11)
   rod(green,0,47,-183+94*s,0,124,-183+59*s,8)
  }
  rod(wood,0,124,-244,0,124,-122,13,14)
  rod(green,0,-91,-228,0,74,-503,17,16)
  rod(rim,0,47,-255,0,0,-371,6)
  part(new T.CylinderGeometry(36,16,35,18).rotateX(-1.04),brass,0,69,-497)
  rod(edge,0,76,-509,0,79,-514,36,18)
 }else if(action==='sow'){
  const profile=[[0,-159],[47,-159],[65,-147],[70,-92],[63,-63],[16,-26],[12,26],[43,55],[49,67],[0,67]]
  part(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16),0xd6ac6c,0,0,0)
  ring(-111,70,26,0x984f2b)
  ring(31,20,7,leather)
  ring(65,49,6,0xf3da9f)
  ring(68,44,2,0x6a4621)
  for(let i=0;i<20;i++){
   const r=34*Math.sqrt(i/20)
   part(new T.SphereGeometry(7,6,4).scale(1,.7,.74),i%2?0xf9daa1:0xe9a64a,
    r*Math.cos(i*2.4),70,r*Math.sin(i*2.4))
  }
 }else return null
 const mesh=new T.Mesh(join(),finish(action==='sow'?'cloth':'polymer'))
 mesh.name='vega-'+action
 return mesh
}

function toolMesh(action){
 if(action==='fill')action='dig'
 if(!models.has(action))models.set(action,buildModel(action))
 return models.get(action)?.clone()
}

// Para la mano del avatar remoto. Su esqueleto trabaja en metros.
export function createVegaTool(action){
 const root=new T.Group(),mesh=toolMesh(action)
 if(mesh){
  mesh.scale.setScalar(.001)
  root.add(mesh)
 }
 return root
}

function rig(camera){
 const root=new T.Group(),grip=new T.Group(),elbow=new T.Vector3(),back=new T.Vector3(0,0,1)
 const right=closedHand(true),left=right.clone(),rightArm=guardSleeve(),leftArm=rightArm.clone()
 left.scale.x=leftArm.scale.x=-1
 root.name='vega-hands'
 root.scale.setScalar(.0007)
 root.add(grip,right,left,rightArm,leftArm)
 camera.add(root)
 function arm(hand,side,span){
  const sleeve=side<0?leftArm:rightArm
  sleeve.position.copy(hand.position)
  elbow.set(side*246*span,-320,-65).sub(hand.position)
  sleeve.scale.z=Math.max(.78,elbow.length()/440)
  sleeve.quaternion.setFromUnitVectors(back,elbow.normalize())
  sleeve.rotateZ(hand.rotation.z*.56)
 }

 // Origen en la mano y destino en el suelo de la casilla confirmada.
 // Pasar la vertical del mundo a la cámara mantiene la caída al mirar abajo.
 const point=new T.Vector3(),end=new T.Vector3(),up=new T.Vector3(),matrix=new T.Matrix4()
 const inverse=new T.Quaternion()
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial(),54)
 drops.frustumCulled=false
 drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(drops)
 function scatter(water,phase,plot,index){
  drops.visible=true
  if(water)point.copy(rose).applyQuaternion(grip.quaternion).add(grip.position)
  else point.set(-20,-28,-65).applyQuaternion(right.quaternion).add(right.position)
  inverse.copy(camera.quaternion).invert()
  end.set(plot.x+(index%plot.cols+.5)*cellSize,.06,plot.z+(Math.floor(index/plot.cols)+.5)*cellSize)
   .sub(camera.position).applyQuaternion(inverse).divideScalar(root.scale.x)
  up.set(0,1,0).applyQuaternion(inverse)
  drops.material.color.setHex(water?0x9fe5ff:0xffca60)
  drops.count=0
  const count=water?54:14
  for(let i=0;i<count;i++){
   const age=water?((phase-.28)*4-i/count):((phase-.4)*4-i/count*.55)
   if(age<0||(!water&&age>1))continue
   const u=age%1
   if(water&&phase-u/4>.69)continue
   const spread=(water?20:8)+u*240,r=(water?4.5:7)*(1+2.6*u)
   const arc=(water?670:490)*u*(1-u)
   matrix.makeScale(r,water?r*1.7:r*.68,r)
   matrix.setPosition(point.x*(1-u)+end.x*u+spread*Math.sin(i*33.1),
    point.y*(1-u)+end.y*u+arc*up.y,
    point.z*(1-u)+end.z*u+arc*up.z+spread*Math.cos(i*1.6)*.52)
   drops.setMatrixAt(drops.count++,matrix)
  }
  drops.instanceMatrix.needsUpdate=true
 }

 let last,tool
 function pose(action,phase,t,plot,index){
  root.visible=!!action
  if(!action)return
  if(action!==last){
   if(tool)grip.remove(tool)
   tool=toolMesh(action)
   if(tool)grip.add(tool)
   last=action
  }
  const span=Math.min(1,camera.aspect*.87)
  const ease=(a,b)=>T.MathUtils.smoothstep(phase,a,b)
  const wind=ease(0,.27)-ease(.27,.53),hit=ease(.28,.55)-ease(.6,.99)
  const follow=ease(.55,.74)-ease(.74,1),reach=ease(.03,.44)-ease(.68,.99)
  const bob=2*Math.sin(t*2.65)*(1-hit)
  const long=action==='till'||action==='dig'||action==='fill'
  drops.visible=false
  left.visible=leftArm.visible=long||action==='sow'
  if(long){
   const hoe=action==='till',fill=action==='fill'
   grip.position.set(span*(198+wind*39-102*hit-42*follow),-192+bob+wind*32-12*hit+34*follow,-434+40*wind-144*hit)
   const swing=hoe?-1.02+.32*wind-.01*hit:-.73+.1*wind-.54*hit
   grip.rotation.set(swing+.1*follow,span*(-.075+.215*hit),-.06+.09*hit+(fill?-.24:.36)*follow,'YXZ')
   grip.rotateY((hoe?-.46:.24)*(1-hit)+(fill?-.9*follow:0))
   left.position.set(0,257,0).applyQuaternion(grip.quaternion).add(grip.position)
   left.quaternion.copy(grip.quaternion)
   left.rotateY(-1.95)
   left.translateZ(57)
  }else if(action==='harvest'){
   grip.position.set(span*(183+32*wind-169*hit-92*follow),-167+bob+17*wind+28*hit,-411+23*wind-210*hit)
   grip.rotation.set(-.77+.22*wind-.47*hit,span*(-.11-.33*wind+.16*follow),-.14+.58*hit+.42*follow,'YXZ')
  }else if(action==='water'){
   const pour=ease(.08,.38)-ease(.67,.96)
   grip.position.set(span*(232-51*pour),-155+bob+181*pour,-440-104*pour)
   grip.rotation.set(-.08-.44*pour,.31*span+.19+.12*pour*Math.sin(phase*12),.04,'YXZ')
   if(phase>.28&&phase<.94)scatter(true,phase,plot,index)
  }else if(action==='sow'){
   grip.position.set((-165+39*wind)*span,-113+bob+9*wind,-470)
   grip.rotation.set(-.2,-.37,-.17*wind,'YXZ')
   left.position.copy(grip.position)
   left.quaternion.copy(grip.quaternion)
   left.translateZ(57)
   right.position.set((169-252*wind-122*hit)*span,-151+bob+127*wind+57*hit,-329-33*wind-224*hit)
   right.rotation.set(.15+.3*wind,.48+.68*wind,-.27-1.17*hit,'YXZ')
   if(phase>.4&&phase<.8)scatter(false,phase,plot,index)
  }else{
   const lift=action==='open'?hit-wind*.45:action==='close'?wind-hit*.66:0
   grip.position.set((157-132*reach)*span,-164+bob+80*reach+82*lift,-402-212*reach)
   grip.rotation.set(.16-.27*reach,.34,-.16-.93*reach+.52*lift,'YXZ')
  }
  if(action!=='sow'){
   right.position.copy(grip.position)
   right.quaternion.copy(grip.quaternion)
   right.translateZ(57)
  }
  arm(right,1,span)
  if(left.visible)arm(left,-1,span)
 }
 return pose
}

export function createVegaHands(camera){
 let pose
 return (action,phase=0,t=0,plot,index)=>{
  if(!pose&&action)pose=rig(camera)
  pose?.(action,phase,t,plot,index)
 }
}
