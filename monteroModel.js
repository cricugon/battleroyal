import * as T from 'three'
import {machineParts} from './machineParts.js'
import {seatDriver} from './vehicles.js'
import {makePerson} from './models.js'
import {seatCopilot} from './monteroCopilot.js'

// Montero de tres puertas. En el coche +Z apunta al morro y +X al conductor.
const {PI,sin,cos}=Math
const chrome=0xf5f8fa,grey=0x444b51
const rubber=0x181a1d,black=0x101419,leather=0x30363c,amber=0xee8a18
const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.36,side:T.DoubleSide})
const trim=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})
const glass=new T.MeshStandardMaterial({vertexColors:true,metalness:.14,roughness:.12,
 transparent:true,depthWrite:false,opacity:.48,forceSinglePass:true,side:T.DoubleSide})
const lights=new T.MeshBasicMaterial({vertexColors:true})
const cabin=[.405,1.048,.557,.174,.652,.15,.37,.93]
const hinge=[-.84,.85,.72],rear=[-.82,.85,-1.87]
export const monteroWheelRadius=.388

function mesh(parent,geo,name,mat=metal){
 const o=new T.Mesh(geo,mat)
 o.castShadow=o.receiveShadow=mat===trim||mat===metal
 o.name=name
 parent.add(o)
 return o
}

