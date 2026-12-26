import walks from './geo/sidewalks.json'
import {sidewalkCorners} from './shared/sidewalkCorners.js'
import {schoolParcel} from './schoolGround.js'
import {forecourtRise} from './shared/forecourt.js'
import {barFloor} from './shared/barWalk.js'
import {kerb} from './shared/mayor.js'
import {pisoEra} from './shared/calvario.js'
import {storeY} from './shared/superM.js'
import {estancoY} from './shared/estanco.js'
import {hallY} from './shared/townHall.js'
import {barY} from './shared/barNuevo.js'
import {churchY} from './shared/church.js'
import {platform,slab,rampHeight,rampInner,rampOuter,rampEnd,rail} from './shared/fair.js'
import {clamp,meshHeight,ground,mix,inside,lineDist,inChurchGarden} from './world.js'
// Only the raised strips define a kerb, including the dropped entrances.
// Store short lists for a 12 m neighbourhood for foot traffic and the camera.
const bins=new Map(),cell=v=>Math.floor(v/12)
const [A,C,D,E,F]=schoolParcel
for(const strip of [...walks,[...A,...F,1.344,1,2],[...F,...E,1.213],[...E,...D,1.521],[...D,...C,.824]]){
 const [x,z,u,v,width,,gate]=strip
 const len=Math.hypot(u-x,v-z)
 let data={x,z,len,width,gate,dx:(u-x)/len,dz:(v-z)/len,corner:sidewalkCorners.get(strip)}
 for(let i=cell(Math.min(x,u)-width-1);i<=cell(Math.max(x,u)+width+1);i++)
  for(let j=cell(Math.min(z,v)-width-1);j<=cell(Math.max(z,v)+width+1);j++){
   const k=i*1e4+j
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(data)
  }
}
// Interpolate across the two treads and around their end caps. Crossing
// the raised kerb from the ramp also needs a continuous camera height.
function fairFloor(x,z){
 if(x< -171||x> -129||z< -993||z> -977)return
 if(inside(x,z,platform))return slab
 let gap=.68
 for(let i=0,j=platform.length-1;i<platform.length;j=i++){
  const a=platform[j],b=platform[i]
  if(x<Math.min(a[0],b[0])-gap||x>Math.max(a[0],b[0])+gap||
     z<Math.min(a[1],b[1])-gap||z>Math.max(a[1],b[1])+gap)continue
  gap=Math.min(gap,lineDist(x,z,a,b))
 }
 let y=ground(x,z)
 if(x>=-164){
  const a=Math.atan2(x+164,-965.08-z),r=Math.hypot(x+164,z+965.08)
  if(a<rampEnd&&r>rampInner-.08&&r<rampOuter)y=rampHeight(a)
 }else if(Math.hypot(x+164,z-rail[0][1])<rampOuter-19.60){
  y=mix(y,rampHeight(0),clamp((rail[0][1]-z)/.68))
 }
 return mix(slab,y,gap/.68)
}
export function walkingY(x,z){
 const shop=storeY(x,z)??estancoY(x,z)??hallY(x,z)??barY(x,z)??churchY(x,z)
 if(shop!==undefined)return shop
 const travesia=barFloor(x,z)
 if(travesia!==undefined)return travesia
 const raised=fairFloor(x,z)
 if(raised!==undefined)return raised
 const strips=bins.get(cell(x)*1e4+cell(z)),natural=ground(x,z)
 if(x>127&&x<134&&z> -696&&z< -689)return pisoEra(x,z,natural,meshHeight)
 if(inChurchGarden(x,z))return Math.max(natural,meshHeight(x,z)+.091)
 const rise=forecourtRise(x,z)
 if(rise)return meshHeight(x,z)+.017+rise
 if(x>12&&x<36&&z> -933&&z< -908){
  let gap=.41
  for(let i=1;i<kerb.length;i++)gap=Math.min(gap,lineDist(x,z,kerb[i-1],kerb[i]))
  if(gap<.41){
   const t=gap/.41
   return mix(meshHeight(x,z)+.107,natural,t*t*(3-2*t))
  }
 }
 if(!strips)return natural
 let offset=0
 for(let w of strips){
  const u=(x-w.x)*w.dx+(z-w.z)*w.dz,v=(z-w.z)*w.dx-(x-w.x)*w.dz
  let gap=Math.min(u,w.len-u,v,w.width-v)
  if(w.corner&&u<.18&&u>-1.2&&v>0){
   const {from,to,turn}=w.corner
   const span=mix(to,from,clamp(Math.atan2(u,v)/turn))
   gap=Math.max(gap,span-Math.hypot(u,v))
  }
  if(gap<-.177)continue
  let t=clamp(.5+gap/.354)
  let drop=w.gate===2?clamp(.2+1.69*(Math.abs(u-12.5)-1.75),.2,1):w.gate?.46:1
  offset=Math.max(offset,t*t*(3-2*t)*drop*mix(.117,.089,clamp(v/w.width)))
 }
 return offset?natural+offset+clamp(meshHeight(x,z)-natural,-.032,.032)*clamp(offset/.07):natural
}
