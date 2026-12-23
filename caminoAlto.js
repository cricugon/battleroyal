import {chunk,face,frame,tube,tint,blob,addTex,lod} from './geometry.js'
import {meshHeight,prng,roads,solid} from './world.js'
import {allFences} from './shared/enclosures.js'
import {postesAltos,carteles,elementosAltos,almendro,piedraAlta} from './shared/caminoAlto.js'
import {piedraCamino} from './piedraCamino.js'

const verde=0x2d5943,cal=0xf5f3ed,zocalo=0xd4c4a6
function puerta({box,plane},l){
 for(const s of [-1,1]){
  const u=l*s/4
  box(s*l/2,1.02,0,.24,2.32,.32,cal)
  box(s*l/2,2.19,0,.27,.078,.36,0xe8e5d7)
  box(s*l/2,.196,0,.25,.59,.34,zocalo)
  box(u,.935,0,l/2-.121,1.746,.078,verde)
  plane(u,.942,.041,l/2-.185,1.655,0x43795a,'sheetMetal',1.65)
  box(u,2.054,0,l/2-.126,.062,.086,verde)
  box(u,1.78,0,l/2-.126,.064,.086,verde)
  const n=Math.round(l/.42)
  for(let i=1;i<n;i++)box(s*(l/2-.145)*i/n,1.916,0,.026,.26,.042,verde)
  box(s*.028,1.054,0,.05,2.06,.102,0x244431)
  box(s*(l*.5-.148),1.054,0,.052,2.06,.098,0x31543d)
 }
 lod(0)
 for(const s of [-1,1])for(const h of [.21,1.61]){
  box(s*(l*.5-.133),h,.076,.157,.045,.048,0x273b32)
  box(s*(l*.5-.117),h,.086,.041,.14,.042,0x424539)
 }
 box(.118,.966,.05,.106,.23,.031,0x273832)
 box(.174,1.019,.111,.169,.034,.04,0xc0bda8)
 box(.067,.183,.09,.028,.366,.036,0x76736b)
 box(.01,.17,.086,l-.25,.038,.019,0x36563f)
}
function tapias(){
 for(const {pts,camino,height} of allFences){
  if(camino!=='tapia'&&camino!=='porton')continue
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[X,Z]=pts[i],l=Math.hypot(X-x,Z-z),dx=(X-x)/l,dz=(Z-z)/l
   const a=(x+X)*.5,b=(z+Z)*.5
   chunk(a,b,4)
   if(camino==='porton'){puerta(frame(a,meshHeight(a,b),b,dx,dz),l);continue}
   const {box,pt}=frame(x,0,z,dx,dz)
   const n=Math.ceil(l/1.76)
   for(let j=0;j<n;j++){
    const u=j*l/n,v=(j+1)*l/n
    const base=meshHeight(x+u*dx,z+u*dz),end=meshHeight(x+v*dx,z+v*dz)
    for(const s of [-1,1]){
     const panel=(h,H,d,color)=>face([pt(u,base+h,s*d),pt(v,end+h,s*d),pt(v,end+H,s*d),pt(u,base+H,s*d)],color,'plaster',[0,0,1,0,1,1,0,1])
     panel(-.16,.495,.118,zocalo)
     panel(.49,height,.11,cal)
     panel(height-.025,height+.042,.14,0xe1dfd3)
    }
    const p=(u,y,s)=>pt(u,y+height+.042,s*.14)
    face([p(u,base,1),p(v,end,1),p(v,end,-1),p(u,base,-1)],0xefece0)
   }
   for(const u of [0,l]){
    const y=meshHeight(x+u*dx,z+u*dz)
    box(u,y+1,0,.055,height+.045,.224,cal)
    box(u,y+.19,0,.06,.612,.244,zocalo)
   }
   if(x>108&&x<110){
    const y=meshHeight(x+.67*dx,z+.67*dz)
    box(.67,y+1.23,.135,.53,.44,.083,0xe8e6e2)
    box(.67,y+1.32,.182,.394,.033,.014,0x555046)
    box(.51,y+1.16,.182,.025,.025,.012,0x777777)
   }
  }
 }
}
function tendido(){
 let last
 for(const [x,z,dx,dz,madera] of postesAltos){
  const y=meshHeight(x,z),{rod,box,pt}=frame(x,y,z,dx,dz)
  chunk(x,z,4)
  if(madera)rod(0,-.17,0,0,5.84,0,.122,0x896948,8,.084)
  else{
   box(0,3.136,0,.181,6.56,.199,0xb7b5af)
   box(0,.039,0,.373,.241,.413,0xbfb9ab)
   for(const h of [5.45,5.91,6.17])box(0,h,0,.194,.06,.225,0x555652)
   rod(.06,5.42,0,.62,5.96,0,.035,0x6a6d6c)
   rod(.62,5.96,0,1.23,6.12,0,.035,0x7e8181)
   box(1.34,6.122,0,.55,.106,.23,0x7f8583)
   box(1.38,6.055,0,.4,.041,.18,0xf6efda)
   lod(0)
   for(let h=.42;h<5.4;h+=.39)for(const d of [-1,1])box(0,h,d*.101,.024,.044,.006,0x686967)
  }
  const top=pt(0,madera?5.67:6.16,0)
  if(last){
   const len=Math.hypot(last[0]-x,last[2]-z),n=Math.ceil(len/2.5)
   const sag=Math.min(.99,len*.028)
   let p=last
   chunk((x+last[0])/2,(z+last[2])/2,4)
   for(let j=1;j<=n;j++){
    const t=j/n,q=last.map((v,k)=>v+(top[k]-v)*t)
    q[1]-=4*t*(1-t)*sag
    tube(p,q,.013,.013,0x302c28,3);p=q
   }
  }
  last=top
 }
}
// Panel de madera a la entrada de la pista. El croquis sigue los dos
// caminos reales y se puede leer tanto a pie como desde el vehículo.
function cartel(){
 addTex('sendaCuadras',512,256,(g,w,h)=>{
  g.fillStyle='#ded9b8';g.fillRect(0,0,w,h)
  g.fillStyle='#274d3d';g.fillRect(0,0,w,64)
  g.font='32px Cond';g.fillStyle='#fff9de';g.fillText('ROBLEDO   /   CAMINO ALTO',20,44)
  g.fillStyle='#314c37';g.font='34px Cond'
  for(const [i,t] of ['Calle Mayor','Las cuadras','La Bolea'].entries())g.fillText(t,28,119+i*50)
  g.beginPath();g.moveTo(420,232);g.lineTo(459,93);g.moveTo(420,232)
  g.lineTo(321,138);g.lineTo(305,95);g.strokeStyle='#aa7540';g.lineWidth=9;g.stroke()
  for(const [x,y] of [[459,93],[321,138],[305,95],[420,232]]){
   g.beginPath();g.arc(x,y,10,0,Math.PI*2);g.fillStyle=y>200?'#ad3825':'#3e5a48';g.fill()
  }
  g.font='19px Cond';g.fillText('Estás aquí',315,232)
 })
 for(const [x,z,dx,dz] of carteles){
  const {box,plane,pt}=frame(x,meshHeight(x,z),z,-dx,-dz)
  chunk(x,z,0)
  for(const s of [-1,1]){
   box(.65*s,.862,0,.115,1.99,.108,0x64472f)
   box(.65*s,1.282,0,.121,.9,.154,0x59402e)
   face([pt(-.9,1.83,0),pt(.9,1.83,0),pt(.9,1.71,.32*s),pt(-.9,1.71,.32*s)],0x7c5e40)
  }
  box(0,1.3,0,1.284,.707,.069,0x594732)
  plane(0,1.3,.037,1.167,.584,0xffffff,'sendaCuadras')
 }
}
function arbolSeco(){
 const [x,z]=almendro,base=meshHeight(x,z),r=prng(299)
 chunk(x,z,4)
 const p=[x-.31,base+.93,z+.19],q=[x-.1,base+1.64,z+.06]
 tube([x,base-.17,z],p,.284,.209,0x6c5a45,8)
 tube(p,q,.209,.183,0x504539,8)
 function rama(o,a,h,l,w,k){
  const t=[o[0]+Math.cos(a)*l,o[1]+h,o[2]+Math.sin(a)*l]
  tube(o,t,w,w*.56,tint(0x665648,.69+r()*.63),k>1?5:3)
  if(k===0)return
  for(let n=0;n<2;n++)rama(t,a+(n?1:-1)*(.18+r()*1.14),h*.65+.26*(r()-.47),l*(.45+r()*.52),w*.56,k-1)
 }
 for(let i=0;i<8;i++)rama(q,i*2.39,.51+r()*1.26,.34+r(),.065+r()*.054,4)
}
// Vegetación baja, tomillos y cantos sueltos. Evitar el centro de las
// rodadas y mantener despejadas las puertas y la calzada de Mayor.
function cunetas(){
 const r=prng(72083)
 function mata(x,z,s){
  const y=meshHeight(x,z)-.019,tono=r()<.56?0x919945:0xc6ac63
  for(let i=0;i<9;i++){
   const a=2.4*i+r(),dx=Math.sin(a)*s,dz=Math.cos(a)*s,h=(.51+.7*r())*s
   const u=x+dx*.48,v=z+dz*.48
   face([[u-.077*dz,y,v+.077*dx],[u+.077*dz,y,v-.077*dx],[u+dx*.7+.02,y+h,v+dz*.69]],tint(tono,.55+.58*r()))
  }
 }
 for(const i of [37,68]){
  const pts=roads[i].pts
  for(let j=i===37?1:pts.length-3;j<pts.length;j++){
   const [x,z]=pts[j-1],[X,Z]=pts[j],len=Math.hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len
   for(let t=2;t<len-1;t+=.161+r()*.48){
    const d=(r()<.5?1:-1)*((i===37?1.37:2.01)+r()*.94)
    const a=x+t*dx-dz*d,b=z+t*dz+dx*d
    chunk(a,b,1)
    if(r()<.73){
     const n=1+Math.floor(r()*5)
     for(let k=0;k<n;k++)mata(a+(r()-.5)*.49,b+(r()-.5)*.51,.06+r()*.149)
    }
    else{
     const s=.044+r()*.105
     blob(a,meshHeight(a,b),b,s,s*.57,s*.88,tint(0xb9ab93,r()*.65+.55),0,.19,r)
    }
    if(i===37&&j>1&&r()<.4){
     for(let k=0;k<3;k++)mata(x+t*dx+(r()-.5)*.31,z+t*dz+(r()-.5)*.44,.072+r()*.08)
    }
   }
  }
 }
 // Pequeños afloramientos calizos entre la hierba de las eras.
 for(const [x,z,w,d] of [[-16,-701,36,47],[36,-699,23,29],[71,-698,22,25],[45,-573,21,17]]){
  for(let i=0;i<36;i++){
   const a=x+r()*w,b=z+r()*d
   chunk(a,b,0)
   for(let j=0;j<4;j++){
    const u=a+r()*1.27,v=b+r()*.84,s=.06+r()*.19
    if(j<2)blob(u,meshHeight(u,v)-.04,v,s*1.41,s*.76,s,tint(0xa3967d,.48+.65*r()),0,.29,r)
    mata(u+.28,v,s*1.08)
   }
  }
 }
}
export function caminoAlto(scene){
 for(const [x,z,r] of elementosAltos)solid(x,z,r)
 piedraCamino(scene,piedraAlta)
 tapias()
 tendido()
 cartel()
 arbolSeco()
 cunetas()
}
