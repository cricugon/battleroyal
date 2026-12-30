import * as T from 'three'
import {machineParts} from './machineParts.js'
import {createMonteroModel} from './monteroModel.js'
import {contactMaterial} from './traffic.js'
import {truckCapacity,hitchDistance,trailerAxle,trailerLength,trailerWidth} from './shared/woodTruck.js'

const {sin,cos,PI,atan2,min,max}=Math
const wheelR=.31,track=trailerWidth/2-.095,width=trailerWidth/2-.19,end=trailerLength/2
const floor=.574,ball=.397
const iron=0x323837,steel=0xa0a7a5,green=0x405744,rubber=0x20201f,amber=0xf49b1b
const enamel=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.58})
const bark=new T.MeshStandardMaterial({vertexColors:true,roughness:.95})
const lens=new T.MeshBasicMaterial({vertexColors:true})
const columns=10,rows=5,layers=5,pieces=columns*rows*layers

function build(){
 const {part,rod,box,join}=machineParts()
 // Baca de trabajo, pala abrazada al lateral, franjas y encina en las puertas.
 for(const side of [-1,1]){
  const x=side*.646
  for(const z of [-1.52,-.72,.1])rod(iron,x,1.88,z,x,2.035,z,.024)
  rod(iron,x,2.035,-1.54,x,2.035,.13,.025)
  for(const z of [-1.525,.12])box(iron,0,side>0?1.935:2.035,z,1.34,.042,.04)
  box(0xe5ca89,.849*side,.747,.106,.007,.041,1.196)
  box(0xe5ca89,.84*side,.747,-1.17,.007,.041,1.308)
  const d=.856*side
  box(0xe5ca89,d,.85,.207,.012,.113,.025)
  for(const [z,y,r] of [[.207,.972,.068],[.14,.943,.054],[.28,.94,.055]]){
   rod(0xe5ca89,d-.008,y,z,d+.008,y,z,r,9)
  }
 }
 for(let z=-1.24;z<.1;z+=.29)box(iron,0,1.914,z,1.34,.033,.052)
 rod(0xac733e,.682,1.98,-1.38,.682,1.98,-.157,.027)
 box(steel,.68,1.981,-.045,.047,.18,.255,.016)
 for(const z of [-1.29,-.44])box(rubber,.676,1.982,z,.078,.147,.05)
 for(const x of [-.47,.47]){
  box(iron,x,1.998,.149,.207,.133,.107,.026)
  box(0xffedb5,x,2.006,.21,.168,.085,.014)
 }
 const rack=join()
 // La rótula y el bastidor quedan fijos a la suspensión, no a la chapa.
 box(iron,0,.298,-2.05,.091,.088,.69)
 rod(steel,0,.302,-hitchDistance,0,ball,-hitchDistance,.028)
 part(new T.SphereGeometry(.055,10,7),steel,0,ball,-hitchDistance)
 const pin=join()
 // Lanza en A con palanca, traviesas, eje y ballestas.
 for(const s of [-1,1]){
  rod(green,s*.56,.436,.98,0,ball,trailerAxle-.08,.047)
  box(iron,s*.527,.43,0,.072,.103,2*end)
  for(let i=0;i<3;i++)box(iron,s*.586,.343+i*.023,0,.072,.023,.55+.13*i)
 }
 rod(steel,0,ball,trailerAxle-.31,0,ball,trailerAxle,.064)
 rod(iron,0,ball+.04,trailerAxle-.07,0,ball+.137,trailerAxle-.23,.019)
 rod(iron,-track,wheelR,0,track,wheelR,0,.056)
 for(const z of [-end,0,end])box(iron,0,.465,z,2*width,.083,.061)
 for(let n=0;n<10;n++)box(n%2?0x825532:0x93643d,(n-4.5)*width*.2,floor-.04,0,width*.2-.004,.08,2*end)
 // Tablas entre montantes, guardabarros plegados, cierres y catadióptricos.
 for(const s of [-1,1]){
  const x=width*s,ax=track*s
  for(let j=0;j<3;j++){
   box([0x996c42,0xba8853,0xa57547][j],x,.654+j*.128,0,.044,.116,2*end)
   box(steel,0,.654+j*.128,end*s,2*width,.095,.034)
  }
  for(const y of [.544,.99]){
   box(green,x,y,0,.071,.073,2*end+.06)
   box(green,0,y,end*s,2*width,.073,.059)
  }
  for(const z of [-end,-.53,.53,end]){
   box(green,x,.91,z,.084,.813,.061)
   box(steel,x,1.32,z,.09,.024,.067)
   for(const y of [.64,.897])rod(steel,x,y,z,x+s*.054,y,z,.014)
  }
  for(const t of [-1,1]){
   box(amber,x+s*.044,.544,t*1.1,.017,.056,.125)
   box(green,ax,.55,t*.362,.207,.036,.375,0,t*.73)
  }
  box(green,ax,.665,0,.208,.052,.517)
  box(rubber,ax,.275,-.48,.183,.291,.019)
  box(iron,s*.48,.509,-end-.055,.354,.17,.062,.015)
  box(0xb32218,s*.444,.518,-end-.09,.233,.113,.019)
  box(amber,s*.598,.518,-end-.09,.062,.113,.019)
  box(iron,s*.596,.953,-end-.049,.182,.056,.038)
  box(steel,s*.591,.956,-end-.077,.131,.021,.036)
  // Los reflectores triangulares miran hacia atrás.
  part(new T.CylinderGeometry(.104,.104,.026,3).rotateX(PI/2).rotateZ(PI),0xac2118,s*.44,.788,-end-.04)
 }
 const frame=join()
 for(const s of [-1,1])box(0xff3926,s*.444,.518,-end-.103,.218,.101,.012)
 const brakes=join()
 const disc=(color,r,w,x)=>part(new T.CylinderGeometry(r,r,w,22).rotateZ(PI/2),color,x,0,0)
 disc(rubber,wheelR,.149,0)
 part(new T.TorusGeometry(.24,.063,7,24).rotateY(PI/2),rubber,.019,0,0)
 disc(steel,.174,.022,.077)
 disc(iron,.065,.044,.081)
 for(let j=0;j<8;j++){
  const a=j*PI/4
  rod(iron,.086,.117*cos(a),.117*sin(a),.091,.117*cos(a),.117*sin(a),.024)
 }
 const wheel=join()
 // Todas las trozas comparten geometría. La testa clara y la médula
 // sobresalen de la corteza por ambos extremos.
 rod(0x926746,0,0,-.238,0,0,.238,.066,9)
 for(const s of [-1,1]){
  rod(0xffdc9b,0,0,s*.237,0,0,s*.24,.056,9)
  rod(0xc89359,0,.006,s*.239,0,.006,s*.242,.029,9)
 }
 const log=join()
 for(const z of [-.8,.8]){
  box(amber,0,1,z,1.556,.025,.048)
  for(const s of [-1,1])box(amber,.778*s,.5,z,.021,1,.048)
 }
 return {rack,pin,frame,wheel,brakes,log,belts:join(),shade:contactMaterial(true,0)}
}

