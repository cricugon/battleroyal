import {at,local,dx,dz,barWalkY,sections,garages,barRails,barPosts,bollards,curvePost,seat,gateA,gateB,linePost,between,floor,railTubes} from './shared/barWalk.js'
import {stopPoint,charger} from './shared/shelter.js'
import {dist,solid,barrier,meshHeight} from './world.js'
import {plant} from './foliage.js'
import {overhead} from './exteriors.js'
import {frame,face,tube,chunk,addTex,lod} from './geometry.js'
import {shade} from './surfaces.js'

const steel=0x9ca6a6
const ground=([x,z],h)=>[x,meshHeight(x,z)+h,z]

function sidewalk(){
 // Proyectar el damero en los ejes de la carretera para no estirarlo
 // en la esquina ancha. Los dos vados llevan bandas de loseta roja.
 function tile(pts,col,skin){
  face(pts,col,skin,pts.flatMap(([x,,z])=>local(x,z).map(t=>t/2.383)))
 }
 for(let i=1;i<sections.length;i++){
  const [a,b]=sections[i-1],[c,d]=sections[i]
  const len=dist(...b,...d),n=Math.ceil(Math.max(len,dist(...a,...c))/.457)
  const row=t=>{
   const A=between(a,c,t),B=between(b,d,t)
   const lip=between(B,A,.137/dist(...A,...B))
   return [floor(A),floor(between(A,lip,.52)),floor(lip),floor(B),ground(B,-.07)]
  }
  let prev=row(0)
  for(let j=1;j<=n;j++){
   const next=row(j/n),[x,,z]=prev[3]
   chunk(x,z)
   const u=local(x,z)[0]+len/n*.5
   const gap=Math.min(...garages.map(g=>Math.abs(u-g)))
   const gate=gap<1.76
   const strip=gate?(gap<1.26?0xd4c4b8:0xb26e60):0xf6f2eb
   const skin=gate?'pattern':'curb'
   tile([prev[0],prev[1],next[1],next[0]],shade(strip,[.69,1,1,.69]),skin)
   tile([prev[1],prev[2],next[2],next[1]],strip,skin)
   const curb=j%2?0xb7afa4:0xafa99d
   face([prev[2],prev[3],next[3],next[2]],curb)
   const lip=p=>[p[0],p[1]-.069,p[2]]
   const A=lip(prev[3]),B=lip(next[3])
   face([prev[3],A,B,next[3]],curb)
   face([A,prev[4],next[4],B],shade(0x958c7c,[1,.52,.52,1]),'rock',
    [(j-1)*len/n/2.26,A[1]/2.26,(j-1)*len/n/2.26,prev[4][1]/2.26,j*len/n/2.26,next[4][1]/2.26,j*len/n/2.26,B[1]/2.26])
   prev=next
  }
 }
}

function railing(){
 for(const [a,b] of barRails)barrier(a,b,.045)
 railTubes((p,q,r)=>{
  chunk(p[0],p[2])
  tube(p,q,r,r,steel,6)
 })
 for(const [x,z,r] of barPosts)solid(x,z,r)
 for(const [x,z] of bollards){
  chunk(x,z)
  const {rod}=frame(x,meshHeight(x,z),z)
  rod(0,-.045,0,0,.72,0,.119,0x12675d,10,.108)
  for(const y of [.29,.54])rod(0,y,0,0,y+.092,0,.121,0xe8eddf,10)
 }
}

function corner(){
 chunk(...seat)
 const [x,z]=seat,f=frame(x,barWalkY(x,z),z,0,1),iron=0x292d2d
 for(const u of [-.68,.68]){
  for(const s of [-1,1])f.rod(u,-.064,s*.228,u,.423,s*.14,.028,iron)
  f.rod(u,.41,.226,u,.41,-.194,.024,iron)
  f.rod(u,.41,-.194,u,.903,-.342,.021,iron)
 }
 for(let i=0;i<5;i++){
  f.box(0,.438,i*.095-.191,1.81,.035,.075,iron)
  f.box(0,.557+i*.087,-.205-i*.026,1.81,.063,.029,iron)
 }
 addTex('curvaIzq',192,180,(g,w,h)=>{
  g.fillStyle='#bd241b';g.fillRect(0,0,w,h)
  g.fillStyle='#fffef6';g.beginPath();g.moveTo(96,34);g.lineTo(31,162);g.lineTo(161,162);g.fill()
  g.strokeStyle='#191919';g.lineWidth=15;g.beginPath()
  g.moveTo(119,147);g.quadraticCurveTo(119,111,85,101);g.stroke()
  g.fillStyle='#191919';g.beginPath();g.moveTo(68,96);g.lineTo(99,90);g.lineTo(91,115);g.fill()
 })
 const [a,b]=curvePost,{rod,pt}=frame(a,meshHeight(a,b),b,-dz,dx)
 rod(0,-.06,0,0,2.13,0,.047,steel)
 const tri=d=>[pt(-.523,1.55,d),pt(.523,1.55,d),pt(0,2.5,d)]
 face(tri(.075),0xffffff,'curvaIzq',[0,0,1,0,.5,1])
 face(tri(.051),steel)
}

