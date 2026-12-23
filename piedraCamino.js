import {chunk,face,frame,tint,tube} from './geometry.js'
import {meshHeight,prng} from './world.js'
import {detailed} from './quality.js'

// Caliza, algo de tierra y líquenes. Las piezas sueltas reutilizan los
// desconchones del revoco viejo, con el grano a escala de unos milímetros.
const piedras=[0x979286,0x9d988b,0x817e76,0x817c71,0xa9a397,0x878675,0x736f5e]
const lados=[-1,1]
const mezclar=(a,b,t)=>a+(b-a)*t

// Las cuñas laterales se hunden en el núcleo en torno a un saliente
// irregular. Bajo las aristas se oscurecen las juntas entre piedras.
function laja(pt,R,u,v,y,Y,h,s){
 const color=piedras[Math.floor(R()*piedras.length)]
 const w=v-u,x=R(),z=R()*.17
 const punto=(a,b,d)=>pt(u+w*a,mezclar(y,Y,a)+b*h,s*d)
 const m=.31+R()*.38,n=.36+R()*.28
 const centro=punto(m,n,.246+R()*.034)
 const aristas=[
  [-.07,.26+R()*.4],[.08+R()*.11,.05+R()*.13],[.61+R()*.25,R()*.09],
  [1,.23+R()*.19],[.94+R()*.12,.58+R()*.24],[.6+R()*.29,.94+R()*.1],
  [.25+R()*.25,.81+R()*.22],[R()*.23,.66+R()*.23]
 ]
 const borde=aristas.map(([a,b])=>punto(a,b,.168))
 const U=a=>x+a*w*.67,V=b=>z+b*h*.73
 for(let i=0;i<aristas.length;i+=2){
  const j=(i+2)%aristas.length,[a,b]=aristas[i],[c,d]=aristas[i+1],[e,f]=aristas[j]
  face([centro,borde[i],borde[i+1],borde[j]],tint(color,.6+.47*d),'old',
   [U(m),V(n),U(a),V(b),U(c),V(d),U(e),V(f)])
 }
}

// Los remates son piedras pasantes. Cada flanco tiene su propia rotura
// antes de llegar al lomo.
function remate(pt,R,u,v,y,Y,h){
 const color=piedras[Math.floor(R()*piedras.length)]
 const w=v-u,pico=.26+R()*.38
 const a=u+w*R()*.29,b=v-w*R()*.29
 const elevacion=h*(.78+R()*.24)
 const A=y+elevacion,B=Y+elevacion+(R()-.5)*h*.29
 const caras=[]
 for(const s of lados){
  const frente=.229+.032*R()
  const d=pt(u,y,.154*s),e=pt(v,Y,.154*s)
  const l=pt(u+w*(R()-.72)*.22,y+h*(.08+R()*.16),frente*s)
  const r=pt(v+w*(R()-.28)*.22,Y+h*(.08+R()*.16),(frente-.016+R()*.03)*s)
  const p=pt(a,A-.018-R()*.049,(.218+R()*.037)*s),q=pt(b,B-.017-R()*.04,(.22+R()*.035)*s)
  const m=pt(u+pico*w,mezclar(y,Y,pico)+h*(.4+R()*.09),(frente+.016)*s)
  const t=pt(a+w*R()*.16,A,(.04+R()*.11)*s),f=pt(b-w*R()*.16,B,(.04+R()*.11)*s)
  // Una misma proyección de la veta en las facetas de la cara vista.
  const x=R(),z=.04+R()*.12,V=(A-y)*.68,U=w*.68
  const roca=(pts,c,uv)=>face(pts,tint(color,c),'old',uv.map((n,i)=>n+(i%2?z:x)))
  roca([d,e,r,l],.46,[0,-.04,U,-.04,U,0,0,0])
  if(detailed){
   roca([l,r,m],.77,[0,0,U,0,U*pico,V*.48])
   roca([l,m,p],.96,[0,0,U*pico,V*.48,U*.13,V])
   roca([m,r,q],.86,[U*pico,V*.48,U,0,U*.87,V])
   roca([p,m,q],1.09,[U*.13,V,U*pico,V*.48,U*.87,V])
  }else roca([l,r,q,p],.89,[0,0,U,0,U*.87,V,U*.13,V])
  roca([p,q,f,t],1.02,[0,0,U,0,U,.064,0,.064])
  roca([d,l,p,t],.63,[0,0,.064,0,.06,V,0,V])
  roca([e,r,q,f],.63,[0,0,.064,0,.06,V,0,V])
  caras.push([d,e,t,f])
 }
 const [[d,e,t,f],[D,E,T,F]]=caras
 const r=R()
 face([t,f,F,T],tint(color,1.08),'old',[r,0,r+w*.7,0,r+w*.7,.21,r,.21])
 face([d,t,T,D],tint(color,.76),'old',[0,0,0,.13,.23,.13,.23,0])
 face([e,f,F,E],tint(color,.76),'old',[0,0,0,.13,.23,.13,.23,0])
}

