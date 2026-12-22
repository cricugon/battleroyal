import {barrier,meshHeight,prng,solid} from './world.js'
import {addTex,chunk,face,frame,grain,lod,materials,tint} from './geometry.js'
import {cypress} from './cypress.js'
import {parkPaths,stoneWalls,ironFence,lanterns,seats,board,sculpture,parkSegments} from './shared/parqueCorreos.js'

const steel=0x33302d,wood=0xa44923
const mix=([x,z],[a,b],t)=>[x+(a-x)*t,z+(b-z)*t]
const distance=([x,z],[a,b])=>Math.hypot(x-a,z-b)
const shade=(c,lo,hi)=>({corners:[lo,lo,hi,hi].map(f=>tint(c,f))})

// Los paseos comparten sus extremos y se ajustan a la pendiente de Correos.
// Cada tramo acaba al pie del pretil o en el borde trasero de la acera.
function walk([a,b,c,d]){
 const n=Math.ceil(Math.max(distance(a,b),distance(c,d)))
 const at=([x,z])=>[x,meshHeight(x,z)+.021,z]
 for(let i=0;i<n;i++){
  const l=mix(a,b,i/n),r=mix(a,b,(i+1)/n),L=mix(d,c,i/n),R=mix(d,c,(i+1)/n)
  chunk(...l,4)
  for(let j=0;j<4;j++){
   const pts=[mix(l,L,j/4),mix(r,R,j/4),mix(r,R,(j+1)/4),mix(l,L,(j+1)/4)]
   const uv=pts.flatMap(([x,z])=>[(x*.99+z*.138)/3.3,(z*.99-x*.138)/3.3])
   face(pts.map(at),0xebbc97,'old',uv)
  }
 }
}

function stone(x,z,X,Z,h){
 const length=Math.hypot(X-x,Z-z),dx=(X-x)/length,dz=(Z-z)/length
 const {pt}=frame(x,0,z,dx,dz),n=Math.ceil(length/1.44)
 const base=u=>meshHeight(x+dx*u,z+dz*u)
 for(let i=0;i<n;i++){
  const a=length*i/n,b=length*(i+1)/n,A=base(a),B=base(b)
  chunk(x+a*dx,z+a*dz,4)
  for(const s of [-1,1]){
   const d=s*.186
   face([pt(a,A-.19,d),pt(b,B-.19,d),pt(b,B+h,d),pt(a,A+h,d)],
    shade(0xc9bca5,.53,1),'rock',[a/2.5,0,b/2.5,0,b/2.5,(h+.19)/2.5,a/2.5,(h+.19)/2.5])
  }
  face([pt(a,A+h,.186),pt(b,B+h,.186),pt(b,B+h,-.186),pt(a,A+h,-.186)],
   0xe3caab,'stone',[a/2.5,0,b/2.5,0,b/2.5,.15,a/2.5,.15])
 }
 for(const a of [0,length]){
  const y=base(a)
  face([pt(a,y-.17,-.186),pt(a,y-.17,.186),pt(a,y+h,.186),pt(a,y+h,-.186)],
   0xbfa586,'stone',[0,0,.15,0,.15,h/2.5,0,h/2.5])
 }
}

// El bloque blanco y la reja son horizontales de poste a poste. El salto
// entre vanos responde al desnivel real de la calle, también en la curva.
function fence(x,z,X,Z,h){
 const len=Math.hypot(X-x,Z-z),l=len/2
 const y=meshHeight((x+X)/2,(z+Z)/2)
 const {box,pt}=frame(x,y,z,(X-x)/len,(Z-z)/len)
 chunk(x,z,4)
 const cap=.867
 for(const d of [-.12,.12]){
  face([pt(0,-.333,d),pt(len,-.333,d),pt(len,cap,d),pt(0,cap,d)],
   shade(0xfaf9f4,.64,1),'parkBlocks',[0,0,len/1.6,0,len/1.6,.75,0,.75])
 }
 for(const a of [0,len]){
  face([pt(a,-.3,-.12),pt(a,-.3,.12),pt(a,cap,.12),pt(a,cap,-.12)],0xc2bdb2)
 }
 box(l,cap+.026,0,len,.058,.282,0xcac7bf)
 box(0,1.58,0,.069,1.69,.062,0x56372a)
 for(const height of [.971,1.575,2.13])box(l,height,0,len,.025,.033,steel)
 // Pletinas cruzadas para que los barrotes conserven el canto al verlos
 // desde la acera y el jardín sin generar un cilindro por barrote.
 const count=Math.round(len/.142)
 for(let i=1;i<count;i++){
  const a=len*i/count
  for(const [u,v] of [[.011,0],[0,.011]]){
   face([pt(a-u,.951,-v),pt(a+u,.951,v),pt(a+u,h-.056,v),pt(a-u,h-.056,-v)],steel)
   face([pt(a-u*1.52,h-.059,-v*1.52),pt(a+u*1.52,h-.059,v*1.52),pt(a,h,0)],steel)
  }
 }
}