// Las dos plazas de recarga comparten el poste central. Conservar
// el vado del portón y el paso por delante de la marquesina.
function parking(){
 chunk(...stopPoint(-12,0))
 const point=(u,v)=>ground(stopPoint(u,v),.014)
 const paint=(u,v,w,h)=>face([point(u,v),point(u+w,v),point(u+w,v+h),point(u,v+h)],0xefece0)
 for(let j=-3;j<=1;j++){
  const u=charger[0]+j*2.45
  for(let k=0;k<10;k++)paint(u-.046,-1.98+.49*k,.092,.49)
  if(j<1)for(let k=0;k<5;k++)paint(u+.046+.4716*k,2.828,.4716,.092)
 }
}

function drains(){
 // La cuneta de hormigón queda fuera de la línea blanca del arcén.
 for(let u=3.25;u<81.25;u+=.5){
  const [x,z]=at(u,5.4)
  chunk(x,z)
  const pts=[[u,5.07],[u,5.86],[u+.5,5.86],[u+.5,5.07]]
  face(pts.map(p=>ground(at(...p),.008)),shade(0xbcb2a6,[.85,.56,.56,.85]),'old',pts.flatMap(([t,v])=>[t/3,v/3]))
 }
 for(const u of [34,52.1,69.3,80.1]){
  chunk(...at(u,5.55),1)
  const panel=(a,b,v,w,y,c)=>face([[a,v],[a,w],[b,w],[b,v]].map(([t,d])=>ground(at(u+t,d),y)),c)
  panel(-.43,.43,5.32,5.74,.019,0x353330)
  for(let i=0;i<=12;i++)panel(-.424+i*.068,-.394+i*.068,5.32,5.74,.025,0x746e64)
 }
 lod(0)
}

export function travesiaLamp(x,z){
 const f=frame(x,barWalkY(x,z),z,dx,dz)
 solid(x,z,.1)
 f.rod(0,-.08,0,0,5.5,0,.085,steel,7,.044)
 f.rod(0,0,0,0,.51,0,.113,0x7f8888)
 for(const s of [1,-1]){
  if(s===1&&x>0)continue
  f.rod(0,5.27,0,0,5.69,s*.32,.043,steel)
  f.rod(0,5.69,s*.32,0,5.94,s*.91,.043,steel)
  f.box(0,5.96,s*1.206,.284,.121,.68,0x737a7a)
  f.box(0,5.888,s*1.206,.23,.041,.568,0xf5ebcc)
 }
}

function avenueCorner(scene){
 const [x,z]=linePost
 chunk(x,z)
 const pole=frame(x,meshHeight(x,z),z,dx,dz)
 pole.rod(0,0,0,0,6.52,0,.115,0x887567,8,.079)
 for(const y of [5.96,6.16,6.36])pole.rod(0,y,0,0,y,.19,.031,0x443b34)
 overhead(x,z,33.136,-1117.942,5.39,1)
 overhead(x,z,48.38,-1131.52,5.44,2)
 const [a,b]=at(78.55,11.38)
 const tree=plant(scene,a,meshHeight(a,b),b,2.1,184)
 tree.scale.set(.86,.95,.89)
 // Placa de la avenida en la tapia, junto a la cancela.
 addTex('placaAvenida',384,128,(g,w,h)=>{
  g.fillStyle='#efece2';g.fillRect(0,0,w,h)
  g.strokeStyle=g.fillStyle='#294064';g.lineWidth=6;g.strokeRect(5,5,w-10,h-10)
  g.font='bold 34px serif';g.textAlign='center'
  g.fillText('AVENIDA DEL',192,50);g.fillText('AYUNTAMIENTO',192,99)
 })
 const wall=frame(...ground(gateB,0),-.409,-.9125)
 wall.plane(-.73,1.58,.116,.71,.24,0xffffff,'placaAvenida')
}

export function travesiaN322(scene){
 sidewalk()
 railing()
 corner()
 parking()
 drains()
 // Pilastras de la cancela verde, en el chaflán de la avenida.
 for(const [x,z] of [gateA,gateB]){
  chunk(x,z)
  const {box}=frame(x,meshHeight(x,z),z,dx,dz)
  box(0,1,0,.315,2.1,.315,0xe0dace)
  box(0,2.063,0,.365,.071,.365,0xf3eddd)
 }
 avenueCorner(scene)
}
