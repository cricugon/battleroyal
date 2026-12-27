import * as T from 'three'
import {armIK} from './online/avatarArms.js'
import {miniWeapon} from './online/arsenal.js'
import {ITEMS} from './shared/catalog.js'
import {copilotYaw,copilotPitch} from './shared/montero.js'
import {limb} from './vehicles.js'

// El acompañante apoya la cadera en el asiento y los pies en el suelo del
// coche. Sólo la parte superior se gira y se asoma por la ventanilla.
export function seatCopilot(body,person,rider){
 const {joints:j}=person.userData,skin=person.children[0]
 const chest=j.Spine2,carry=new T.Group(),target=new T.Vector3(),pole=new T.Vector3()
 const aim=new T.Quaternion(),inverse=new T.Quaternion(),targetRotation=new T.Quaternion(),angle=new T.Euler()
 const size=j.Pelvis.name.startsWith('f_')?1.12:1
 person.name='Copiloto'
 skin.castShadow=skin.receiveShadow=false
 skin.raycast=()=>{}
 skin.pose()
 skin.scale.setScalar(1)
 j.Pelvis.position.setScalar(0)
 j.Pelvis.scale.setScalar(1)
 j.Pelvis.rotation.set(0,-.52,0)
 j.Spine.rotation.set(0,-.91,.56,'ZYX')
 j.Spine.quaternion.premultiply(inverse.copy(j.Pelvis.quaternion).invert())
 const spine=new T.Quaternion().multiplyQuaternions(j.Pelvis.quaternion,j.Spine.quaternion)
 for(const side of ['L','R']){
  const s=side==='L'?1:-1
  const leg=limb(j[side+'_Thigh'],j[side+'_Calf'],j[side+'_Foot'],
   new T.Vector3(.29*s,1,0),new T.Quaternion().setFromEuler(new T.Euler(-.27,.1*s,0)))
  leg(target.set(.055+s*.115,-.31,.49).divideScalar(size))
 }
 person.position.set(-.525,.808,.11)
 person.scale.setScalar(size)
 body.add(person)
 chest.add(carry)
 let weapon,skinId,kick=0
 function pose(t,car,dt){
  if(weapon!==t.weapon||skinId!==t.weaponSkin){
   weapon=t.weapon
   skinId=t.weaponSkin
   carry.clear()
   if(ITEMS[weapon]?.type==='weapon'){
    const gun=miniWeapon(weapon,skinId)
    gun.rotation.y=Math.PI
    carry.add(gun)
   }
  }
  const yaw=copilotYaw({yaw:car.rotation.y},t.yaw)
  const delta=yaw-car.rotation.y-Math.PI/2
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta)),pitch=copilotPitch(t.pitch)
  // El giro se reparte entre las vértebras, el cuello y las manos. Compensa
  // la inclinación del torso para que el cañón apunte en la dirección del tiro.
  j.Spine1.rotation.set(0,-.31+.22*turn,0)
  inverse.setFromEuler(angle.set(0,-Math.PI/2+.51*turn,.54,'ZYX'))
  chest.quaternion.multiplyQuaternions(spine,j.Spine1.quaternion).invert().multiply(inverse)
  inverse.invert()
  // En las cuestas, contrarresta también el cabeceo de la carrocería.
  aim.multiplyQuaternions(car.quaternion,body.quaternion).invert()
   .multiply(targetRotation.setFromEuler(angle.set(-pitch,yaw-Math.PI,0,'YXZ'))).premultiply(inverse)
  j.Neck.quaternion.identity().slerp(aim,.44)
  j.Head.quaternion.copy(j.Neck.quaternion).invert().multiply(aim)
  if(carry.children.length){
   carry.quaternion.copy(aim)
   carry.rotateX(-.099*kick)
   const side=Math.sin(turn)
   carry.position.set(-.322-.04*Math.abs(side),.118+.078*Math.sin(pitch),.134*side-.055*Math.cos(turn)).applyQuaternion(inverse)
   carry.translateZ(-.036*kick)
   const grip=weapon==='pistol'?.072:weapon==='smg'?.125:.18
   target.set(.042,.039,grip).applyQuaternion(carry.quaternion).add(carry.position)
   armIK(j.R_UpperArm,j.R_Forearm,carry.position,-1,0,.064,pole.set(-.15-side,-.24,-1).applyQuaternion(inverse))
   armIK(j.L_UpperArm,j.L_Forearm,target,1,0,.064,pole.set(-.15+side,-.24,1).applyQuaternion(inverse))
  }else{
   // Sin arma, deja las manos sobre el borde de la puerta.
   for(const s of [-1,1]){
    const side=s===1?'L':'R'
    armIK(j[side+'_UpperArm'],j[side+'_Forearm'],target.set(-.137,.045,.24*s).applyQuaternion(inverse),s)
   }
  }
  kick=Math.max(0,kick-6.1*dt)
 }
 function dispose(){
  person.removeFromParent()
  if(person.userData.dispose)person.userData.dispose()
  else skin.skeleton.dispose()
 }
 return {id:rider.id,avatarCode:rider.avatarCode,pose,dispose,shot(){kick=1}}
}
