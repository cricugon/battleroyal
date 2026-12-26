import {posture} from './stance.js'
import {sceneSeconds} from './corderoStory.js'
export {TITLE} from './corderoStory.js'

// El jugador mira hacia −Z. Los vehículos y los animales, hacia +Z.
export const START={x:-176,z:-1048,y:17.018,yaw:-.58}
export const START_RADIUS=1.85
export const PARK={x:-162,z:-1072,y:18.329,yaw:2.449}
export const FIELD={x:296,z:-1557,y:7.237}
export const STOP={x:190.25,z:-1268,y:12.068,yaw:-.094}
export const WOOD={x:-176.35,z:-1061.4,y:17.002}
export const FIRE={x:-174,z:-1057,y:17.111}
export const BAR={x:-26,z:-1064,y:23.86,yaw:1.75}
export const CLEARANCE=2.5,PARK_RADIUS=8,BAR_RADIUS=8
export const SHEPHERD={x:288,z:-1556.5,yaw:1.62}
export const DOG={x:294,z:-1561,yaw:.75}
export const FLOCK=[
 [300,-1555,2.2],[298,-1553,.25],[295,-1554,-1.7],[292,-1554,1.15],
 [297,-1557.5,-.4],[292,-1558.5,-1.1],[300.5,-1559,.72],[298,-1561.5,-2.4],
 [295.5,-1564,-1.08],[291.5,-1563,.6],[290,-1552,-2.3],[294,-1551,2.51]
].map(([x,z,yaw])=>({x,z,yaw}))
export const ESCAPE_RADIUS=13,ESCAPE_MS=10000,DOG_MS=5000,BITE_DAMAGE=15
export const DURATIONS={
 wood:2000,logs:2200,fire:3700,oil:3300,garlic:3100,meat:3700,
 salt:3000,stir1:3300,stir2:3500,wine:4200,stir3:3300,stir4:3500,
 pan:2400,carryPan:2400
}
const cooking=[...Object.keys(DURATIONS),'deliver']
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const onFoot=p=>!p.dead&&!p.vehicle&&!p.vault&&!p.crossing&&!p.jump&&!p.vy&&!p.tunnel&&p.deck==null
export const canStartCordero=p=>onFoot(p)&&distance(p,START)<=START_RADIUS&&Math.abs(p.y-START.y)<1
export const isFilm=phase=>['intro','stop','handoff','thanks','party'].includes(phase)
export const handsBusy=m=>m?.kind==='cordero'&&(m.actionAt!=null||['carry','logs','carryPan'].includes(m.phase))
export function* parking(){
 for(const [x,z] of [[PARK.x,PARK.z],[-159,-1076],[-157,-1079],[-163,-1069],[-160,-1065]])yield {x,z}
}
export function createPickup(id){
 return {id,...PARK,car:true,pickup:true,cordero:true,seed:0,speed:0,steer:0,driver:null,integrity:100,destroyed:false,revive:0,fill:0}
}
export function beginCordero(now,carId,started=now){
 return {kind:'cordero',phase:'intro',started,since:now,carId}
}
export function skipCordero(m){
 if(m&&(isFilm(m.phase)||m.actionAt!=null))m.skip=true
}
function change(m,phase,now){
 m.phase=phase
 m.since=now
 delete m.actionAt
 delete m.skip
}

