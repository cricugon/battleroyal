import * as T from 'three'
import {machineParts} from './machineParts.js'
import {seatDriver} from './vehicles.js'
import {makePerson} from './models.js'
import {ghost} from './online/ghost.js'

// Metros en el sistema del coche. +Z es el morro y +X el lado del conductor.
export const BAG_SEATS=[[-.335,.633,-1.636],[.335,.633,-1.636]]
const cabin=[.363,.922,.187,.171,.528,-.167,.275,.87]
const {PI,sin,cos}=Math
const black=0x090b0f,graphite=0x20232b,carbon=0x11151c,edge=0x3e454f
const copper=0xd38c60,bronze=0x874634,silver=0xbbc5d0,red=0xe91930
const paint=new T.MeshStandardMaterial({vertexColors:true,metalness:.29,roughness:.36,side:T.DoubleSide})
const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide})
const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const glass=new T.MeshStandardMaterial({color:0x5b798b,metalness:.2,roughness:.23,
 side:T.DoubleSide,forceSinglePass:true,transparent:true,opacity:.43,depthWrite:false})
function group(name,parent){
 const g=new T.Group()
 g.name=name
 parent?.add(g)
 return g
}
function mesh(parent,geometry,name,material=paint){
 const o=new T.Mesh(geometry,material)
 o.castShadow=o.receiveShadow=material===paint||material===cloth
 o.name=name
 parent?.add(o)
 return o
}

// Dos asas de cincha cosidas hasta la base. Al abrir la cremallera se
// apartan con la solapa, dejando libre la boca para el gesto del guardia.
let luggage
function bagParts(){
 const {box,rod,part,join}=machineParts()
 const nylon=0x181a20,seam=0x373944
 box(nylon,0,.147,0,.602,.29,.341,.076)
 for(const s of [-1,1]){
  box(black,.273*s,.157,0,.089,.294,.306,.042)
  box(nylon,.306*s,.137,0,.038,.182,.242,.017)
  box(seam,.325*s,.197,0,.007,.012,.2)
  box(black,0,.197,.16*s,.527,.219,.045,.02)
  box(seam,0,.284,.182*s,.485,.01,.004)
  for(const x of [-.155,.155])box(carbon,x,.154,.181*s,.036,.261,.013,.006)
  for(let i=0;i<3;i++)part(new T.BoxGeometry(.016,.09,.003).rotateZ(-.43),
   i===0?copper:0x8c939a,.036*(i-1),.138,s*.184)
 }
 box(black,0,.279,0,.521,.025,.275,.011)
 const flour=new T.SphereGeometry(1,32,14,0,PI*2,0,PI/2).scale(.252,.022,.129)
 const pos=flour.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i)
  pos.setY(i,pos.getY(i)+.004*cos(71*x+36*z)*sin(92*z-28*x)+.002*sin(221*x)*cos(152*z))
 }
 flour.computeVertexNormals()
 part(flour,0xf6edd8,0,.285,0)
 const body=join()
 box(nylon,0,.315,0,.569,.053,.325,.025)
 box(silver,.21,.313,-.164,.051,.011,.008)
 box(edge,.254,.315,-.17,.044,.02,.012,.005)
 for(const s of [-1,1]){
  const a=[[-.155,.318,.138*s],[-.12,.436,.059*s],[-.071,.473,.016*s],
   [.071,.473,.016*s],[.12,.436,.059*s],[.155,.318,.138*s]]
  for(let i=1;i<a.length;i++)rod(black,...a[i-1],...a[i],.015,6)
 }
 box(graphite,0,.473,0,.163,.039,.061,.018)
 return {body,flap:join().translate(0,-.303,-.159)}
}
export function sportBag(){
 const shape=luggage??=bagParts()
 const bag=mesh(null,shape.body,'Bolsa de deporte',cloth)
 const top=mesh(bag,shape.flap,'Cremallera y asas',cloth)
 top.position.set(0,.303,.159)
 bag.userData.open=k=>{top.rotation.x=1.79*k}
 return bag
}

