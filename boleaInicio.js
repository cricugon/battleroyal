import {chunk,face,frame,lod,tint} from './geometry.js'
import {houses,lineDist,meshHeight,prng,roads} from './world.js'
import {shade} from './surfaces.js'
import {armario,mallaNave,naveBolea,ribazos} from './shared/boleaInicio.js'
import {boleaWalls} from './shared/enclosures.js'

const zinc=0x9ca5a1,verde=0x368772
function tramo(a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)
 const f=frame(a[0],0,a[1],dx/L,dz/L)
 const base=u=>meshHeight(a[0]+u*dx/L,a[1]+u*dz/L)
 chunk((a[0]+b[0])/2,(a[1]+b[1])/2,4)
 return {...f,L,base}
}

function nave(){
 const {pts}=houses[389],{walls}=naveBolea(pts)
 const chapa=0x38765f
 for(const [j,[a,b,H,,K]] of walls.entries()){
  const {pt,L,base,box,plane,rod}=tramo(a,b)
  lod(5)
  const y=base(0),Y=base(L),h=Math.min(H,K)
  face([pt(0,y-.45,0),pt(L,Y-.45,0),pt(L,K,0),pt(0,H,0)],
   shade(0xf1eddb,[.45,.45,1,1]),'plaster',[0,0,L/3,0,L/3,1,0,1])
  if(H!==K){
   face([pt(0,h-.08,.018),pt(L,h-.08,.018),pt(L,K,.018),pt(0,H,.018)],
    verde,'sheetMetal',[0,0,L/4,0,L/4,(K-h+.08)/4,0,(H-h+.08)/4])
  }
  rod(-.1,H,.045,L+.1,K,.045,.089,0xf9f8ee,5)
  lod(0)
  const n=Math.ceil(L/4)
  for(let i=0;i<n;i++){
   const u=L*i/n,v=L*(i+1)/n,A=base(u),B=base(v)
   face([pt(u,A-.18,.02),pt(v,B-.18,.02),pt(v,B+.23,.02),pt(u,A+.23,.02)],0xb75c47)
   box(u,(A+h)*.5,.04,.078,h-A+.15,.085,i?0xb6b8ad:chapa)
  }
  if(j===0)rod(0,H-.12,.13,L,H-.12,.13,.084,0x535f55)
  if(j!==1)continue
  const x=L-.5-2
  plane(x,h-1.82,.094,4,3.54,0x42594e,'sheetMetal',2.24)
  box(x,h-.12,.136,4.14,.127,.21,0xcacbc1)
  for(const s of [-1,1])box(x+s*2,h-1.85,.114,.103,3.56,.117,chapa)
  plane(1.34,h-1.73,.064,.92,1.21,0xe0ded4)
  plane(1.34,h-1.73,.071,.76,1.06,0x414844)
  for(let i=-2;i<=2;i++)box(1.34+i*.15,h-1.73,.092,.03,1.1,.033,zinc)
  for(const s of [-1,1])box(1.34,h-1.73+s*.38,.092,.78,.045,.04,zinc)
 }
 const [a,b,c,d]=walls.map(([[x,z],,h])=>[x,h,z])
 lod(5)
 face([a,b,c,d],verde,'sheetMetal',[0,0,4.1,0,4.1,2.1,0,2.1])
}

