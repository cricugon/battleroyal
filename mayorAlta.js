// Acera de poniente de Mayor, desde el cruce de la Fragua hasta la era.
import {ground,prng,rand} from './world.js'
import {face,lod,tint} from './geometry.js'
import {baseboard,reveal,skipFinish,tileLip,wallSkin} from './exteriors.js'
import {aperture,grille} from './correos.js'
import {piedra} from './lorcaPiedra.js'

const cal=0xfffbf2,forja=0x282628,caoba=0x663820,laton=0xd6ac61
// Sorteos de las fachadas originales. Mantener el resto de la manzana.
const frentes={
 272:[[22,51],[19,52]],273:[[18,47]],274:[[18,53]],275:[[13,32],[15,28]],
 277:[[27,32]],278:[[74,62],[38,40]]
}

function piso(f,u){
 const [x,y,z]=f.pt(u,0,.16)
 return ground(x,z)-y+.116
}

function puerta(f,u,w,h,c,vidrio=false){
 const {plane,box,rod}=f
 const y=piso(f,u)+.059
 reveal(f,u,y,w,h,.134,.09,cal)
 plane(u,y+h/2,.055,w-.042,h-.034,c,'wood',1.64)
 box(u,y-.074,.132,w+.14,.148,.307,0xbfb5a4)
 lod(1)
 for(const s of [-1,1]){
  const x=u+s*w*.216
  for(const [v,k] of [[.192,.254],[.661,.626]]){
   box(x,y+h*v,.071,w*.401,h*k,.021,tint(c,.6),true)
   plane(x,y+h*v,.086,w*.401-.059,h*k-.063,vidrio&&v>.5?0xc0caca:tint(c,1.14),
    vidrio&&v>.5?'glass':'wood',1.8)
   if(vidrio&&v>.5)for(const d of [-.16,0,.16])plane(x,y+h*(v+d),.09,w*.401-.059,.024,c)
  }
 }
 box(u+w*.339,y+.954,.09,.067,.182,.029,forja)
 rod(u+w*.336,y+.996,.094,u+w*.336,y+.996,.166,.035,laton)
 rod(u+w*.336,y+.996,.166,u+w*.207,y+.996,.166,.016,laton)
 lod(0)
}

// Las ventanas arrancan a distinta altura al bajar la cuesta. En algunas
// se ve el cristal bajo la persiana y el cerco de la reja sobresale del muro.
function ventana(f,u,y,w,h,c,abierta=0){
 const {box,plane}=f
 reveal(f,u,y,w,h,.138,.06,cal)
 if(abierta){
  plane(u,y+h/2,.058,w-.028,h-.027,0xb2c0c5,'glass')
  box(u,y+h/2,.071,.037,h,.031,0x76513a)
 }
 const alto=h*(1-abierta)
 plane(u,y+h-alto/2,.096,w-.038,alto-.026,c,'shutter',1.68)
 box(u,y-.032,.108,w+.132,.069,.254,cal,true)
 grille(f,u,y-.025,w+.068,h+.05,.176)
}

function acometida({rod,box,plane},L,H,x,c=0x8c8275){
 // Dos cables sobre el dintel, con la derivación a la caja y la bajante.
 const h=Math.min(3.193,H-.315)
 lod(1)
 for(let k=0;k<8;k++){
  const u=t=>-L+L*t*.25
  const v=t=>h-.064*Math.sin(t*Math.PI*.375)
  for(const d of [0,.054])rod(u(k),v(k)+d,.124,u(k+1),v(k+1)+d,.124,.012,forja,4)
 }
 const t=x>0?x-.315:x+.315
 box(t,h-.119,.074,.194,.23,.123,0xd1c9b8)
 plane(t,h-.078,.14,.121,.067,0x70685c)
 rod(t,h-.194,.125,t,h-.631,.054,.014,forja,4)
 rod(-L,H-.136,.285,L,H-.136,.285,.063,c,7)
 rod(x,H-.136,.285,x,H-.367,.093,.055,c,7)
 rod(x,H-.367,.093,x,-.62,.093,.055,c,7)
 for(let v=.71;v<H-.4;v+=1.46)rod(x,v,.093,x,v+.045,.093,.067,tint(c,.55),7)
 lod(0)
}

function aire({box,rod,plane},x,y){
 box(x,y,.213,.824,.526,.358,0xe6e1d6)
 rod(x-.103,y,.388,x-.103,y,.406,.212,0x505150,16)
 lod(1)
 for(let i=-4;i<=4;i++)plane(x-.103,y+i*.041,.411,.403-.009*i*i,.012,0xbbbaad)
 for(const s of [-1,1])box(x+s*.311,y-.284,.201,.047,.048,.409,forja)
 rod(x-.103,y,.412,x-.103,y,.424,.06,0xbab5a5,8)
 rod(x+.411,y-.1,.22,x+.456,y-.49,.04,.022,0xd9d3c7)
 lod(0)
}

// La tapia de la última casa conserva parches de cal sobre la mampostería.
function corral(f,L,H,j){
 const {plane,box,pt}=f
 const r=prng(117+j)
 const zocalo=j?.331:.206
 for(let i=0;i<38;i++){
  const u=(2*r()-1)*(L-.49),v=r()**2*(H-.709)+.27
  const w=r()*.338+.085,h=w*(.23+r()*.62)
  const c=r()>.4?0xb7a58d:0xd9cbb4
  face([pt(u-w,v,.006),pt(u-w*.39,v-h,.006),pt(u+w,v,.006),pt(u+w*.47,v+h,.006)],c,'old',[0,0,.3,0,.3,.2,0,.2])
 }
 const x=j?1.88:-1.6
 puerta(f,x,j?1.03:2.08,j?1.977:1.824,j?0x503d30:0x71624e)
 if(j){
  for(const a of [-1.17,4.43])ventana(f,a,piso(f,a)+.743,.843,1.057,0x675447,.25)
  box(-3.723,1.336,.08,.28,.458,.16,0xdbd1bf,true)
  plane(-3.723,1.415,.168,.192,.128,0x938e80)
  acometida(f,L,H,-L+.162,0x765a42)
 }
 const n=Math.ceil(L*2)
 for(let i=0;i<n;i++){
  const u=L*(2*(i+.5)/n-1)
  const y=piso(f,u)-.163
  plane(u,y,.009,2*L/n,zocalo+r()*.181,0x94816b,'old',2.45)
 }
}

