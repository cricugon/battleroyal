import * as T from 'three'
import {machineParts} from './machineParts.js'
import {seatDriver} from './vehicles.js'
import {makePerson} from './models.js'
import {makeFiestaActor,sitFiestaActor} from './fiestaActors.js'
import {ghost} from './online/ghost.js'
import {billboards,plumeMaterial} from './plumes.js'

// Metros en el sistema de la pickup, +Z hacia el motor. Los mismos anclajes
// sirven en la animación de carga y al viajar en la sala compartida.
export const rideSeats=[[.624,1.26,-1.455,-1.70],[-.624,1.26,-1.025,1.7],[-.624,1.26,-1.683,1.37]]
export const gearSpots=[[.44,.91,-.483,Math.PI],[-.44,.91,-.483,Math.PI],[0,.91,-1.996,Math.PI]]
const roles=['guitar','slim','violet']
const {PI,sin,cos}=Math
const black=0x14191c,rubber=0x242729,iron=0x313a3e,chrome=0xc6cece,steel=0x828d90
const teal=0x157179,ice=0xe5eae0,gold=0xf8b12b,green=0x14533e,blue=0x1b60be,red=0xb3101b
const paint=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.5})
const glass=new T.MeshStandardMaterial({color:0x9bc4cd,transparent:true,opacity:.26,
 side:T.DoubleSide,forceSinglePass:true,roughness:.16,metalness:.24,depthWrite:false})
const lit=new T.MeshBasicMaterial({vertexColors:true})
const cabin=[.375,1.176,.601,.183,.793,.186,.48,.979]
const models=new Map()
function chassis(name){
 const g=new T.Group()
 g.name=name
 g.userData.dispose=()=>{}
 return g
}
function mesh(g,shape,name,material=paint){
 const m=new T.Mesh(shape,material)
 m.castShadow=m.receiveShadow=material===paint
 m.name=name
 g.add(m)
 return m
}
function part(id,make){
 if(!models.has(id))models.set(id,make())
 return models.get(id)
}
// Cada rótulo se dibuja una vez, con resolución limitada incluso en móvil.
function decal(parent,text,bg,fg,x,y,z,width,height,angle=0){
 if(typeof document==='undefined')return
 const material=part(text,()=>{
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=64
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(0,0,256,64)
  ctx.font='900 48px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle=fg;ctx.fillText(text,128,34,245)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return new T.MeshStandardMaterial({map,roughness:.56})
 })
 const q=mesh(parent,part('plane',()=>new T.PlaneGeometry()),text,material)
 q.position.set(x,y,z);q.rotation.y=angle;q.scale.set(width,height,1)
}
function wheelShape(){
 const {rod,part,join}=machineParts()
 rod(black,-.12,0,0,.12,0,0,.354,24)
 rod(rubber,.116,0,0,.131,0,0,.327,24)
 rod(steel,.129,0,0,.141,0,0,.223,24)
 rod(iron,.142,0,0,.145,0,0,.198,24)
 for(let i=0;i<8;i++){
  const a=i*PI/4,y=.126*cos(a),z=.126*sin(a)
  part(new T.BoxGeometry(.032,.16,.048).rotateX(a),chrome,.147,y,z)
  for(const d of [0,PI/8]){
   const b=a+d
   part(new T.BoxGeometry(.244,.019,.066).rotateX(b),black,0,.351*cos(b),.351*sin(b))
  }
 }
 rod(steel,.145,0,0,.168,0,0,.076,12)
 rod(black,.168,0,0,.171,0,0,.051,12)
 for(let i=0;i<5;i++)rod(chrome,.167,.062*cos(i*1.257),.062*sin(i*1.257),.18,.062*cos(i*1.257),.062*sin(i*1.257),.01,6)
 return join()
}
function wheels(parent,base=1.218,track=.765){
 const pieces=[]
 for(const front of [true,false])for(const side of [1,-1]){
  const tyre=mesh(parent,part('wheel',wheelShape),'Neumático')
  tyre.position.set(side*track,.354,front?base:-base)
  tyre.scale.x=side
  pieces.push(tyre)
 }
 return pieces
}
// Los pasos de rueda dejan libre la parte móvil de la suspensión. La caja
// y el capó van por encima, independientes de los cuatro neumáticos.
function lower(parts,colour,base,end,tread){
 const {part,box,rod}=parts
 box(black,0,.45,0,1.26,.42,end*2-.08,.09)
 box(colour,0,.607,0,1.81,.48,2*base-.81,.035)
 for(const s of [-1,1]){
  box(colour,0,.61,s*(base+.42+end)/2,1.82,.48,end-base-.42,.04)
  box(iron,0,.441,s*(end+.02),1.914,.207,.19,.04)
  box(chrome,0,.52,s*(end+.074),1.872,.037,.106)
  box(black,s*.906,.394,0,.113,.144,2*base-.83)
  for(const ax of [base,-base]){
   const geometry=new T.TorusGeometry(.426,.048,5,14,PI).rotateY(PI/2)
   part(geometry,iron,tread*s,.365,ax)
   for(let j=1;j<=7;j++){
    const a=PI*j/8
    rod(steel,(tread+.04)*s,.365+.426*sin(a),ax+.426*cos(a),
      (tread+.055)*s,.365+.426*sin(a),ax+.426*cos(a),.011,5)
   }
  }
  // Espejos, intermitentes y ópticas.
  box(black,s*.642,.873,end,.48,.27,.078,.03)
  box(ice,s*.612,.893,end+.041,.375,.145,.022)
  box(0xe88717,s*.824,.879,end+.042,.068,.168,.026)
  box(black,s*.83,.822,-end,.157,.42,.13,.021)
  for(const [y,h,c] of [[.703,.144,red],[.83,.078,ice],[.952,.153,0xd0221c]])box(c,s*.83,y,-end-.067,.123,h,.021)
 }
 box(black,0,.864,end, .866,.36,.069,.024)
 for(let i=0;i<5;i++)box(i===2?chrome:iron,0,.731+.065*i,end+.044,.832,.029,.03)
 box(chrome,0,.868,end+.061,.199,.119,.024,.01)
 box(black,0,.869,end+.077,.128,.071,.02)
}
function mirrors({box,rod},z){
 for(const s of [-1,1]){
  rod(iron,.808*s,1.197,z,.979*s,1.257,z,.032)
  box(black,1.017*s,1.296,z,.202,.146,.11,.041)
  box(steel,1.017*s,1.296,z-.057,.176,.107,.013)
 }
}