// Los pliegues de chapa y el cristal siguen el mismo contorno angular.
function panels(){
 const p=machineParts()
 function face(color,a,b,c,d){
  const g=new T.BufferGeometry(),pts=d?[...a,...b,...c,...a,...c,...d]:[...a,...b,...c]
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(2*pts.length/3),2))
  g.computeVertexNormals()
  p.part(g,color,0,0,0)
 }
 function strip(color,a,b){
  for(let i=1;i<a.length;i++)face(color,a[i-1],b[i-1],b[i],a[i])
 }
 return {...p,face,strip}
}

function wheelGeometry(){
 const {rod,part,join}=machineParts()
 rod(black,-.112,0,0,.112,0,0,.31,28)
 rod(graphite,.11,0,0,.119,0,0,.288,28)
 rod(black,.119,0,0,.12,0,0,.26,28)
 rod(0x555962,.119,0,0,.123,0,0,.189,24)
 part(new T.TorusGeometry(.244,.009,5,28).rotateY(PI/2),bronze,.126,0,0)
 for(let i=0;i<5;i++){
  const a=2*PI*i/5
  for(const d of [-1,1]){
   const y=.241*cos(a+.23*d),z=.241*sin(a+.23*d)
   rod(graphite,.141,.064*cos(a),.064*sin(a),.127,y,z,.022,5)
   rod(copper,.161,.064*cos(a),.064*sin(a),.147,y,z,.008,5)
  }
  rod(silver,.157,.041*cos(a),.041*sin(a),.175,.041*cos(a),.041*sin(a),.007,5)
 }
 rod(black,.13,0,0,.17,0,0,.061,12)
 rod(copper,.17,0,0,.174,0,0,.027,10)
 return join()
}

function seats({box,rod,part,join}){
 box(black,0,.29,-.163,1.58,.12,2.44)
 box(carbon,0,.75,.451,1.571,.25,.367,.043)
 box(edge,0,.876,.452,1.53,.036,.34,.016)
 box(black,0,.897,.286,.28,.196,.03,.013)
 box(0x225788,0,.902,.268,.243,.148,.016)
 box(carbon,0,.482,-.055,.186,.157,.865,.026)
 rod(black,0,.53,.069,0,.616,.052,.025)
 box(edge,0,.627,.048,.049,.043,.058,.018)
 for(const s of [-1,1]){
  const x=s*cabin[0]
  box(graphite,x,.438,-.113,.498,.14,.536,.04)
  box(black,x,.716,-.413,.51,.611,.119,.047,-.136)
  box(graphite,x,1.069,-.46,.262,.245,.113,.044,-.136)
  for(const dx of [-.19,.19]){
   box(edge,x+dx,.739,-.36,.071,.602,.12,.033,-.136)
   box(bronze,x+dx,.722,-.291,.013,.538,.012,0,-.136)
  }
  box(black,x,.746,-1.16,.671,.572,.124,.044,-.158)
  box(graphite,x,1.056,-1.193,.295,.178,.121,.046)
 }
 rod(black,.363,.761,.477,.363,.922,.187,.053)
 const inside=join()
 part(new T.TorusGeometry(.167,.017,6,24),black,0,0,0)
 box(carbon,0,0,0,.139,.111,.051,.02)
 for(const d of [-1,1])rod(edge,0,0,0,d*.163,.016,0,.019)
 rod(black,0,0,0,0,-.148,0,.026)
 box(copper,0,0,-.028,.051,.025,.005)
 return {inside,steering:join()}
}

