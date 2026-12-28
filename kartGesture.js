import {MathUtils,Quaternion,Vector3} from 'three'
import {armIK} from './online/avatarArms.js'
import {face,pulse} from './fiestaMotion.js'

const {smoothstep:step}=MathUtils
const target=new Vector3(),upperRest=new Quaternion(),foreRest=new Quaternion()

// Objetivo de la palma respecto al pecho. Al recoger el brazo se recupera
// la pose de reposo de ese fotograma, sin cambiar la longitud de los huesos.
function gesture(b,side,k,x,y,z,roll=0){
 if(k<=0)return
 const key=side<0?'R_':'L_'
 const arm=b[key+'UpperArm'],fore=b[key+'Forearm'],hand=b[key+'Hand']
 upperRest.copy(arm.quaternion)
 foreRest.copy(fore.quaternion)
 armIK(arm,fore,target.set(x,y,z),side)
 arm.quaternion.slerp(upperRest,1-k)
 fore.quaternion.slerp(foreRest,1-k)
 hand.rotateY(roll*k)
}

// t arranca con cada subtítulo. Las pausas dejan descansar los brazos y
// la boca mientras el jugador lee o habla de la fuente.
export function mechanicGesture(b,phase,index,beat,t){
 const intro=phase==='intro',voiceEnd=beat.text.length*.094
 const speaking=beat.speaker==='Mecánico'?pulse(t,0,.16,voiceEnd,voiceEnd+.18):0
 let smile=.36,nod=0
 if(intro?index===0||index===3:index===1){
  // El kart queda a su derecha. La mirada se adelanta a la mano.
  const look=pulse(t,.19,.85,2.52,3.38)
  b.Spine2.rotateY(-.33*look)
  b.Head.rotateY(-.77*look)
  b.Head.rotateX(.42*look)
  gesture(b,-1,pulse(t,.54,1.31,2.94,3.97),-.65,-.22,.28,-.45)
  if(index===0){
   const pride=pulse(t,4.18,4.86,5.75,6.53)
   b.Spine.rotateX(-.05*pride)
   gesture(b,1,pride,.1,.018,.23,.2)
   smile+=.49*pride
  }
 }else if(intro&&index===1){
  // Baja por Correos, traza la rotonda y levanta la mano al decir «Mayor».
  const route=pulse(t,1.64,2.38,voiceEnd,voiceEnd+.88)
  const down=step(t,2.38,4.23),bend=step(t,4.23,6.58),up=step(t,9.49,voiceEnd)
  const arc=Math.PI*step(t,6.86,9.02)
  gesture(b,1,route,.34-.30*bend-.08*Math.sin(arc)+.11*up,
   .06-.19*down+.055*(1-Math.cos(arc))+.11*up,.36+.14*down-.12*up,-.5)
  b.Spine2.rotateY((.13-.28*bend)*route)
  b.Head.rotateX((.12+.17*down-.3*up)*route)
  nod=pulse(t,.59,.9,1,1.36)
 }else if(intro&&index===2){
  const listen=pulse(t,.3,1.15,4.56,5.61)
  b.Spine.rotateX(.042*listen)
  b.Head.rotateZ(.106*listen)
  b.RInnerEyebrow.position.y+=.005*listen
  smile+=.75*pulse(t,3.44,4.93,6,7.2)
  nod=pulse(t,5.52,5.79,5.88,6.26)
 }else if(intro){
  // Pide suavidad en el pedal y enseña cómo se va la trasera.
  const press=step(t,1.04,2.18),slide=step(t,6.32,7.15)
  gesture(b,-1,pulse(t,.24,.89,2.51,3.31),-.22,.049-.15*press,.44,.67)
  gesture(b,1,pulse(t,5.6,6.28,7.55,8.33),.03+.43*slide,-.046,.44-.08*slide,-.46)
  b.Spine2.rotateY(.19*pulse(t,6.32,7.12,7.46,8.38))
  smile+=.63*pulse(t,7.07,8.35,9.4,10.57)
 }else if(index===0){
  nod=pulse(t,.19,.48,.56,.98)+.64*pulse(t,1.01,1.24,1.29,1.63)
  smile+=.7*pulse(t,0,.41,5.74,7.55)
  gesture(b,-1,pulse(t,2.23,2.96,3.89,4.8),-.17,.073,.37,-.3)
 }else if(index===2){
  const stretch=step(t,2.26,3.89)
  gesture(b,1,pulse(t,1.43,2.2,4.26,5.17),.089+.35*stretch,.022,.39,.61)
  b.Head.rotateY(.14*pulse(t,7.07,7.46,7.52,8.05)-.12*pulse(t,7.52,8.05,8.17,8.72))
  b.LInnerEyebrow.position.y+=.005*pulse(t,8.06,8.67,9.54,10.3)
 }else{
  gesture(b,-1,pulse(t,.46,1.26,2.37,3.22),-.45,-.04,.41,-.8)
  smile+=.56*pulse(t,5.63,6.47,8.27,9.41)
  nod=pulse(t,7.11,7.46,7.56,8.01)
 }
 b.Neck.rotateX(.123*nod)
 face(b,t+beat.at*.001,speaking,smile)
}
