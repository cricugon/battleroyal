import {houses,ground} from './world.js'
import {chunk,face,frame,blob,lod} from './geometry.js'
import {wallSkin} from './exteriors.js'

// Two roofs sharing one footprint. The blue entrance is in the lower wing.
export function fragua(windowBay,doorway){
 const a=houses[183].pts
 chunk(130,-943)
 const lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
 const c=lerp(a[12],a[0],.444)
 const clay=0x9c5e40, white=0xeee9e1, brown=0x4e3b2e
 function building(P,H,K,lower){
  const seg=(A,B)=>{
   const L=Math.hypot(B[0]-A[0],B[1]-A[1]),dx=(B[0]-A[0])/L,dz=(B[1]-A[1])/L
   const f=frame((A[0]+B[0])/2,H,(A[1]+B[1])/2,dx,dz),{pt,box:b,plane:p,rod:r}=f
   const y=x=>{let [a,,c]=pt(x,0,.142);return ground(a,c)-H+.035}
   wallSkin(f,y(-L/2),y(L/2),0,L*.5,white,'plaster',false)
   b(0,0,.076,L+.07,.096,.213,clay)
   if(A===P[0]&&(!lower||A===c)){
    const x=t=>L*(t-.5)
    if(lower){
     doorway(f,x(.204),y(x(.204)),2.932,2.638,0x345884,0xddd4c6,false,true)
     windowBay(f,x(.657),-1.727,1.016,.87,brown,white,false,true,.587)
    }else{
     for(let q=0;q<7;q++){
      let m=x((q+.5)/7),J=y(m)
      if(q===3)continue
      p(m,J+.284,.038,L/7,.96,0xab8760,'rock',1.72)
      b(m,J+.775,.052,L/7,.047,.102,white)
     }
     let m=x(.5)
     doorway(f,m,y(m),1.049,2.261,brown,white)
     for(let u of [.231,.828]){
      let m=x(u)
      windowBay(f,m,-4.498,1.014,1.27,brown,white,false,true,.5,false,0xeae4db)
      windowBay(f,m,-2.16,1.104,1.121,0xd5cfba,white,false,false,u<.4?.99:.67,false,0xe0dace)
     }
     for(let y of [-2.793,-2.838])r(x(.016),y,.103,x(.984),y,.103,.015,brown,5)
     for(let u of [.035,.978])r(x(u),y(x(u))-.046,.114,x(u),-.044,.114,.048,brown,6)
     r(0,-.013,.191,x(1),-.013,.191,.074,brown,7)
    }
   }
  }
  for(let i=0;i<P.length;i++)seg(P[i],P[(i+1)%P.length])
  function tile(V){
    face(V,clay,'tile',V.flatMap(([x,y,z])=>[(x*.61+z*.79)*.37,(z*.61-x*.79)*.37]))
  }
  const pt=(A,h)=>[A[0],h,A[1]]
  let R=pt(lerp(P[0],P[P.length-1],.53),K)
  let T=pt(lerp(P[1],P[2],.54),K)
  tile([pt(P[0],H),pt(P[1],H),T,R])
  tile([pt(P[2],H),pt(P[P.length-1],H),R,T])
  for(let [i,j,r] of [[0,P.length-1,R],[1,2,T]])face([pt(P[i],H),pt(P[j],H),r],white)
 }
 building([a[12],c,a[5],a[10]],40.03,41.85,false)
 building([c,a[0],a[4],a[5]],38.638,39.522,true)
 building([a[4],a[0],a[2],a[3]],38.44,39.37,true)
 building([a[10],a[5],a[8],a[9]],38.563,39.67,true)
}
export function riders(f,L,H,edge){
 const ink=0x2a2929
 const x=edge===1?.018:-L+.259,s=edge===1?.866:.625,y=H-.876
 lod(1)
 const limb=(u,v,U,V,w,t=w)=>f.rod(x+u*s,y+v*s,.095,x+U*s,y+V*s,.095,w*s,ink,6,t*s)
 const ball=(u,v,r,h)=>blob(...f.pt(x+u*s,y+v*s,.095),r*s,h*s,.043,ink)
 ball(0,0,.221,.092)
 limb(-.145,-.013,-.238,.151,.072,.037);ball(-.267,.1,.047,.073)
 limb(.17,.032,.311,-.112,.032,.018)
 for(let t of [-1,1])for(let q of [-1,1]){
  const m=.137*t
  limb(m,0,m+.017*q,-.125,.038,.019)
  limb(m+.017*q,-.125,m+.063*q,-.249,.017,.013)
 }
 ball(.009,.17,edge===1?.048:.079,.121)
 limb(0,.098,-.057,-.083,.037,.021)
 limb(-.057,-.083,-.021,-.177,.022,.015)
 ball(0,.313,.046,.054)
 limb(-.073,.358,.072,.358,.009)
 limb(0,.229,-.142,.177,.019)
 if(edge===1)limb(-.107,-.038,-.163,.595,.009)
 lod(0)
}
