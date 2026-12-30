import {Euler,MathUtils,Quaternion,Vector3} from 'three'
import {armIK} from './online/avatarArms.js'

const {smoothstep:step}=MathUtils
const target=new Vector3(),pole=new Vector3()
const restUpper=new Quaternion(),restFore=new Quaternion(),wrist=new Quaternion()
const palm=new Quaternion(),bend=new Euler()

// Cada brazo entra por debajo de la pieza. El objetivo es la muñeca, de
// modo que la palma pueda rodear el vientre sin subir el codo al hombro.
function cradle(b,side,piece,x,y,z,k){
 if(k<=0)return
 const key=side>0?'L_':'R_'
 const upper=b[key+'UpperArm'],fore=b[key+'Forearm'],hand=b[key+'Hand']
 piece.localToWorld(target.set(x,y,z))
 b.Spine2.worldToLocal(target)
 restUpper.copy(upper.quaternion)
 restFore.copy(fore.quaternion)
 pole.set(side*.38,-1,-.38)
 armIK(upper,fore,target,side,0,0,pole)
 // La orientación de la mano se define respecto al pecho. Al girar el
 // cuerpo, el antebrazo compensa el giro y los dedos siguen hacia arriba.
 wrist.copy(upper.parent.quaternion).multiply(upper.quaternion).multiply(fore.quaternion).invert()
 palm.setFromEuler(bend.set(-1.96,side*1.35,0,'XYZ'))
 hand.quaternion.slerp(wrist.multiply(palm),k)
 upper.quaternion.slerp(restUpper,1-k)
 fore.quaternion.slerp(restFore,1-k)
}

// El centro del escudo o de la peana va entre ambas manos. Al recibirlo
// el jugador se apoya en el borde contrario antes de que lo suelte el vecino.
export function passTrophy({cast,display},hunter,player,yaw,t,lift){
 const {width,depth,wall}=display.userData
 const take=step(t,0,1.12),up=Math.sin(Math.PI*take)
 const height=wall?-.389:-.29
 hunter.Spine2.localToWorld(display.position.set(0,height+lift,.36+.05*up))
 player.Spine2.localToWorld(handover.set(0,height,.36+.05*up))
 cast.root.worldToLocal(display.position.lerp(handover,take))
 display.position.y+=.038*up
 // De lado para recibir el escudo sin que el hocico atraviese el cuerpo.
 display.rotation.y=yaw-(wall?1.15:0)*step(t,-.91,.56)
 for(const side of [-1,1]){
  const x=side*width
  cradle(hunter,side,display,x,wall?.083:-.026,-depth,1-step(t,.45,1.01))
  cradle(player,side,display,-x,wall?.083:-.026,depth,step(t,-.69,.2))
 }
}

// El centro de la carga sigue la respiración, los pasos y la altura de
// cada actor. Durante el intercambio los dos la sostienen por sitios distintos.
const handover=new Vector3(),centre=new Vector3()
export function transfer({cast,piece,size,boar},seller,buyer,yaw,t,inspect,pride){
 const take=step(t,1.05,1.86),lift=Math.sin(Math.PI*take)
 seller.Spine2.localToWorld(piece.position.set(0,-.126,.31+.045*lift))
 buyer.Spine2.localToWorld(handover.set(0,-.121+.032*inspect+.026*pride,.307+.04*lift))
 cast.root.worldToLocal(piece.position.lerp(handover,take))
 piece.position.y+=.038*lift
 const {axisY=boar?.269:.236,compact}=piece.userData
 // En las piezas más cortas queda el hocico hacia la cámara, sin que
 // la grupa o las plumas de la cola oculten la cara al pasar de mano.
 const dir=compact?-1:1
 piece.rotation.set(.014+.07*take-.08*inspect,yaw-dir*Math.PI/2,-1.69+.126*inspect,'YXZ')
 piece.position.sub(centre.set(0,axisY*size*piece.scale.y,0).applyQuaternion(piece.quaternion))
 for(const side of [-1,1]){
  const lower=compact?axisY-.003:side>0?.256:boar?.286:.339
  cradle(seller,side,piece,(compact?axisY+.013:.278)*size,(axisY-dir*.038)*size,
   side*dir*(compact?.094:.14)*size,1-step(t,1.42,1.97))
  cradle(buyer,side,piece,lower*size,(axisY+(compact?-.056:.115))*size,
   -side*dir*(compact?.131:.221)*size,step(t,.34,1.14))
 }
}
