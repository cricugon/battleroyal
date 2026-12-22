import {chunk,face,frame,lod,blob} from './geometry.js'
import {ground,meshHeight,prng} from './world.js'
import {baseboard,wallSkin,tileLip} from './exteriors.js'
import {aperture,drain} from './correos.js'
import {limePanel} from './mayorFront.js'
import {cornisas,chaletBolea,frenteAdosados,vueltaAdosados,bloquesSalida,fondoPinar} from './shared/boleaSalida.js'

const teja=0xbe704a,barro=0xce744c,hierro=0x323234,marfil=0xfffaed
const colores=[0xe9aa80,0xf2d78e,0xeccba3,0xe9ae8e,0xfff8ee]
function suelo({pt},u,d=.1){
 const [x,y,z]=pt(u,0,d)
 return ground(x,z)-y
}
function tramo([x,z],[a,b]){
 const len=Math.hypot(a-x,b-z)
 return [frame((x+a)/2,0,(z+b)/2,(a-x)/len,(b-z)/len),len/2]
}
function cubierta({pt,box},x,y,w,d,h,c){
 const p=(u,v)=>pt(x+u,y-v*h/d,v)
 face([p(-w/2,0),p(w/2,0),p(w/2,d),p(-w/2,d)],c,'tile',[0,0,w/2.63,0,w/2.63,d/2.5,0,d/2.5])
 box(x,y-h-.063,d-.058,w,.143,.15,marfil)
}

// Al otro lado de las eras hay cinco viviendas con miradores, porches
// y puertas de garaje. El extremo inferior hace esquina con la Bolea.
function hilera(j,f,L,H,a,b){
 if(j===1||j===3){
  wallSkin(f,a,b,H,L,marfil,'plaster',false)
  return
 }
 const [x,y,z]=f.pt(0,0,0),[u,,v]=f.pt(1,0,0)
 const ancho=2*L/cornisas.length
 for(const [i,c] of colores.entries()){
  const [X,,Z]=f.pt((j===0?1:-1)*((i+.5)*ancho-L),0,0)
  const t=frame(X,y,Z,u-x,v-z),{box,plane}=t
  const h=cornisas[i]-y,pie=suelo(t,0)
  lod(5)
  wallSkin(t,suelo(t,-ancho/2),suelo(t,ancho/2),h,ancho/2,c,'plaster',true)
  box(0,h-.081,.127,ancho,.155,.31,marfil)
  if(j===0){
   lod(0)
   for(const q of [-1.6,1.6])aperture(t,q,h-2.22,1.22,1.29,{shutter:marfil})
   continue
  }
  // El mirador trapezoidal sobresale del frente de ladrillo.
  box(0,h-2.853,.288,ancho,.624,.628,barro)
  plane(0,h-2.853,.605,ancho,.609,barro,'lightBrick',1.72)
  box(0,h-2.528,.311,ancho,.076,.677,marfil)
  const m=1.44
  box(m,h-1.206,.343,2.1,2.48,.7,c)
  for(const s of [-1,1]){
   const [A,,B]=t.pt(m+1.05*s,0,.7),[C,,D]=t.pt(m+1.58*s,0,0)
   const [ch,l]=tramo(...(s===1?[[A,B],[C,D]]:[[C,D],[A,B]]))
   ch.plane(0,y+h-1.206,0,2*l,2.48,c)
   ch.plane(0,y+h-1.458,.013,.657,1.62,marfil)
   ch.plane(0,y+h-1.453,.021,.496,1.42,0xdedbd2,'shutter',1.65)
  }
  box(m,h-.04,.377,3.2,.174,.893,marfil)
  cubierta(t,m,h+.223,3.41,.88,.18,teja)
  cubierta(t,0,h-2.882,ancho,1.61,.426,teja)
  for(const q of [-ancho/2+.21,.16,ancho/2-.21]){
   box(q,(pie+h-3.32)/2,1.36,.237,h-3.32-pie,.25,marfil)
  }
  lod(0)
  plane(m,h-1.467,.714,1.81,1.694,marfil)
  plane(m,h-1.456,.729,1.546,1.433,i===1?0x515e64:0xd9d3ca,'shutter',1.54)
  box(m,h-1.467,.756,.043,1.533,.056,marfil)
  aperture(t,-1.69,h-2.214,1.5,1.44,{trim:marfil,shutter:0xece7df})
  const izq=suelo(t,-1.69)-.16
  plane(-1.69,(izq+h-3.31)/2,.041,2.921,h-3.31-izq,0xc0beba,'shutter',2.92)
  aperture(t,1.19,suelo(t,1.19)+.13,1.018,2.16,{door:true})
  aperture(t,2.736,suelo(t,2.736)+.89,1.013,1.302,{shutter:marfil})
  drain(t,-ancho/2+.07,h)
  box(.14,h-1.337,.151,.117,.263,.173,hierro)
  box(.14,h-1.337,.253,.088,.166,.057,0xe6ddac)
 }
}

