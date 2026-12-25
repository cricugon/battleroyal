import * as T from 'three'
import {barPoint,barTables,boardX} from './shared/barNuevo.js'
import {partySeconds} from './shared/corderoStory.js'
import {makePerson} from './models.js'
import {machineParts} from './machineParts.js'
import {face,lips,narrow,pulse,reach,setAt,shot,stand} from './fiestaMotion.js'
import {createCharanga} from './corderoBand.js'

const {PI,sin,cos}=Math
const {smoothstep:step,lerp:mix}=T.MathUtils
export const salon=barPoint(0,0)
// Integrar por tramos para conservar la fase del baile al cambiar el tempo.
const rhythm=t=>PI/30*(142*t-12*Math.max(0,t-36)+9.5*Math.max(0,t-66))

function decorations(group){
 const colors=[0xffd269,0xd63153,0xfff0b2,0x259c9c,0x5daaf1]
 const {part,rod,join}=machineParts()
 const pennant=new T.Shape([new T.Vector2(-.107,0),new T.Vector2(0,-.17),new T.Vector2(.107,0)])
 for(const z of [-.54,-3.061,-5.22,-7.33]){
  let y=2.899
  for(let i=0;i<38;i++){
   const h=2.899-.202*Math.abs(sin((i+1)*PI/19)),x=-3.64+i*.27
   rod(0x513527,x,y,z,x+.27,h,z,.006)
   if(z!==-3.061||Math.abs(x-3.2)>1.81){
    part(new T.ShapeGeometry(pennant).rotateY(.34*sin(i*7)),colors[i%5],x+.134,(y+h)/2,z)
    if(i%2)part(new T.SphereGeometry(.029,7,5),0xfff0af,x,h-.035,z)
   }
   y=h
  }
 }
 const flags=new T.Mesh(join(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 group.add(flags)
 const cloth=document.createElement('canvas'),g=cloth.getContext('2d')
 cloth.width=1024;cloth.height=128
 g.fillStyle='#153e78';g.fillRect(0,0,1024,128)
 g.lineWidth=5;g.strokeStyle='#ffcb53';g.strokeRect(4,4,1016,120)
 g.textAlign='center';g.fillStyle='#fff5ca';g.font='italic bold 75px Georgia'
 g.fillText('San Antonio  ·  Robledo',512,86,749)
 for(const x of [78,946]){
  g.fillStyle='#e1434c'
  for(let i=0;i<4;i++){
   g.beginPath();g.arc(x+19*sin(i*PI/2),64+19*cos(i*PI/2),22,0,2*PI);g.fill()
  }
  g.fillStyle='#ffbf4b';g.beginPath();g.arc(x,64,14,0,2*PI);g.fill()
 }
 const map=new T.CanvasTexture(cloth)
 map.colorSpace=T.SRGBColorSpace
 const banner=new T.Mesh(new T.PlaneGeometry(3.41,.397),new T.MeshBasicMaterial({map}))
 setAt(banner,3.35,2.722,-3.034,0)
 group.add(banner)
 const n=137,confetti=new T.InstancedMesh(new T.PlaneGeometry(.025,.055),new T.MeshBasicMaterial({side:T.DoubleSide}),n)
 const particle=new T.Object3D()
 group.add(confetti)
 confetti.frustumCulled=false
 for(let i=0;i<n;i++)confetti.setColorAt(i,new T.Color(colors[i%colors.length]))
 part(new T.CylinderGeometry(.039,.032,.119,14),0xde8111,0,0,0)
 rod(0xfff0bb,0,.045,0,0,.061,0,.039,12)
 const pint=join(),glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.26})
 function cup(person){
  const beer=new T.Mesh(pint,glass)
  person.userData.joints.Spine2.add(beer)
  return beer
 }
 function update(t){
  // Dos lanzamientos breves y una lluvia final, sin papel en el suelo del bar real.
  const start=t>82?82:t>49?49:5
  confetti.visible=t>=start&&t-start<7.5
  if(!confetti.visible)return
  for(let i=0;i<n;i++){
   const age=t-start-(i%21)*.159
   const x=-1.05+(i*.388%1)*7.21+.218*sin(i+age*3)
   const z=-.58-(i*.537%1)*5.73+.178*cos(age*4+i)
   particle.position.set(x,2.946-age*(.737+.14*sin(i)),z)
   particle.rotation.set(i+t,-age*6+i,age*3.1)
   particle.updateMatrix()
   confetti.setMatrixAt(i,particle.matrix)
  }
  confetti.instanceMatrix.needsUpdate=true
 }
 return {cup,update,dispose(){
  for(const node of [flags,banner,confetti]){node.geometry.dispose();node.material.dispose()}
  map.dispose();pint.dispose();glass.dispose();confetti.dispose()
 }}
}