// Las miradas y el centro de impacto son los mismos que usa la escena.
export function shepherdAt(m,now){
 return {...SHEPHERD,yaw:m.shepherdYaw??SHEPHERD.yaw+.76*Math.sin((now-m.started)/2050)}
}
export function dogAt(m){
 return m.dogX==null?DOG:{x:m.dogX,z:m.dogZ,yaw:m.dogYaw}
}
export function dogs(m,now,ground){
 if(m?.kind!=='cordero'||m.phase!=='outbound'||m.dogKilledAt!=null)return
 const dog=dogAt(m)
 return [{...dog,y:ground(dog.x,dog.z)}]
}
export function killDog(m,now){
 if(m?.kind!=='cordero'||m.phase!=='outbound'||m.dogKilledAt!=null)return false
 if(m.dogAttackAt!=null&&now-m.dogAttackAt>=DOG_MS)return false
 m.dogKilledAt=now
 m.alertAt??=now
 return true
}
const attacking=m=>m.dogAttackAt!=null&&m.dogKilledAt==null
function watch(m,now,p){
 if(!attacking(m)&&distance(p,FIELD)>24)return
 const crouched=posture(p)>=.9&&!p.jump&&!p.vault
 const {x,z,yaw}=shepherdAt(m,now),dx=p.x-x,dz=p.z-z
 const visible=dx*Math.sin(yaw)+dz*Math.cos(yaw)>.37*Math.hypot(dx,dz)
 if(visible&&distance(p,SHEPHERD)<(crouched?3.5:15))m.alertAt??=now
 if(m.alertAt!=null)m.shepherdYaw=Math.atan2(dx,dz)
 if(m.phase!=='outbound'||m.dogKilledAt!=null)return
 if(!p.vehicle&&distance(p,DOG)<(crouched?3.15:7.5))m.dogAttackAt??=now
 if(!attacking(m))return
 if(now-m.dogAttackAt>=DOG_MS)return 'dog'
 const dog=dogAt(m),d=distance(p,dog)
 const elapsed=now-(m.dogTick??now)
 const step=Math.min(Math.max(0,d-.93),Math.min(250,elapsed)*.006)
 m.dogTick=now
 m.dogYaw=Math.atan2(p.x-dog.x,p.z-dog.z)
 m.dogX=dog.x+Math.sin(m.dogYaw)*step
 m.dogZ=dog.z+Math.cos(m.dogYaw)*step
 if(d-step<1.22&&now-m.dogAttackAt>450&&m.dogBiteAt==null&&!p.vehicle){
  m.dogBiteAt=now
  return 'bite'
 }
}
export function nearestSheep(p){
 let best=0
 for(let i=1;i<FLOCK.length;i++)if(distance(p,FLOCK[i])<distance(p,FLOCK[best]))best=i
 return best
}
export const tailgate=car=>({x:car.x-2.27*Math.sin(car.yaw),z:car.z-2.27*Math.cos(car.yaw)})
export function canAct(m,p,car){
 if(m?.kind!=='cordero'||m.actionAt!=null||!car?.cordero||car.id!==m.carId||car.destroyed||!onFoot(p))return false
 switch(m.phase){
  case 'outbound':return !attacking(m)&&distance(FIELD,car)<=42&&distance(p,FLOCK[nearestSheep(p)])<=1.85
  case 'carry':case 'carryPan':return distance(p,tailgate(car))<=2.65
  case 'wood':return distance(p,WOOD)<=2.1
  default:return Object.hasOwn(DURATIONS,m.phase)&&distance(p,FIRE)<=2.25
 }
}
// Recoger la oveja es instantáneo para no robar segundos de la huida.
// Cada gesto de cocina comienza al pulsar su botón junto al objeto indicado.
export function act(m,now,p,car){
 if(!canAct(m,p,car))return false
 if(m.phase==='outbound'){
  watch(m,now,p)
  if(attacking(m))return false
  m.sheep=nearestSheep(p)
  change(m,'carry',now)
 }else if(m.phase==='carry'){
  car.fill=1
  m.loadedAt=now
  change(m,'return',now)
 }else m.actionAt=now
 return true
}
export function advanceCordero(m,now,car,driving,p){
 if(m.phase==='done')return
 if(isFilm(m.phase)){
  if(!m.skip&&now-m.since<sceneSeconds(m)*1000)return
  switch(m.phase){
   case 'intro':change(m,'board',now);return 'spawn'
   case 'stop':change(m,'return',now);return 'resume'
   case 'handoff':change(m,'wood',now);return 'resume'
   case 'thanks':change(m,'party',now);return 'film'
   case 'party':change(m,'done',now);return 'complete'
  }
 }
 if(!car?.cordero||car.id!==m.carId||car.destroyed)return
 if(m.actionAt!=null){
  if(!m.skip&&now-m.actionAt<DURATIONS[m.phase])return
  if(m.phase==='carryPan')car.fill=2
  change(m,cooking[cooking.indexOf(m.phase)+1],now)
  return 'resume'
 }
 if(m.phase==='board'&&driving)change(m,'outbound',now)
 if(m.escapedAt==null&&['outbound','carry','return'].includes(m.phase)){
  const result=watch(m,now,p)
  if(result==='dog'||m.alertAt!=null&&now-m.alertAt>=ESCAPE_MS){
   m.reason=result==='dog'?'dog':'shepherd'
   change(m,'done',now)
   return 'failed'
  }
  if(result==='bite')return 'bite'
  if(m.sheep!=null&&distance(p,FIELD)>=ESCAPE_RADIUS)m.escapedAt=now
 }
 if(!driving)return
 if(m.phase==='return'&&car.fill===1){
  // El paso abarca ambos arcenes del camino, nunca la N-322.
  if(!m.fined&&Math.abs(car.x-STOP.x)<15&&Math.abs(car.z-STOP.z)<9){
   m.fined=true
   car.speed=car.steer=0
   change(m,'stop',now)
   return 'film'
  }
  if(distance(car,PARK)<=PARK_RADIUS){
   car.fill=0
   car.speed=car.steer=0
   change(m,'handoff',now)
   return 'film'
  }
 }
 if(m.phase==='deliver'&&car.fill===2&&distance(car,BAR)<=BAR_RADIUS){
  m.deliveredAt=now
  change(m,'thanks',now)
  return 'outro'
 }
}
