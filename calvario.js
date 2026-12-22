import {barrier,ground,meshHeight,prng} from './world.js'
import {blob,chunk,face,frame,lod,tint} from './geometry.js'
import {overhead} from './exteriors.js'
import {hojasHiedra} from './arboledaN322.js'
import {cruz,hilada,ladrillos,acopios,banco,obstaculosEra} from './shared/calvario.js'
import lamps from './geo/streetLamps.json'

function monumento(){
 const {x,z,dx,dz,half,rise}=cruz
 chunk(x,z,4)
 const {pt,box}=frame(x,meshHeight(x,z)+rise,z,dx,dz)
 const cap=half+.028
 box(0,-.55,0,2*half,1,2*half,0xeee9e0)
 box(0,-.039,0,2*cap,.075,2*cap,0xc0ad95)
 face([pt(-cap,0,-cap),pt(cap,0,-cap),pt(cap,0,cap),pt(-cap,0,cap)],0xddcdb3,'plaster',[0,0,2,0,2,2,0,2])
 // El aparejo cambia de sentido en cada hilada. El núcleo de mortero
 // mantiene la silueta cuando dejan de dibujarse las piezas individuales.
 const rand=prng(482),brick=0xc56b49
 for(const [a,n,w,d] of ladrillos){
  lod(4)
  box(0,(a+n*.5)*hilada,0,w-.017,n*hilada-.002,d-.017,0x9a5945)
  lod(0)
  for(let j=0;j<n;j++){
   const height=hilada*(a+j+.5)
   const headers=(a+j)%2===1&&w>.3
   const nx=headers?Math.round(w/.123):Math.max(1,Math.round(w/.245))
   const nz=headers?Math.round(d/.23):Math.max(1,Math.round(d/.127))
   const left=-w/2,back=-d/2
   for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){
    if(i&&i<nx-1&&k&&k<nz-1)continue
    box(left+(i+.5)*w/nx,height,back+(k+.5)*d/nz,
     w/nx-.008,hilada-.009,d/nz-.008,tint(brick,.76+.42*rand()))
   }
  }
 }
 box(0,40*hilada+.019,0,.242,.04,.183,0xa99a85)
 lod(1)
 for(let i=0;i<38;i++){
  const a=i*2.4,r=.68+rand()
  blob(...pt(Math.cos(a)*r,-.002,Math.sin(a)*r),.023+rand()*.041,.006,.02,0xb7a58d)
 }
 lod(0)
}

export function posteMayor(x,z){
 const {box,rod}=frame(x,ground(x,z),z,.92,-.392)
 box(0,3.32,0,.215,6.94,.18,0xbab9af)
 for(let i=0;i<12;i++){
  const y=1.64+.423*i
  for(const s of [-1,1]){
   box(0,y,.09*s,.094,.155,.009,0x555551)
   box(0,y-.078,.094*s,.106,.017,.024,0xd1cdc0)
  }
 }
 rod(.12,1.51,0,.12,6.78,0,.015,0x403f40,4)
 box(0,1.29,-.093,.138,.18,.012,0xe6e1d6)
}

function materiales(){
 for(const [i,[x,z,r,w,d,h]] of acopios.entries()){
  chunk(x,z,4)
  const {box,rod,pt}=frame(x,meshHeight(x,z),z,Math.cos(r),Math.sin(r))
  if(i===0){
   box(0,h/2-.15,0,w,h+.22,d,0xa48d76)
   for(const s of [-1,1]){
    const a=pt(-w/2,-.37,s*d/2),b=pt(w/2,-.37,s*d/2)
    face([a,b,pt(w/2,h,s*d/2),pt(-w/2,h,s*d/2)],0xb4a38c,'rock',[0,0,2.4,0,2.4,.51,0,.51])
   }
   box(0,h-.043,0,w+.09,.086,d+.09,0xb4a28d)
   continue
  }
  if(i===1){
   for(const a of [-2,2])box(a,.056,0,.22,.21,d,0x856548)
   for(let j=0;j<4;j++)for(let k=0;k<5-j;k++){
    const v=(k-(4-j)/2)*.404,y=.34+j*.347
    const l=w/2-(k%2?.13:0)
    rod(-l,y,v,l,y,v,.198,j%2?0xb15b3e:0xc46645,12)
    for(const s of [-1,1])rod(s*l,y,v,s*(l+.012),y,v,.165,0x482a20,12)
   }
  }else{
   for(let j=-1;j<2;j++)box(0,.034,j*d*.39,w,.171,.12,0x76513b)
   box(0,.13,0,w,.065,d,0x906f50)
   const n=Math.round(w/.4)
   for(let j=0;j<5;j++)for(let k=0;k<n;k++){
    const a=w*((k+.5)/n-.5)
    box(a,.16+(j+.5)*(h-.16)/5,0,w/n-.013,(h-.16)/5-.011,d, (j+k)%3?0xb3ada3:0x9b9792)
    if(j===4)for(const u of [-.09,.09])box(a+u,h,0,.116,.005,.72*d,0x4c4844)
   }
  }
 }
}

