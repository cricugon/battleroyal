import {START,LESSON} from './birdSite.js'
import {lessonBird,rollBird} from './birdSpecies.js'
import {duration} from './birdDialogue.js'

export const TITLE='Más vale pájaro en mano'
export const REACH=2.15
export const FLIGHT=3500
export const BIRD_FLIGHT_MS=3000
export const LOOT_MS=120000
export const delay=(random=Math.random)=>20000+Math.floor(random()*40001)
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const onFoot=p=>!p.bot&&!p.team&&!p.dead&&!p.vehicle&&!p.vault&&!p.jump&&!p.vy&&!p.hunt&&!p.crossing&&
 !p.smoke&&!p.lakeTrip&&!p.tunnel&&p.deck==null&&p.barSeat==null&&p.boardSeat==null
export const near=(p,point)=>onFoot(p)&&distance(p,point)<=REACH&&Math.abs(p.y-point.y)<1.55
export const atAxel=p=>p.crayfishDone&&near(p,START)
export const isBirdRun=m=>m?.kind==='birds'||m?.kind==='birdSale'
export const isFilm=m=>isBirdRun(m)&&duration(m)>0
export const freeCages=(gear,placed)=>gear?gear.cages-gear.birds.length-placed:0
export const describe=bird=>bird.name+' · '+bird.color+' · '+bird.size

export function begin(now,solo=false){
 return {kind:'birds',phase:'intro',started:now,since:now,solo,bird:lessonBird()}
}

export function sale(now,bird,solo=false){
 return {kind:'birdSale',phase:'sale',since:now,started:now,bird,solo,variant:Math.floor(Math.random()*1000)}
}

function phase(m,phase,now){
 m.phase=phase
 m.since=now
 delete m.skip
 return true
}

export function lessonAct(m,p,now,requested){
 if(m?.kind!=='birds'||requested!==m.phase)return false
 if(m.phase==='return'&&near(p,START))return phase(m,'outro',now)
 if(!near(p,LESSON))return false
 if(m.phase==='setup')return phase(m,'place',now)
 if(m.phase==='wait'&&now>=m.readyAt)return phase(m,'collect',now)
 return false
}

// Saltar una escena nunca salta la espera ni cobra una captura de práctica.
export function advance(m,now){
 if(!isFilm(m)||!m.skip&&now-m.since<duration(m))return
 switch(m.phase){
  case 'intro':return phase(m,'setup',now)
  case 'place':
   m.readyAt=now+delay()
   return phase(m,'wait',now)
  case 'collect':return phase(m,'return',now)
  case 'outro':case 'sale':return 'finish'
 }
}

export function makeStick(spot,now,id,zone){
 return {...spot,id,since:now,readyAt:now+delay(),bird:rollBird(zone,id)}
}

export function birdFlight(bird,source,{x,y,z,yaw},since){
 return {id:bird.id,bird,source,x,y,z,yaw,since}
}

// Solo el dueño decide si suelta la picada. Un palo que ha quedado
// como botín sigue disponible para quien se acerque con una jaula.
export function canFreeBird(p,s,now){
 return !!s?.mine&&!s.busy&&now>=s.readyAt&&(!s.expires||now<s.expires)&&near(p,s)
}

export function usable(p,gear,stick,placed,now){
 return stick&&!stick.busy&&(stick.mine||stick.loot)&&near(p,stick)&&now>=stick.readyAt&&
  (!stick.expires||now<stick.expires)&&freeCages(gear,placed)+(stick.mine?1:0)>0
}
