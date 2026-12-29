import * as T from 'three'
import {makePerson} from './models.js'
import {attach,piece,baseGroup} from './corderoModel.js'
import {createJules,createJulesSon,rideMachine} from './julesActors.js'
import {implement} from './julesTools.js'
import {farmChassis,farmTractors} from './julesTractors.js'

const {sin,cos,PI}=Math
const black=0x242526,steel=0x555859,silver=0xacaea5,cream=0xe6e1cc,rubber=0x252326
const enamel=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.48})

// La rueda se construye con el eje en X. Las dos bandas de tacos se cruzan
// en el centro de la cubierta y el buje exterior se invierte con el eje.
function wheel(radius,rim,width){
 return piece('Tractor · rueda '+radius+' '+rim+' '+width,({part,rod})=>{
  const r=radius,a=width/2
  rod(rubber,-a*.92,0,0,a*.92,0,0,r*.91,22)
  for(const s of [-1,1]){
   part(new T.TorusGeometry(.706*r,r*.209,6,24).rotateY(PI/2),0x302d2b,s*.36*a,0,0)
   for(let i=0;i<16;i++){
    const tilt=i*PI/8+(s<0?.08:0)
    part(new T.BoxGeometry(a*1.35,.116*r,.143*r).rotateY(s*.49).rotateX(tilt),
     0x393631,s*a*.48,.942*r*cos(tilt),.942*r*sin(tilt))
   }
  }
  rod(rim,-a,0,0,a*1.07,0,0,r*.52,18)
  rod(steel,a,0,0,a*1.1,0,0,r*.413,16)
  rod(rim,a*1.08,0,0,a*1.14,0,0,r*.377,16)
  rod(black,a*1.13,0,0,a*1.27,0,0,r*.136,10)
  for(let i=0;i<8;i++){
   const h=i*PI/4,y=.25*r*cos(h),z=.25*r*sin(h)
   rod(silver,a*1.14,y,z,a*1.21,y,z,.021,6)
  }
 })
}

function chassis(paint,rim){
 return piece('Jules · tractor '+paint,({box,rod,part})=>{
  // Bloque de motor, rejilla de admisión, sistema hidráulico y contrapesos.
  box(steel,0,.659,.014,.68,.39,3.54,.07)
  box(black,0,.871,.865,.786,.368,1.963,.049)
  box(paint,0,1.245,.979,.908,.576,1.846,.093,.051)
  box(black,0,1.134,1.898,.757,.416,.062,.024)
  for(let i=0;i<9;i++)box(steel,0,.981+.039*i,1.935,.7,.011,.014)
  box(paint,0,1.369,1.901,.79,.104,.133,.027)
  box(cream,0,1.22,1.95,.107,.116,.018,.021)
  rod(black,-.852,.527,1.18,.852,.527,1.18,.102)
  rod(steel,-.916,.76,-1.082,.916,.76,-1.082,.168)
  box(black,0,.723,1.865,.805,.148,.288)
  for(let i=-3;i<=3;i++)box(steel,i*.105,.624,1.883,.092,.369,.347,.021)
  for(const s of [-1,1]){
   box(cream,s*.292,1.368,1.972,.191,.081,.017)
   box(rim,s*.457,1.296,.989,.014,.045,1.657,0,.053)
   for(let i=0;i<9;i++)box(steel,.458*s,1.147,.559+i*.076,.013,.141,.04,0,-.22)
   for(let i=0;i<4;i++)rod(silver,.354*s,.61,.364+.17*i,.435*s,1.004,.268+.17*i,.021)
   // Guardabarros traseros y peldaños antideslizantes.
   box(paint,.925*s,1.59,-1.085,.53,.105,1.152,.032)
   box(paint,.925*s,1.433,-1.759,.524,.096,.399,.018,-.955)
   box(paint,.925*s,1.433,-.413,.524,.096,.399,.018,.955)
   box(black,.938*s,1.638,-1.557,.308,.085,.134)
   box(0xe83e27,.938*s,1.641,-1.626,.259,.07,.012)
   box(0xff912e,1.008*s,1.62,-.512,.166,.064,.043)
   for(let j=0;j<3;j++){
    box(steel,(.925-.101*j)*s,.367+.228*j,.036,.219,.038,.44)
    for(let i=-1;i<=1;i++)box(black,(.925-.101*j)*s,.388+.228*j,.036+i*.108,.179,.01,.036)
   }
   rod(steel,s*.918,.366,-.092,s*.63,1.088,-.092,.029)
   // Arco de seguridad de cabina abierta con retrovisores y focos.
   rod(black,.654*s,1,-1.353,.654*s,2.707,-1.353,.055)
   rod(steel,.661*s,1.017,.264,.66*s,2.706,.077,.037)
   rod(steel,.66*s,2.408,.101,1.019*s,2.384,.215,.022)
   box(black,1.04*s,2.339,.204,.152,.277,.072,.036)
   box(silver,1.04*s,2.339,.166,.124,.235,.012)
   box(black,.567*s,2.633,.203,.197,.126,.112,.02)
   box(cream,.567*s,2.633,.262,.148,.096,.017)
   rod(steel,s*.37,.52,-1.431,s*.57,.417,-2.015,.042)
   rod(silver,s*.557,.41,-1.945,s*.41,1.006,-1.4,.036)
  }
  rod(black,-.49,1.147,.412,-.49,2.546,.412,.055)
  rod(steel,-.49,1.478,.412,-.49,2.151,.412,.092)
  rod(black,-.49,2.541,.412,-.49,2.633,.551,.055)
  box(steel,0,1.016,-.562,1.416,.122,1.768)
  box(black,0,1.485,-.014,.711,.207,.335,.04,.143)
  rod(steel,.157,1.39,-.034,.157,1.83,-.378,.037)
  for(const x of [.157,-.412]){
   box(steel,x,1.236,-.825,.309,.359,.37)
   box(0x453e32,x,1.394,-.778,.465,.143,.465,.054)
   box(0x453e32,x,1.72,-1.029,.463,.558,.107,.034,.126)
   box(0x716653,x,1.751,-.968,.357,.367,.046,.017,.127)
  }
  rod(steel,.488,1.039,-.512,.528,1.567,-.395,.015)
  rod(0xe15724,.528,1.546,-.395,.528,1.62,-.395,.037)
  box(cream,0,2.757,-.633,1.663,.155,1.98,.058)
  box(paint,0,2.685,-.631,1.618,.087,1.941)
  rod(black,.555,2.822,-1.195,.555,2.902,-1.195,.106,12)
  rod(0xff9917,.555,2.897,-1.195,.555,3.048,-1.195,.084,12)
  part(new T.CylinderGeometry(.123,.123,.032,3).rotateX(PI/2),0xe85216,0,1.24,-1.506)
 },enamel)
}

