import {face,frame,chunk,lod,tint} from './geometry.js'
import {ground,meshHeight,prng,rand} from './world.js'
import {baseboard,reveal,skipFinish,tileLip} from './exteriors.js'

const iron=0x302a29,stone=0xe7c899,ochre=0xc58a63,white=0xf9f6ec
function floor(f,u,d=.2){
 const [x,y,z]=f.pt(u,0,d)
 return ground(x,z)-y+.114
}

export function grille({box,plane},x,y,w,h,z){
 for(const v of [.036,h-.033])box(x,y+v,z,w+.048,.033,.036,iron)
 for(const s of [-1,1])box(x+s*w/2,y+h/2,z,.028,h,.037,iron)
 lod(1)
 const n=Math.ceil(w/.129)
 for(let i=1;i<n;i++){
  const u=x+w*(i/n-.5)
  plane(u,y+h/2,z+.006,.021,h,iron)
  plane(u,y+h*.32,z+.008,.042,.093,iron)
 }
 for(const v of [.16,h-.16])plane(x,y+v,z+.013,w,.017,iron)
 lod(0)
}

export function aperture(f,x,y,w,h,{trim,door,balcony,barred,shutter=0x805a44}={}){
 const {plane,box}=f,z=.116
 if(trim){
  for(const s of [-1,1])plane(x+s*(w+.15)/2,y+h/2,z,.15,h,trim,trim===stone?'rock':'plaster',1.81)
  for(const v of [y+h+.067,y-.052])plane(x,v,z,w+.31,.134,trim,trim===stone?'rock':'plaster',1.81)
 }
 reveal(f,x,y,w,h,z,.089,trim||white)
 if(door){
  plane(x,y+h/2,.055,w-.02,h-.03,0x85482a,'wood',1.96)
  box(x,y-.07,.164,w+.25,.14,.369,0xb07452)
  f.rod(x+w*.33,y+1,.056,x+w*.33,y+1,.147,.033,0xc0ad6c)
 }else{
  plane(x,y+h/2,.055,w-.012,h-.016,shutter,'shutter',1.42)
  box(x,y-.035,.095,w+.15,.064,.211,white)
  if(barred)grille(f,x,y,w,h,.159)
  if(balcony){
   box(x,y-.09,.213,w+.385,.157,.56,trim||0xead8b8)
   grille(f,x,y,w+.307,.953,.484)
   for(const s of [-1,1])box(x+s*(w+.307)/2,y+.92,.245,.031,.042,.49,iron)
  }
 }
}

export function drain(f,u,H){
 const c=0x705038
 f.rod(u,floor(f,u)-.163,.09,u,H-.349,.09,.056,c)
 f.rod(u,H-.349,.09,u,H-.136,.24,.055,c)
}
export function light({box,rod},x,y){
 box(x,y,.066,.192,.29,.118,iron)
 rod(x,y,.12,x,y+.31,.81,.029,0x7d7e78)
 rod(x,y+.31,.81,x,y+.323,1.173,.029,0x7d7e78)
 box(x,y+.319,1.295,.211,.098,.452,0x6a6b63)
 box(x,y+.247,1.295,.188,.052,.408,0xe9e2c4)
}

// Antes de la travesía, una medianera blanca con una sola reja en Mayor.
function cornerWhite(j,f,L,H){
 if(j===3){
  aperture(f,.379,floor(f,.379)+.738,1.081,1.533,{barred:true,shutter:0x9a8b7b})
  aperture(f,-.785,H-1.947,1.087,1.193)
  drain(f,L-.101,H)
  f.rod(-L,1.091,.055,.89,H-.209,.055,.013,0x72594d,4)
 }else{
  for(const x of [-L+3.45,-1.21,4.27]){
   aperture(f,x,floor(f,x)+.723,1.15,1.24,{barred:true})
   aperture(f,x,H-1.942,1.08,1.264)
  }
  aperture(f,L-1.46,floor(f,L-1.46),1.188,2.184,{door:true})
 }
}

