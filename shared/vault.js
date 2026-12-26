import {blocked,nearbyObstacles,meshHeight,mix,clamp} from '../world.js'
import {PLAYER_HEIGHT,PLAYER_RADIUS,floorY} from './physics.js'
import {passable,approach} from './tunnel.js'
import {inBounds} from './perimeter.js'
import {onLedge,ledgeJump,balconyPose} from './ledges.js'
import {drumX,drumZ} from './balconZapateros.js'
import {grate,lip,point} from './rejaZapateros.js'
import {advanceRoof,roofJump,nearCorreos} from './trepaTejados.js'
import {correosDeck} from './tejadosCorreos.js'
import {belfryY,churchLocal,churchPoint} from './church.js'

const [grateX,,grateZ]=point(grate.u,0,grate.depth)
const reach=1.22,facing=Math.cos(35*Math.PI/180)
const minLanding=.65,maxLanding=.85,sampleStep=.05
const smooth=t=>t*t*(3-2*t)

export function actorBlocks(actor,x,z,elevation=0){
 if(actor.dead)return false
 const dx=x-actor.x,dz=z-actor.z
 if(!actor.car)return dx*dx+dz*dz<.207
 if(elevation>=1.42||dx*dx+dz*dz>6.4)return false
 const s=Math.sin(actor.yaw),c=Math.cos(actor.yaw)
 return Math.abs(dx*c-dz*s)<1.07&&Math.abs(dx*s+dz*c)<2.141
}

// Project onto the wall normal, never along a diagonal through a corner.
// The same nearby colliders are used for solo play and by the server.
export function planVault(p,occupied){
 if(p.vault||p.dead||p.jump||p.vy)return
 if(p.deck===belfryY)return jumpFromTower(p)
 const onRoof=p.deck===lip.top||p.deck===correosDeck
 if(onRoof||nearCorreos(p)||Math.abs(p.x-grateX)<1.5&&Math.abs(p.z-grateZ)<1.5){
  const roof=roofJump(p,floorY(p),occupied)
  if(roof||onRoof)return roof
 }
 if(p.tunnel||onLedge(p.deck))return ledgeJump(p,floorY(p),occupied)
 if(Math.abs(p.x-drumX)<1.4&&Math.abs(p.z-drumZ)<1.4){
  const climb=ledgeJump(p,floorY(p),occupied)
  if(climb)return climb
 }
 if(p.pitch>1.1)return
 const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw)
 for(const wall of nearbyObstacles(p.x,p.z)||[]){
  const profile=wall.vault
  if(!profile||profile.height>PLAYER_HEIGHT)continue
  const [a,b]=wall.a,dx=wall.b[0]-a,dz=wall.b[1]-b,len=Math.hypot(dx,dz)
  if(len<.82)continue
  const u=((p.x-a)*dx+(p.z-b)*dz)/len
  if(u<.4||u>len-.4)continue
  const x=a+dx*u/len,z=b+dz*u/len,start=Math.hypot(x-p.x,z-p.z)
  if(start>reach||start<wall.r+PLAYER_RADIUS-.001)continue
  const nx=(x-p.x)/start,nz=(z-p.z)/start
  if(nx*fx+nz*fz<facing)continue
  // Match the straight spans drawn between posts on sloping streets.
  const step=profile.spacing?len/Math.ceil(len/profile.spacing):len,f=u/step%1
  const postDistance=Math.min(f,1-f)*step
  if(profile.pillars&&postDistance<.49)continue
  const sample=s=>meshHeight(a+dx*s/len,b+dz*s/len)
  const base=profile.level?(sample(0)+sample(len))/2:mix(sample(u-f*step),sample(u+(1-f)*step),f)
  const top=base+profile.height+(postDistance<.36?profile.post:0)
  const from=floorY(p)
  if(top-from>PLAYER_HEIGHT||top<=from)continue
  // Sample both sides at the same offsets. Even when pressed against
  // the wall, leave enough room for a return jump in a narrow alley.
  const back=Math.max(start,minLanding)
  let end=0,to=0
  for(let i=-Math.ceil(back/sampleStep);i<=Math.round(maxLanding/sampleStep);i++){
   const d=Math.max(-back,i*sampleStep),X=x+nx*d,Z=z+nz*d
   if(!inBounds(X,Z,PLAYER_RADIUS,!!p.team,p.harinaRoute)||approach(X,Z)||!passable(p,X,Z)||
      blocked(X,Z,PLAYER_RADIUS,false,wall)||(d>=-start&&occupied?.(X,Z)))break
   const floor=floorY({x:X,z:Z})
   if(Math.abs(floor-from)>.7||top-floor>PLAYER_HEIGHT||top<=floor)break
   if(d>=minLanding){end=d;to=floor}
  }
  if(!end)continue
  const delta=Math.atan2(-nx,-nz)-p.yaw
  return {x,z,nx,nz,start,end,top,from,to,yaw:p.yaw,turn:Math.atan2(Math.sin(delta),Math.cos(delta)),
   duration:.49+.21*(top-from)+.055*start,elapsed:0}
 }
}

