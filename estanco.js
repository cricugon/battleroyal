import {addTex,face,grain,lod,materials,tint} from './geometry.js'
import {baseboard,reveal,skipFinish,tileLip,wallSkin} from './exteriors.js'
import {ground,meshHeight,prng,rand} from './world.js'
import {estancoOffset,estancoFloor,entranceHalf,entranceTop} from './shared/estanco.js'

const iron=0x2a2523,stone=0xe6c79c,edge=0xf3dcba,pipe=0x50342b
const white=0xffffff

function textures(){
 if(materials.rotulosMayor)return
 // Un solo atlas para la banderola (izquierda), la placa de Caracol y el número.
 addTex('rotulosMayor',512,512,g=>{
  const red=g.createLinearGradient(0,0,350,490)
  red.addColorStop(0,'#921739');red.addColorStop(1,'#651032')
  g.fillStyle=red;g.fillRect(0,0,512,512)
  g.fillStyle='#ffb229'
  g.beginPath()
  g.moveTo(49,92);g.lineTo(182,92)
  g.bezierCurveTo(246,92,286,125,296,167)
  g.lineTo(139,167);g.lineTo(139,210);g.lineTo(187,210)
  g.lineTo(187,348);g.bezierCurveTo(103,348,49,287,49,205)
  g.closePath();g.fill()
  g.fillRect(244,210,58,138)
  g.textAlign='center';g.fillStyle='#ffcb53'
  g.font='900 65px Arial, sans-serif';g.fillText('TABACOS',176,437,310)
  g.fillStyle='#1b2b59';g.fillRect(359,5,153,95)
  g.fillStyle='#fff9eb';g.font='bold 22px Georgia, serif'
  g.fillText('CALLE',435,42);g.font='bold 26px Georgia, serif';g.fillText('CARACOL',435,77,133)
  g.fillRect(360,120,152,152)
  g.strokeStyle='#364976';g.lineWidth=5
  g.strokeRect(370,130,132,132);g.beginPath();g.arc(436,196,57,0,Math.PI*2);g.stroke()
  g.fillStyle='#253764';g.font='bold 96px Georgia, serif';g.fillText('9',436,226)
 })
 // La cara de subida está en sombra casi todo el día.
 materials.rotulosMayor.emissiveMap=materials.rotulosMayor.map
 materials.rotulosMayor.emissive.setScalar(.155)
 addTex('calizaMayor',384,384,(g,w,h)=>{
  const random=prng(316)
  grain(g,w,h,34,236)
  for(let i=0;i<8500;i++){
   const x=random()*w,y=random()*h,s=.45+random()**5*3.1
   g.fillStyle=i%4?'#6a432648':'#462e2094';g.fillRect(x,y,s,s*.8)
   g.fillStyle='#fff9';g.fillRect(x,y+s*.8,s,.7)
  }
 })
 // Volutas de la forja caladas entre los montantes. El mismo paño en
 // horizontal en los balcones y en vertical en los laterales de la reja.
 addTex('forjaMayor',512,256,g=>{
  g.strokeStyle='#292528';g.lineWidth=5
  for(let i=0;i<4;i++){
   for(const a of [-1,1])for(const b of [-1,1]){
    g.save();g.translate(64+i*128,128);g.scale(a,b)
    g.beginPath();g.moveTo(0,0)
    g.bezierCurveTo(1,33,56,52,54,83);g.bezierCurveTo(52,119,8,105,19,83)
    g.bezierCurveTo(26,69,41,81,35,89);g.stroke();g.restore()
   }
  }
  g.fillStyle='#343034'
  for(let i=0;i<4;i++)g.fillRect(i*128+60,0,8,256)
 })
 materials.forjaMayor.alphaTest=.31
}

function plaque({pt},x,y,z,w,h,[l,t,r,b]){
 face([pt(x-w/2,y-h/2,z),pt(x+w/2,y-h/2,z),pt(x+w/2,y+h/2,z),pt(x-w/2,y+h/2,z)],white,
  'rotulosMayor',[l,b,r,b,r,t,l,t].map((v,i)=>i%2?1-v/512:v/512))
}

