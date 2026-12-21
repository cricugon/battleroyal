import {chunk,face,frame,lod,tint} from './geometry.js'
import {ground} from './world.js'
import {yard,annex,along,flatFaces} from './shared/fair.js'

const wallTop=22.26,shedTop=22.58
const lime=0xfffdf4,maroon=0x511f20,rust=0x863e30,steel=0x8d9594

// Both plans run clockwise. Work from right to left along their edges so
// positive local depth always points into the open air.
function side(a,b){
 const dx=a[0]-b[0],dz=a[1]-b[1],length=Math.hypot(dx,dz)
 const f=frame(b[0],0,b[1],dx/length,dz/length)
 return {...f,length,height:u=>{
  const [x,,z]=f.pt(u,0,0)
  return ground(x,z)
 }}
}

function renderWall(f,l,r,top,base){
 const {pt,height}=f
 const a=base??height(l)-.22,b=base??height(r)-.22
 const strip=(y,z,h,k,lo,hi)=>{
  face([pt(l,y,0),pt(r,z,0),pt(r,k,0),pt(l,h,0)],
   {corners:[lo,lo,hi,hi].map(s=>tint(lime,s))},'plaster',
   [l/2,y/2,r/2,z/2,r/2,k/2,l/2,h/2])
 }
 if(base===undefined){
  strip(a,b,a+.46,b+.46,.41,.88)
  strip(a+.46,b+.46,top-.12,top-.12,.88,1)
 }else strip(a,b,top-.12,top-.12,.72,1)
 strip(top-.12,top-.12,top-.06,top-.06,1,.65)
 f.box((l+r)/2,top-.03,.024,r-l,.06,.048,0xe9e5d7,true)
}

function door(f,x,base,w,h,d,double){
 const {plane,box,rod}=f
 const center=base+h/2
 plane(x,center,d,w,h,0xffffff,'fairDoor')
 for(const s of [-1,1]){
  const u=x+s*(w/2-.028)
  box(u,center,d+.018,.057,h,.061,maroon,true)
 }
 for(const y of [base+.054,base+h-.036])box(x,y,d+.022,w-.11,.072,.054,maroon,true)
 if(double)box(x,center,d+.029,.076,h,.064,0x442123,true)
 lod(0)
 for(const s of double?[-1,1]:[-1]){
  const u=x+s*(w/2-.028)
  for(const y of [base+.36,base+h-.35]){
   box(u-s*.058,y,d+.054,.145,.045,.021,0x542523,true)
   rod(u,y-.074,d+.065,u,y+.074,d+.065,.018,0x482625,6)
  }
 }
 const pull=x+(double?.104:w*.5-.129)
 box(pull,base+.962,d+.033,.055,.176,.045,0x382625,true)
 box(pull-.052,base+.999,d+.069,.138,.022,.035,steel,true)
 lod(4)
}

function vehicleGate(f){
 const x=f.length/2,base=f.height(x)-.02
 const h=wallTop-.344-base,w=f.length-.524
 renderWall(f,0,.262,wallTop)
 renderWall(f,f.length-.262,f.length,wallTop)
 renderWall(f,.262,f.length-.262,wallTop,base+h)
 door(f,x,base,w,h,0,true)
}

