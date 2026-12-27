import {MathUtils,Quaternion,Vector3} from 'three'
import {makeCast} from './fiestaScene.js'
import {face,narrow,pulse,setAt,shot,stand,talk} from './fiestaMotion.js'
import {hold} from './corderoModel.js'
import {armIK} from './online/avatarArms.js'
import {createHunter} from './hunter.js'
import {makeWildlife} from './vegaWildlife.js'
import {ground} from './world.js'
import {huntHouse as portal} from './shared/montero.js'
import {HUNTER} from './shared/huntTutorial.js'

const {sin,cos,PI}=Math
const {smoothstep:step}=MathUtils
const s=sin(portal.yaw),c=cos(portal.yaw)
const stride=k=>sin(k*PI)
function place(person,x,z,yaw){
 const y=ground(portal.x+c*x+s*z,portal.z+c*z-s*x)-portal.y
 setAt(person,x,y+.012,z,yaw)
}

// El centro de la carga sigue la respiración, los pasos y la altura de
// cada actor. Durante el intercambio los dos la sostienen por sitios distintos.
const handover=new Vector3(),centre=new Vector3(),elbow=new Vector3(1,.57,.23)
const restArm=new Quaternion(),restFore=new Quaternion()
function transfer({cast,piece,height,boar},seller,buyer,yaw,t,inspect,pride){
 const take=step(t,1.05,1.86),lift=stride(take)
 seller.Spine2.localToWorld(piece.position.set(0,-.27,.35+.066*lift))
 buyer.Spine2.localToWorld(handover.set(0,-.254+.064*inspect+.055*pride,.32+.054*lift))
 cast.root.worldToLocal(piece.position.lerp(handover,take))
 piece.position.y+=.057*lift
 piece.rotation.set(.014+.09*take-.1*inspect,yaw-PI/2,-1.49+.22*inspect,'YXZ')
 piece.position.sub(centre.set(0,height,0).applyQuaternion(piece.quaternion))
 for(const side of [-1,1])
  hold(seller,side,piece,.232,.19,side*.226,1-step(t,1.42,1.97))
 hold(buyer,-1,piece,.28,.432,.327,step(t,.34,1.14))
 // Con un brazo sostiene la pieza por debajo del pecho y con el otro
 // la sujeta por el lomo para que no se le venza entre las manos.
 const brace=step(t,.32,1.19)
 const {L_UpperArm:arm,L_Forearm:fore,L_Hand:palm}=buyer
 piece.localToWorld(centre.set(boar?-.29:-.27,boar?.55:.478,-.22))
 buyer.Spine2.worldToLocal(centre)
 restArm.copy(arm.quaternion)
 restFore.copy(fore.quaternion)
 armIK(arm,fore,centre,1,0,.064,elbow)
 arm.quaternion.slerp(restArm,1-brace)
 fore.quaternion.slerp(restFore,1-brace)
 palm.rotateX(.5*brace)
}

function delivery(actors,m,t,row){
 const {hunter,player}=actors
 const end=m.duration/1000
 const approach=step(t,0,1.07),back=step(t,1.66,2.81)
 const inspect=pulse(t,1.51,2.37,2.97,3.83)
 const turn=step(t,end-1.96,end-.8),home=step(t,end-1.21,end)
 const yaw=.59-.24*back-.22*inspect+(PI-.35)*turn
 place(player,.84-.24*approach+.27*back,.55-.46*approach+.8*back,PI+.59-.2*back)
 const you=stand(player,t+.4,stride(approach)+stride(back))
 talk(you,t,0,{open:pulse(t,3.07,3.54,3.87,4.52)*.44})
 you.Head.rotateX(.21*(1-back)+.14*stride(step(t,end-2.67,end-2.15)))

 // El portal queda detrás, entre la cancela de la escalera y el Montero.
 const x=.017+.115*approach+.13*back-.262*home
 const z=-1.24+.572*approach-.012*back-.39*home
 place(hunter,x,z,yaw)
 const b=stand(hunter,t,.75*stride(approach)+.32*stride(back)+.65*stride(turn)+.51*stride(home))
 const lean=pulse(t,.47,1.05,1.34,1.89)
 b.Spine.rotateX(.183*lean-.064*inspect)
 const speaking=row?pulse(t-row[0],0,.16,row[3].length/10,row[3].length/10+.25):0
 const clean=m.animal.damage===0,ruined=m.animal.damage>=45
 const reaction=pulse(t,3.44,3.82,4.55,5.08)
 const pride=clean&&m.price>=150?pulse(t,3.66,4.19,4.72,5.37):0
 face(b,t,speaking,clean?.68+.52*pride:ruined?-.47:-.12)
 b.Head.rotateX(.23*lean+.46*inspect+(clean?.115*sin(8*t):.05)*reaction-.053*pride)
 b.Head.rotateY(-.32*inspect+.12*(back-turn)-(clean?0:ruined?.31:.14)*sin(9*t)*reaction)
 b.Head.rotateZ(.098*inspect+(clean?0:.125*reaction))
 for(const side of ['L','R'])b[side+'InnerEyebrow'].position.y+=.005*pride
 transfer(actors,you,b,yaw,t,inspect,pride)

 const p=narrow()
 if(t<2.1)return shot(portal,-1.48-p+.27*approach,1.73,2.1+p-.33*approach,.32,1.14,-.27)
 if(t<end-2.09){
  const pan=step(t,2.1,end-2.09)
  return shot(portal,.32+.49*pan-.57*p,1.56,.76-.51*pan+.95*p,x-.08*inspect,1.33+.12*pan,z+.14)
 }
 return shot(portal,-1.39-p-.45*turn,1.72,1.89+p+.22*home,.21,1.23,z+.34)
}

export function createHunterSaleScene(scene,driverModel){
 let actors
 function hide(){
  actors?.cast.dispose()
  actors=null
 }
 function update(m,t,row){
  if(!actors||actors.id!==m.animal.id||actors.since!==m.since){
   hide()
   const cast=makeCast(scene,portal,driverModel)
   cast.root.name='Venta de caza en Huertas'
   const hunter=cast.get(HUNTER,()=>cast.shade(createHunter()))
   const player=cast.actor('driver')
   const piece=cast.get('pieza',()=>makeWildlife(m.animal))
   piece.userData.pose(t,m.animal,'carry')
   piece.scale.setScalar(.677/m.animal.size**.46)
   const boar=m.animal.species==='boar'
   const height=(boar?.269:.236)*m.animal.size*piece.scale.y
   actors={cast,hunter,player,piece,height,boar,id:m.animal.id,since:m.since}
  }
  return delivery(actors,m,t,row)
 }
 return {update,hide}
}
