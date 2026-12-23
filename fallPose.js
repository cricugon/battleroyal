import * as T from 'three'
import {fallSeconds} from './shared/fall.js'

const {sin,cos,sqrt,min,max,PI,abs}=Math
const {smoothstep:smooth,lerp:mix,clamp}=T.MathUtils
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion()
const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0),axis=vec(),twist=quat(),rotation=quat(),slope=quat(),footAngle=new T.Euler()
const base=vec(),goal=vec(),bend=vec(),ray=vec(),joint=vec(),dir=vec(),inverse=quat(),parent=quat()
const axisOfPalm=vec(),palmTurn=quat(),shoulders=vec()
const startPoses=new WeakMap()

// Travel under gravity to a contact, with one short, damped rebound.
// Evaluate at absolute time, so that a skipped frame, a replay and a
// pedestrian sampled at 10 Hz all land in the same pose.
function drop(height,v,t,restitution=.15){
 const speed=sqrt(v*v+19.62*height)
 const after=t-(speed+v)/9.81
 return after<0?height+t*(v-4.905*t):max(0,after*(restitution*speed-4.905*after))
}

// Solve a two-link chain in model space. Project the elbow/knee on the
// circle of feasible positions, keeping it on the upper side of the floor.
function reach(upper,lower,end,pole,radius){
 const a=lower.position.length(),b=end.position.length()
 ray.subVectors(goal,base)
 const d=clamp(ray.length(),abs(a-b)+.02,a+b-.001)
 ray.normalize()
 const along=(a*a+d*d-b*b)/(2*d),r=sqrt(max(0,a*a-along*along))
 pole.addScaledVector(ray,-ray.dot(pole)).normalize().multiplyScalar(r)
 const low=radius-base.y-along*ray.y
 if(pole.y<low&&abs(ray.y)<.999){
  const horizontal=1-ray.y*ray.y,h=min(low,r*sqrt(horizontal))
  const side=Math.sign(pole.z*ray.x-pole.x*ray.z)||1
  const across=side*sqrt(max(0,r*r-h*h/horizontal)/horizontal)
  pole.set(-ray.x*ray.y*h/horizontal-ray.z*across,h,-ray.z*ray.y*h/horizontal+ray.x*across)
 }
 joint.copy(pole).addScaledVector(ray,along)
 ray.multiplyScalar(d).sub(joint)
 function aim(bone,child,delta){
  inverse.copy(parent).invert()
  dir.copy(delta).applyQuaternion(inverse).normalize()
  bone.quaternion.setFromUnitVectors(joint.copy(child.position).normalize(),dir)
  parent.multiply(bone.quaternion)
 }
 aim(upper,lower,joint)
 aim(lower,end,ray)
}

// Keep the initial running/aiming pose only for the release. All later
// angles, including the final rest, depend on the hit and rig alone.
function capture(b){
 const bones=[b.Pelvis,b.Spine,b.Spine1,b.Spine2,b.Neck,b.Head]
 for(const side of ['L_','R_']){
  for(const name of ['Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot'])bones.push(b[side+name])
 }
 return {bones,start:bones.map(j=>j.quaternion.clone()),hip:b.Pelvis.position.clone()}
}

