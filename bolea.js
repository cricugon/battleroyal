import {chunk,face,frame,tube,tint} from './geometry.js'
import {meshHeight,ground,prng,inside} from './world.js'
import {bancal,piedra} from './boleaInicio.js'
import {deposito,eras,margenEra,prado} from './shared/bolea.js'
import lamps from './geo/streetLamps.json'

// El bordillo bordea la era sin formar acera. La tierra baja hasta el firme.
function bordillo(){
 for(let i=1;i<margenEra.length;i++){
  const [x,z]=margenEra[i-1],[X,Z]=margenEra[i]
  const L=Math.hypot(X-x,Z-z),n=Math.ceil(L/.73)
  chunk((x+X)/2,(z+Z)/2)
  const f=frame(x,0,z,(X-x)/L,(Z-z)/L)
  function p(u,d,h){
   const [a,,b]=f.pt(u,0,d)
   return [a,meshHeight(a,b)+h,b]
  }
  for(let k=0;k<n;k++){
   const a=k*L/n,b=(k+1)*L/n-.008
   const c=k%2?0xb1a697:0xc2b7a4
   for(const d of [0,.163])face([p(a,d,-.12),p(b,d,-.12),p(b,d,.077),p(a,d,.077)],tint(c,.73))
   face([p(a,0,.077),p(b,0,.077),p(b,.163,.077),p(a,.163,.077)],c)
  }
 }
}

// Depósito azul visible tras el primer ribazo al mirar hacia Nueva.
function alberca(){
 const [x,z,r]=deposito,y=meshHeight(x,z)
 chunk(x,z)
 const pt=(i,d,h)=>[x+d*Math.cos(i*Math.PI/12),y+h,z+d*Math.sin(i*Math.PI/12)]
 for(let i=0;i<24;i++){
  const j=i+1
  face([pt(i,r,-.26),pt(j,r,-.26),pt(j,r,.82),pt(i,r,.82)],i%2?0x2d66cf:0x326ed0)
  face([pt(i,r,.82),pt(j,r,.82),pt(j,r-.04,.82),pt(i,r-.04,.82)],0x8db5df)
  face([pt(i,r,.48),pt(j,r,.48),[x,y+.48,z]],0x28517e)
 }
}

function hierbas(R,x,z){
 const y=meshHeight(x,z)
 for(let i=0;i<5;i++){
  const a=R()*Math.PI*2,u=.09*Math.cos(a),v=.09*Math.sin(a)
  face([[x+v*.45,y-.02,z-u*.45],[x-v*.45,y-.02,z+u*.45],[x+u,y+.065+R()*.14,z+v]],
   R()<.5?0x80773f:0x858241)
 }
}

function rastrojo(R){
 // Grupos pequeños en los márgenes. Mantener el centro de las eras despejado.
 for(const [h,r,pts] of eras){
  bancal(R,h,r,pts)
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[X,Z]=pts[i],L=Math.hypot(X-x,Z-z)
   chunk((x+X)/2,(z+Z)/2,1)
   for(let j=0;j<L*2.7;j++){
    const t=R(),a=x+(X-x)*t+(R()-.5)*3,b=z+(Z-z)*t+(R()-.5)*3
    if(inside(a,b,prado))hierbas(R,a,b)
   }
  }
 }
 for(const [x,z,n] of [[-178,-761,82],[-190,-767,63],[-157,-749,71],[-69,-732,85],[-47,-729,78],[-28,-720.12,38],[-4,-722.5,65],[9,-721,47],
  [-276,-790,124],[-289,-801,126],[-296,-797,92]]){
  chunk(x,z,1)
  for(let i=0;i<n;i++){
   const a=x+(R()-.5)*11,b=z+(R()-.5)*3
   if(a> -100&&b> -720.6-.32*Math.max(0,-a-15))continue
   if(R()<.31)piedra(R,a,b,meshHeight(a,b)+.01,.04+R()*.088)
   else hierbas(R,a,b)
  }
 }
}

// Las dos antenas se recortan en el horizonte al bajar hacia la nacional,
// al otro lado de los campos, fuera de la zona de juego.
function antenas(){
 for(const [x,z,h] of [[-371,-872,24],[-379,-861,16]]){
  chunk(x,z,3)
  const {rod,box,pt}=frame(x,ground(x,z),z)
  const p=(j,y)=>{
   const r=1.44-y/h*.98,a=j*Math.PI*2/3
   return pt(Math.cos(a)*r,y,Math.sin(a)*r)
  }
  for(let j=0;j<3;j++){
   tube(p(j,-.5),p(j,h),.112,.067,0x67696b,4)
   for(let y=0;y<h;y+=2){
    tube(p(j,y),p(j+1,y),.045,.045,0x706967,3)
    tube(p(j,y),p(j+1,y+2),.043,.043,0x858483,3)
   }
   const [u,,v]=p(j,h)
   box(u-x,h-.57,v-z,.318,1.87,.276,0xbeb9ae)
  }
  rod(0,h-2,0,0,h+2.7,0,.063,0x665c56,5)
  box(0,.84,0,5.25,2.88,3.8,0xd7d0bc)
  box(0,2.34,0,5.38,.21,4,0xba6744)
 }
}

export function posteBolea(x,z,dx,dz){
 const {box,rod}=frame(x,ground(x,z),z,dx,dz)
 const madera=x< -110&&x> -276
 if(madera)rod(0,-.17,0,0,6.13,0,.113,0x776553,7,.068)
 else box(0,2.96,0,.17,6.34,.182,0xcac0a6)
 for(const h of [5.66,5.92])box(0,h,0,.216,.085,.219,0x564f45)
 if(x< -125&&x> -260){
  rod(0,4.44,0,.62,4.98,0,.03,0x6f7473)
  rod(.62,4.98,0,1.05,5.07,0,.03,0x6f7473)
  box(1.19,5.07,0,.53,.098,.212,0x686966)
  box(1.22,5.01,0,.42,.045,.168,0xe7dec3)
 }
}

function tendido(){
 const poles=lamps.filter(p=>p[2]==='bolea').sort((a,b)=>b[0]-a[0])
 for(let i=1;i<poles.length;i++){
  const [x,z]=poles[i-1],[X,Z]=poles[i]
  const y=ground(x,z),Y=ground(X,Z),l=Math.hypot(X-x,Z-z),n=Math.ceil(l/2)
  chunk((x+X)/2,(z+Z)/2,0)
  for(const h of [5.66,5.92]){
   const sag=Math.min(1.05,l*(h===5.66?.047:.031))
   const p=t=>[x+(X-x)*t,h+y+(Y-y)*t-4*t*(1-t)*sag,z+(Z-z)*t]
   for(let j=0;j<n;j++)tube(p(j/n),p((j+1)/n),.014,.014,0x302b26,3)
  }
 }
}

export function centroBolea(){
 bordillo()
 alberca()
 rastrojo(prng(3929))
 antenas()
 tendido()
}