function panel(){
 const [x,z,u,v]=board
 chunk(x,z)
 const {box,plane}=frame(x,meshHeight(x,z),z,u,v)
 for(const d of [-.63,.63]){
  box(d,.88,0,.089,2.056,.114,wood)
  box(d,1.919,0,.103,.057,.127,0x733818)
 }
 box(0,1.346,0,1.212,1.056,.086,wood)
 box(0,1.877,0,1.258,.054,.148,0x80331c)
 if(!materials.parkPanel)addTex('parkPanel',384,320,(g,w,h)=>{
  g.fillStyle='#e49c51';g.fillRect(0,0,w,h)
  g.fillStyle='#993f20';g.fillRect(0,0,w,55)
  g.fillStyle='#ffebc1';g.font='bold 31px sans-serif';g.fillText('ROBLEDO',18,39)
  g.fillStyle='#edc384';g.fillRect(13,69,358,175)
  for(const [k,c] of [[0,'#a8a163'],[32,'#69825e'],[66,'#486745']]){
   g.fillStyle=c;g.beginPath();g.moveTo(13,244)
   for(let j=0;j<=32;j++)g.lineTo(13+358*j/32,126+k+24*Math.sin(j/6+k)+13*Math.cos(j/2.3))
   g.lineTo(371,244);g.fill()
  }
  g.lineWidth=7;g.strokeStyle='#f8ca83';g.beginPath();g.moveTo(135,244)
  g.bezierCurveTo(219,201,87,166,265,141);g.stroke()
  for(let i=0;i<5;i++){
   g.fillStyle=['#62777c','#92442f','#b67e42','#647343','#527f8d'][i]
   g.fillRect(14+i*72,259,66,46)
   g.fillStyle='#ffebb9';g.fillRect(20+i*72,290,43,5)
  }
 })
 plane(0,1.34,.046,1.153,.956,0xffffff,'parkPanel')
}

function monument(){
 const [x,z]=sculpture
 chunk(x,z,4)
 const {rod,pt,box}=frame(x,meshHeight(x,z),z,.23,.97319)
 rod(0,-.163,0,0,.21,0,1.17,0xb7a58d,10)
 rod(0,.201,0,0,.29,0,1.19,0xe5d2b2,10)
 solid(x,z,1.17)
 const rust=0x98482c
 box(0,.325,0,1.82,.076,.67,0x693521)
 // Aro de chapa y piezas plegadas. El hueco central se ve a través.
 for(let i=0;i<28;i++){
  const edge=(j,r,d)=>{
   const a=j*Math.PI/14,c=Math.cos(a),s=Math.sin(a)
   return pt(.368+c*r,1.061+s*r,d-.129*s)
  }
  for(const d of [-.143,.143]){
   face([edge(i,.627,d),edge(i,.716,d),edge(i+1,.716,d),edge(i+1,.627,d)],rust)
  }
  for(const r of [.627,.716]){
   face([edge(i,r,-.143),edge(i,r,.143),edge(i+1,r,.143),edge(i+1,r,-.143)],r>.7?0xae5e3a:0x6a2f1e)
  }
 }
 for(const [a,b,c,d,depth] of [[-.94,.37,-.73,1.63,.26],[-.7,1.17,.23,.42,.49],[-.92,.49,.42,.81,.65]]){
  face([pt(a,b,-depth),pt(a,b,depth),pt(c,d,depth),pt(c,d,-depth)],rust)
  face([pt(a,b,depth),pt(c,d,depth),pt(c-.19,d-.17,depth)],0x733821)
 }
 rod(-.346,.733,-.291,-.346,.733,.365,.327,0x8a4026,14)
}

function shrubs(){
 const random=prng(8811)
 for(const [x,z,h,r] of [
  [134.2,-1010.14,1.42,.58],[138.52,-1009.43,1.11,.47],[142.23,-1009.47,1.94,.76],
  [145.57,-1012.81,.92,.6],[139.76,-1013.47,.73,.51],[135.31,-1015.45,1.22,.66],
  [144.66,-1022.87,1.62,.76],[135.94,-1021.07,1.88,.94],[139.28,-1023.92,.98,.46],
  [130.64,-1051.51,1.34,.75],[127.9,-1058.85,1.14,.66],[126.84,-1067.53,1.79,1.03],
  // Copas que asoman tras la celosía del patio de la Fragua.
  [117.63,-933.51,3.54,1.07],[118.46,-935.31,3.9,1.25],[118.97,-937.5,3.47,1.21]
 ]){
  cypress(frame(x,meshHeight(x,z),z-1.6),0,0,1.6,h,r,r*.91,random)
 }
}

export function parqueCorreos(bench,lamp){
 if(!materials.parkBlocks)addTex('parkBlocks',256,256,(g,w,h)=>{
  grain(g,w,h,26,238)
  g.strokeStyle='#918f84';g.lineWidth=1.5
  for(let j=0;j<8;j++)for(let i=-1;i<4;i++)g.strokeRect((i+j%2*.5)*64,j*32,64,32)
 })
 for(const [x,z,a,b,r,,vault] of parkSegments)barrier([x,z],[a,b],r,vault)
 for(const pts of parkPaths)walk(pts)
 for(const span of stoneWalls)stone(...span)
 for(const span of ironFence)fence(...span)
 for(const [x,z,u,v] of seats){chunk(x,z);bench(x,z,u,v)}
 for(const [x,z] of lanterns){chunk(x,z);lamp(x,z,meshHeight(x,z)+.021,2.85)}
 panel();monument();shrubs()
 lod(0)
}
