import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {detailed,graphics} from './quality.js'
import closeUrl from './assets/vehicles/close.glb'
import trafficUrl from './assets/vehicles/traffic.glb'

// Local, adapted CC0 models from tevy.dev. See assets/vehicles/CREDITS.md.
// The same suspension geometry is used by all four bodies and both LODs.
const halfTrack=.756,halfBase=1.218,radius=.31,base=2*halfBase
const paint=[0x982e24,0xe4e2dc,0x497297,0x526158,0xcf8731,0x44484e,0x939b9f,0x203e60,0xd4d3ce,0x612229,0x27323b,0x9ca3a6]
const models=['hatchback','estate-car','family-sedan','suv']
const {min,max,sin,cos,tan,atan,atan2,exp}=Math
const clamp=(x,limit)=>min(limit,max(-limit,x))

// UV.x addresses a material, allowing all painted panels, trim, cabin,
// lamps, calipers and rotating wheels to share one opaque draw per car.
// sRGB base colour, roughness, metallic, clear coat.
const palette=[
 [0xffffff,.27,.39,.87], [0x303135,.68], [0x1b1b1e,.24], [0x121214,.73],
 [0xe8ecf1,.14,.18,.7], [0xb81b18,.15,.13,.8], [0x791319,.14,.1,.85], [0xed8719,.22,.07,.63],
 [0x28282a,.85], [0x747679,.34,.7], [0xc3c6c6,.23,.87], [0x818283,.48,.74],
 [0x565354,.52,.33], [0x354854,.12,.19], [0xcedade,.08,.91], [0xc7c8ca,.2,.77],
 [0x292a2c,.61], [0x383638,.62], [0x161b23,.14], [0x545353,.88],
 [0x27272c,.77], [0x1d1b20,.29], [0x791318,.27], [0xd3d4d4,.14,.88],
 [0xa8bdd8,.17,.56], [0xe1e1dc,.55], [0xcbd6da,.12], [0x9f151a,.17],
 [0xd8dfe0,.21], [0xe5e5dd,.43], [0x13181a,.54], [0x1b4581,.45]
]
function lookup(sample,srgb=false){
 const bytes=new Uint8Array(4*palette.length)
 palette.forEach((p,i)=>bytes.set([...sample(p,i),255],4*i))
 const map=new THREE.DataTexture(bytes,palette.length,1)
 if(srgb)map.colorSpace=THREE.SRGBColorSpace
 map.needsUpdate=true
 return map
}
const finish=lookup(([,r,m=0,c=0])=>[c*255,r*255,m*255])
const tint=lookup((_,i)=>i===13?[44,67,81]:i===27?[150,16,19]:[177,190,195],true)
const glass=new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.57,
 map:tint,metalness:.24,roughness:.095,envMapIntensity:1.55,
 depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true})
const colours=new Map()
function bodyMaterial(colour){
 if(!colours.has(colour))colours.set(colour,lookup(([c],i)=>{
   const rgb=i===0?colour:c
   return [rgb>>16,(rgb>>8)&255,rgb&255]
 },true))
 const lamps=lookup(()=>[0,0,0])
 const options={map:colours.get(colour),vertexColors:true,roughnessMap:finish,metalnessMap:finish,
   metalness:detailed?1:.42,roughness:1,emissive:0xffffff,emissiveMap:lamps,
   emissiveIntensity:1.8,side:THREE.DoubleSide,envMapIntensity:1.29}
 return detailed?new THREE.MeshPhysicalMaterial({...options,clearcoat:.83,clearcoatMap:finish,
   clearcoatRoughness:.16}):new THREE.MeshStandardMaterial(options)
}

