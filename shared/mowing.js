import {football as field} from '../sportsGround.js'

export const INTRO_MS=34000,OUTRO_MS=14000,MISSION_COINS=6,MISSION_XP=80
export const START_RADIUS=2.3,DUMP_RADIUS=3.1
export const COLS=26,ROWS=16,CELL=2.06,TOTAL=COLS*ROWS,HALF=TOTAL/2
const radius=1.55
const heading=Math.atan2(field.dx,field.dz)

export function fieldPoint(u,v){
 return {x:field.x+field.dx*u-field.dz*v,y:field.y,z:field.z+field.dz*u+field.dx*v}
}
export const START={...fieldPoint(-19,10),yaw:heading-Math.PI}
export const MOWER={...fieldPoint(-16,10),yaw:heading}
// Portería suroeste, al lado del acceso desde el parque de la charca.
export const DUMP=fieldPoint(-25,7)
export const cells=Array.from({length:TOTAL},(_,i)=>
 fieldPoint((i%COLS-(COLS-1)/2)*CELL,(Math.floor(i/COLS)-(ROWS-1)/2)*CELL))

const close=(p,q,r)=>Math.hypot(p.x-q.x,p.z-q.z)<=r
export function canStartMowing(p){
 return !p.dead&&!p.vehicle&&!p.vault&&!p.crossing&&!p.jump&&!p.vy&&!p.tunnel&&p.deck==null&&close(p,START,START_RADIUS)
}
export const atDump=car=>!!car&&close(car,DUMP,DUMP_RADIUS)
export const cinematic=m=>m?.phase==='intro'||m?.phase==='outro'
// Guardar el tiempo visto permite comprobar la ruta de Individual sin
// añadir al cronómetro los segundos de escena que se han omitido.
export function skipMowingScene(m,now){
 if(!cinematic(m))return
 m.skipped??={}
 m.skipped[m.phase]??=Math.min(m.phase==='intro'?INTRO_MS:OUTRO_MS,Math.max(0,now-m.since))
}
export const fillLevel=m=>m.phase==='unload'?1:m.count%HALF/HALF
export function createMower(id){
 return {id,...MOWER,car:true,mower:true,seed:0,speed:0,steer:0,driver:null,integrity:100,destroyed:false,revive:0,fill:0}
}

// Cuatro sectores por carácter. El cliente sólo necesita el plano compacto,
// también después de reconectarse o de perder una actualización.
export const isCut=(cut,i)=>!!(parseInt(cut[i>>2],16)&1<<(i&3))
export function beginMowing(now,carId){
 return {started:now,since:now,phase:'intro',carId,cut:'0'.repeat(TOTAL/4),count:0}
}
export function mowingState({started,since,phase,carId,cut,count}){
 return {started,since,phase,carId,cut,count}
}
function change(m,phase,now){
 m.phase=phase
 m.since=now
}
export function unloadMowing(m,now,car){
 if(m?.phase!=='unload'||car?.id!==m.carId||car.destroyed||!atDump(car))return false
 change(m,'mow',now)
 car.fill=0
 return true
}

function mow(m,car){
 const dx=car.x-field.x,dz=car.z-field.z
 const col=Math.round((dx*field.dx+dz*field.dz)/CELL+(COLS-1)/2)
 const row=Math.round((dz*field.dx-dx*field.dz)/CELL+(ROWS-1)/2)
 for(let j=Math.max(row-1,0);j<=Math.min(row+1,ROWS-1);j++){
  for(let i=Math.max(col-1,0);i<=Math.min(col+1,COLS-1);i++){
   const k=j*COLS+i
   if(isCut(m.cut,k)||!close(car,cells[k],radius))continue
   const c=k>>2,bits=parseInt(m.cut[c],16)|1<<(k&3)
   m.cut=m.cut.slice(0,c)+bits.toString(16)+m.cut.slice(c+1)
   if(++m.count===HALF)return
  }
 }
}

// Misma simulación en Individual y en el servidor público. Nunca se acepta
// del cliente ni el porcentaje de siega ni la decisión de pagar el premio.
export function advanceMowing(m,now,car,driving){
 if(m.phase==='intro'&&now-m.since>=(m.skipped?.intro??INTRO_MS)){
  change(m,'board',now)
  return 'spawn'
 }
 if(m.phase==='outro'&&now-m.since>=(m.skipped?.outro??OUTRO_MS)){
  change(m,'done',now)
  return 'reward'
 }
 if(!driving||car?.id!==m.carId||car.destroyed)return
 if(m.phase==='board')change(m,'mow',now)
 if(m.phase!=='mow'||Math.abs(car.speed)<.05)return
 const before=m.count
 mow(m,car)
 if(before===m.count)return
 if(m.count===HALF)change(m,'unload',now)
 car.fill=fillLevel(m)
 if(m.count===TOTAL){
  change(m,'outro',now)
  return 'outro'
 }
}
