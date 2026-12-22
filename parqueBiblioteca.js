import {gate,garden,gardenY,along,roadside,table} from './libraryGround.js'
import {board,powerPoles,curvedLamps,stoneRuns} from './shared/biblioteca.js'
import {frame,face,tube,chunk,addTex,materials,grain,lod} from './geometry.js'
import {meshHeight,houses,barrier,solid,prng} from './world.js'
import {piedra} from './lorcaPiedra.js'
import eaves from './terrain/eaves.json'

const iron=0x232326,stone=0xfff6dd,cap=0xcab993
function wall(a,b,base,top,d){
 const {l,dx,dz}=along(a,b),{box,plane}=frame(a[0],base,a[1],dx,dz)
 const h=top-base
 box(l/2,h/2,0,l,h,d-.018,0xb49776)
 for(const s of [-1,1])plane(l/2,h/2,s*d/2,l,h,stone,'lorcaLajas',3.65)
 box(l/2,h-.014,0,l+.012,.066,d+.025,cap)
 barrier(a,b,d/2)
}

export function parkWalls(lamp){
 piedra()
 // La cara de la tapia que da a la mesa baja hasta el suelo del parque.
 const [,,start,end]=garden,side=along(start,end)
 const rear=frame(start[0],gardenY(...start),start[1],side.dx,side.dz)
 rear.plane(side.l/2,1.52,-.126,side.l,3.54,stone,'lorcaLajas',3.65)
 for(const [a,b,top] of stoneRuns(meshHeight)){
  const {l,dx,dz}=along(a,b),{pt,box}=frame(a[0],top,a[1],dx,dz)
  lod(4)
  wall(a,b,top-3,top,.36)
  const n=Math.ceil(l/.155)
  for(const h of [.075,.78])box(l/2,h,0,l,.032,.038,iron)
  for(const u of [0,l])box(u,.485,0,.052,.97,.055,iron)
  lod(0)
  for(let i=1;i<n;i++){
   const u=l*i/n
   box(u,.423,0,.018,.76,.019,iron)
   if(i%3===0)box(u,.47,0,.038,.057,.037,iron)
  }
  face([pt(0,.775,0),pt(l,.775,0),pt(l,.94,0),pt(0,.94,0)],0xffffff,'parkScroll',[0,0,n/2,0,n/2,1,0,1])
 }
 const {dx,dz}=along(...gate)
 for(const [i,[x,z]] of gate.entries()){
  const y=gardenY(x,z),{box,plane,pt}=frame(x,y,z,dx,dz)
  const side=s=>[x+dx*s,z+dz*s]
  wall(side(-.25),side(.25),y-.52,y+1.94,.5)
  const end=frame(x,y,z,-dz,dx)
  for(const s of [-1,1])end.plane(0,.69,s*.251,.5,2.44,stone,'lorcaLajas',3.65)
  box(0,1.951,0,.528,.069,.528,cap)
  const p=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,d])=>pt(u*.27,1.98,d*.27))
  for(let k=0;k<4;k++)face([p[k],p[(k+1)%4],pt(0,2.08,0)],0xd3c09d)
  lamp(x,z,y,2.21,true)
  if(i){
   box(0,1.01,.26,.165,.25,.034,0xe3dcc8)
   for(let j=0;j<4;j++)plane(0,1.082-j*.017,.281,.12,.006,iron)
   box(0,.961,.282,.052,.034,.016,0x67696a)
  }
 }
}

// Tablero de exterior sobre dos pies de hormigón. El listón superior
// remata la red de chapa perforada, orientada hacia el muro del colegio.
export function pingPong(){
 const {center:[x,z],dx,dz,width:w,length:l}=table
 chunk(x,z,4)
 const {box,pt,rod}=frame(x,gardenY(x,z),z,dx,dz)
 for(const s of [-1,1]){
  box(s*.85,.336,0,.159,.68,1.16,0xbeafa0)
  box(s*.85,.043,0,.31,.086,1.28,0xafa59b)
  box(s*.85,.642,0,.252,.073,1.348,0x384556)
  box(s*l/4,.7175,0,l/2-.006,.085,w,0x1862c0)
 }
 lod(0)
 const white=0xf4f5ef
 for(const s of [-1,1]){
  box(0,.762,s*(w/2-.013),l,.005,.024,white)
  box(s*(l/2-.013),.762,0,.024,.005,w,white)
  box(0,.814,s*(w/2+.033),.047,.212,.04,0x344c6b)
  box(0,.71,s*w/2,.132,.057,.025,0xd3d9d5)
 }
 box(0,.762,0,l,.005,.012,white)
 rod(0,.919,-.82,0,.919,.82,.012,white,6)
 const net=(y,d)=>pt(0,y,d)
 face([net(.769,-.8),net(.769,.8),net(.91,.8),net(.91,-.8)],0x47566d,'siteMesh',[0,0,4,0,4,.65,0,.65])
}

