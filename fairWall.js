import {chunk,face,frame,lod,tint} from './geometry.js'
import {ground,prng} from './world.js'
import {cypress} from './cypress.js'
import {fairLayout,meshTop,pierTop,sill} from './shared/fairWall.js'

const ochre=0xffd34e,stone=0xfffcf4,steel=0x8c9391,paint=0x626e6b
const shaded=(colour,lo,hi)=>({corners:[lo,lo,hi,hi].map(v=>tint(colour,v))})

// The sports court supplies the same double-sided diamond wire material.
// Keep the spacing of the links fixed even on the short angled returns.
function mesh({pt},l,r,a,b,h){
 const u=(r-l)/.30,v=h/.338
 face([pt(l,a,0),pt(r,b,0),pt(r,b+h,0),pt(l,a+h,0)],0x949e9c,'cyclone',
  [0,0,u,0,u,v,0,v])
}

function pier({x,y,z,dx,dz}){
 chunk(x,z,4)
 const {pt,box}=frame(x,y,z,dx,dz)
 const top=pierTop-.1
 const corners=[[-1,-1],[-1,1],[1,1],[1,-1]]
 const square=(r,h)=>corners.map(([u,v])=>pt(u*r,h,v*r))
 const base=square(.15,-.18),shaft=square(.15,top)
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  face([base[i],base[j],shaft[j],shaft[i]],shaded(ochre,.59,1.02),
   'fairRender',[0,0,.174,0,.174,1.32,0,1.32])
 }
 box(0,.026,0,.322,.162,.322,tint(ochre,.61))
 box(0,top-.014,0,.318,.028,.318,0xcca34b)
 box(0,top+.033,0,.38,.066,.38,stone)
 // Pitched arris above the projecting edge of the white capstone.
 const rim=square(.19,top+.066),cap=square(.16,pierTop)
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  face([rim[i],rim[j],cap[j],cap[i]],stone)
 }
 face(cap,stone)
}

function wall(f,L,y,R){
 const {pt,rod}=f
 const bottom=sill-.066
 // Slightly darken the foot of the render and the overhang beneath the sill.
 for(const s of [-1,1]){
  const l=s<0?L:0,r=L-l,d=s*.123
  for(const [a,b,lo,hi] of [[-.19,.12,.34,.86],[.12,bottom-.048,.86,1],[bottom-.048,bottom,1,.65]]){
   face([pt(l,y(l)+a,d),pt(r,y(r)+a,d),pt(r,y(r)+b,d),pt(l,y(l)+b,d)],
    shaded(ochre,lo,hi),'fairRender',[l/2,a/2,r/2,a/2,r/2,b/2,l/2,b/2])
  }
 }
 // The joints between individual stones sit over a thin grey mortar bed.
 face([pt(0,y(0)+bottom,.12),pt(L,y(L)+bottom,.12),pt(L,y(L)+bottom,-.12),pt(0,y(0)+bottom,-.12)],0x958a77)
 const count=Math.round((L-.3)/.74)
 for(let i=0;i<count;i++){
  const u=.149+(L-.298)*i/count,v=.149+(L-.298)*(i+1)/count-.006
  const colour=tint(stone,.91+R()*.09)
  for(const s of [-1,1]){
   const a=s>0?u:v,b=s>0?v:u,d=.149*s
   face([pt(a,y(a)+bottom,d),pt(b,y(b)+bottom,d),pt(b,y(b)+sill,d),pt(a,y(a)+sill,d)],shaded(colour,.68,1))
  }
  face([pt(u,y(u)+sill,.149),pt(v,y(v)+sill,.149),pt(v,y(v)+sill,-.149),pt(u,y(u)+sill,-.149)],colour)
 }
 mesh(f,.14,L-.14,y(.14)+sill,y(L-.14)+sill,meshTop-sill)
 rod(.12,y(.12)+meshTop,0,L-.12,y(L-.12)+meshTop,0,.014,steel,5)
 lod(0)
 for(const h of [.755,1.417]){
  rod(.14,y(.14)+h,0,L-.14,y(L-.14)+h,0,.0056,paint,4)
 }
 lod(4)
}

function gate(f,L,y){
 const {box,rod}=f
 for(const s of [-1,1]){
  const hinge=s<0?.207:L-.207,latch=L*.5+s*.036
  const a=Math.min(hinge,latch),b=Math.max(hinge,latch)
  mesh(f,a,b,y(a)+.082,y(b)+.082,meshTop-.107)
  for(const u of [hinge,latch])box(u,y(u)+1.069,0,.052,meshTop-.058,.068,paint)
  for(const h of [.089,1.01,meshTop-.025]){
   rod(a,y(a)+h,0,b,y(b)+h,0,.031,paint,6)
  }
  rod(hinge,y(hinge)+.1,-.027,latch,y(latch)+2.04,-.027,.017,steel,5)
  lod(0)
  for(const h of [.261,1.798]){
   box(hinge+s*.053,y(hinge)+h,0,.109,.074,.061,steel)
   rod(hinge+s*.041,y(hinge)+h-.079,.024,hinge+s*.041,y(hinge)+h+.079,.024,.022,paint,7)
  }
  lod(4)
 }
 const mid=L*.5,h=y(mid)
 box(mid,h+1.068,.046,.202,.134,.03,paint)
 box(mid+.07,h+1.08,.087,.18,.025,.048,steel)
 rod(mid-.061,h+.03,.044,mid-.061,h+.39,.044,.014,steel,6)
}

function shrubs(R){
 // Short groups on the lawn leave the gate, parasols and pool in view.
 for(const [x,z,n] of [[-158.9,-1002.04,5],[-126.08,-1001.28,6]]){
  const f=frame(x,0,z,-.99635,-.08536)
  for(let i=0;i<n;i++){
   const u=1.04*i,[a,,b]=f.pt(u,0,.51)
   cypress(f,u,ground(a,b),.51,.76+.145*R(),.646,.384,R,true)
  }
 }
}

export function fairWall(){
 const R=prng(42063),{posts,bays}=fairLayout(ground)
 for(const post of posts)pier(post)
 for(const {start:a,end:b,length:L,dx,dz,gate:isGate} of bays){
  chunk((a.x+b.x)*.5,(a.z+b.z)*.5,4)
  const f=frame(a.x,0,a.z,dx,dz),y=u=>a.y+(b.y-a.y)*u/L
  if(isGate)gate(f,L,y)
  else wall(f,L,y,R)
 }
 shrubs(R)
}