function pickupParts(){
 const batch=machineParts(),{part,box,rod,join}=batch
 lower(batch,teal,1.218,2.155,.917)
 box(teal,0,.834,.03,1.848,.115,4.267,.034)
 box(teal,0,1.009,1.573,1.825,.232,1.197,.066,.059)
 box(0x19656e,0,1.14,1.451,1.1,.047,.76,.019,.059)
 box(black,0,1.162,1.832,.761,.042,.034)
 box(iron,0,1.131,1.007,1.68,.145,.33,.041)
 // Cabina con dos butacas y panel cortafuegos detrás de la luna.
 box(teal,0,1.085,-.214,1.80,.376,.098,.021)
 box(ice,0,1.851,.354,1.765,.11,1.243,.046)
 box(black,0,1.799,.354,1.72,.041,1.181)
 box(iron,0,1.084,.881,1.678,.189,.317,.055)
 box(black,0,.967,.28,.274,.197,1.02,.067)
 box(steel,0,1.081,.541,.134,.033,.285,.015)
 rod(black,0,1.079,.535,0,1.182,.488,.018)
 box(black,0,1.19,.484,.063,.071,.072,.022)
 for(const s of [-1,1]){
  const x=s*.375
  box(iron,x,.705,.18,.573,.206,.528,.065)
  box(black,x,1.034,-.051,.577,.704,.134,.052,-.15)
  box(iron,x,1.44,-.099,.304,.235,.133,.045,-.12)
  box(teal,s*.859,.815,.279,.143,.766,.959,.023)
  box(teal,s*.859,1.001,.897,.143,.394,.337,.018)
  box(0x12515b,s*.934,.51,.279,.037,.054,.959)
  box(ice,s*.932,.742,.279,.02,.081,.959)
  box(gold,s*.934,.669,.279,.018,.037,.959)
  box(black,s*.949,1.108,.008,.036,.046,.179,.01)
  box(ice,s*.812,1.514,-.173,.138,.642,.165,.014)
  rod(ice,.817*s,1.179,1.082,.815*s,1.826,.881,.053)
  rod(black,.802*s,1.158,.006,.802*s,1.803,.006,.017)
  box(steel,.967*s,.352,.244,.139,.054,.992,.021)
  for(let i=0;i<5;i++)box(iron,s*.961,.382,.413+.039*i,.112,.008,.012)
 }
 mirrors(batch,.867)
 rod(iron,.375,1.076,.902,.375,1.176,.601,.064,12)
 // Piso nervado, travesaños, banco corrido, dos estribos y anillas.
 box(rubber,0,.881,-1.223,1.817,.049,1.98)
 for(let j=-7;j<=7;j++)box(iron,j*.104,.906,-1.203,.045,.009,1.877)
 for(const s of [1,-1]){
  box(teal,.904*s,1.083,-1.216,.11,.474,1.961,.024)
  box(black,.904*s,1.314,-1.229,.122,.032,1.988)
  box(ice,.962*s,.956,-1.202,.013,.067,1.883)
  box(gold,.962*s,.892,-1.202,.013,.025,1.883)
  box(0x965731,.652*s,1.235,-1.414,.387,.05,1.35,.014)
  box(0xc0864b,.652*s,1.254,-1.414,.345,.015,1.336)
  for(const z of [-1.988,-.827]){
   box(steel,.652*s,1.079,z,.331,.331,.064)
   rod(iron,.888*s,1.305,z,.888*s,1.374,z,.016)
   rod(iron,.888*s,1.372,z,.888*s,1.372,z+.108,.016)
   rod(iron,.888*s,1.37,z+.108,.888*s,1.305,z+.108,.016)
  }
  box(black,.851*s,.383,-2.262,.207,.052,.044)
 }
 box(black,0,.835,-2.151,1.425,.168,.154)
 const body=join()
 box(ice,0,1.491,-.205,1.547,.589,.016)
 box(ice,0,1.49,.977,1.599,.658,.014,0,-.303)
 for(const s of [1,-1])box(ice,.812*s,1.489,.428,.016,.594,1.012)
 const windows=join()
 box(teal,0,.204,0,1.566,.412,.07,.02)
 box(black,0,.406,0,1.564,.035,.086)
 box(iron,0,.291,-.042,.239,.063,.021)
 box(ice,0,.091,-.04,1.497,.065,.016)
 for(const s of [-1,1]){
  box(steel,.634*s,.001,-.034,.137,.041,.045)
  for(let j=0;j<3;j++)part(new T.BoxGeometry(.047,.128,.01).rotateZ(-s*.5),gold,(.43+j*.106)*s,.219,-.041)
 }
 const tailgate=join()
 part(new T.TorusGeometry(.179,.018,6,24),black,0,0,0)
 for(let i=0;i<3;i++)part(new T.BoxGeometry(.036,.16,.023).rotateZ(i*2*PI/3),iron,.091*sin(i*2*PI/3),-.091*cos(i*2*PI/3),0)
 box(black,0,0,0,.112,.094,.069,.022)
 const steering=join()
 for(const s of [1,-1])box(0xff2914,.83*s,.957,-2.239,.118,.123,.02)
 const brake=join()
 for(const s of [1,-1])box(0xfff3cf,.612*s,.893,2.217,.365,.122,.018)
 return {body,windows,tailgate,steering,brake,lights:join()}
}
function anchored(parent,item,[x,y,z,yaw]){
 item.position.set(x,y,z)
 item.rotation.y=yaw
 parent.add(item)
 return item
}
function loadBand(body){
 const band=chassis('Músicos en la caja')
 const people=roles.map((role,i)=>anchored(band,makeFiestaActor(role),rideSeats[i]))
 const cargo=gearSpots.map((spot,i)=>anchored(band,createGear(i),spot))
 body.add(band)
 let resting=false
 return {
  update(time,distance){
   band.visible=true
   if(distance>=43&&resting)return
   resting=distance>=43
   for(let i=0;i<people.length;i++)sitFiestaActor(people[i],time,i)
  },
  hide(){band.visible=false},
  dispose(){
   for(const node of [...people,...cargo])node.userData.dispose?.()
   body.remove(band)
  }
 }
}
export function createPickup(){
 const g=chassis('Pickup del ferial'),model=part('pickup',pickupParts)
 const body=mesh(g,model.body,'Chasis y caja abierta')
 mesh(body,model.windows,'Cristales de la cabina',glass)
 const gate=g.userData.tailgate=mesh(body,model.tailgate,'Portón abatible')
 gate.position.set(0,.91,-2.191)
 const tyres=wheels(g)
 const wheel=mesh(body,model.steering,'Volante')
 wheel.position.set(cabin[0],cabin[1],cabin[2])
 const brake=mesh(body,model.brake,'Freno',lit),lights=mesh(body,model.lights,'Faros',lit)
 brake.visible=lights.visible=false
 const seat=chassis('Conductor')
 seat.position.y=.54
 body.add(seat)
 for(const side of [-1,1])decal(body,'ROBLEDO','#f8f6df','#194e51',.934*side,.951,.409,.549,.158,side*PI/2)
 decal(body,'3245 RBL','#e8f0f3','#132534',0,.605,-2.249,.476,.116,PI)
 decal(body,'3245 RBL','#e8f0f3','#132534',0,.592,2.257,.476,.116)
 let driver,seated,band
 const occupant={body:seat}
 function release(){
  ghost(occupant,false)
  driver?.dispose()
  driver=null
 }
 g.userData.dispose=()=>{release();band?.dispose();band=null}
 g.userData.pose=(phase=0,run,fall,motion={})=>{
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
  body.rotation.set(-accel*.0028,0,roll)
  body.position.y=(id==null?0:.002*sin(41*time))-(fill?.022:0)
  for(let i=0;i<4;i++)tyres[i].rotation.set(phase,i<2?angle:0,0,'YXZ')
  lights.visible=id!=null
  brake.visible=id!=null&&motion.brake>.28
  if(fill){
   band??=loadBand(body)
   band.update(time,distance)
  }else band?.hide()
 }
 return g
}

