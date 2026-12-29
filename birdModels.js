import * as T from 'three'
import {animalSculptor} from './vegaAnimalModel.js'
import {attach,piece} from './corderoModel.js'

const {PI,sin,cos}=Math
const dark=0x20202a,ivory=0xfff6dc,cream=0xffde9d,black=0x10121a,scarlet=0xe73520
const colours={
 pardo:0x9d6943,canela:0xce7740,blanco:0xfff6e8,negro:0x272738,bronce:0x8e532b,
 rojo:scarlet,amarillo:0xffd828,dorado:0xffad0c,naranja:0xff8622,
 gris:0x8999af,pinto:0x394559,tornasol:0x306979,parda:0xac774e,
 roja:0xb34d2b,blanca:0xfff8ea,azul:0x477fbe
}
const scale={gorrion:.243,canario:.227,jilguero:.246,mirlo:.291,palomo:.344,torcaz:.367,perdiz:.37}

function plumage({species,color}){
 const sparrow=species==='gorrion',finch=species==='jilguero',canary=species==='canario'
 const thrush=species==='mirlo',dove=species==='palomo'||species==='torcaz',partridge=species==='perdiz'
 const white=color==='blanco'||color==='blanca',pied=color==='pinto',wood=species==='torcaz'
 const main=colours[color]??colours.pardo
 const shade=(tone,k)=>new T.Color(tone).multiplyScalar(k).getHex()
 const back=finch?0xa57444:main
 const breast=finch?0xe0b278:sparrow?0xe8c69f:white?0xfefefa:dove?wood?0xd39b9f:0x987799:partridge?0xe09b5f:shade(main,1.14)
 const belly=finch||sparrow||white?ivory:dove?0xc1bdc5:partridge?cream:shade(breast,1.3)
 const wing=finch?dark:pied?ivory:shade(back,.78)
 const tip=finch||pied?black:white?0xb7bdc8:shade(wing,.44)
 const bar=finch?0xffde00:partridge||sparrow||wood?ivory:dove?dark:shade(main,1.52)
 const leg=partridge?scarlet:dove?0xe87470:thrush?0x554634:0xd19b70
 const bill=thrush?0xffb414:partridge?scarlet:dove?wood?0xe18c49:0x615258:finch||canary?cream:0x4e3b2b
 return {sparrow,canary,finch,thrush,dove,wood,partridge,pied,white,main,back,breast,belly,wing,tip,bar,leg,bill}
}

function torso({loft,oval},c){
 const wide=c.partridge?1.19:c.dove?1.08:1
 loft([[0,.01,-.295,.016,.018],[0,.008,-.25,.078,.073],[0,0,-.135,.121*wide,.123],
  [0,0,-.027,.142*wide,.145],[0,.011,.078,.142*wide,.153],
  [0,.038,.163,.119*wide,.125],[0,.064,.209,.081,.09],[0,.078,.231,.024,.044]],
  (s,i)=>s>.32||i<2?c.back:s<-.65?c.belly:c.breast,16)
 if(c.dove){
  // Cuello tornasolado del palomo y media luna blanca de la torcaz.
  const green=c.white?0xd1d2c8:c.pied?0x506773:0x218879,violet=c.white?ivory:0x704984
  loft([[0,.054,.123,.119,.122],[0,.119,.151,.117,.127,c.breast],
   [0,.169,.162,.109,.115,violet],[0,.206,.167,.1,.111,green],
   [0,.255,.183,.092,.097,green],[0,.269,.192,.075,.075,c.back]],c.back,16)
  if(c.wood)for(const s of [-1,1])oval(ivory,s*.093,.212,.142,.014,.026,.057,10)
 }else if(c.sparrow)oval(c.white?0xa29f95:dark,0,.074,.214,.062,.083,.025)
 else if(c.partridge){
  for(const s of [-1,1])for(let i=0;i<5;i++){
   const z=.115-.048*i,x=s*(.166-z*z*.58)
   for(const j of [0,1,2]){
    const u=z-.014*j
    loft([[x,-.018,u,.008],[x*.944,-.058,u-.013,.012],
     [x*.7,-.097,u-.049,.012],[x*.39,-.114,u-.073,.001]],[0xb46331,ivory,dark][j],6)
   }
  }
 }
}