function build(work=false){
 const silver=work?0x546449:0xd5d9dc,aluminium=work?0xb7af92:0x9ca5ae
 const {part,rod,box,join}=machineParts()
 // Paneles de chapa, huecos para las ruedas y lunas inclinadas.
 function panel(color,...vertices){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3))
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
  g.setIndex([0,1,2,2,3,0])
  g.computeVertexNormals()
  part(g,color,0,0,0)
 }
 // Matrícula ficticia en ambas caras. Las letras quedan en la malla de
 // la carrocería, sin crear una textura o un material adicional por coche.
 function plate(x,y,z,sign){
  box(chrome,x,y,z,.458,.101,.027)
  const u=x-.204*sign,v=z+.015*sign
  panel(0x235289,[u-.019,y-.047,v],[u+.019,y-.047,v],[u+.019,y+.047,v],[u-.019,y+.047,v])
  const digits={'0':'75557','4':'55711','9':'75717','R':'75765','V':'55552'}
  const code=work?'4904RRV':'4090RRV'
  for(const [i,ch] of [...code].entries()){
   for(let j=0;j<5;j++)for(let k=0;k<3;k++){
    if(!(Number(digits[ch][j])&(4>>k)))continue
    const a=x+sign*(-.172+i*.052+k*.012+(i>=4?.024:0)),b=y+.032-j*.013
    panel(black,[a,b,v],[a+sign*.012,b,v],[a+sign*.012,b-.013,v],[a,b-.013,v])
   }
  }
 }
 function wheel(){
  const r=monteroWheelRadius
  const disc=(color,radius,width,x)=>part(new T.CylinderGeometry(radius,radius,width,28).rotateZ(PI/2),color,x,0,0)
  disc(rubber,r-.021,.236,0)
  part(new T.TorusGeometry(.298,.071,7,28).rotateY(PI/2),rubber,.072,0,0)
  disc(black,.227,.035,.113)
  disc(grey,.182,.014,.134)
  disc(black,.168,.017,.14)
  for(let i=0;i<32;i++){
   const a=PI*i/16
   part(new T.BoxGeometry(.265,.04,.055).rotateY(i%2?.13:-.13).rotateX(a),0x212327,
    0,(r-.022)*cos(a),(r-.022)*sin(a))
  }
  part(new T.TorusGeometry(.205,.014,5,28).rotateY(PI/2),0x242931,.156,0,0)
  for(let i=0;i<6;i++){
   const a=PI*i/3
   part(new T.BoxGeometry(.037,.152,.047).rotateX(a),0x171b1f,.155,.13*cos(a),.13*sin(a))
   rod(grey,.17,.047*cos(a),.047*sin(a),.182,.047*cos(a),.047*sin(a),.01,6)
  }
  disc(black,.069,.077,.139)
  return join()
 }
 const tyre=wheel()
 // Pasos de rueda abiertos con pestaña gris exterior y revestimiento negro.
 function arch(s,z){
  function point(a,r,w){return [s*w,.385+r*sin(a),z+r*cos(a)]}
  for(let i=0;i<14;i++){
   const a=(i-1)*PI/12,b=i*PI/12
   panel(rubber,point(a,.417,.64),point(a,.417,.932),point(b,.417,.932),point(b,.417,.64))
   panel(aluminium,point(a,.418,.934),point(a,.521,.91),point(b,.521,.91),point(b,.418,.934))
   panel(silver,point(a,.521,.91),point(a,.557,.824),point(b,.557,.824),point(b,.521,.91))
   if(i>0&&i<13){
    const u=point(a,.512,.827),v=point(b,.512,.827)
    panel(silver,u,[u[0],1.036,u[2]],[v[0],1.036,v[2]],v)
   }
  }
 }
 box(black,0,.382,.018,1.31,.196,3.54,.038)
 box(black,0,.58,-.06,1.48,.29,3.32)
 box(silver,0,.443,0,1.695,.118,1.54)
 box(silver,0,.615,-1.386,1.636,.122,.91)
 box(silver,0,.931,1.353,1.656,.18,1.25)
 box(silver,0,.693,1.834,1.665,.57,.292,.057)
 box(aluminium,0,.594,-1.785,1.64,.346,.18)
 for(const s of [-1,1]){
  for(const z of [-1.218,1.218]){
   arch(s,z)
   box(black,s*.76,.319,z-.428,.255,.305,.038)
  }
  box(silver,s*.789,.778,-.635,.115,.572,.251)
  box(silver,s*.79,.768,.727,.099,.555,.102)
  box(silver,s*.783,.826,-1.173,.103,.341,1.314)
  box(black,s*.87,.354,0,.204,.059,1.465,.024)
  for(const x of [.807,.855,.907,.951])rod(chrome,x*s,.387,-.712,x*s,.387,.718,.013)
  // Paño trasero, canalón y pilares de la cabina.
  box(silver,s*.781,1.06,-1.152,.129,.15,1.379)
  box(black,s*.832,1.13,-1.164,.036,.068,1.352)
  box(black,s*.794,1.442,-.496,.111,.674,.143)
  box(silver,s*.758,1.394,-1.765,.164,.842,.2,.047)
  box(black,s*.796,1.739,-1.103,.059,.059,1.275)
  rod(silver,s*.793,1.747,.356,s*.827,1.057,.828,.053)
  rod(black,s*.769,1.747,.371,s*.791,1.062,.853,.026)
  box(silver,s*.797,1.777,-.711,.088,.071,2.179,.027)
  box(black,s*.64,1.884,-.716,.072,.062,1.927,.022)
  for(const z of [-1.557,-.61,.116])box(black,s*.64,1.833,z,.104,.082,.186,.018)
 }
 box(silver,0,1.782,-.709,1.618,.087,2.228,.043)
 for(const x of [-.42,-.21,0,.21,.42])box(aluminium,x,1.829,-.807,.036,.009,1.576)
 // Capó y parrilla encajada con ópticas rectangulares e intermitentes abajo.
 box(silver,0,1.047,1.359,1.705,.127,1.24,.043,.05)
 box(silver,0,1.106,1.36,1.135,.045,1.132,.019,.05)
 box(black,0,.879,1.985,1.678,.302,.058,.018)
 for(let i=-5;i<=5;i++)box(grey,.075*i,.874,2.022,.028,.212,.026)
 for(const y of [.76,.992])box(chrome,0,y,2.024,.876,.021,.022)
 box(black,0,.882,2.036,.143,.122,.025)
 for(let i=0;i<3;i++){
  const a=i*PI*2/3
  const p=(u,v)=>[u*cos(a)+v*sin(a),.882+v*cos(a)-u*sin(a),2.055]
  panel(0xc04136,p(0,0),p(.017,.029),p(0,.058),p(-.017,.029))
 }
 box(aluminium,0,.565,1.916,1.845,.322,.24,.048)
 box(black,0,.513,2.038,1.046,.224,.029,.012)
 plate(0,.568,2.058,1)
 for(const s of [-1,1]){
  box(0xd8e3e5,s*.627,.908,2.023,.334,.171,.039,.016)
  for(let i=-3;i<=3;i++)box(chrome,s*.627+i*.042,.908,2.046,.006,.134,.009)
  box(amber,s*.636,.774,2.023,.33,.06,.04,.012)
  box(black,s*.723,.539,2.032,.245,.136,.019,.009)
  box(chrome,s*.723,.54,2.045,.186,.082,.018,.008)
  box(black,s*.863,.496,-1.819,.137,.203,.208,.017)
  box(0xa41f22,s*.764,.939,-1.88,.147,.419,.09,.024)
  box(amber,s*.764,1.009,-1.929,.142,.078,.018)
  box(chrome,s*.764,.923,-1.929,.142,.061,.018)
 }
 box(aluminium,0,.494,-1.809,1.825,.206,.26,.038)
 box(black,0,.598,-1.853,1.404,.034,.186)
 box(black,0,.674,-1.201,1.502,.075,1.221)
 for(let i=-5;i<=5;i++)box(grey,i*.12,.716,-1.238,.025,.013,1.099)
 const body=join()
 // Cabina con hueco libre para el acompañante y maletero practicable.
 for(const s of [-1,1]){
  const x=s*cabin[0]
  box(leather,x,.553,.168,.598,.178,.548,.046)
  box(leather,x,.911,-.075,.565,.684,.155,.056,-.109)
  for(const dx of [-.095,.095])rod(grey,x+dx,1.19,-.118,x+dx,1.324,-.133,.012)
  box(leather,x,1.342,-.14,.309,.176,.141,.04)
 }
 box(leather,0,1.045,.733,1.528,.192,.282,.043)
 box(black,0,.721,.401,.216,.269,.537,.038)
 box(leather,0,.854,-.728,1.409,.424,.198,.026)
 rod(black,0,1.184,.81,0,1.406,.679,.01)
 box(black,0,1.434,.663,.218,.088,.041,.013)
 const interior=join()
 part(new T.TorusGeometry(.17,.019,7,22),black,0,0,0)
 for(let i=0;i<3;i++)rod(black,0,0,0,.167*sin(i*2*PI/3),-.167*cos(i*2*PI/3),0,.017)
 box(leather,0,0,0,.138,.101,.058,.014)
 const steering=join()
 panel(0x395467,[-.799,1.098,.829],[.799,1.098,.829],[.778,1.746,.375],[-.778,1.746,.375])
 for(const s of [-1,1])box(black,s*.814,1.438,-1.112,.017,.579,1.157)
 const windows=join()
 function door(s){
  box(silver,s*.798,.802,.104,.097,.642,1.203,.019)
  box(black,s*.841,.502,.104,.022,.021,1.183)
  box(aluminium,s*.85,.599,.104,.052,.131,1.211,.018)
  box(grey,s*.854,.95,-.266,.039,.081,.217,.015)
  box(chrome,s*.88,.962,-.266,.024,.024,.166)
  box(black,s*.807,1.124,.11,.078,.065,1.209)
  box(black,s*.805,1.439,-.413,.083,.614,.074)
  box(black,s*.799,1.736,-.025,.052,.042,.82)
  rod(black,s*.81,1.744,.35,s*.833,1.127,.762,.025)
  rod(black,s*.818,1.194,.638,s*.98,1.239,.585,.04)
  box(black,s*.978,1.268,.566,.192,.141,.114,.028)
  box(aluminium,s*.978,1.268,.619,.182,.12,.044,.017)
  box(chrome,s*.978,1.268,.511,.147,.103,.012)
  const opaque=join()
  panel(0x213341,[s*.815,1.151,-.407],[s*.815,1.151,.762],[s*.805,1.741,.348],[s*.805,1.741,-.407])
  return {opaque,window:join()}
 }
 const passenger=door(-1),driver=door(1)
 box(silver,0,.875,-1.862,1.377,.543,.1,.023)
 box(leather,0,.893,-1.811,1.329,.431,.039,.019)
 box(black,.412,.95,-1.785,.274,.086,.036,.012)
 box(aluminium,.411,.96,-1.766,.164,.029,.017)
 box(black,0,1.135,-1.868,1.38,.059,.1)
 for(const s of [-1,1])box(black,s*.679,1.445,-1.842,.058,.66,.05)
 box(silver,0,1.757,-1.833,1.396,.065,.096)
 box(black,-.617,.971,-1.93,.117,.146,.039,.012)
 plate(-.445,.784,-1.921,-1)
 const gate=join()
 box(black,0,1.433,-1.845,1.357,.588,.019)
 const lunette=join()
 for(const s of [-1,1])box(0xfff8d7,s*.627,.908,2.053,.326,.154,.011)
 const headlights=join()
 for(const s of [-1,1])box(0xff2826,s*.764,.818,-1.935,.134,.123,.012)
 const brake=join()
 if(work)plate(0,0,0,-1)
 return {body,tyre,interior,windows,steering,passenger,driver,gate,lunette,headlights,brake,plate:work&&join()}
}