function gearShape(amp){
 const {box,rod,join}=machineParts()
 if(amp){
  box(black,0,.323,0,.43,.646,.396,.028)
  box(iron,0,.326,.197,.379,.573,.008)
  for(const [y,r] of [[.244,.166],[.51,.072]]){
   rod(black,0,y,.2,0,y,.208,r,20)
   rod(rubber,0,y,.21,0,y,.211,r*.84,20)
   rod(black,0,y,.21,0,y,.219,r*.41,16)
   rod(iron,0,y,.22,0,y,.225,r*.34,16)
  }
  for(const s of [-1,1]){
   box(iron,.214*s,.362,0,.013,.126,.177)
   box(black,.221*s,.362,0,.014,.082,.14)
   rod(steel,.224*s,.369,-.068,.224*s,.369,.068,.011)
   for(const z of [-1,1])box(iron,.189*s,.617,.171*z,.052,.059,.052,.009)
  }
  box(gold,.123,.54,.208,.072,.036,.021)
 }else{
  box(black,0,.14,0,.634,.278,.315,.019)
  for(const y of [.018,.194,.267])box(steel,0,y,0,.644,.023,.324)
  for(const s of [1,-1]){
   box(chrome,.301*s,.14,0,.026,.267,.326)
   box(steel,.161*s,.193,.162,.062,.086,.016)
   box(gold,.161*s,.193,.174,.059,.025,.008)
   rod(steel,.081*s,.132,.169,.081*s,.106,.205,.013)
  }
  rod(rubber,-.091,.106,.205,.091,.106,.205,.018)
 }
 return join()
}
export function createGear(i=0){
 const speaker=i<2
 const g=chassis(speaker?'Altavoz de escenario':'Maleta de la mesa de mezclas')
 mesh(g,part(speaker?'speaker':'case',()=>gearShape(speaker)),g.name)
 return g
}

