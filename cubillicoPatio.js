import {chunk,frame,face,blob,lod,tube} from './geometry.js'
import {meshHeight,solid,prng} from './world.js'
import {cubillicoMesh,yardPosts} from './shared/cubillicoPatio.js'

function jamb([x,z],left){
 const y=meshHeight(x,z)
 chunk(x,z,4)
 const {box,rod,plane,pt}=frame(x,y,z,left?.974:.854,left?.227:.52)
 const brick=left?0xb1574c:0x984338
 box(0,.965,0,.49,2.22,.44,brick)
 box(0,2.08,0,.524,.071,.478,0xc97961)
 box(0,2.125,0,.51,.034,.465,0xdeaa8c)
 lod(0)
 plane(0,1.02,.221,.49,2.107,brick,'old',2.24)
 plane(0,.08,.223,.48,.16,0x96463b,'plaster')
 if(left){
  // Remate de barro y desconchones en el paño que mira al callejón.
  rod(0,2.136,0,0,2.275,0,.079,0xaa3931,9,.124)
  rod(0,2.27,0,0,2.305,0,.14,0xc94b36,9)
  rod(0,2.306,0,0,2.311,0,.109,0x56372c,9)
  const R=prng(212)
  for(let i=0;i<16;i++){
   const a=R()*.38-.19,b=.14+R()*.79,r=.012+.028*R()
   face([pt(a-r,b,.225),pt(a,b+r,.225),pt(a+.68*r,b+.61*r,.225),pt(a+r,b-r,.225)],0xd6b296)
  }
 }else{
  // Caja y tubo de acometida, pegados al murete.
  box(.315,.62,.238,.32,.49,.162,0x514138)
  plane(.315,.62,.321,.289,.458,0xcac6b6)
  box(.406,.62,.337,.018,.062,.032,0x645e52)
  rod(.28,0,.256,.28,.4,.256,.033,0x727d84)
  rod(.38,0,.256,.38,.4,.256,.019,0x4a6179)
 }
}

function lamp([x,z]){
 const y=meshHeight(x,z)
 chunk(x,z,4)
 const {pt,box,rod}=frame(x,y,z,.91,.415)
 const steel=0x747979
 rod(0,0,0,0,6.32,0,.089,steel,9,.045)
 rod(0,.08,0,0,.64,0,.113,0x62645f,9,.094)
 rod(0,.64,0,0,1.28,0,.093,0x9b8270,8)
 rod(0,5.47,0,.92,6.12,0,.049,steel)
 rod(.92,6.12,0,1.37,6.28,0,.046,steel)
 rod(1.37,6.28,0,1.88,6.32,0,.045,steel)
 blob(...pt(1.98,6.33,0),.516,.121,.223,0x85918a,1)
 blob(...pt(1.98,6.252,0),.431,.093,.198,0xebead6,1)
 lod(0)
 box(.014,5.04,.087,.164,.25,.097,0xc0b29f)
 for(const h of [.72,1.26,4.87,5.17,5.44])rod(0,h,0,0,h+.047,0,h>2?.079:.099,0x473d34)
 // Acometida aérea hacia el alero de la casa baja.
 const cable=t=>pt(-1.32*t,6.29-3.98*t-.47*Math.sin(t*Math.PI),-8.06*t)
 for(let i=0;i<9;i++)tube(cable(i/9),cable((i+1)/9),.012,.012,0x372d29,5)
}

function firewood([x,z]){
 const y=meshHeight(x,z),R=prng(216)
 chunk(x,z)
 const {rod}=frame(x,y,z,.89,.456)
 for(let i=0;i<4;i++)for(let j=0;j<7-i;j++){
  const a=(j-3+i*.5)*.167,h=.057+.132*i,r=.068+.019*R(),d=.28+.13*R()
  rod(a,h,-.33,a,h,d,r,0x644232,7,r*.94)
  rod(a,h,d,a,h,d+.009,r*.8,R()<.5?0xc5915d:0xdaa66b)
 }
}

export function cubillicoPatio(){
 for(const [x,z,r] of yardPosts)solid(x,z,r)
 jamb(yardPosts[0],true)
 jamb(yardPosts[1],false)
 lamp(yardPosts[2])
 firewood(yardPosts[3])
 // Tornapuntas en los cambios de dirección, en el plano de la malla.
 for(const i of [1,4,7,10,15,17,20,23]){
  const [x,z]=cubillicoMesh[i]
  chunk(x,z)
  for(const j of [i-1,i+1]){
   const [a,b]=cubillicoMesh[j],t=1.13/Math.hypot(a-x,b-z)
   const X=x+(a-x)*t,Z=z+(b-z)*t
   tube([x,meshHeight(x,z)+1.62,z],[X,meshHeight(X,Z)+.12,Z],.029,.029,0x52645a,6)
  }
 }
}