function bodyParts(p){
 const {part,box,rod,face,strip,join}=p
 box(carbon,0,.329,.004,1.278,.332,4.087,.077)
 box(graphite,0,.441,0,1.792,.529,1.716,.04)
 box(black,0,.465,1.304,1.454,.42,1.138)
 box(black,0,.465,-1.318,1.438,.32,1.273)
 // Piso del hueco trasero y las dos aletas, dejando libre la boca del maletero.
 box(carbon,0,.599,-1.606,1.442,.068,.836)
 box(graphite,0,.394,-1.846,1.701,.472,.417,.05)
 box(black,0,.31,-2.015,1.687,.192,.144,.045)
 box(carbon,0,.537,-2.043,1.705,.055,.041)
 box(black,0,.47,1.837,1.692,.499,.483,.091)
 box(graphite,0,.461,1.967,1.762,.374,.219,.066)
 box(carbon,0,.199,1.866,1.774,.14,.475,.034)
 box(bronze,0,.173,2.079,1.691,.021,.059,.009)
 // Molduras en la línea de cintura. Cada sección va del faldón al techo.
 const profile=[
  [-2.025,.826,.744,1.013],[-1.78,.901,.753,.994],[-1.01,.916,.756,.966],
  [-.351,.91,.759,.94],[.529,.891,.763,.895],[1.358,.915,.762,.815],
  [1.874,.856,.713,.743],[2.028,.765,.667,.683]
 ]
 for(const s of [-1,1]){
  let prev
  for(const [z,x,belt,h] of profile){
   const section=[[s*(x-.05),.671,z],[s*x,belt-.04,z],[s*(x+.004),belt,z],
    [s*(x-.028),h-.042,z],[s*(x-.079),h,z]]
   if(prev)strip(graphite,prev,section)
   prev=section
  }
  for(const axle of [-1.218,1.218]){
   for(let i=0;i<16;i++){
    const ring=(j,r)=>[s*.899,.31+r*sin(j*PI/16),axle+r*cos(j*PI/16)]
    const a=ring(i,.34),b=ring(i+1,.34)
    face(graphite,a,b,[b[0],.728,b[2]],[a[0],.728,a[2]])
    face(edge,a,b,ring(i+1,.357),ring(i,.357))
    face(black,a,b,[s*.613,b[1],b[2]],[s*.613,a[1],a[2]])
   }
   box(0xc11924,s*.885,.348,axle-.132,.019,.137,.064,.008)
  }
  box(graphite,.847*s,.457,.002,.107,.562,1.764,.023)
  box(carbon,s*.871,.185,0,.11,.087,1.769,.015)
  box(copper,s*.927,.185,0,.008,.014,1.681)
  face(0x32353e,[s*.904,.23,-.88],[s*.904,.23,.853],[s*.904,.274,.832],[s*.904,.432,-.795])
  face(black,[s*.906,.24,.376],[s*.906,.24,.835],[s*.906,.348,.802])
  rod(bronze,s*.91,.408,-.797,s*.91,.259,.831,.008,4)
  rod(edge,s*.913,.761,-.904,s*.913,.72,.865,.006,4)
  for(const end of [-1,1])box(graphite,s*.815,.459,1.725*end,.16,.509,.358,.031)
  for(const z of [-.41,.462])rod(black,.909*s,.208,z,.909*s,.888,z-.011,.007,4)
  for(const z of [-.751,-.262])box(edge,.89*s,.84,z,.036,.03,.139,.009)
  // Pilar posterior, borde del portón y contorno de las ventanillas.
  box(graphite,s*.766,.827,-1.572,.189,.359,.873,.042)
  face(graphite,[s*.812,.972,-1.912],[s*.815,1.0,-1.084],
   [s*.665,1.387,-.863],[s*.645,1.385,-1.055])
  rod(graphite,s*.784,.96,-1.916,s*.673,1.358,-1.069,.059)
  rod(graphite,s*.801,1,-1.107,s*.656,1.355,-.852,.044)
  rod(black,s*.831,.913,-.488,s*.687,1.381,-.487,.051)
  rod(black,s*.812,.938,-.427,s*.673,1.369,-.427,.019)
  rod(graphite,s*.662,1.363,-.995,s*.661,1.351,.162,.062)
  rod(graphite,s*.661,1.351,.162,s*.804,.884,.793,.048)
  rod(black,s*.828,.953,-1.139,s*.821,.873,.794,.018)
  // Espejos plegados hacia delante, intermitente y carcasa de carbono.
  rod(black,.789*s,.926,.511,.937*s,.978,.456,.027)
  box(carbon,.972*s,1.014,.464,.192,.1,.132,.034)
  box(silver,.975*s,1.015,.399,.146,.067,.017,.007)
  box(0xf6c29d,.998*s,.992,.527,.109,.011,.007)
  // Capó inclinado y tomas de aire de la defensa delantera.
  const hood=profile.slice(4).map(([z,x,,h])=>[s*(x-.079),h,z])
  const rib=hood.map(([,y,z])=>[s*(.608-.1*(z-.5)),y+.038,z])
  strip(graphite,hood,rib)
  strip(0x171c22,rib,rib.map(([,y,z])=>[0,y-.012,z]))
  face(black,[s*.529,.564,2.08],[s*.871,.617,2.042],[s*.853,.302,2.068],[s*.457,.288,2.087])
  rod(bronze,s*.816,.324,2.089,s*.51,.32,2.099,.011)
  rod(bronze,s*.51,.32,2.099,s*.619,.47,2.099,.011)
  for(let i=0;i<3;i++)rod(edge,.651*s,.38+i*.039,2.089,.821*s,.38+i*.039,2.083,.009,5)
  // Difusor y tubos gemelos.
  for(const dx of [-.067,.067]){
   const x=(.616+dx)*s
   rod(silver,x,.304,-2.024,x,.304,-2.108,.063,16)
   rod(black,x,.304,-2.109,x,.304,-2.111,.052,16)
  }
  for(const x of [.16,.36])box(carbon,s*x,.214,-2.018,.034,.114,.169,.008)
  box(red,s*.678,.47,-2.054,.191,.027,.02,.009)
 }
 box(graphite,0,1.382,-.448,1.356,.087,1.293,.043)
 box(black,0,1.427,-.349,1.184,.011,.771,.004)
 part(new T.ConeGeometry(.053,.091,6).scale(.68,1,1.5).rotateX(-.27),black,0,1.469,-.871)
 // Parrilla y pilotos diurnos triangulares.
 for(let i=0;i<4;i++)box(black,0,.327+i*.052,2.076,.842+i*.032,.038,.045)
 face(black,[-.39,.682,2.076],[.39,.682,2.076],[.332,.513,2.095],[-.332,.513,2.095])
 for(const s of [-1,1]){
  const a=[s*.353,.656,2.089],b=[s*.843,.713,1.983],c=[s*.636,.547,2.079]
  face(black,a,b,c)
  rod(silver,...a,...b,.016)
  rod(silver,...a,...c,.014)
  rod(silver,...c,...b,.011)
  rod(edge,.818*s,.692,2.009,.875*s,.711,1.79,.019)
 }
 const body=join()
 face(silver,[-.677,1.356,.169],[.677,1.356,.169],[.81,.879,.789],[-.81,.879,.789])
 for(const s of [-1,1]){
  face(silver,[.817*s,.95,-1.114],[.819*s,.92,-.471],[.68*s,1.363,-.477],[.676*s,1.365,-.872])
 }
 const windows=join()
 for(const s of [-1,1]){
  const a=[s*.36,.656,2.103],b=[s*.841,.712,1.998],c=[s*.637,.548,2.092]
  rod(0xe4f6ff,...a,...b,.014)
  rod(0xe4f6ff,...a,...c,.012)
  rod(0xe4f6ff,...b,...c,.012)
  box(0xd7f1ff,s*.715,.39,2.098,.131,.015,.009)
 }
 return {body,windows,headlights:join()}
}

