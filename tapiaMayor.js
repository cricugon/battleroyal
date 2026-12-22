import {ground,meshHeight,prng} from './world.js'
import {face,frame,lod,tint,tube} from './geometry.js'
import {shade} from './surfaces.js'
import {tapiasPlaceta} from './shared/mayor.js'
import {light} from './correos.js'
import {enamel} from './streetSigns.js'

// El único portal de Mayor queda metido en el espesor de la tapia.
// Las dos hojas están cerradas, con cuarterones de madera descolorida.
function puerta({box,plane,rod},x,y){
 const madera=0x59483f
 box(x,y+.015,-.069,1.15,.095,.284,0x99897a)
 for(const s of [-1,1]){
  const u=x+s*.241
  box(x+s*.553,y+1.052,-.066,.136,2.14,.244,0xcbbb9e)
  plane(u,y+1.09,-.165,.486,2.13,0x312922)
  for(const [h,H] of [[.33,.463],[1.273,1.261],[2,.092]]){
   plane(u,y+h,-.15,.338,H,madera,'wood',1.73)
   for(const t of [-1,1]){
    box(u+t*.17,y+h,-.14,.023,H,.027,0x847060,true)
    box(u,y+h+t*H/2,-.14,.36,.025,.025,0x72594d,true)
   }
  }
  for(const t of [-1,1])box(u+t*.209,y+1.078,-.128,.059,2.085,.05,madera,true)
  for(const v of [.076,.606,1.955,2.082])box(u,y+v,-.134,.452,.056,.055,0x6b5b4e,true)
 }
 box(x,y+2.199,-.07,1.31,.155,.265,0xd3c2a7)
 box(x-.072,y+1.06,-.107,.045,.147,.031,0x292524)
 rod(x-.072,y+1.09,-.103,x-.072,y+1.09,-.026,.028,0x443832)
}

// Antiguos huecos cegados. Romper los bordes del enlucido a ambos lados
// del remiendo sin repetir el contorno en los dos paños.
function remiendo({pt},w,h,R){
 let last
 for(let k=0;k<=22;k++){
  const y=k*h/22,a=w/2*(k===22?.67:1)
  const l=-a-.073*R(),r=a+.062*R()
  if(last){
   const [u,v,t]=last
   face([pt(u,t,.012),pt(v,t,.012),pt(r,y,.012),pt(l,y,.012)],
    shade(0xe4d8c0,[.57+t*.14,.57+t*.14,.57+y*.14,.57+y*.14]),
    'cinder',[u/1.68,t/1.68,v/1.68,t/1.68,r/1.68,y/1.68,l/1.68,y/1.68])
  }
  last=[l,r,y]
 }
}

// Grietas finas en el enlucido, con un borde que se estrecha al bajar.
function grieta({pt},x,h,l,R){
 let p=x
 for(let i=1;i<=16;i++){
  const q=p+(R()-.5)*.11,a=h-l*(i-1)/16,b=h-l*i/16
  const w=.004+.012*(1-i/16)
  face([pt(p,a,.006),pt(p+w,a,.006),pt(q+w,b,.006),pt(q,b,.006)],0x897b6b)
  p=q
 }
}

