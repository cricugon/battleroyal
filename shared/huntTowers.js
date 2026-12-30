import {vegaHeight} from './vega.js'

// Todas miran al oeste, hacia los claros al otro lado de la vereda alta.
// En metros desde el centro del piso. Se sube en dirección -Z.
const X=1.7,Z=1.55,gate=.94,steps=18,tread=.31,foot=Z+steps*tread
const roofX=2.1,roofZ=2,peak=3.32,slope=.255
export const huntTowers=[[4039,-4054],[4035,-4376],[4037,-4750],[4036,-5002],[4039,-5329]]
 .map(([x,z],i)=>{
  // También ha de caber un salto bajo la viga en el lado alto del monte.
  const entryZ=z+foot,ground=vegaHeight(x,entryZ)
  let y=ground+3.48
  for(let dz=-Z;dz<=Z;dz+=.25)y=Math.max(y,vegaHeight(x+1.24,z+dz)+2.93)
  return {id:i+1,x,z,y,entryZ,rise:y-ground}
 })

export function huntTowerFootprint(x,z,margin=0,depth=margin){
 return huntTowers.some(t=>{
  const u=Math.abs(x-t.x),v=z-t.z
  return u<X+margin&&Math.abs(v)<Z+depth||u<gate+margin&&v>=Z&&v<foot+depth
 })
}

export function towerClearance(x,z){
 return x>4000&&huntTowers.some(t=>{
  const u=t.x-x,v=z-t.z
  return u> -5.8&&u<34&&v> -6-Math.max(0,u)*.32&&v<11+Math.max(0,u)*.18
 })
}

export function towerRoofY(t,x,z){
 const u=Math.abs(x-t.x)
 if(u<=roofX&&Math.abs(z-t.z)<=roofZ)return t.y+peak-u*slope+.09
}

const support=(t,v)=>t.y-t.rise*Math.max(0,v-Z)/(foot-Z)
export function onHuntTower(p,platformOnly=false){
 if(!p||p.vehicle)return false
 return huntTowers.some(t=>{
  const u=Math.abs(p.x-t.x),v=p.z-t.z
  return (u<X&&Math.abs(v)<=Z||!platformOnly&&u<gate&&v>Z&&v<foot)&&
   Math.abs((p.deck??p.y)-support(t,v))<.15
 })
}

// false es una barrera, null conserva el suelo natural. El piso superior
// solo se alcanza por el extremo inferior de la escalera. Usar deck, igual
// que en la obra, permite caminar bajo el puesto y volver al nivel guardado.
export function towerStep(p,x,z,r){
 const high=p.deck!=null
 if(!high&&(x<4032||x>4042))return null
 for(const t of huntTowers){
  const u=Math.abs(x-t.x),v=z-t.z
  if(u>X+1||v< -Z-1||v>foot+1)continue
  const edge=r+.1
  if(high){
   if(u<X-edge&&Math.abs(v)<Z-edge)return t.y
   if(u<gate-edge&&v>=Z-edge){
    if(z<t.entryZ)return support(t,v)
    if(p.z>=t.entryZ-.2)return null
   }
   return false
  }
  if(u<gate+edge&&v>Z-edge&&z<t.entryZ){
   if(p.z>=t.entryZ&&u<gate-edge&&z>=t.entryZ-.2)return support(t,v)
   return false
  }
  // Postes y cruces en los laterales, hueco abierto bajo el forjado.
  if(Math.abs(u-(X-.1))<edge&&Math.abs(v)<Z+r)return false
  if(Math.abs(u-gate)<edge&&Math.abs(z-t.entryZ)<edge)return false
  return null
 }
 return high?false:null
}

