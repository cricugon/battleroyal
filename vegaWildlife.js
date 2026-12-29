import * as T from 'three'
import {wildlifeParts,legBone,neckBone} from './vegaAnimalModel.js'
import {createBird} from './vegaBirds.js'
import {createLynx} from './vegaLynx.js'
import {createRabbit} from './vegaRabbit.js'
import {smallGame,speciesName,specialGame} from './shared/hunting.js'
import {machineParts} from './machineParts.js'
import {closedHand,guardSleeve} from './firstPersonGloves.js'
import {armIK} from './online/avatarArms.js'
import {lowPose} from './online/lowPose.js'

const {PI,sin,cos,min,max,hypot}=Math
const {lerp,smoothstep:step}=T.MathUtils
const forward=new T.Vector3(0,0,1),v=new T.Vector3()
const up=new T.Vector3(0,1,0),inverse=new T.Quaternion()
const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.56})
let lashings,rack,blade,hand,sleeve
const circle=new T.CircleGeometry(1,18).rotateX(-PI/2)
const shade=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false})
const gradient=new Float32Array(circle.attributes.position.count*4)
gradient[3]=.48
circle.setAttribute('color',new T.BufferAttribute(gradient,4))

// Dos vueltas sobre el lomo tensadas por debajo de la parrilla.
function straps(){
 if(!lashings){
  const {part,rod,box,join}=machineParts()
  for(const s of [-1,1]){
   rod(0x858780,.095*s,.306,-.55,.25*s,.764,-.935,.018)
   rod(0x858780,.091*s,.70,-.47,.25*s,.764,-.935,.016)
   rod(0xb9bdbb,.25*s,.756,-.566,.25*s,.756,-.98,.02)
  }
  for(let i=0;i<5;i++)box(0x754a31,0,.785,-.584-.094*i,.684,.043,.088,.007)
  rack=join()
  for(const z of [-.30,.30]){
   const curve=new T.CatmullRomCurve3([
    [-.16,-.062],[-.334,.21],[-.30,.405],[-.17,.515],[.08,.527],
    [.28,.43],[.339,.218],[.16,-.061],[0,-.074]
   ].map(([x,y])=>new T.Vector3(x,y,z)),true)
   part(new T.TubeGeometry(curve,32,.025,7,true),0xd6ac63,0,0,0)
   for(let j=0;j<4;j++)rod(0x92632e,.056+j*.011,.539,z-.035,.066+j*.011,.539,z+.035,.011)
  }
  rod(0xe4c58a,-.154,.511,-.29,.135,.509,.29,.014)
  rod(0xe4c58a,.135,.509,-.29,-.154,.511,.29,.014)
  lashings=join()
 }
 return new T.Mesh(lashings,metal)
}

function legsPose(legs,deer,height,phase,gait,run,fall,fold,graze){
 for(const {upper,lower,hoof,s,end} of legs){
  // Pasos en diagonal al trote y apoyos de cada par casi simultáneos al galope.
  const a=phase+(end<0?PI:0)+(s<0?lerp(PI,.79,run):0)+end*.19
  const lift=max(0,-sin(a))*gait
  const x=s*(deer?.145:.151),z=end*(deer?.398:.36)
  const Y=deer?-.065:-.039
  const stride=cos(a)*gait*(.232+.16*run)*(deer?1:.78)
  const targetZ=z+lerp(stride+end*(.028+graze*.09)+s*.034,-end*.28,fold)
  const targetY=lerp(.105-height+lift*(deer?.215:.141),deer?-.49:-.4,fold)
  const dz=targetZ-z,dy=Y-targetY
  const span=hypot(dy,dz),len=deer?.39:.226
  const bend=end*Math.sqrt(max(.00025,len*len-.25*span*span))
  const kneeZ=z+dz*.5+bend*dy/span
  const kneeY=Y-dy*.5-bend*dz/span
  const toeX=x*(1+.07*graze)+fall*.039
  legBone(upper,x,Y,z,x,kneeY,kneeZ,.38)
  legBone(lower,x,kneeY,kneeZ,toeX,targetY,targetZ,.384)
  hoof.position.set(toeX,targetY,targetZ)
  hoof.rotation.set(lift*.66+fold*end*.88,0,fall*.43)
 }
}

