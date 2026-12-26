import {POVEDILLA,ALCARAZ} from './povedilla.js'
import {sceneLines,isFilm,suspicion,answers} from './harinaStory.js'
export {isFilm,TITLE} from './harinaStory.js'

// Eje de la alfombra a los pies del altar (u=17.91, v=-4.268).
export const START={x:117.72,z:-1034.463,y:28.705,yaw:-1.053}
export const START_RADIUS=1.34
export const PARK={x:111,z:-1013.1,y:29.307,yaw:-1.855}
export const CLEARANCE=2.42
export const CHECKPOINT={...POVEDILLA,x:POVEDILLA.x+5,z:POVEDILLA.z+3.4}
const near=(p,q,r)=>Math.hypot(p.x-q.x,p.z-q.z)<=r
export const canStartHarina=p=>!p.dead&&!p.vehicle&&!p.vault&&!p.crossing&&!p.jump&&!p.vy&&!p.tunnel&&p.deck==null&&
 Math.abs(p.y-START.y)<.6&&near(p,START,START_RADIUS)
export function* parking(checkpoint){
 if(checkpoint){
  for(const d of [5,11,17,23,29,35])yield {x:POVEDILLA.x+d,z:POVEDILLA.z,yaw:POVEDILLA.yaw}
 }else{
  for(const d of [0,5.5,11,-5.5])yield {x:PARK.x+d,z:PARK.z+.294*d,yaw:PARK.yaw}
  for(const d of [0,6,12,18])yield {x:97.8-.50*d,z:-1020.6-.86*d,yaw:-2.62}
 }
}
export const createCupra=(id,checkpoint=false)=>({id,...PARK,car:true,cupra:true,harinaRoute:true,seed:0,speed:0,steer:0,
 driver:null,integrity:100,destroyed:false,revive:0,fill:checkpoint?1:0})
export const beginHarina=(now,carId,started=now,checkpoint=false)=>({
 kind:'harina',phase:checkpoint?'board':'intro',since:now,started,carId,...(checkpoint&&{checkpoint:true})
})
function change(m,phase,now){
 m.phase=phase
 m.since=now
 delete m.skip
}
export function skipHarina(m){
 if(sceneLines(m))m.skip=true
}
export function answer(m,index,now){
 if(m?.phase!=='choice'||!Number.isInteger(index)||index<0||index>=answers.length)return false
 if(index===2)m.nephew=true
 change(m,index===0?'cortijo':'inspect',now)
 return true
}
function halt(m,car,now,phase){
 car.speed=car.steer=0
 change(m,phase,now)
 return 'film'
}
export function advanceHarina(m,now,car,driving){
 if(m.phase==='done'||m.phase==='choice')return
 if(isFilm(m.phase)){
  if(!m.skip&&now-m.since<sceneLines(m).at(-1)[1]*1000)return
  switch(m.phase){
   case 'intro':change(m,'board',now);return 'spawn'
   case 'load':
    car.fill=1
    m.checkpoint=true
    m.loadedAt=now
    change(m,'return',now)
    return 'turn'
   case 'stop':change(m,'choice',now);return 'film'
   case 'inspect':
   case 'cortijo':change(m,'home',now);return 'resume'
   case 'finish':change(m,'done',now);return 'complete'
  }
 }
 if(m.phase==='board'&&m.checkpoint&&!car)return 'spawn'
 if(!driving||!car?.cupra||car.id!==m.carId||car.destroyed)return
 if(m.phase==='board')change(m,m.checkpoint?'return':'outbound',now)
 if(m.phase==='outbound'&&near(car,POVEDILLA,16))return halt(m,car,now,'load')
 if(!car.fill)return
 // El control atraviesa todo el corredor. A 200 km/h tampoco se puede
 // esquivar por el arcén o al recolocar el coche después de un atasco.
 if(m.phase==='return'&&car.z<=ALCARAZ.z+12)return halt(m,car,now,'stop')
 if(m.phase==='home'&&near(car,PARK,10)){
  m.deliveredAt=now
  car.fill=0
  return halt(m,car,now,'finish')
 }
}
export function aside(m,now){
 const age=now-m.loadedAt
 if(m.phase==='return'&&age>=0&&age<8500)return {age,speaker:'Tú',text:suspicion}
}