// El modelo y las intersecciones comparten piezas en coordenadas locales.
// Los tableros inclinados giran alrededor de X (escalera) o Z (tejado).
function frame(t){
 const parts=[],{rise}=t
 const put=(kind,x,y,z,w,h,d,rx=0,rz=0)=>parts.push({kind,x,y,z,w,h,d,rx,rz,
  c:Math.cos(rx||rz),s:Math.sin(rx||rz)})
 const post=X-.1,end=Z-.1,run=foot-Z,angle=Math.atan2(rise,run)
 const length=Math.hypot(run,rise)
 for(const s of [-1,1]){
  for(const a of [-1,1]){
   const base=vegaHeight(t.x+s*post,t.z+a*end)-t.y-.35
   put('post',s*post,(base+2.86)/2,a*end,.2,2.86-base,.2)
   put('metal',s*post,base+.43,a*end,.24,.31,.24)
   put('post',s*post+.055*a,-1.34,0,.105,Math.hypot(2.83,1.98),.13,a*Math.atan2(2.83,1.98))
  }
  put('post',s*post,-.21,0,.2,.26,2*Z+.12)
  put('post',s*post,2.64,0,.2,.17,2*Z+.23)
  put('post',0,2.64,s*end,2*X+.09,.17,.18)
  put('post',0,-.21,s*end,2*X+.1,.26,.18)
  for(let i=0;i<4;i++){
   const h=.085+i*.15
   put('wall',s*post,h,0,.105,.15,2*end)
   put('wall',0,h,-end,2*post,.15,.105)
   put('wall',s*(gate+post)/2,h,end,post-gate,.15,.105)
  }
  put('rail',s*post,.645,0,.22,.083,2*Z)
  put('rail',s*(gate+post)/2,.645,end,post-gate,.083,.22)
  // Cubierta a dos aguas y alero continuo con tapajuntas.
  const roofAngle=-s*Math.atan(slope),roofWidth=roofX*Math.hypot(1,slope)
  const top=peak-roofX*slope/2
  put('roof',s*roofX/2,top,0,roofWidth+.03,.115,2*roofZ,0,roofAngle)
  put('post',0,2.95,s*end,.16,.63,.17)
  for(const a of [-1,1])put('rail',s*roofX/2,top-.084,a*roofZ,roofWidth+.04,.195,.09,0,roofAngle)
  for(const z of [-end,0,end])put('post',s*roofX/2,top-.14,z,roofWidth,.185,.13,0,roofAngle)
  // Largueros de la escalera, pasamanos y montantes de ambos lados.
  for(const i of [0,6,12,18]){
   const z=foot-i*tread,h= -rise+i*rise/steps
   const base=i===steps?-.23:vegaHeight(t.x+s*gate,t.z+z)-t.y-.24
   const high=i===steps?2.7:h+.95
   put('post',s*gate,(base+high)/2,z,.135,high-base,.135)
  }
  put('post',s*(gate-.06),-rise/2-.117,Z+run/2,.143,.23,length+.18,angle)
  put('rail',s*gate,-rise/2+.92,Z+run/2,.15,.106,length+.21,angle)
 }
 put('rail',0,.645,-end,2*X,.083,.22)
 put('roof',0,peak+.05,0,.19,.119,2*roofZ+.14)
 for(let i=0;i<16;i++)put('floor',0,-.052,(i+.5)*Z/8-Z,2*X,.104,Z/8)
 for(let i=0;i<steps;i++){
  put('step',0,-(i+.5)*rise/steps-.045,Z+(i+.5)*tread,gate*2,.09,tread+.022)
  put('post',0,-(i+1)*rise/steps,Z+(i+1)*tread-.036,gate*2-.08,i===steps-1?.39:rise/steps,.05)
 }
 return parts
}
const frames=huntTowers.map(frame)
export const towerParts=t=>frames[t.id-1]

// Intersección de un rayo con una caja orientada. También funciona con
// tiros verticales y orígenes situados debajo de la caseta o la escalera.
function hit(part,x,y,z,dx,dy,dz,limit){
 const {c,s,w,h,d}=part
 x-=part.x;y-=part.y;z-=part.z
 if(part.rx){
  const a=y,b=dy
  y=c*a+s*z;z=c*z-s*a
  dy=c*b+s*dz;dz=c*dz-s*b
 }else if(part.rz){
  const a=x,b=dx
  x=c*a+s*y;y=c*y-s*a
  dx=c*b+s*dy;dy=c*dy-s*b
 }
 let lo=0,hi=limit
 for(let i=0;i<3;i++){
  const a=i===0?x:i===1?y:z,b=i===0?dx:i===1?dy:dz,r=(i===0?w:i===1?h:d)/2
  if(Math.abs(b)<1e-10){
   if(Math.abs(a)>r+1e-8)return limit
   continue
  }
  const p=(-r-a)/b,q=(r-a)/b
  lo=Math.max(lo,Math.min(p,q))
  hi=Math.min(hi,Math.max(p,q))
  if(hi<lo)return limit
 }
 return lo
}
export function towerRay(x,y,z,dx,dy,dz,limit){
 for(const t of huntTowers){
  const u=x-t.x,v=z-t.z
  if(Math.abs(u)>roofX+.2+Math.abs(dx)*limit||Math.abs(v)>foot+.2+Math.abs(dz)*limit)continue
  if(Math.abs(u*dz-(v-2.5)*dx)>5.5)continue
  for(const part of towerParts(t))limit=hit(part,u,y-t.y,v,dx,dy,dz,limit)
 }
 return limit
}
