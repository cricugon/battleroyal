import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {detailed} from './quality.js'
import {lowPose} from './online/lowPose.js'
import {vehiclesReady,setDriverFactory} from './vehicles.js'
import full from './assets/people/pedestrians.glb'
import lite from './assets/people/pedestrians-lite.glb'
export {makeCar} from './vehicles.js'

// Rocketbox clips are in place, in metres. The distance covered by one cycle
// and the phase of maximum left foot reach were measured before removing
// root travel. Matching those phases keeps the same foot forward in a blend.
const stride={
 m:{walk:[1.438,.188],easy:[1.214,.639],run:[2.112,.773],fast:[3.504,.722]},
 f:{walk:[1.630,.189],easy:[1.457,.194],run:[2.120,.261],fast:[3.765,.143]}
}
const {sin,cos,max,exp,PI,hypot}=Math
const smooth=(n,a,b)=>T.MathUtils.smoothstep(n,a,b)
const fract=x=>x-Math.floor(x)
const actors=[],clips={}
let pending
// The lower half of the accessory strip holds the two-sided
// hair cards. Their normals follow the scalp, even on back-facing cards.
function hairShader(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
  #include <normal_fragment_maps>
  if(vMapUv.x > .66667 && vMapUv.y > .5){
   normal=normalize(vNormal);
   roughnessFactor=.94;
  }
 `)
}
async function load(url){
 const {scene,animations}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
 for(let i=0;i<12;i++){
  const mesh=scene.getObjectByName('resident'+i),m=mesh.material
  m.map.anisotropy=detailed?4:2
  m.alphaToCoverage=detailed
  m.envMapIntensity=.62
  m.onBeforeCompile=hairShader
  actors[i]=mesh
 }
 // Samplers can be shared across the crowd. Copy samples immediately as
 // each interpolant owns a small, reusable result buffer.
 for(const clip of animations){
  const [gender,key]=clip.name.split('_')
  const bones=actors[gender==='m'?0:1].skeleton.bones
  const tracks=new Map(clip.tracks.map(t=>[t.name,t.createInterpolant()]))
  const [length=0,lead=0]=stride[gender][key]||[]
  clips[clip.name]={duration:clip.duration,length,lead,
   position:tracks.get(bones[0].name+'.position'),
   angles:bones.map((b,i)=>[i,tracks.get(b.name+'.quaternion')]).filter(([,track])=>track)}
 }
}
export async function actorsReady(withTraffic=true){
 if(!pending){
  pending=(detailed?load(full).catch(()=>load(lite)):load(lite)).catch(error=>{
   pending=null
   throw error
  })
 }
 if(!withTraffic)return pending
 await Promise.all([pending,vehiclesReady()])
 setDriverFactory(makePerson)
}

const temp=new T.Quaternion(),offset=new T.Vector3(),axis=new T.Vector3(0,1,0)
function sample(bones,clip,time,weight=1){
 const root=bones[0].position
 root.lerp(offset.fromArray(clip.position.evaluate(time)),weight)
 for(const [i,track] of clip.angles){
  const q=temp.fromArray(track.evaluate(time))
  if(weight===1)bones[i].quaternion.copy(q)
  else bones[i].quaternion.slerp(q,weight)
 }
}
function cycle(bones,clip,phase,weight=1){
 sample(bones,clip,fract(phase+clip.lead)*clip.duration,weight)
}

// En Correos el salto lleva ambas manos al alero de una vez. En
// Zapateros se alternan los pies en la reja antes de alcanzar las tejas.
function roofPose(b,t,direct){
 const coil=smooth(t,0,.045)*(1-smooth(t,.045,.125))
 const hang=smooth(t,.035,.16)*(1-smooth(t,.51,.73))
 const reach=direct?smooth(t,.06,.21)*(1-smooth(t,.29,.45)):
  smooth(t,.04,.15)*(1-smooth(t,.225,.36))+
  .8*smooth(t,.36,.49)*(1-smooth(t,.53,.63))
 const pull=(direct?smooth(t,.38,.65):smooth(t,.51,.7))*(1-smooth(t,.85,.98))
 const land=smooth(t,.76,.9)*(1-smooth(t,.9,1))
 const lean=.2*coil+.24*hang+.65*pull+.32*land
 // Los brazos más cortos necesitan un poco más de impulso.
 const rise=b.L_Forearm.position.length()<.27?.154:.105
 b.Pelvis.position.y+=rise*reach-.09*coil-.21*pull-.13*land
 b.Pelvis.position.z+=.084*hang-.05*coil-.076*pull
 b.Spine.rotateX(.64*lean)
 b.Spine1.rotateX(.36*lean)
 b.Neck.rotateX(-.52*lean-.24*hang)
 b.Head.rotateX(-.22*lean-.14*hang+.24*pull)
 for(const side of [-1,1]){
  const left=side>0
  const step=direct?0:left?smooth(t,.25,.44)*(1-smooth(t,.49,.65)):
   smooth(t,.07,.245)*(1-smooth(t,.31,.48))
  const knee=left?smooth(t,.64,.83)*(1-smooth(t,.86,.98)):
   smooth(t,.49,.74)*(1-smooth(t,.825,.96))
  const clavicle=left?b.L_Clavicle:b.R_Clavicle
  clavicle.rotateY(-side*(.35*hang+.22*pull))
  clavicle.rotateZ(side*.64*reach)
  const thigh=left?b.L_Thigh:b.R_Thigh,calf=left?b.L_Calf:b.R_Calf,foot=left?b.L_Foot:b.R_Foot
  thigh.rotateX(-.51*coil-.98*step-1.89*knee-.38*land)
  thigh.rotateZ(side*(.15*step+.22*knee))
  calf.rotateX(1.02*coil+.45*hang+.62*step+2.03*knee+.65*land)
  foot.rotateX(-.51*coil+.22*hang-.13*step-.28*land)
 }
}

// Push from both hands. The leading knee folds before the trailing
// foot leaves the near side. All offsets are local to the animated rig.
function vaultPose(b,{vault:t,gap,ledge}){
 const lift=smooth(t,.035,.35)*(1-smooth(t,.56,.95))
 const trail=smooth(t,.17,.43)*(1-smooth(t,.62,.98))
 const crouch=smooth(t,.04,.36)*(1-smooth(t,.56,.94))
 const plant=smooth(t,0,.19)*(1-smooth(t,.28,.59))
 const brace=smooth(t,.76,.89)*(1-smooth(t,.89,1))
 const low=1-smooth(ledge,.12,.62),close=1-smooth(gap,.26,.68)
 const lean=.76*crouch+(.34+.22*low)*plant+.16*brace
 // When taking off against a wall, pull the hips back until the knees clear.
 b.Pelvis.position.z-=.29*close*smooth(t,.01,.17)*(1-smooth(t,.24,.47))
 b.Pelvis.position.y-=.39*crouch+.062*brace+.112*plant
 b.L_Clavicle.rotateY(-.43*plant)
 b.R_Clavicle.rotateY(.43*plant)
 b.Spine.rotateX(.68*lean)
 b.Spine1.rotateX(.32*lean)
 b.Spine2.rotateZ(-.058*plant)
 b.Spine2.rotateY(-.055*plant)
 b.Neck.rotateX(-.46*lean)
 b.Head.rotateX(-.37*lean)
 b.R_Thigh.rotateX(-2.01*lift-.34*brace)
 b.R_Thigh.rotateZ(-.19*lift)
 b.R_Calf.rotateX(1.71*lift+.72*brace+.83*plant)
 b.L_Thigh.rotateX(-1.83*trail-.34*brace)
 b.L_Thigh.rotateZ(.23*trail)
 b.L_Calf.rotateX(1.97*trail+.78*plant+.73*brace)
 b.R_Foot.rotateX(.27*lift-.38*brace)
 b.L_Foot.rotateX(.24*trail-.39*brace)
}
function cloneSkin(source){
 // Share vertex data, inverse bind matrices and textures, never bone poses.
 const mesh=new T.SkinnedMesh(source.geometry,source.material)
 const original=source.skeleton.bones,bones=original.map(b=>b.clone(false))
 original.forEach((b,i)=>{
  const parent=original.indexOf(b.parent)
  const joint=parent<0?mesh:bones[parent]
  joint.add(bones[i])
 })
 mesh.bind(new T.Skeleton(bones,source.skeleton.boneInverses),source.bindMatrix)
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.92,0),1.25)
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
export function makePerson(seed=0){
 const id=Math.abs(seed|0)%actors.length,base=actors[id],mesh=cloneSkin(base),group=new T.Group()
 const bones=mesh.skeleton.bones,byName=Object.fromEntries(bones.map(b=>[b.name.slice(2),b]))
 group.userData.joints=byName
 const {Pelvis,Spine,Spine2,Neck,Head,L_Thigh,R_Thigh,L_Calf,R_Calf,L_UpperArm,R_UpperArm,L_Forearm,R_Forearm}=byName
 group.add(mesh)
 const size=[.994,.970,1.008,.985,.964,.945,1.019,.992,.986,.976,.974,.956][id]
 mesh.scale.setScalar(size)
 const prefix=id%2?'f_':'m_',walk=clips[prefix+(id%4<2?'easy':'walk')]
 const run=clips[prefix+'run'],fast=clips[prefix+'fast'],idle=clips[prefix+'rest'],look=clips[prefix+'look']
 const bias=fract(Math.sin(seed*17.17+2.35)*5791),slump=bias>.5?1:-1
 const eyes=['L','R'].map(s=>{
  const [eye,lid,lower,lip,brow]=['Eye','EyeBlinkTop','EyeBlinkBottom','MouthCorner','InnerEyebrow'].map(k=>byName[s+k])
  return {eye,lid,lower,lip,brow,y:lid.position.y,z:lid.position.z,under:lower.position.y,corner:lip.position.y,arch:brow.position.y}
 })
 function expression(time,fall,panic){
  const t=time+bias*13
  const moment=t%(3.1+1.3*bias)
  const blink=max(smooth(moment,0,.065)*(1-smooth(moment,.084,.198)),smooth(fall,.46,.88))
  const shift=Math.tanh(5*sin(t*2.7+.23*sin(t*4.8)))
  for(const f of eyes){
   f.eye.rotation.set(.039*sin(t*2.1),shift*.073,0)
   f.lid.position.y=f.y-.011*blink
   f.lid.position.z=f.z+.003*blink
   f.lower.position.y=f.under+.004*blink
   f.brow.position.y=f.arch+.0012*shift+.002*panic
   f.lip.position.y=f.corner+.0019*sin(.95*t)-.002*panic
  }
 }
 let lastX,lastZ,lastYaw,step=0,age=0,lastPose=-Infinity,lean=0
 function pose(phase,panic=0,fall=0,motion={}){
  const {dt=0,distance=0,speed=1.3,time=age+dt,meters,side=0,jump=0}=motion
  const {x,z}=group.position,yaw=group.rotation.y
  const delta=meters??hypot(x-lastX,z-lastZ)
  const fresh=!Number.isFinite(delta)||lastX===undefined||Math.abs(delta)>1.8||time<age
  const yawDelta=fresh?0:yaw-lastYaw
  age=time;lastX=x;lastZ=z;lastYaw=yaw
  const turn=Math.atan2(sin(yawDelta),cos(yawDelta))/max(.02,dt)
  lean+=(T.MathUtils.clamp(turn,-2.5,2.5)-lean)*(1-exp(-dt*8))
  const jog=max(smooth(speed,1.6,2.75),panic*smooth(speed,1.15,2.2))
  const dash=smooth(speed,2.95,5.25)
  const level=motion.player&&motion.vault==null?motion.posture||0:0
  const normal=walk.length+(run.length+(fast.length-run.length)*dash-walk.length)*jog
  const stride=level?T.MathUtils.lerp(normal,1.05-.36*max(level-1,0),Math.min(1,level)):normal
  if(fresh)step=fract(phase/(2*PI)+bias)
  else step=fract(step+delta/(stride*size))
  if(!fresh&&!fall&&!motion.player&&distance>(detailed?32:21)&&time-lastPose<(distance>58?.095:.054))return
  lastPose=time
  if(distance<14||fall)expression(fall?0:time,fall,panic)
  const vault=motion.vault
  const roof=motion.grille||motion.correos
  const gait=vault==null?1:1-smooth(vault,0,.17)*(1-smooth(vault,roof?.9:.79,1))
  const moving=smooth(speed,.02,.72)*(1-fall)*gait
  if(jog<1)cycle(bones,walk,step)
  if(jog>0)cycle(bones,run,step,jog)
  if(dash>0)cycle(bones,fast,step,dash)
  if(moving<1){
   const seconds=time+bias*19
   const glance=seconds%(look.duration+7.5)
   sample(bones,idle,fall?0:seconds%idle.duration,1-moving)
   if(!motion.player&&!fall&&glance<look.duration){
    const weight=smooth(glance,0,.32)*smooth(look.duration-glance,0,.32)
    sample(bones,look,glance,weight*(1-moving))
   }
  }
  // Body leads into a bend, then the head settles. A slow, irregular glance
  // is independent of the foot cycle. Aiming players control their own gaze.
  if(!motion.player){
   const t=time+bias*53
   const glance=.31*sin(1.47*t)*smooth(sin(t*.83),.2,.92)
   Neck.rotateY((glance+.092*lean)*moving)
   Head.rotateX(.037*sin(t*1.1)*moving)
   Spine2.rotateZ(-lean*(.014+.022*jog)*moving)
  }
  if(side){
   temp.setFromAxisAngle(axis,side*gait)
   L_Thigh.quaternion.premultiply(temp)
   R_Thigh.quaternion.premultiply(temp)
  }
  if(level)lowPose(byName,motion,size,step,moving)
  else if(vault!=null){
   if(roof)roofPose(byName,vault,motion.correos)
   else vaultPose(byName,motion)
  }
  else if(jump){
   L_Thigh.rotateX(-jump*.64);R_Thigh.rotateX(-jump*.2)
   L_Calf.rotateX(.83*jump);R_Calf.rotateX(.7*jump)
   Spine.rotateX(.11*jump)
  }
  if(fall&&level){
   // Desde la rodilla o el suelo se vence hacia delante sobre los brazos.
   Spine2.rotateX(.18*fall)
   Neck.rotateX(.56*fall)
   Head.rotateX(.67*fall)
   Head.rotateY(.93*slump*fall)
  }else if(fall){
   const brace=sin(fall*PI)
   Pelvis.position.y-=.13*brace
   Spine.rotateX(.4*brace)
   Spine2.rotateY(.17*slump*brace)
   Head.rotateY(.62*slump*fall)
   Head.rotateX(.21*brace)
   L_UpperArm.rotateZ(.44*fall+.39*brace);R_UpperArm.rotateZ(-.62*fall-.2*brace)
   L_Forearm.rotateX(-.67*brace);R_Forearm.rotateX(-.81*brace)
   L_Thigh.rotateX(-.47*brace-.08*fall);R_Thigh.rotateX(-.6*brace-.14*fall)
   L_Thigh.rotateZ(.14*fall);R_Thigh.rotateZ(-.25*fall)
   L_Calf.rotateX(.71*brace+.11*fall);R_Calf.rotateX(.77*brace+.26*fall)
  }
 }
 group.userData.pose=pose
 pose(0,0,0,{speed:0})
 return group
}
