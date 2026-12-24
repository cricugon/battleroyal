import * as T from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {armIK} from './online/avatarArms.js'
import {dressFiesta} from './fiestaWardrobe.js'

const {sin,cos,PI}=Math
const {lerp}=T.MathUtils

// Las medidas del cuerpo y cabeza son relativas al mismo esqueleto masculino
// que usan las demás misiones. Mantener el origen de pie y el eje +Z al frente.
//               piel pelo tinte ropa gafas  ancho alto fondo cabeza cintura
const roles={
 fabio:         [2,0,0,0,3,  1.07,1.00,1.06,1.15,.85],
 teniente:      [1,2,0,0,0,  1.01,1.02,1.00,1.05,.14],
 alguacil:      [2,'alguacil',5,'alguacil',0, 1,1,1,1.07,0],
 guitar:        [3,7,0,0,3,  1.13,1.00,1.07,1.09,1.12],
 slim:          [2,0,0,0,0,   .87,1.03,.92,1.04,-.26],
 violet:        [3,1,0,0,1,  1.09,1.04,1.04,1.00,.44],
 guard:         [3,0,0,1,0,  1.11,.96,1.12,1.07,1.23],
 red:           [1,2,4,1,0,  1.08,1.103,1.04,1.00,.77]
}

export function makeFiestaActor(role){
 const [skin,hair,hairColor,outfit,glasses,width,height,depth,head,waist]=roles[role]
 const actor=makeAvatar({body:0,skin,hair,hairColor,outfit,glasses,hat:role==='fabio'?1:0})
 const {joints,dispose}=actor.userData
 actor.name=role
 actor.children[0].scale.multiply(new T.Vector3(width,height,depth))
 joints.Head.scale.set(head,1,role==='alguacil'?1.04:1)
 const undo=role==='alguacil'?null:dressFiesta(actor,role,waist)
 let guitar
 if(role==='guitar'){
  guitar=makeGuitar()
  actor.userData.guitar=guitar
  joints.Spine2.add(guitar)
  guitar.scale.set(1/width,1,1/depth)
  holdGuitar(actor,0)
 }
 actor.userData.dispose=()=>{
  if(guitar){guitar.removeFromParent();guitar.userData.dispose()}
  undo?.()
  dispose()
 }
 return actor
}

// Caja de ciprés, filetes, roseta, puente, trastes y clavijero. Una malla
// y un material para toda la guitarra, con la boca en el origen local.
export function makeGuitar(){
 const p=[],c=[],n=[],ix=[],tint=new T.Color()
 function add(g,color,x=0,y=0,z=0){
  const first=p.length/3,attr=g.attributes
  tint.set(color)
  for(let i=0;i<attr.position.count;i++){
   p.push(x+attr.position.getX(i),y+attr.position.getY(i),z+attr.position.getZ(i))
   n.push(attr.normal.getX(i),attr.normal.getY(i),attr.normal.getZ(i))
   c.push(tint.r,tint.g,tint.b)
  }
  if(g.index)for(const i of g.index.array)ix.push(i+first)
  else for(let i=0;i<attr.position.count;i++)ix.push(i+first)
  g.dispose()
 }
 const box=(color,x,y,z,w,h,d)=>add(new T.BoxGeometry(w,h,d),color,x,y,z)
 const wood=0x6d3119,ebony=0x281a14,ivory=0xffefc8,gold=0xd6ac60
 const outline=new T.Shape()
 outline.moveTo(-.333,0)
 outline.bezierCurveTo(-.333,.128,-.233,.199,-.132,.18)
 outline.bezierCurveTo(-.084,.17,-.053,.104,.006,.116)
 outline.bezierCurveTo(.074,.131,.172,.181,.18,0)
 outline.bezierCurveTo(.172,-.181,.074,-.131,.006,-.116)
 outline.bezierCurveTo(-.053,-.104,-.084,-.17,-.132,-.18)
 outline.bezierCurveTo(-.233,-.199,-.333,-.128,-.333,0)
 add(new T.ExtrudeGeometry(outline,{depth:.092,curveSegments:9,bevelSegments:1,bevelThickness:.004,bevelSize:.004}),wood,0,0,-.046)
 add(new T.ShapeGeometry(outline,9),ivory,0,0,.0505)
 add(new T.ShapeGeometry(outline,9).scale(.98,.979,1),ebony,-.001,0,.051)
 add(new T.ShapeGeometry(outline,9).scale(.966,.969,1),0xf5b351,-.002,0,.0515)
 for(const [r,color] of [[.064,ebony],[.061,ivory],[.058,wood],[.055,0x263e35],[.051,ivory],[.049,wood],[.044,0x150f0a]]){
  add(new T.CircleGeometry(r,36),color,0,0,.053+(1-r)*.017)
 }
 box(wood,-.167,0,.059,.03,.191,.013)
 box(ivory,-.16,0,.067,.004,.137,.005)
 box(wood,.352,0,.029,.37,.056,.044)
 box(ebony,.307,0,.056,.52,.057,.012)
 box(ivory,.556,0,.061,.008,.063,.01)
 let length=.65
 for(let i=0;i<19;i++){
  length*=.944
  box(0xc3b89f,length-.1,0,.063,.002,.058,.002)
 }
 box(wood,.61,0,.034,.139,.083,.037)
 for(const s of [-1,1]){
  box(ebony,.614,.02*s,.054,.096,.014,.003)
  box(gold,.615,.042*s,.032,.097,.004,.019)
  for(let i=0;i<3;i++){
   const x=.582+i*.032
   box(gold,x,.036*s,.032,.007,.038,.007)
   box(ivory,x,.055*s,.033,.014,.012,.021)
   box(ivory,x,.02*s,.052,.009,.014,.009)
   box(i===2?gold:0xffe6be,.198,(i+.5)*.009*s,.070,.728,.00125,.0013)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [name,arr] of [['position',p],['normal',n],['color',c]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,3))
 geo.setIndex(ix)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.57})
 const guitar=new T.Mesh(geo,mat)
 guitar.name='Guitarra flamenca'
 guitar.castShadow=guitar.receiveShadow=true
 guitar.userData.dispose=()=>{geo.dispose();mat.dispose()}
 return guitar
}

