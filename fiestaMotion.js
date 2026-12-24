import {MathUtils,Vector3} from 'three'
import {armIK} from './online/avatarArms.js'

const {sin,cos,atan2,hypot}=Math
const {smoothstep:step,clamp,lerp}=MathUtils
export const pulse=(t,a,b,c,d)=>step(t,a,b)-step(t,c,d)
export const turn=(a,b,k)=>a+k*atan2(sin(b-a),cos(b-a))
export const narrow=()=>clamp(.94/Math.max(.4,innerWidth/innerHeight)-1,0,1)

// Aunque se reconecte a mitad de una toma, los actores y la cámara usan
// siempre el mismo origen, orientado hacia el frente del coche o del tablado.
export function shot(base,x,y,z,u,h,v){
 const a=base.yaw||0,c=cos(a),s=sin(a)
 return {x:base.x+c*x+s*z,y:base.y+y,z:base.z+c*z-s*x,
  yaw:a+atan2(x-u,z-v),pitch:atan2(h-y,hypot(x-u,z-v))}
}
export function frame(base,person,distance,angle,offset=0,height=1.55){
 const p=narrow(),d=distance*(1+.43*p),a=person.rotation.y+angle
 const {x,y,z}=person.position,s=sin(a),c=cos(a)
 const scale=person.children[0].scale.y
 offset*=1-.73*p
 return shot(base,x+d*s,y+height*scale,z+d*c,
  x+c*offset,y+scale*1.65-.164*distance-.073*p,z-s*offset)
}
export function setAt(node,x,y,z,yaw){
 node.position.set(x,y,z)
 node.rotation.y=yaw
 return node
}
export function stand(person,t,speed=0,posture=0){
 person.userData.pose(0,0,0,{time:t,speed,posture,player:true})
 return person.userData.joints
}
export function face(b,t,speaking,smile=0){
 b.Head.rotateX(.061+.036*sin(2.66*t)+.052*speaking*sin(4.5*t))
 b.Head.rotateY(.048*sin(t*1.4))
 b.Head.rotateZ(.029*sin(t*1.94))
 for(const s of ['L','R']){
  b[s+'MouthCorner'].position.y+=.0075*smile+.0045*speaking*sin(21*t+.91*sin(8*t))
  b[s+'InnerEyebrow'].position.y+=.0014*speaking*(1+sin(7.23*t))
 }
}
export function talk(b,t,speaking,{wave=0,show=0,open=0,smile=.7}={}){
 const shift=sin(1.05*t)
 b.Spine.rotateX(.08*speaking+.045*shift-.08*open)
 b.Spine2.rotateY(.116*shift-.35*show)
 b.Head.rotateY(-.33*show)
 b.Head.rotateZ(-.09*open)
 face(b,t,speaking,smile)
 for(const s of [-1,1]){
  const side=s<0?'R_':'L_',greet=s<0?wave:0,point=s<0?show:0
  const beat=speaking*(.48+.38*sin(4.28*t))*(.6+.47*s*shift)
  b[side+'Clavicle'].rotateZ(s*(.19*open+.09*point))
  b[side+'UpperArm'].rotateZ(s*(.054+1.23*point+.56*greet+.24*open+.134*beat))
  b[side+'UpperArm'].rotateX(-.76*greet-.24*point-.29*open-.32*beat)
  b[side+'Forearm'].rotateX(-1.59*greet-.21*point-(1.14+.16*s)*open-.73*beat)
  b[side+'Forearm'].rotateY(s*.85*open)
  b[side+'Hand'].rotateY(s*.71*open)
  b[side+'Hand'].rotateZ(.27*greet*sin(t*11)+s*.23*open)
 }
}

// La posición está en el espacio del pecho, igual que los agarres de las
// armas. Al fundir el gesto no se estiran los antebrazos ni las mangas.
const target=new Vector3()
export function reach(b,s,x,y,z,k=1){
 const key=s>0?'L_':'R_',arm=b[key+'UpperArm'],fore=b[key+'Forearm']
 if(k<1){
  const wrist=b[key+'Hand'],clavicle=arm.parent
  target.copy(wrist.position).setLength(wrist.position.length()+.064)
   .applyQuaternion(fore.quaternion).add(fore.position)
   .applyQuaternion(arm.quaternion).add(arm.position)
   .applyQuaternion(clavicle.quaternion).add(clavicle.position)
  x=lerp(target.x,x,k);y=lerp(target.y,y,k);z=lerp(target.z,z,k)
 }
 armIK(arm,fore,target.set(x,y,z),s)
}
export function lips(b,out){
 out.copy(b.LMouthCorner.position).lerp(b.RMouthCorner.position,.5)
 out.z+=.018
 for(let bone=b.Head;bone!==b.Spine2;bone=bone.parent)
  out.applyQuaternion(bone.quaternion).add(bone.position)
 return out
}
