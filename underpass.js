import {face,chunk,frame,tube} from './geometry.js'
import {x0,z0,co,si,deck,tunnelPanels,stairways} from './shared/tunnel.js'
export {approach,underfoot,passable} from './shared/tunnel.js'

const steel=0xa9adae,blue=0x28468e
const colors={
 road:0x989087,shaded:0x706b65,ceiling:0x878479,white:0xf7f4e9,steel,
 walk:0xbdb5a8,tread:0x77809a,riser:0x334775,wall:0xfff0d7,cap:0xd9d3c7
}
function rails({at,height,knots}){
 // Painted steel stringers and balusters follow the two flights separately.
 const rail=(a,b)=>tube(a,b,.026,.026,blue,6)
 for(const d of [-.88,.88]){
  const point=(s,h)=>at(s,d,height(s,d)+h)
  for(let j=1;j<knots.length;j++){
   const a=knots[j-1],b=knots[j],n=Math.ceil((b-a)/.19)
   for(let k=1;k<n;k++){
    const s=a+(b-a)*k/n
    tube(point(s,-.075),point(s,1.02),.016,.016,blue,4)
   }
   for(const h of [.11,.72,1.02])rail(point(a,h),point(b,h))
  }
  for(const s of knots)rail(point(s,-.075),point(s,1.02))
 }
}
export function tunnelGeometry(){
 chunk(x0,z0,4)
 tunnelPanels((points,kind)=>{
  const stone=kind==='wall'
  const uv=stone?points.flatMap(([x,y,z])=>[(x+z*.37)*.48,y*.49]):[0,0,1,0,1,1,0,1]
  face(points,colors[kind],stone?'stone':'plaster',uv)
 })
 // The thin railings are only visible close to the crossing.
 chunk(x0,z0)
 const {rod}=frame(x0,0,z0,co,si)
 for(const sign of [-1,1]){
  const u=sign*5.7
  for(let i=0;i<=6;i++){
   const v=-3.6+1.2*i,y=deck(u,v)
   rod(u,y-.04,v,u,y+1.03,v,.051,0x73797c,6)
   if(i===6)break
   for(const h of [.47,.64,.81,1.03]){
    const t=u-sign*(h===.64?.07:.025)
    rod(t,y+h,v,t,deck(u,v+1.2)+h,v+1.2,.041,steel,6)
   }
  }
 }
 for(const flight of stairways)rails(flight)
}