let standard,utility
export function createMonteroModel(work=false){
 const shape=work?(utility??=build(true)):(standard??=build())
 const car=new T.Group()
 car.name=work?'Todoterreno del alguacil':'Montero · tres puertas'
 const body=mesh(car,shape.body,work?'Carrocería verde oliva':'Carrocería plata')
 if(work)car.userData.trailerPlate=shape.plate
 mesh(body,shape.interior,'Tapicería',trim)
 mesh(body,shape.windows,'Cristales ahumados',glass)
 const front=mesh(body,shape.headlights,'Faros',lights)
 const brake=mesh(body,shape.brake,'Frenos',lights)
 const wheel=mesh(body,shape.steering,'Volante',trim)
 wheel.position.set(cabin[0],cabin[1],cabin[2])
 const tyres=[]
 for(const z of [1.218,-1.218])for(const s of [1,-1]){
  const tyre=mesh(car,shape.tyre,'Llanta negra',trim)
  tyre.position.set(.777*s,monteroWheelRadius,z)
  tyre.scale.x=s
  tyres.push(tyre)
 }
 mesh(body,shape.driver.opaque,'Puerta conductor')
 mesh(body,shape.driver.window,'Luna conductor',glass)
 function hinged(name,pivot,panel,window){
  const group=new T.Group()
  group.name=name
  group.position.set(...pivot)
  body.add(group)
  mesh(group,panel,name).position.copy(group.position).negate()
  mesh(group,window,'Luna',glass).position.copy(group.position).negate()
  return group
 }
 const passengerDoor=hinged('Puerta copiloto',hinge,shape.passenger.opaque,shape.passenger.window)
 const passengerGlass=passengerDoor.getObjectByName('Luna')
 const trunkDoor=hinged('Portón trasero',rear,shape.gate,shape.lunette)
 const spare=mesh(trunkDoor,shape.tyre,'Rueda de repuesto',trim)
 spare.position.set(.15,1.03,-1.99).sub(trunkDoor.position)
 spare.rotation.y=PI/2
 const seat=new T.Group()
 seat.position.y=.54
 body.add(seat)
 let driver,seated,copilot
 function dispose(){
  driver?.dispose()
  copilot?.dispose()
  driver=copilot=null
 }
 function shot(id){if(copilot&&id===copilot.id)copilot.shot()}
 function pose(phase=0,run,fall,motion={}){
  const {driver:id,time=0,steer=0,accel=0,roll=0,distance=0,rider}=motion
  if(driver&&id!==seated){driver.dispose();driver=null}
  if(!driver&&id!=null&&distance<65){
   seated=id
   driver=seatDriver(seat,0,cabin,motion.driverModel?.(id,0)??makePerson(4))
  }
  const angle=Math.min(.59,Math.max(-.59,steer))
  wheel.rotation.set(-.34,0,1.8*angle)
  driver?.pose(distance<72,steer,1.8*angle,time)
  body.rotation.set(-accel*.0028,0,roll*1.12)
  passengerGlass.visible=motion.copilot==null
  if(copilot&&(!rider||copilot.id!==rider.id||copilot.avatarCode!==rider.avatarCode)){
   copilot.dispose()
   copilot=null
  }
  if(rider){
   if(!copilot)copilot=seatCopilot(body,motion.driverModel?.(rider.id,0)??makePerson(4),rider)
   copilot.pose(rider,car,motion.dt??0)
  }
  for(let i=0;i<4;i++)tyres[i].rotation.set(phase,i<2?angle:0,0,'YXZ')
  front.visible=id!=null
  brake.visible=id!=null&&motion.brake>.28
 }
 Object.assign(car.userData,{pose,dispose,shot,passengerDoor,trunkDoor})
 pose()
 return car
}
