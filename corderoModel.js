import * as T from 'three'
import {machineParts} from './machineParts.js'
import {reach} from './fiestaMotion.js'
import {eyeHeight} from './shared/stance.js'

// Las piezas fijas de cada articulación forman una sola malla. El rebaño
// comparte las geometrías y el material incluso al repetir el encargo.
const forms=new Map()
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.79})
export function piece(name,make,material=mat){
 if(!forms.has(name)){
  const kit=machineParts()
  function oval(c,x,y,z,w,h,d,pitch=0,roll=0,n=9){
   const g=n===0?new T.IcosahedronGeometry(1):new T.SphereGeometry(1,n,Math.max(4,Math.ceil(n*.61)))
   kit.part(g.scale(w,h,d).rotateX(pitch).rotateZ(roll),c,x,y,z)
  }
  function ring(c,x,y,z,r,w,pitch=0,arc=2*Math.PI){
   kit.part(new T.TorusGeometry(r,w,6,24,arc).rotateX(pitch),c,x,y,z)
  }
  make({...kit,oval,ring})
  forms.set(name,kit.join())
 }
 const node=new T.Mesh(forms.get(name),material)
 node.name=name
 node.castShadow=node.receiveShadow=true
 return node
}
export function attach(parent,node,x=0,y=0,z=0){
 parent.add(node)
 node.position.set(x,y,z)
 return node
}

// Al cargar la pickup parada, igualar el apoyo de las cuatro ruedas de
// trafficView.pose. La y de simulación sola no recoge el desnivel de la calle.
export function pickupDeck(group,{x,z,yaw},ground){
 const u=Math.sin(yaw),v=Math.cos(yaw),side=.756,axle=1.218
 const tyre=(s,a)=>ground(x+v*s+u*a,z-u*s+v*a)
 const fl=tyre(-side,axle),fr=tyre(side,axle),bl=tyre(-side,-axle),br=tyre(side,-axle)
 const pitch=-Math.atan((fl+fr-bl-br)/(4*axle))
 const roll=Math.atan((fr+br-fl-bl)/(4*side))
 group.rotation.set(pitch,yaw,roll,'YXZ')
 group.position.set(x,(fl+fr+bl+br)*.25-.023,z)
}

// Las manos siguen el objeto, en el espacio del pecho del modelo elegido.
const aim=new T.Vector3()
export function hold(b,side,item,x,y,z,k=1){
 if(k<=0)return
 item.localToWorld(aim.set(x,y,z))
 b.Spine2.worldToLocal(aim)
 reach(b,side,aim.x,aim.y,aim.z,k)
}
export function baseGroup(name){
 const root=new T.Group()
 root.name=name
 root.userData.dispose=()=>{}
 return root
}
const shade=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
const circle=new T.CircleGeometry(1,18).rotateX(-Math.PI/2)
const fade=new Float32Array(circle.attributes.position.count*4)
fade[3]=.51
circle.setAttribute('color',new T.BufferAttribute(fade,4))
export function shadow(parent,w,d){
 const o=attach(parent,new T.Mesh(circle,shade),0,.014,0)
 o.scale.set(w,1,d)
 return o
}

// Al llevar algo en primera persona se conserva la vista y el control
// del jugador. Dejar libre la mitad superior para correr hacia el coche.
export function carrier(parent){
 const hands=attach(parent,baseGroup('Transporte'))
 for(const side of [-1,1]){
  const glove=attach(hands,piece('Guante de faena',({rod,oval})=>{
   rod(0x453526,0,-.17,.265,0,-.025,.035,.063)
   rod(0xd49d54,0,-.045,.062,0,-.012,.025,.073)
   oval(0xb87531,0,0,0,.068,.045,.086,.37)
   for(let i=0;i<4;i++)oval(0xe4aa5a,.037-i*.024,.037,-.046,.014,.042,.026,-.57)
   oval(0xe4a456,-.057,.027,.02,.026,.039,.037,.32)
  }))
  glove.scale.x=side
 }
 return hands
}
export function carry(hands,p,t,width,h,depth){
 hands.position.set(p.x,p.y+eyeHeight(p),p.z)
 hands.rotation.set(p.pitch||0,p.yaw||0,0,'YXZ')
 const walk=Math.min(1,Math.hypot(p.vx||0,p.vz||0)/4)
 hands.translateX(walk*.023*Math.cos(8*t))
 hands.translateY(-h+.009*Math.sin(3*t)+walk*.022*Math.sin(16*t))
 hands.translateZ(-depth)
 for(let i=0;i<2;i++)hands.children[i].position.x=(i?1:-1)*width
}