function sign({pt,box},x,y){
 // Caras opuestas con su propio sentido de lectura, desde Caracol y desde arriba.
 const inside=.792,outside=1.526,h=.532,c=(inside+outside)/2
 for(const v of [-.34,.34])box(x,y+v,.679,.069,.056,.285,0x681b28)
 box(x,y,c,.153,h*2+.024,outside-inside+.019,0x58162a)
 box(x,y-h-.015,c,.112,.015,.618,0xf4ddac)
 for(const dir of [-1,1]){
  const u=x+dir*.079,l=dir<0?inside:outside,r=dir<0?outside:inside
  face([pt(u,y-h,l),pt(u,y-h,r),pt(u,y+h,r),pt(u,y+h,l)],white,'rotulosMayor',
   [.004,.01,.68,.01,.68,.99,.004,.99])
 }
}

function floor({pt},x){
 const [X,y,Z]=pt(x,0,.17)
 return ground(X,Z)-y+.114
}

function moulding(f,x,y,w,h,depth=.154){
 f.box(x,y,depth*.5,w,h,depth,stone,true)
 f.plane(x,y,depth+.003,w,h,stone,'calizaMayor',1.22)
}

function surround(f,x,y,w,h,door=false,open=false){
 const size=door?.181:.122
 if(!open)reveal(f,x,y,w,h,.144,size,edge)
 for(const s of [-1,1]){
  const u=x+s*(w+size)/2
  moulding(f,u,y+h/2,size,h)
  f.box(u-s*size*.43,y+h/2,.161,.032,h,.046,edge)
 }
 moulding(f,x,y+h+size*.5,w+2*size,size)
 f.box(x,y+h+.021,.168,w+.092,.044,.058,edge)
 f.box(x,y+h+size,.121,w+size*2+.079,.052,.252,edge)
 if(door){
  f.box(x,y+h+size+.049,.156,w+size*2+.153,.054,.303,stone)
  f.box(x,y+h+size+.09,.162,w+size*2+.224,.034,.331,edge)
 }else{
  f.box(x,y-.04,.121,w+.38,.08,.259,stone)
  f.box(x,y-.015,.172,w+.42,.033,.233,edge)
  lod(1)
  for(const s of [-1,1])for(let i=0;i<3;i++){
   const u=x+s*(.063+i*.078)
   f.rod(u,y+h+.073,.155,u,y+h+.073,.209,.061-i*.009,edge,8,.021)
  }
  lod(0)
 }
}

function portal(f,x,w,h){
 const y=floor(f,x)+.121
 surround(f,x,y,w,h,true)
 const left=x-w/2+.019,right=x+w/2-.019,pt=f.pt
 // Una sola hoja de lamas de arriba abajo, sin juntas horizontales.
 face([pt(left,y,.052),pt(right,y,.052),pt(right,y+h,.052),pt(left,y+h,.052)],
  0x694536,'sheetMetal',[0,.015,w/.825,.015,w/.825,.99,0,.99])
 f.box(x,y+h/2,.074,.022,h,.024,0x3e241e)
 f.box(x,y-.094,.173,w+.345,.187,.369,0xceb492)
 f.box(x,y-.022,.21,w+.398,.045,.36,edge)
 lod(1)
 f.box(x+.079,y+.965,.083,.061,.161,.031,0x3b261e)
 f.rod(x+.08,y+1,.091,x+.08,y+1,.153,.028,0xbb996c,10,.038)
 lod(0)
}

function shutter(f,x,y,w,h,bars=true){
 surround(f,x,y,w,h)
 f.plane(x,y+h/2,.048,w-.04,h-.034,0x624841,'shutter',1.23)
 if(!bars)return
 const {box,pt}=f,z=.161
 for(const v of [y+.049,y+h-.049])box(x,v,z,w,.039,.037,iron)
 lod(1)
 const n=Math.ceil(w/.149)
 for(let i=0;i<=n;i++)box(x+(i/n-.5)*w,y+h/2,z,.019,h,.022,iron)
 for(const s of [-1,1]){
  const u=x+s*(w/2-.078),d=z+.015
  face([pt(u-.079,y,d),pt(u-.079,y+h,d),pt(u+.079,y+h,d),pt(u+.079,y,d)],
   white,'forjaMayor',[0,0,2,0,2,1,0,1])
 }
 lod(0)
}

