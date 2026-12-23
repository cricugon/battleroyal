import * as T from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {armIK} from './online/avatarArms.js'
import {miniWeapon} from './online/arsenal.js'
import {chestTilt} from './online/lowPose.js'

const {sin,cos,atan2,hypot,PI}=Math
const smooth=T.MathUtils.smoothstep
export const TAKE_COVER=2.35,HIDDEN=3.2

// Solo aparece en la escena. El encuentro no crea un peatón ni un obstáculo
// para los vehículos. La misión decide cuándo dispara y aplica el daño.
export function createJavier(scene){
 let body,carry,flash,trace,shadow
 const materials=[]
 const grip=new T.Vector3(),muzzle=new T.Vector3(),target=new T.Vector3()
 const direction=new T.Vector3(),up=new T.Vector3(0,1,0)

 function create(){
  body=makeAvatar({body:0,skin:2,hair:'javier',hairColor:1,outfit:8})
  body.name='Javier'
  body.scale.set(.98,.94,.98)
  const base=new T.CircleGeometry(.43,20).rotateX(-PI/2)
  const colors=new Float32Array(base.attributes.position.count*4)
  colors[3]=.55
  base.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  shadow=new T.Mesh(base,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  shadow.position.y=.019
  body.add(shadow)

  carry=new T.Group()
  body.userData.joints.Spine2.add(carry)
  const gun=miniWeapon('shotgun')
  gun.rotation.y=PI
  gun.scale.z=.78
  carry.add(gun)
  // Desde la cámara elevada aún se ve por encima del muro bajo.
  // Fundir solo a Javier, sin alterar el pelo ni las armas de los jugadores.
  body.traverse(part=>{
   if(!part.isMesh)return
   if(!part.isSkinnedMesh&&part!==shadow)part.material=part.material.clone()
   part.material.transparent=true
   materials.push(part.material)
  })
  flash=new T.Group()
  flash.position.set(0,.083,.724*gun.scale.z)
  carry.add(flash)
  for(const [color,x,y,z] of [[0xff9a22,.22,.07,.29],[0xffb52c,.07,.23,.26],[0xfffddc,.124,.124,.36]]){
   const spark=new T.Mesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({
    color,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false
   }))
   spark.position.z=z*.55
   spark.scale.set(x,y,z)
   flash.add(spark)
  }
  trace=new T.Mesh(new T.CylinderGeometry(.006,.015,1,5),new T.MeshBasicMaterial({
   color:0xffe491,transparent:true,depthWrite:false,toneMapped:false
  }))
  scene.add(body,trace)
 }

 function animateShot(shotAge){
  flash.visible=trace.visible=shotAge>=0&&shotAge<.12
  if(!flash.visible)return
  const t=shotAge/.12
  flash.scale.setScalar(1-t*t)
  flash.rotation.z=.42+2*t
  flash.getWorldPosition(muzzle)
  direction.subVectors(target,muzzle)
  const distance=direction.length()
  trace.quaternion.setFromUnitVectors(up,direction.normalize())
  trace.position.lerpVectors(muzzle,target,.5+.28*t)
  trace.scale.y=distance*(1-.56*t)
  trace.material.opacity=.85*(1-t)
 }

 function update(site,car,age,shotAge=Infinity){
  if(age<0||age>=HIDDEN)return hide()
  if(!body)create()
  body.visible=true
  // En la esquina del Calvario sale de lado. En Bolea se agacha tras la piedra.
  const cover=1-smooth(age,0,.5)+smooth(age,TAKE_COVER,HIDDEN)
  const opacity=1-smooth(cover,.58,1)
  for(const material of materials)material.opacity=opacity
  const offset=site.hideX||0
  const posture=cover*(offset?.72:1.75)
  const stride=offset*4*cover*(1-cover)*(age<.5?-1:1)
  body.position.set(site.x+offset*cover,site.y+.02,site.z)
  target.set(car.x,car.y+1.66,car.z)
  const dx=target.x-body.position.x,dz=target.z-body.position.z
  body.rotation.y=atan2(dx,dz)
  body.userData.pose(0,0,0,{player:true,time:age,posture,speed:Math.abs(stride),side:-Math.sign(stride)*PI/2})

  const b=body.userData.joints
  const kick=shotAge>=0?Math.exp(-shotAge*13):0
  const pitch=atan2(target.y-body.position.y-1.36,hypot(dx,dz))
  const tilt=chestTilt(posture),aim=.66*pitch
  b.Head.rotateX(-pitch*.48+.09+kick*.08)
  b.Spine2.rotateX(-pitch*.34)
  for(const s of ['L','R'])b[s+'InnerEyebrow'].position.y-=.003
  carry.rotation.set(-tilt-aim-kick*.12+.65*cover,0,0)
  const h=.06+.224*sin(aim),f=.285*cos(aim)-kick*.037
  carry.position.set(-.073,h*cos(tilt)+f*sin(tilt),f*cos(tilt)-h*sin(tilt))
  grip.set(.042,.039,.192).applyQuaternion(carry.quaternion).add(carry.position)
  armIK(b.R_UpperArm,b.R_Forearm,carry.position,-1)
  armIK(b.L_UpperArm,b.L_Forearm,grip,1)
  animateShot(shotAge)
 }

 function hide(){
  if(body)body.visible=trace.visible=false
 }
 function dispose(){
  if(!body)return
  scene.remove(body,trace)
  for(const material of materials){
   if(material!==body.children[0].material&&material!==shadow.material)material.dispose()
  }
  materials.length=0
  body.userData.dispose()
  // El arma comparte geometría con las de los jugadores.
  for(const part of [shadow,trace,...flash.children]){
   part.geometry.dispose()
   part.material.dispose()
  }
  body=carry=flash=trace=shadow=null
 }
 return {update,hide,dispose}
}
