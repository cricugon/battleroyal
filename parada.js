import {frame,face,chunk,addTex,materials,lod,blob,tint} from './geometry.js'
import {solid,barrier,meshHeight,prng} from './world.js'
import {tileLip,overhead} from './exteriors.js'
import {stop,stopPoint,stopPosts,stopWalls,stopRoof,stopBuildings,
 cafe,chairs,pots,benches,lamp,bin,sign,charger} from './shared/shelter.js'

const steel=0x646e6b,silver=0xb3b6b0,iron=0x303436
function local(u,v,offset=.106,angle=0){
 const [x,z]=stopPoint(u,v),[,,a,b]=stop,c=Math.cos(angle),s=Math.sin(angle)
 return frame(x,meshHeight(x,z)+offset,z,a*c-b*s,b*c+a*s)
}
function absolute(u,v){
 const [x,z]=stopPoint(u,v)
 return frame(x,0,z,stop[2],stop[3])
}

function anexo(){
 chunk(...stopPoint(-22,-4),4)
 stopBuildings(face)
 // El dintel completa la tapia a ambos lados de la puerta azul.
 const {plane,box,rod}=local(-22.575,-4.36,0),rock=0xefcfb6
 box(0,2.638,0,.98,.69,.288,0xa98c72)
 for(const d of [-.146,.146])plane(0,2.638,d,.98,.69,rock,'rock',2.86)
 box(0,1.08,-.05,.97,2.53,.1,0x293950)
 plane(0,1.27,.005,.917,1.99,0x2965d0,'wood')
 box(0,.122,.114,1.01,.31,.466,0xbca28a)
 box(0,.279,.152,1.014,.055,.418,0xcfb198)
 for(const s of [-1,1])box(s*.473,1.29,.082,.046,2.03,.13,0x735d51)
 lod(0)
 for(let j=-2;j<=2;j++)box(j*.152,1.28,.012,.014,1.943,.018,0x193360)
 for(const h of [.354,2.166])box(0,h,.024,.91,.138,.047,0x1e4d99)
 rod(.31,1.182,.03,.31,1.182,.086,.026,iron)
 box(.36,1.185,.089,.147,.032,.031,iron)
 const lip=absolute(-23.69,-4.36)
 lip.box(0,27.218,.097,7.707,.072,.296,0xa88165)
 lod(1)
 tileLip(lip,7.71,27.241,0xbc825d,false,prng(293))
 // Portillo de servicio recortado en la hoja derecha de chapa.
 const gate=local(-17.49,-4.36,0)
 for(const s of [-1,1])gate.box(.417*s,1.072,.068,.029,2.077,.026,0x503936)
 gate.box(0,2.105,.068,.846,.033,.026,0x503936)
 gate.box(-.326,1.08,.085,.136,.041,.046,0x423534)
 lod(4)
 // Pilares de ladrillo sobre la base blanca de la celosía.
 for(let i=0;i<5;i++){
  const f=local(-16.64+3.606*i,-4.36,0)
  f.box(0,1.185,0,.347,2.775,.352,0xb17a52)
  f.plane(0,1.185,.178,.349,2.775,0xdf9366,'lightBrick',1.65)
  f.box(0,2.583,0,.406,.077,.395,0xd3ba9a)
 }
 const structure=absolute(-8.31,-8.9)
 for(const u of [-4.13,-2.065,0,2.355,4.71]){
  const h=u===-2.065?28.88:u===2.355?29.24:28.1
  structure.box(u,(h+24)/2,0,.22,h-24,.244,0xb3a38f)
 }
 structure.box(.29,27.002,.058,9.047,.189,.132,0xb6a084)
 structure.box(2.42,28.92,-1.7,.382,1.17,.54,0x8b6553)
 structure.box(2.42,29.52,-1.7,.47,.084,.625,0xb8927a)
}