// Atrezo sin conductor para los planos de Venta Bonanza y del control.
// Los dos vehículos reutilizan la misma suspensión y las mismas ruedas.
function vanParts(work=false){
 const b=machineParts(),{box,rod,part,join}=b
 lower(b,ice,1.52,2.38,.928)
 box(ice,0,.905,0,1.863,.247,4.745,.048)
 box(ice,0,1.543,-.615,1.884,1.455,3.54,.06)
 box(ice,0,2.235,-.414,1.895,.167,3.918,.078)
 box(iron,0,1.64,1.538,1.782,1.171,.082,.024,-.544)
 box(0x30414d,0,1.647,1.593,1.674,1.02,.04,.019,-.544)
 box(ice,0,1.053,1.342,1.866,.366,.422,.024)
 box(ice,0,1.003,2.112,1.764,.104,.52)
 if(work){
  box(ice,0,1.117,2.057,1.831,.183,.793,.048,.161)
  box(iron,0,.865,2.383,1.074,.211,.041,.018)
  for(const s of [-1,1]){
   box(0xfff6d2,s*.711,.887,2.385,.338,.187,.041,.018)
   box(red,s*.854,1.188,-2.398,.116,.425,.046,.014)
   box(iron,0,2.37,1.163*s,1.91,.094,.093)
   box(steel,s*.276,2.484,-.326,.083,.137,4.027)
   box(0xee8524,s*.276,2.484,1.693,.084,.14,.08)
  }
  for(let i=0;i<13;i++)box(chrome,0,2.478,-2.218+i*.314,.491,.058,.068)
 }else{
  box(black,0,1.067,2.06,1.476,.162,.575)
  box(steel,.243,1.16,2.079,.637,.084,.331,.033)
  for(let j=0;j<4;j++)rod(iron,-.101+.077*j,1.153,2.275,-.101+.077*j,1.256,2.067,.032)
  // Capó levantado y varilla de sujeción.
  box(ice,0,1.488,2.068,1.657,.095,.861,.035,-.966)
  box(rubber,0,1.462,2.112,1.394,.067,.65,0,-.966)
  rod(steel,-.631,1.093,2.29,-.632,1.683,2.253,.011)
 }
 for(const s of [-1,1]){
  const x=s*.944
  box(ice,x,1.231,1.627,.062,.231,.455)
  part(new T.ExtrudeGeometry(new T.Shape([
   new T.Vector2(-.43,-.44),new T.Vector2(.455,-.44),new T.Vector2(.455,.44),new T.Vector2(.04,.44)
  ]),{depth:.018,bevelEnabled:false}).rotateY(PI/2),iron,x-.009,1.684,1.22)
  box(0x506370,x*1.013,1.683,1.037,.018,.817,.442)
  box(steel,x*1.005,1.407,.581,.027,1.513,.02)
  box(iron,x*1.012,1.089,.768,.031,.071,.202,.014)
  box(iron,x*1.013,1.098,.394,.033,.073,.191,.014)
  box(steel,x*1.006,1.516,-1.933,.016,1.195,.017)
  box(work?0x214862:0x98253b,x*1.016,1.457,-.683,.019,.286,2.32)
  box(gold,x*1.016,1.264,-.682,.018,.044,2.32)
  box(iron,x*1.008,.613,-.288,.018,.143,2.802)
  box(black,s*.405,1.708,-2.39,.716,.834,.053,.025)
  box(0x384b56,s*.404,1.704,-2.422,.658,.757,.012)
  for(let i=0;i<2;i++)rod(rubber,i*.448*s,1.261,1.866,(i*.448+.325)*s,1.331,1.839,.014)
 }
 mirrors(b,1.418)
 box(black,0,1.546,-2.408,.017,1.511,.014)
 box(iron,-.127,1.101,-2.425,.148,.046,.043)
 return join()
}

