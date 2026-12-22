import {chunk,face,frame,lod,tint,tube} from './geometry.js'
import {houses,prng} from './world.js'
import {tileLip,wallSkin} from './exteriors.js'
import {shade} from './surfaces.js'
import {bidonZapateros} from './bidonZapateros.js'
import {balconyPanels,back,corner,wing,cut,dx,dz,drum,drumX,drumZ,eave,ceiling,
 balconyY as y,point,railingY} from './shared/balconZapateros.js'

const brick=0xffce97,cream=0xffecd0,iron=0x433d37,clay=0xbc6542
const rod=(a,b,r,c=iron,R=r)=>tube(point(...a),point(...b),r,R,c,7)
function panel(pts,kind){
 const [[x,h,z],[X,,Z],[,H]]=pts
 if(h===H){
  const floor=kind==='floor'
  return face(pts,floor?0xdf9e79:0xd9b592,floor?'terrazaMayor':'plaster',
   pts.flatMap(([u,,v])=>[(u*dx+v*dz)/1.9,(v*dx-u*dz)/1.9]))
 }
 const w=Math.hypot(X-x,Z-z)/1.65,t=h/1.65,T=H/1.65
 const colors=kind==='base'?[.66,.66,.85,.85]:kind==='back'?[.91,.91,.53,.53]:[1,1,1,1]
 const vertical=kind==='rim'
 face(pts,shade(vertical?0xedb87c:brick,colors),'lightBrick',
  vertical?[t,0,t,w,T,w,T,0]:[0,t,w,t,w,T,0,T])
}

function forja(){
 const h=y+.59
 for(let i=1;i<corner.length;i++){
  const [a,b]=corner[i-1],[u,v]=corner[i]
  const n=Math.ceil(Math.hypot(u-a,v-b)/.143)
  rod([a,railingY,b],[u,railingY,v],.023)
  rod([a,h+.026,b],[u,h+.026,v],.015)
  for(let j=0;j<n;j++){
   const x=a+(u-a)*j/n,z=b+(v-b)*j/n
   rod([x,h,z],[x,railingY,z],j?.011:.022)
   if(j%2===0){
    rod([x,h+.11,z],[x,h+.17,z],.012,iron,.033)
    rod([x,h+.17,z],[x,h+.23,z],.033,iron,.012)
   }
  }
 }
}

// El vuelo remata en curva sobre la esquina. La fila de tejas sigue
// la misma curva, con la boca de cada teja orientada hacia la calle.
function alero(){
 const path=[[0,0],[wing,0],[wing,.49]]
 const radius=.68,R=prng(1315)
 for(let i=1;i<=6;i++){
  const t=i*Math.PI/12
  path.push([wing+radius*(1-Math.cos(t)),.49+radius*Math.sin(t)])
 }
 path.push([2.77,1.17])
 for(let i=1;i<=7;i++){
  const t=i*Math.PI/14
  path.push([2.77+.93*Math.sin(t),.24+.93*Math.cos(t)])
 }
 path.push([3.7,-.49])
 for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[u,v]=path[i]
  const [x,,z]=point(a,0,b),[X,,Z]=point(u,0,v)
  const w=Math.hypot(X-x,Z-z)
  const f=frame((x+X)/2,eave,(z+Z)/2,(X-x)/w,(Z-z)/w)
  f.box(0,-.076,0,w+.022,.155,.087,cream)
  if(i>1)for(const h of [ceiling-.003,eave]){
   face([point(a,h,b),point(u,h,v),point(0,h,0)],h===eave?clay:0xd3ad8b)
  }
  lod(1)
  // En cada segmento corto de la curva cabe una teja.
  if(w<.3){
   for(let j=0;j<5;j++){
    const p=(j,d)=>f.pt(w*.49*Math.cos(j*Math.PI/5),.01+w*.36*Math.sin(j*Math.PI/5)-d*.113,d)
    face([p(j,.1),p(j+1,.1),p(j+1,-.15),p(j,-.15)],clay)
    face([p(j,.1),p(j+1,.1),f.pt(0,-.003,.1)],0x5c3625)
   }
  }else tileLip(f,w,0,clay,false,R)
  lod(0)
 }
}

