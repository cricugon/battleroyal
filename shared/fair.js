// Local metres, east and south. Keep the existing arena at (-164,-965.08).
// The porch follows the back of the stands, then turns towards the access road.
import earcut from 'earcut'
import {fairBoundary} from './fairWall.js'
const {sin,cos,PI}=Math
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
export const slab=19.99,asphalt=19.56,ceiling=23.18,roof=23.48
export const ring=(a,r)=>[-164+r*sin(a),-965.08-r*cos(a)]
export const arc=(x,z,r,a,b,n)=>Array.from({length:n+1},(_,i)=>{
 const t=a+(b-a)*i/n
 return [x+r*cos(t),z+r*sin(t)]
})
const ringArc=(a,b,r,n)=>arc(-164,-965.08,r,a-PI/2,b-PI/2,n)
const west=arc(-164,-984.68,5.26,-PI,-PI/2,11)
const middle=arc(-145.8,-982.68,8.25,-2.576,-.3,28)
const east=arc(-134.8,-980.84,4.95,-1.78,.27,15)
export const front=[...west,...ringArc(0,.448,24.86,14).slice(1),...middle,...east]
export const tower=[-135.46,-977.54],towerRadius=2.28
export const barrel=arc(...tower,towerRadius+.009,-.34,PI*2-.34,48).slice(0,-1)
const corner=arc(...tower,towerRadius,-.26,1.31,13)
export const laneFacade=[corner.at(-1),[-149.79,-971.09]]
const easternEnd=[-134.82,-982.69]
const back=ringArc(.99,-.262,19.71,23)
export const shopFront=[...ringArc(-.245,.81,20.72,5),easternEnd]
export const room=[...shopFront,...corner,laneFacade[1],...back]
export const canopy=[...front,[-133.28,-978.15],...corner.slice(1),laneFacade[1],...back]
export const platform=[...front,[-133.28,-978.15],easternEnd,shopFront.at(-2),...shopFront.slice(0,-2).reverse()]
export const eye=[-145.8,-985.02],eyeRadius=2.66
export const well=arc(...eye,eyeRadius,0,PI*2,48).slice(0,-1)
export const laneWall=[[-147.7,-967.28],[-141.6,-968.06],[-136.16,-969.59],[-131.82,-970.8],[-125.34,-972.8]]
export const yard=[[-185.64,-977.38],[-180.38,-985.70],[-171.45,-980.56],[-178.82,-973.22]]
export const annex=[[-175.7,-986.28],[-172.06,-984.04],[-174.48,-980.08],[-178.11,-982.3]]
export const eastShed=[[-126.22,-991.83],[-122.49,-991.32],[-118.41,-983.62],[-121.76,-981.91]]
export const apron=[yard[1],...fairBoundary,[-107.84,-979.33],...laneWall.slice().reverse(),[-148.32,-972.53],
 [-151.1,-979.62],[-162.07,-984.87],[-172,-983.5]]
export const along=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
export const serviceFence=Array.from({length:7},(_,i)=>along(yard[1],fairBoundary[0],i/6))
// Bin, wooden reel and crate against the chain link at the end of the lane.
export const serviceItems=[[.32,.22,.85],[.54,.45,.69],[.76,.31,.51]].map(([t,r,h])=>{
 const [x,z]=along(serviceFence[0],serviceFence.at(-1),t)
 return {x:x+.7,z:z+.36,r,h}
})
export const rampStart=.062,rampEnd=.445,rampInner=24.86,rampOuter=26.34
export const rampHeight=a=>slab-.035-(slab-.035-asphalt)*clamp((a-rampStart)/(rampEnd-rampStart))
export const rampPath=ringArc(0,rampEnd,rampOuter,16)
export const rail=[...arc(-164,-984.68,rampOuter-19.60,-PI,-PI/2,10),
 ...rampPath.slice(1)].map(([x,z])=>[x,z,rampHeight(Math.max(0,Math.atan2(x+164,-965.08-z)))])
export const posts=[west[2],west[7],...ringArc(0,.448,24.86,3),...middle.filter((_,i)=>i%5===3),
 east[0],east[5],east[10],east[15]].map(([x,z],i)=>[i===8?x+.32:x,z+.14])
// Follow the outside edge of the canopy. Two intermediate treads lead up
// to the platform, while the long western ramp reaches it without steps.
const nosing=[...middle.slice(4),...east]
function offset(d){
 return nosing.map(([x,z],i)=>{
  const [a,b]=nosing[Math.max(0,i-1)],[c,e]=nosing[Math.min(nosing.length-1,i+1)]
  const s=d/Math.hypot(c-a,e-b)
  return [x+(e-b)*s,z-(c-a)*s]
 })
}
export const treads=[nosing,offset(.34),offset(.68)]
export const rampLip=rail.map(([x,z,h],i)=>{
 const cz=i<10?-984.68:-965.08,d=Math.hypot(x+164,z-cz)
 return [x-(x+164)*1.48/d,z-(z-cz)*1.48/d,h]
})
export function deckEdges(emit){
 for(const end of [0,-1])emit(panel(rampLip.at(end),rail.at(end),19.41,rail.at(end)[2]),'yellow')
 for(let i=1;i<rail.length;i++){
  const a=rail[i-1],b=rail[i],c=rampLip[i],d=rampLip[i-1]
  emit([at(a,a[2]),at(b,b[2]),at(c,c[2]),at(d,d[2])],'ramp')
  emit([at(a,19.36),at(b,19.36),at(b,b[2]),at(a,a[2])],'yellow')
 }
 for(let k=1;k<treads.length;k++){
  const h=slab-.143*k
  for(const end of [0,-1])emit(panel(treads[k-1].at(end),treads[k].at(end),19.39,h),'yellow')
  for(let i=1;i<nosing.length;i++){
   const a=treads[k][i-1],b=treads[k][i],c=treads[k-1][i],d=treads[k-1][i-1]
   emit([a,b,c,d].map(p=>at(p,h)),'paving')
   emit(panel(a,b,k===2?19.39:h-.143,h),'yellow')
  }
 }
}