const hinge=[0,1.387,-1.051]
function gateParts({box,rod,face,join}){
 // El eje incluye el cristal, el alerón y toda la franja de luz.
 const hinged=()=>join().translate(0,-hinge[1],-hinge[2])
 box(graphite,0,.809,-2.006,1.429,.378,.087,.034,-.154)
 box(carbon,0,.643,-2.036,1.427,.054,.074,.011)
 box(carbon,0,.934,-2.008,1.494,.084,.104,.018)
 box(red,0,.938,-2.066,1.445,.019,.008)
 box(carbon,0,1.387,-1.159,1.421,.089,.286,.034)
 box(graphite,0,1.425,-1.281,1.466,.032,.199,.014,-.097)
 box(red,0,1.383,-1.305,.635,.019,.021)
 for(const s of [-1,1]){
  rod(graphite,s*.684,.969,-1.99,s*.646,1.37,-1.12,.045)
  rod(black,s*.698,.953,-1.947,s*.642,1.322,-1.121,.019)
  box(black,.676*s,1.38,-1.31,.087,.068,.229,.016,.33)
  // Piloto escalonado sobre el portón, saliente hacia las aletas.
  box(carbon,.591*s,.89,-2.014,.323,.124,.105,.019)
  const a=[s*.371,.935,-2.075],b=[s*.725,.938,-2.069],c=[s*.63,.858,-2.075]
  rod(red,...a,...b,.014)
  rod(red,...a,...c,.012)
  rod(red,...b,...c,.014)
  box(0xe8ebee,s*.59,.84,-2.063,.092,.012,.014)
 }
 box(black,0,.744,-2.048,.533,.121,.023,.011)
 rod(black,0,1.029,-1.92,.403,1.053,-1.864,.011,5)
 const gate=hinged()
 face(silver,[-.677,.964,-1.989],[.677,.964,-1.989],[.646,1.362,-1.12],[-.646,1.362,-1.12])
 const rear=hinged()
 box(0xeb1a24,0,.938,-2.073,1.389,.013,.005)
 const strip=hinged()
 for(const s of [-1,1]){
  rod(0xff1717,s*.374,.935,-2.081,s*.718,.939,-2.076,.016)
  rod(0xff1717,s*.374,.935,-2.081,s*.632,.855,-2.081,.013)
  rod(0xff1717,s*.718,.939,-2.076,s*.632,.855,-2.081,.014)
 }
 box(0xff3131,0,1.383,-1.317,.636,.02,.008)
 return {gate,rear,strip,brakes:hinged()}
}