// Normalised GLB positions are expanded once, in metres, for CPU ray tests.
// _RIG assigns rigid vertices to chassis, rotating wheel or non-rotating hub.
function geometry(node,near,type){
 const g=node.geometry,{position,_rig}=g.attributes
 const points=new Float32Array(position.count*3)
 const joints=new Uint8Array(position.count*4),weights=new Uint8Array(joints.length)
 for(let i=0;i<position.count;i++){
   points[3*i]=position.getX(i)*node.scale.x
   points[3*i+1]=position.getY(i)*node.scale.y
   points[3*i+2]=position.getZ(i)*node.scale.z
   joints[4*i]=_rig.getX(i)
   weights[4*i]=255
 }
 if(near){
   // The original steering_wheel_mesh leather and spoke primitives are
   // contiguous in close.glb. Only the close model has a complete cabin.
   const [start,end]=wheelRanges[type]
   for(let i=start;i<end;i++)joints[4*i]=9
 }
 g.setAttribute('position',new THREE.BufferAttribute(points,3))
 g.setAttribute('skinIndex',new THREE.BufferAttribute(joints,4))
 g.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4,true))
 g.deleteAttribute('_rig')
 if(near){
   g.addGroup(0,node.userData.opaque,0)
   g.addGroup(node.userData.opaque,g.index.count-node.userData.opaque,1)
 }
 g.computeBoundingSphere()
 g.computeBoundingBox()
 return g
}
async function load(url,near){
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
 return models.map((name,i)=>geometry(scene.getObjectByName(name),near,i))
}
let loading,close,traffic
let cabinRequest,passengerCabins
export function vehiclesReady(){
 if(!loading)loading=Promise.all([
   load(trafficUrl,false),
   detailed||graphics.distance>=80?load(closeUrl,true).catch(()=>null):null
 ]).then(([far,near])=>{traffic=far;close=near})
 return loading
}

// Measured from the four cabins after scaling to the traffic wheelbase.
// Wheel centre XYZ, rim radius, seat hip point YZ, footwell and driver scale.
const cabins=[
 [.363,.922,.187,.171,.528,-.167,.275,.87],
 [.356,.883,.087,.167,.519,-.243,.263,.867],
 [.352,.854,-.065,.164,.484,-.408,.278,.793],
 [.345,.934,.137,.161,.572,-.201,.314,.883]
]
const wheelRanges=[[25447,26191],[23729,24473],[41132,41424],[25016,25760]]
const column=new THREE.Vector3(0,-.34,.94).normalize()
let driverFactory
export function setDriverFactory(factory){driverFactory=factory}

// Two-link IK in the unscaled seat frame. Cache the bind offsets and the
// parent's orientation while the driver is still independent of the car.
export function limb(base,joint,end,pole,tip){
 const origin=base.getWorldPosition(new THREE.Vector3())
 const parent=base.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
 const a=joint.position.length(),b=end.position.length()
 const first=joint.position.clone().normalize(),last=end.position.clone().normalize()
 const along=new THREE.Vector3(),bend=new THREE.Vector3(),lower=new THREE.Vector3()
 const upperQ=new THREE.Quaternion(),lowerQ=new THREE.Quaternion()
 return target=>{
   along.subVectors(target,origin)
   const reach=max(Math.abs(a-b)+.0001,min(a+b-.0001,along.length()))
   along.normalize()
   const u=(a*a-b*b+reach*reach)/(2*reach)
   bend.copy(pole).addScaledVector(along,-along.dot(pole))
     .setLength(Math.sqrt(max(0,a*a-u*u))).addScaledVector(along,u)
   lower.copy(along).multiplyScalar(reach).sub(bend)
   upperQ.setFromUnitVectors(first,bend.normalize())
   lowerQ.setFromUnitVectors(last,lower.normalize())
   base.quaternion.multiplyQuaternions(parent,upperQ)
   joint.quaternion.copy(upperQ).invert().multiply(lowerQ)
   end.quaternion.copy(lowerQ).invert().multiply(tip)
 }
}

