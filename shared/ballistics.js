import {PLAYER_HEIGHT} from './catalog.js'
export {EYE_HEIGHT} from './catalog.js'

// Keep the clock of the burst across uneven frames. Never accumulate
// multiple shots during a stall or issue two rounds on the same tick.
export function nextShotAt(now,previous,interval,held){
 const late=now-previous
 return (held&&previous>0&&late>=0&&late<interval&&late<=80?previous:now)+interval
}

// The centre ray always follows the crosshair. Only the six surrounding
// pellets diverge, with a tighter pattern when using the sights.
export function shotDirection(yaw,pitch,index=0,aim=false){
 if(index){
  const spread=aim?.021:.033,angle=index*Math.PI/3
  yaw+=spread*Math.cos(angle)
  pitch+=spread*Math.sin(angle)
 }
 return {x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)}
}

export function shotDamage(gun,zone,distance){
 if(!zone||distance>gun.range)return 0
 const factor=zone==='head'?gun.head:zone==='legs'?.63:zone==='feet'?.32:1
 const fade=Math.max(0,distance-gun.effective)/(gun.range-gun.effective)
 return Math.round(gun.damage*factor*(1-fade*(1-gun.falloff)))
}

function hitDistance(o,d,target,radius,height,base=0){
 const x=o.x-target.x,z=o.z-target.z,y=o.y-target.y
 const A=d.x*d.x+d.z*d.z,B=x*d.x+z*d.z,C=x*x+z*z-radius*radius
 const det=B*B-A*C
 if(det<0||A<1e-10)return Infinity
 let near=Math.max(.02,(-B-Math.sqrt(det))/A),far=(-B+Math.sqrt(det))/A
 if(Math.abs(d.y)<.00001){if(y<base||y>height)return Infinity}
 else{
  const lo=(base-y)/d.y,hi=(height-y)/d.y
  near=Math.max(near,Math.min(lo,hi));far=Math.min(far,Math.max(lo,hi))
 }
 return near<=far?near:Infinity
}
// In car space a shot can hit the bodywork or pass through the windows
// to the driver's seat. Test the roof independently of the bonnet.
function hitCar(o,d,c,limit){
 const s=Math.sin(c.yaw),v=Math.cos(c.yaw),x=o.x-c.x,z=o.z-c.z
 const origins=[x*v-z*s,o.y-c.y,x*s+z*v],dir=[d.x*v-d.z*s,d.y,d.x*s+d.z*v]
 function box(w,h,l,y){
  let a=.01,b=limit
  for(let i=0;i<3;i++){
   const r=i===0?w:i===1?h:l,q=origins[i]-(i===1?y:0)
   if(Math.abs(dir[i])<1e-8){if(Math.abs(q)>r)return;continue}
   const lo=(-r-q)/dir[i],hi=(r-q)/dir[i]
   a=Math.max(a,Math.min(lo,hi));b=Math.min(b,Math.max(lo,hi))
   if(a>b)return
  }
  limit=a
 }
 box(.92,.43,2.1,.54);box(.78,.055,1.08,1.48)
 return limit
}

// Offsets from the seated heads in the four vehicle models, in local +Z.
const cabinZ=[-.26,-.33,-.49,-.29],cabinY=[1.18,1.17,1.08,1.23]
function driverSeat(c){
 const s=Math.sin(c.yaw),v=Math.cos(c.yaw),type=c.seed%4,z=cabinZ[type]
 return {x:c.x+.35*v+z*s,y:c.y+cabinY[type],z:c.z+z*v-.35*s}
}

// Compare all intersections before applying damage. A wall, bonnet, or
// nearer target must stop even a headshot that lines up behind it.
export function traceShot(o,d,limit,actors,cars,dogs=[]){
 let distance=limit,target=null,zone=null
 function bodywork(c){
  const t=hitCar(o,d,c,distance)
  if(t>=distance)return
  distance=t
  target=c.destroyed?null:c
  zone=target?'car':null
 }
 for(const c of cars){
  if((c.x-o.x)**2+(c.z-o.z)**2<(distance+2.5)**2)bodywork(c)
 }
 for(const a of actors){
  if(a.dead||(a.x-o.x)**2+(a.z-o.z)**2>(distance+2.5)**2)continue
  if(a.car){
   bodywork(a)
   continue
  }
  if(a.vehicle){
   const seat=driverSeat(a.vehicle)
   const head=hitDistance(o,d,seat,.18,.16,-.13)
   const torso=hitDistance(o,d,seat,.28,-.13,-.65)
   const t=Math.min(head,torso)
   if(t<distance){distance=t;target=a;zone=t===head?'head':'torso'}
   continue
  }
  const head=hitDistance(o,d,a,.19,PLAYER_HEIGHT,1.49)
  const torso=hitDistance(o,d,a,.316,1.49,.86)
  const legs=hitDistance(o,d,a,.235,.86)
  const entry=Math.min(head,torso,legs)
  if(entry>=distance)continue
  // Keep the first contact for cover and ordering. Classify at the
  // closest point to the body's axis: up close, a ray aimed at a shoe
  // can enter the front of the broad collision volume at waist height.
  const axis=((a.x-o.x)*d.x+(a.z-o.z)*d.z)/(d.x*d.x+d.z*d.z)
  const height=o.y+Math.min(distance,Math.max(entry,axis))*d.y-a.y
  if(height>=1.49&&head<distance)zone='head'
  else if(height>=.86&&height<1.49&&torso<distance)zone='torso'
  else if(height<.86&&legs<distance)zone=height<.21?'feet':'legs'
  else zone=entry===head?'head':entry===torso?'torso':'legs'
  distance=entry;target=a
 }
 for(const dog of dogs){
  const t=hitDistance(o,d,dog,.42,.94)
  if(t<distance){distance=t;target=dog;zone='dog'}
 }
 return {target,distance,zone}
}