// Un único atlas pequeño para matrícula, emblemas y distintivos del FR.
function insignia(){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.width=512;canvas.height=256
 g.textAlign='center'
 g.fillStyle='#f9f8ed';g.fillRect(0,0,512,110)
 g.fillStyle='#15377a';g.fillRect(0,0,45,110)
 g.fillStyle='white';g.font='bold 34px Arial';g.fillText('E',23,97)
 g.fillStyle='#f7cd4f'
 for(let i=0;i<12;i++)g.fillRect(21+15*sin(i*PI/6),24+15*cos(i*PI/6),3,3)
 g.fillStyle='#14191f';g.font='bold 106px Arial';g.fillText('0322 RBL',278,91,421)
 g.fillStyle='#edb07d';g.font='bold 52px Arial';g.fillText('C U P R A',249,167)
 g.fillStyle='white';g.font='italic 900 61px Arial';g.fillText('F',379,233)
 g.fillStyle='#ff253d';g.fillText('R',415,233)
 for(const s of [-1,1]){
  g.beginPath()
  for(const [x,y] of [[0,193],[58,181],[36,209],[51,207],[14,250],[18,227],[11,230],[31,201],[0,211]])g.lineTo(95+s*x,y)
  g.closePath()
  g.fillStyle='#fab273';g.fill()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.1})
 function patch(w,h,x,y,u,v){
  const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,(x+u*uv.getX(i))/512,1-(y+v*(1-uv.getY(i)))/256)
  return geo
 }
 return {
  material,
  plate:patch(.486,.106,0,0,512,110),name:patch(.721,.068,0,111,512,64),
  fr:patch(.114,.064,347,181,99,66),logo:patch(.125,.083,31,179,128,76)
 }
}
function badges(body,gate,marks){
 if(!marks)return
 function add(key,x,y,z,rear=false){
  const o=mesh(rear?gate:body,marks[key],key,marks.material)
  o.position.set(x,y,z)
  if(rear){
   o.position.y-=hinge[1];o.position.z-=hinge[2]
   o.rotation.y=PI
  }
 }
 for(const r of [false,true]){
  add('plate',0,r?.745:.409,r?-2.069:2.104,r)
  add('fr',r?-.576:.239,r?.781:.606,r?-2.072:2.103,r)
  add('logo',0,r?.898:.6,r?-2.078:2.101,r)
 }
 add('name',0,.833,-2.069,true)
}

