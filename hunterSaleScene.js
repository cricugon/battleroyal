import {MathUtils} from 'three'
import {makeCast} from './fiestaScene.js'
import {face,narrow,pulse,setAt,shot,stand,talk} from './fiestaMotion.js'
import {transfer} from './hunterGrip.js'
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

function delivery(actors,m,t,row){
 const {hunter,player}=actors
 const end=m.duration/1000
 const approach=step(t,0,1.07),back=step(t,1.66,2.81)
 const inspect=pulse(t,1.51,2.37,2.97,3.83)
 const turn=step(t,end-1.96,end-.8),home=step(t,end-1.21,end)
 const yaw=.59-.24*back-.22*inspect+(PI-.35)*turn
 place(player,.84-.32*approach+.35*back,.55-.61*approach+.95*back,PI+.59-.2*back)
 const you=stand(player,t+.4,stride(approach)+stride(back))
 talk(you,t,0,{open:pulse(t,3.07,3.54,3.87,4.52)*.44})
 you.Head.rotateX(.21*(1-back)+.14*stride(step(t,end-2.67,end-2.15)))

 // El portal queda detrás, entre la cancela de la escalera y el Montero.
 const x=.017+.115*approach+.13*back-.262*home
 const z=-1.24+.617*approach-.057*back-.39*home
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
 // En el contraplano la cámara ocupa el lugar del vendedor en pantallas estrechas.
 const close=t>=2.1&&t<end-2.09
 player.visible=!close
 if(t<2.1){
  const drift=step(t,1.32,2.1)
  return shot(portal,-1.25-1.1*p+.19*approach-.31*drift,1.88,1.71+.86*p-.54*approach-.32*drift,.32,1.16,-.27)
 }
 if(close){
  const pan=step(t,2.1,end-2.09)
  // Deja las manos por encima de los subtítulos al bajar la pieza.
  return shot(portal,1.25-.26*pan-1.06*p,1.33+.13*pan+.16*p,.11+.4*pan+1.06*p,
   x-.065-.08*inspect+.094*p,1.23+.01*pan+.06*p,z+.15)
 }
 // Plano abierto desde Huertas para seguir el giro hacia la puerta baja
 // y ver el mirador y la escalera de la esquina de García Lorca.
 const k=step(t,end-2.09,end)
 const cx=-6.3+2.1*k,cz=7.6-.8*k,u=-3.6+.98*k
 return shot(portal,cx+(cx-u)*1.3*p,3.16-.76*k+3.1*p,cz+(cz+1)*1.14*p,u,2.9-.18*k,-1)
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
   piece.scale.setScalar(.621/m.animal.size**.46)
   const boar=m.animal.species==='boar'
   actors={cast,hunter,player,piece,size:m.animal.size,boar,id:m.animal.id,since:m.since}
  }
  return delivery(actors,m,t,row)
 }
 return {update,hide}
}