function steps(f){
 const {pt,box,rod,plane}=f
 const x=f.length*.54,base=f.height(x)
 const l=x-.82,r=x+.82,top=base+.314,back=-.578,lintel=top+2.106
 renderWall(f,0,l,shedTop)
 renderWall(f,r,f.length,shedTop)
 renderWall(f,l,r,shedTop,lintel)
 // Inset the upper landing and both handrails inside the annex. Only the
 // first nosing projects, within the 91 mm collision strip at the wall.
 for(const u of [l,r])face([pt(u,base,0),pt(u,base,back),pt(u,lintel,back),pt(u,lintel,0)],
  0xdcd9ce,'plaster',[0,0,.31,0,.31,1.3,0,1.3])
 face([pt(l,lintel,back),pt(r,lintel,back),pt(r,lintel,0),pt(l,lintel,0)],0xbab5a8)
 door(f,x,top,r-l,lintel-top,back,false)
 for(let i=0;i<2;i++){
  const h=base+.157*(i+1),d=i?-.212:.068,end=i?back:-.212
  const bottom=i?h-.157:base-.103
  face([pt(l,bottom,d),pt(r,bottom,d),pt(r,h,d),pt(l,h,d)],0xa59884)
  face([pt(l,h,d),pt(r,h,d),pt(r,h,end),pt(l,h,end)],0xd6cfc0,'plaster',[0,0,1,0,1,.21,0,.21])
  if(i===0)for(const u of [l,r])face([pt(u,bottom,0),pt(u,bottom,d),pt(u,h,d),pt(u,h,0)],0xb6ab99)
  box(x,h-.019,d+.008,r-l,.038,.019,0xc3bbac,true)
 }
 lod(0)
 for(const s of [-1,1]){
  const u=x+s*.712
  for(const [d,h] of [[.016,base+.157],[-.416,top]]){
   box(u,h+.015,d,.108,.03,.096,0x63696a)
   rod(u,h,d,u,h+.896,d,.023,steel,7)
  }
  for(const h of [.48,.896]){
   rod(u,base+.157+h,.04,u,top+h,-.416,.024,steel,7)
   rod(u,top+h,-.416,u+s*.108,top+h,-.416,.024,steel,7)
  }
 }
 // Small enamel plaque with a bull's head, without guessed lettering.
 const p=l-.358,y=base+1.764
 box(p,y,.014,.39,.272,.028,maroon,true)
 plane(p,y,.03,.366,.248,lime)
 const mark=(a,b)=>pt(p+a,y+b,.033)
 face([mark(-.032,-.082),mark(.032,-.082),mark(.072,.048),mark(-.072,.048)],maroon)
 for(const s of [-1,1])face([mark(s*.046,.01),mark(s*.109,.038),mark(s*.132,.093),mark(s*.052,.045)],maroon)
 // Wall-mounted service cabinet, tight against the render.
 const u=r+.414
 box(u,base+.802,.036,.448,.602,.072,0x88251e,true)
 plane(u,base+.802,.074,.405,.556,0xb7382d)
 box(u+.148,base+.793,.08,.019,.082,.016,steel,true)
 lod(4)
}

function railing(a,b,h,grille=false){
 const {length:L,rod,box,pt}=side(a,b)
 const n=Math.ceil(L/1.82)
 for(let i=0;i<=n;i++){
  const x=.047+(L-.094)*i/n
  box(x,h+.504,-.102,.058,1.012,.058,rust)
  box(x,h+.032,-.102,.094,.064,.115,0x69382c)
 }
 rod(.022,h+1.009,-.102,L-.022,h+1.009,-.102,.024,0x9b5140,6)
 for(const y of [.182,.547,.906])box(L/2,h+y,-.102,L-.044,.038,.042,rust)
 if(grille)for(let i=0;i<n;i++)for(let j=1;j<=6;j++){
  const x=.047+(L-.094)*(i+j/7)/n
  face([pt(x-.012,h+.182,-.104),pt(x+.012,h+.182,-.104),
   pt(x+.012,h+.906,-.104),pt(x-.012,h+.906,-.104)],0x743c30)
 }
}

export function fairService(){
 const [a,b,c,d]=yard,[p,q,r,s]=annex
 // The taller room cuts through the front of the pen. Stop the exposed
 // render, roof and guardrails at the actual intersections of both plans.
 const crossing=(u,v)=>{
  const offset=([x,z])=>(x-u[0])*(v[1]-u[1])-(z-u[1])*(v[0]-u[0])
  return along(b,c,offset(b)/(offset(b)-offset(c)))
 }
 const left=crossing(s,p),right=crossing(q,r)
 chunk(...b,4)
 for(const f of [side(a,b),side(right,c),side(c,d),side(d,a)])renderWall(f,0,f.length,wallTop)
 for(const f of [side(q,right),side(left,p)])renderWall(f,0,f.length,shedTop)
 for(const f of [side(right,r),side(r,s),side(s,left)])renderWall(f,0,f.length,shedTop,wallTop)
 for(const tri of flatFaces([a,b,left,s,r,right,c,d],wallTop)){
  face(tri,0xd4cabc,'plaster',tri.flatMap(([x,,z])=>[x/2.5,z/2.5]))
 }
 for(const tri of flatFaces(annex,shedTop)){
  face(tri,0xfffcf4,'sheetMetal',tri.flatMap(([x,,z])=>[(.852*x+.524*z)/2.3,(.852*z-.524*x)/3]))
 }
 vehicleGate(side(b,left))
 steps(side(p,q))
 lod(0)
 railing(b,left,wallTop,true)
 railing(right,c,wallTop,true)
 railing(c,d,wallTop)
 railing(d,a,wallTop)
 railing(a,b,wallTop)
 railing(p,q,shedTop,true)
 railing(q,r,shedTop)
 railing(along(a,b,.55),along(d,c,.55),wallTop)
}