function disposePerson(actor){
 if(!actor)return
 actor.removeFromParent()
 if(actor.userData.dispose)actor.userData.dispose()
 else actor.children[0].skeleton.dispose()
}

// Las vistas de tienda comparten las mismas mallas y articulaciones con
// la parcela, sin instanciar conductor ni la escena de aprendizaje.
export function shopMachine(item){
 if(!Object.hasOwn(farmTractors,item))return implement(item==='tank'?'feed':item)
 const tractor=tractorModel(undefined,undefined,item)
 tractor.userData.pose()
 return tractor
}

export function tractorModel(paint=0xbf3023,rim=cream,model){
 const spec=farmTractors[model]
 const tractor=baseGroup(spec?'Tractor · '+model:'Tractor de Jules')
 const body=attach(tractor,spec?farmChassis(model,enamel):chassis(paint,rim))
 const tyres=[]
 for(const front of [true,false])for(const s of [-1,1]){
  const r=front?spec?.front??.527:spec?.rear??.76
  const width=front?(model==='sierra'?.188:model==='nava'?.425:.331):.451
  for(const x of front?[model==='nava'?.917:.789]:model==='nava'?[.93,1.435]:[.93]){
   const tyre=attach(tractor,wheel(r,spec?.rim??rim,width),s*x,r,front?1.18:-1.082)
   tyre.scale.x=s
   tyres.push(tyre)
  }
 }
 const wheelNode=attach(body,piece('Tractor · dirección',({ring,rod})=>{
  ring(black,0,0,0,.179,.019)
  for(let i=0;i<3;i++)rod(steel,0,0,0,.177*cos(i*2*PI/3),.177*sin(i*2*PI/3),0,.012)
 }),.157,1.83,-.378)
 const tools=new Map()
 let rider,driver,id
 function dispose(){
  disposePerson(driver);disposePerson(rider)
  driver=rider=id=null
 }
 function pose(phase=0,run=0,fall=0,motion={}){
  const {steer=0,roll=0,accel=0,time=0,driver:who,driverModel,tool,working}=motion
  body.rotation.set(-accel*.0028,0,roll)
  wheelNode.rotation.set(.738,0,steer*1.68)
  for(let i=0;i<tyres.length;i++)tyres[i].rotation.set(phase*.76/tyres[i].position.y,i<2?steer:0,0,'YXZ')
  if(id!==who){
   disposePerson(driver);driver=null;id=who
   if(who!=null){
    const actor=driverModel?.(who,0)??makePerson(4)
    const kid=actor.name==='Hijo de Jules'
    driver=attach(body,actor,.157,kid?1.514:1.464,kid?-.694:-.792)
   }
  }
  if(driver)rideMachine(driver,time,wheelNode)
  if(motion.jules&&!rider)rider=attach(body,createJules(),-.412,1.467,-.81)
  if(rider){
   rider.visible=!!motion.jules
   if(rider.visible)rideMachine(rider,time)
  }
  if(tool&&!tools.has(tool))tools.set(tool,attach(tractor,implement(tool)))
  for(const [key,item] of tools){
   item.visible=key===tool
   if(!item.visible)continue
   const trailer=tool==='feed'||tool==='spreader'
   const z=trailer?-3.965:tool==='harvest'?2.903:-2.642
   item.position.set(0,working||trailer?0:.254,z)
   item.userData.pose?.(phase*.76,time,working)
  }
 }
 Object.assign(tractor.userData,{pose,dispose})
 return tractor
}

