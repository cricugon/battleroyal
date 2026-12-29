import * as T from 'three'
import {machineParts} from './machineParts.js'
import {SAW_HIT_MS,SAW_MS} from './shared/poplar.js'

const {PI,sin,cos,min}=Math
const step=T.MathUtils.smoothstep
const orange=0xf66b16,shade=0xb93709,cream=0xefe9d4,black=0x181e23,grey=0x39464d,steel=0x9cadb3
const barX=.064,barY=-.025,start=.289,end=.715,r=.049,run=end-start,arc=PI*r
const links=54,loop=2*(run+arc)
const part=new T.Object3D()
let prototype

// Centros del gatillo y del asa transversal, en metros. Las dos vistas
// usan las mismas referencias en lugar de animar las manos por separado.
function grip(x,y,z,rx,ry,rz){
 const rotation=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'XZY'))
 return {point:new T.Vector3(x,y,z),rotation}
}
export const sawGrips=[grip(0,0,0,-.34,-.53,0),grip(-.026,.155,-.242,0,-.64,-PI/2)]

function forge(){
 const root=new T.Group()
 root.name='Motosierra'
 const {part,rod,box,join}=machineParts()
 const finish=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.48})
 // Motor, depósito inferior, carenado superior y ranuras de refrigeración.
 box(black,0,-24,-201,166,135,229,22)
 box(orange,0,-62,-189,169,72,232,18)
 box(cream,0,-83,-170,172,26,197,10)
 box(shade,0,40,-189,159,47,218,14)
 box(orange,0,59,-195,160,63,211,20)
 box(orange,0,18,-99,128,100,47,13)
 box(black,0,43,-75,93,15,7,3)
 box(0xe23121,25,43,-70,24,12,10,3)
 for(let i=0;i<8;i++){
  box(black,0,90,-206-i*9,108,3,4)
  box(shade,0,90,-204-i*9,108,4,2)
 }
 // Tapón de servicio y placa con tres chevrones en la tapa del filtro.
 rod(shade,-29,88,-155,-29,94,-155,27,18)
 rod(black,-29,94,-155,-29,99,-155,22,18)
 box(grey,-29,100,-155,36,8,8,3)
 box(black,29,91,-155,47,4,68,2)
 for(let i=0;i<3;i++)for(const s of [-1,1]){
  const z=-137-i*16
  rod(i===2?orange:cream,29,93,z-6,29+s*15,93,z+2,3,4)
 }
 for(const side of [-1,1]){
  box(black,side*67,-3,-102,28,64,23,7)
  for(let i=0;i<6;i++)box(orange,side*67,-25+i*9,-90,26,4,4)
  for(const z of [-119,-276])rod(steel,side*60,81,z,side*60,91,z,4,6)
 }
 // Tapa de arranque con rejilla radial, tirador y tapón estriado.
 rod(black,-82,-13,-203,-97,-13,-203,83,28)
 rod(orange,-96,-13,-203,-102,-13,-203,79,28)
 rod(grey,-101,-13,-203,-104,-13,-203,63,28)
 for(let i=0;i<16;i++){
  const a=i*PI/8
  rod(orange,-105,-13+27*cos(a),-203+27*sin(a),-105,-13+65*cos(a+.26),-203+65*sin(a+.26),3,5)
 }
 rod(orange,-105,-13,-203,-110,-13,-203,31,20)
 rod(cream,-110,-13,-203,-111,-13,-203,22,18)
 box(black,-85,56,-153,19,37,17,5)
 box(grey,-85,77,-153,29,18,65,7)
 rod(black,-80,-49,-110,-103,-49,-110,18,16)
 box(grey,-104,-49,-110,8,7,31,2,.4)
 // Embrague claro con tuercas y filete naranja.
 box(cream,88,-25,-221,44,114,208,22)
 box(orange,110,-4,-223,4,15,145,2)
 for(const z of [-246,-286]){
  rod(black,109,-35,z,112,-35,z,12,12)
  rod(steel,111,-35,z,121,-35,z,9,6)
 }
 for(let i=0;i<5;i++)box(grey,110,-47,-147-11*i,3,26,5,0,-.25)
 // Gatillo, protector trasero y puño de goma.
 box(cream,0,-85,-34,94,23,211,10)
 rod(grey,0,-83,46,0,-59,21,19)
 rod(orange,0,50,-18,0,48,-91,20)
 rod(black,0,-62,22,0,59,-21,18,14)
 for(let i=-5;i<=5;i++)rod(grey,0,i*10,-i*3.54,0,i*10+2,-i*3.54-.71,18.6,12)
 box(shade,0,23,-26,13,35,18,5,-.34)
 // Asa tubular envolvente y freno de cadena perforado.
 const rail=new T.CatmullRomCurve3([[-60,-78,-259],[-131,-49,-251],[-132,116,-243],
  [-111,153,-242],[-74,155,-242],[71,155,-242],[102,138,-241],[110,54,-236],[63,17,-241]]
  .map(v=>new T.Vector3(...v)))
 part(new T.TubeGeometry(rail,40,14,10,false),black,0,0,0)
 rod(grey,-94,155,-242,67,155,-242,15,14)
 for(const x of [-97,68])rod(orange,x,155,-242,x+5,155,-242,16,12)
 box(black,0,163,-324,208,19,15,5)
 box(black,0,111,-309,199,24,18,6)
 for(const x of [-88,-41,6,53,88])box(grey,x,137,-316,15,51,13,3,-.31)
 for(const x of [-84,84])rod(black,x,110,-309,x,26,-262,11)
 for(let i=0;i<5;i++)part(new T.ConeGeometry(12,30,4).rotateX(-PI/2),steel,40,i*28-64,-325)
 // Espada con canto, dos caras de acero, nariz redonda y remaches.
 function plate(radius,width,color){
  const s=new T.Shape(),a=start*1000,b=end*1000
  s.moveTo(a,radius).lineTo(b,radius).absarc(b,0,radius,PI/2,-PI/2,true)
   .lineTo(a,-radius).absarc(a,0,radius,-PI/2,PI/2,true)
  const g=new T.ExtrudeGeometry(s,{depth:width,curveSegments:12,bevelEnabled:false})
  part(g.translate(0,0,-width/2).rotateY(PI/2),color,barX*1000,barY*1000,0)
 }
 plate(48,9,black)
 plate(44,10,steel)
 plate(39,11,0xd7dedd)
 for(const side of [-1,1]){
  const x=64+side*6
  box(grey,x,-28,-494,1,7,200)
  box(orange,x,-16,-494,1,7,200)
  for(const z of [-628,-639,-650])box(grey,x,-22,z,1,25,6,0,-.36)
  rod(grey,x,-25,-715,x+side*2,-25,-715,9,12)
  for(let i=0;i<5;i++){
   const y=-25+22*sin(i*2*PI/5),z=-715+22*cos(i*2*PI/5)
   rod(steel,x,y,z,x+side*2,y,z,3,8)
  }
 }
 const casing=new T.Mesh(join().scale(.001,.001,.001),finish)
 casing.name='Motor y espada'
 casing.castShadow=casing.receiveShadow=true
 // Una instancia por eslabón, incluidas las cuchillas que rodean la punta.
 box(grey,0,0,0,12,8,17)
 box(0xe1e7e4,0,5,-3,14,5,9,0,-.33)
 rod(steel,-7,-1,4,7,-1,4,2.4,6)
 const chain=new T.InstancedMesh(join().scale(.001,.001,.001),finish,links)
 chain.name='Cadena'
 const chips=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial(),52)
 chips.name='Virutas'
 for(let i=0;i<chips.count;i++)chips.setColorAt(i,new T.Color([0xffdb94,0xeca863,0xbc7540][i%3]))
 for(const mesh of [chain,chips]){
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
 }
 root.add(casing,chain,chips)
 return root
}