function createUngulate(animal){
 const {body,head,tail,ears,legs,neck,deer}=wildlifeParts(animal)
 const size=animal.size||1
 const seed=(animal.id||1)*1.17
 const baseY=deer?.92:.56
 // Dejar que la cornamenta más ancha se apoye en el suelo al caer.
 const headRoll=deer&&specialGame(animal)?.47:.32
 const base=new T.Vector3(0,deer?.08:.027,.397)
 let phase=seed
 function pose(t,a,fall,loaded,dt,held){
  const leap=loaded?0:a.leap||0,crouch=loaded?0:a.crouch||0
  const fold=loaded?1:lerp(.48*fall,.97,leap)
  const speed=a.speed||0,run=step(speed,1.8,5.4)
  const gait=step(speed,.03,.69)*(1-fall)*(1-leap)*(1-.63*crouch)
  const rest=1-fall,graze=(a.head??(a.state==='graze'||a.state==='drink'?1:0))*rest
  phase+=dt*(2.15+min(speed,7)*2.59)/size
  const clock=t+seed
  const bounce=.006*sin(3*clock)+gait*(.023+.042*run)*sin(phase)**2
  const height=lerp(baseY+bounce-(deer?.076:.029)*graze-.18*crouch,deer?.236:.269,fall)
  body.position.set(0,height,0)
  body.rotation.z=PI*.5*fall+.022*sin(phase)*gait
  const tilt=sin(clock*1.7)
  const y=lerp(deer?1.47:.47,deer?.20:.21,graze)-.17*crouch
  const z=lerp(deer?.84:.77,deer?.975:.705,graze)
  head.position.set(.047*tilt*rest,
   lerp(y-height+.017*sin(clock*4.4)+gait*.03*cos(phase),.01,fall),
   lerp(z,loaded?.745:deer?.98:.78,fall))
  head.rotation.set(lerp((deer?.34:.27)*graze+.046*sin(clock*3.1)+.07*gait*sin(phase),.41,fall),
   lerp(.22*tilt,.074,fall),-(held?.69:headRoll)*fall+.031*tilt*rest)
  v.set(0,0,-.06).applyQuaternion(head.quaternion).add(head.position)
  neckBone(neck,.60,base,v)
  tail.rotation.set(.18+run*.85+fall*.52,.14*sin(clock*3.6)*rest,.17*sin(clock*4.5)*rest)
  for(const [i,e] of ears.entries()){
   const flick=max(0,cos(clock*1.59+i*2.7))**18
   e.rotation.set(-.3*run-.079-.19*flick*rest-.51*crouch,(i?1:-1)*(.13+.29*flick)*rest,
    (i?1:-1)*(-.71-.24*graze+.19*run))
  }
  legsPose(legs,deer,height,phase,gait,run,fall,fold,graze)
 }
 return {body,pose,axisY:deer?.236:.269}
}

const models={rabbit:createRabbit,lynx:createLynx,vulture:createBird,pigeon:createBird,
 partridge:createBird,deer:createUngulate,boar:createUngulate}