// El salto de los dedos entre trastes y el rasgueo se resuelven desde la
// guitarra hacia el pecho. Las muñecas no resbalan al caminar o sentarse.
const target=new T.Vector3(),handQ=new T.Quaternion(),handEuler=new T.Euler()
export function holdGuitar(actor,t,playing=false){
 const {joints:b,guitar}=actor.userData
 if(!guitar)return
 const strum=playing?sin(15.8*t+.47*sin(6*t)):0
 const shift=playing?.032*Math.tanh(5*sin(2.07*t))+.009*cos(7*t):0
 guitar.rotation.set(-.088,-.035,.224+.036*sin(2*t))
 guitar.position.set(-.028,-.078+.007*cos(2*t),.291)
 for(const s of [-1,1]){
  const key=s>0?'L_':'R_',arm=b[key+'UpperArm'],fore=b[key+'Forearm'],hand=b[key+'Hand']
  if(s>0)target.set(.329+shift,-.113,.104)
  else target.set(-.109,.079+.068*strum,.114)
  target.multiply(guitar.scale).applyQuaternion(guitar.quaternion).add(guitar.position)
  armIK(arm,fore,target,s,s>0?0:1,0)
  handEuler.set(s>0?-3.2:-.12,s>0?.87:-1.22,s>0?-.25:.61+.19*strum,'ZXY')
  handQ.copy(arm.parent.quaternion).multiply(arm.quaternion).multiply(fore.quaternion).invert()
  hand.quaternion.setFromEuler(handEuler).premultiply(guitar.quaternion).premultiply(handQ)
 }
}

// El origen de pie coincide con el suelo. Sentado, coincide con la cara
// superior del banco. El mismo gesto sirve para subir, viajar y bajarse.
const angle=new T.Euler(),q=new T.Quaternion(),upperRest=new T.Quaternion(),lowerRest=new T.Quaternion()
export function sitFiestaActor(actor,t,offset=0,weight=1){
 const {joints:b,pose,guitar}=actor.userData
 const a=t+offset
 pose(0,0,0,{time:a,player:true,speed:0})
 const bend=(joint,x,y,z)=>joint.quaternion.slerp(q.setFromEuler(angle.set(x,y,z,'YXZ')),weight)
 const hip=b.Pelvis
 hip.position.y=lerp(hip.position.y,.105,weight)
 hip.position.z=lerp(hip.position.z,0,weight)
 bend(hip,0,0,0)
 b.Spine.rotateX((.07+.026*sin(a*2.7))*weight)
 b.Spine2.rotateZ(.029*sin(a*2.64)*weight)
 b.Head.rotateY(.24*sin(a*1.52)*weight)
 b.Head.rotateX((.055*sin(a*4.3)-.045)*weight)
 for(const s of [-1,1]){
  const k=s===1?'L_':'R_',sway=.05*sin(3*a+s)
  bend(b[k+'Thigh'],-1.47,.135*s,.023*s)
  bend(b[k+'Calf'],1.44+sway,0,0)
  bend(b[k+'Foot'],.18-sway,.1*s,0)
  if(guitar)continue
  const upper=b[k+'UpperArm'],lower=b[k+'Forearm']
  if(weight<1){
   upperRest.copy(upper.quaternion)
   lowerRest.copy(lower.quaternion)
  }
  target.set(.185*s,-.224+.018*sin(a*2.19+s),.295)
  armIK(upper,lower,target,s,0,.015)
  if(weight<1){
   upper.quaternion.slerp(upperRest,1-weight)
   lower.quaternion.slerp(lowerRest,1-weight)
  }
  bend(b[k+'Hand'],.23,s*.62,0)
 }
 if(guitar)holdGuitar(actor,a)
}
