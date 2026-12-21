// Salida al camino de tierra de la calle Cubillico. Posiciones aproximadas
// sobre la ortofoto PNOA (ETRS89, huso 30), alturas de postes estimadas.
import {houses,meshHeight,solid,barrier,prng} from './world.js'
import {chunk,lod,frame,face,tube,blob} from './geometry.js'
import eaves from './terrain/eaves.json'
import objects from './geo/cubillico.json'
import {cubillicoSegments} from './shared/enclosures.js'

const steel=0x747979,zinc=0x9ca19e,cement=0xb9b4a9
const sides=[-1,1]

function shed(i){
 const {pts,ctr,roof}=houses[i],{eave,peak}=eaves[i]
 const small=i===7,wall=small?0xffe6c6:0xdbbf94
 const rise=(peak-eave)/Math.max(...roof.flatMap(t=>t.map(p=>p[2])))
 chunk(...ctr,5)
 for(let j=0;j<4;j++){
  const [x,z]=pts[j],[X,Z]=pts[(j+1)%4]
  const L=Math.hypot(X-x,Z-z),dx=(X-x)/L,dz=(Z-z)/L
  const {plane,box,rod}=frame((x+X)/2,eave,(z+Z)/2,dx,dz)
  lod(5)
  plane(0,-2.14,0,L,4.28,wall,'cinder',1.72)
  box(0,-.035,0,L+.16,.095,.18,0x76736b)
  lod(0)
  if(small&&j===0){
   box(.66,-1.16,.024,.72,1.08,.068,0x73695d)
   plane(.66,-1.16,.061,.55,.91,0x242724)
   for(let a=-2;a<=2;a++)rod(.66+a*.095,-1.64,.073,.66+a*.095,-.71,.073,.013,steel,4)
   box(.66,-1.71,.08,.82,.077,.23,cement)
   rod(2.58,-3.1,.07,2.58,2.04,.07,.046,steel)
   for(const y of [-1.4,-.23,1.97])box(2.58,y,.055,.15,.062,.157,zinc)
  }
  if(j===2){
   plane(0,-2.2,.012,small?1.06:2.62,2.35,small?0x746e63:0x9d8a74,'sheetMetal')
   box(0,-.98,0,small?1.16:2.74,.092,.18,cement)
  }
 }
 lod(5)
 for(const tri of roof){
  face(tri.map(([x,z,a])=>[x,eave+rise*a,z]),small?0xb6b0a7:0x8d7560,'sheetMetal',
   tri.flatMap(([x,z])=>[(x*.94+z*.34)/2,(z*.94-x*.34)/2.8]))
 }
}

// Cuatro montantes continuos y cruces de San Andrés por tramo.
function lattice(f,h,r,R,n,width){
 const {rod}=f
 for(const i of sides)for(const j of sides)rod(i*r,0,j*r,i*R,h,j*R,width,steel,4)
 for(let k=0;k<n;k++){
  const a=r+(R-r)*k/n,b=r+(R-r)*(k+1)/n,y=h*k/n,Y=h*(k+1)/n
  for(const s of sides)for(const t of sides){
   rod(s*a,y,t*a,-s*b,Y,t*b,width*.52,zinc,3)
   rod(s*a,y,t*a,s*b,Y,-t*b,width*.52,zinc,3)
  }
 }
}

function antenna([x,z],tall){
 const h=tall?23:11,r=tall?.75:.34,b=tall?1.93:1.04
 const f=frame(x,meshHeight(x,z)+b,z,.954,.3)
 chunk(x,z,5)
 f.box(0,-b*.5-.17,0,r*2.83,b+.34,r*2.83,cement)
 lattice(f,h,r,tall?.46:.24,tall?14:11,tall?.054:.035)
 f.rod(0,h-.6,0,0,h+2.6,0,.066,zinc,6,.026)
 for(const s of sides){
  f.box(.38*s,h-.7,0,1.01,.087,.085,steel)
  f.box(.87*s,h-.48,0,.19,1.61,.39,0xe6e5db)
 }
 if(tall){
  f.rod(0,h-4,-.55,0,h-4,-.98,.14,zinc,8,.52)
  f.rod(0,h-4,-.98,0,h-4,-1.13,.53,0xe0ded5,12)
 }
 lod(0)
 for(const s of sides)f.rod(.17*s,0,0,.17*s,h,0,.023,steel,4)
 for(let y=.26;y<h;y+=.4)f.box(0,y,0,.4,.021,.037,zinc)
}

