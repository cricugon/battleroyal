import {Group} from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {ground,meshHeight} from './world.js'
import {cabinFurnitureModel} from './cabinInterior.js'
import {pulse,setAt,stand,talk} from './fiestaMotion.js'
import {vendorPoint,marketStalls,marketPoint,furnitureDisplay} from './shared/streetMarket.js'
import {marketLines} from './shared/marketIntro.js'

function display(p){
 // El hormigón sube hacia Mayor. Apoyar las patas en el plano de la losa.
 const level=(u,v)=>{
  const {x,z}=marketPoint(p,u,v)
  return meshHeight(x,z)
 }
 const node=cabinFurnitureModel(p.kind)
 const dx=level(.5,0)-level(-.5,0),dz=level(0,.5)-level(0,-.5)
 node.position.set(p.x,level(0,0)+.009,p.z)
 node.rotation.set(-Math.atan(dz),p.yaw,Math.atan(dx),'YXZ')
 return node
}

function vendor({x,z,yaw,kind}){
 const person=kind==='furniture'?makeAvatar({body:0,skin:2,hair:2,hairColor:5,outfit:'mueblista',glasses:3}):
  kind==='flowers'?makeAvatar({body:1,skin:1,hair:10,hairColor:2,outfit:14}):
  makeAvatar({body:0,skin:3,hair:1,hairColor:1,outfit:8})
 person.name=kind==='furniture'?'El Mueblista':kind==='flowers'?'Florista':'Frutero'
 return setAt(person,x,ground(x,z),z,yaw)
}

function greet(person,time,beat){
 const b=stand(person,time)
 const {index,speaking}=beat??{}
 const t=beat?beat.t-marketLines[index][0]:0
 talk(b,time,speaking||0,{
  wave:index===0?pulse(t,0,.42,1.3,1.88):0,
  open:index===5?pulse(t,.14,.77,2.1,2.8):0
 })
 if(index===2){
  const point=pulse(t,.12,.58,2.15,2.8)
  b.Spine2.rotateY(.25*point)
  b.Head.rotateY(.41*point)
  b.Head.rotateX(.21*point)
  b.L_UpperArm.rotateZ(.77*point)
  b.L_UpperArm.rotateX(-.56*point)
  b.L_Forearm.rotateX(-.33*point)
 }
}

// Usar los mismos modelos que en la cabaña. El pueblo lejano solo
// necesita las mesas y toldos que ya están agrupados con la calle.
export function createMarketVendors(scene){
 const group=new Group()
 scene.add(group)
 let vendors
 return (eye,now,beat)=>{
  group.visible=(eye.x-vendorPoint.x)**2+(eye.z-vendorPoint.z)**2<43**2
  if(!group.visible)return
  if(!vendors){
   vendors=marketStalls.map(vendor)
   group.add(...vendors,...furnitureDisplay.map(display))
  }
  for(const [i,person] of vendors.entries()){
   const time=now/1000+3*i
   if(marketStalls[i].kind==='furniture')greet(person,time,beat)
   else{
    const b=stand(person,time)
    b.Head.rotateX(.18+.21*Math.sin(time))
    b.Head.rotateY(.36*Math.sin(.71*time))
    b.R_Forearm.rotateX(-.58-.22*Math.sin(1.6*time))
   }
  }
 }
}