function balcony(f,x,y,w,h){
 const {box,plane}=f,span=w+.31,z=.577
 shutter(f,x,y,w,h,false)
 box(x,y-.076,.24,span+.115,.129,.712,stone)
 box(x,y-.021,.253,span+.16,.047,.728,edge)
 for(const v of [.053,.9])box(x,y+v,z,span+.05,.041,.046,iron)
 plane(x,y+.478,z,span,.84,white,'forjaMayor')
 for(const s of [-1,1]){
  const u=x+s*span/2
  box(u,y+.45,z,.041,.91,.041,iron)
  box(u,y+.9,.289,.036,.041,z,iron)
  lod(1)
  for(let k=1;k<5;k++)box(u,y+.464,k*z/5,.019,.87,.022,iron)
  lod(0)
 }
 lod(1)
 for(let i=1;i<12;i++){
  const u=x+span*(i/12-.5)
  box(u,y+.464,z+.007,.018,.87,.021,iron)
  box(u,y+.434,z+.007,.033,.084,.033,iron)
 }
 lod(0)
}

function fittings(f,x){
 const {box,rod}=f,y=floor(f,x)
 // Buzón con tapa y ranura, cuadro doble, azulejo del número y cenicero de pie.
 const u=x-1.42
 box(u,y+1.36,.097,.325,.353,.197,0x282324)
 box(u,y+1.549,.105,.363,.042,.233,iron)
 box(u,y+1.454,.204,.188,.036,.023,0xd3b176)
 box(u,y+1.258,.204,.157,.052,.021,0x151518)
 rod(u,y+2.599,.015,u,y+2.599,.082,.143,stone,10,.096)
 plaque(f,x+1.42,y+2.242,.039,.194,.204,[364,124,508,268])
 box(x+1.43,y+1.32,.049,.491,.437,.112,0xe9e3cb)
 for(const s of [-1,1]){
  box(x+1.43+s*.118,y+1.321,.114,.216,.393,.029,0xd6cfb8)
  box(x+1.43+s*.118,y+1.403,.132,.146,.129,.021,0x6a6654)
 }
 const v=x+1.153
 rod(v,y-.027,.314,v,y+.458,.314,.087,0xa7a49b,10)
 for(const h of [.041,.42])rod(v,y+h,.314,v,y+h+.036,.314,.1,iron,10)
 rod(v,y+.456,.314,v,y+.491,.314,.087,0xd2c7af,10,.103)
 box(v,y+.331,.395,.099,.098,.021,iron)
}

function corner(f,x,s,y,H){
 const count=Math.ceil((H-y-.95)/.327),d=(H-y-.95)/count
 for(let i=0;i<count;i++){
  const w=i%2?.226:.372
  moulding(f,x+s*(w/2-.026),H-.16-d*(i+.5),w,d-.009,.081)
 }
}

function mayor(f,L,H){
 const x=estancoOffset,Y=H-2.85
 portal(f,-1.47,1.077,2.51)
 balcony(f,-3.22,H-3.097,1.32,2.25)
 shutter(f,.95,floor(f,.95)+.969,1.464,1.61)
 const threshold=estancoFloor-f.pt(0,0,0)[1]
 surround(f,x,threshold,entranceHalf*2,entranceTop,true,true)
 for(const s of [-1,1])f.box(x+s*(entranceHalf+.034),threshold+entranceTop/2,.016,.068,entranceTop,.31,stone)
 f.box(x,threshold+entranceTop+.03,.016,entranceHalf*2,.06,.31,edge)
 f.box(x,threshold-.025,.042,entranceHalf*2,.14,.42,stone)
 balcony(f,x,Y,1.539,2.168)
 sign(f,x-.213,Y+.528)
 corner(f,-L,1,floor(f,-L),H)
 corner(f,L,-1,floor(f,L),H)
 const drain=-.539
 f.rod(drain,floor(f,drain)-.091,.089,drain,H-.453,.089,.053,pipe,9)
 f.rod(drain,H-.453,.089,drain,H-.177,.277,.054,pipe,9)
 lod(1)
 for(const v of [1.01,2.93,4.87])f.box(drain,v,.084,.134,.042,.138,pipe)
 fittings(f,x)
 lod(0)
}

