// La granja queda al sur del último tramo del camino. El eje X sigue la
// carretera, la puerta mira hacia −Z. Las figuras de Three miran a +Z.
export const pigBarn={x:11167,z:-3412.5,y:2.62,yaw:-Math.atan(.63)}
const {abs,min,max,sin,cos,PI}=Math
const c=cos(pigBarn.yaw),s=sin(pigBarn.yaw)

export function penPoint(o,x,z){
 const u=cos(o.yaw),v=sin(o.yaw)
 return {x:o.x+u*x+v*z,y:o.y,z:o.z+u*z-v*x}
}
export const barnPoint=(x,z)=>penPoint(pigBarn,x,z)
export function barnLocal(x,z){
 x-=pigBarn.x
 z-=pigBarn.z
 return {x:c*x-s*z,z:c*z+s*x}
}
export const josuaStart={...barnPoint(0,-3),yaw:pigBarn.yaw+PI}
export const barnDoor={...barnPoint(0,-15),yaw:pigBarn.yaw}
function pen(id,x,z){
 // El frente de cada corral da al pasillo central. El orden de las
 // labores lo comparten la lección, los útiles y el cuidado diario.
 const yaw=pigBarn.yaw+(z>0?PI:0),p={id,...barnPoint(x,z),yaw}
 p.tasks=[[-1,3.3],[-1,-3.3],[1,-3.3],[1,3.3]].map(([side,d])=>
  ({...penPoint(p,3.8*side,d),yaw:yaw+side*PI/2}))
 return p
}
export const demoPen=pen(0,0,9)
export const pigPens=Array.from({length:20},(_,i)=>{
 const j=i%10
 return pen(i+1,11*(j<5?j-5:j-4),i<10?-9:9)
})

// Las cancelas de los corrales particulares se abren únicamente al
// propietario. Reservar también el interior evita reaparecer al otro
// lado de la cancela. El pasillo, la entrada y la práctica son comunes.
const privatePens=pigPens.map(t=>({...barnLocal(t.x,t.z),id:t.id}))
export function canEnterPigPen(id,x,z,r=0){
 if(!touchesPigBarn(x,z))return true
 const q=barnLocal(x,z)
 if(abs(q.z)<3-.07-r||abs(q.x)<5.5)return true
 const pen=privatePens.find(t=>abs(t.x-q.x)<=5.5&&t.z*q.z>0)
 return !pen||id===pen.id
}

export const nearPigBarn=(x,z)=>(x-pigBarn.x)**2+(z-pigBarn.z)**2<=150**2
export function touchesPigBarn(x,z,r=0){
 if(abs(x-pigBarn.x)>64+r||abs(z-pigBarn.z)>48+r)return false
 const q=barnLocal(x,z)
 return abs(q.x)<=60.5+r&&abs(q.z)<=15+r
}
export const inPigBarn=(x,z)=>touchesPigBarn(x,z)

// Explanada de hormigón y entrada hasta el camino. El borde de la
// explanada enlaza con la ladera sin escalón ni cambios en la calzada.
export function barnHeight(x,z,ground){
 if(abs(x-pigBarn.x)>90||abs(z-pigBarn.z)>80)return ground
 const q=barnLocal(x,z)
 const t=max(0,abs(q.x)-70,abs(q.z)-26)/12
 if(t>=1)return ground
 return pigBarn.y+(ground-pigBarn.y)*t*t*(3-2*t)
}
export function barnYard(x,z){
 if(!nearPigBarn(x,z))return false
 const q=barnLocal(x,z)
 return abs(q.x)<65&&abs(q.z)<19||abs(q.x)<22&&q.z>=-29&&q.z<0||
  abs(q.x)<6&&q.z>=-44&&q.z<0
}