function pylon([x,z]){
 const f=frame(x,meshHeight(x,z),z,-.566,.824)
 chunk(x,z,4)
 f.box(0,.29,0,.66,1.12,.66,cement)
 lattice(f,8.48,.29,.12,10,.041)
 f.box(0,7.44,0,3.52,.118,.123,steel)
 for(const s of sides)f.rod(0,6.83,0,s*1.27,7.44,0,.038,steel,4)
 return [-1.56,0,1.56].map(u=>{
  const v=u===0?8.44:7.49
  f.rod(u,v,0,u,v+.27,0,.042,steel,5)
  for(let i=1;i<=3;i++)f.rod(u,v+.062*i,0,u,v+.062*i+.035,0,.078,0xc0caca,6)
  return f.pt(u,v+.27,0)
 })
}

function span(a,b){
 for(let i=0;i<3;i++){
  let prev=a[i]
  for(let j=1;j<=9;j++){
   const t=j/9,p=a[i].map((v,k)=>v+(b[i][k]-v)*t)
   p[1]-=1.84*t*(1-t)
   tube(prev,p,.011,.011,0x353936,3)
   prev=p
  }
 }
}

function enclosure([x,z,X,Z,r,h],gate){
 const L=Math.hypot(X-x,Z-z),n=gate?1:Math.ceil(L/2.95)
 const {box,rod,pt}=frame(x,0,z,(X-x)/L,(Z-z)/L)
 chunk((x+X)/2,(z+Z)/2,4)
 let y=meshHeight(x,z)
 for(let j=1;j<=n;j++){
  const u=L*(j-1)/n,v=L*j/n,[a,,b]=pt(v,0,0),Y=meshHeight(a,b)
  const bottom=gate?.13:.31
  box(u,y+h*.5,0,.061,h+.12,.061,zinc)
  if(gate){
   box(v,Y+h*.5,0,.061,h+.12,.061,zinc)
   rod(u,y+bottom,0,v,Y+bottom,0,.033,zinc,4)
   rod(u,y+h,0,v,Y+bottom,0,.027,zinc,4)
  }else{
   for(const t of sides)face([pt(u,y-.14,r*t),pt(v,Y-.14,r*t),pt(v,Y+bottom,r*t),pt(u,y+bottom,r*t)],
    0xd7c8b3,'rock',[u/2,0,v/2,0,v/2,.23,u/2,.23])
   face([pt(u,y+bottom,r),pt(v,Y+bottom,r),pt(v,Y+bottom,-r),pt(u,y+bottom,-r)],cement)
  }
  face([pt(u,y+bottom,0),pt(v,Y+bottom,0),pt(v,Y+h,0),pt(u,y+h,0)],0xffffff,'wireMesh',
   [0,0,(v-u)/1.52,0,(v-u)/1.52,1,0,1])
  rod(u,y+h,0,v,Y+h,0,.022,zinc,4)
  y=Y
 }
}

function reservoir(){
 // El depósito semienterrado y la caseta blanca forman una sola L en planta.
 chunk(259,-762,4)
 const {box,plane}=frame(254.39,51.9,-765.11,.979,-.204)
 box(4.1,.31,4.19,8.21,1.54,8.38,cement)
 box(4.1,1.08,4.19,7.67,.09,7.85,0x95836b)
 box(9.71,1.44,1.67,3.02,3.74,3.34,0xe6e3d7)
 box(9.71,3.33,1.67,3.33,.16,3.67,0xaaa79d)
 plane(9.61,1.11,-.012,1.04,2.24,0x737973,'sheetMetal')
 for(let j=0;j<4;j++)box(9.61,2.59+.097*j,-.012,.98,.054,.056,0x52534e)
}

