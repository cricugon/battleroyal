import * as T from 'three'
import {guardSleeve} from './firstPersonGloves.js'
import {smokingProps} from './smokingModel.js'
import {armIK} from './online/avatarArms.js'
import {smokingPhase,PUFFS,SMOKE_MS} from './shared/smoking.js'

const {sin,cos,PI}=Math
const {lerp:mix,smoothstep:ease}=T.MathUtils
const tip=new T.Vector3(),elbow=new T.Vector3(),back=new T.Vector3(0,0,1)
const wrists=[new T.Vector3(128,-62,-23),new T.Vector3(-99,-89,14)]
let fog
function smokeCloud(){
 // Una sola llamada para las hebras de la brasa y el humo espirado. El
 // tamaño se expresa en milímetros tanto sobre la cámara como en el mapa.
 fog??=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec4 puff;
   attribute float alpha;
   varying vec2 v;
   varying float opacity;
   void main(){
    vec4 p=modelViewMatrix*vec4(puff.xyz,1.);
    p.xy+=position.xy*puff.w*length(modelViewMatrix[0].xyz);
    gl_Position=projectionMatrix*p;
    v=position.xy*2.;
    opacity=alpha;
   }`,
  fragmentShader:`
   varying vec2 v;
   varying float opacity;
   void main(){
    float d=length(v)+.08*sin(7.*v.x+2.*v.y)*sin(9.*v.y);
    gl_FragColor=vec4(.76,.80,.85,opacity*(1.-smoothstep(.06,.97,d)));
    #include <colorspace_fragment>
   }`
 })
 const geometry=new T.InstancedBufferGeometry()
 const plane=new T.PlaneGeometry()
 geometry.setIndex(plane.index)
 geometry.setAttribute('position',plane.attributes.position)
 const puff=new T.InstancedBufferAttribute(new Float32Array(4*32),4)
 const alpha=new T.InstancedBufferAttribute(new Float32Array(32),1)
 geometry.setAttribute('puff',puff)
 geometry.setAttribute('alpha',alpha)
 const mesh=new T.Mesh(geometry,fog)
 mesh.frustumCulled=false
 mesh.name='smoke'
 function paint(t,point,cigar,first){
  let n=0
  const factor=(cigar?1.26:1)*(first?1:1.55)
  for(let i=0;i<13;i++){
   const age=(t*.0011+i/13)%1
   const density=.18*factor*ease(t,1280,1720)*ease(age,0,.1)*(1-age)**2
   puff.setXYZW(n,point.x+age*(15*sin(12*age-t*.004)-37*age),
    point.y+age*162,point.z+age*(14*cos(7*age-t*.003)-32),9+age*49)
   alpha.setX(n++,density)
  }
  for(const end of PUFFS){
   const elapsed=t-end-180
   if(elapsed<0||elapsed>1540)continue
   for(let i=0;i<18;i++){
    const a=(elapsed-i*26)/1040
    if(a<=0||a>=1)continue
    const strength=sin(a*PI)**1.35
    const x=-a*(112+sin(i*4.65)*79)+14*sin(a*12+i)
    const y=a*(46*sin(i*1.72)+a*144)
    puff.setXYZW(n,x,y-(first?56:0),-a*568-(first?71:0),23+a*194)
    alpha.setX(n++,factor*.095*strength)
   }
  }
  geometry.instanceCount=n
  puff.needsUpdate=alpha.needsUpdate=true
 }
 return {mesh,paint}
}

// Los modelos comparten el eje de la boquilla. Tercera persona trabaja en
// torno a la boca real. En primera se compensa el objetivo estrecho del arma.
export function smokingRig(bindSleeve){
 const root=new T.Group(),cloud=smokeCloud(),variants=[]
 root.add(cloud.mesh)
 const first=!!bindSleeve
 const arms=[]
 if(first){
  const sleeve=guardSleeve(bindSleeve)
  arms.push(sleeve,sleeve.clone())
  root.add(...arms)
 }else{
  root.scale.setScalar(.001)
  root.rotation.y=PI
 }
 root.name='smoking'
 function pose(kind,t,aspect=1.77,phase=0,walk=0,crawl=0){
  const cigar=kind==='cigar',i=Number(cigar)
  if(!variants[i]){
   variants[i]=smokingProps(cigar)
   root.add(variants[i].right,variants[i].left)
  }
  const {right,left,thumb,match,roll,coal,lid,blaze,r,len}=variants[i]
  const other=variants[1-i]
  if(other)other.right.visible=other.left.visible=false
  const {raise,lighter,open,strike,flame,lips,draw,burn}=smokingPhase(t)
  const narrow=first?1-ease(aspect,.55,1.3):0
  const rest=1-lips
  const lilt=sin(phase)*walk*6+sin(t*.0043)*2.1
  const lighting=first?1-ease(t,1520,1990):0
  const breath=first?lips*(1.9*sin(t*.0041)+walk*2.7*sin(phase)):0
  const out=first?182:5+(123-72*crawl)*raise
  // Elevar la boquilla, sostenerla entre los dedos durante cada aspiración
  // y bajar la muñeca trazando un arco mientras se suelta el aire.
  right.visible=true
  right.position.set(
    rest*((first?90-56*narrow:70)+24*sin(t*.004)+lilt)+16*sin(PI*lips)+(first?lips*(19+16*lighting):0),
    breath-(first?54+narrow*16:0)+26*lips*lighting-rest*((first?38:145-52*crawl)+lilt)-(first?285:212-164*crawl)*(1-raise),
    -(first?86+125*lighting*lips+narrow*43:0)-rest*(out+10*cos(t*.003))-
    38*sin(PI*lips))
  right.rotation.set((first?.32-.1*lighting*lips:-.09)+rest*((first?.09:.31)+.14*sin(t*.0032)),
    (first?.87+.1*lighting*lips-.2*narrow:.14)+rest*((first?.1:.79)+.11*sin(t*.0043)),
    -.1+rest*(.18*cos(t*.0037)-.05)+breath*.009,'YXZ')
  const length=len-burn*(cigar?2:4)
  roll.scale.z=length/len
  coal.position.z=-length+.55
  coal.scale.set(r*(1+.07*draw),r*(1+.07*draw),3+draw*2.7+burn*.59)
  coal.visible=t>1260
  tip.set(0,0,-length).applyQuaternion(right.quaternion).add(right.position)
  left.visible=!first||lighter>.001
  match.visible=t<2420
  left.position.set(mix(-197+narrow*132,tip.x-1,lighter),
    mix(first?-427:-399+216*crawl+lilt,tip.y-r-18,lighter),mix(first?-241:-36+lilt*2,tip.z+2,lighter))
  left.rotation.set(-.04-.5*(1-lighter),-.32-.21*(1-lighter),.16-.91*(1-lighter),'YXZ')
  lid.rotation.z=-2.45*open
  thumb.rotation.z=.15-.61*strike+.07*open
  blaze.visible=flame>0
  blaze.scale.set(1+.12*sin(t*.084),flame*(1+.09*sin(t*.071)),1)
  blaze.rotation.z=.12*sin(t*.04)-.16
  cloud.paint(t,tip,cigar,first)
  if(first){
   for(let j=0;j<2;j++){
    const hand=j?left:right,arm=arms[j]
    arm.visible=hand.visible
    arm.position.copy(wrists[j]).applyQuaternion(hand.quaternion).add(hand.position)
    elbow.set(j?-246:246,-321,-37).sub(arm.position)
    arm.scale.z=Math.max(.74,elbow.length()/430)
    arm.quaternion.setFromUnitVectors(back,elbow.normalize())
   }
  }
  return variants[i]
 }
 return {root,pose,dispose:()=>cloud.mesh.geometry.dispose()}
}

const target=new T.Vector3(),relative=new T.Quaternion(),face=new T.Vector3()
export function stopSmokingAvatar(a){
 if(!a.smoking?.root.parent)return
 a.smoking.root.removeFromParent()
 for(const fore of [a.foreR,a.foreL])fore.children[0].scale.setScalar(1)
}
export function poseSmokingAvatar(a,now,distance){
 const action=a.target.smoke
 const t=now-action?.started
 const show=!!action&&t>=0&&t<SMOKE_MS&&distance<38&&!a.target.dead&&!a.target.cinematic&&a.vault==null
 if(!show){
  stopSmokingAvatar(a)
  return false
 }
 a.smoking??=smokingRig()
 const {root,pose}=a.smoking
 if(!root.parent)a.chest.add(root)
 const crawl=Math.max(0,a.posture-1)
 const {right,left}=pose(action.kind,t,1.77,now*.007,Math.min(1,(a.speed||0)/3),crawl)
 // Convertir la posición de los labios del hueso de la cabeza al pecho.
 // La boca y el cigarro permanecen unidos al caminar o agacharse.
 const {Head,LMouthCorner,RMouthCorner}=a.body.userData.joints
 Head.rotateX(.13*(ease(t,0,790)-ease(t,1780,2250))+.032*sin(t*.005))
 face.copy(LMouthCorner.position).lerp(RMouthCorner.position,.5)
 face.z+=.013
 relative.identity()
 for(let b=Head;b!==a.chest;b=b.parent){
  face.applyQuaternion(b.quaternion).add(b.position)
  relative.premultiply(b.quaternion)
 }
 root.position.copy(face)
 root.rotation.set(0,PI,0)
 root.quaternion.premultiply(relative)
 for(let j=0;j<2;j++){
  const hand=j?left:right,arm=j?a.armL:a.armR,fore=j?a.foreL:a.foreR
  target.copy(wrists[j]).applyQuaternion(hand.quaternion).add(hand.position)
   .multiplyScalar(.001).applyQuaternion(root.quaternion).add(root.position)
  armIK(arm,fore,target,j?1:-1,crawl,0)
  fore.children[0].scale.setScalar(.05)
 }
 return true
}
