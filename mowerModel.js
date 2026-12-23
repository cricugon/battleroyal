import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {seatDriver} from './vehicles.js'
import {makePerson} from './models.js'

const {PI,sin,cos,min,max}=Math
const cabin=[0,1.14,.23,.184,.835,-.215,.258,.975,.285,.71,.415]
const orange=0xf5621b,amber=0xffac20,iron=0x293036,steel=0x98a5ac
const cream=0xfff1cc,rubber=0x161b1f,trim=0x48535a
let parts

// One vertex-coloured mesh per moving assembly. All the mowers left on
// the server can share the same buffers even when occupied independently.
function geometry(){
 const batch=[],up=new T.Vector3(0,1,0)
 function part(g,color,x,y,z){
  if(g.index)g=g.toNonIndexed()
  g.translate(x,y,z)
  const c=new T.Color(color),n=g.attributes.position.count,colors=new Float32Array(3*n)
  for(let i=0;i<n;i++)c.toArray(colors,3*i)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  batch.push(g)
 }
 function box(col,x,y,z,w,h,d,r=0,tilt=0){
  const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
  part(g.rotateX(tilt),col,x,y,z)
 }
 function rod(col,x,y,z,u,v,w,r,segments=8){
  const axis=new T.Vector3(u-x,v-y,w-z)
  const g=new T.CylinderGeometry(r,r,axis.length(),segments)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
  part(g,col,(x+u)/2,(y+v)/2,(z+w)/2)
 }
 function join(){return mergeGeometries(batch.splice(0))}

 // Twin cutting discs and guard, ladder frame and rubber foot plates.
 box(iron,0,.333,0,.323,.19,1.95,.044)
 box(orange,0,.156,.036,1.59,.131,.66,.065)
 box(iron,0,.098,.036,1.615,.036,.685,.018)
 for(const s of [-1,1]){
  rod(amber,.435*s,.09,.04,.435*s,.222,.04,.317,24)
  rod(iron,.435*s,.205,.04,.435*s,.247,.04,.11)
  box(iron,.306*s,.216,.11,.286,.054,.66,.019)
  for(let i=0;i<5;i++)box(trim,.306*s,.248,.085+i*.061,.21,.012,.017)
  rod(steel,.23*s,.372,.61,.48*s,.213,.575,.038)
  rod(steel,.24*s,.394,-.54,.48*s,.275,-.575,.045)
 }
 // Bonnet with forward rake, contrasting belt line, vents and grille.
 box(iron,0,.551,.694,.605,.298,.78,.062)
 box(cream,0,.677,.694,.619,.055,.784,.024,.083)
 box(orange,0,.815,.691,.639,.248,.8,.087,.083)
 box(iron,0,.65,1.086,.528,.192,.055,.024,.083)
 for(let i=-4;i<=4;i++)box(trim,i*.049,.645,1.119,.017,.14,.012)
 box(iron,0,.345,1.107,.855,.137,.166,.046)
 box(trim,0,.958,.54,.369,.021,.252,.01,.083)
 for(let i=-2;i<=2;i++)box(rubber,0,.975-i*.0035,.54+.041*i,.31,.012,.017,0,.083)
 for(const s of [-1,1]){
  box(cream,.183*s,.79,1.073,.17,.072,.054,.02)
  box(orange,.311*s,.785,.493,.033,.122,.255,.016,.083)
  for(let i=0;i<5;i++)box(iron,.331*s,.802-i*.004,.405+i*.045,.015,.082,.021,0,.19)
  box(amber,.31*s,.345,1.194,.126,.055,.014)
  box(orange,.428*s,.607,-.562,.321,.103,.681,.05,-.055)
  box(cream,.55*s,.626,-.679,.047,.044,.405,.019,-.055)
 }
 // Suspension, padded seat and stitched backrest. The seated avatar is
 // solved against the wheel, with its feet either side of the column.
 box(iron,0,.559,-.347,.474,.265,.494,.049)
 box(trim,0,.694,-.316,.519,.102,.41,.048)
 box(rubber,0,.747,-.272,.466,.08,.428,.039)
 box(rubber,0,.949,-.525,.49,.516,.093,.046,-.188)
 box(trim,0,.963,-.48,.412,.402,.074,.037,-.188)
 for(let i=0;i<4;i++)box(iron,0,.86+.07*i,-.424-.013*i,.354,.021,.015)
 box(orange,0,1.031,-.59,.196,.05,.024,0,-.188)
 rod(steel,-.334,.624,-.2,-.33,.81,-.117,.016)
 box(amber,-.33,.817,-.113,.079,.065,.059,.025)
 rod(iron,0,.32,.423,0,.865,.432,.123)
 box(trim,0,.867,.407,.336,.163,.227,.037,.42)
 rod(steel,0,.886,.476,0,cabin[1],cabin[2],.03)
 // Open collector with slatted walls, rear reflectors and carry handles.
 box(iron,0,.363,-.951,.986,.103,.489,.03)
 box(iron,0,.636,-.73,.98,.564,.052)
 for(const s of [-1,1]){
  box(iron,.483*s,.631,-.951,.05,.56,.487,.018)
  box(iron,.454*s,.631,-1.167,.091,.56,.059)
  box(0xe01b0d,.373*s,.505,-1.197,.18,.081,.017)
  box(orange,.488*s,.929,-.951,.067,.08,.51,.025)
  rod(steel,.483*s,.932,-1.049,.483*s,1.021,-1.049,.015)
  rod(steel,.483*s,1.021,-1.049,.483*s,1.021,-.825,.015)
  rod(steel,.483*s,1.021,-.825,.483*s,.932,-.825,.015)
  box(trim,.568*s,.683,-.405,.044,.069,.202,.019)
 }
 for(let i=0;i<7;i++)box(trim,0,.421+i*.071,-1.159,.87,.032,.046)
 for(let i=-2;i<=2;i++)box(iron,i*.148,.647,-1.183,.023,.55,.014)
 box(orange,0,.923,-1.167,.982,.087,.062,.025)
 for(let i=-2;i<=2;i++)box(cream,.127*i,.928,-1.201,.064,.043,.012)
 const body=join()

 // Steering rim in its own local XY plane.
 part(new T.TorusGeometry(cabin[3],.019,7,24),rubber,0,0,0)
 rod(iron,0,0,-.028,0,0,.04,.057,12)
 for(let i=0;i<3;i++){
  const a=i*PI*2/3
  rod(trim,0,0,0,cabin[3]*sin(a),cabin[3]*cos(a),0,.017)
 }
 rod(amber,0,0,-.031,0,0,-.026,.028)
 const wheel=join()

 function tyre(r,w){
  rod(rubber,-w/2,0,0,w/2,0,0,r-.014,20)
  for(let i=0;i<16;i++){
   const a=i*PI/8
   box(iron,0,(r-.014)*cos(a),(r-.014)*sin(a),w+.004,.028,.038,.009,a)
  }
  for(const s of [-1,1]){
   const x=s*w/2
   rod(iron,x,0,0,x+s*.009,0,0,r*.78,20)
   rod(cream,x,0,0,x+s*.016,0,0,r*.55,16)
   rod(trim,x,0,0,x+s*.024,0,0,r*.172)
   for(let i=0;i<5;i++){
    const a=2*PI*i/5
    const y=cos(a)*r*.322,z=sin(a)*r*.322
    rod(steel,x,y,z,x+s*.021,y,z,.014,6)
   }
  }
  return join()
 }
 const rear=tyre(.275,.234),front=tyre(.21,.149)
 box(0x639328,0,.252,0,.888,.491,.388,.058)
 for(let i=0;i<32;i++){
  const tuft=new T.IcosahedronGeometry(.075+.023*sin(i*3),0).scale(1,.74,1)
  part(tuft,[0x9cae33,0x829e24,0x628b33,0xaab93d][i%4],(i%8-3.5)*.107,.49+.018*cos(7*i),(Math.floor(i/8)-1.5)*.092)
 }
 const grass=join()
 return {body,wheel,rear,front,grass,paint:new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.18})}
}