const lip=new T.Vector3()
function toast(b,cup,t){
 const k=pulse(t%9.57,2.1,2.92,4.52,5.19)
 b.Head.rotateX(-.29*k)
 lips(b,lip)
 const r=-.82*k
 cup.rotation.x=r
 const p=cup.position
 p.set(mix(-.29,lip.x,k),mix(-.134,lip.y-.061*cos(r),k),mix(.29,lip.z-.063*sin(r)+.016,k))
 reach(b,-1,p.x-.024,p.y,p.z)
}

// Los dos de las mesas alternan palmas, pasos de lado, rodilla en alto y
// una vuelta. Las manos se quedan por debajo de las vigas del falso techo.
function dance(guest,t,phase){
 const {person,index:i,x,yaw,action,cup}=guest
 const up=action==='table',q=phase+.15*sin(i*1.03)
 const beat=cos(q),sway=sin(q*.5+i*.63),jump=.5-.5*beat
 const change=up?pulse((t+i*3)%17,4,5,10,11):0
 const clap=action==='clap'?1:up?pulse((t+i*2.7)%17,11,12,16,16.9):0
 const spin=up?step(t,29+i*1.92,30.77+i*1.92)+step(t,72-i*1.8,73.85-i*1.8):0
 const finish=step(t,partySeconds-2,partySeconds-.56)
 person.position.x=x+.061*sway
 person.rotation.y=yaw+.16*sway+2*PI*spin
 const b=stand(person,t)
 b.Pelvis.position.y-=(up?.046:.022)*jump
 b.Spine.rotateZ((up?.171:.091)*sway)
 b.Spine2.rotateY(.13*sin(q*.5+i))
 b.Head.rotateX(.066*beat-(up?.005:.108))
 b.Head.rotateZ(-.07*sway)
 face(b,t,.8,1)
 for(const s of [-1,1]){
  const arm=s>0?'L_':'R_'
  const lift=change*Math.max(0,s*sin(q*.5+i*.6))
  const knee=(up?.324:.201)*jump+.63*lift
  b[arm+'Thigh'].rotateX(-knee)
  b[arm+'Calf'].rotateX(knee*(1.9-.76*lift))
  b[arm+'Foot'].rotateX(-.87*knee)
  if(cup&&s<0)continue
  if(action==='clap'||action==='raise'||up){
   const raise=.5+.5*cos(q*.5+i+s)
   const high=finish*.65+(1-finish)*(.261+.292*raise)
   const span=.019+.098*(1-beat)
   reach(b,s,mix(s*(.339+.09*beat),s*span+sway*.067,clap),mix(high,.191+.081*sway,clap),.243+.153*clap)
   b[arm+'Hand'].rotateZ(.41*sin(q+s))
  }else{
   b[arm+'UpperArm'].rotateZ(s*(.3+.11*sway))
   b[arm+'UpperArm'].rotateX(-.18+.34*beat*s)
   b[arm+'Forearm'].rotateX(-.83-.38*beat*s)
  }
 }
 if(cup)toast(b,cup,t+i)
}