// +Z faces the nose of the rig. The shot angle is in map space. Players
// already sit in a translated group, pedestrians have a world-space root.
export function poseFall(g,progress,hit,{x,y,z,yaw,ground,player=false,posture=0,jump=0}){
 const t=progress*fallSeconds,b=g.userData.joints
 const {zone='torso',power=.45,side=0,angle=yaw+PI,knife=false}=hit||{}
 const head=zone==='head',foot=zone==='feet',leg=zone==='legs'||foot
 const low=min(1,posture),prone=max(0,posture-1)
 const impact=angle-yaw
 const heading=Math.atan2(sin(impact),cos(impact))*(1-smooth(prone,0,1))
 const dx=sin(heading),dz=cos(heading)
 const sign=(side<0?-1:1)*(dz<0?-1:1)
 const force=(.65+.55*power)*(1-.32*low-.48*prone)
 const hitTime=head?.09:leg?.17:.12
 const shock=smooth(t,0,hitTime)*(1-smooth(t,hitTime,.42))
 // A close strike first folds the torso and draws the hands inward.
 // Ease the recoil out before contact so the same floor solver can land it.
 const brace=knife?smooth(t,.01,.14)*(1-smooth(t,.21,.46))*(1-.38*low-.61*prone):0
 const start=.89-.39*low-.32*prone
 // Follow the game's jump gravity. Even a long fall off a roof has to
 // reach the ground inside the replay window.
 const air=max(0,jump-max(7.9*t*t,jump*progress*progress))
 const hipTime=max(0,t-(knife?.13:leg?0:head?.102:.067)*(1-low))
 const floor=(g.userData.belly&&dz>0?.243:.163)+.021*abs(dx)
 const height=max(floor,floor+drop(max(0,start-floor),leg?-.46:0,hipTime)-.139*brace)
 const shift=(knife?.31:leg?.43:head?.71:.59)*force*(1-(1-min(1,hipTime/.59))**2)
 const crawl=.21*low+.49*prone
 const px=dx*shift,pz=dz*shift-crawl
 const sx=x+px*cos(yaw)+pz*sin(yaw),sz=z+pz*cos(yaw)-px*sin(yaw)
 const center={x:sx,y,z:sz,yaw:yaw+heading}
 if(!b)return center

 let state=startPoses.get(g)
 if(!state||progress<state.last||!g.userData.fallen){
  state=capture(b)
  startPoses.set(g,state)
  // Fit a tangent plane near the hips. Limit the tilt at steps and edges.
  const groundY=ground(x,z)
  const grade=(u,v)=>clamp((ground(x+u,z+v)-ground(x-u,z-v))/1.4,-.32,.32)
  state.gx=grade(.7,0);state.gz=grade(0,.7)
  state.base=groundY
 }
 state.last=progress
 const {gx,gz}=state,dy=(sx-x)*gx+(sz-z)*gz
 center.y=state.base+dy
 // Turn the whole solved pose into the slope as the body makes contact.
 const contact=smooth(t,.06,.36)*(1-smooth(air,0,.7))
 slope.setFromUnitVectors(up,dir.set(-gx*contact,1,-gz*contact).normalize())
 g.quaternion.setFromAxisAngle(up,yaw).premultiply(slope)
 // Keep airborne travel vertical in world space, outside the tilted rig.
 if(player)g.position.set(0,air-jump,0)
 else g.position.set(x,y+air-jump,z)
 g.userData.pose(0,0,progress,{speed:0,player:true,meters:0,time:0})
 g.userData.fallen=true
 const scale=g.children[0].scale.x
 b.Pelvis.position.set(px,height,pz).divideScalar(scale)

 // The hips give way first on a low hit. A high impulse tips the shoulders
 // before the hips, with a much faster snap at the neck. Angular gravity
 // accelerates the roll, then the shoulder takes the residual momentum.
 const w=(knife?.93:head?2.45:foot?.31:leg?.66:1.55)*force
 const swing=max(0,t-(knife?.106:foot?.081:leg?.052:0))
 const tilt=PI/2-drop(PI/2-.4*low-1.09*prone,-w,swing,.125)
 const settle=smooth(tilt,.25,PI/2)
 const roll=dx*(dz<0?-1:1)*1.12*settle
 const spin=-side*((head?.4:.64)+.29*power)*shock+sign*.44*brace
 axis.set(dz,0,-dx)
 function orient(a,turn){
  return rotation.setFromAxisAngle(axis,a).multiply(twist.setFromAxisAngle(up,turn))
 }
 const hinge=(leg?.49:head?-.38:.32)*shock*force
 b.Pelvis.quaternion.copy(orient(tilt+hinge,roll*.72+spin*.32))
 const chest=orient(tilt-.44*hinge,roll+spin)
 if(brace)chest.multiply(twist.setFromAxisAngle(right,.58*brace))
 inverse.copy(b.Pelvis.quaternion).invert().multiply(chest)
 b.Spine.quaternion.identity().slerp(inverse,.5)
 b.Spine1.quaternion.copy(b.Spine.quaternion)
 b.Spine2.quaternion.identity()
 const kick=(head?.78:.27)*shock*force
 b.Neck.rotation.set(kick*dz*.43+.21*brace,spin*.45,-kick*dx*.4)
 b.Head.rotation.set(kick*dz*.57+.12*settle,.95*sign*settle+spin*.41,-kick*dx*.6)
 const root=b.Pelvis
 shoulders.copy(root.position)
 parent.copy(root.quaternion)
 for(const bone of [b.Spine,b.Spine1,b.Spine2]){
  shoulders.add(dir.copy(bone.position).applyQuaternion(parent))
  parent.multiply(bone.quaternion)
 }
 for(const s of [-1,1]){
  const prefix=s>0?'L_':'R_',struck=s===sign
  const clavicle=b[prefix+'Clavicle'],arm=b[prefix+'UpperArm'],fore=b[prefix+'Forearm'],hand=b[prefix+'Hand']
  clavicle.rotation.set(0,-s*.13*shock,s*.17*shock)
  parent.copy(chest)
  base.copy(shoulders).add(dir.copy(clavicle.position).applyQuaternion(parent))
  parent.multiply(clavicle.quaternion)
  base.add(dir.copy(arm.position).applyQuaternion(parent))
  const spread=(struck?.49:.38)+.075*power
  const fling=(head?1.26:leg?.18:.83)*force*(struck?1:.73)
  const wrist=drop((player?1.18:.82)*(1-.4*low-.51*prone),fling,t,.14)
  const open=smooth(t,.03,struck?.37:.5)
  const raised=struck?(head?.32:.16):leg?-.41:-.27
  // Let the hands drop independently of the chest rotation.
  goal.set(s*(.12+spread*open),raised*open,0).applyQuaternion(chest)
  goal.add(shoulders)
  goal.y=.066+wrist
  goal.z+=.33*(1-open)*(player?1:.48)
  if(brace)goal.lerp(dir.set(.036*s,struck?-.13:-.21,.19).applyQuaternion(chest).add(shoulders),brace)
  bend.set(s*.87,-.71,-.68).applyQuaternion(chest)
  reach(arm,fore,hand,bend,.078)
  // Lay the palm along the forearm instead of letting the fingers carry
  // on down through the paving after the wrist has stopped.
  axisOfPalm.set(-s*.032,-.166,.036).normalize().applyQuaternion(parent)
  dir.copy(ray);dir.y=0
  if(dir.lengthSq()<.0001)dir.set(s,0,0)
  palmTurn.setFromUnitVectors(axisOfPalm,dir.normalize())
  palmTurn.premultiply(inverse.copy(parent).invert()).multiply(parent)
  hand.rotation.set(-.19*shock,s*.23*settle,s*.21*settle)
  hand.quaternion.slerp(palmTurn,1-smooth(wrist,0,.24))

  const thigh=b[prefix+'Thigh'],calf=b[prefix+'Calf'],ankle=b[prefix+'Foot']
  parent.copy(root.quaternion)
  base.copy(root.position).add(dir.copy(thigh.position).applyQuaternion(parent))
  const buckle=(leg||knife)&&struck
  const slide=smooth(t,.12,.58)
  const reachBack=buckle?.54:head?.77:.735
  const lift=drop(0,(knife?.24:buckle?(foot?2.36:1.64):.67)*force,max(0,t-.09),.16)
  const toe=dz>0?2.5*settle:-1.12*settle
  const ankleHeight=max(.114,.129*cos(toe)+.205*sin(toe))
  // Keep the planted foot close to its mark, then let the heels skid
  // apart. The hit leg draws up first and settles with a bent knee.
  goal.set(s*(struck?.33:.21),-reachBack,0).applyQuaternion(root.quaternion)
  goal.x=mix(s*.12,px+goal.x,slide)
  goal.y=ankleHeight+lift
  goal.z=mix(-1.48*prone,pz+goal.z,slide)
  bend.set(s*(.42+.85*settle),0,1).applyQuaternion(root.quaternion)
  reach(thigh,calf,ankle,bend,.089)
  const footYaw=dz>0?heading:Math.atan2(-dx,-dz)
  const sole=twist.setFromEuler(footAngle.set(toe,(s*.42+footYaw)*settle,0,'YXZ'))
  ankle.quaternion.copy(parent.invert()).multiply(sole)
 }
 const release=smooth(t,0,.165)
 if(release<1){
  for(let i=0;i<state.bones.length;i++)state.bones[i].quaternion.slerp(state.start[i],1-release)
  root.position.lerp(state.hip,1-release)
  // Give the folded leg room to clear the ground as the hip rolls.
  root.position.y+=.078*low*sin(PI*release)
 }
 g.children[0].boundingSphere.center.copy(root.position)
 return center
}
