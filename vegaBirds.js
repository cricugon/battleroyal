import * as T from 'three'
import {animalSculptor,neckBone} from './vegaAnimalModel.js'

const {sin,cos,PI,max,min}=Math
const {lerp,smoothstep:step}=T.MathUtils
const dark=0x251f1e,white=0xfff4db
const plumage={
 vulture:{name:'Buitre leonado',back:0x825239,chest:0xb88653,belly:0x915e33,
  wing:0xc79560,bar:0x6a4836,tip:0x3c302d,leg:0xb8a284,head:0xf0dec0,bill:0xd9bf83},
 pigeon:{name:'Paloma torcaz',back:0x667283,chest:0xc09292,belly:0xc2bbb7,
  wing:0x9097a1,bar:0xfff9ef,tip:0x414758,leg:0xca5b57,head:0x747f93,bill:0xe9a44e},
 partridge:{name:'Perdiz roja',back:0x805642,chest:0xa39887,belly:0xd78b56,
  wing:0xb58561,bar:0xe5bc8a,tip:0x6e4532,leg:0xd83c2e,head:0xb18867,bill:0xe03123}
}

function breast({loft,oval},c,small,partridge){
 const k=small?1.18:1
 loft([[0,.001,-.361,.047,.048],[0,.014,-.285,.099*k,.107*k],
  [0,.001,-.163,.138*k,.155*k],[0,0,-.045,.159*k,.173*k],
  [0,.001,.079,.161*k,.181*k],[0,.017,.19,.139*k,.159*k],
  [0,.037,.254,.116*k,.119*k],[0,.055,.301,.067,.067]],
  (s,i)=>s>.5?c.back:s<-.65&&i<5?c.belly:c.chest,16)
 if(partridge){
  // Barras negras, crema y rojizas en ambos flancos de la perdiz.
  for(const s of [-1,1])for(let i=0;i<6;i++){
   const z=.16-.051*i,x=s*(.157-.6*z*z)
   for(const j of [0,1,2]){
    const t=z-.014*j
    loft([[x,-.03,t,.008],[x,-.089,t-.021,.013],
     [x*.84,-.141,t-.051,.012],[x*.64,-.161,t-.083,.003]],[0xb05f39,white,dark][j],6)
   }
  }
 }else if(!small){
  for(const s of [-1,1])oval(c.belly,s*.068,-.129,.003,.064,.061,.084)
 }
}

function birdHead({loft,oval,tube},c,small,partridge){
 const r=small?.126:.081
 oval(c.head,0,0,0,r,r*.995,r*1.14,14)
 if(partridge){
  oval(white,0,-.052,.049,.112,.088,.098)
  for(const s of [-1,1]){
   tube(dark,.016,[s*.035,.024,.129],[s*.121,.026,.043],[s*.13,-.014,-.049],
    [s*.111,-.093,-.012],[s*.076,-.131,.044],[0,-.147,.075])
   tube(white,.014,[s*.054,.063,.104],[s*.107,.057,.033],[s*.114,.033,-.039])
  }
 }
 if(small){
  loft([[0,-.017,.077,.05,.05],[0,-.02,.148,.037,.034],
   [0,-.036,partridge?.205:.239,.005,.009]],c.bill)
  if(!partridge)oval(white,0,.002,.148,.026,.018,.035)
 }else{
  // Mandíbula inferior y gancho curvo que sobresale al picotear.
  loft([[0,-.038,.036,.048,.03],[0,-.047,.098,.039,.022],[0,-.048,.15,.018,.008]],0x907856)
  loft([[0,-.006,.042,.053,.044],[0,-.008,.089,.047,.039,0x998e7e],
   [0,-.008,.131,.039,.034],[0,-.041,.167,.019,.02],[0,-.08,.157,.003]],c.bill)
  for(const s of [-1,1])oval(0x463730,s*.041,.001,.112,.004,.006,.014,7)
 }
 for(const s of [-1,1]){
  oval(small?partridge?0xe43721:0xe3aa74:0x34251f,s*r*.91,.014,r*.47,.013,.024,.026)
  oval(small&&!partridge?0xebcf76:0xc28944,s*r*.96,.014,r*.49,.013,.018,.019)
  oval(0x151414,s*r*.99,.014,r*.51,.013,.014,.015,8)
  oval(0xffffff,s*(r+.01),.02,r*.52,.004,.004,.004,6)
 }
}

function ruff({loft,oval},c,small){
 if(small){
  loft([[0,0,-.07,.108],[0,0,0,.173],[0,0,.146,.11],[0,0,.215,.097]],
   (s,i)=>i<2?c.chest:c.head,12)
  if(c===plumage.pigeon)for(const s of [-1,1]){
   oval(0x396763,s*.109,0,.105,.038,.071,.089)
   oval(white,s*.126,-.007,.145,.024,.064,.044)
  }
  return
 }
 loft([[0,0,-.062,.081],[0,0,.036,.123],[0,0,.113,.108],[0,0,.207,.053]],c.head,14)
 for(let i=0;i<19;i++){
  const u=cos(i*2*PI/19),v=sin(i*2*PI/19)
  loft([[u*.053,v*.053,.151,.02],[u*.107,v*.107,.087,.038],
   [u*.139,v*.139,.04+.025*sin(i*3),.007]],i%3?white:0xe9d8b8,7)
 }
}

