import * as T from 'three'
import {machineParts} from './machineParts.js'
import {limb} from './vehicles.js'
import {makePerson} from './models.js'
import {bikeColors} from './shared/vespino.js'

// Ciclomotor de cuadro abierto. El origen está entre las huellas de
// las ruedas y el frente apunta a +Z, igual que en los demás vehículos.
export const wheelRadius=.294
const axle=.55,neckY=.805,neckZ=.332,gripY=1.061,gripZ=.218,gripX=.265
const crankY=.301,crankZ=-.087,hipY=.874,hipZ=-.25
const {PI,sin,cos,abs}=Math
const enamel=0xffffff,chrome=0xc6ced1,steel=0x89949e,cream=0xffecd0,trim=0x424448
const tyre=0x1b1a1b,black=0x111518,saddle=0x262323
const axis=new T.Vector3(0,neckY-wheelRadius,neckZ-axle).normalize()
let kit

// Una sola geometría por pieza móvil y acabado, compartida entre todos
// los ciclomotores. La pintura cambia sin reconstruir el modelo.
function geometry(){
 const {part,rod,box,join}=machineParts()
 function ring(color,r,width,x,y,z){
  part(new T.TorusGeometry(r,width,7,40).rotateY(PI/2),color,x,y,z)
 }
 function tube(color,r,points,steps=12){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  part(new T.TubeGeometry(path,steps,r,7),color,0,0,0)
 }
 function panel(color,w,profile){
  const shape=new T.Shape(profile.map(([z,y])=>new T.Vector2(z,y)))
  const g=new T.ExtrudeGeometry(shape,{depth:w,bevelSegments:2,bevelSize:.012,bevelThickness:.013})
  part(g.rotateY(-PI/2),color,w/2,0,0)
 }
 function fender(z,start,end){
  const points=[[-.055,.306],[-.053,.327],[-.041,.34],[0,.345],[.041,.34],
   [.053,.327],[.055,.306],[.047,.306],[.043,.324],[0,.336],[-.043,.324],[-.047,.306],[-.055,.306]]
  const g=new T.LatheGeometry(points.map(([x,r])=>new T.Vector2(r,x)),28,start,end-start)
  part(g.rotateZ(PI/2),enamel,0,wheelRadius,z)
 }

 // Neumático y llanta son independientes. Las cuatro combinaciones
 // mantienen el mismo radio exterior y comparten una malla por rueda.
 function wheel(sport,alloy){
  const width=sport?.04:.032
  ring(tyre,wheelRadius-width,width,0,0,0)
  ring(alloy?trim:chrome,.228,.015,0,0,0)
  rod(steel,-.045,0,0,.045,0,0,.062,24)
  for(const s of [-1,1]){
   ring(sport?cream:trim,.253,sport?.006:.0028,(width-.001)*s,0,0)
   ring(chrome,.057,.0035,.045*s,0,0)
   ring(alloy?chrome:steel,.222,.004,.014*s,0,0)
   rod(chrome,.044*s,0,0,.058*s,0,0,.021,12)
   if(!alloy)for(let i=0;i<16;i++){
    const a=(i+(s>0?.5:0))*PI/8,b=a+(i%2?.66:-.66)
    rod(chrome,.033*s,.057*cos(b),.057*sin(b),0,.22*cos(a),.22*sin(a),.0021,4)
   }
  }
  if(alloy)for(let i=0;i<5;i++){
   const a=i*PI*2/5,y=cos(a),z=sin(a)
   rod(trim,0,.045*y,.045*z,0,.133*y,.133*z,.022,6)
   for(const s of [-1,1]){
    const b=a+s*.211
    rod(trim,0,.118*y,.118*z,0,.228*cos(b),.228*sin(b),.014,6)
    rod(chrome,.019*s,.05*y,.05*z,.019*s,.132*y,.132*z,.004)
    rod(chrome,.012*s,.12*y,.12*z,.012*s,.226*cos(b),.226*sin(b),.004)
   }
  }
  rod(black,0,.197,0,0,.222,0,.004)
  return join()
 }
 const wheels=[wheel(false,false),wheel(true,false),wheel(false,true),wheel(true,true)]

 // Cuadro de chapa, hueco de paso, carenado del motor y guardabarros.
 fender(-axle,.21,PI-.18)
 panel(enamel,.103,[[-.446,.621],[-.348,.704],[-.254,.704],[-.127,.442],[-.156,.363],[-.289,.411]])
 tube(enamel,.036,[[0,.666,-.272],[0,.49,-.164],[0,.442,-.05],[0,.442,.111],[0,.545,.207],[0,.761,.318]],20)
 panel(enamel,.162,[[-.118,.414],[.14,.414],[.17,.379],[.146,.279],[-.077,.272],[-.121,.335]])
 rod(enamel,0,.738,.301,0,.841,.345,.051,16)
 const frame=join()

 // Asiento corrido de vinilo con costura, embellecedores y muelles.
 box(black,0,.701,-.375,.211,.036,.499,.016)
 box(cream,0,.722,-.375,.223,.009,.508,.005)
 box(saddle,0,.755,-.375,.225,.082,.513,.036,.031)
 for(let i=0;i<10;i++)box(0x302d2b,0,.794-i*.0013,-.567+.042*i,.192,.009,.028,.004)
 const bench=join()
 // Cuero coñac, ribete claro y cincha con remaches. La espuma termina
 // a la misma altura para que el piloto siga apoyando manos y pies.
 box(black,0,.708,-.376,.224,.035,.507,.015)
 box(0x8f4022,0,.752,-.376,.235,.093,.526,.036,.032)
 for(let i=0;i<11;i++)box(0xb36236,0,.794-i*.0014,-.581+.04*i,.207,.026,.038,.012,.032)
 for(const s of [-1,1]){
  tube(cream,.003,[[0,.781,-.637],[s*.103,.78,-.625],[s*.116,.778,-.55],[s*.116,.765,-.18],[s*.102,.765,-.125],[0,.766,-.114]],20)
  box(0x472519,s*.118,.762,-.388,.009,.07,.031,.004)
  rod(chrome,s*.121,.738,-.388,s*.127,.738,-.388,.009,12)
 }
 box(0x472519,0,.798,-.388,.239,.014,.032,.006)
 const leather=join()
 function springs(upgraded){
  for(const s of [-1,1]){
   rod(chrome,s*.074,.29,-axle,s*.083,.66,-.422,.014,12)
   rod(upgraded?trim:steel,s*.074,.294,-axle,s*.077,.428,-.506,.024,12)
   if(upgraded){
    for(const dy of [0,.205])rod(0xe5ae42,s*.078,.414+dy,-.51+dy*.345,s*.078,.433+dy,-.503+dy*.345,.03,14)
    const points=[]
    for(let i=0;i<=80;i++){
     const a=i*PI/5,h=.187*i/80
     points.push([s*(.078+.024*cos(a)),.433+h-.008*sin(a),-.503+h*.345+.023*sin(a)])
    }
    tube(0xf53f24,.005,points,80)
   }else for(let i=0;i<11;i++)rod(chrome,s*.077,.426+i*.019,-.505+i*.0066,
    s*.078,.433+i*.019,-.503+i*.0066,.024,10)
  }
  return join()
 }
 const stockSprings=springs(false),sportSprings=springs(true)
 tube(chrome,.009,[[.104,.707,-.429],[.129,.708,-.622],[0,.708,-.667],[-.129,.708,-.622],[-.104,.707,-.429]])
 box(black,0,.473,.015,.103,.015,.215,.006)
 for(let i=-2;i<=2;i++)box(trim,.018*i,.482,.015,.008,.004,.21)
 for(const s of [-1,1]){
  rod(chrome,s*.071,.648,-.424,s*.091,.648,-.424,.019)
  rod(steel,s*.061,.663,-.415,s*.079,.663,-.415,.028)
  rod(cream,s*.065,.563,-.336,s*.065,.599,-.291,.004)
  rod(cream,s*.065,.556,-.315,s*.065,.587,-.276,.003)
  rod(cream,s*.065,.549,-.294,s*.065,.575,-.261,.002)
  rod(steel,s*.084,.319,-.126,s*.075,.3,-axle,.019)
  rod(cream,s*.095,.387,-.102,s*.095,.387,.154,.004)
  box(cream,s*.095,.365,.071,.003,.008,.155)
  for(let i=0;i<4;i++)box(trim,s*.096,.33+i*.009,.091,.004,.005,.076)
  rod(black,s*.075,wheelRadius,-axle,s*.09,wheelRadius,-axle,.014,6)
 }
 // Variador, bielas, pedales de goma con reflectantes y escape cromado.
 box(steel,0,.299,-.34,.192,.13,.442,.044)
 for(const s of [-1,1]){
  const x=s*.09
  for(const z of [-.51,crankZ]){
   rod(chrome,x*.7,.299,z,x*1.14,.299,z,.064,20)
   rod(trim,x*1.14,.299,z,x*1.18,.299,z,.032,16)
   for(let i=-2;i<=2;i++)box(steel,x*1.19,.299+.01*i,z,.004,.005,.054-.004*i*i)
  }
  box(chrome,x,.299,-.303,.024,.123,.425,.012)
  rod(steel,x,crankY,crankZ,s*.122,crankY,crankZ,.024)
  rod(chrome,s*.121,crankY,crankZ,s*.135,crankY+s*.108,crankZ+s*.061,.012)
  box(tyre,s*.174,crankY+s*.108,crankZ+s*.061,.097,.022,.063,.007)
  for(const f of [-1,1])box(0xe98e20,s*.174,crankY+s*.108,crankZ+s*.061+f*.032,.067,.012,.003)
 }
 tube(steel,.012,[[0,.293,.074],[0,.193,.054],[-.096,.156,-.087],[-.1,.148,-.422]])
 rod(chrome,-.1,.154,-.231,-.1,.157,-.683,.038,16)
 rod(steel,-.1,.157,-.676,-.1,.155,-.727,.019,12)
 rod(black,-.1,.155,-.726,-.1,.155,-.731,.016,12)
 // Piloto y placa municipal ficticia con las dos letras RR.
 box(black,0,.485,-.826,.115,.065,.037,.01,.58)
 box(0xa61e19,0,.484,-.841,.107,.051,.035,.01,.58)
 box(black,0,.372,-.89,.114,.133,.014,.006,.235)
 box(0xe6b338,0,.374,-.899,.102,.119,.006,0,.235)
 for(const s of [-1,1]){
  const x=s*.022
  for(const y of [.404,.376])box(black,x,y,-.903+(y-.374)*.24,.032,.008,.005,0,.235)
  box(black,x+.012,.375,-.903,.008,.064,.005,0,.235)
  box(black,x-.012,.39,-.9,.008,.029,.005,0,.235)
  rod(black,x,.375,-.904,x-.016,.347,-.91,.004)
 }
 const details=join()
 for(const s of [-1,1])rod(steel,s*.047,0,0,s*.081,-.213,-.064,.009)
 rod(steel,-.096,-.215,-.064,.096,-.215,-.064,.01)
 const stand=join()

 // Horquilla, fundas, manetas, cables del freno y espejo izquierdo.
 fender(axle,.69,PI+.15)
 for(const s of [-1,1])rod(enamel,s*.068,.518,.454,s*.068,.724,.367,.035,12)
 box(enamel,0,.93,.319,.194,.133,.154,.034,-.14)
 const fork=join().translate(0,-neckY,-neckZ)
 box(steel,0,.783,.342,.185,.032,.066,.012,-.4)
 rod(chrome,0,.821,.33,0,.878,.308,.038,16)
 rod(chrome,0,.991,.309,0,1.001,.309,.041,20)
 rod(black,0,1,.309,0,1.002,.309,.037,20)
 rod(cream,-.014,1.004,.325,.01,1.004,.297,.002)
 for(let i=-4;i<=4;i++)rod(cream,.028*sin(.54*i),1.004,.309+.028*cos(.54*i),
  .033*sin(.54*i),1.004,.309+.033*cos(.54*i),.0014,4)
 for(const s of [-1,1]){
  rod(chrome,s*.068,.284,.555,s*.068,.784,.344,.019,12)
  rod(steel,s*.068,.514,.456,s*.068,.534,.448,.038,12)
  rod(steel,s*.068,.705,.375,s*.068,.729,.365,.037,12)
  rod(steel,s*.069,wheelRadius,axle,s*.097,wheelRadius,axle,.014,6)
  rod(chrome,s*.063,.307,axle,s*.053,.29,.232,.006)
  tube(chrome,.013,[[0,.876,.316],[s*.088,.983,.298],[s*.151,1.056,.271],[s*.323,gripY,.205]])
  rod(tyre,s*.198,gripY,.232,s*.329,gripY,.2,.019,12)
  rod(steel,s*.183,gripY,.234,s*.211,gripY,.229,.024,12)
  tube(chrome,.006,[[s*.184,1.066,.231],[s*.219,1.052,.286],[s*.319,1.032,.264]],6)
  tube(black,.0038,[[s*.187,1.055,.242],[s*.119,1.039,.379],[s*.108,.884,.389],[s*.046,.766,.32]])
 }
 tube(chrome,.006,[[.185,1.055,.247],[.19,1.163,.28],[.274,1.212,.261]],6)
 rod(black,.276,1.212,.278,.269,1.212,.254,.049,20)
 rod(0xb2d4d7,.27,1.212,.255,.268,1.212,.251,.044,20)
 box(black,0,.928,.387,.177,.116,.025,.012)
 box(chrome,0,.928,.402,.163,.104,.02,.01)
 box(0xe4ddca,0,.928,.412,.153,.092,.012,.006)
 for(let i=-6;i<=6;i++)box(cream,i*.011,.928,.419,.003,.083,.002)
 const handle=join().translate(0,-neckY,-neckZ)
 box(0xfff0ce,0,.928-neckY,.42-neckZ,.148,.089,.007,.003)
 const light=join()
 box(0xff3021,0,.48,-.858,.101,.047,.01,.003,.58)
 const brake=join()
 // Acabados del taller. El filtro y la pipa asoman por lados opuestos
 // del carenado. Las zapatas van dentro de los tambores.
 rod(steel,.079,.368,.067,.145,.368,.067,.027,16)
 rod(0xcb3425,.116,.368,.067,.158,.368,.067,.045,20)
 for(let i=0;i<5;i++)ring(trim,.044,.002,.122+i*.007,.368,.067)
 rod(chrome,.156,.368,.067,.162,.368,.067,.045,20)
 rod(0xc59340,.162,.368,.067,.168,.368,.067,.009,6)
 const carb=join()
 rod(trim,-.042,.448,-.174,-.075,.448,-.174,.013,12)
 tube(0xcf2c1e,.006,[[-.074,.448,-.174],[-.113,.42,-.124],[-.115,.402,.038],[-.113,.348,.039]])
 rod(black,-.114,.367,.039,-.114,.334,.039,.014,12)
 rod(cream,-.115,.345,.039,-.09,.345,.039,.01,12)
 const plug=join()
 for(const s of [-1,1]){
  rod(trim,s*.102,crankY,crankZ,s*.112,crankY,crankZ,.059,22)
  ring(0xe5ae42,.052,.004,s*.113,crankY,crankZ)
  for(let i=0;i<10;i++){
   const a=i*.2*PI
   rod(steel,s*.113,crankY+.025*cos(a),crankZ+.025*sin(a),s*.113,
    crankY+.047*cos(a+.35),crankZ+.047*sin(a+.35),.003,5)
  }
  for(let i=0;i<4;i++)box(trim,s*.104,.278+i*.014,-.286,.004,.006,.173)
 }
 const variator=join()

 // Parabrisas curvado con borde de goma y dos soportes atornillados
 // al manillar. Todo el conjunto sigue el eje inclinado de la horquilla.
 const glass=new T.PlaneGeometry(1,1,16,6)
 const points=glass.attributes.position,top=[],bottom=[]
 for(let i=0;i<points.count;i++){
  const u=points.getX(i)*2,v=points.getY(i)+.5
  const x=.185*u*(1-.12*v*v),y=1.008+v*(.249-.058*u**4)
  const z=.422-.074*u*u-.088*v
  points.setXYZ(i,x,y-neckY,z-neckZ)
  if(v===1)top.push([x,y,z])
  if(v===0)bottom.push([x,y,z])
 }
 glass.computeVertexNormals()
 tube(trim,.005,top,16)
 tube(black,.009,bottom,16)
 for(const s of [-1,1]){
  tube(trim,.005,[[s*.185,1.008,.348],[s*.18,1.103,.304],[s*.163,1.199,.26]],6)
  rod(steel,s*.115,.895,.301,s*.141,1.043,.362,.008)
  rod(chrome,s*.141,1.043,.362,s*.141,1.043,.377,.011,12)
 }
 const brackets=join().translate(0,-neckY,-neckZ)
 const tint=new T.MeshPhongMaterial({color:0x9edeea,transparent:true,opacity:.39,depthWrite:false,side:T.DoubleSide})
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.28,roughness:.43})
 const paint=Object.fromEntries(Object.entries(bikeColors).map(([name,{hex:color}])=>
  [name,new T.MeshStandardMaterial({color,vertexColors:true,metalness:.24,roughness:.29})]))
 const lamp=new T.MeshBasicMaterial({vertexColors:true})
 return {frame,details,wheels,stand,fork,handle,light,brake,paint,metal,lamp,bench,leather,
  stockSprings,sportSprings,carb,plug,variator,glass,brackets,tint}
}