function stoneHouse(j,f,L,H){
 if(j===0){
  aperture(f,L-3.74,H-2.017,1.03,1.109,{trim:stone,barred:true})
  return
 }
 if(j===2){
  // El portal queda en el lateral que se descubre al entrar al vado.
  const w=-L+1.246,d=-L+3.09
  aperture(f,w,floor(f,w)+.38,.938,1.475,{trim:stone,barred:true})
  aperture(f,w,H-1.855,.87,1.04,{trim:stone,barred:true})
  aperture(f,d,floor(f,d)-.025,.905,2.152,{door:true})
  f.box(d+.69,floor(f,d)+1.2,.099,.302,.467,.156,0xcac1ab)
  f.box(d+.69,floor(f,d)+1.271,.184,.174,.129,.027,0x645d4e)
  drain(f,d-.697,H)
  return
 }
 const xs=[-4.718,-1.377,2.74,5.206]
 for(const [k,x] of xs.entries()){
  const y=floor(f,x)+.734
  aperture(f,x,y,1.262,Math.min(1.452,H-2.878-y),{barred:true,trim:stone})
  const balcony=k===0||k===2
  aperture(f,x,H-(balcony?2.425:1.858),balcony?1.23:.929,balcony?1.786:1.053,
   {trim:stone,balcony,barred:!balcony})
  if(k<2){
   lod(1)
   f.box(x,y+.111,.22,.746,.159,.217,0xa86442)
   for(let n=0;n<6;n++)f.box(x-.315+n*.127,y+.227,.212,.118,.145,.116,n%2?0x527035:0x67854c)
   lod(0)
  }
 }
 light(f,-3.824,H-1.561)
 drain(f,.986,H)
 f.rod(-L,H-2.91,.068,L,H-2.852,.068,.018,iron,5)
 f.box(-3.248,1.74,.083,.162,.232,.111,0xc6bcac)
}

// Ochava con cochera gris y dos filas de persianas ocres, al otro lado de Correos.
function chamfer(j,f,L,H){
 if(j===1){
  const y=floor(f,0)-.052
  reveal(f,0,y,2.451,2.421,.113)
  f.plane(0,y+1.201,.051,2.429,2.396,0xb8bbba,'sheetMetal',1.25)
  f.box(0,y+1.013,.089,.148,.037,.081,iron)
  drain(f,L-.046,H)
 }else{
  for(const x of j===3?[-1.78,1.44,4.656]:[0]){
   aperture(f,x,floor(f,x)+.498,1.387,.974,{trim:ochre,barred:true,shutter:0xc4915f})
  }
 }
 if(j===0)light(f,L-.473,4.629)
 for(let level=0;level<2;level++){
  const y=H-1.926-level*2.613
  for(const x of j===3?[-1.78,1.44,4.656]:[0]){
   aperture(f,x,y,1.402,1.266,{trim:ochre,shutter:0xf0af6c})
  }
  if(j!==3)continue
  const x=-L+1.625
  reveal(f,x,y-.54,2.703,1.948,.152)
  f.plane(x,y+.437,.076,2.673,1.916,0x7e5439,'shutter',1.672)
  f.box(x,y-.534,.102,2.91,.199,.32,white)
  f.box(x,y+.21,.174,2.73,.091,.115,white)
  for(let k=-8;k<=8;k++)f.box(x+k*.155,y-.127,.169,.049,.671,.061,white)
 }
}

// Semillas consumidas por las antiguas fachadas para conservar las demás casas.
const draws={
 200:{0:[35,31],1:[17,12],2:[14,20],3:[48,58]},
 210:{3:[25,39],4:[77,89]},212:{0:[29,35],1:[57,59],2:[36,33]},248:{7:[12,86]}
}
export function correosFront(i,j,f,L,H,a,b,tile){
 const n=draws[i]?.[j]
 if(!n)return false
 for(let k=0;k<n[0];k++)rand()
 skipFinish(n[1])
 f.box(0,H-.091,.073,L*2,.146,.204,i===200?ochre:white,true)
 f.box(0,H-.034,.124,L*2,.063,.272,tint(tile,.66),true)
 lod(1)
 tileLip(f,L*2,H,tile,false,prng(i*29+j))
 lod(0)
 if(i===210){
  baseboard(f,L,a,b,.795,0xa19e96,'old')
  cornerWhite(j,f,L,H)
 }else if(i===212){
  baseboard(f,L,a,b,.925,stone,'rock')
  stoneHouse(j,f,L,H)
 }else if(i===200){
  baseboard(f,L,a,b,.674,0xd39878,'plaster')
  chamfer(j,f,L,H)
 }else{
  baseboard(f,L,a,b,1.089,0xd4b389,'stone')
  for(const x of [-6.244,-.729,4.83]){
   aperture(f,x,floor(f,x)+.238,.833,.982,{barred:true})
   aperture(f,x,H-1.542,.769,.992,{shutter:0xbb976a})
  }
  drain(f,L-.14,H)
  light(f,-L+.418,H-.914)
 }
 return true
}