function solar(){
 const rand=prng(3301)
 hojasHiedra()
 chunk(164,-761)
 // Zarzas junto a la piedra del fondo y junto al paño de bloques.
 for(const [x,z,r] of [[167,-766.4,1.48],[169.2,-764.7,1.25],[170.8,-757.4,1.6],
  [165.4,-752.3,1.53],[163.8,-751.81,1.18],[161.46,-752.41,.7]]){
  const {rod,pt}=frame(x,meshHeight(x,z),z)
  for(let j=0;j<11;j++){
   const t=j*2.4,u=Math.sin(t)*r*rand(),v=Math.cos(t)*r*rand(),h=r*(.4+rand()*.48)
   rod(0,0,0,u,h,v,.029,0x614d39,4,.008)
   // Brotes superpuestos en varias direcciones para abrir huecos en la mata.
   for(let k=0;k<6;k++){
    const a=t+2.4*k,du=.32*r*Math.cos(a),dv=.32*r*Math.sin(a)
    const b=h*(.88+rand()*.35)
    const p=(s,y)=>pt(u+du*s,y,v+dv*s)
    face([p(-1,b),p(1,b),p(1,b-r*.61),p(-1,b-r*.61)],tint(0xf8db82,.64+.71*rand()),'brote',[0,0,1,0,1,1,0,1])
   }
  }
 }
 const [x,z,dx,dz]=banco
 const {box,rod}=frame(x,meshHeight(x,z),z,dx,dz)
 for(const a of [-.73,.73]){
  for(const b of [-.19,.19])rod(a,-.08,b,a,.4,b,.029,0x4f4f4c,6)
  rod(a,.4,-.19,a,.94,-.29,.032,0x474948,6)
  box(a,.37,0,.052,.043,.54,0x585352)
 }
 for(let j=0;j<3;j++){
  box(0,.423,j*.162-.162,1.89,.058,.15,0x987555)
  box(0,.613+j*.14,-.214-j*.026,1.89,.12,.046,0xac8a69)
 }
 lod(1)
 for(let j=0;j<74;j++){
  const t=rand(),x=152.84+t*8.46+rand()*.62,z=-756.37+t*6.2-rand()*.72
  const r=.08+.21*rand()
  blob(x,meshHeight(x,z)+r*.45,z,r,r*.79,r*.89,tint(0xceae8a,.55+.62*rand()),0,.24,rand)
 }
 // Grava y matas bajas, dejando libres las rodadas en la explanada.
 for(const [a,b,w,d] of [[160,-760,5,4],[131,-693,3.91,4.27],[135,-674,5.08,4.43],[149,-686,4,8]]){
  chunk(a,b,1)
  for(let j=0;j<142;j++){
   const x=a+w*(2*rand()-1),z=b+d*(2*rand()-1),y=meshHeight(x,z),r=.02+rand()*.084
   if(j%4===0){
    for(let k=0;k<5;k++){
     const l=x+rand()*.16,v=z+rand()*.19
     face([[l,y-.02,v],[l+.044,y-.02,v+.037],[l+.15*rand()-.06,y+r*2,v+.067]],k%2?0x989351:0x7d843d)
    }
   }else blob(x,y,z,r,.46*r,r*.83,tint(0xc3a17f,.52+.72*rand()))
  }
 }
 lod(0)
}

export function calvario(){
 monumento()
 materiales()
 solar()
 obstaculosEra({barrier,meshHeight})
 const [mayor,curva,portada,solarBajo,piedra,final,talud]=lamps.filter(p=>p[2]==='fragua')
 for(const [[x,z],[u,v]] of [[mayor,talud],[portada,solarBajo],[solarBajo,curva],[curva,piedra],[piedra,final]]){
  overhead(x,z,u,v,5.62,1)
 }
}