// The DEM falls towards the pool. Level only the paved apron, retaining the
// pitch, basin and street elevations beyond its feathered perimeter.
export function fairTerrain(x,z,y){
 if(x< -187||x> -115||z< -1005||z> -970)return y
 const north=-995.38+.086*(x+165.35)+Math.min(0,(x+165.35)*.41)
 const w=smooth(Math.min((x+187)/9,(-115-x)/11,(z+1005)/5,(z-north+6)/6,(-970-z)/8))
 const d=Math.hypot(x+164,z+965.08)
 return y+w*(asphalt-y)*smooth((d-19.62)/3.35)
}
export function flatFaces(outline,y,cutout=[]){
 const points=outline.concat(cutout)
 const indices=earcut(points.flat(),cutout.length?[outline.length]:undefined)
 const faces=[]
 for(let i=0;i<indices.length;i+=3)faces.push(indices.slice(i,i+3).map(j=>at(points[j],y)))
 return faces
}
export const at=([x,z],h)=>[x,h,z]
export const panel=(a,b,base,top)=>[at(a,base),at(b,base),at(b,top),at(a,top)]
export const pairs=(pts,loop=false)=>pts.slice(0,loop?pts.length:-1).map((a,i)=>[a,pts[(i+1)%pts.length]])
export const roofFaces=flatFaces(canopy,ceiling,well)
export const deckFaces=flatFaces(platform,slab)
export const sideTower=[[-164.1,-985.02],[-155.4,-983.61],[-142.9,-979.2]]
export const shadePosts=[[-131.5,-989.45],[-125.46,-985.91]]
export function shadePoint(u,v){
 // Follow the curved blue fascia so the fabric clears the bunting below.
 const j=u*(east.length-1),i=Math.min(east.length-2,Math.floor(j))
 const rim=along(east[i],east[i+1],j-i)
 const [x,z]=along(along(...shadePosts,u),rim,v)
 return [x,23.54-v*.35-.412*sin(v*PI)-.18*sin(u*PI),z]
}
export function shadePanels(emit){
 for(let i=0;i<8;i++)for(let j=0;j<10;j++){
  const u=i/8,v=j/10,U=(i+1)/8,V=(j+1)/10
  emit([shadePoint(u,v),shadePoint(U,v),shadePoint(U,V),shadePoint(u,V)],[u,v,U,v,U,V,u,V])
 }
}

export function fairObstacles({barrier,solid,face,ground}){
 for(const [outline,h] of [[room,ceiling],[yard,22.26],[annex,22.58],[eastShed,22.63]]){
  for(const [a,b] of pairs(outline,true)){
   barrier(a,b,.091)
   if(face)face(panel(a,b,17,h))
  }
  if(face&&outline!==room)for(const tri of flatFaces(outline,h))face(tri)
 }
 for(const line of [laneWall,serviceFence])for(const [a,b] of pairs(line)){
  barrier(a,b,line===serviceFence?.05:.11)
  if(face)face([at(a,18.9),at(b,18.9),at(b,ground(...b)+2.05),at(a,ground(...a)+2.05)])
 }
 for(const [a,b] of pairs(rail))barrier(a,b,.044)
 for(const {x,z,r,h} of serviceItems){
  solid(x,z,r)
  if(!face)continue
  const y=ground(x,z),rim=arc(x,z,r,0,PI*2,8).slice(0,-1)
  for(const [a,b] of pairs(rim,true)){
   face(panel(a,b,y-.07,y+h))
   face([at(a,y+h),at(b,y+h),[x,y+h,z]])
  }
 }
 for(const [x,z] of [...posts,...shadePosts]){
  solid(x,z,.075)
  if(!face)continue
  face(panel([x-.068,z],[x+.068,z],19.46,ceiling))
  face(panel([x,z-.068],[x,z+.068],19.46,ceiling))
 }
 if(!face)return
 shadePanels(face)
 for(const [a,b] of pairs(barrel,true))face(panel(a,b,19.28,26.99))
 for(const tri of flatFaces(barrel,26.99))face(tri)
 for(const tri of roofFaces)face(tri)
 for(const tri of flatFaces(well,roof+.31))face(tri)
 for(const tri of deckFaces)face(tri)
 deckEdges(face)
 for(const [a,b] of pairs(front))face(panel(a,b,19.41,slab))
}
