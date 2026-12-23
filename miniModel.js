import * as T from 'three'
import {machineParts} from './machineParts.js'
import {strawStack} from './strawModel.js'
import {seatDriver} from './vehicles.js'
import {makePerson} from './models.js'

const {PI,sin,cos,hypot,atan2}=Math
const paint=0xffb20a,shade=0xd8790a,iron=0x293137,black=0x14191c,trim=0x495760,steel=0xb9c4ca
const cabin=[0,1.385,.106,.267,1.116,-.34,.623,.975,.153,0,.535]
const boomY=1.33,boomZ=-.97,tipY=-.91,tipZ=1.90
const halfTrack=.577,rear=-.94,front=.58,radius=.259,span=front-rear,arc=PI*radius
const belt=2*(span+arc),links=32
let parts

function geometry(){
 const {part,box,rod,join}=machineParts()
 // Base de la cabina, contrapeso y rejilla del motor trasera.
 box(iron,0,.432,-.215,1.12,.353,2.1,.052)
 box(shade,0,.604,-.344,1.32,.132,1.969,.046)
 box(black,0,.654,-.194,.94,.096,1.215)
 box(iron,0,.612,-1.288,1.315,.286,.406,.078)
 box(paint,0,.979,-1.085,1.251,.611,.733,.072)
 box(iron,0,1.026,-1.444,.867,.374,.041,.018)
 for(let i=0;i<7;i++)box(trim,0,.88+i*.048,-1.47,.774,.016,.027)
 box(trim,0,1.276,-1.128,.782,.047,.488,.018)
 for(let i=-3;i<=3;i++)box(black,0,1.303,-1.128+.056*i,.661,.01,.03)
 for(let i=-3;i<=3;i++)part(new T.BoxGeometry(.061,.119,.021).rotateZ(-.53),paint,.149*i,.597,-1.489)
 rod(iron,.454,1.19,-1.092,.454,1.59,-1.092,.055,12)
 rod(trim,.454,1.565,-1.092,.454,1.641,-1.178,.055,12)
 rod(black,.454,1.642,-1.179,.454,1.646,-1.183,.041,12)

 // Asiento suspendido, dos mandos independientes y jaula de protección.
 box(trim,0,.843,-.33,.525,.37,.467,.066)
 box(black,0,1.002,-.31,.549,.145,.458,.061)
 box(black,0,1.302,-.627,.505,.732,.127,.053,-.165)
 box(trim,0,1.324,-.567,.416,.489,.094,.047,-.165)
 box(iron,0,1.057,.394,.907,.202,.084,.032,-.05)
 box(trim,0,1.161,.355,.39,.042,.123,.02,.307)
 for(let i=-2;i<=2;i++)box(i===0?paint:0x73dce3,.058*i,1.18,.34,.037,.014,.049,0,.307)
 box(black,0,2.126,-.21,1.061,.097,1.187,.042)
 box(paint,0,2.203,-.21,1.115,.11,1.247,.052)
 for(let i=-2;i<=2;i++)box(shade,.153*i,2.261,-.26,.051,.026,.879,.012)
 box(iron,.392,2.28,-.601,.192,.094,.179,.033)
 rod(0xe86f05,.392,2.322,-.601,.392,2.444,-.601,.072,12)
 for(const s of [-1,1]){
  const x=s*halfTrack
  box(iron,s*.461,1.359,-.715,.103,1.503,.136,.021)
  rod(iron,s*.451,.801,.428,s*.451,2.137,.277,.047)
  for(let i=1;i<=5;i++)rod(trim,s*.459,.994+i*.186,-.705,s*.459,.994+i*.186,.403-i*.021,.009)
  for(let i=0;i<5;i++)rod(trim,s*.46,1.021,-.513+i*.161,s*.46,2.102,-.575+i*.16,.008)
  rod(steel,s*.405,1.289,.37,s*.405,1.882,.307,.019)
  box(iron,s*.354,1.076,-.131,.15,.198,.56,.05)
  box(trim,s*.306,1.152,.107,.194,.095,.183,.043)
  box(iron,s*.145,.748,.267,.115,.032,.164,.015,.33)
  box(iron,s*.356,2.058,.362,.241,.124,.103,.025)
  box(0xe4e9dc,s*.356,2.058,.417,.193,.083,.013)
  box(black,s*.503,1.035,-1.439,.128,.26,.055,.024)
  box(0xaf211c,s*.503,1.019,-1.472,.093,.106,.023)
  box(0xff800c,s*.503,1.11,-1.472,.093,.047,.023)
  box(shade,s*.586,1.073,-.943,.172,.695,.427,.069)
  // Rodillos, coronas dentadas, bastidor y banda de caucho.
  box(black,x,.298,(front+rear)/2,.301,.467,span)
  box(iron,x,.309,(front+rear)/2,.316,.291,span)
  for(const z of [rear,front])rod(black,x-.151,.298,z,x+.151,.298,z,.233,20)
  for(let i=0;i<=6;i++){
   const end=i===0||i===6,y=end?.298:.203,z=rear+i*span/6,r=end?.196:.107
   rod(trim,x,y,z,x+s*.16,y,z,r,14)
   rod(iron,x+s*.16,y,z,x+s*.169,y,z,.77*r,14)
   rod(end?paint:steel,x+s*.169,y,z,x+s*.177,y,z,.46*r,10)
   rod(iron,x+s*.177,y,z,x+s*.18,y,z,.2*r,8)
   if(end)for(let k=0;k<6;k++){
    const u=y+.124*cos(k*PI/3),v=z+.124*sin(k*PI/3)
    rod(steel,x+s*.169,u,v,x+s*.178,u,v,.013,6)
   }
  }
 }
 const body=join()
 box(black,0,0,0,.347,.054,belt/links-.007)
 box(iron,0,.033,0,.35,.024,.044)
 const link=join()
 rod(steel,0,0,0,0,.17,0,.018)
 rod(black,0,.142,0,0,.218,0,.037,10)
 rod(paint,0,.211,0,0,.225,0,.026)
 const joystick=join()

 // Ambos brazos se articulan en el bastidor trasero. El cazo tiene su
 // propio eje para poder bascular hacia el conductor al levantar la carga.
 for(const s of [-1,1]){
  const x=s*.581
  const beam=(y,z,v,w,h)=>box(paint,x,(y+v)/2,(z+w)/2,.147,h,hypot(v-y,w-z)+.106,.037,-atan2(v-y,w-z))
  beam(0,0,-.153,1.156,.194)
  beam(-.153,1.156,tipY,tipZ,.183)
  box(iron,s*.657,-.092,.635,.012,.101,.71,0,.132)
  for(let i=0;i<3;i++)box(paint,s*.666,-.076-i*.015,.511+.112*i,.012,.096,.054,0,.53)
  for(const [y,z] of [[0,0],[-.153,1.156],[tipY,tipZ]]){
   rod(iron,x-.094,y,z,x+.094,y,z,.09,14)
   rod(steel,x+.094*s,y,z,x+.11*s,y,z,.047,10)
  }
  rod(black,x-.033*s,.084,0,x-.033*s,-.074,1.13,.021)
  rod(black,x-.033*s,-.074,1.13,x-.033*s,tipY+.08,tipZ,.021)
 }
 rod(iron,-.612,tipY,tipZ,.612,tipY,tipZ,.085,14)
 const boom=join()
 // Los pistones cromados quedan a la vista a medida que sube el brazo.
 for(const s of [-1,1]){
  rod(steel,s*.703,0,0,s*.703,1,0,.027,10)
 }
 const piston=join()
 for(const s of [-1,1]){
  rod(shade,s*.703,0,0,s*.703,.66,0,.05,12)
  rod(iron,s*.703,.613,0,s*.703,.685,0,.056,12)
  rod(trim,s*.64,0,0,s*.759,0,0,.064,10)
 }
 const cylinder=join()

 box(iron,0,.006,.094,1.57,.487,.065,.028,-.19)
 box(trim,0,-.224,.306,1.583,.057,.513,.02)
 box(steel,0,-.213,.538,1.596,.058,.065,0,-.1)
 for(let i=-4;i<=4;i++)box(steel,.179*i,-.229,.577,.088,.051,.095,.011,.105)
 for(const s of [-1,1]){
  const cheek=new T.Shape()
  cheek.moveTo(.016,.253)
  cheek.lineTo(.255,.18);cheek.lineTo(.556,-.224)
  cheek.lineTo(.129,-.224);cheek.closePath()
  part(new T.ExtrudeGeometry(cheek,{depth:.044,bevelEnabled:false}).rotateY(-PI/2),iron,.769*s+.022,0,0)
  rod(trim,.793*s,.248,.021,.793*s,-.202,.136,.018)
 }
 rod(trim,-.795,.25,.031,.795,.25,.031,.027,10)
 const bucket=join()
 for(const s of [-1,1])box(0xffffd6,s*.356,2.058,.425,.18,.072,.012)
 const lights=join()
 for(const s of [-1,1])box(0xff3527,s*.503,1.019,-1.487,.091,.102,.018)
 const brake=join()
 box(0xffdd66,0,0,0,.087,.088,.155,.018)
 return {body,boom,piston,cylinder,bucket,link,joystick,lights,brake,flash:join(),
  paint:new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.15}),
  lamp:new T.MeshBasicMaterial({vertexColors:true})}
}