const worn=new T.MeshStandardMaterial({vertexColors:true,color:0x958d81,roughness:1})
export function makeWildlife(animal){
 const root=new T.Group(),pivot=new T.Group()
 const {body,pose,axisY}=models[animal.species](animal)
 const size=animal.size||1,compact=animal.species==='lynx'||animal.species==='vulture'
 const radius=size*(smallGame(animal)?.28:compact?.53:1)
 root.name=speciesName(animal)+' de la Vega'
 root.userData.axisY=axisY
 root.userData.compact=compact
 root.add(pivot)
 pivot.add(body)
 let rope,support,shadow,last,eaten=false
 root.userData.pose=(t,a,mode='field',progress=1)=>{
  const bike=mode==='bike',held=mode==='carry',loaded=held||bike
  const fall=loaded?1:a.dead||a.state==='dead'?step(progress,0,.94):0
  const dt=last==null?0:min(.12,max(0,t-last))
  last=t
  if(bike&&!rope){
   rope=straps()
   if(compact)rope.scale.set(.63,axisY/.269,.56)
   else if(animal.species==='deer')rope.scale.set(.98,.909,1)
   support=new T.Mesh(rack,metal)
   root.add(support)
   pivot.add(rope)
  }
  if(rope)rope.visible=support.visible=bike
  if(!loaded&&!shadow){
   shadow=new T.Mesh(circle,shade)
   root.add(shadow)
  }
  if(shadow){
   const altitude=a.altitude||0
   shadow.visible=!loaded&&altitude<2
   shadow.position.y=.018-1.17*(a.leap||0)-altitude
   shadow.scale.set(radius*(.59+.24*fall+min(1,altitude)),radius*1.24,1)
   // En vuelo el ave está nivelada. Solo la sombra sigue la pendiente
   // del talud. Al posarse, la raíz del modelo ya incorpora esa pendiente.
   if(shadow.visible&&a.groundNormal){
    v.copy(a.groundNormal).applyQuaternion(inverse.copy(root.quaternion).invert())
    shadow.quaternion.setFromUnitVectors(up,v)
   }else shadow.quaternion.identity()
  }
  // Una vez consumida la pieza queda aplastada y descolorida. Los
  // materiales de las demás instancias de la especie se mantienen intactos.
  if(!eaten&&a.value?.eaten){
   eaten=true
   body.traverse(node=>{if(node.isMesh)node.material=worn})
  }
  pivot.rotation.y=bike?PI/2:0
  pivot.position.set(0,bike?.81:0,bike?-.77:0)
  pivot.scale.setScalar(size*(bike?(compact?.94:.77):1))
  if(eaten)pivot.scale.y*=.44
  pose(t,a,fall,loaded,dt,held)
 }
 root.userData.pose(0,animal)
 return root
}

// Al desollar, la hoja se mueve con el puño y solo se ve el gesto.
function knife(){
 if(!blade){
  const {part,rod,box,join}=machineParts()
  rod(0x69402c,0,-.082,0,0,.073,0,.019,10)
  for(const y of [-.08,.065])rod(0xb78a48,0,y,0,0,y+.016,0,.021)
  box(0xc8aea0,0,.078,0,.042,.014,.078,.004)
  const profile=new T.Shape()
  profile.moveTo(-.022,.08)
  profile.lineTo(.022,.08).lineTo(.022,.216).lineTo(.013,.301).quadraticCurveTo(-.025,.27,-.026,.19)
  profile.closePath()
  const g=new T.ExtrudeGeometry(profile,{depth:.006,bevelSegments:1,bevelSize:.002,bevelThickness:.001,curveSegments:5})
  part(g.rotateY(-PI/2),0xc7d6df,.003,0,0)
  rod(0x657481,0,.083,.013,0,.232,.013,.005)
  blade=join()
 }
 return new T.Mesh(blade,metal)
}