function caseta(){
 const {pts,ctr}=houses[28],{eave:h,base:y}=eaves[28]
 chunk(...ctr,5)
 // La ventana da a la carretera, la puerta se abre en el costado de los cubos.
 face(pts.map(([x,z])=>[x,h,z]),0xbdb7ab,'plaster',[0,0,2,0,2,2,0,2])
 for(let i=0;i<4;i++){
  const a=pts[i],b=pts[(i+1)%4],{dx,dz,l}=along(a,b)
  const {box,plane,rod}=frame((a[0]+b[0])/2,y,(a[1]+b[1])/2,dx,dz)
  const H=h-y
  plane(0,H/2-.33,0,l,H+.66,0xfffcfa,'plaster',2)
  box(0,-.077,.009,l+.022,1.30,.025,0x843738)
  box(0,H-.146,.026,l+.108,.29,.098,0xf5f2ee)
  box(0,H-.307,.022,l+.058,.035,.063,0xa9a6a2)
  lod(0)
  if(i===0){
   box(0,1.39,.025,2.16,1.075,.062,iron)
   plane(0,1.39,.058,2.06,1.012,0x6a797e)
   for(let j=0;j<13;j++)plane(0,1.864-j*.076,.063,2.06,.023,0x556065)
   box(0,1.39,.068,.064,1.011,.033,iron)
   box(0,.809,.073,2.23,.061,.16,0xe3d8c6)
   for(let j=-10;j<=10;j++)rod(j*.106,.79,.142,j*.106,1.996,.142,.014,iron,4)
   for(const v of [.884,1.866])box(0,v,.137,2.2,.049,.043,iron)
  }
  if(i===1){
   const u=.72
   box(u,1.04,.034,.972,2.16,.093,0x171b21)
   plane(u,1.05,.084,.866,2.04,0x323336,'sheetMetal',1.33)
   for(const v of [.42,1.72]){
    box(u,v,.096,.736,.356,.033,iron)
    for(let j=-4;j<=4;j++)plane(u,v+j*.032,.121,.68,.011,0x565956)
   }
   box(u-.324,1.01,.132,.135,.037,.092,0xb7af97)
   box(-.66,1.49,.065,.244,.326,.128,0x8e9798)
   plane(-.66,1.54,.133,.16,.091,iron)
   rod(-.66,1.53,.08,-.66,H-.26,.08,.019,0x5b5754)
  }
  lod(5)
 }
}

function notice(){
 if(!materials.parkBoard)addTex('parkBoard',512,320,(g,w,h)=>{
  const random=prng(1177)
  grain(g,w,h,34,214)
  for(const [x,y,wide,tall,label] of [[11,10,223,174,'ROBLEDO'],[19,192,226,113,'CULTURA'],[253,8,248,303,'AVISOS']]){
   g.fillStyle='#fffcf5';g.fillRect(x,y,wide,tall)
   g.fillStyle='#345368';g.font='bold 22px serif';g.fillText(label,x+14,y+29)
   for(let j=0;j<(tall-45)/9;j++){
    g.fillStyle='#6b7475';g.fillRect(x+14,y+42+j*9,(wide-33)*(.5+random()*.5),2)
   }
   g.fillStyle='#af774e';g.fillRect(x+wide-17,y+6,7,7)
  }
 })
 const [x,z]=board
 chunk(x,z)
 const {box,plane,pt,rod}=frame(x,meshHeight(x,z),z,roadside.dx,roadside.dz)
 const chestnut=0x784735
 for(const s of [-1,1]){
  const u=s*.89
  box(u,1.165,0,.105,2.645,.119,chestnut)
  box(u,.115,0,.137,.36,.15,0x898680)
  solid(...roadside.at(20.64+u,.42),.074)
  face([pt(-1.12,2.483,s*.43),pt(1.12,2.483,s*.43),pt(1.12,2.63,0),pt(-1.12,2.63,0)],0xa9583c,'tile',[0,0,1.6,0,1.6,.32,0,.32])
  box(0,2.451,s*.404,2.24,.081,.087,chestnut)
 }
 rod(-1.13,2.627,0,1.13,2.627,0,.052,0xbc6c48,7)
 box(0,1.827,0,1.81,1.222,.106,chestnut)
 plane(0,1.827,.059,1.6,1.028,0xffffff,'parkBoard')
}