// Malla de simple torsión, paños inclinados salvo en las dos hojas del portón.
function valla(){
 for(let i=1;i<mallaNave.length;i++){
  const {base,L,pt,rod}=tramo(mallaNave[i-1],mallaNave[i])
  const entrada=i===1,n=entrada?2:Math.ceil(L/2.95)
  const altura=u=>entrada?base(L/2)+1.9:base(u)+1.86
  for(let j=0;j<n;j++){
   const u=L*j/n,v=L*(j+1)/n,h=altura(u),k=altura(v)
   const y=base(u),Y=base(v)
   rod(u,y-.15,0,u,h+.08,0,entrada?.058:.028,zinc,5)
   face([pt(u,y-.05,0),pt(v,Y-.05,0),pt(v,k,0),pt(u,h,0)],0xb8bdb8,
    entrada?'siteMesh':'wireMesh',[0,0,(v-u)/1.52,0,(v-u)/1.52,(k-Y)/1.52,0,(h-y)/1.52])
   rod(u,h,0,v,k,0,entrada?.042:.012,zinc,4)
   if(entrada){
    rod(u,y+.08,0,v,Y+.08,0,.041,zinc,5)
    rod(u,h-.89,0,v,k-.89,0,.028,zinc,5)
    rod(v,Y-.12,0,v,k+.08,0,.047,zinc,5)
   }else if(j===0||j===n-1){
    const lado=j===0?u:v
    rod(lado,altura(lado)-.26,0,(u+v)/2,base((u+v)/2),0,.025,zinc,5)
   }
  }
 }
}

function cuadro(){
 const [x,z]=armario
 chunk(x,z,4)
 const {box,pt,plane}=frame(x,meshHeight(x,z),z,-.24,-.9708)
 box(0,.038,0,1.79,.31,1,0xc8bfa9)
 box(0,.849,0,1.56,1.36,.71,0xe4ddca)
 box(0,1.57,0,1.73,.148,.87,0xbbb5a2)
 lod(0)
 plane(0,.813,.37,1.495,1.19,0x5d5c51)
 for(const [u,w] of [[-.275,.923],[.47,.539]]){
  plane(u,.814,.378,w,1.159,0xfffcf4)
  box(u+w/2-.063,.83,.393,.029,.064,.049,0x443938)
  const marca=(r,d,c)=>face([pt(u-r,1.17,d),pt(u+r,1.17,d),pt(u,1.17+1.73*r,d)],c)
  marca(.083,.384,0x191b1a)
  marca(.066,.388,0xf1c126)
  face([pt(u-.04,1.205,.39),pt(u+.01,1.26,.39),pt(u+.016,1.18,.39)],0x292620)
 }
}

const colores=[0xafa08b,0x967f6a,0x8c8672,0xdec4a2,0x747163,0xcabfa1]
export function piedra(R,x,z,y,r){
 // Una arista superior irregular y la punta inferior enterrada.
 const c=colores[Math.floor(R()*colores.length)],t=R()*Math.PI
 const u=Math.cos(t)*r,v=Math.sin(t)*r
 const punto=(a,b,h)=>[x+a*u-b*v,y+h*r,z+a*v+b*u]
 const a=punto(1,.41,.26),b=punto(.45,-1,-.12),d=punto(-1.1,-.41,.19),e=punto(-.45,.94,-.2)
 const p=punto(.34+R()*.32,.15,.46+.32*R()),q=punto(-.62,-.13,.53+.14*R())
 const fondo=punto(0,0,-.81)
 face([a,b,p],c)
 face([b,d,q,p],tint(c,.83))
 face([d,e,q],tint(c,.92))
 face([e,a,p,q],c)
 for(const [v,w] of [[a,b],[b,d],[d,e],[e,a]])face([v,w,fondo],tint(c,.58))
}

// Hiladas desiguales sobre la cara que se ve desde la calle.
function hiladas(R,pt,base,L,h,r){
 const n=Math.ceil(L/.42)
 let anterior
 for(let j=0;j<=n;j++){
  const u=j*L/n,y=base(u)
  const fila=[-.1,.22,.46,.74,.94].map((k,i)=>{
   const v=u+(j===0||j===n?0:.19*(R()-.5)),a=k*h+(R()-.5)*.117
   return [pt(v,y+a,-r-(i===4?0:.037+R()*.14)),v/2.5,a/2.5]
  })
  if(j)for(let k=0;k<4;k++){
   const q=[anterior[k],fila[k],fila[k+1],anterior[k+1]]
   face(q.map(p=>p[0]),tint(0xb9a68e,.54+.109*k+.24*R()),'stone',q.flatMap(([,a,b])=>[a,b]))
  }
  anterior=fila
 }
}