// Solo se cruza el antepecho al saltar cerca del vano, mirando a la
// calle. Caminar hasta el borde para apuntar no inicia una caída.
function jumpFromTower(p){
 const {u,v}=churchLocal(p.x,p.z)
 for(const [a,b,du,dv] of [[-3.5005,-3.755,-1,0],[-1.928,-2.3745,0,1],[-1.928,-5.1355,0,-1]]){
  const start=(a-u)*du+(b-v)*dv
  if(start<0||start>1.06||Math.abs((u-a)*dv-(v-b)*du)>.41)continue
  const {x,z}=churchPoint(a,b),end=3.04,dest=churchPoint(a+du*end,b+dv*end)
  const nx=(dest.x-x)/end,nz=(dest.z-z)/end
  if(-Math.sin(p.yaw)*nx-Math.cos(p.yaw)*nz<.65)continue
  const from=belfryY,to=floorY(dest),top=from+.35
  return {belfry:true,x,z,nx,nz,start,end,startX:p.x,startZ:p.z,endX:dest.x,endZ:dest.z,
   from,to,top,yaw:p.yaw,elapsed:0,duration:.32+Math.sqrt((top+.18-to)/7.9)}
 }
}

function advanceTower(p,v){
 const t=v.elapsed,reach=clamp(t/.32),fall=Math.max(0,t-.32)
 const d=v.end*fall/(v.duration-.32)
 p.x=mix(v.startX,v.x,smooth(reach))+d*v.nx
 p.z=mix(v.startZ,v.z,smooth(reach))+d*v.nz
 p.vx=p.vz=p.vy=0
 p.deck=t<.32?v.from:null
 p.y=v.from+.53*(1-(1-reach)**2)-7.9*fall*fall
 p.jump=Math.max(0,p.y-floorY(p))
 if(t===v.duration){
  settleVault(p,true)
  return true
 }
}

export function vaultPose(p){
 const v=p.vault
 if(!v)return null
 if(v.belfry&&v.elapsed>.54)return null
 const progress=v.elapsed/v.duration,distance=(v.x-p.x)*v.nx+(v.z-p.z)*v.nz
 if(v.grille){
  const eave=progress>=.47
  return {progress,grille:true,nx:v.nx,nz:v.nz,top:eave?lip.top:grate.top,
   distance:eave?distance+grate.depth-lip.depth:distance}
 }
 return {progress,top:v.top,nx:v.nx,nz:v.nz,distance,correos:v.correos}
}

// Si se interrumpe el salto, conservar la altura del lado alcanzado.
export function settleVault(p,land){
 const v=p.vault
 if(v.belfry)p.deck=land?null:v.from
 if(v.balcony||v.roof||v.belfry){
  p.x=land?v.endX:v.startX;p.z=land?v.endZ:v.startZ
 }else{
  const d=land?v.end:-v.start
  p.x=v.x+v.nx*d;p.z=v.z+v.nz*d
 }
 if(v.climb){
  p.deck=land?v.target:v.launch
  p.tunnel=p.deck==null&&approach(p.x,p.z)
 }
 p.jump=0;p.vault=null;p.y=floorY(p)
}

function advanceGarage(p,v,t){
 // La subida termina al salvar la barandilla. Al volver, el impulso
 // inicial deja sitio para pasar por encima de la barra antes de caer.
 const down=v.to<v.from,peak=down?.32:.61
 const rising=t<peak,k=rising?t/peak:(t-peak)/(1-peak)
 const gap=rising?-v.start*(1-smooth(k)):v.end*smooth(k)
 p.x=v.x+v.nx*gap;p.z=v.z+v.nz*gap
 const high=v.top+.16
 p.y=rising?mix(v.from,high,1-(1-k)**2):mix(high,v.to,k*k)
}

// Advance in absolute time so the same motion survives frame drops and
// network updates. Both endpoints were checked before leaving the ground.
export function advanceVault(p,dt){
 const v=p.vault
 v.elapsed=Math.min(v.duration,v.elapsed+dt)
 if(v.belfry)return advanceTower(p,v)
 const t=v.elapsed/v.duration,s=smooth(t)
 if(v.climb){
  p.vx=p.vz=p.vy=0
  if(v.roof)advanceRoof(p,v,t)
  else if(v.balcony)balconyPose(p,v,t)
  else advanceGarage(p,v,t)
  p.deck=Math.min(v.from,v.to)
  p.jump=p.y-p.deck
  if(t===1)settleVault(p,true)
  return
 }
 const gap=Math.cos(Math.PI*t)*mix(v.start,v.end,s)
 p.x=v.x-v.nx*gap;p.z=v.z-v.nz*gap
 p.vx=p.vz=p.vy=0
 p.yaw=v.yaw+v.turn*smooth(clamp(Math.min(t,1-t)/.26))
 const floor=floorY(p)
 p.jump=t===1?0:Math.max(0,mix(mix(v.from,v.to,s),v.top+.07,Math.sin(Math.PI*t))-floor)
 p.y=floor+p.jump
 if(t===1)p.vault=null
}