function tramo({pts,height:h,mesh},i){
 const [x,z]=pts[i-1],[X,Z]=pts[i],len=Math.hypot(X-x,Z-z)
 if(len<.02)return
 const dx=(X-x)/len,dz=(Z-z)/len,f=frame(x,0,z,dx,dz)
 const base=u=>meshHeight(x+u*dx,z+u*dz)
 // Bisel común en los quiebros. Las dos caras comparten el mismo extremo
 // con el tramo siguiente para no dejar rendijas en las curvas.
 function bisel(k,s){
  if(!pts[k+s])return 0
  const a=(pts[k+s][0]-pts[k][0])*s,b=(pts[k+s][1]-pts[k][1])*s
  return (a*dz-b*dx)/Math.max(.001,Math.hypot(a,b)+a*dx+b*dz)
 }
 const ini=bisel(i-1,-1),fin=bisel(i,1)
 const pt=(u,y,r)=>f.pt(u+r*mezclar(ini,fin,u/len),y,r)
 const sector=(u,l)=>chunk(x+u*dx,z+u*dz,l)
 const R=prng(Math.round(7235*x+988*z))
 const n=Math.ceil(len/.92)
 const coronacion=u=>base(u)+h-.103+(u===0||u===len?0:.044*Math.sin((x+z+u)*2))
 let y=base(0)-.16,H=coronacion(0)
 for(let j=0;j<n;j++){
  const u=j*len/n,v=j===n-1?len:(j+1)*len/n,Y=base(v)-.16,K=coronacion(v)
  sector(u,4)
  const l=pt(u,H,.18),r=pt(v,K,.18),L=pt(u,H,-.18),B=pt(v,K,-.18)
  for(const s of lados){
   const col=s===1?0x848286:0x89898d
   face([pt(u,y,.19*s),pt(v,Y,.19*s),pt(v,K,.18*s),pt(u,H,.18*s)],
    {corners:[.46,.46,.91,.91].map(t=>tint(col,t))},'rock',[u/2,0,v/2,0,v/2,h*.54,u/2,h*.54])
  }
  face([l,r,B,L],0x818287,'rock',[u/2,0,v/2,0,v/2,.18,u/2,.18])
  if(!j&&i===1)face([pt(0,y,-.19),pt(0,y,.19),l,L],0x99999d,'rock',[0,0,.24,0,.22,h*.54,0,h*.54])
  if(j===n-1&&i===pts.length-1)face([pt(v,Y,-.19),pt(v,Y,.19),r,B],0x99999d,'rock',[0,0,.24,0,.22,h*.54,0,h*.54])
  y=Y;H=K
 }
 // Dos niveles próximos. A distancia quedan el núcleo grueso y los postes.
 for(let u=0,v;u<len;u=v){
  v=Math.min(len,u+.185+.457*R())
  if(len-v<.17)v=len
  sector(u,0)
  remate(pt,R,u,v,coronacion(u)-.123,coronacion(v)-.123,.164+.145*R())
 }
 if(detailed){
  const filas=Math.max(1,Math.round((h-.14)/.28)),alto=(h-.14)/filas
  for(const s of lados)for(let k=0;k<filas;k++){
   for(let u=0,v;u<len;u=v){
    v=Math.min(len,u+.21+R()*.4)
    if(len-v<.15)v=len
    sector(u,1)
    const b=u=>base(u)+k*alto+(R()-.84)*.128
    laja(pt,R,u-.046,v+.046,b(u),b(v),alto*1.36,s)
   }
  }
 }
 if(!mesh)return
 const postes=Math.ceil(len/2.83),acero=0x5b4536,oxidacion=prng(Math.round(376*x-1047*z))
 let p,q
 for(let j=0;j<=postes;j++){
  const u=j*len/postes,y=base(u)+h
  const a=f.pt(u,y-.125,0),b=f.pt(u,y+.9,j&&j<postes?(oxidacion()-.5)*.24:0)
  sector(u,4)
  if(j||i===1)tube(f.pt(u,y-.17,0),[b[0],b[1]+.09,b[2]],.025,.022,tint(acero,.76+oxidacion()*.64),5)
  if(j){
   face([p,a,b,q],0x8b8279,'wireMesh',[(u-len/postes)/1.44,0,u/1.44,0,u/1.44,.65,(u-len/postes)/1.44,.65])
   tube(q,b,.009,.009,acero,3)
  }
  p=a;q=b
 }
}

// Se integra en los lotes de scenery, que ya agrupan por sector y material.
export function piedraCamino(scene,muros){
 for(const muro of muros)for(let i=1;i<muro.pts.length;i++)tramo(muro,i)
}