function cargo(){
 const logs=new T.InstancedMesh(shape.log,bark,pieces),m=new T.Object3D()
 logs.name='Leña de chopo'
 logs.castShadow=logs.receiveShadow=true
 for(let i=0;i<pieces;i++){
  const row=Math.floor(i/columns)%rows,layer=Math.floor(i/(columns*rows))
  // Del centro hacia los laterales, empezando por la compuerta del carro.
  const col=(i%2?1:-1)*(.5+Math.floor(i%columns/2))
  m.position.set(col*.136+.023*(layer%2?1:-1),floor+.068+layer*.128+.004*sin(3*i),
   (row-2)*.516+.017*cos(i*9))
  m.rotation.set(.019*sin(i),.022*cos(i*1.2),i*2.39)
  m.scale.set(.962+.055*sin(i*7),1,.985+.029*cos(i*3))
  m.updateMatrix()
  logs.setMatrixAt(i,m.matrix)
  logs.setColorAt(i,new T.Color().setScalar(.69+.3*sin(i*8)))
 }
 logs.computeBoundingSphere()
 return logs
}

let shape
export function createWoodTruck(){
 shape??=build()
 const car=createMonteroModel(true)
 function mount(node,geometry,name,material=enamel){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.castShadow=mesh.receiveShadow=material!==lens
  node.add(mesh)
  return mesh
 }
 mount(car.children[0],shape.rack,'Baca de trabajo')
 mount(car,shape.pin,'Bola de enganche')
 const cart=mount(car,shape.frame,'Remolque de leña')
 const tyres=[1,-1].map(s=>{
  const tyre=mount(cart,shape.wheel,'Rueda del remolque')
  tyre.position.set(track*s,wheelR,0)
  tyre.scale.x=s
  return tyre
 })
 mount(cart,car.userData.trailerPlate,'Matrícula').position.set(0,.499,-end-.06)
 const brakes=mount(cart,shape.brakes,'Luz de freno',lens)
 const belts=mount(cart,shape.belts,'Cinchas')
 belts.position.y=floor
 const logs=cargo()
 cart.add(logs)
 const pivot=new T.Vector3(),arm=new T.Vector3(),angle=new T.Euler(),orientation=new T.Quaternion()
 let shade,prevX,prevZ,prevYaw
 function tow(vehicle,ground,shadow,motion){
  if(!car.visible)return
  const yaw=vehicle.trailerYaw??vehicle.yaw,u=sin(yaw),v=cos(yaw)
  const hitch=pivot.set(0,ball,-hitchDistance)
  arm.copy(hitch).applyQuaternion(car.quaternion).add(car.position)
  const x=arm.x-u*trailerAxle,z=arm.z-v*trailerAxle
  const left=ground(x-track*v,z+track*u),right=ground(x+track*v,z-track*u)
  // La pendiente se mide entre el eje y la bola, con balanceo independiente
  // del coche. Aplicar el giro alrededor de la bola evita huecos al coronar.
  const pitch=atan2((left+right)*.5-.023+ball-arm.y,trailerAxle)
  angle.set(pitch,yaw,atan2(right-left,2*track),'YXZ')
  cart.quaternion.copy(car.quaternion).invert().multiply(orientation.setFromEuler(angle))
  cart.position.copy(hitch).sub(arm.set(0,ball,trailerAxle).applyQuaternion(cart.quaternion))
  if(!shade){
   shade=new T.Mesh(shadow.geometry,shape.shade)
   shade.raycast=()=>{}
   shade.position.y=.052
   shade.scale.set(3.72,1,4.35)
   cart.add(shade)
  }
  shade.visible=shadow.visible
  // El neumático interior recorre menos distancia al tomar una curva.
  // La carga o el salto de mapa no deben hacer girar el eje en parado.
  if((x-prevX)**2+(z-prevZ)**2<36){
   const travel=(x-prevX)*u+(z-prevZ)*v,turn=sin(yaw-prevYaw)
   for(const tyre of tyres)tyre.rotation.x+=(travel-turn*tyre.position.x)/wheelR
  }
  prevX=x;prevZ=z;prevYaw=yaw
  brakes.visible=motion.driver!=null&&motion.brake>.28
  logs.count=min(pieces,Math.ceil((vehicle.logs||0)*pieces/truckCapacity))
  logs.visible=logs.count>0
  belts.visible=logs.count>columns*rows
  belts.scale.y=.035+Math.ceil(logs.count/(columns*rows))*.128
 }
 Object.assign(car.userData,{tow,removeTrailer:()=>logs.dispose()})
 return car
}