export function seatDriver(shell,n,cabin,person,joysticks=false){
 const skin=person.children[0],j=person.userData.joints
 const [x,y,z,r,hipY,hipZ,floor,fit,foot=.104,tilt=.34,pedal=.585]=cabin,size=fit*(j.Pelvis.name.startsWith('f_')?1.06:1)
 const rise=Math.sqrt(1-tilt*tilt)
 skin.castShadow=skin.receiveShadow=false
 skin.raycast=()=>{}
 skin.pose()
 skin.scale.setScalar(1)
 j.Pelvis.position.set(0,0,0)
 j.Pelvis.scale.setScalar(1)
 j.Spine.rotation.x=-.22
 j.Spine1.rotation.x=-.045
 j.Spine2.rotation.x=.076
 j.Neck.rotation.x=.184
 person.updateMatrixWorld(true)
 const arms=[]
 for(const side of ['L','R']){
   const s=side==='L'?1:-1
   const leg=limb(j[side+'_Thigh'],j[side+'_Calf'],j[side+'_Foot'],
     new THREE.Vector3(.26*s,1,0),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-.27))
   leg(new THREE.Vector3(s*foot,floor+.116-hipY,pedal-s*.024).divideScalar(size))
   const wrist=new THREE.Quaternion().setFromEuler(new THREE.Euler(joysticks?-1.12:-1.51,-s*.3,-s*.14,'YXZ'))
   const arm=limb(j[side+'_UpperArm'],j[side+'_Forearm'],j[side+'_Hand'],
     new THREE.Vector3(.31*s,-1,0),wrist)
   arms.push({s,arm,target:new THREE.Vector3()})
 }
 person.position.set(x,hipY-.54,hipZ)
 person.scale.setScalar(size)
 shell.add(person)
 let previous
 function pose(visible,steer,turn,time=0){
   person.visible=visible
   if(!visible)return
   j.Head.rotation.set(.013*sin(time*1.35+n),clamp(steer*.68,.31)+.032*sin(.83*time+n),0)
   if(previous!==undefined&&Math.abs(turn-previous)<.005)return
   previous=turn
   for(const {s,arm,target} of arms){
     if(joysticks){
       arm(target.set(s*r,y-hipY-.03,z-hipZ-.055-s*turn).divideScalar(size))
       continue
     }
     const angle=s*1.23+turn
     // The top of the steering wheel leans towards the windscreen.
     arm(target.set(r*sin(angle),y-hipY+rise*r*cos(angle)-.028,
       z-hipZ+tilt*r*cos(angle)-.061).divideScalar(size))
   }
 }
 function dispose(){
   shell.remove(person)
   if(person.userData.dispose)person.userData.dispose()
   else skin.skeleton.dispose()
 }
 return {pose,dispose}
}

