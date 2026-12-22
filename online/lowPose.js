import * as T from 'three'
import {eyeHeight,proneLength} from '../shared/stance.js'

const {sin,cos,sqrt,max,min,PI}=Math
const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
const axis=new T.Vector3(),knee=new T.Vector3(),hip=new T.Vector3(),ankle=new T.Vector3()
const target=new T.Quaternion(),inverse=new T.Quaternion(),rotation=new T.Euler()
const aim=new T.Vector3()

// Sitúa el tobillo sobre el suelo. La rodilla se abre al pasar de la
// sentadilla al arrastre, sin atravesar el suelo ni alargar la pierna.
function leg(thigh,calf,foot,root,sign,crawl,weight){
 hip.copy(thigh.position).applyQuaternion(root.quaternion).add(root.position)
 axis.subVectors(ankle,hip)
 const first=calf.position.length(),last=foot.position.length()
 const d=min(first+last-.001,max(.08,axis.length()))
 axis.normalize()
 const along=(first*first-last*last+d*d)/(2*d),bend=sqrt(max(0,first*first-along*along))
 knee.set(sign*(.4+crawl),0,1-crawl)
 knee.addScaledVector(axis,-knee.dot(axis)).normalize().multiplyScalar(bend)
 const low=.078-hip.y-along*axis.y
 if(knee.y<low&&axis.z<-.1){
  const horizontal=1-axis.y**2,y=min(low,bend*sqrt(horizontal))
  const lateral=sign*sqrt(max(0,bend*bend-y*y/horizontal)/horizontal)
  knee.set(-axis.x*axis.y*y/horizontal-axis.z*lateral,y,
           -axis.z*axis.y*y/horizontal+axis.x*lateral)
 }
 knee.addScaledVector(axis,along)
 axis.multiplyScalar(d).sub(knee)
 inverse.copy(root.quaternion).invert()
 function point(bone,vector,direction){
  target.setFromUnitVectors(aim.copy(vector).normalize(),direction.normalize())
  bone.quaternion.slerp(inverse.multiply(target),weight)
  inverse.copy(target).invert()
 }
 point(thigh,calf.position,knee)
 point(calf,foot.position,axis)
 target.setFromEuler(rotation.set(2.49*crawl,sign*.15,0,'YXZ'))
 foot.quaternion.slerp(inverse.multiply(target),weight)
}

export function chestTilt(level){
 return .50*min(1,level)+.79*max(0,level-1)
}

// +Z es el frente del modelo. La cabeza queda en el punto de mira y
// caderas y pies retroceden a medida que se extiende el cuerpo.
export function lowPose(b,motion,scale,phase,moving){
 const t=motion.posture,low=min(t,1),crawl=max(0,t-1),tilt=chestTilt(t)
 const cycle=phase*2*PI,swing=sin(cycle)*moving,lift=cos(cycle)*moving
 const root=b.Pelvis,weight=smooth(t,0,.24)
 root.rotation.set(.54*low+1.04*crawl,0,0)
 b.Spine.rotation.set(-.04*low,0,0)
 b.Spine1.rotation.set(-.08*crawl,0,0)
 b.Spine2.rotation.set(-.17*crawl,0,0)
 b.Neck.rotation.set(-tilt*.56,0,0)
 b.Head.rotation.set(-tilt*.44,0,0)
 aim.set(0,b.LEye.position.y,0)
 for(const bone of [b.Head,b.Neck,b.Spine2,b.Spine1,b.Spine])
  aim.applyQuaternion(bone.quaternion).add(bone.position)
 aim.applyQuaternion(root.quaternion)
 root.position.z=mix(root.position.z,-aim.z,weight)
 root.position.x=.027*swing*low
 root.position.y=mix(root.position.y,eyeHeight(motion)/scale-aim.y-.012*lift*lift,weight)
 b.L_Clavicle.rotateY(.38*crawl*swing)
 b.R_Clavicle.rotateY(.38*crawl*swing)
 for(const sign of [-1,1]){
  const lead=sign*swing,stride=.248*lead
  const front=mix(sign>0?.02:root.position.z-.074,-.245,moving)+stride*cos(motion.side||0)
  const rear=(-proneLength+.123+.16*max(0,lead))/scale
  const ankleY=max(.099+.018*crawl,.099*cos(2.49*crawl)+.216*sin(2.49*crawl))
  ankle.set(sign*(.145+.035*crawl)+stride*.45*sin(motion.side||0),
   ankleY+.065*max(0,sign*lift),mix(front,rear,crawl))
  if(sign>0)leg(b.L_Thigh,b.L_Calf,b.L_Foot,root,sign,crawl,weight)
  else leg(b.R_Thigh,b.R_Calf,b.R_Foot,root,sign,crawl,weight)
 }
}