// Movimientos de cámara en el mismo salón que se visita durante la partida.
// Las posiciones se mantienen entre las mesas, la viga y los cristales.
const takes=[
 [4.1,[.19,1.66,-.42,2.26,1.36,-3.89],[.16,2.49,-1.34,2.51,1.49,-3.44]],
 [8.6,[3.19,1.29,-.45,3.36,1.71,-3.25],[3.58,2.26,-.53,3.36,1.79,-3.21]],
 [12.4,[3.27,1.56,-4.04,1.86,1.69,-2.03],[2.98,2.43,-3.68,1.86,2.16,-2.03]],
 [16.4,[3.71,2.31,-3.91,4.86,2.02,-2],[3.86,2.29,-3.49,4.86,2.18,-2]],
 [20.4,[1.34,1.23,-1.89,1.24,1.47,-3.05],[1.73,1.56,-2,1.21,1.47,-3.09]],
 [24.5,[2.73,1.67,-2.08,2.38,1.09,-3.04],[2.11,1.67,-2.39,2.41,1.35,-3.04]],
 [28.8,[.83,1.83,-5.18,-.34,1.35,-6.12],[1.28,1.52,-6.04,-.25,1.44,-6.16]],
 [33.7,[3.34,2.55,-6.63,2.37,1.72,-2.05],[3.24,2.43,-4.82,4.35,1.78,-2.03]],
 [36.9,[5.53,1.72,-1.68,5.56,1.23,-3.08],[6.06,1.44,-2.37,5.56,1.21,-3.08]],
 [41.3,[6.27,2.34,-2.49,3.65,1.39,-3.07],[6.28,1.76,-1.46,3.51,1.58,-3.19]],
 [45.7,[.92,1.62,-2.11,.28,1.48,-3.39],[-.17,1.87,-2.29,.29,1.47,-3.39]],
 [49.5,[.53,1.79,-1.07,-1.98,1.36,-3.88],[.46,1.85,-2.59,-1.12,1.34,-4.14]],
 [54.6,[.07,2.47,-6.87,1.41,1.28,-3.82],[2.01,2.56,-6.82,3.46,1.62,-2.11]],
 [59.2,[1.05,1.72,-3.66,1.86,1.71,-2.03],[1.08,2.29,-3.27,1.86,2.14,-2.03]],
 [63.6,[6.22,2.21,-4.28,4.87,2.08,-2.02],[6.11,2.42,-3.06,4.87,2.17,-2.02]],
 [67.5,[4.27,1.34,-1.67,4.29,1.42,-3.1],[4.05,1.71,-2.09,4.22,1.51,-3.11]],
 [71.4,[3.01,1.32,-1.1,3.33,1.51,-3.4],[2.97,1.76,-2.3,3.35,1.55,-3.4]],
 [75.7,[3.28,2.49,-6.84,4.61,1.87,-2.05],[3.48,2.45,-5.61,1.96,1.83,-2.03]],
 [80.4,[-.39,2.39,-.66,3.2,1.42,-3.95],[1.17,2.43,-.63,3.12,1.51,-3.64]],
 [84.8,[6.12,2.47,-6.32,4.13,1.58,-3.13],[4.78,2.51,-6.76,3.48,1.57,-1.99]],
 [partySeconds,[3.24,1.49,-1.03,3.32,1.62,-3.44],[3.34,2.25,-.36,3.34,1.7,-3.35]]
]
function camera(t){
 const i=takes.findIndex(([end])=>end>=t),n=i<0?takes.length-1:i
 const [to,a,b]=takes[n],k=step(t,n?takes[n-1][0]:0,to)
 const c=a.map((v,j)=>mix(v,b[j],k))
 // Evitar que en vertical el plano doble quede vacío entre las dos mesas.
 if(n===7||n===17)c[3]=mix(c[3],mix(a[3],b[3],step(k,.32,.68)),narrow()*.78)
 if(n===11)c[5]=mix(c[5],-3.54,narrow())
 return shot(salon,...c)
}

export function barParty(cast){
 const band=createCharanga(cast),lights=decorations(cast.root)
 const dancers=[]
 function guest(person,action,x,y,z,yaw){
  setAt(person,x,y,z,yaw)
  const cup=action==='drink'?lights.cup(person):null
  dancers.push({person,action,x,yaw,cup,index:dancers.length})
 }
 guest(cast.actor('teniente'),'table',1.86,.771,barTables[0]+.015,2.62)
 guest(cast.actor('alguacil'),'table',boardX,.777,barTables[0],-2.65)
 guest(cast.actor('fabio'),'clap',-.36,.012,-5.91,1.33)
 guest(cast.actor('driver'),'raise',-.27,.012,-6.73,.901)
 const crowd=[
  ['drink',-.45,-1.34,1.54],['raise',2.19,-.64,2.99],['clap',4.22,-.62,-2.31],
  ['dance',5.51,-.66,-2.99],['drink',6.26,-1.76,-2.29],
  ['clap',.15,-4.48,1.41],['drink',-.43,-4.01,1.38],
  ['dance',1.08,-5.17,1.23],['raise',2.16,-5.24,.84],['dance',3.24,-4.54,.12],
  ['clap',3.33,-5.69,-.8],['drink',3.36,-6.82,-.68],['raise',6.17,-3.86,-1.36],
  ['drink',6.26,-5.82,-1.32],['dance',.77,-7.06,1.24]
 ]
 for(const [i,[action,x,z,yaw]] of crowd.entries()){
  const body=cast.get('dancer'+i,()=>{
   const extra=makePerson(2+7*i)
   extra.children[0].castShadow=false
   extra.userData.dispose=()=>extra.children[0].skeleton.dispose()
   return cast.shade(extra)
  })
  guest(body,action,x,.012,z,yaw)
 }
 return {
  update(t){
   const beat=rhythm(t)
   for(const guest of dancers){
    if(guest.index>=4&&t>=guest.last&&t-guest.last<.04)continue
    dance(guest,t,beat)
    guest.last=t
   }
   band.update(t,beat)
   lights.update(t)
   return camera(t)
  },
  dispose(){lights.dispose();band.dispose()}
 }
}
