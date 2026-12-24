import * as T from 'three'

const {min,max}=Math
const tmp=new T.Vector3(),hand=new T.Vector3(),elbow=new T.Vector3(),shoulder=new T.Vector3(),q=new T.Quaternion()

export function armIK(upper,lower,target,side,crawl=0,palm=.064,pole){
 // Two-bone IK in chest space keeps both hands on the weapon as pitch changes.
 // Clavicles pivot independently during locomotion. Use the actual length
 // of the humerus and forearm of each rig, including half the palm.
 const clavicle=upper.parent
 shoulder.copy(upper.position).applyQuaternion(clavicle.quaternion).add(clavicle.position)
 const first=lower.position.length(),wrist=lower.children[0],second=wrist.position.length()+palm
 tmp.subVectors(target,shoulder)
 const dist=min(first+second-.002,max(.12,tmp.length()))
 tmp.normalize()
 const along=(first**2-second**2+dist*dist)/(2*dist)
 const out=Math.sqrt(max(0,first**2-along**2))
 // Al echarse, los codos se abren y apoyan en el suelo.
 if(pole)elbow.copy(pole)
 else elbow.set(side*(.68+.46*crawl),-1+.98*crawl,-.38+1.1*crawl)
 elbow.addScaledVector(tmp,-elbow.dot(tmp)).normalize().multiplyScalar(out).addScaledVector(tmp,along)
 upper.quaternion.setFromUnitVectors(hand.copy(lower.position).normalize(),elbow.normalize())
 q.copy(upper.quaternion).invert()
 tmp.copy(target).sub(shoulder).applyQuaternion(q).sub(lower.position).normalize()
 lower.quaternion.setFromUnitVectors(hand.copy(wrist.position).normalize(),tmp)
 upper.quaternion.premultiply(q.copy(clavicle.quaternion).invert())
}