function install(group,n,edition){
 const type=n%4,body=bodyMaterial(edition?.paint??paint[n]),materials=[body,glass]
 const mesh=new THREE.SkinnedMesh(traffic[type],body)
 mesh.castShadow=mesh.receiveShadow=true
 mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.76,0),2.65)
 const shell=new THREE.Bone(),hubs=[],wheels=[]
 shell.position.y=.54
 mesh.add(shell)
 for(let i=0;i<4;i++){
   const hub=new THREE.Bone(),wheel=new THREE.Bone()
   hub.position.set(i%2?-halfTrack:halfTrack,radius,i<2?halfBase:-halfBase)
   hub.add(wheel)
   mesh.add(hub)
   hubs.push(hub)
   wheels.push(wheel)
 }
 const [x,y,z]=cabins[type],wheel=new THREE.Bone()
 wheel.position.set(x,y-.54,z)
 shell.add(wheel)
 const bones=[shell,...wheels,...hubs,wheel]
 // Algunas ediciones articulan una pieza más del mismo coche. El
 // esqueleto y los índices de piel del tráfico permanecen intactos.
 const rig=edition?.equip(shell,group,bones.length)
 if(rig){
   bones.push(rig.bone)
   mesh.geometry=rig.geometry(mesh.geometry)
 }
 mesh.bind(new THREE.Skeleton(bones))
 group.add(mesh)
 let near=false,previousTime,previousPhase,driver,seated,passenger
 let pitch=0,roll=0,heave=0,vPitch=0,vRoll=0,vHeave=0
 group.userData.dispose=()=>{
   driver?.dispose()
   passenger?.userData.dispose()
   mesh.skeleton.dispose()
   body.emissiveMap.dispose()
   body.dispose()
 }
 group.userData.pose=(phase,run=0,fall=0,motion={})=>{
   const {distance=0,steer=0,accel=0,brake=0,speed=run*6,time}=motion
   const threshold=detailed?26:14
   // En calidad económica el tráfico usa cristales opacos. Pedir el
   // interior solo al ver de cerca el turismo que lleva al acompañante.
   if(!close&&motion.passenger&&distance<threshold&&!cabinRequest){
     cabinRequest=load(closeUrl,true).then(cabins=>{passengerCabins=cabins}).catch(()=>{})
   }
   const cabin=close||(motion.passenger&&passengerCabins)
   const useClose=!!cabin&&distance<threshold+(near?3:0)
   if(useClose!==near){
     near=useClose
     mesh.geometry=near?cabin[type]:traffic[type]
     if(rig)mesh.geometry=rig.geometry(mesh.geometry)
     mesh.material=near?materials:body
   }
   // Ambient traffic has a permanent driver. The other cars can change
   // occupants, and an empty parked car should not allocate an avatar.
   const id=motion.driver,occupied=id!==null
   if(driver&&seated!==id){driver.dispose();driver=null}
   if(near&&occupied&&!driver&&driverFactory){
     seated=id
     driver=seatDriver(shell,n,cabins[type],motion.driverModel?.(id,n)??driverFactory(n))
   }
   const turn=clamp(steer*1.8,.56)
   if(near)wheel.quaternion.setFromAxisAngle(column,-turn)
   driver?.pose(near,steer,turn,time)
   if(near&&motion.passenger){
     if(!passenger){
       const [side,,,,hipY,hipZ]=cabins[type]
       passenger=motion.passenger.create()
       // El asiento de la derecha comparte la suspensión de la cabina.
       // El origen del actor sentado está 7 cm bajo el centro de la pelvis.
       passenger.position.set(-side,hipY-.54-.07,hipZ)
       shell.add(passenger)
     }
     passenger.visible=true
     motion.passenger.pose(passenger,time)
   }else if(passenger)passenger.visible=false
   // The daylight running lights and brake lights use separate swatches.
   const intensity=occupied?9+Math.round(246*max(0,min(1,brake))):0
   const lights=body.emissiveMap.image.data
   if(lights[20]!==intensity){
     lights[16]=occupied?79:0
     lights[17]=occupied?77:0
     lights[18]=occupied?73:0
     lights[20]=intensity
     lights[21]=intensity*.031
     lights[22]=intensity*.009
     body.emissiveMap.needsUpdate=true
   }
   const elapsed=time-previousTime,reset=previousPhase===undefined||elapsed>.35||elapsed<0
   const step=reset?0:atan2(sin(phase-previousPhase),cos(phase-previousPhase))
   previousPhase=phase
   previousTime=time
   const curvature=tan(clamp(steer,.47))/base
   for(let i=0;i<4;i++){
     // Ackermann steering: inner and outer tyres trace different circles.
     const ratio=1-hubs[i].position.x*curvature
     const angle=i<2?atan(base*curvature/ratio):0
     hubs[i].rotation.y=angle
     wheels[i].rotation.x=reset?phase:wheels[i].rotation.x+step*ratio/cos(angle)
   }
   // Body motion only. Tyres stay on the ground plane set by the traffic
   // controller. Damped springs settle at a standstill and after a turn.
   const vibration=min(1,Math.abs(speed)*.17)
   const p=clamp(-accel*.0032+.004*brake,.022)+vibration*.0019*sin(phase)
   const r=clamp(motion.roll??0,.036)
   const h=vibration*(.0032*sin(phase*2)+.0018*sin(phase))
   if(reset){
     pitch=p;roll=r;heave=h
     vPitch=vRoll=vHeave=0
   }else{
     const dt=Number.isFinite(elapsed)?elapsed:1/60
     // Closed-form critical damping is stable across variable frame rates.
     const w=17,e=exp(-w*dt)
     const a=vPitch+w*(pitch-p),b=vRoll+w*(roll-r),c=vHeave+w*(heave-h)
     pitch=p+e*(pitch-p+a*dt)
     roll=r+e*(roll-r+b*dt)
     heave=h+e*(heave-h+c*dt)
     vPitch=e*(vPitch-w*a*dt)
     vRoll=e*(vRoll-w*b*dt)
     vHeave=e*(vHeave-w*c*dt)
   }
   shell.rotation.set(pitch,0,roll)
   shell.position.y=.54+heave
 }
}

export function makeCar(seed=0,edition){
 const group=new THREE.Group(),n=Math.abs(seed|0)%paint.length
 if(traffic)install(group,n,edition)
 else{
   // Also support creating the traffic group before world loading finishes.
   let lastPose
   group.userData.pose=(...args)=>{lastPose=args}
   vehiclesReady().then(()=>{
     install(group,n,edition)
     if(lastPose)group.userData.pose(...lastPose)
   })
 }
 return group
}