export function makeMini(){
 parts??=geometry()
 const group=new T.Group()
 group.name='Miniexcavadora'
 function mesh(name,shape,parent=group,material=parts.paint){
  const m=new T.Mesh(shape,material)
  m.name=name
  m.castShadow=m.receiveShadow=material===parts.paint
  parent.add(m)
  return m
 }
 const body=mesh('Chasis y cabina',parts.body)
 const boom=mesh('Brazos de elevación',parts.boom)
 boom.position.set(0,boomY,boomZ)
 const bucket=mesh('Pala',parts.bucket,boom)
 bucket.position.set(0,tipY,tipZ)
 const straw=strawStack()
 straw.position.set(0,-.198,.356)
 bucket.add(straw)
 const cylinder=mesh('Cilindros',parts.cylinder),piston=mesh('Émbolos',parts.piston)
 cylinder.position.set(0,.691,-.807)
 piston.position.copy(cylinder.position)
 const lights=mesh('Faros',parts.lights,body,parts.lamp),brake=mesh('Frenos',parts.brake,body,parts.lamp)
 const beacon=mesh('Rotativo',parts.flash,body,parts.lamp)
 beacon.position.set(.392,2.379,-.601)
 const sticks=[-1,1].map(s=>{
  const stick=mesh('Palanca',parts.joystick,body)
  stick.position.set(s*cabin[3],1.186,cabin[2])
  return stick
 })
 // Una única llamada de dibujo para todos los eslabones de las dos orugas.
 const tracks=new T.InstancedMesh(parts.link,parts.paint,2*links)
 tracks.name='Orugas'
 tracks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 group.add(tracks)
 const matrix=new T.Matrix4()
 let lastTravel,lastTurn
 function animateTracks(travel,turn){
  if(travel===lastTravel&&turn===lastTurn)return
  lastTravel=travel;lastTurn=turn
  let index=0
  for(const s of [-1,1]){
   const advance=((travel-s*halfTrack*turn)%belt+belt)%belt
   for(let i=0;i<links;i++){
    const d=(advance+i*belt/links)%belt
    let a,y,z
    if(d<span){a=0;y=radius;z=rear+d}
    else if(d<span+arc){a=(d-span)/radius;y=radius*cos(a);z=front+radius*sin(a)}
    else if(d<2*span+arc){a=PI;y=-radius;z=front-(d-span-arc)}
    else{a=PI+(d-2*span-arc)/radius;y=radius*cos(a);z=rear+radius*sin(a)}
    matrix.makeRotationX(a).setPosition(s*halfTrack,y+.298,z)
    tracks.setMatrixAt(index++,matrix)
   }
  }
  tracks.instanceMatrix.needsUpdate=true
 }
 const seat=new T.Group()
 seat.position.y=.54
 body.add(seat)
 let driver,seated,lift
 function release(){driver?.dispose();driver=null}
 group.userData.dispose=()=>{release();tracks.dispose()}
 group.userData.pose=(travel,run,fall,motion)=>{
  const {driver:id,steer,time,distance,fill,dt,accel,roll}=motion
  if(driver&&id!==seated)release()
  if(!driver&&id!=null&&distance<75){
   seated=id
   driver=seatDriver(seat,0,cabin,motion.driverModel?.(id,0)??makePerson(4),true)
  }
  lights.visible=beacon.visible=id!=null
  brake.visible=id!=null&&motion.brake>.28
  beacon.rotation.y=time*11
  body.position.y=id!=null?.002*sin(52*time):0
  seat.rotation.set(accel*.004,0,-roll)
  const turn=.082*steer
  for(const stick of sticks)stick.rotation.x=-Math.sign(stick.position.x)*turn/.2
  driver?.pose(distance<80,steer,turn,time)
  animateTracks(travel,motion.trackTurn||0)
  const target=fill?1:0
  lift=lift==null?target:lift+(target-lift)*(1-Math.exp(-4.5*dt))
  straw.visible=!!fill
  const a=boom.rotation.x=-.327*lift
  bucket.rotation.x=.153*lift
  const y=boomY-.153*cos(a)-1.156*sin(a)-cylinder.position.y
  const z=boomZ-.153*sin(a)+1.156*cos(a)-cylinder.position.z
  cylinder.rotation.x=piston.rotation.x=atan2(z,y)
  piston.scale.y=hypot(y,z)
 }
 return group
}