// Las dos filas comparten el pasillo. Cada corral deja una puerta de
// 2,8 m al centro. La fila norte deja además libre el zaguán entero.
export const siloXs=[-17,-11,11,17]
const walls=[]
function wall(x,z,w,d,h){
 walls.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h})
}
for(const side of [-1,1]){
 wall(60.5*side,0,.26,30,4.35)
 wall(31.65*side,-15,57.7,.26,4.35)
 for(let i=0;i<5;i++){
  const x=side*(5.5+11*i)
  wall(x,9,.14,12,1.15)
  wall(x,-9,.14,12,1.15)
 }
}
wall(0,15,121,.26,4.35)
for(const t of [demoPen,...pigPens]){
 const {x,z}=barnLocal(t.x,t.z)
 const front=z<0?1:-1
 for(const side of [-1,1]){
  wall(x+3.45*side,-3*front,4.1,.14,1.15)
  wall(x+4.85*side,z+3.3*front,.68,2.4,.48)
 }
}
for(const x of siloXs)wall(x,-22,4,4,10.6)

// Acotar los obstáculos por franjas evita recorrer los 20 corrales en
// cada paso de un peatón o rueda.
const strips=new Map()
for(const b of walls){
 for(let i=Math.floor((b.x0-3)/6);i<=Math.floor((b.x1+3)/6);i++){
  if(!strips.has(i))strips.set(i,[])
  strips.get(i).push(b)
 }
}
export function barnBlocked(x,z,r=0){
 if(!nearPigBarn(x,z))return false
 const q=barnLocal(x,z),list=r>3?walls:strips.get(Math.floor(q.x/6))
 if(list)for(const b of list){
  if(q.z+r<b.z0||q.z-r>b.z1||q.x+r<b.x0||q.x-r>b.x1)continue
  const u=max(0,b.x0-q.x,q.x-b.x1),v=max(0,b.z0-q.z,q.z-b.z1)
  if(u*u+v*v<=r*r)return true
 }
 return false
}

// En el espacio de la nave los muros están alineados con los ejes.
// Ventanas altas, dintel y tejados quedan por encima de los pasos.
export function barnRay(x,y,z,dx,dy,dz,limit){
 if(abs(x-pigBarn.x)>65+limit||abs(z-pigBarn.z)>55+limit)return limit
 const p=barnLocal(x,z)
 const u=c*dx-s*dz,v=c*dz+s*dx
 y-=pigBarn.y
 function hit(x0,x1,z0,z1,base,top){
  let a=0,b=limit
  if(abs(u)<1e-8){
   if(p.x<x0||p.x>x1)return
  }else{
   const l=(x0-p.x)/u,r=(x1-p.x)/u
   a=max(a,min(l,r));b=min(b,max(l,r))
   if(a>b)return
  }
  if(abs(v)<1e-8){
   if(p.z<z0||p.z>z1)return
  }else{
   const l=(z0-p.z)/v,r=(z1-p.z)/v
   a=max(a,min(l,r));b=min(b,max(l,r))
   if(a>b)return
  }
  if(abs(dy)<1e-8){
   if(y<base||y>top)return
  }else{
   const l=(base-y)/dy,r=(top-y)/dy
   a=max(a,min(l,r));b=min(b,max(l,r))
  }
  if(a<=b)limit=a
 }
 for(const w of walls)hit(w.x0,w.x1,w.z0,w.z1,0,w.h)
 hit(-2.8,2.8,-15.13,-14.87,3.55,4.35)
 // El remate triangular de cada testero alcanza la cumbrera.
 if(abs(u)>1e-8)for(const edge of [-60.5,60.5]){
  const t=(edge-p.x)/u
  if(t>0&&t<limit){
   const z=abs(p.z+t*v),h=y+t*dy
   if(z<=15&&h>=4.35&&h<=6.45-.28*abs(z-7.5))limit=t
  }
 }
 // Los cuatro faldones suben de la canal a la cumbrera.
 for(const side of [-1,1])for(const face of [-1,1]){
  const gradient=.28*face
  const d=dy-v*gradient
  if(abs(d)<1e-8)continue
  const t=(4.35+2.1+(p.z-7.5*side)*gradient-y)/d
  if(t>0&&t<limit&&abs(p.x+t*u)<=60.7&&abs(p.z+t*v-(7.5*side-3.75*face))<=3.75)limit=t
 }
 return limit
}