function approach(){
 chunk(268,-787)
 const [x,z]=objects.walls[0],[X,Z]=objects.walls[4]
 // El acceso de hormigón se ensancha en el encuentro con el camino.
 function sample(i,j){
  const u=i/5,v=j/10
  const a=(x+(X-x)*u)*(1-v)+(267.12+5.71*u)*v
  const b=(z+(Z-z)*u)*(1-v)+(-789.11+3.77*u)*v
  return [a,meshHeight(a,b)+.016,b]
 }
 for(let j=0;j<10;j++)for(let i=0;i<5;i++){
  const p=[sample(i,j),sample(i,j+1),sample(i+1,j+1),sample(i+1,j)]
  face(p,0xcac9c2,'plaster',p.flatMap(([x,,z])=>[x*.3,z*.3]))
 }
 // Restos de la hilada de piedra en el margen, por debajo del tobillo.
 const r=prng(757),border=[[253.94,-804.21],[259.9,-797.92],[264.62,-791.89],[267.12,-789.11]]
 for(let i=1;i<border.length;i++){
  const [x,z]=border[i-1],[X,Z]=border[i],l=Math.hypot(X-x,Z-z)
  for(let d=.05;d<l;d+=.22+r()*.33){
   if(r()<.22)continue
   const a=x+(X-x)*d/l+r()*.3-.15,b=z+(Z-z)*d/l+r()*.3-.15
   blob(a,meshHeight(a,b)-.012,b,.14+r()*.18,.067+r()*.089,.14+r()*.14,r()<.5?0xc0ad8e:0xe6ddc9,0,.24,r)
  }
 }
}

function bin([x,z]){
 chunk(x,z)
 const {box,rod}=frame(x,meshHeight(x,z),z,.95,.312)
 box(0,.67,0,1.16,1.02,.91,0x657439)
 box(0,1.21,0,1.26,.092,.99,0x9aa985)
 for(const s of sides){
  box(.6*s,1.06,0,.086,.055,.72,0x555943)
  for(const t of sides)rod(.48*s,.095,.335*t,.56*s,.095,.335*t,.097,0x282620,7)
 }
}

function lastLamp([x,z]){
 // Poste de hormigón perforado al terminar el damero de la acera.
 const y=meshHeight(x,z)
 chunk(x,z,3)
 const {box,rod,pt}=frame(x,y,z,.85,.527)
 for(const s of sides)box(s*.119,3.65,0,.063,7.58,.2,cement)
 box(0,.29,0,.19,.88,.18,cement)
 for(let i=0;i<13;i++)box(0,.72+i*.55,0,.19,.08,.2,cement)
 rod(0,5.63,0,0,6.17,1.13,.034,zinc)
 box(0,6.2,1.36,.28,.092,.58,steel)
 box(0,6.145,1.38,.22,.036,.41,0xfff3cf)
 for(const [a,b,h] of [[239.34,-818.92,2.77],[262.805,-804.784,3.42]]){
  const to=[a,meshHeight(a,b)+h,b],from=pt(0,6.91,0)
  let prev=from
  for(let i=1;i<=9;i++){
   const k=i/9,q=from.map((v,j)=>v+(to[j]-v)*k)
   q[1]-=1.38*k*(1-k)
   tube(prev,q,.014,.014,0x353837,4)
   prev=q
  }
 }
}

export function cubillico(){
 const {circles,walls}=objects
 for(const [x,z,r] of circles)solid(x,z,r)
 for(const [x,z,X,Z,r,,vault] of cubillicoSegments(walls))barrier([x,z],[X,Z],r,vault)
 shed(7);shed(353)
 antenna(circles[0],true);antenna(circles[1],false)
 const [near,far,west]=circles.slice(2,5).map(pylon)
 span(near,far);span(near,west)
 bin(circles[5])
 lastLamp(circles[8])
 for(let i=0;i<5;i++)enclosure(walls[i],i===4)
 reservoir();approach()
}