function tramo([a,b,H,parte,K],anterior,siguiente,R){
 const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)
 const f=frame(a[0],0,a[1],dx/L,dz/L),{pt}=f
 const suelo=u=>ground(a[0]+u*dx/L,a[1]+u*dz/L)
 const alto=u=>H+(K-H)*u/L
 // Ingletes interiores para que no se abra la esquina al verla desde arriba.
 const corte=([x,z],[X,Z])=>{
  const p=X-x,q=Z-z
  return .274*(dx*q-dz*p)/(L*Math.hypot(p,q)+dx*p+dz*q)
 }
 const ini=corte(anterior[0],a),fin=corte(b,siguiente[1])
 const dentro=(u,y)=>pt(u+ini+(fin-ini)*u/L,y,-.274)
 const lateral=parte==='zapateros',bloque=parte==='bloques'
 const piel=bloque?'cinder':lateral?'plaster':'old'
 const cal=bloque?0xeadfca:lateral?0xf0e3d2:0xe9d2b2
 const escala=bloque?1.67:4.85
 const puertaX=L*.461,pie=suelo(puertaX)+.06
 const tonos=[.24,.47,.86,1,.71]
 const paso=u=>{
  const y=suelo(u),h=alto(u)
  return [u,y-.34,y+.123,y+.74,h-.12,h]
 }
 const cortes=[0,L]
 if(parte==='mayor')cortes.splice(1,0,puertaX-.5,puertaX+.5)
 lod(5)
 for(let j=1;j<cortes.length;j++){
  const x=cortes[j-1],len=cortes[j]-x,portal=cortes.length===4&&j===2
  const n=Math.ceil(len/1.018)
  for(let i=0;i<n;i++){
   const [u,...A]=paso(x+len*i/n),[v,...B]=paso(x+len*(i+1)/n)
   const frente=(p,q,P,Q,c,k,s)=>face([pt(u,p,0),pt(v,q,0),pt(v,Q,0),pt(u,P,0)],c,k,
    [u/s,p/s,v/s,q/s,v/s,Q/s,u/s,P/s])
   if(portal){
    frente(pie+2.114,pie+2.114,A[4],B[4],cal,piel,escala)
   }else{
    for(let k=0;k<4;k++){
     const zocalo=!bloque&&k<2
     const c=zocalo?0xa89885:cal,m=k===2?.94:tonos[k],M=tonos[k+1]
     frente(A[k],B[k],A[k+1],B[k+1],shade(c,[m,m,M,M]),piel,escala)
    }
   }
   face([dentro(u,A[0]),dentro(v,B[0]),dentro(v,B[4]),dentro(u,A[4])],
    shade(0xd6c6b0,[.4,.4,.92,.92]),'old',[u/5,0,v/5,0,v/5,.69,u/5,.69])
   face([pt(u,A[4],0),pt(v,B[4],0),dentro(v,B[4]),dentro(u,A[4])],tint(0xb2a58d,.92+R()*.16),'rock',[u,0,v,0,v,.3,u,.3])
  }
 }
 if(bloque){
  for(const u of [0,L]){
   const h=alto(u),k=u===0?anterior[4]:siguiente[2]
   face([pt(u,h,0),pt(u,k,0),dentro(u,k),dentro(u,h)],0xab9f8c)
  }
 }
 lod(0)
 if(lateral||parte==='esquina'){
  lod(1)
  for(const u of lateral?[L-3.5,L-10.9]:[1.07,2.38])grieta(f,u,alto(u)-.01,1.15+R(),R)
  lod(0)
 }
 if(parte==='mayor'){
  puerta(f,puertaX,pie)
  for(const x of [L*.193,L*.715]){
   const y=suelo(x)
   remiendo(frame(...pt(x,y,0),dx/L,dz/L),1.042,alto(x)-y-.16,R)
  }
 }
 if(parte==='contenedores'){
  enamel('placetaMayor','Calle Mayor')
  f.plane(.62,H-.41,.023,.68,.239,0xffffff,'placetaMayor')
  for(const x of [.085,L-1.76]){
   const h=alto(x)
   f.rod(x,suelo(x)-.13,.094,x,h+2.55,.09,.078,0x978a76,7,.058)
   light(f,x,h+1.42)
  }
 }
}

// Los cables bajan desde la fachada rosa al poste en la ochava.
// El tendido al otro extremo acompaña la caída de Mayor.
function tendido(){
 const poste=[22.36,-906.41],y=ground(...poste)
 const f=frame(poste[0],y,poste[1])
 f.rod(0,-.07,0,.066,5.79,0,.103,0x92745b,7,.068)
 for(const h of [4.27,4.52,4.74])f.rod(.055,h,0,.055,h+.066,0,.103,0x443b34)
 light(f,0,4.82)
 lod(1)
 for(const [x,h,z,offset,caida] of [
  [24.32,34.9,-901.88,4.3,.27],[24.46,35.86,-901.8,4.55,.29],
  [6.87,34.39,-922.07,4.65,.83],[6.87,34.12,-922.07,4.27,.81],
  [6.87,32.06,-922.07,3.04,.26]
 ]){
  const punto=t=>[x+(poste[0]-x)*t,h+(y+offset-h)*t-caida*Math.sin(t*Math.PI),z+(poste[1]-z)*t]
  for(let i=0;i<9;i++)tube(punto(i/9),punto((i+1)/9),.012,.012,0x383531,3)
 }
 lod(0)
}

// Ramas secas que se ven por encima de la pared desde la placeta.
function matorral(x,z,h,R){
 const f=frame(x,meshHeight(x,z),z)
 for(let j=0;j<9;j++){
  const u=R()*2.2-1.1,v=R()*1.7-.85,y=h*(.78+.22*R())
  const c=j%3?0x846b51:0x594a38
  f.rod(0,0,0,u*.68,y*.67,v*.64,.034,c,4,.019)
  for(const s of [-1,1]){
   const x=u+s*R()*.51,z=v+R()*.47-.235
   f.rod(u*.68,y*.67,v*.64,x,y*.88,z,.019,c,3,.011)
   for(const t of [-1,1])f.rod(x,y*.88,z,x+t*R()*.32,y+R()*.19,z+R()*.32,.011,c,3,.003)
  }
 }
}

export function tapiaMayor(pts){
 const paredes=tapiasPlaceta(pts),R=prng(12307)
 for(const [i,p] of paredes.entries()){
  tramo(p,paredes.at(i-1),paredes[(i+1)%paredes.length],R)
 }
 tendido()
 for(const [x,z,h] of [[17.1,-908.3,3.68],[13,-913.1,3.92],[9.1,-916.87,3.38],[12.6,-902.35,3.06]])matorral(x,z,h,R)
}