function casasBajas(i,j,f,L,H,a,b){
 if(i===272)return corral(f,L,H,j)
 if(i===273){
  baseboard(f,L,a,b,.665,0xc98d65,'lightBrick')
  puerta(f,-.24,1.098,2.104,0xded3ba)
  for(const u of [-3.319,2.722])ventana(f,u,piso(f,u)+.825,1.17,1.183,0x715946,.55)
  acometida(f,L,H,L-.191,0xb79974)
 }else if(i===274){
  baseboard(f,L,a,b,.632,0xcdab83,'rock')
  puerta(f,-1.62,1.151,2.061,0x593422)
  for(const u of [-4.16,.762,4.119])ventana(f,u,piso(f,u)+.639,1.079,1.255,0x72594c,u>0?.31:0)
  aire(f,2.262,H-.555)
  acometida(f,L,H,-L+.156,0xcebb9b)
 }else{
  // La vivienda blanca ocupa los dos paños que forman el quiebro del 40.
  baseboard(f,L,a,b,.753,0xb99871,'rock')
  if(j===0){
   ventana(f,-1.579,piso(f,-1.579)+.811,1.164,1.255,0x714931,.64)
   const y=piso(f,1.357)
   ventana(f,1.357,y+.134,1.21,1.942,0x77533b,.248)
   f.box(1.357,y+.222,.117,1.262,.225,.199,0xc8ad89)
  }else{
   puerta(f,.563,1.199,2.216,caoba)
   f.box(-.371,1.392,.057,.211,.356,.107,0xe5dccd)
   f.plane(-.371,1.449,.115,.138,.092,0x898578)
  }
  acometida(f,L,H,j?L-.159:-L+.113,0x655241)
 }
}

function cruce(i,j,f,L,H,a,b){
 if(i===277){
  baseboard(f,L,a,b,.879,0xad6047,'plaster')
  puerta(f,.232,1.012,2.24,0xf4eee2,true)
  f.box(1.098,1.644,.067,.328,.405,.126,0xe6d6c6,true)
  f.plane(1.098,1.697,.133,.206,.12,0x645c54)
  for(const x of [-1.905,2.094]){
   ventana(f,x,piso(f,x)+.883,1.224,1.294,0xc2b59b,.33)
   aperture(f,x,H-2.116,1.169,1.324,{shutter:0xe9e0ca,trim:0xf6d9a8})
  }
  f.box(0,H-2.831,.05,L*2,.087,.152,0xd39969,true)
 }else{
  // El garaje y las persianas quedan bajo la franja ocre del piso alto.
  const c=0xe6c6a9
  f.plane(0,H-1.42,.009,L*2,2.82,c,'plaster',3.68)
  for(const h of [H-2.856,H-6.02])f.box(0,h,.067,L*2,.094,.184,0xb89c81,true)
  baseboard(f,L,a,b,.661,0xb19473,'stone')
  const x=j?2.176:-4.221,y=piso(f,x)+.127
  reveal(f,x,y,2.922,2.462,.15,.115,cal)
  f.plane(x,y+1.231,.061,2.877,2.42,0x554843,'sheetMetal',1.74)
  f.box(x,y+1.213,.073,.035,2.444,.074,forja)
  for(const s of [-1,1])f.box(x+s*.092,y+1.164,.114,.036,.189,.057,0x887264)
  f.box(x,y-.162,.107,3.073,.327,.258,0xc7b298)
  puerta(f,j?-2.76:-1.31,1.091,2.381,0xbeb39b)
  for(const u of j?[-.997]:[1.036,4.541])ventana(f,u,piso(f,u)+.929,1.292,1.364,0x735640,.39)
  for(const u of j?[-2.15,2.18]:[x,-1.31,1.036,4.541]){
   aperture(f,u,H-5.066,1.131,1.361,{shutter:0x744f3d})
   aperture(f,u,H-2.08,1.133,1.261,{shutter:0xad7550})
  }
 }
 acometida(f,L,H,L-.159)
}

export function mayorAlta(i,j,f,L,H,a,b,tile){
 const draws=frentes[i]?.[j]
 if(!draws)return false
 for(let k=0;k<draws[0];k++)rand()
 skipFinish(draws[1])
 if(i===273)piedra()
 const color=i===272?0xc4ad8e:i===273?0xfff8d7:i===274?0xeed7bc:i===277?0xedbf8c:i===278?0xe3d4c3:cal
 const material=i===272?'old':i===273?'lorcaLajas':i===278?'stone':'plaster'
 lod(5)
 wallSkin(f,a,b,H,L,color,material,true)
 lod(0)
 f.box(0,H-.084,.063,2*L,.148,.266,tint(color,.91),true)
 f.box(0,H-.03,.134,2*L,.062,.27,tint(tile,.8),true)
 lod(1)
 tileLip(f,2*L,H,tile,false,prng(i*11+j))
 lod(0)
 if(i<277)casasBajas(i,j,f,L,H,a,b)
 else cruce(i,j,f,L,H,a,b)
 return true
}
