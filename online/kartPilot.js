import {MathUtils,Vector3,Quaternion,Euler} from 'three'
import {armIK} from './avatarArms.js'
import {kartModel} from '../kartModel.js'

const {sin,cos,PI}=Math
const wheel=new Vector3(),palm=new Quaternion(),axes=new Euler(),q=new Quaternion()

const pedal=new Vector3(),bend=new Vector3(),jointAxis=new Vector3()
function leg(hip,knee,ankle,s,size){
 pedal.set(.186*s,-.122,.713).divideScalar(size).sub(hip.position)
 const A=knee.position.length(),B=ankle.position.length()
 const d=Math.min(A+B-.001,pedal.length())
 pedal.normalize()
 const along=(A*A-B*B+d*d)/(2*d)
 bend.set(.43*s,1,0)
 bend.addScaledVector(pedal,-bend.dot(pedal)).setLength(Math.sqrt(Math.max(0,A*A-along*along)))
 bend.addScaledVector(pedal,along)
 pedal.multiplyScalar(d).sub(bend)
 hip.quaternion.setFromUnitVectors(jointAxis.copy(knee.position).normalize(),bend.normalize())
 knee.quaternion.setFromUnitVectors(jointAxis.copy(ankle.position).normalize(),pedal.normalize())
 ankle.quaternion.copy(knee.quaternion).invert().multiply(q.setFromEuler(axes.set(-.37,.04*s,0)))
 knee.quaternion.premultiply(q.copy(hip.quaternion).invert())
}

// El kart mira a -Z y el esqueleto a +Z. Un mismo origen interpolado para
// baquet, conductor y volante evita que las manos se suelten en las curvas.
export function remoteKart(a,time,dt){
 const t=a.target
 if(!a.kart){
  a.kart=kartModel({})
  a.group.add(a.kart)
  a.kartTurn=0
 }
 const turn=MathUtils.lerp(a.kartTurn,t.steer||0,1-Math.exp(-dt*20))
 a.kartTurn=turn
 a.kart.rotation.y=a.yaw
 a.kart.userData.update(turn,dt*(t.speed||0))
 a.body.userData.pose(0,0,0,{time,speed:0,player:true})
 const b=a.body.userData.joints,size=a.mesh.scale.y
 b.Pelvis.position.set(0,.334,-.287).divideScalar(size)
 b.Pelvis.quaternion.identity()
 b.Spine.rotation.set(-.036,0,.068*turn)
 b.Spine1.rotation.set(.022,0,0)
 b.Spine2.rotation.set(.056,0,0)
 b.Head.rotation.set(.052+.014*sin(3*time),-.32*turn,0)
 for(const s of [-1,1]){
  const key=s>0?'L_':'R_'
  const hip=b[key+'Thigh'],knee=b[key+'Calf'],ankle=b[key+'Foot']
  // Apoyar el pie en la plataforma, con la rodilla abierta por fuera del
  // volante. El ángulo depende de la longitud de los huesos del avatar.
  leg(hip,knee,ankle,s,size)
  // El mismo radio, inclinación de columna y recorrido que kartModel.
  const angle=s*PI/2-turn*1.11,h=.146*cos(angle)
  wheel.set(.146*sin(angle),.557+cos(.5)*h,.174+sin(.5)*h).divideScalar(size)
  palm.setFromEuler(axes.set(-1.51,-s*.3,-s*.14,'YXZ'))
  for(const joint of [b.Pelvis,b.Spine,b.Spine1,b.Spine2]){
   q.copy(joint.quaternion).invert()
   wheel.sub(joint.position).applyQuaternion(q)
   palm.premultiply(q)
  }
  const arm=b[key+'UpperArm'],fore=b[key+'Forearm']
  armIK(arm,fore,wheel,s)
  b[key+'Hand'].quaternion.copy(arm.parent.quaternion).multiply(arm.quaternion)
   .multiply(fore.quaternion).invert().multiply(palm)
 }
}