// Las secundarias van en el antebrazo. Las primarias largas forman un
// abanico con puntas separadas y giran con la muñeca, algo después del batido.
function wing({loft},c,outer){
 const count=outer?9:12
 for(let i=0;i<count;i++){
  const k=i/(count-1),tone=i%3?c.tip:dark
  const x=outer?.085+.617*sin(k*1.62):.035+.59*k
  const z=outer?-.373+.491*k:-.296-.076*sin(k*2.7)
  const u=outer?.035+.129*k:x-.043
  const v=outer?-.121+.149*k:-.107
  const y=-.034+.002*i
  loft([[u,y+.021,v,.018,.008],[lerp(u,x,.39),y+.008,lerp(v,z,.39),.057,.011],
   [lerp(u,x,.83),y,lerp(v,z,.83),outer?.043:.036,.007],
   [x,y+.009,z,.012,.003]],tone,8)
 }
 const profile=outer?[[-.067,.01,-.052,.08,.019],[.015,.009,-.054,.159,.041],
  [.114,.007,-.051,.145,.039],[.241,.003,-.012,.09,.027],[.42,-.004,.047,.026,.008]]:
  [[0,0,-.049,.124,.056],[.149,.009,-.092,.179,.06],
  [.331,.011,-.082,.182,.054],[.516,.01,-.057,.164,.041],
  [.61,.008,-.051,.141,.032],[.685,.006,-.047,.062,.015]]
 loft(profile,(s,i)=>s>.54?c.chest:i===0?c.back:c.wing,12)
 for(let i=0;i<(outer?5:10);i++){
  const k=i/10,x=.018+.06*i,y=(outer?.029:.056)-.008*sin(i*3)-.021*k
  const z=outer?-.216+.26*k:-.243-.043*sin(k*PI)
  loft([[x,y-.012,-.089+.07*k,.026,.014],[x+.032,y,z+.064,.043,.018],
   [x+.051,y-.014,z,.018,.008]],c.bar,7)
 }
}

// Con el ala plegada las coberteras siguen la curva del costado. Al
// desplegarse se recogen hacia el hombro y se descubren las remeras.
function coverts({loft},c){
 loft([[.045,.012,-.503,.013,.012],[.082,.031,-.373,.031,.048],
  [.124,.026,-.246,.049,.079],[.139,.031,-.127,.059,.11],
  [.144,.029,.012,.059,.123],[.124,.043,.115,.058,.099],
  [.097,.06,.187,.041,.055],[.078,.064,.208,.016,.026]],
  (s,i)=>i<2?c.tip:i===2?c.bar:s>.59?c.back:c.wing,12)
 for(let i=0;i<5;i++){
  const y=-.069+i*.039,x=.199-.006*(i-2)**2,z=.121-.027*i
  loft([[x-.043,y+.014,z,.018,.021],[x,y,z-.112,.009,.025],
   [x-.016,y-.006,-.155-.022*i,.01,.023],[x-.058,y+.006,-.273-.018*i,.003,.009]],
   (s,j)=>j<2?c.wing:j===2?c.bar:c.tip,8)
 }
}

function talons({loft,tube},c,small){
 loft([[0,.038,0,.038],[0,-.035,-.042,.031],[0,-.103,-.058,.019],
  [0,-.173,.006,.017],[0,-.185,.033,.019]],c.leg)
 for(const i of [-1,0,1,2]){
  const x=i===2?0:i*.062,z=i===2?-.072:i?.094:.127
  tube(c.leg,small?.011:.014,[0,-.181,.021],[x*.66,-.192,z*.74],[x,-.188,z])
  loft([[x,-.187,z,.01],[x,-.191,z*1.11,.008],[x,-.202,z*1.19,.001]],dark,6)
 }
}