export function createWorkVan(){
 const van=chassis('Furgoneta de obra')
 mesh(van,part('workVan',()=>vanParts(true)),'Furgón blanco con escalera')
 wheels(van,1.52,.779)
 for(const s of [-1,1])decal(van,'OBRAS LA BOLEA','#214862','#fff5da',.974*s,1.461,-.678,1.96,.264,s*PI/2)
 decal(van,'1310 OBR','#fcf8f2','#192528',0,.613,2.482,.48,.116)
 decal(van,'1310 OBR','#fcf8f2','#192528',0,.978,-2.462,.48,.116,PI)
 van.scale.set(1.055,1.065,1.14)
 return van
}

let vapour
export function createVan(){
 const g=chassis('Furgoneta averiada')
 mesh(g,part('van',vanParts),g.name)
 wheels(g,1.52,.779)
 for(const s of [-1,1])decal(g,'AIRE FLAMENCO','#98253b','#fff5da',.974*s,1.461,-.678,1.64,.264,s*PI/2)
 decal(g,'5261 FLM','#fcf8f2','#192528',0,.613,2.482,.48,.116)
 decal(g,'5261 FLM','#fcf8f2','#192528',0,.978,-2.462,.48,.116,PI)
 vapour??=plumeMaterial()
 const layer=billboards(vapour,24)
 layer.mesh.name='Humo del motor'
 layer.mesh.raycast=()=>{}
 g.add(layer.mesh)
 g.userData.dispose=()=>layer.mesh.geometry.dispose()
 g.userData.animate=t=>{
  layer.mesh.geometry.instanceCount=0
  for(let i=0;i<24;i++){
   const f=(t*.33+i/24)%1
   const x=-.419+f*(.509*cos(i*2.7+t*.85)-.751),z=2.351+f*(.663*sin(t*1.14+i*2.6)+.52)
   const gray=.127+.364*f
   layer.add(x,1.22+3.99*f,z,.512+2.826*f,gray,gray,gray*1.01,.71*(1-f)**1.43,i*1.24+t*.58,1.268,1,0)
  }
  layer.flush()
 }
 g.userData.animate(0)
 return g
}