export function miniMotoModel(){
 const moto=baseGroup('Minimoto')
 const red=0xe94318
 const frame=attach(moto,piece('Minimoto · motor y asiento',({box,rod})=>{
  box(steel,0,.343,.066,.247,.213,.246,.04)
  box(red,0,.528,.084,.269,.197,.311,.054,-.212)
  box(black,0,.572,-.151,.203,.091,.41,.035)
  box(red,0,.568,-.404,.198,.052,.245,.016,.261)
  box(red,0,.489,.496,.18,.056,.373,.02,.065)
  rod(black,0,.618,.134,0,.639,.134,.043)
  for(const s of [-1,1]){
   rod(steel,s*.076,.211,-.437,s*.076,.326,.137,.025)
   rod(red,s*.072,.587,-.214,s*.072,.244,-.044,.027)
   rod(red,s*.072,.277,.128,s*.072,.641,.302,.027)
   rod(silver,s*.076,.217,.437,s*.076,.737,.301,.025)
   rod(black,s*.075,.265,.426,s*.075,.437,.381,.036)
   rod(steel,s*.049,.287,-.045,s*.218,.287,-.045,.023)
   rod(steel,s*.067,.731,.304,s*.202,.827,.229,.017)
   for(let j=0;j<4;j++)box(black,s*.124,.353+.024*j,.071,.016,.01,.198)
  }
  rod(steel,-.129,.348,.09,-.129,.443,-.223,.022)
  rod(silver,-.129,.441,-.201,-.129,.498,-.464,.047)
  box(cream,0,.656,.366,.216,.2,.04,.019,-.27)
  for(const x of [-.04,.04])box(black,x,.66,.392,.021,.118,.016,0,-.27)
 },enamel))
 const bars=attach(frame,piece('Minimoto · manillar',({rod})=>{
  rod(steel,-.199,0,0,.199,0,0,.015)
  for(const s of [-1,1])rod(black,.173*s,0,0,.291*s,0,0,.022)
 }),0,.828,.228)
 const wheels=[-.437,.437].map(z=>attach(moto,piece('Minimoto · neumático',({part,rod})=>{
  part(new T.TorusGeometry(.164,.052,8,24).rotateY(PI/2),black,0,0,0)
  part(new T.TorusGeometry(.119,.012,6,24).rotateY(PI/2),silver,0,0,0)
  for(let i=0;i<10;i++)rod(silver,0,0,0,0,.119*sin(i*PI/5),.119*cos(i*PI/5),.006,5)
  rod(steel,-.087,0,0,.087,0,0,.045)
 }),0,.216,z))
 const boy=attach(frame,createJulesSon(),0,.621,-.139)
 function pose(travel,time,steer=0,ride=true,skid=0){
  wheels[0].rotation.x=travel/.216+skid
  wheels[1].rotation.set(travel/.216,steer,0,'YXZ')
  bars.rotation.y=steer
  boy.visible=ride
  if(ride)rideMachine(boy,time,bars,true)
  frame.rotation.z=ride?steer*.36:-.18
  frame.position.y=.006*sin(21*travel)
 }
 Object.assign(moto.userData,{pose,dispose:()=>disposePerson(boy)})
 return moto
}