export function makeMower(){
 parts??=geometry()
 const group=new T.Group()
 group.name='Cortacésped'
 function mesh(name,shape,x,y,z){
  const part=new T.Mesh(shape,parts.paint)
  part.name=name
  part.castShadow=part.receiveShadow=true
  part.position.set(x,y,z)
  group.add(part)
  return part
 }
 const body=mesh('Chasis',parts.body,0,0,0)
 const grass=mesh('Hierba recogida',parts.grass,0,.411,-.95)
 const steering=mesh('Volante',parts.wheel,0,cabin[1],cabin[2])
 steering.rotation.x=Math.asin(cabin[9])
 const tyres=[]
 for(const s of [-1,1]){
  tyres.push(mesh('Delantera',parts.front,s*.445,.21,.575))
  tyres.push(mesh('Trasera',parts.rear,s*.445,.275,-.575))
 }
 const seat=new T.Group()
 seat.position.y=.54
 group.add(seat)
 let driver,seated
 group.userData.dispose=()=>{driver?.dispose();driver=null}
 group.userData.pose=(phase,run,fall,motion)=>{
  const {driver:id,steer,time,distance,fill,roll,accel}=motion
  if(driver&&id!==seated)group.userData.dispose()
  if(!driver&&id!=null&&distance<75){
   seated=id
   driver=seatDriver(seat,0,cabin,motion.driverModel?.(id,0)??makePerson(4))
  }
  const turn=steer*1.16
  const bounce=id!=null?.0023*sin(58*time):0
  body.position.y=bounce
  seat.position.y=.54+bounce
  seat.rotation.set(accel*.004,0,-roll)
  driver?.pose(distance<80,steer,turn,time)
  steering.rotation.z=-turn
  for(const tyre of tyres){
   const front=tyre.geometry===parts.front
   tyre.rotation.set(phase*(front?.275/.21:1),front?steer:0,0,'YXZ')
  }
  grass.visible=fill>0
  grass.scale.y=min(1,max(.02,fill||0))
 }
 return group
}