function face({loft,oval,tube},c){
 const r=c.dove?.105:c.partridge?.113:.125
 const mask=c.finch||c.sparrow||c.partridge
 const cap=c.finch?dark:c.sparrow&&!c.white?0x65402d:c.back
 oval((s,i)=>c.finch&&i>3?c.main:mask&&s<.08?ivory:cap,0,0,0,r,r,r*1.09,16)
 for(const s of [-1,1]){
  if(c.sparrow||c.finch){
   oval(ivory,s*r*.84,-.022,-.007,.023,.056,.069,11)
   tube(dark,.014,[s*.033,.028,.115],[s*.105,.028,.069],[s*.121,.018,.007],[s*.104,.012,-.072])
   if(c.finch)oval(c.main,s*.084,-.014,.085,.026,.065,.044,12)
  }
  if(c.partridge){
   tube(dark,.014,[s*.044,.023,.106],[s*.112,.023,.036],[s*.112,.006,-.031],
    [s*.092,-.069,-.009],[s*.063,-.112,.053],[0,-.13,.073])
   tube(ivory,.012,[s*.049,.055,.091],[s*.099,.057,.024],[s*.101,.037,-.021])
  }
  const x=s*r*(c.finch||c.sparrow?.98:.907),z=r*.451
  oval(c.thrush||c.dove?0xffbc28:c.partridge?scarlet:0xae7633,x,.022,z,.018,.028,.027,10)
  oval(black,x+s*.009,.022,z+.005,.017,.022,.021,12)
  oval(0xfffaf3,x+s*.023,.029,z+.014,.005,.006,.006,7)
 }
 const end=c.thrush?.245:c.dove?.21:.203
 loft([[0,.004,.088,.049,.043],[0,.004,.131,.039,.037],
  [0,-.004,end-.014,.012,.013],[0,-.014,end,.003,.003]],c.bill,10)
 if(c.dove)oval(ivory,0,.021,.131,.034,.022,.033,9)
 tube(c.thrush?0x97531e:0x594133,.0026,[-.035,-.007,.137],[0,-.012,end],[.035,-.007,.137])
}

function closedWing({loft,oval},c){
 loft([[.067,.005,-.366,.012,.011],[.095,.019,-.268,.038,.048],
  [.124,.027,-.138,.046,.091],[.125,.035,-.037,.056,.104],
  [.117,.043,.06,.054,.091],[.086,.059,.127,.038,.046],[.078,.069,.14,.012,.019]],
  (s,i)=>i<2?c.tip:i===2?c.bar:s>.61?c.back:c.wing,12)
 for(let i=0;i<5;i++){
  const h=.104-.033*i,x=.181-.004*(i-2)**2
  loft([[x-.031,h,.059,.006,.011],[x,h,-.069,.013,.022],
   [x-.018,h-.014,-.154,.013,.021],[x-.048,h-.021,-.231-.011*i,.005,.009]],
   (s,j)=>j===2?c.bar:j===3?c.tip:c.pied&&i%2?dark:c.wing,7)
  if(c.finch||c.sparrow)oval(ivory,x-.034,h-.019,-.217,.008,.009,.017,6)
 }
}

// Las plumas remeras se abren en abanico al extender el ala.
function flightWing({loft},c){
 const span=c.partridge?.606:c.dove?.785:.714
 for(let i=0;i<11;i++){
  const a=i/10,x=span*(.21+.79*sin(1.46*a)),z=-.34+.406*a*a
  const u=.045+a*.286,y=.011-.003*i
  loft([[u,y,.007,.029,.012],[u*.58+x*.42,y-.014,z*.52,.056,.012,c.bar],
   [x*.93,y-.026,z*.93,.04,.008,c.tip],[x,y-.025,z,.009,.004,c.tip]],c.wing,8)
 }
 loft([[0,0,-.04,.117,.05],[.129,.009,-.058,.16,.045],[.29,.013,-.012,.12,.035],
  [.41,.008,.018,.089,.021],[span*.815,-.008,.055,.036,.009],[span*.936,-.016,.057,.01,.004]],c.back,12)
}