function utilities(){
 const grey=0x878987
 for(const pole of [...powerPoles,...curvedLamps]){
  const [x,z,r,h]=pole
  chunk(x,z)
  const {rod,box,plane}=frame(x,meshHeight(x,z),z,roadside.dx,roadside.dz)
  solid(x,z,r)
  if(curvedLamps.includes(pole)){
   // Farolas de cuello curvo sobre la explanada.
   rod(0,-.13,0,0,h-1,0,r,grey,9,.057)
   for(let j=0;j<7;j++){
    const p=k=>[0,h-1+Math.sin(k*Math.PI/14),1-Math.cos(k*Math.PI/14)]
    rod(...p(j),...p(j+1),.053,grey,7)
   }
   box(0,h,1.215,.264,.122,.643,0x636869)
   box(0,h-.064,1.233,.217,.048,.501,0xf5e8cf)
   if(pole===curvedLamps[0])box(0,3.271,.105,.295,.355,.164,0xc2c5bd)
  }else{
   box(0,h/2-.09,0,r*1.65,h+.24,r*1.74,pole===powerPoles[2]?0xf0dfbb:grey)
   for(let j=0;j<8;j++)plane(0,h-.32-j*.64,r*.89,.116,.057,0x675e51)
   box(0,h,0,.32,.115,.118,iron)
  }
 }
 const tip=([x,z,,h])=>[x,meshHeight(x,z)+h,z]
 const route=[[74.6,24.38,-1160.52],...powerPoles.map(tip)]
 for(let j=1;j<route.length;j++){
  const a=route[j-1],b=route[j]
  let last=a
  for(let i=1;i<=12;i++){
   const t=i/12,p=a.map((v,k)=>v+(b[k]-v)*t-(k===1?1.38*t*(1-t):0))
   tube(last,p,.013,.013,iron,4);last=p
  }
 }
}

// Banda peatonal y juntas de la explanada, siguiendo la rasante de la N-322.
function pavement(){
 const p=(s,d,h)=>{
  const [x,z]=roadside.at(s,d)
  return [x,meshHeight(x,z)+h,z]
 }
 for(const [a,b,d,w] of [[-43,-11.7,5.55,1.91],[7.8,20.55,4.41,1.32]]){
  chunk(...roadside.at((a+b)/2,d))
  const n=Math.ceil((b-a)/.76)
  for(let i=0;i<n;i++){
   const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n
   const edge=d+w
   face([p(u,d,.051),p(u,edge,.045),p(v,edge,.045),p(v,d,.051)],i%4?0xb7afa4:0xc39c89,'parkPaving',[u/1.53,0,u/1.53,w/1.53,v/1.53,w/1.53,v/1.53,0])
   for(const e of [d,edge]){
    face([p(u,e,.051),p(v,e,.051),p(v,e,-.04),p(u,e,-.04)],0x807566)
   }
   face([p(u,edge-.09,.05),p(v,edge-.09,.05),p(v,edge,.05),p(u,edge,.05)],0xa79d91)
  }
 }
 chunk(...roadside.at(5,4))
 for(let s=-11.6;s<21;s+=3.21)for(let d=.2;d<7.8;d+=.8){
  face([p(s,d,.013),p(s,d+.8,.013),p(s+.02,d+.8,.013),p(s+.02,d,.013)],0x827a6e)
 }
}

export function roadsideDetails(){
 pavement()
 caseta()
 notice()
 utilities()
}
