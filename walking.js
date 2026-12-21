import walks from './geo/sidewalks.json'
import {schoolParcel} from './schoolGround.js'
import {forecourtRise} from './shared/forecourt.js'
import {clamp,meshHeight,ground,mix} from './world.js'
// Only the raised strips define a kerb, including the dropped entrances.
// Store short lists for a 12 m neighbourhood for foot traffic and the camera.
const bins=new Map(),cell=v=>Math.floor(v/12)
const [A,C,D,E,F]=schoolParcel
for(let [x,z,u,v,width,,gate] of [...walks,[...A,...F,1.344,1,2],[...F,...E,1.213],[...E,...D,1.521],[...D,...C,.824]]){
 const len=Math.hypot(u-x,v-z)
 let data={x,z,len,width,gate,dx:(u-x)/len,dz:(v-z)/len}
 for(let i=cell(Math.min(x,u)-width-1);i<=cell(Math.max(x,u)+width+1);i++)
  for(let j=cell(Math.min(z,v)-width-1);j<=cell(Math.max(z,v)+width+1);j++){
   const k=i*1e4+j
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(data)
  }
}
export function walkingY(x,z){
 const strips=bins.get(cell(x)*1e4+cell(z)),natural=ground(x,z)
 const rise=forecourtRise(x,z)
 if(rise)return meshHeight(x,z)+.017+rise
 if(!strips)return natural
 let offset=0
 for(let w of strips){
  const u=(x-w.x)*w.dx+(z-w.z)*w.dz,v=(z-w.z)*w.dx-(x-w.x)*w.dz
  const gap=Math.min(u,w.len-u,v,w.width-v)
  if(gap<-.177)continue
  let t=clamp(.5+gap/.354)
  let drop=w.gate===2?clamp(.2+1.69*(Math.abs(u-12.5)-1.75),.2,1):w.gate?.46:1
  offset=Math.max(offset,t*t*(3-2*t)*drop*mix(.117,.089,clamp(v/w.width)))
 }
 return offset?natural+offset+clamp(meshHeight(x,z)-natural,-.032,.032)*clamp(offset/.07):natural
}
