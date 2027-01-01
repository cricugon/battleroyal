import * as T from 'three'
import {machineParts} from './machineParts.js'
import {closedHand,guardSleeve} from './firstPersonGloves.js'
import {woodTrees,HIT_MS,CHOP_MS} from './shared/poplar.js'
import {chainsawModel,sawStroke,sawGrips} from './chainsawModel.js'
import {pickaxeModel} from './quarryModel.js'
import {pickTarget} from './shared/quarry.js'

const {PI,sin,cos,max}=Math
const {smoothstep:step,clamp}=T.MathUtils
let hatchet

// Proporciones en mm para las piezas. Los actores y el punto de contacto
// trabajan en metros, con la empuñadura en el origen y el filo hacia -Z.
function forge(){
 const {part,rod,box,join}=machineParts()
 const iron=0x46525c,steel=0x81949e,edge=0xdce9ec,brass=0xe6a447
 const leather=0x522d21,wood=0xb96b32
 const sections=[[-105,17,5],[-99,22,4],[-87,23,3],[-66,17,1],[74,17,0],[104,17,-2],
  [228,18,-6],[365,17,-3],[448,16,2],[516,20,3],[555,21,0],[645,21,0]]
 for(let i=1;i<sections.length;i++){
  const [a,r,z]=sections[i-1],[b,s,w]=sections[i]
  const g=new T.CylinderGeometry(s,r,b-a,16).scale(.81,1,1.11)
  const p=g.attributes.position
  for(let j=0;j<p.count;j++)p.setZ(j,p.getZ(j)+(p.getY(j)>0?w:z))
  part(g,i<5?leather:wood,0,(a+b)*.5,0)
 }
 // Vetas que siguen la curva del fresno y vuelta de cuero en la base.
 for(let j=0;j<13;j++){
  const a=2*PI*j/13,x=cos(a)*.808,z=sin(a)*1.103
  for(let i=5;i<10;i++){
   const [u,r,b]=sections[i-1],[v,s,c]=sections[i]
   rod(j%3?0x985026:0xdd9958,x*r,u,b+z*r,x*s,v,c+z*s,j%2?.55:.88,4)
  }
 }
 for(let i=0;i<13;i++)part(new T.CylinderGeometry(17.7,17.7,3,16).scale(.81,1,1.1).rotateX(.19),
  0x825039,0,-66+i*11,0)
 for(const [y,r,h,c] of [[-89,23,6,brass],[77,18,5,brass],[510,21,6,brass],
  [533,22,38,iron],[541,22.5,4,steel],[556,23,8,brass],[644,22,4,wood]]){
  part(new T.CylinderGeometry(r,r,h,18).scale(.85,1,1.15),c,0,y,y<0||y===510?3:0)
 }
 box(iron,0,599,11,54,79,98,6)
 box(steel,0,599,58,51,75,13,3)
 box(0xe4b04e,0,646,0,5,3,32,1)
 const blade=new T.Shape()
 blade.moveTo(-2,35).lineTo(69,43).quadraticCurveTo(120,49,139,70)
  .quadraticCurveTo(163,0,138,-81).quadraticCurveTo(117,-72,88,-49)
  .quadraticCurveTo(73,-32,23,-34).lineTo(-2,-34).closePath()
 const bevel=new T.Shape()
 bevel.moveTo(132,63).lineTo(145,76).quadraticCurveTo(177,4,144,-88)
  .lineTo(130,-77).quadraticCurveTo(154,0,132,63)
 function cheek(shape,c,d){
  const g=new T.ExtrudeGeometry(shape,{depth:d,bevelSegments:2,bevelSize:1.6,bevelThickness:2,curveSegments:12})
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const width=1-.86*clamp((p.getX(i)-26)/135,0,1)
   p.setZ(i,(p.getZ(i)-d/2)*width)
  }
  g.computeVertexNormals()
  part(g.rotateY(PI/2),c,0,596,0)
 }
 cheek(blade,0x596a74,41)
 cheek(bevel,edge,43)
 for(const y of [580,617]){
  rod(0x263344,-27.5,y,6,27.5,y,6,7,12)
  rod(brass,-29,y,6,29,y,6,4.6,12)
 }
 const mesh=new T.Mesh(join().scale(.001,.001,.001),
  new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.48}))
 mesh.name='Hacha de Axel'
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}

export function axeModel(){
 hatchet??=forge()
 return hatchet.clone()
}

