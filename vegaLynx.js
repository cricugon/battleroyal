import * as T from 'three'
import {animalSculptor,legBone,neckBone} from './vegaAnimalModel.js'

const {sin,cos,PI,max,min,hypot}=Math
const {lerp,smoothstep:step}=T.MathUtils
const black=0x291e1a,ivory=0xffedcd,tawny=0xda974e,ochre=0xb47438

// Manchas de diversos tamaños, con el borde roto en la dirección del pelo.
// La piel se genera una sola vez y sirve también al llevar la pieza en brazos.
let pelt
function spottedCoat(){
 if(pelt)return pelt
 let seed=395
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const n=256,pixels=new Uint8Array(n*n*4)
 for(let x=0;x<n;x++){
  let tone=1
  for(let y=0;y<n;y++){
   if(y%6===0)tone=255-55*random()
   pixels.set([tone,tone,tone,255],4*(x+y*n))
  }
 }
 for(let i=0;i<8;i++)for(let j=0;j<7;j++){
  const u=(i+random()*.72)*n/8,v=(j+random()*.72)*n/7
  const r=4+random()*6,h=r*(.86+random()*.85),slant=random()-.5
  for(let x=-10;x<=10;x++){
   const span=h*Math.sqrt(max(0,1-(x/r)**2))
   const tip=slant*x+1.6*random()
   for(let y=Math.ceil(tip-span);y<tip+span;y++){
    const off=4*(((u+x)&255)+n*((v+y)&255))
    const edge=.036+.12*random()**3
    for(let k=0;k<3;k++)pixels[off+k]*=edge
   }
  }
 }
 pelt=new T.DataTexture(pixels,n,n)
 pelt.wrapS=pelt.wrapT=T.RepeatWrapping
 pelt.generateMipmaps=true
 pelt.minFilter=T.LinearMipmapLinearFilter
 pelt.magFilter=T.LinearFilter
 pelt.needsUpdate=true
 return pelt
}

function face({loft,oval,tube}){
 loft([[0,.01,-.116,.059,.073],[0,.008,-.064,.115,.109],[0,.006,-.003,.128,.116],
  [0,0,.053,.119,.099],[0,-.013,.09,.078,.073],[0,-.031,.126,.05,.043]],
  s=>s<-.53?ivory:s>.62?ochre:tawny,16)
 oval(ivory,0,-.076,.105,.047,.03,.042)
 for(const s of [-1,1]){
  // Patillas largas, con las puntas oscuras y una banda de pelo claro.
  for(let i=0;i<5;i++){
   const y=.023-.019*i,z=-.049+.027*i
   loft([[s*.082,y+.018,z,.033],[s*.119,y-.018,z-.015,.035],
    [s*(.142-.001*i),y-.061,z-.047,.023,.025,i<2?black:ivory],
    [s*(.161-.006*i),y-.109+.009*sin(2*i),z-.073,.001,.001,black]],i<2?ochre:ivory,7)
  }
  const x=s*.059
  loft([[x*.52,.028,.098,.005],[x,.044,.094,.012],[x*1.56,.058,.06,.003]],ivory,7)
  tube(black,.007,[x*.54,.003,.113],[x*.75,-.023,.113],[x*1.53,-.043,.08])
  tube(black,.007,[x*1.25,.019,.09],[x*1.73,.038,.054],[x*1.88,.043,.005])
  oval(black,x,.019,.096,.029,.021,.016)
  oval(0xf7bd43,x,.018,.104,.022,.015,.013)
  oval(0x191513,x,.018,.115,.008,.014,.006,8)
  oval(0xffffff,x+.005,.025,.121,.003,.003,.003,6)
  oval(ivory,s*.026,-.048,.126,.037,.031,.034)
  for(let i=0;i<3;i++){
   const y=-.043-.009*i
   tube(0xfbe9c8,.0012,[s*.044,y,.151],[s*.094,y-.005*i,.159],[s*.149,y-.017*i,.146])
   oval(black,s*(.032+.007*i),y,.158-.003*i,.003,.003,.003,6)
  }
  tube(black,.0028,[0,-.059,.156],[.016*s,-.073,.148],[.045*s,-.071,.132])
  for(let i=0;i<3;i++)loft([[s*(.017+.018*i),.071,.073-.008*i,.005],
   [s*(.022+.018*i),.095,.055-.01*i,.007],[s*(.039+.017*i),.112-.009*i,0,.002]],black,6)
 }
 loft([[0,-.021,.151,.023,.011],[0,-.026,.163,.02,.01],[0,-.039,.165,.006,.003]],0x402524,8)
}

function ear({loft}){
 loft([[0,0,0,.049,.026],[0,.036,0,.048,.024],[0,.081,-.009,.028,.016],
  [0,.101,-.019,.011,.007]],(s,i)=>s<-.39&&i<2?0xd6947a:s>.52&&i===1?ivory:black,12)
 // Pinceles negros que sobresalen incluso al girar las orejas hacia atrás.
 for(let i=-1;i<=1;i++)loft([[0,.084,-.014,.012],[.004*i,.109,-.022,.008],
  [.012*i,.173-.015*Math.abs(i),-.029,.001]],0x211c18,6)
}

function paw({oval,loft}){
 loft([[0,.027,0,.023],[0,-.006,.006,.035],[0,-.018,.026,.034]],tawny)
 for(const s of [-1,0,1])oval(0xebbc79,.021*s,-.024,.049-.009*Math.abs(s),.017,.02,.027,7)
}

