import {BONANZA_Y} from './bonanza.js'

// Planta tomada de la ortofoto del PNOA. La z local positiva mira a la
// explanada de salida de la ITV y, en la gasolinera, hacia la N-322.
function local(x,z,u,v){
 const length=Math.hypot(u,v),dx=u/length,dz=v/length
 const point=(a,d)=>[x+a*dx-d*dz,z+a*dz+d*dx]
 return {x,z,dx,dz,point,boxes:[],panels:[]}
}
export const itv=local(22.493,-2421.732,25,97)
export const canoil=local(-19.369,-2394.258,-7,103)
export const almacen=local(13.746,-2456.698,100,6)
export const canales=[[-7.12,5.08,4.90],[-1.48,4.48,4.27]]
export const surtidores=[-2.67,2.67],columnas=[-5,5]
export const vuelos=[[-10.93,5.67],[9.28,5.67],[6.79,-5.67],[-6.72,-5.67]]

function mass(area,kind,x,z,w,d,h,base=-.12){
 area.boxes.push({kind,x,y:(base+h)/2,z,w,h:h-base,d,base})
}
function roof(area,w,d,eave,peak){
 for(const x of [-w,w]){
  area.panels.push([[0,peak,-d],[x,eave,-d],[x,eave,d],[0,peak,d]])
 }
}
const W=11.1,D=16.2
// Laterales corridos, oficina cerrada y dos pistas pasantes. Ni la viga
// sobre cada hueco ni el techo añaden una barrera invisible en la calzada.
mass(itv,'hall',-W+.13,0,.26,D*2,6.76)
mass(itv,'office',(W+.76)/2,0,W-.76,D*2,6.76)
for(const s of [-1,1]){
 const z=s*(D-.14)
 let from=-W+.26
 for(const [x,w,h] of canales){
  mass(itv,'hall',(from+x-w/2)/2,z,x-w/2-from,.28,6.76)
  mass(itv,'hall',x,z,w,.28,6.76,h)
  from=x+w/2
 }
 for(const [w,h,b] of [[22.2,7.1,6.76],[13.2,7.54,7.1],[5.8,7.97,7.54]])
  mass(itv,'hall',0,z,w,.28,h,b)
 for(const d of [4.1,11.3]){
  mass(itv,'machine',-4.14,s*d,.72,1.08,1.27,0)
  mass(itv,'monitor',-4.14,s*d,1.10,.12,2.24,1.70)
 }
}
roof(itv,W+.11,D-.18,6.74,7.72)

mass(canoil,'shop',.02,-8.99,13.50,6.64,3.83)
mass(canoil,'island',0,0,10.94,1.03,.15)
for(const x of columnas)mass(canoil,'post',x,0,.44,.60,5.01,.15)
for(const x of surtidores)mass(canoil,'pump',x,0,1.33,.68,2.19,.15)
mass(canoil,'pylon',18.9,12.7,.50,1.82,5.69)
for(const h of [4.97,5.86])canoil.panels.push(vuelos.map(([x,z])=>[x,h,z]))
for(let i=0;i<vuelos.length;i++){
 const j=(i+1)%vuelos.length
 const [lower,upper]=canoil.panels
 canoil.panels.push([lower[i],lower[j],upper[j],upper[i]])
}
mass(almacen,'shed',0,0,21.4,31.4,5.6)
roof(almacen,10.87,15.87,5.6,6.78)
for(const z of [-15.7,15.7])almacen.panels.push([[-10.7,5.6,z],[10.7,5.6,z],[0,6.78,z]])

// Una misma definición genera las huellas en world.js, las caras para
// los disparos y los volúmenes del modelo. Solo tocan el suelo las bases.
export function serviciosObstacles({solidFootprint,face}){
 for(const {point,boxes,panels} of [itv,canoil,almacen]){
  for(const {x,z,w,d,h,base} of boxes){
   const outline=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>point(x+u*w/2,z+v*d/2))
   if(base<=.15)solidFootprint?.(outline)
   if(!face)continue
   const low=outline.map(([a,b])=>[a,BONANZA_Y+base,b])
   const high=outline.map(([a,b])=>[a,BONANZA_Y+base+h,b])
   for(let i=0;i<4;i++){
    const j=(i+1)%4
    face([low[i],low[j],high[j],high[i]])
   }
   face(high)
   if(base>.15)face(low)
  }
  if(face)for(const panel of panels)face(panel.map(([u,h,v])=>{
   const [x,z]=point(u,v)
   return [x,BONANZA_Y+h,z]
  }))
 }
}