export function chainsawModel(){
 prototype??=forge()
 return prototype.clone()
}

// Recorrer la espada a velocidad continua incluso al recibir tarde el gesto.
// Cada máquina conserva sus propias matrices, nunca las de otro jugador.
export function sawStroke(tool,t){
 const [,chain,chips]=tool.children
 const hit=SAW_HIT_MS/SAW_MS,time=t*SAW_MS/1000
 const ready=step(t,0,.2)*(1-step(t,hit+.035,1))
 const bite=step(t,.16,.28)*(1-step(t,hit,hit+.09))
 const sweep=step(t,.21,hit)
 const rev=sin(time*113)*.004+sin(time*65)*.002
 const travel=.19*time+(.85*min(time,SAW_HIT_MS/1000))
 for(let i=0;i<links;i++){
  const d=(i*loop/links+travel)%loop
  const back=d>=run+arc,u=back?d-run-arc:d
  const a=(back?PI:0)+Math.max(0,u-run)/r
  part.position.set(barX,barY+r*cos(a),-(back?end-min(run,u):start+min(run,u))-r*sin(a))
  part.rotation.set(-a,0,0)
  part.updateMatrix()
  chain.setMatrixAt(i,part.matrix)
 }
 chain.instanceMatrix.needsUpdate=true
 // El serrín sale en abanico hacia atrás desde la cara de corte.
 chips.count=0
 for(let i=0;i<52;i++){
  const age=(time+i*.379)%.53,born=time-age
  if(born<.51||born>SAW_HIT_MS/1000)continue
  const size=(.003+.002*(i%4))*min(1,(.53-age)*12,age*40)
  part.position.set(barX+age*(.49+.96*sin(i*4.3))-4.9*age*age,
   barY-.05+age*(.35+.91*sin(i*2.7)),-.563+.05*cos(i)+age*(.86+.44*cos(3*i)))
  part.rotation.set(i+age*35,i*5+age*12,i-age*23)
  part.scale.set(size,.42*size,2.1*size)
  part.updateMatrix()
  chips.setMatrixAt(chips.count++,part.matrix)
 }
 part.scale.setScalar(1)
 if(chips.count)chips.instanceMatrix.needsUpdate=true
 tool.rotation.set(.08*ready-.34*(1-ready)+rev,.24+.19*sweep,1.49*ready+.02+rev*1.6,'YXZ')
 return {ready,bite,sweep,rev}
}