let prototype
export function createCupra(){
 const parts=panels()
 const shape=prototype??={...bodyParts(parts),...seats(parts),...gateParts(parts),tyre:wheelGeometry(),marks:insignia()}
 const car=group('Cupra FR del cura')
 const body=mesh(car,shape.body,'Carrocería negra')
 mesh(body,shape.windows,'Cristales',glass)
 mesh(body,shape.inside,'Asientos deportivos')
 const front=mesh(body,shape.headlights,'Faros',glow)
 const gate=mesh(body,shape.gate,'Portón y alerón')
 gate.position.set(...hinge)
 const brakes=mesh(gate,shape.brakes,'Freno',glow)
 const strip=mesh(gate,shape.strip,'Luz de posición',glow)
 mesh(gate,shape.rear,'Luneta',glass)
 badges(body,gate,shape.marks)
 const wheel=mesh(body,shape.steering,'Volante')
 wheel.position.set(cabin[0],cabin[1],cabin[2])
 const tyres=[]
 for(const z of [1.218,-1.218])for(const s of [1,-1]){
  const tyre=mesh(car,shape.tyre,'Llanta')
  tyre.position.set(s*.756,.31,z)
  tyre.scale.x=s
  tyres.push(tyre)
 }
 const bags=BAG_SEATS.map(xyz=>{
  const bag=sportBag()
  bag.position.set(...xyz)
  body.add(bag)
  return bag
 })
 const seat=group('Conductor',body),occupant={body:seat}
 seat.position.y=.54
 let driver,seated
 function release(){
  ghost(occupant,false)
  driver?.dispose()
  driver=null
 }
 car.userData.bags=bags
 car.userData.open=k=>{gate.rotation.x=1.242*k}
 car.userData.dispose=release
 car.userData.pose=(phase=0,run,fall,motion={})=>{
  const {driver:id,time=0,steer=0,accel=0,roll=0,distance=0,fill=0}=motion
  if(driver&&id!==seated)release()
  if(!driver&&id!=null&&distance<65){
   seated=id
   driver=seatDriver(seat,0,cabin,motion.driverModel?.(id,0)??makePerson(4))
  }
  if(driver)ghost(occupant,!!motion.cinematic)
  const angle=Math.min(.59,Math.max(-.59,steer))
  wheel.rotation.set(-.34,0,1.8*angle)
  driver?.pose(distance<72,steer,1.8*angle,time)
  body.rotation.set(-accel*.002,0,roll)
  for(let i=0;i<4;i++)tyres[i].rotation.set(phase,i<2?angle:0,0,'YXZ')
  front.visible=id!=null
  strip.visible=id!=null
  brakes.visible=id!=null&&motion.brake>.28
  for(const bag of bags)bag.visible=!!fill
 }
 car.userData.pose()
 return car
}