function rig(parent,firstPerson){
 const root=new T.Group(),tool=knife()
 parent.add(root)
 root.add(tool)
 root.name=firstPerson?'Caza · guantes':'Caza · carga'
 const hands=[]
 if(firstPerson){
  hand??=closedHand(true)
  sleeve??=guardSleeve()
  for(const s of [-1,1]){
   const fist=hand.clone(),arm=sleeve.clone()
   root.add(fist,arm)
   fist.scale.set(s*.001,.001,.001)
   arm.scale.copy(fist.scale)
   hands.push({s,fist,arm})
  }
 }
 let catchModel,id,species
 function update(t,animal,mode,progress,speed){
  root.visible=!!animal
  if(!animal){
   if(catchModel)catchModel.visible=false
   return
  }
  const cut=mode==='skin'
  tool.visible=cut
  if(!catchModel||id!==animal.id||species!==animal.species){
   catchModel?.removeFromParent()
   catchModel=makeWildlife(animal)
   id=animal.id
   species=animal.species
   root.add(catchModel)
  }
  catchModel.visible=true
  const reach=step(progress,0,.2)*(1-step(progress,.81,1))
  const lift=step(progress,.02,.88)
  const swing=sin(progress*PI*8)*reach
  const walk=min(speed/4,1)
  const bob=.008*sin(3.43*t)+walk*.016*sin(t*14)
  catchModel.userData.pose(t,animal,cut&&!firstPerson?'field':'carry')
  if(cut){
   const press=reach*(.5+.5*cos(progress*PI*8))
   tool.position.set(.21-.057*reach+.071*swing,-.114-.025*reach+.032*swing-.069*press,-.378-.088*reach)
   tool.rotation.set(-.61-.82*reach+.19*swing-.49*press,.71-.16*swing,.57+.26*swing,'YXZ')
  }
  if(!firstPerson)return
  // Mantener libre el centro de la mira incluso con los ejemplares grandes.
  const compact=catchModel.userData.compact
  const scale=(compact?.98:.77)/(animal.size||1)**.69
  catchModel.position.set(.023*sin(t*7)*walk,(compact?-.526:-.636)+bob-.44*(1-(cut?reach:lift)),
   (compact?-.774:-.84)-.066*(1-lift))
  catchModel.rotation.set(.05,PI/2,-.026+.023*walk*sin(t*7),'YXZ')
  catchModel.scale.setScalar(scale)
  const span=min(1,parent.aspect)
  for(const {s,fist,arm} of hands){
   if(cut&&s>0){
    tool.position.x*=span
    fist.position.copy(tool.position)
    fist.quaternion.copy(tool.quaternion)
    fist.translateZ(.058)
   }else{
    fist.position.set(s*(compact?.165:.208)*span,cut?-.257+.046*reach:-.324+bob-.47*(1-lift),cut?-.438-.148*reach:-.587)
    fist.rotation.set(cut?-.14-.2*swing:.41,s*.06,-s*.85)
   }
   arm.position.copy(fist.position)
   v.set(s*.279*span,-.38,-.019).sub(arm.position)
   arm.scale.z=v.length()/.42*.001
   arm.quaternion.setFromUnitVectors(forward,v.normalize())
  }
 }
 return {root,update,tool,get model(){return catchModel}}
}

export function createHuntHands(camera){
 let hands
 return (t,animal,mode='carry',progress=1,speed=0)=>{
  if(animal&&!hands)hands=rig(camera,true)
  hands?.update(t,animal,mode,progress,speed)
 }
}

// Se llama una vez después de la pose de locomoción, antes de apuntar.
export function poseHuntAvatar(a,t,animal,mode='carry',progress=1){
 if(!animal){
  a.huntRig?.update(t,null)
  return false
 }
 const cut=mode==='skin'
 const b=a.body.userData.joints
 const chest=b.Spine2
 if(!a.huntRig||a.huntRig.root.parent!==chest)a.huntRig=rig(chest,false)
 const rig3=a.huntRig
 rig3.update(t,animal,mode,progress,a.speed)
 const lift=step(progress,0,.85),work=step(progress,0,.23)*(1-step(progress,.86,1))
 const down=cut?work:1-lift
 if(down>0&&!(a.posture>.6))lowPose(b,{posture:max(a.posture||0,.59*down)},a.body.children[0].scale.x,0,0)
 b.Spine.rotateX(.42*down)
 chest.rotateX(.22*down)
 b.Head.rotateX(cut?.38*work:.12)
 const {tool,model}=rig3
 const compact=model.userData.compact
 if(cut){
  if(model.parent!==a.body)a.body.add(model)
  model.position.set(.03,0,.586)
  model.rotation.set(0,-PI/2,0)
  model.scale.setScalar(1)
  tool.position.x*=-1
  tool.position.z=work*.15+.31
  tool.position.y-=.088*work
  tool.rotation.set(1.09+.35*work,0,-.29,'YXZ')
 }else{
  if(model.parent!==rig3.root)rig3.root.add(model)
  model.position.set(0,(compact?-.229:-.253)+.147*(1-lift),.347+.089*(1-lift))
  model.rotation.set(.49,-PI/2,.016*sin(t*4.85),'XYZ')
  model.scale.setScalar((compact?.93:.73)/(animal.size||1)**.46)
 }
 for(const s of [-1,1]){
  const key=s>0?'L_':'R_'
  if(cut&&s<0)v.copy(rig3.tool.position)
  else v.set(s*(compact?.165:.217),cut?-.21:-.223+.12*(1-lift),cut?.506:.364)
  armIK(b[key+'UpperArm'],b[key+'Forearm'],v,s)
 }
 return true
}
