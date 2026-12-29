import {constrain,driveHz,tracks} from './kartDrive.js'

// kartModel: 1,40 m entre los flancos exteriores de las ruedas traseras
// y 1,78 m de defensa a defensa. Masas iguales. Con los neumáticos
// apoyados se transmite el 30 % del giro que sufriría el chasis libre
// (momento de inercia por unidad de masa .375 en driveKart).
const width=.7,length=.89,inertia=.375/.30
const range2=4*(width*width+length*length)
const {abs,cos,sin,min,max,atan2}=Math
const clip=(x,r)=>max(-r,min(r,x))

function update(a){
 const {k}=a
 a.s=sin(k.yaw)
 a.c=cos(k.yaw)
 a.vx=a.c*k.side-a.s*k.speed
 a.vz=-a.s*k.side-a.c*k.speed
 return a
}

// Teorema del eje separador. A 60 Hz ni dos karts lanzados de frente
// recorren en un paso el ancho de un kart. Al tocar una esquina puede
// haber dos ejes de entrada: elegimos el último en cruzarse en este paso.
function collision(a,b,dx,dz){
 let hit,least=Infinity,time=1
 const vx=a.vx-b.vx,vz=a.vz-b.vz
 const parallel=abs(a.c*b.c+a.s*b.s),across=abs(a.s*b.c-a.c*b.s)
 function axis(x,z,w,h){
  const d=dx*x+dz*z,reach=w*parallel+h*across
  const depth=w+reach-abs(d)
  if(depth<.0001)return false
  if(d<0){x=-x;z=-z}
  const closing=vx*x+vz*z
  const age=closing>0?depth*driveHz/closing:Infinity
  if(age<time||time===1&&depth<least){
   least=depth
   time=min(age,1)
   hit={x,z,depth,closing}
  }
  return true
 }
 if(axis(a.c,-a.s,width,length)&&axis(b.c,-b.s,width,length)&&
    axis(-a.s,-a.c,length,width)&&axis(-b.s,-b.c,length,width))return hit
}

function push(a,x,z,torque){
 const {k,c,s}=a
 k.speed-=x*s+z*c
 k.side+=x*c-z*s
 k.spin=clip(k.spin+torque/inertia,3.9)
}

function separate(a,x,z){
 const {k}=a
 const ox=k.x,oz=k.z
 // Límite por paso también al recuperar sobre otro piloto o cuando una
 // montonera en la horquilla no puede resolverse en un único fotograma.
 const distance=Math.hypot(x,z)
 if(distance>a.remaining){
  x*=a.remaining/distance
  z*=a.remaining/distance
 }
 k.x+=x
 k.z+=z
 // Actualiza rasante y vallas, pero no cobra una puerta ni regala una
 // vuelta: el próximo raceStep contabiliza el desplazamiento del empuje.
 constrain(k,tracks.town,true)
 a.remaining=max(0,a.remaining-Math.hypot(k.x-ox,k.z-oz))
 k.slip=atan2(k.side,max(1.4,abs(k.speed)))
 update(a)
}

// Contacto en el centro de la zona común de las dos defensas. La
// velocidad del punto incluye el giro: un alcance centrado no hace girar
// los karts y un golpe descentrado sí. La fricción tangencial tiene como
// límite una fracción del impulso normal, para poder rozarse y adelantar.
function resolve(a,b,dx,dz,{x,z,depth,closing}){
 const normal=dx*x+dz*z,tangent=dz*x-dx*z
 const side=k=>width*abs(k.s*x+k.c*z)+length*abs(k.c*x-k.s*z)
 const ta=side(a),tb=side(b)
 const va=(max(-ta,tangent-tb)+min(ta,tangent+tb))*.5,vb=va-tangent
 const speed=closing-va*a.k.spin+vb*b.k.spin
 if(speed>0){
  const ua=normal*.5,ub=-ua
  const slip=(a.vz-b.vz)*x-(a.vx-b.vx)*z+ua*a.k.spin-ub*b.k.spin
  const jn=1.12*speed/(2+(va*va+vb*vb)/inertia)
  const jt=clip(slip/(2+(ua*ua+ub*ub)/inertia),.22*jn)
  const ix=x*jn-z*jt,iz=z*jn+x*jt
  push(a,-ix,-iz,va*jn-ua*jt)
  push(b,ix,iz,ub*jt-vb*jn)
  a.k.crash=max(a.k.crash,jn)
  b.k.crash=max(b.k.crash,jn)
 }
 const move=depth*.5
 separate(a,-x*move,-z*move)
 separate(b,x*move,z*move)
 // Cuando se estrecha la calle y ambas vallas bloquean la separación
 // lateral, desplazar poco a poco los dos chasis a lo largo de la calle.
 // Usar el eje de la calzada evita que alternen de lado al girar.
 // Quien ya iba delante conserva el paso, sin atravesar el guardarraíl.
 const opened=(b.k.x-a.k.x)*x+(b.k.z-a.k.z)*z-normal
 if(opened<depth*.18&&depth>.001&&a.remaining&&b.remaining){
  const p=tracks.town.points[a.k.index]
  const slide=min(depth,.014)*(dx*p.dx+dz*p.dz>0?-1:1)
  separate(a,p.dx*slide,p.dz*slide)
  separate(b,-p.dx*slide,-p.dz*slide)
 }
}

export function resolveKartContacts(drivers){
 const touched=new Set()
 const cars=drivers.filter(p=>p?.k&&!p.left&&!p.finished).sort((a,b)=>a.slot-b.slot)
  .map(({slot,k})=>update({slot,k,remaining:.52}))
 // Orden fijo también si el cliente recibe la clasificación ordenada
 // por puesto. Varias pasadas transmiten el empuje por toda la fila.
 for(let pass=0;pass<16;pass++){
  let changed=false
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
   const a=cars[i],b=cars[j]
   if(!a.remaining&&!b.remaining)continue
   const dx=b.k.x-a.k.x,dz=b.k.z-a.k.z
   if(dx*dx+dz*dz>=range2)continue
   const hit=collision(a,b,dx,dz)
   if(!hit)continue
   touched.add(a.slot)
   touched.add(b.slot)
   resolve(a,b,dx,dz,hit)
   changed=true
  }
  if(!changed)break
 }
 return touched
}
