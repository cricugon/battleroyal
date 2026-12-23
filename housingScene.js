import {CircleGeometry,Float32BufferAttribute,MathUtils,Mesh,MeshBasicMaterial} from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {START,ROOF,duration,inConversation} from './shared/housing.js'
import {point} from './shared/obra.js'
import {ground} from './world.js'

const {sin,cos,atan2,hypot}=Math
const {smoothstep:step,clamp,lerp}=MathUtils
const x=START.x+1,z=START.z+1.85,facing=atan2(START.x-x,START.z-z)

// Cada entrada corresponde a un corte. Tiempo, distancia inicial y final,
// ángulos de la vía, desplazamiento lateral del encuadre y altura de la cámara.
const shots={
 intro:[
  [0,4.85,1.42,-.08,-.2,.19,1.54],
  [6.5,1.84,1.34,-.35,-.24,-.24,1.43],
  [17,1.01,.81,.21,.03,.04,1.61],
  [22.5,1.73,1.51,2.13,2.24,.64,1.13],
  [30.5,1.04,.74,-.23,-.03,-.05,1.58],
  [36.5,1.65,2.4,.15,.65,.16,1.46]
 ],
 offer:[
  [0,2.16,1.55,.76,.18,.27,1.5],
  [7.6,1.07,.97,-.25,-.08,-.06,1.55],
  [12,1.44,1.87,.08,.51,.22,1.42],
  [19.5,1.89,1.37,-.61,-.3,-.17,1.56],
  [24.5,1.32,1.08,.28,-.05,.08,1.56],
  [32.5,2.33,1.9,.31,.52,.28,1.34],
  [37.8,1.24,.94,-.31,-.02,-.1,1.5],
  [43.5,1.78,1.17,.29,.05,.12,1.5],
  [51.5,.72,.95,-.02,-.25,-.06,1.61],
  [58.5,2.12,1.68,-.58,-.26,-.32,1.53],
  [64.8,1.29,1.7,.31,.06,.12,1.48],
  [69.5,1.9,1.37,.64,.27,.25,1.37],
  [75.5,1.14,.91,-.33,-.18,-.07,1.57],
  [80,1.66,1.17,.29,-.06,.08,1.47],
  [89.5,1.4,1.73,-.37,-.14,-.12,1.51]
 ],
 accept:[[0,1.16,1.58,.22,-.13,.1,1.51],[9,1.71,2.4,-.36,-.04,-.23,1.54]],
 decline:[[0,1.57,1.28,-.48,-.17,-.16,1.48],[5.3,1.16,1.62,.12,.43,.09,1.56]]
}

function camera(phase,t){
 const portrait=clamp(.94/Math.max(.4,innerWidth/innerHeight)-1,0,1)
 if(phase==='panorama'){
  // Desde el borde de la losa, de la torre de la iglesia hacia la plaza.
  const k=t/(duration(phase)/1000),s=.56*k+.44*step(k,0,1)
  const [x,z]=point(5.1-2.25*s,1.11+.95*s)
  return {x,z,y:ROOF.y+1.72+.7*s,yaw:.075+1.36*s,pitch:-.255+.049*sin(Math.PI*s)}
 }
 let d,a,off,eye
 const pending=inConversation(phase)
 if(pending){
  d=1.28;a=-.12+.043*sin(.54*t);off=-.33;eye=1.54
 }else{
  const path=shots[phase]
  let i=0
  while(i+1<path.length&&path[i+1][0]<=t)i++
  const [start,d1,d2,a1,a2,side,h]=path[i]
  const end=path[i+1]?.[0]??duration(phase)/1000
  const k=step(t,start,end)
  d=lerp(d1,d2,k);a=lerp(a1,a2,k);off=side;eye=h+.036*sin(2.4*k)
 }
 const reverse=phase==='intro'&&t>=22.5&&t<30.5
 // Abrir sobre las copas del patio y bajar hasta la mirada del inversor.
 const opening=phase==='intro'?1-step(t,0,6.5):0
 eye+=1.02*opening
 const height=1.68-.19*d+.7*opening-(pending?.09:0)+(reverse?.43:0)-portrait*(reverse?0:.16)
 d+=portrait*(.22+.1*d+.36*step(d,1.12,1.67))
 off*=1-(reverse?.55:.88)*portrait
 const yaw=facing+a,dx=d*sin(yaw),dz=d*cos(yaw)
 const u=dx-off*cos(yaw),v=dz+off*sin(yaw)
 return {x:x+dx,y:ground(x,z)+eye,z:z+dz,yaw:atan2(u,v),pitch:atan2(height-eye,hypot(u,v))}
}