// La coronación del muro sigue la calzada alta aunque el patio quede a
// otra cota. Las dos secciones comparten el poste en el cambio de rasante.
function barandilla(f,len,terminal){
 const {pt,rod,box}=f,L=len/2,n=Math.round(len/1.82),step=len/n
 const top=u=>{
  const [x,,z]=pt(u,0,-.728)
  return ground(x,z)+.081
 }
 const a=top(-L),b=top(L),h=u=>a+(b-a)*(u+L)/len
 for(const d of [-.135,.135]){
  const p=(u,v)=>pt(u,h(u)+v,d)
  face([p(-L,-1),p(L,-1),p(L,-.04),p(-L,-.04)],0xd3b38b,'rock',
   [0,0,len/2.084,0,len/2.084,.461,0,.461])
 }
 const cap=(u,v)=>pt(u,h(u),v)
 face([cap(-L,.15),cap(L,.15),cap(L,-.15),cap(-L,-.15)],0xd9cdb5)
 for(const d of [-.15,.15]){
  face([pt(-L,a-.05,d),pt(L,b-.05,d),cap(L,d),cap(-L,d)],0xc2b59b)
 }
 if(terminal){
  box(L,b-.21,0,.138,.419,.297,0xc2b59b)
  box(L,b+.448,0,.052,.927,.052,iron)
 }
 for(let i=0;i<n;i++){
  const u=-L+step*i,v=u+step
  box(u,h(u)+.448,0,.052,.927,.052,iron)
  box(u,h(u)+.913,0,.081,.041,.081,iron)
  for(const height of [.072,.861])rod(u,h(u)+height,0,v,h(v)+height,0,.024,iron,6)
  lod(0)
  const bars=Math.round(step/.126)
  for(let k=1;k<bars;k++){
   const x=u+step*k/bars
   box(x,h(x)+.466,0,.018,.792,.018,iron)
   if(k%2===0)box(x,h(x)+.327,0,.032,.066,.032,iron)
  }
  lod(4)
 }
}

function cochera(f,base){
 const {box,plane}=f,x=.173,y=base(x)-.024
 box(x,y+1.25,.126,3.966,2.53,.056,0x534c42)
 for(const s of [-1,1]){
  plane(x+s*.966,y+1.225,.158,1.911,2.447,0xb7c5c5,'sheetMetal',2.94)
  box(x+s*1.942,y+1.228,.166,.043,2.46,.061,0x839294)
  for(const h of [.391,1.987])box(x+s*1.875,y+h,.201,.137,.047,.041,iron)
 }
 // Puerta peatonal encastrada en la hoja derecha de chapa.
 const door=x+.814
 box(door,y+1.035,.172,1.153,2.075,.022,0x738183)
 plane(door,y+1.03,.185,1.068,2.012,0xc1cecc,'sheetMetal',2.94)
 box(door,y+2.071,.193,1.205,.045,.086,0xd4dedb)
 box(door-.401,y+.978,.212,.149,.032,.077,iron)
 box(x-.094,y+1,.194,.117,.038,.073,iron)
 box(-2.127,y+1.377,.13,.286,.503,.075,0xb4aea4)
 box(-2.127,y+1.419,.172,.137,.118,.026,0x685f52)
}