export function createAxeView(camera){
 const root=new T.Group(),axe=axeModel(),right=closedHand(true),left=right.clone()
 const arm=guardSleeve(),other=arm.clone(),palm=new T.Vector3(),elbow=new T.Vector3()
 const back=new T.Vector3(0,0,1),tip=new T.Vector3(),target=new T.Vector3(),inverse=new T.Quaternion()
 root.name='Tala en primera persona'
 root.visible=false
 root.add(axe,right,left,arm,other)
 camera.add(root)
 let saw,pick
 function sleeveToElbow(hand,sleeve,side,span){
  sleeve.position.copy(hand.position)
  elbow.set(side*.28*span,-.38,-.045).sub(hand.position)
  sleeve.scale.set(side*.001,.001,max(.00079,elbow.length()/440))
  sleeve.quaternion.setFromUnitVectors(back,elbow.normalize())
  sleeve.rotateZ(hand.rotation.z*.59)
 }
 function grasp(hand,sleeve,side,along,span){
  hand.scale.set(side*.001,.001,.001)
  hand.quaternion.copy(axe.quaternion)
  hand.rotateY(side>0?.29:-1.84)
  hand.position.copy(palm.set(0,along,0).applyQuaternion(axe.quaternion)).add(axe.position)
  hand.translateZ(.057)
  sleeveToElbow(hand,sleeve,side,span)
 }
 function gripSaw(hand,sleeve,side,span){
  const {point,rotation}=sawGrips[side>0?0:1]
  hand.scale.set(side*.001,.001,.001)
  hand.quaternion.copy(saw.quaternion).multiply(rotation)
  hand.position.copy(point).applyQuaternion(saw.quaternion).add(saw.position)
  hand.translateZ(.06)
  sleeveToElbow(hand,sleeve,side,span)
 }
 function cut(t,p,span){
  if(!saw){
   saw=chainsawModel()
   root.add(saw)
  }
  saw.visible=true
  const {ready,bite,sweep,rev}=sawStroke(saw,t)
  const tree=woodTrees[p.swing.id]
  const depth=1.07+.32*(1-span)
  const scale=tree?clamp((Math.hypot(p.x-tree.x,p.z-tree.z)-.13)/depth,.34,1):1
  root.scale.setScalar(scale)
  target.set(0,-.2,-depth)
  if(tree){
   inverse.copy(camera.quaternion).invert()
   tip.set(tree.x,tree.y+1.28,tree.z).sub(camera.position).applyQuaternion(inverse)
   if(tip.z<-.1){
    target.x=clamp(-tip.x/tip.z,-.29*span,.29*span)
    target.y=clamp(-tip.y/tip.z,-.26,.06)
   }
  }
  // Primero se alza la máquina, después la espada cruza la corteza de
  // derecha a izquierda. En vertical la empuñadura queda más centrada.
  saw.rotation.x=.18+(.11+target.y)*bite+rev
  saw.rotation.y=(.86-.12*sweep)*span*span-target.x*.94
  saw.position.set(.32*span,-.26-.91*(1-ready),-.51)
  tip.set(.064,.046-.14*sweep,-.62).applyQuaternion(saw.quaternion)
  saw.position.lerp(target.sub(tip),bite)
  saw.position.y+=rev*.42
  gripSaw(right,arm,1,span)
  gripSaw(left,other,-1,span)
 }
 // La mano de arriba se desliza por el mango en el descenso. Al llegar
 // al árbol se frena en seco y cuesta un instante desencajar la hoja.
 function pose(progress,p){
  root.visible=progress!=null
  if(!root.visible)return
  const t=clamp(progress,0,1),contact=HIT_MS/CHOP_MS
  const span=clamp(camera.aspect*.82,.36,1),narrow=(1-span)*1.56
  const mining=p?.swing?.pickaxe
  if(mining&&!pick){
   pick=pickaxeModel()
   root.add(pick)
  }
  if(pick)pick.visible=!!mining
  axe.visible=!mining&&!p?.swing?.chainsaw
  if(p?.swing?.chainsaw)return cut(t,p,span)
  if(saw)saw.visible=false
  const load=step(t,0,.27),down=step(t,.255,contact)
  const wind=load*(1-down),hit=clamp((t-.25)/(contact-.25),0,1)**2*(1-step(t,.6,.94))
  const pull=step(t,.58,.73)-step(t,.73,1),drop=1-step(t,0,.13)+step(t,.86,1)
  const kick=max(0,t-contact)
  const recoil=sin(kick*92)*Math.exp(-kick*24)
  const tree=mining?pickTarget(p.z):woodTrees[p?.swing?.id??p?.chop?.id]
  const scale=tree?clamp((Math.hypot(p.x-tree.x,p.z-tree.z)-.19)/1.07,.31,.75):.75
  root.scale.setScalar(scale)
  // En vertical, girar los hombros hacia dentro para que los dos puños
  // entren en el encuadre sin alterar el punto de contacto del filo.
  axe.rotation.set(-.94+.37*wind-(.39-.13*narrow)*hit+.12*pull+.026*recoil,
   (.11+.145*hit-.21*wind)*span-.385*hit*narrow,.12+(.17-.07*narrow)*hit-.31*wind+.1*pull,'YXZ')
  axe.rotateY(.56-.23*wind+.24*hit)
  axe.position.set(span*(.197+.09*wind)-.038*narrow*wind+.21*pull,
   -.223+(.21-.05*narrow)*wind+.116*pull-1.11*drop,-.427+.067*wind+.147*pull)
  if(hit){
   target.set(0,-.176,-1.045)
   if(tree){
    // Proyectar el centro del tronco, conservando el tamaño de las manos
    // cuando el jugador mira desde el móvil o se acerca a la corteza.
    inverse.copy(camera.quaternion).invert()
    const yaw=p.yaw??0
    tip.set(tree.x+.17*sin(yaw),tree.y+1.28,tree.z+.17*cos(yaw)).sub(camera.position).applyQuaternion(inverse)
    if(tip.z<-.1){
     target.x=clamp(-tip.x/tip.z,-.49*span,.49*span)
     target.y=clamp(-tip.y/tip.z,-.52,.25)
    }
   }
   tip.set(0,mining?.5435:.596,mining?-.292:-.161).applyQuaternion(axe.quaternion)
   axe.position.lerp(target.sub(tip),hit)
  }
  if(mining){
   pick.position.copy(axe.position)
   pick.quaternion.copy(axe.quaternion)
  }
  grasp(right,arm,1,0,span)
  grasp(left,other,-1,.218+.097*wind-.091*hit,span)
 }
 return pose
}