function stepLeg({s,end,upper,lower,foot},height,phase,gait,run,lowered,fall,loaded){
 const t=phase+(end<0?PI:0)+(s<0?lerp(PI,.69,run):0)+end*.22
 const lift=max(0,-sin(t))*gait
 const x=s*.079,z=end*.226
 const y=lerp(.044-height+lift*(.093+.084*run),loaded?-.29:-.34,fall)
 const stride=cos(t)*gait*(.154+.13*run)+s*.018+end*(.014+.052*lowered)
 const dz=lerp(stride,-end*(loaded?.127:.069)+s*.034,fall)
 const d=hypot(y,dz),bend=-end*Math.sqrt(max(.0002,.227**2-d*d*.25))
 const kneeZ=z+dz*.5-bend*y/d,kneeY=y*.5-bend*dz/d
 legBone(upper,x,0,z,x,kneeY,kneeZ,.228)
 legBone(lower,x,kneeY,kneeZ,x,y,z+dz,.228)
 foot.position.set(x,y,z+dz)
 foot.rotation.x=.59*lift+.84*fall
}

export function createLynx(animal){
 const piece=animalSculptor(animal,'Lince ibérico'),coat=spottedCoat()
 const body=piece('Tronco',({loft})=>{
  loft([[0,.01,-.39,.036,.048],[0,.016,-.336,.106,.133],[0,.014,-.244,.125,.158],
   [0,.018,-.154,.108,.13],[0,.009,-.071,.112,.129],[0,-.008,.07,.124,.151],
   [0,0,.187,.134,.161],[0,.005,.267,.119,.159],[0,.009,.337,.083,.12],[0,0,.38,.034,.044]],
   s=>s>.78?ochre:s<-.65?ivory:s<-.35?0xedbd79:tawny,20,1.08)
 },coat)
 const head=piece('Cabeza',face)
 const neck=piece('Cuello',({loft})=>loft([[0,0,-.064,.073,.092],[0,0,.017,.114,.154],
  [0,0,.134,.096,.111],[0,0,.229,.081,.087]],s=>s<-.39?ivory:s>.52?ochre:tawny,12,.73),coat)
 const tail=piece('Cola',({loft})=>loft([[0,0,0,.043],[0,-.035,-.054,.042],[0,-.088,-.079,.039],
  [0,-.14,-.098,.041],[0,-.192,-.124,.033],[0,-.209,-.14,.013]],(s,i)=>i>=3?black:s>.44?ivory:ochre))
 body.add(head,neck,tail)
 tail.position.set(0,.067,-.332)
 tail.scale.setScalar(.85)
 const ears=[],legs=[]
 for(const s of [-1,1]){
  const e=piece('Oreja',ear)
  e.position.set(s*.078,.077,-.036)
  head.add(e)
  ears.push({s,e})
  for(const end of [-1,1]){
   const rear=end<0
   const upper=piece(rear?'Muslo':'Paletilla',({loft})=>loft([[0,.099,0,.037,.059],
    [0,.024,0,.067,rear?.116:.086],[0,-.071,0,.062,.083],
    [0,-.167,0,.049,.061],[0,-.228,0,.035,.038]],tawny,12,.56),coat)
   const lower=piece(rear?'Corvejón':'Antebrazo',({loft})=>loft([[0,.026,0,.026],
    [0,-.012,0,.038],[0,-.09,rear?-.042:0,.03],[0,-.192,-.012,.025],
    [0,-.228,0,.029]],(v,i)=>i>2?0xf9cf92:tawny,8,.29),coat)
   const foot=piece('Zarpa',paw)
   body.add(upper,lower,foot)
   legs.push({s,end,upper,lower,foot})
  }
 }
 let phase=animal.id||1
 const base=new T.Vector3(0,.011,.247),tip=new T.Vector3()
 function pose(t,a,fall,loaded,dt){
  const speed=a.speed||0,run=step(speed,1.95,6),rest=1-fall
  const crouch=(a.crouch||0)*rest,drink=(a.head??(a.state==='drink'?1:0))*rest
  const gait=step(speed,.03,.65)*rest*(1-.5*crouch)
  phase+=dt*(2.55+min(speed,7)*3.25)/(animal.size||1)
  const clock=t+(animal.id||1),sway=sin(clock*1.81)*rest
  const bounce=.004*sin(clock*3.2)+gait*(.017+.046*run)*sin(phase)**2
  const height=lerp(.45+bounce-.14*crouch-.071*drink,.145,fall)
  body.position.y=height
  body.rotation.z=PI*.5*fall+.027*sin(phase)*gait
  head.position.set(.03*sway+.058*fall,lerp(.588-.442*drink-.14*crouch+.015*sin(clock*4.3)-height,.013,fall),
   lerp(.455+.08*drink,loaded?.454:.492,fall))
  head.rotation.set(lerp(.032*sin(clock*3)+.55*drink+.098*gait,.37,fall),.31*sway,
   .025*sway-(loaded?.82:.35)*fall)
  tip.set(0,0,-.038).applyQuaternion(head.quaternion).add(head.position)
  neckBone(neck,.209,base,tip)
  tail.rotation.set(.17+.79*run-.18*fall,.29*sway,.19*sin(clock*3)*rest)
  for(const {s,e} of ears){
   const flick=max(0,cos(clock*1.53+s*1.81))**22*rest
   e.rotation.set(-.37*run-.38*flick-.64*crouch-.61*fall,s*(.28+.58*flick),s*(-.26-.24*drink-.37*fall))
  }
  for(const leg of legs)stepLeg(leg,height,phase,gait,run,drink,fall,loaded)
 }
 return {body,head,neck,pose,axisY:.145}
}
