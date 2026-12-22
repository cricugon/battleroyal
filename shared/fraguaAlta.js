import data from '../data.json'

// Las dos casas con banco miran a poniente. El desplazamiento se mide
// desde el centro de la fachada, positivo hacia el solar.
export const frentesBanco=[[328,3,-2.61],[330,10,-2.51]]
export const bancosFragua=frentesBanco.flatMap(([i,j,u])=>{
 const pts=data.houses[i].pts
 const [x,z]=pts[j],[X,Z]=pts[(j+1)%pts.length],len=Math.hypot(X-x,Z-z)
 const dx=(X-x)/len,dz=(Z-z)/len
 return [-.63,0,.63].map(t=>[(x+X)/2+(u+t)*dx-.428*dz,(z+Z)/2+(u+t)*dz+.428*dx,.315,.958,.28])
})

// El hastial de la casa baja da al solar. Dos faldones de teja hasta
// los extremos de la cumbrera, sin recortar esa esquina a cuatro aguas.
export function tejadoFragua(pts,walls,top,peak){
 const [a,b,c,d,e]=pts.map(([x,z])=>[x,top,z])
 const ridge=(p,q,t)=>[p[0]+(q[0]-p[0])*t,peak,p[2]+(q[2]-p[2])*t]
 const m=ridge(d,c,.43),n=ridge(e,a,.48)
 const tiles=[[d,e,n],[d,n,m],[n,a,b],[n,b,m],[b,c,m]]
 const gable=(p,q,r)=>[[(p[0]+q[0])/2,top,(p[2]+q[2])/2],q,r,p]
 return {walls,tiles,gables:[gable(e,a,n),gable(c,d,m)]}
}
