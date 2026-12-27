// Esquina de García Lorca y Huertas. El origen es la unión del mirador
// con la fachada del portal, +u hacia el Montero y +v hacia la calle.
export const hunterPlot=29
const x=115.41,z=-1082.90,len=Math.hypot(8.46,2.98)
export const ux=8.46/len,uz=-2.98/len
export const siteY=25.8
export const streetPoint=(u,v)=>[x+ux*u-uz*v,z+uz*u+ux*v]
export function sitePoint(u,h,v){
 const [X,Z]=streetPoint(u,v)
 return [X,siteY+h,Z]
}

export const radius=1.54,divisions=24
export function bay(i,r=radius){
 const a=Math.PI*(i/divisions-.5)
 return [r*Math.sin(a)-radius,r*Math.cos(a)]
}
export const curve=Array.from({length:divisions+1},(_,i)=>bay(i))
export const outline=[[-3.19,-10.24],...curve,[len,0],[8.96,-10.28]]
export const hunterFootprint=outline.map(p=>streetPoint(...p))

// El paño viejo atravesaba la escalera. La cancela cerrada queda entre
// los dos machones centrales y el portal sigue fuera del recinto.
export const yard=[[-3.11,.04],[-3.11,1.08],[-2.65,1.98],[-.89,2.24],[.63,2.24],[3.36,1.59],[3.36,0]]
export const hunterFence={pts:yard.map(p=>streetPoint(...p)),type:'stone',height:1.55,hunter:true}

// Huellas de abanico al pie del mirador y tramo recto hasta el descansillo.
// El signo de r selecciona el lado del peldaño.
export const stepCount=14,landing=2.72
export function stair(i,r){
 const a=Math.min(i,6)*Math.PI/12
 return [.92-(1.05+r)*Math.cos(a)+Math.max(0,i-6)*.206,1.9-(1.05+r)*Math.sin(a)]
}
export const stepTop=i=>.23+(landing-.23)*i/stepCount

// La cubierta y el volumen de la caja de escalera sirven también de
// cobertura en los tres modos. Cada faldón empieza por su alero.
export function hunterRoof(eave,peak){
 const hipA=[1.43,peak,-5.1],hipB=[4.4,peak,-5.1]
 const a=[-3.54,eave,-10.64],b=[-3.43,eave,.36],c=[len+.36,eave,.36],d=[9.32,eave,-10.64]
 const slopes=[[a,b,hipA],[b,c,hipB,hipA],[c,d,hipB],[d,a,hipA,hipB]]
 const tip=[-radius,eave+.68,0]
 const edge=i=>{const [u,v]=bay(i,radius+.36);return [u,eave,v]}
 for(let i=0;i<divisions;i++)slopes.push([edge(i),edge(i+1),tip])
 const back=[-radius,eave+.59,-2.16]
 slopes.push([edge(divisions),back,tip],[back,edge(0),tip])
 slopes.push([[-.21,eave-.21,1.97],[3.64,eave-.21,1.97],[3.64,eave+.1,-.04],[-.21,eave+.1,-.04]])
 return slopes
}
export function hunterShell(top,peak){
 const walls=hunterFootprint.map((p,i,pts)=>[p,pts[(i+1)%pts.length],top])
 const tiles=[]
 for(const slope of hunterRoof(top-siteY,peak-siteY)){
  const [a,b,c,d]=slope.map(p=>sitePoint(...p))
  tiles.push([a,b,c])
  if(d)tiles.push([a,c,d])
 }
 const gables=[]
 for(const r of [-.51,.51]){
  const p=(i,y)=>{const [u,v]=stair(i,r);return sitePoint(u,y,v)}
  for(let i=0;i<stepCount;i++)gables.push([p(i,0),p(i+1,0),p(i+1,stepTop(i+1)),p(i,stepTop(i+1))])
 }
 gables.push([sitePoint(2.56,0,1.48),sitePoint(3.36,0,1.48),sitePoint(3.36,landing,1.48),sitePoint(2.56,landing,1.48)])
 return {walls,tiles,gables}
}