// Los pies apoyan en Y=0, el pico mira a +Z. Los tamaños comparten
// geometría y material. Solo cambia la escala del conjunto.
export function makeSongbird(bird){
 const c=plumage(bird),label=bird.species+' '+bird.color
 const make=animalSculptor({id:0},label)
 const node=new T.Group()
 node.name=bird.name||label
 node.scale.setScalar(scale[bird.species]*(bird.size==='pequeño'?.84:bird.size==='grande'?1.14:1))
 const body=attach(node,make('Pecho',kit=>torso(kit,c)))
 const head=attach(body,make('Cabeza',kit=>face(kit,c)))
 const tail=attach(body,make('Cola',({loft})=>{
  for(let i=-3;i<=3;i++){
   const z=(c.partridge?-.166:c.thrush?-.347:-.271)+.01*Math.abs(i)
   loft([[i*.011,0,0,.022,.009],[i*.021,0,z*.67,.031,.011],
    [i*.03,.005,z,.02,.007,c.finch?ivory:c.tip],[i*.03,.006,z-.015,.004,.002,c.tip]],c.wing,7)
  }
 }),0,.008,-.208)
 const legs=attach(node,make('Patas',({tube})=>{
  for(const s of [-1,1]){
   const x=s*.05
   tube(c.leg,.012,[x,.211,.039],[x,.102,-.043],[x,.013,0])
   for(const i of [-1,0,1,2])tube(c.leg,.006,[x,.013,0],[x+i*.01,.011,i===2?-.043:.042],
    [x+i*.023,.001,i===2?-.056:i?.051:.069])
  }
 }))
 const sides=[-1,1].map(s=>{
  const folded=attach(body,make('Coberteras',kit=>closedWing(kit,c)))
  const wing=attach(body,make('Remeras',kit=>flightWing(kit,c)),s*.096,.066,.07)
  return {s,folded,wing}
 })
 node.userData.pose=(t,spread=0)=>{
  const beat=t*(c.dove?28:c.partridge?39:45),breath=sin(t*3.1)
  const look=sin(t*2.7+.51*sin(t*4.18)),k=1-spread
  body.position.y=.292+.005*breath+.02*spread*sin(beat-1)
  body.rotation.x=-.14*k+.14*spread
  head.position.set(.008*look,(c.dove?.289:c.partridge?.198:.175)+.01*breath,c.dove?.192:.159)
  head.rotation.set(.195+.091*sin(t*4.33),.62*k*Math.tanh(2.4*look),.11*sin(t*2.1))
  tail.rotation.x=-.13+.073*breath+.27*spread
  tail.scale.x=1+.64*spread
  legs.position.y=.22*spread
  legs.rotation.x=1.27*spread
  legs.visible=spread<.92
  for(const {s,folded,wing} of sides){
   folded.scale.set(s*(c.partridge?1.16:c.dove?1.07:1)*(1-.32*spread),1-.4*spread,(c.partridge?.73:1)*(1-.59*spread))
   wing.visible=spread>.001
   if(!wing.visible)continue
   const extension=1-k*k*k
   wing.scale.set(s*extension,extension,extension)
   wing.rotation.set(.12*cos(beat),s*1.42*k,s*(spread*(.21+.88*sin(beat))-.6*k),'ZYX')
  }
 }
 node.userData.pose(0)
 return node
}

const wood=0xb8723c,bronze=0xad6d27,gold=0xf6c059,green=0x1d686b,metal=0x233d47
export const stickHeight=1.16
export function makeBirdStick(){
 const pole=piece('Palo con cebo',({rod,oval})=>{
  rod(wood,0,-.165,0,.007,.69,.008,.024)
  rod(wood,.007,.68,.008,0,1.116,0,.022)
  rod(0xe4b374,-.217,1.118,0,.213,1.118,0,.022)
  rod(0xc87811,-.177,1.118,0,.179,1.118,0,.024)
  for(let i=0;i<7;i++){
   const x=.047*(i-3)
   oval(0xffbe24,x,1.134,.014,.024,.015,.013)
   oval(0xffedb5,x,1.144,.016,.012,.004,.006)
  }
  for(const h of [.829,.845,.861])rod(green,.004,h,.005,.004,h+.016,.005,.027)
  rod(bronze,0,.17,0,.003,.32,.003,.027)
  for(let i=0;i<8;i++)oval(i%2?cream:0xe69621,.152+sin(i)*.036,1.156+.009*sin(2*i),cos(i)*.018,.016,.012,.011)
 })
 return pole
}

export const perch=.105,handle=.57
export function makeBirdCage(){
 const base=piece('Jaula de Axel',({rod,ring})=>{
  rod(metal,0,.001,0,0,.038,0,.232,32)
  rod(green,0,.012,0,0,.031,0,.238,32)
  for(const h of [.009,.035,.052])ring(gold,0,h,0,.234,.005,PI/2)
  rod(bronze,-.225,.046,0,-.217,.096,0,.012)
  rod(bronze,.225,.046,0,.217,.096,0,.012)
  rod(wood,-.219,.094,0,.219,.094,0,.011)
 })
 const top=attach(base,piece('Cúpula de la jaula',({rod,ring})=>{
  for(let i=0;i<22;i++){
   const a=PI*(i+.5)/11,x=.232*sin(a),z=.232*cos(a)
   rod(bronze,x,.05,z,x,.31,z,.0037,6)
   for(let j=0;j<5;j++){
    const u=PI*j/10,v=PI*(j+1)/10
    rod(bronze,x*cos(u),.31+.164*sin(u),z*cos(u),x*cos(v),.31+.164*sin(v),z*cos(v),.0035,6)
   }
  }
  for(const y of [.054,.31])ring(gold,0,y,0,.232,.006,PI/2)
  rod(green,0,.461,0,0,.48,0,.046,16)
  ring(gold,0,.474,0,.05,.006,PI/2)
  ring(gold,0,.522,0,.048,.006)
  rod(gold,0,.029,.237,0,.074,.237,.013)
 }))
 base.userData.open=k=>{
  const angle=k*1.92
  top.rotation.x=-angle
  top.position.set(0,.05-.05*cos(angle)+.232*sin(angle),-.232+.05*sin(angle)+.232*cos(angle))
 }
 return base
}