// La moto no oculta ni pies ni brazos. Resolver ambos pares de miembros
// contra los pedales y los puños, que acompañan el giro de la horquilla.
function rider(body,person){
 const j=person.userData.joints,skin=person.children[0],size=j.Pelvis.name.startsWith('f_')?1.06:.98
 skin.pose()
 skin.scale.setScalar(1)
 skin.raycast=()=>{}
 j.Pelvis.position.set(0,0,0)
 j.Pelvis.scale.setScalar(1)
 j.Spine.rotation.x=.232
 j.Spine1.rotation.x=.073
 j.Neck.rotation.x=-.28
 person.updateMatrixWorld(true)
 const limbs=['L','R'].map((side,i)=>{
  const s=i?-1:1
  const wrist=new T.Quaternion(),ankle=new T.Quaternion()
  const arm=limb(j[side+'_UpperArm'],j[side+'_Forearm'],j[side+'_Hand'],new T.Vector3(s*.56,-1,-.15),wrist)
  const leg=limb(j[side+'_Thigh'],j[side+'_Calf'],j[side+'_Foot'],new T.Vector3(s*.22,.12,1),ankle)
  return {s,arm,leg,wrist,ankle}
 })
 person.position.set(0,hipY,hipZ)
 person.scale.setScalar(size)
 body.add(person)
 const target=new T.Vector3(),euler=new T.Euler()
 let oldTurn,oldRest
 function pose(fork,turn,time,speed){
  j.Head.rotation.set(.017*sin(time*1.7),.67*turn+.028*sin(time*.8),0)
  const rest=1-T.MathUtils.smoothstep(abs(speed),.08,1.9)
  if(oldTurn===turn&&oldRest===rest)return
  oldTurn=turn
  oldRest=rest
  for(const {s,arm,leg,wrist,ankle} of limbs){
   wrist.setFromEuler(euler.set(-1.54,s*.058,s*1.51,'YZX')).premultiply(fork.quaternion)
   target.set(s*gripX,gripY-neckY+.014,gripZ-neckZ-.068).applyQuaternion(fork.quaternion)
   target.y+=neckY-hipY
   target.z+=neckZ-hipZ
   arm(target.divideScalar(size))
   const foot=s===1?rest:0
   ankle.setFromEuler(euler.set(.064+.068*foot,s*.07,0))
   target.set(s*(.177+.065*foot),crankY+.112+s*.108-.382*foot-hipY,crankZ+s*.061-.065-.125*foot-hipZ)
   leg(target.divideScalar(size))
  }
 }
 function dispose(){
  body.remove(person)
  if(person.userData.dispose)person.userData.dispose()
  else skin.skeleton.dispose()
 }
 return {pose,dispose}
}

