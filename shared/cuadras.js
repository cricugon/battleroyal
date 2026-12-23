// Las tres parcelas conservan sus huellas. Los hastiales y paños de cubierta
// son comunes al render y al cálculo de los impactos en el servidor.
const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
const lift=([x,z],h)=>[x,h,z]
export function cubiertaCuadras(i,pts){
 const walls=[],tiles=[],gables=[],slopes=[]
 const wall=(a,b,h,finish='cal',k=h)=>walls.push([a,b,h,finish,k])
 const roof=(finish,...points)=>{
  slopes.push({finish,points})
  tiles.push([points[0],points[1],points[2]])
  if(points.length===4)tiles.push([points[0],points[2],points[3]])
 }
 const gable=(a,b,h,peak)=>gables.push([lift(a,h),lift(b,h),lift(mix(a,b,.5),peak)])
 function ridge(a,b,c,d,h,peak,finish){
  const u=lift(mix(a,b,.5),peak),v=lift(mix(d,c,.5),peak)
  gable(a,b,h,peak)
  gable(c,d,h,peak)
  roof(finish,lift(a,h),lift(d,h),v,u)
  roof(finish,lift(b,h),lift(c,h),v,u)
 }
 if(i===355){
  const [a,b,c,d]=pts
  for(const [j,p] of pts.entries())wall(p,pts[(j+1)%4],53.58,'bloque')
  ridge(a,b,c,d,53.58,54.24,'verde')
 }else if(i===357){
  // La vivienda tiene un añadido más bajo hacia la tapia de Mayor.
  const [a,b,c,d,e,f,g,h]=pts
  for(const [p,q] of [[a,b],[b,c],[c,d],[g,h],[h,a]])wall(p,q,51.15)
  wall(d,e,50.88,'cal',50.21)
  wall(e,f,50.21)
  wall(f,g,50.21,'cal',50.88)
  wall(d,g,51.15)
  const u=lift(mix(b,c,.5),52.46),v=lift(mix(a,h,.5),52.46)
  gable(b,c,51.15,52.46)
  gable(h,a,51.15,52.46)
  roof('teja',lift(b,51.15),lift(a,51.15),v,u)
  roof('teja',lift(c,51.15),lift(d,51.15),u)
  roof('teja',lift(d,51.15),lift(g,51.15),v,u)
  roof('teja',lift(g,51.15),lift(h,51.15),v)
  roof('teja',lift(d,50.88),lift(g,50.88),lift(f,50.21),lift(e,50.21))
 }else{
  const [a,b,c,d,e,f,g,h,j,k,l,m,n,o,p]=pts
  // Quiebros del tejado de la cuadra que da al camino de la Bolea.
  const s=mix(a,p,.125),t=mix(a,p,.397),u=mix(a,p,.744)
  wall(a,b,51.44,'boxes')
  wall(b,c,51.44,'cal',52.02)
  wall(c,d,54.12,'nave')
  wall(d,e,54.12,'nave')
  wall(e,f,54.12,'nave')
  wall(f,c,54.12,'nave')
  wall(f,g,51.72,'cal',52.74)
  wall(g,h,52.74,'cal',53.04)
  wall(h,j,53.04,'cal',53.32)
  wall(j,k,53.32)
  wall(k,l,53.32,'bloque',53.97)
  wall(l,m,53.97,'bloque')
  wall(m,n,53.97,'bloque')
  wall(n,o,53.97,'bloque')
  wall(o,p,53.97,'cal',53.32)
  wall(p,u,53.32,'cal',52.74)
  wall(u,t,52.74,'cal',51.72)
  wall(t,s,51.72,'cal',52.02)
  wall(s,a,52.02,'cal',51.44)
  ridge(c,f,e,d,54.12,55.55,'verde')
  roof('rojo',lift(a,51.44),lift(b,51.44),lift(c,52.02),lift(s,52.02))
  roof('gris',lift(s,52.02),lift(c,52.02),lift(f,51.72),lift(t,51.72))
  roof('gris',lift(t,51.72),lift(f,51.72),lift(g,52.74),lift(u,52.74))
  roof('gris',lift(u,52.74),lift(g,52.74),lift(o,53.97),lift(p,53.32))
  roof('verde',lift(g,52.74),lift(h,53.04),lift(j,53.32))
  roof('claro',lift(g,52.74),lift(j,53.32),lift(n,53.97),lift(o,53.97))
  roof('claro',lift(j,53.32),lift(m,53.97),lift(n,53.97))
  roof('claro',lift(j,53.32),lift(k,53.32),lift(l,53.97),lift(m,53.97))
 }
 return {walls,tiles,gables,slopes}
}

// La tolva se estrecha sobre sus patas. Se puede disparar por debajo.
export const silo=[81.68,-638.25,1.3]
export function panelesSilo(y,face){
 const [x,z,r]=silo
 const ring=(i,h,w)=>[x+w*Math.cos(i*Math.PI/8),y+h,z+w*Math.sin(i*Math.PI/8)]
 for(let i=0;i<16;i++){
  const a=ring(i,3.55,r),b=ring(i+1,3.55,r),c=ring(i+1,6.12,r),d=ring(i,6.12,r)
  face([a,b,c,d],0xb8bfbc)
  face([a,b,ring(i+1,1.63,.18),ring(i,1.63,.18)],0x909a96)
  face([d,c,ring(i+1,6.67,.22),ring(i,6.67,.22)],0xd5d9d3)
  face([ring(i,6.67,.22),ring(i+1,6.67,.22),[x,y+6.68,z]],0x787e77)
 }
}
export function obstaculosSilo({solid,ground,face}){
 solid(...silo)
 panelesSilo(ground(silo[0],silo[1]),face)
}