export function fachadasSalida(i,j,f,L,H,a,b,tile){
 if(i!==85&&i!==388&&!(i===83&&(j===0||j===7)))return false
 const {box,plane}=f
 lod(5)
 if(i===85)hilera(j,f,L,H,a,b)
 if(i===83){
  wallSkin(f,a,b,H,L,marfil,'plaster',true)
  baseboard(f,L,a,b,.87,0xe1be93,'rock')
  box(0,H-.048,.092,2*L,.112,.205,0xe7d8bd)
  if(j===0){
   lod(0)
   for(const u of [-L+2.06,-L+5.23])aperture(f,u,suelo(f,u)+.49,1.23,.96,{barred:true})
   aperture(f,L-1.8,suelo(f,L-1.8)+.11,1.192,2.09,{door:true})
   drain(f,L-.23,H)
   lod(1)
   tileLip(f,2*L,H,tile,false,prng(830))
  }
 }
 if(i===388){
  const piedra=j>=3
  wallSkin(f,a,b,H+.18,L,piedra?0xd4b997:0xc2bbb2,piedra?'rock':'cinder',true)
  box(0,H+.071,0,2*L,.205,.251,0x928476)
  if(j===6){
   // Portón de chapa entre jambas de piedra, justo antes del arcén.
   const p=-L+2.043
   for(let k=0;k<4;k++){
    const u=(2*L-.376)*k/3-L+.188
    box(u,H+.334,0,.376,.518,.363,0xa44e39)
    plane(u,H+.33,.185,.376,.49,0xc1ac93,'rock',2.63)
   }
   lod(0)
   plane(p,1.081,.029,2.748,2.72,0x433d36)
   plane(p,1.051,.045,2.468,2.633,0xcfbfac,'sheetMetal',1.412)
   box(p,1.054,.068,.046,2.601,.073,0x897566)
   box(p+.096,1.018,.124,.18,.051,.067,0x674832)
  }
 }
 lod(0)
 return true
}

// Cancelas y paños de ladrillo escalonados siguiendo la calle lateral.
function verjas(){
 const [f,L]=tramo(...frenteAdosados),{box,plane}=f,modulo=2*L/5
 chunk(-199,-761,4)
 for(let i=0;i<5;i++){
  const x=-L+(i+.5)*modulo,y=suelo(f,x),w=modulo-3.78
  const m=x-modulo/2+w/2
  lod(4)
  box(m,y+.311,0,w,1.267,.237,barro)
  plane(m,y+.31,-.122,w,1.27,barro,'lightBrick',1.78)
  box(m,y+.972,0,w,.083,.301,marfil)
  for(const u of [m-w/2,m+w/2]){
   box(u,y+.79,0,.259,2.22,.264,barro)
   box(u,y+1.93,0,.298,.08,.314,marfil)
  }
  if(i>0)plane(x,y+1.378,.058,modulo,.951,0x36674d,'plaster')
  for(const s of [-1,1]){
   const u=m+w/2+1.89+s*.898
   box(u,y+.41,0,1.779,1.065,.084,0x454344)
   plane(u,y+.413,-.049,1.741,1.015,0x454344,'sheetMetal',1.73)
   for(const k of [-1,1])box(u+.871*k,y+.938,0,.043,1.924,.094,hierro)
  }
  for(const h of [.981,1.862])box(x,y+h,-.074,modulo,.048,.048,hierro)
  lod(0)
  for(let n=1;n<52;n++)plane(x-modulo/2+n*modulo/52,y+1.409,-.09,.025,.901,hierro)
  box(m-.934,y+.499,-.14,.466,.849,.129,0xe4ddce)
  box(m-.934,y+.481,-.218,.453,.019,.031,0x9b8e79)
 }
 // Marquesina de madera sobre la primera cancela.
 const x=-L+modulo-1.89,y=suelo(f,x)+2.22
 for(const s of [-1,1]){
  const u=x+2.01*s
  for(const d of [0,2.17]){
   box(u,y-1.28,d,.139,2.56,.131,0x79563a)
   f.rod(u,y,d,x,y+.67,d,.102,0x59402e,4)
   box(x,y,d,4.12,.126,.112,0x76513b)
  }
  face([f.pt(u,y,-.18),f.pt(x,y+.67,-.18),f.pt(x,y+.67,2.37),f.pt(u,y,2.37)],0x765643,'wood',[0,0,2,0,2,1,0,1])
 }
}

