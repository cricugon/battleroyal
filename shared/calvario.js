// El eje largo de la cruz da a la subida de Mayor. Centro y giro de la
// plataforma según la ortofoto del PNOA, alturas estimadas en las fotos.
export const cruz={x:130.24,z:-692.81,dx:Math.cos(.242),dz:-Math.sin(.242),half:1.88,rise:.615}
export const era=[[121.7,-679.85],[120.89,-694.96],[127,-705],[132.79,-706.22],
 [151.27,-703.07],[152,-697],[146,-676],[140,-662],[127.35,-664.05]]
export const solarFragua=[[152.87,-756.43],[162.42,-749.58],[170.85,-751.96],
 [175.4,-762.1],[167.86,-767.23],[160.92,-771.96]]
export const esquina=[[124.81,-749.93],[127.07,-741.47],[133.69,-742.97],[132.92,-751.39]]
// Cerramiento entre las dos naves. El plano solo necesita el perímetro.
export const gate=[[148.28,-711.39],[150.265,-705.866]]
export const fence=[gate[1],[151.27,-703.07],[156.82,-706.38],[165.89,-711.77],[171.33,-715.05]]
export const banco=[149.79,-752.33,-.514,.858]
// Losa baja tras la cruz, tubos y palés junto a la pista de tierra.
export const acopios=[
 [134.2,-674.15,-.31,6.45,3.15,.84],
 [151.8,-687.6,1.289,6.13,2.1,1.54],
 [149.74,-685.82,-.26,1.15,1.01,1.2],
 [151.62,-682.48,-.17,1.48,1.26,.91],
 [153.02,-694.65,-.27,2.44,1.25,1.26]
]
export function point(u,v){
 return [cruz.x+u*cruz.dx-v*cruz.dz,cruz.z+u*cruz.dz+v*cruz.dx]
}
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
export const plinto=corners.map(([u,v])=>point(u*cruz.half,v*cruz.half))
export function pisoEra(x,z,base,meshHeight){
 const a=x-cruz.x,b=z-cruz.z
 if(Math.abs(a)>2.8||Math.abs(b)>2.8)return base
 const d=Math.max(Math.abs(a*cruz.dx+b*cruz.dz),Math.abs(b*cruz.dx-a*cruz.dz))-cruz.half
 if(d>.34)return base
 const t=Math.max(0,d/.34)
 return base+(meshHeight(cruz.x,cruz.z)+cruz.rise-base)*(1-t*t*(3-2*t))
}

// Las hiladas de ladrillo comparten sección con la silueta de tiro.
// Cota inferior, número de hiladas, anchura y fondo.
export const hilada=.076
export const ladrillos=[
 [0,20,.912,.66],
 ...Array.from({length:6},(_,j)=>[20+j,1,.827-j*.103,.62-j*.071]),
 [26,5,.254,.198],[31,4,1.14,.198],[35,5,.254,.198]
]
export function obstaculosEra({barrier,face,meshHeight}){
 function bloque(pt,w,d,b,t){
  if(!face)return
  const p=corners.map(([u,v])=>pt(u*w*.5,v*d*.5))
  const level=([x,z],h)=>[x,h,z]
  const top=p.map(q=>level(q,t)),bottom=p.map(q=>level(q,b))
  face(top)
  face(bottom)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   face([bottom[i],bottom[j],top[j],top[i]])
  }
 }
 const y=meshHeight(cruz.x,cruz.z)+cruz.rise
 bloque(point,cruz.half*2,cruz.half*2,y-1,y)
 for(const [a,n,w,d] of ladrillos)bloque(point,w,d,y+a*hilada,y+(a+n)*hilada)
 barrier(point(-.28,0),point(.28,0),.33)
 for(const [x,z,r,w,d,h] of acopios){
  const u=Math.cos(r),v=Math.sin(r)
  const pt=(a,b)=>[x+u*a-v*b,z+v*a+u*b],base=meshHeight(x,z)
  bloque(pt,w,d,base-.5,base+h)
  for(let i=0;i<4;i++){
   const side=([a,b])=>pt(a*(w/2-.078),b*(d/2-.078))
   barrier(side(corners[i]),side(corners[(i+1)%4]),.08)
  }
 }
 const [x,z,u,v]=banco
 const pt=(a,b)=>[x+u*a-v*b,z+v*a+u*b],base=meshHeight(x,z)
 barrier(pt(-.74,0),pt(.74,0),.276)
 bloque(pt,1.88,.5,base+.37,base+.46)
 bloque((a,b)=>pt(a,b-.23),1.88,.072,base+.51,base+.93)
}
