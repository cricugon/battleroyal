import {blob,face,frame,lod,tint} from './geometry.js'
import {prng,meshHeight} from './world.js'
import {shade} from './surfaces.js'
import {tileLip} from './exteriors.js'
import {cypress} from './cypress.js'

// Subiendo del puente, el lado que da a la calle es -Z local. La tapia
// encalada y su puerta peatonal terminan en la medianera de piedra.
function tapia({pt,box,plane},L,base,h,c,last){
 const A=base(-L),B=base(L),top=u=>h+(A+B)/2+u*(B-A)/(2*L)
 for(const s of [-1,1]){
  const u=-s*L,v=-u,y=base(u)-.15,Y=base(v)-.15
  face([pt(u,y,.105*s),pt(v,Y,.105*s),pt(v,top(v),.105*s),pt(u,top(u),.105*s)],
   shade(c,[.59,.59,1.05,1.05]),'plaster',[0,0,L*.72,0,L*.72,1,0,1])
  face([pt(u,y,-.105),pt(u,y,.105),pt(u,top(u),.105),pt(u,top(u),-.105)],c)
 }
 const lip=(x,y,d)=>pt(-x,top(-x)+y,.135-d)
 face([lip(-L,0,0),lip(L,0,0),lip(L,0,.3),lip(-L,0,.3)],0xb78060)
 lod(1)
 tileLip({pt:lip},2*L,0,0xb86c43,false,prng(731))
 lod(4)
 if(!last)return
 const x=L-.93,y=base(x)
 plane(x,y+1,-.109,1.08,2.14,0x524e44)
 box(x,y+1,-.119,.99,2.06,.018,0xc0b5a4)
 for(const d of [-.57,.57])box(x+d,y+1,-.154,.1,2.27,.102,0xe7ded1)
 box(x,y+2.118,-.154,1.24,.11,.102,0xf5ebd8)
 box(x+.39,y+.982,-.164,.158,.031,.072,0x635a51)
}

// Dos hojas de chapa galvanizada plegada en horizontal. Las caras de
// cada nervio siguen la pendiente hasta la pilastra de bloque del giro.
function chapa({pt,box},L,base,h,c,last){
 const A=base(-L),B=base(L),step=(h+.088)/11
 const fold=(y,d,Y,D,color)=>face([
  pt(-L,A+y,d),pt(L,B+y,d),pt(L,B+Y,D),pt(-L,A+Y,D)
 ],color)
 for(let i=0;i<11;i++){
  const y=h-i*step
  fold(y,-.068,y-.03,-.103,0xf5f7f7)
  fold(y-.03,-.103,y-.065,-.103,0xaab8c2)
  fold(y-.065,-.103,y-.095,-.068,0x737e85)
  fold(y-.095,-.068,y-step,-.068,tint(c,i>8?.87:1.04))
 }
 fold(h,.068,h,-.068,0xdbe0e2)
 fold(h,.068,-.088,.068,0x9ca5a9)
 for(const d of [-1,1]){
  const x=d*L,y=base(x)
  box(x,y+h/2-.061,0,.084,h+.122,.208,0x818c91)
 }
 if(last){
  // La pilastra de bloque tapa el encuentro de las dos chapas.
  box(-L,A+h/2-.048,0,.602,h+.096,.346,0xc7c3bb)
  for(const s of [-1,1])face([
   pt(-L-.301,A-.096,.174*s),pt(-L+.301,A-.096,.174*s),
   pt(-L+.301,A+h,.174*s),pt(-L-.301,A+h,.174*s)
  ],0xf7f4ed,'cinder',[0,0,.36,0,.36,1.38,0,1.38])
  box(-L,A+h,0,.624,.038,.368,0xe6e1d6)
  // Las dos puntas de la conífera asoman detrás de la medianera.
  const x=-29.25,z=-966.25,f=frame(x,meshHeight(x,z),z),R=prng(4282)
  cypress(f,0,0,0,9.12,1.49,1.36,R)
  cypress(f,-.74,0,1.75,7.88,1.37,1.58,R)
 }
 lod(1)
 const R=prng(last?713:813)
 for(let i=0;i<4;i++){
  const x=(i/3-.5)*(2*L-.81),y=(A+B)/2+x*(B-A)/(2*L)+h
  for(let j=0;j<10;j+=2)box(x,y-j*step-.047,-.109,.021,.021,.017,0x56646c)
 }
 for(let i=0;i<26;i++){
  const u=(R()-.5)*2*L,[x,,z]=pt(u,0,-.165-R()*.16),r=.012+R()*.044
  blob(x,meshHeight(x,z),z,r*2,r,r,i%6?0xb69b77:0x738348,0,.25,R)
 }
 lod(4)
}

export function solarMayor(q,f,len,base,last){
 const build=q.solarMayor==='chapa'?chapa:tapia
 build(f,len/2,base,q.height,q.color,last)
}