function interior({plane,box}){
 // Puerta corredera de dos hojas con la persiana a medio bajar.
 const u=1.96,w=1.44,h=y+1.14
 plane(u,h,back+.015,w,2.25,0x423e37)
 for(const s of [-1,1]){
  plane(u+s*.35,h,back+.035,.64,2.16,0x607382,'glass')
  box(u+s*.73,h,back+.061,.063,2.27,.1,cream)
 }
 box(u,h,back+.056,.048,2.21,.06,cream)
 box(u,y+.08,back+.057,w,.11,.14,cream)
 plane(u,y+1.88,back+.115,w,.8,0xe6d6be,'shutter',1.45)
 box(u,y+1.48,back+.117,w,.042,.053,0x978576)
 box(u,y+2.32,back+.093,w+.18,.129,.19,cream)
 box(u-.09,y+.97,back+.09,.03,.164,.062,iron)
 box(.92,y+2.11,back+.086,.134,.219,.138,iron)
 plane(.92,y+2.11,back+.159,.102,.136,0xffe2aa)
}

export function balconZapateros(){
 const [x,,z]=point(0,0,0),f=frame(x,0,z,dx,dz)
 chunk(x,z,5)
 balconyPanels(panel)
 lod(0)
 const {plane,box}=f
 // La reja de entrada empieza justo al lado del bidón.
 const base=drum.top-drum.h
 plane(.981,base+1.22,.014,.691,2.44,0x67452b,'wood',1.95)
 for(const u of [.644,1.327])box(u,base+1.21,.045,.089,2.51,.112,cream)
 box(.984,base+2.47,.05,.79,.12,.143,cream)
 box(.96,base+.048,.094,.81,.11,.193,0xb96d50)
 for(let j=0;j<6;j++){
  const u=.714+j*.107
  rod([u,base+.1,.098],[u,base+2.38,.098],.015)
 }
 for(const h of [.22,1.01,2.31])box(.98,base+h,.096,.63,.022,.031,iron)
 // En el piso alto la bajante sigue pegada a la medianera.
 rod([.069,base-.04,.078],[.069,y,.078],.052,cream)
 rod([.17,y,-.14],[.17,eave,-.14],.052,cream)
 for(const h of [.5,2.5])rod([.069,base+h,.078],[.069,base+h+.049,.078],.061,0x998672)
 rod([.17,y+1.55,-.14],[.17,y+1.6,-.14],.061,0x998672)
 rod([2.04,y+.27,.93],[2.04,y+.23,1.056],.031,0x856041)
 forja()
 alero()
 interior(f)
 bidonZapateros(drumX,base,drumZ,drum.r,drum.h)
 chunk(...houses[152].ctr)
}

export function continuacion(f,L,H,a,b){
 const start=-L+cut,len=2*L-cut
 const [x,y,z]=f.pt(start+len/2,0,0),[X,,Z]=f.pt(L,0,0)
 const rest=frame(x,y,z,2*(X-x)/len,2*(Z-z)/len)
 lod(5)
 wallSkin(rest,a+(b-a)*cut/(2*L),b,H,len/2,brick,'lightBrick',true)
 lod(0)
 rest.box(0,H-.07,.035,len,.14,.212,cream)
 lod(1)
 tileLip(rest,len,H,clay,false,prng(15211))
 lod(0)
 const base=drum.top-drum.h-y,u=-L+1.58
 f.plane(u,base+1.16,.035,2.72,2.34,0x99938c,'shutter',2.52)
 f.box(u,base+2.39,.068,2.9,.13,.171,cream)
 for(const s of [-1,1])f.box(u+s*1.398,base+1.15,.048,.095,2.4,.11,cream)
 f.box(u,base+.075,.084,2.72,.092,.049,iron)
}