export function makeVespino(color,parts=[]){
 kit??=geometry()
 const group=new T.Group()
 group.name='Vespino'
 function mesh(name,shape,parent,material=kit.metal){
  const m=new T.Mesh(shape,material)
  m.name=name
  m.castShadow=m.receiveShadow=material!==kit.lamp
  parent.add(m)
  return m
 }
 const frame=mesh('Chasis y guardabarros',kit.frame,group)
 mesh('Motor y sillín',kit.details,frame)
 const seat=mesh('Asiento',kit.bench,frame)
 const shocks=mesh('Amortiguadores',kit.stockSprings,frame)
 const carb=mesh('Filtro del carburador',kit.carb,frame)
 const plug=mesh('Pipa de bujía',kit.plug,frame)
 const variator=mesh('Variador deportivo',kit.variator,frame)
 const rear=mesh('Rueda trasera',kit.wheels[0],frame)
 rear.position.set(0,wheelRadius,-axle)
 const stand=mesh('Caballete',kit.stand,frame)
 stand.position.set(0,.224,-.215)
 const fork=mesh('Horquilla',kit.fork,frame)
 fork.position.set(0,neckY,neckZ)
 mesh('Manillar',kit.handle,fork)
 const front=mesh('Rueda delantera',kit.wheels[0],fork)
 front.position.set(0,wheelRadius-neckY,axle-neckZ)
 const headlight=mesh('Faro',kit.light,fork,kit.lamp)
 const brake=mesh('Freno',kit.brake,frame,kit.lamp)
 const screen=mesh('Cúpula corta',kit.brackets,fork)
 const glass=mesh('Parabrisas',kit.glass,screen,kit.tint)
 glass.castShadow=glass.receiveShadow=false
 group.userData.paint=(value,installed=[])=>{
  frame.material=fork.material=kit.paint[value]??kit.paint.red
  seat.geometry=installed.includes('seat')?kit.leather:kit.bench
  shocks.geometry=installed.includes('shocks')?kit.sportSprings:kit.stockSprings
  carb.visible=installed.includes('carb')
  plug.visible=installed.includes('plug')
  variator.visible=installed.includes('variator')
  screen.visible=installed.includes('screen')
  const wheel=Number(installed.includes('tyres'))+2*installed.includes('rims')
  rear.geometry=front.geometry=kit.wheels[wheel]
 }
 group.userData.paint(color,parts)
 let driver,seated
 group.userData.dispose=()=>{driver?.dispose();driver=null}
 group.userData.pose=(phase,run,fall,motion={})=>{
  const {driver:id,steer=0,time=0,speed=0,roll=0}=motion
  if(driver&&seated!==id)group.userData.dispose()
  if(id!=null&&!driver){
   seated=id
   driver=rider(frame,motion.driverModel?.(id,0)??makePerson(4))
  }
  const turn=id==null?.23:steer
  fork.quaternion.setFromAxisAngle(axis,turn)
  frame.rotation.z=id==null?0:-roll*4.7
  rear.rotation.x=front.rotation.x=phase
  stand.rotation.x=id==null?0:1.04
  headlight.visible=id!=null
  brake.visible=id!=null&&motion.brake>.23
  driver?.pose(fork,turn,time,speed)
 }
 group.userData.pose(0)
 return group
}