function animate(actor,phase,t,lineAge,remaining){
 const {joints:b,pose}=actor.userData
 const g=(a,b,c,d)=>step(t,a,b)-step(t,c,d)
 const intro=phase==='intro',offer=phase==='offer',yes=phase==='accept',no=phase==='decline'
 const speak=inConversation(phase)?0:step(lineAge,0,.32)*step(remaining,0,.32)
 const stroll=intro?1-step(t,0,1.9):0
 const greet=intro?g(.9,1.65,2.6,3.8):yes?g(10,11,12.4,13.4):no?g(7,7.8,8.5,9.3):0
 const fence=intro?g(7.6,8.7,10.8,12.1):offer?g(59.3,60.9,62.1,63.4):0
 const roof=intro?g(22.7,24,26,27.7)+g(36.8,38.2,40.5,42.1):
  offer?g(1.3,2.4,4.2,5.3)+g(20.3,21.6,22.3,23.7)+g(32,32.85,33.6,34.8):0
 const heart=offer?g(8.15,9,10.65,11.38)+g(12.37,13.5,15,16.3)+g(33.65,34.81,35.81,37.14):0
 const shrug=intro?g(13,14.2,15.2,16.4)+g(27.5,28.2,29.3,30.39):no?g(.26,1.28,2.2,3.18):
  offer?g(25,26.49,28.94,30.6)+g(65.3,66.1,67,68.6)+g(75.64,76.4,77.57,78.91):0
 const hand=intro?g(31.3,32.6,33.7,35.1):yes?g(.56,1.53,3.01,4.62):no?g(3.43,4,4.9,5.81):
  offer?g(16,16.8,17.6,18.86)+g(43.71,44.88,46.6,48)+g(54.9,55.55,56.21,57.04)
   +g(70,71,72.05,73.43)+g(80.83,82,84.67,85.99)+g(89.45,90.23,91.68,93.15):0
 const watch=intro?g(4.5,5.06,5.73,6.32)+g(17.23,18.17,19.94,21.3):
  offer?g(38.18,38.9,40.05,41.66)+g(47.8,48.8,50,51.25)+g(86.7,87.6,88,89):0
 const nod=(yes?1:.6)*speak*(step(lineAge,.15,.5)-step(lineAge,.77,1.35))
 const turn=.72*fence-.72*roof
 const px=x-.95*stroll*sin(facing),pz=z-.95*stroll*cos(facing)
 actor.position.set(px,ground(px,pz)+.018,pz)
 actor.rotation.y=facing+.7*turn+.073*sin(t*.71)
 pose(0,0,0,{player:true,time:t,speed:stroll})
 b.Spine.rotateX(.04+.055*watch+.097*hand-.071*shrug)
 b.Spine2.rotateY(.22*turn+.095*heart+.042*sin(1.53*t))
 b.Neck.rotateX(.085*nod-.135*roof)
 b.Head.rotateX(.073+.122*nod+.047*sin(3.08*t)-.077*roof-.075*shrug+.071*heart)
 b.Head.rotateY(.46*turn+.113*sin(t*1.14)+.13*watch*sin(5*t))
 b.Head.rotateZ(.099*shrug-.098*watch+.047*cos(t*.85))
 for(const side of ['L','R']){
  const left=side==='L',s=left?1:-1
  const point=left?fence:roof
  const wave=left?0:greet
  const chest=left?heart:0
  const bid=left?0:hand
  const beat=speak*(.5+.5*cos(3.66*lineAge))*(.5+.5*s*sin(1.77*t))
  const arm=b[side+'_UpperArm'],fore=b[side+'_Forearm'],palm=b[side+'_Hand']
  b[side+'_Clavicle'].rotateZ(s*(.19*shrug+.09*point))
  arm.rotateZ(s*(.025+1.35*point+(left?0:.43*roof)+.57*wave+.285*shrug-.22*bid-.27*chest))
  arm.rotateX(-.76*wave-.22*point-.29*shrug-1.11*bid-.43*chest-.17*beat)
  fore.rotateX(-1.41*wave-.24*point-(1.14+.16*s)*shrug-.58*bid-1.51*chest-.32*beat)
  fore.rotateZ(s*(.14*point+.12*shrug-.58*chest))
  fore.rotateY(s*(.86*shrug+.76*bid-.25*chest))
  palm.rotateY(s*(.71*shrug+.86*bid))
  palm.rotateZ(.14*wave*sin(t*7)+s*(.23*shrug+.06*beat))
  palm.rotateX(-.29*point+.16*bid)
  b[side+'MouthCorner'].position.y+=.001+.005*(yes?1:hand)-.002*watch+.0044*speak*sin(22*t+1.4*sin(t*7))
  b[side+'InnerEyebrow'].position.y+=.004*(shrug+greet-point)+.002*s*watch
 }
}

// El Inversor existe solo en la escena local, sin cuerpo de colisión.
export function createHousingScene(scene){
 let actor,shadow
 function update(phase,t,lineAge=0,remaining=0){
  if(phase==='panorama')hide()
  else{
   if(!actor){
    actor=makeAvatar({body:0,skin:2,hair:8,hairColor:5,hat:'investor',glasses:2,outfit:'investor'})
    actor.name='Inversor Misterioso'
    actor.scale.set(.9,1,.93)
    actor.userData.joints.Head.scale.set(1.1,1,1.06)
    const base=new CircleGeometry(.46,24).rotateX(-Math.PI/2)
    const colors=new Float32Array(base.attributes.position.count*4)
    colors[3]=.55
    base.setAttribute('color',new Float32BufferAttribute(colors,4))
    shadow=new Mesh(base,new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
    shadow.position.y=.019
    actor.add(shadow)
    scene.add(actor)
   }
   actor.visible=true
   animate(actor,phase,t,lineAge,remaining)
  }
  return camera(phase,t)
 }
 function hide(){if(actor)actor.visible=false}
 function dispose(){
  shadow?.geometry.dispose()
  shadow?.material.dispose()
  actor?.removeFromParent()
  actor?.userData.dispose()
  actor=shadow=null
 }
 return {update,hide,dispose}
}