function caracol(f,L,H){
 corner(f,L,-1,floor(f,L),H)
 const u=L-1.22
 shutter(f,u,floor(f,u)+.913,.612,1.272)
 for(const x of [L-9.508,-L+4.4])shutter(f,x,floor(f,x)+.932,.845,1.24)
 for(const x of [L-6.652,-L+3.838])shutter(f,x,H-2.395,.658,.926,false)
 portal(f,L-10.896,1.088,2.245)
 plaque(f,L-.808,floor(f,u)+3.144,.032,.621,.339,[364,10,507,94])
}

// Marca de 20 en el carril de bajada. Sigue la rasante y se lee hacia Caracol.
function speedMark(){
 if(!materials.limiteMayor){
  addTex('limiteMayor',256,320,(g,w,h)=>{
   g.strokeStyle=g.fillStyle='#efece3';g.lineWidth=13
   g.beginPath();g.roundRect(11,11,w-22,h-22,53);g.stroke()
   g.save();g.scale(1,1.76)
   g.textAlign='center';g.font='bold 165px Arial, sans-serif';g.fillText('20',128,148,193);g.restore()
   const random=prng(45)
   for(let i=0;i<3200;i++)g.clearRect(random()*w,random()*h,random()*3,random()*4)
  })
  materials.limiteMayor.alphaTest=.45
 }
 const p=(u,v)=>{
  const across=(u-.5)*1.86,along=(v-.5)*2.87
  const x=108.97+.966*across-.261*along,z=-788.12-.261*across-.966*along
  return [x,meshHeight(x,z)+.014,z]
 }
 for(let i=0;i<6;i++){
  const a=i/6,b=(i+1)/6
  face([p(0,a),p(1,a),p(1,b),p(0,b)],0xe6e1d7,'limiteMayor',[0,a,1,a,1,b,0,b])
 }
}

// Quitar únicamente el vano de la tienda de los paños de yeso y del zócalo.
function sides(f,L,draw){
 for(const [a,b] of [[-L,estancoOffset-entranceHalf],[estancoOffset+entranceHalf,L]]){
  draw({pt:(x,y,z)=>f.pt(x+(a+b)/2,y,z)},(b-a)/2)
 }
}
export function estancoWall(f,L,H,a,b,paint,wall){
 sides(f,L,(part,width)=>wallSkin(part,a,b,H,width,paint,wall,true))
 const y=estancoFloor-f.pt(0,0,0)[1]+entranceTop
 f.plane(estancoOffset,(H+y)/2,-.004,2*entranceHalf,H-y,paint,'plaster',3.74)
}

export function estancoFront(j,f,L,H,a,b,tile){
 // Mantener las dos secuencias de las fachadas generadas tras la casa 316.
 const front=j===0
 for(let k=0;k<(front?10:8);k++)rand()
 skipFinish(front?57:90)
 textures()
 const plinth=(part,width)=>baseboard(part,width,a,b,.865,0xd9b991,'calizaMayor')
 if(front)sides(f,L,plinth)
 else plinth(f,L)
 // Doble moldura sobre el zócalo de piedra, ajustada a la pendiente.
 const n=Math.ceil(L/1.26)
 for(let i=0;i<n;i++){
  let u=L*(2*i/n-1),v=L*(2*(i+1)/n-1)
  if(front&&v>estancoOffset-entranceHalf&&u<estancoOffset+entranceHalf){
   if(u<estancoOffset-entranceHalf)v=estancoOffset-entranceHalf
   else if(v>estancoOffset+entranceHalf)u=estancoOffset+entranceHalf
   else continue
  }
  const rise=x=>{
   const [X,y,Z]=f.pt(x,0,0)
   return ground(X,Z)-y+.89
  }
  const A=rise(u),B=rise(v)
  f.rod(u,A,.021,v,B,.021,.027,stone,6)
  f.rod(u,A+.049,.025,v,B+.049,.025,.019,edge,5)
 }
 f.box(0,H-.096,.083,L*2,.158,.22,stone,true)
 f.box(0,H-.034,.113,L*2,.064,.266,tint(tile,.66),true)
 f.rod(-L,H-.177,.277,L,H-.177,.277,.084,pipe,8)
 lod(1)
 tileLip(f,L*2,H,tile,false,prng(316+j))
 lod(0)
 if(front){
  mayor(f,L,H)
  speedMark()
 }
 else caracol(f,L,H)
}