function patrolParts(){
 const b=machineParts(),{part,box,rod,join}=b
 lower(b,green,1.293,2.126,.925)
 box(green,0,.862,0,1.849,.19,4.248,.064)
 box(green,0,1.012,1.532,1.827,.179,1.133,.06,.062)
 box(ice,0,.93,-.496,1.855,.296,3.218,.059)
 box(ice,0,1.144,-.497,1.74,.291,3.032,.04)
 const windows=new T.Shape([
  new T.Vector2(-1.269,1.081),new T.Vector2(2.035,1.081),
  new T.Vector2(1.857,1.729),new T.Vector2(-.741,1.729)
 ])
 part(new T.ExtrudeGeometry(windows,{depth:1.721,bevelEnabled:false}).rotateY(PI/2),0x273945,-.86,0,0)
 box(ice,0,1.739,-.568,1.827,.154,2.678,.057)
 box(0x344c5a,0,1.401,1.03,1.738,.798,.051,.016,-.689)
 box(0x344c5a,0,1.427,-1.939,1.686,.659,.084,.02,.324)
 box(green,0,.906,-2.061,1.822,.331,.163,.019)
 box(ice,0,1.082,-2.119,1.436,.108,.073)
 box(black,0,1.822,.112,1.31,.059,.251)
 box(steel,0,1.887,.112,1.452,.064,.253)
 box(blue,0,1.966,.112,1.409,.119,.242,.029)
 box(ice,0,1.957,.112,.557,.12,.251)
 for(const s of [-1,1]){
  box(green,.93*s,.672,0,.031,.234,1.818)
  box(ice,.93*s,.876,-.202,.034,.374,2.091)
  box(gold,.947*s,.692,-.089,.02,.032,2.081)
  box(ice,.89*s,1.405,-1.877,.086,.683,.304,.02,.281)
  rod(ice,.873*s,1.062,1.275,.875*s,1.722,.738,.054)
  for(const z of [-1.251,-.286]){
   box(black,.864*s,1.411,z,.033,.668,.089)
   box(iron,.945*s,1.021,z+.186,.033,.046,.154)
  }
  rod(iron,.723*s,1.837,-1.754,.723*s,1.837,.617,.036)
  for(const z of [-1.553,.407])rod(iron,.723*s,1.784,z,.723*s,1.845,z,.036)
  for(let i=0;i<4;i++)part(new T.BoxGeometry(.033,.142,.073).rotateX(-.482),i%2===0?green:gold,s*.926,.951,-1.344-i*.149)
  for(let i=0;i<5;i++)part(new T.BoxGeometry(.057,.136,.021).rotateZ(-s*.484),gold,s*(.317+i*.103),.902,-2.153)
 }
 mirrors(b,.808)
 rod(black,.414,1.761,-1.268,.416,2.163,-1.46,.01)
 const body=join()
 box(0x2cabff,0,0,0,.412,.101,.26,.02)
 return {body,beacon:join()}
}
export function createPatrol(){
 const g=chassis('Patrulla de la Guardia Civil')
 const model=part('patrol',patrolParts)
 mesh(g,model.body,g.name)
 wheels(g,1.293)
 for(const s of [-1,1])decal(g,'GUARDIA CIVIL','#f1f3eb','#135435',.949*s,.873,-.157,1.586,.235,s*PI/2)
 decal(g,'G C  ·  062','#f1f3eb','#135435',0,1.088,-2.159,.602,.107,PI)
 decal(g,'PGC 6812','#fcfdfc','#123320',0,.624,-2.211,.488,.118,PI)
 const beacons=[-1,1].map(s=>{
  const light=mesh(g,model.beacon,'Baliza',lit)
  light.position.set(s*.507,1.964,.112)
  return light
 })
 g.userData.animate=t=>{
  beacons[0].visible=t%1<.5
  beacons[1].visible=!beacons[0].visible
 }
 g.userData.animate(0)
 return g
}
