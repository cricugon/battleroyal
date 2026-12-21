import {PLAYER_HEIGHT} from './catalog.js'

// Cubillico 3. U sigue la calle, V va hacia el fondo de la parcela.
// La fachada arranca al final de la valla de la casa roja.
export const width=Math.hypot(15.24,1.73),depth=7.42
export const dx=15.24/width,dz=-1.73/width
export const point=(u,v)=>[114.11+u*dx-v*dz,-841.4+u*dz+v*dx]
export const local=(x,z)=>[(x-114.11)*dx+(z+841.4)*dz,(z+841.4)*dx-(x-114.11)*dz]
export const footprint=[point(0,0),point(width,0),point(width,depth),point(0,depth)]
export const nearSite=(x,z)=>x>112&&x<133&&z> -846&&z< -831
export const levels=[40.56,44.65,47.8,50.95]
export const boxes=[]
function add(kind,l,r,f,b,bottom,top){
 boxes.push({kind,u:(l+r)/2,v:(f+b)/2,y:(bottom+top)/2,w:r-l,d:b-f,h:top-bottom,
  l,r,f,b,bottom,top})
}

// Fachada tapiada. Se entra por el patio del 31. El fondo comunica
// con un corral sin salida a la calle, para volver tras una caída corta.
const first=levels[1]-.25
add('brick',0,width,0,.24,39,first)
add('brick',0,12.35,depth-.24,depth,39,first)
add('beam',12.35,14.22,depth-.24,depth,43.68,first)
add('brick',14.22,width,depth-.24,depth,39,first)
add('brick',width-.24,width,.24,depth-.24,39,first)
add('brick',0,.24,.24,4.16,39,first)
add('brick',0,.24,6.26,depth-.24,39,first)
add('beam',0,.24,4.16,6.26,43.32,first)

// Dos tramos por piso. Los huecos se recortan también en la cubierta.
// La última losa deja dos terrazas abiertas en la planta inmediatamente inferior.
const start=5.32,end=9.55,turn=11.39,front=1.94,back=5.48,mid=(front+back)/2
const outlines=[]
for(let k=1;k<levels.length;k++){
 const roof=k===3,top=levels[k],low=levels[k-1],landing=(low+top)/2
 const L=roof?2.45:0,R=roof?13.06:width,F=roof?.94:0,B=roof?6.92:depth
 outlines.push({l:L,r:R,f:F,b:B,top})
 function slab(l,r,f,b){add('floor',l,r,f,b,top-.25,top)}
 slab(L,start,F,B)
 slab(turn,R,F,B)
 slab(start,turn,F,front)
 slab(start,turn,back,B)
 if(k===1){
  slab(.83,3.98,-.67,0)
  slab(6.14,9.21,-.67,0)
  slab(11.98,14.54,-.67,0)
 }
 for(const v of [F,B-.31])add('beam',L,R,v,v+.31,top-.41,top-.25)
 for(const u of [L+.165,4.93,11.76,R-.165]){
  for(const v of [F+.155,B-.155]){
   add('column',u-.155,u+.155,v-.155,v+.155,k===1?39:low,top-.41)
  }
 }
 if(!roof)for(const u of [.16,width-.16]){
  add('column',u-.16,u+.16,3.41,3.75,k===1?39:low,top-.25)
 }
 add('landing',end,turn,front,back,landing-.24,landing)
 const n=k===1?12:10,run=(end-start)/n
 for(let i=0;i<n;i++){
  const rise=(i+1)*(landing-low)/n
  add('step',start+i*run,start+(i+1)*run,front,mid,low+rise-.285,low+rise)
  add('step',end-(i+1)*run,end-i*run,mid,back,landing+rise-.285,landing+rise)
 }
}

// La pisada interpola las huellas para que la cámara no cabecee en
// cada escalón. Los proyectiles sí chocan con los peldaños individuales.
const horizontal=boxes.filter(o=>o.kind==='floor'||o.kind==='landing')
const climb=.24
export function siteFloor(x,z,feet,r){
 const [u,v]=local(x,z)
 let best=-Infinity
 // En el borde exterior, espera a que ambos pies hayan pasado el muro
 // o pilar inferior. En el hueco de escalera solo cuenta el centro.
 for(const o of outlines){
  if(o.top>feet+climb)continue
  const a=Math.max(0,o.l-u,u-o.r),b=Math.max(0,o.f-v,v-o.b)
  if((a||b)&&a*a+b*b<=r*r)best=o.top
 }
 for(const o of horizontal){
  if(o.top>feet+climb||o.top<=best)continue
  const margin=o.kind==='landing'?0:.02
  if(u>=o.l-margin&&u<=o.r+margin&&v>=o.f-margin&&v<=o.b+margin)best=o.top
 }
 if(u>=start&&u<=end&&v>=front&&v<=back){
  const t=(u-start)/(end-start)*.5
  for(let k=1;k<levels.length;k++){
   const y=levels[k-1]+(levels[k]-levels[k-1])*(v<mid?t:1-t)
   if(y<=feet+climb&&y>best)best=y
  }
 }
 return best
}

function touches(o,u,v,r){
 // Los pies se apoyan por el centro. Los pilares y la fábrica de
 // ladrillo, en cambio, deben respetar todo el radio del personaje.
 if(o.kind==='step'||o.kind==='landing'||o.kind==='floor'||o.kind==='beam')
  return u>=o.l&&u<=o.r&&v>=o.f&&v<=o.b
 const a=Math.max(0,o.l-u,u-o.r),b=Math.max(0,o.f-v,v-o.b)
 return a*a+b*b<r*r
}
export function siteBlocked(x,z,r,feet){
 const [u,v]=local(x,z)
 if(u< -r||u>width+r||v< -.67-r||v>depth+r)return false
 for(const o of boxes){
  if(o.bottom>=feet+PLAYER_HEIGHT||o.top<=feet+(o.kind==='step'?.31:climb))continue
  if(touches(o,u,v,r))return true
 }
 return false
}
export function siteCeiling(x,z,feet){
 const [u,v]=local(x,z)
 let top=Infinity
 for(const o of boxes)if(o.bottom>feet+1.3&&o.bottom<top&&touches(o,u,v,0))top=o.bottom
 return top-PLAYER_HEIGHT
}

// Caras de las mismas cajas que ve el jugador. Ni el nivel gráfico ni
// la visibilidad de los detalles cambian la cobertura de un forjado.
export function sitePanels(quad){
 for(const {l,r,f,b,bottom,top} of boxes){
  const corners=[point(l,f),point(r,f),point(r,b),point(l,b)]
  const at=y=>corners.map(([x,z])=>[x,y,z])
  const a=at(bottom),c=at(top)
  quad(...a.flat())
  quad(...c.flat())
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   quad(...a[i],...a[j],...c[j],...c[i])
  }
 }
}