function terraza(){
 lod(0)
 const bright=0xd63438,dark=0x992d2b
 const table=local(...cafe)
 table.box(0,.732,0,.765,.056,.637,iron)
 table.box(0,.765,0,.753,.014,.625,0xa6907c)
 for(const s of [-1,1])for(const k of [-1,1])table.rod(s*.313,-.02,k*.253,s*.313,.714,k*.253,.022,iron,5)
 for(const [u,v,a] of chairs){
  const {box,rod}=local(u,v,.102,a)
  box(0,.435,0,.439,.054,.409,dark)
  box(0,.463,0,.421,.028,.393,bright)
  for(const s of [-1,1]){
   for(const d of [-1,1])rod(s*.207,-.028,d*.199,s*.176,.432,d*.146,.018,silver,5)
   rod(s*.195,.448,-.164,s*.195,.819,-.233,.022,dark,5)
   rod(s*.195,.58,-.159,s*.208,.576,.17,.018,bright,5)
   rod(s*.208,.576,.17,s*.202,.451,.19,.018,bright,5)
  }
  for(const j of [0,1,2])box(0,.599+.086*j,-.193-.016*j,.411,.079,.041,bright)
 }
 const r=prng(73)
 for(const u of pots){
  const f=local(u,-3.89),clay=u===pots[2]?0xbb6d48:0x684d39
  f.rod(0,-.015,0,0,.286,0,.146,clay,10,.205)
  f.rod(0,.282,0,0,.336,0,.224,tint(clay,1.24),10)
  f.rod(0,.336,0,0,.34,0,.191,0x352c24,10)
  const h=clay===0xbb6d48?.328:.15
  blob(...f.pt(0,.343+h,0),.233,h,.212,0x42642e,1,.26,r)
 }
 const can=local(...bin)
 can.rod(0,-.022,0,0,.778,0,.158,iron,10,.197)
 can.rod(0,.774,0,0,.824,0,.201,steel,10)
 can.rod(0,.821,0,0,.831,0,.174,0x1c2221,10)
 for(const u of benches){
  const {box,rod}=local(u,-3.84)
  for(const s of [-1,1]){
   for(const d of [-1,1])rod(s*.661,-.031,d*.187,s*.661,.42,d*.136,.027,iron)
   rod(s*.661,.38,-.146,s*.661,.94,-.253,.025,iron)
   box(s*.661,.383,0,.064,.057,.513,iron)
   box(s*.661,.622,0,.048,.052,.42,iron)
   box(s*.661,.513,.18,.043,.218,.048,iron)
  }
  for(let j=0;j<4;j++){
   box(0,.432,j*.118-.178,1.746,.053,.098,0x32403d)
   box(0,.556+.104*j,-.161-.019*j,1.746,.074,.042,0x32403d)
  }
 }
}

function mobiliario(){
 const pole=local(...lamp)
 pole.rod(0,-.12,0,0,6.21,0,.092,0x564537,8,.068)
 pole.rod(0,5.63,0,.08,5.97,.886,.025,steel)
 pole.box(.08,5.996,.98,.212,.102,.456,silver)
 pole.box(.08,5.939,.989,.186,.035,.36,0xffefd2)
 const f=local(...sign)
 f.rod(0,-.144,0,0,2.514,0,.036,silver)
 f.rod(0,2.241,0,0,2.241,.077,.31,0xc52724,28)
 f.rod(0,2.241,.077,0,2.241,.085,.252,0x2257a8,28)
 f.rod(-.195,2.425,.092,.195,2.057,.092,.04,0xc52724,5)
 f.box(0,1.761,.046,.528,.251,.051,0xefe7d5)
 for(let i=0;i<3;i++)f.plane(0,1.804-i*.052,.074,i===2?.22:.377,.018,iron)
 const c=local(...charger,.025)
 c.box(0,.909,0,.838,1.828,.486,iron)
 c.box(0,1.83,0,.892,.066,.552,0x202428)
 c.box(0,.044,0,1.006,.139,.649,0x888678)
 for(const s of [-1,1]){
  c.box(.259*s,.934,.017,.333,1.719,.493,0xc82e32)
  c.box(.256*s,1.271,.272,.155,.31,.038,0x212729)
  c.box(.253*s,1.546,.27,.112,.096,.018,0xc4d2ce)
  c.rod(s*.8,-.091,.17,s*.8,.833,.17,.069,iron)
  c.rod(s*.8,.653,.17,s*.8,.725,.17,.071,silver)
  lod(1)
  c.rod(.253*s,1.314,.289,.294*s,1.143,.371,.038,iron)
  const hook=t=>[s*(.298+.169*t),1.147+.199*t-1.144*Math.sin(t*Math.PI),.371-.224*t]
  for(let i=0;i<14;i++)c.rod(...hook(i/14),...hook((i+1)/14),.023,0x181b1c,5)
  c.rod(...hook(1),s*.409,1.394,.147,.033,iron)
  lod(0)
 }
}