export function createBird(animal){
 const c=plumage[animal.species],small=animal.species!=='vulture',partridge=animal.species==='partridge'
 const piece=animalSculptor(animal,c.name),group=new T.Group()
 const body=piece('Tronco',kit=>breast(kit,c,small,partridge))
 group.scale.setScalar(small?.395:1)
 group.add(body)
 const head=piece('Cabeza',kit=>birdHead(kit,c,small,partridge))
 const collar=piece('Gola',kit=>ruff(kit,c,small))
 const neck=!small&&piece('Cuello',({loft})=>loft([[0,0,-.052,.055],[0,0,0,.063],
  [0,.009,.093,.051],[0,0,.2,.059]],c.head))
 const tail=piece('Cola',({loft})=>{
  for(let i=-4;i<=4;i++)loft([[i*.011,0,0,.03,.016],[i*.028,.011,-.147,.039,.013],
   [i*.04,.017,-.289+.012*Math.abs(i),.03,.01],[i*.039,.011,-.31+.012*Math.abs(i),.014,.004]],
   (s,j)=>j===1?c.bar:c.tip,7)
 })
 body.add(head,collar,tail)
 if(neck)body.add(neck)
 tail.position.set(0,.019,-.239)
 const sides=[]
 for(const s of [-1,1]){
  const leg=piece('Pata',kit=>talons(kit,c,small))
  const folded=piece('Coberteras',kit=>coverts(kit,c))
  const shoulder=new T.Group()
  const arm=piece('Ala',kit=>wing(kit,c,false))
  const hand=piece('Primarias',kit=>wing(kit,c,true))
  arm.add(hand)
  shoulder.add(arm)
  body.add(leg,folded,shoulder)
  sides.push({s,leg,folded,shoulder,arm,hand})
 }
 const base=new T.Vector3(0,.063,.167),joint=new T.Vector3()
 let phase=animal.id||1
 function pose(t,a,fall,loaded,dt){
  const clock=t+(animal.id||1)*1.74,altitude=max(0,a.altitude??(a.state==='fly'||a.state==='flee'?4:0))
  const live=1-fall,air=step(altitude,0,small?.2:.81)*live
  const spread=step(altitude,0,small?.09:.47)*live
  const gait=step(a.speed||0,.05,.67)*(1-spread)*live
  const beat=clock*(small?partridge?48:37:13)
  // Planeo, frenada al extender las garras y aleteo fuerte al remontar.
  const power=small||a.state==='flee'?1:1-.89*step(altitude,.19,3.8)
  const bank=sin(clock*1.68)*air
  const feed=(a.head??(a.state==='feed'?1:0))*(1-air)*live
  const bob=sin(clock*3.1)*.006*live+.014*air*power*sin(beat-PI/2)
  phase+=dt*(4+min(a.speed||0,2)*9)
  const height=lerp(.35+bob+.016*gait*sin(phase)**2,small?.216:.19,fall)
  body.position.y=height
  body.rotation.z=PI*.5*fall+.117*bank+.046*gait*cos(phase)
  tail.rotation.x=lerp(-.34+.31*air-.056*feed,-.05,fall)
  tail.rotation.y=.107*bank
  tail.scale.set(1+.26*air,1,partridge?.51:1)
  const y=lerp(small?.587-.405*feed:.672-.46*feed,small?.425:.45,air)
  const z=lerp(small?.294+.175*feed:.313+.21*feed,small?.44:.455,air)
  const peck=.5+.5*cos(clock*8.6)
  head.position.set(.03*sin(clock*1.57)*live,
   lerp(y-height+.017*live*sin(clock*3.4)+.04*feed*peck,.064,fall),
   lerp(z+.024*gait*cos(2*phase),loaded?.392:.473,fall))
  head.rotation.set(lerp(.61*feed+.16*air-.17*feed*peck,.48,fall),
   .34*sin(clock*1.57)*live,.035*bank-(loaded?.89:.51)*fall)
  // El cuello se articula a media altura. Al comer la nuca sigue hacia
  // delante mientras el pico baja, y al volar la cabeza se recoge.
  joint.copy(base).lerp(head.position,.48)
  joint.y+=.064*live
  joint.z-=.036*live
  neckBone(collar,.20,base,small?head.position:joint)
  if(neck)neckBone(neck,.2,joint,head.position)
  for(const {s,leg,folded,shoulder,arm,hand} of sides){
   const stride=phase+(s<0?PI:0),lift=gait*max(0,sin(stride))
   leg.position.set(s*.066,lerp(.20-height+.063*lift+.046*air,-.125,fall),.007+.059*gait*cos(stride))
   leg.rotation.x=1.98*air+.23*lift+fall*.65
   folded.scale.set(s*(small?1.13:1)*(1-.29*spread),1-.4*spread,(partridge?.75:1)*(1-.67*spread))
   folded.position.y=.045*spread+(small?.021:0)
   const extension=1-(1-spread)**4
   shoulder.scale.set(s*extension,extension,extension)
   shoulder.position.set(s*.099*spread,.068*spread,.158-.052*spread)
   shoulder.visible=spread>0
   if(!shoulder.visible)continue
   const fold=1-spread
   const flap=spread*(.077+power*(.23+.61*sin(beat)))
   const span=small?(partridge?.55:.66):1
   arm.rotation.set(-.087*spread,1.736*fold,-1.04*fold+flap,'ZYX')
   arm.scale.set(lerp(partridge?.58:.737,span,spread),.81+.19*spread,1-(partridge?.62:.5)*fold)
   hand.position.set(.588-.383*fold,.003+.051*fold,.009+.038*fold)
   hand.rotation.set(.16*spread*cos(beat)*power,-.155*fold,
    -.122*fold+spread*power*(-.13+.39*sin(beat-1.6)),'ZYX')
  }
 }
 return {body:group,pose,axisY:small?.216*group.scale.y:.19}
}