function cerramiento(pts,bloques=false){
 for(let i=1;i<pts.length;i++){
  const [f,L]=tramo(pts[i-1],pts[i]),{pt,box}=f
  chunk(...pts[i-1],4)
  const n=Math.ceil(2*L/2.71)
  for(let k=0;k<n;k++){
   const a=2*L*k/n-L,b=a+2*L/n,y=suelo(f,a,0),z=suelo(f,b,0)
   const h=bloques?2.4:1.67
   const panel=(m,M,c,key)=>face([pt(a,y+m,0),pt(b,z+m,0),pt(b,z+M,0),pt(a,y+M,0)],c,key,[0,0,(b-a)/1.67,0,(b-a)/1.67,(M-m)/1.67,0,(M-m)/1.67])
   if(bloques){
    panel(-.27,h,0xc4b49e,'cinder')
    box(a,y+1.143,0,.215,2.72,.208,0xa59786)
    f.rod(a,y+2.08,0,b,z+2.08,0,.063,0xa35740,4)
   }else{
    const base=pts===vueltaAdosados?.51:.25
    panel(-.19,base,0xbbaf97,'cinder')
    panel(base,h,pts===vueltaAdosados?0x43403d:0xa6a59c,'wireMesh')
    box(a,y+.843,0,.059,1.863,.053,0x646e60)
    f.rod(a,y+h,0,b,z+h,0,.019,hierro,4)
   }
  }
 }
}

function chalet(){
 const {pts,alto,tiles,gables}=chaletBolea
 chunk(...pts[0],5)
 for(const [j,p] of pts.entries()){
  const [f,L]=tramo(p,pts[(j+1)%pts.length])
  lod(5)
  wallSkin(f,suelo(f,-L),suelo(f,L),alto,L,marfil,'plaster',false)
  baseboard(f,L,suelo(f,-L),suelo(f,L),.52,0xc89e74,'rock')
  if(j!==0)continue
  cubierta(f,-2.61,alto-.16,6.69,2.12,.49,0xa55139)
  lod(0)
  for(const x of [-5.47,-2.51,.376])f.box(x,alto-1.94,1.87,.22,2.97,.227,marfil)
  aperture(f,-2.481,alto-2.823,1.08,2.102,{door:true})
  for(const x of [-4.54,.1,3.55])aperture(f,x,alto-2.011,1.461,1.171,{trim:0xc38356,barred:true})
 }
 lod(5)
 for(const p of gables)limePanel(p)
 for(const tri of tiles)face(tri,0x9c4635,'tile',tri.flatMap(([x,,z])=>[(x*.96+z*.28)/2.75,(z*.96-x*.28)/2.69]))
}

export function salidaBolea(){
 verjas()
 cerramiento(vueltaAdosados)
 cerramiento(bloquesSalida,true)
 cerramiento(fondoPinar)
 chalet()
 chunk(-239,-790,0)
 const [f,L]=tramo([-239.48,-790.15],[-235.91,-789.11])
 const y=suelo(f,0)
 for(const u of [-L,L])f.box(u,y+.936,0,.091,1.978,.116,marfil)
 for(const h of [.236,1.892])f.box(0,y+h,.057,2*L,.061,.084,marfil)
 f.plane(.881,y+1.212,.079,.26,.401,0xc54631)
 const R=prng(732)
 for(let k=0;k<6;k++){
  const x=-241.29-k*.786,z=-791.716-k*.245
  blob(x,meshHeight(x,z)+1.08,z,.567,1.479,.528,k%2?0x686b35:0x575933,1,.135,R)
 }
 // Machones de la tapia de mampostería al pie de los pinos.
 for(let i=0;i<6;i++){
  const x=-245.76+i*3.035,z=-783.6+i*.786
  const t=frame(x,meshHeight(x,z),z,.968,.251)
  t.box(0,2.16,0,.42,.687,.425,0x998474)
  t.plane(0,2.17,-.216,.426,.68,0xbeac91,'rock',2.46)
 }
}