export function busStop(){
 const [x,z,dx,dz]=stop,y=meshHeight(x,z)
 const {box,rod,plane}=frame(x,y,z,dx,dz)
 anexo()
 terraza()
 chunk(x,z,4)
 for(const [x,z,r] of stopPosts)solid(x,z,r)
 for(const [x,z,X,Z,r] of stopWalls)barrier([x,z],[X,Z],r)
 addTex('shelterPane',32,32,(g,w,h)=>{
  g.fillStyle='#b9ccce';g.fillRect(0,0,w,h)
  g.fillStyle='#f6fbf9';g.fillRect(0,16,w,1)
 })
 Object.assign(materials.shelterPane,{transparent:true,opacity:.35,depthWrite:false})
 addTex('robledoStop',512,216,(g,w,h)=>{
  g.fillStyle='#f8faf6';g.fillRect(0,0,w,h)
  g.fillStyle='#234776';g.fillRect(0,0,25,h);g.fillRect(w-25,0,25,h)
  g.textAlign='center';g.font='bold 41px serif'
  g.fillText('Castilla-La Mancha',w/2,115,443)
  g.fillRect(0,151,w,h-151)
  g.fillStyle='#ffffff';g.font='bold 34px sans-serif'
  g.fillText('ROBLEDO',w/2,196)
  g.fillStyle='#234776';g.fillRect(w/2-18,17,36,43)
  for(let x=-1;x<=1;x++)g.fillRect(w/2-4+x*14,11,8,7)
 })
 box(0,.014,0,4.35,.17,2.09,0xb4afa0)
 box(0,1.24,-.779,3.98,2.29,.072,0xe6e5de)
 for(const s of [-1,1]){
  for(const v of [-.77,.79])box(s*1.96,1.238,v,.082,2.48,.082,steel)
  for(const h of [.188,1.08,2.35])box(s*1.96,h,0,.068,.064,1.59,steel)
  const [a,b]=stopPoint(1.96*s,0)
  const {plane:side}=frame(a,y,b,-dz,dx)
  side(0,1.276,0,1.5,2.14,0xffffff,'shelterPane')
  box(s*.87,.306,-.34,.069,.421,.343,steel)
 }
 box(0,.495,-.34,2.35,.085,.455,silver)
 box(0,.87,-.673,2.35,.26,.081,silver)
 plane(1.47,1.47,-.733,.47,.74,0xe8edeb)
 for(let i=0;i<9;i++)box(1.47,1.721-i*.053,-.722,.361,.013,.008,steel)
 face(stopRoof(y),silver)
 for(const v of [-.95,1.07])box(0,2.42+.062*v,v,4.33,.143,.093,steel)
 box(-1.07,2.85,.97,1.765,.721,.118,0x294863)
 plane(-1.07,2.85,1.035,1.71,.686,0xffffff,'robledoStop')
 lod(0)
 mobiliario()
 const [X,Z]=stopPosts[3],p=frame(X,meshHeight(X,Z),Z,dx,dz)
 for(const s of [-1,1])p.rod(s*.214,-.18,0,s*.119,7.58,0,.041,steel,4)
 for(let i=0;i<17;i++){
  const r=.21-.0054*i
  p.rod(-r,.15+i*.43,0,r,.15+i*.43,0,.027,steel,4)
 }
 overhead(...stopPoint(...lamp),X,Z,5.794)
 lod(0)
}