// Dejar el corazón de mampostería en la distancia y romper la silueta de
// cerca con piedras sueltas encima y otras desprendidas al pie del muro.
export function bancal(R,h,r,pts,existente=false){
 for(let i=1;i<pts.length;i++){
  const {base,L,pt}=tramo(pts[i-1],pts[i])
  const n=Math.ceil(L/1.26)
  if(!existente)for(let j=0;j<n;j++){
   const u=L*j/n,v=L*(j+1)/n,A=base(u),B=base(v)
   for(const s of [-r,r]){
    face([pt(u,A-.25,s),pt(v,B-.25,s),pt(v,B+h,s),pt(u,A+h,s)],
     shade(0xb7aa92,[.35,.35,.91,.91]),'stone',[u/2,0,v/2,0,v/2,h/2,u/2,h/2])
   }
   face([pt(u,A+h,r),pt(v,B+h,r),pt(v,B+h,-r),pt(u,A+h,-r)],0x938469,'rock',
    [u/2,0,v/2,0,v/2,r,u/2,r])
   for(const k of [u,v]){
    if(k!==0&&k!==L)continue
    const y=base(k)
    face([pt(k,y-.2,r),pt(k,y-.2,-r),pt(k,y+h,-r),pt(k,y+h,r)],0x968776)
   }
  }
  lod(0)
  if(existente||h>.69)hiladas(R,pt,base,L,h,r)
  for(let u=.04;u<L;u+=.25+R()*.31){
   const [x,,z]=pt(u,0,(R()-.5)*r*1.67)
   piedra(R,x,z,base(u)+h-.04,.12+R()*.157)
   const [a,,b]=pt(u,0,(R()<.5?1:-1)*(r+R()*.57))
   piedra(R,a,b,meshHeight(a,b)+.025,.06+R()*.22)
  }
 }
}

function explanada(R){
 // Retales de teja, montones de piedra y palés almacenados junto a la malla.
 for(const [x,z] of [[16,-730],[7,-727],[-3.4,-724],[-11,-725.8],[-22.7,-731]]){
  chunk(x,z,0)
  for(let i=0;i<34;i++){
   const u=x+R()*3-1.5,v=z+R()*1.6-.8
   piedra(R,u,v,meshHeight(u,v)+.11+R()*.24,.134+R()*.24)
  }
  for(let i=0;i<8;i++){
   const u=x+R()*4-2,v=z+R()*2-1
   const f=frame(u,meshHeight(u,v),v,.84,.543)
   f.rod(0,.09,0,0,.14,.275,.093,0xb0684d,5,.075)
  }
  const f=frame(x+2,meshHeight(x+2,z),z,.92,-.392)
  for(const s of [-1,0,1])f.box(s*.48,.06,0,.087,.17,.94,0x897562)
  for(let i=0;i<6;i++)f.box(0,.167,i*.16-.4,1.2,.049,.12,0xb79979)
 }
 const eje=roads[39].pts.slice(0,6)
 for(let i=0;i<242;i++){
  const x=-87+R()*123
  const z=(x< -15?-717+(x+15)*(x< -65?.33:.29):x>12?-717-(x-12)*.28:-717)+(R()<.72?-1:1)*(2.6+R()*8)
  if((x>15&&z< -719)||(Math.abs(x+70)<4.2&&z> -734)||eje.some((b,j)=>j>0&&lineDist(x,z,eje[j-1],b)<3.15))continue
  chunk(x,z,0)
  piedra(R,x,z,meshHeight(x,z)+.014,.045+R()*.139)
 }
}

export function inicioBolea(){
 const R=prng(38939)
 nave()
 cuadro()
 valla()
 for(const [h,r,pts] of ribazos)bancal(R,h,r,pts)
 // El lindero largo ya tiene muro y colisión en geo/fences.
 for(const cerca of boleaWalls)bancal(R,cerca.height,.145,cerca.pts,true)
 explanada(R)
}