export function correosFence(q,f,len,base){
 // El patio de Mayor 27 lleva tapia encalada y un pequeño ventanuco.
 // La cochera al final de la calleja cierra la parcela junto a la fuente.
 const k=q.correos,L=len/2,t=base(0)+q.height
 if(k==='barandilla'||k==='barandillaBaja')return barandilla(f,len,k==='barandillaBaja')
 const {pt,box,rod}=f
 const n=Math.ceil(len/.63)
 for(let j=0;j<n;j++){
  const u=len*(j/n-.5),v=len*((j+1)/n-.5)
  const A=base(u)-.174,B=base(v)-.174
  for(const d of [-.105,.105]){
   face([pt(u,A,d),pt(v,B,d),pt(v,t,d),pt(u,t,d)],white,'plaster',[u/3,0,v/3,0,v/3,(t-B)/3,u/3,(t-A)/3])
  }
 }
 for(const u of [-L,L]){
  const y=base(u)-.162
  box(u,(t+y)/2,0,.03,t-y,.21,white)
 }
 box(0,t-.039,0,len,.088,.241,white)
 lod(0)
 if(k==='cochera'){
  cochera(f,base)
 }else{
  const side=frame(...pt(0,0,.105),...axis(f))
  baseboard(side,L,base(-L),base(L),.891,stone,'rock')
  if(k==='ventanuco')aperture(side,1.045,base(1.045)+1.085,.652,.713,{trim:stone,barred:true})
  if(k==='portal'){
   aperture(side,.24,base(.24)+.148,1.175,2.324,{trim:stone,door:true})
   box(-.912,base(-.912)+1.386,.145,.326,.043,.09,iron)
   box(.24,t-.38,.271,1.927,.082,.566,white)
   for(let m=-5;m<=5;m++)rod(.24+m*.171,t-.259,.088,.24+m*.171,t-.303,.554,.082,0xc06a48,6)
  }
 }
 lod(1)
 const count=Math.ceil(len/.183)
 for(let i=0;i<count;i++){
  const u=len*((i+.5)/count-.5)
  rod(u,t,-.153,u,t,.173,len/count*.5,k==='cochera'?white:i%2?0xc77749:0xb76841,8)
 }
 lod(4)
}

function axis({pt}){
 const [x,,z]=pt(0,0,0),[a,,b]=pt(1,0,0)
 return [a-x,b-z]
}

export function correosStreet(){
 // Juntas de la solera de hormigón. La superficie es la del terreno para
 // que no se solape con el asfalto al subir la rampa de la fuente.
 chunk(93,-841)
 const p=(x,z)=>[x,meshHeight(x,z)-.014,z]
 for(const [a,b,x,z] of [[90.8,-845,96.914,-845],[89.149,-842.5,96.29,-842.5],
   [89.12,-840,95.67,-840],[93,-847.25,93,-836.16]]){
  const n=Math.ceil(Math.hypot(x-a,z-b)/.124),dx=a===x?.013:0,dz=b===z?.013:0
  const edge=(i,k)=>p(a+(x-a)*i/n+dx*k,b+(z-b)*i/n+dz*k)
  for(let i=0;i<n;i++)face([edge(i,0),edge(i,1),edge(i+1,1),edge(i+1,0)],0x756754)
 }
 const drain=frame(96.16,meshHeight(96.16,-843),-843,-.242,.97)
 drain.box(0,-.02,0,.473,.029,.264,iron)
 for(let i=-5;i<=5;i++)drain.box(i*.042,.003,0,.017,.016,.257,0x645d50)
 const pole=frame(94.932,ground(94.932,-836.4),-836.4)
 pole.rod(0,-.116,0,0,6.248,0,.073,0x984d37,8,.047)
 pole.rod(0,.019,0,0,.452,0,.106,0x514139,7)
 // Papelera azul en el extremo de la acera, detrás del contenedor.
 chunk(65,-861)
 const {rod,box}=frame(64.6,ground(64.6,-860.86),-860.86,-.667,-.745)
 rod(0,.014,0,0,1.139,0,.038,0x414446)
 rod(0,.451,.15,0,.99,.15,.142,0x216d9d,9,.205)
 box(0,.996,.154,.426,.086,.37,0x245d85)
 box(0,1.016,.345,.208,.053,.041,0x232e36)
}
