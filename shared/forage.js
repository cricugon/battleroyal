// La posición y el reloj proceden de la simulación local o de la sala pública.
export const START={x:62,z:-608.6,y:47.92,yaw:-.436}
export const MINI={x:138,z:-685,y:49.5,yaw:3.64}
export const LOAD={x:-33,z:-1074,y:23.97}
export const DROP={x:61,z:-608,y:47.92}
export const START_RADIUS=2.5,LOAD_RADIUS=4.5,DROP_RADIUS=4
export const LIMIT_MS=600000,INTRO_MS=35000,OUTRO_MS=23000

const close=(p,q,r)=>!!p&&Math.hypot(p.x-q.x,p.z-q.z)<=r
export function canStartForage(p){
 return !p.dead&&!p.vehicle&&!p.vault&&!p.crossing&&!p.jump&&!p.vy&&!p.tunnel&&p.deck==null&&close(p,START,START_RADIUS)
}
export const atLoad=car=>close(car,LOAD,LOAD_RADIUS)
export const atDrop=car=>close(car,DROP,DROP_RADIUS)
// Un coche aparcado o la mini de un intento anterior pueden ocupar el centro.
export const MINI_CLEARANCE=2.25
export function* miniSpots(){
 for(const dz of [0,5,-5,10,-10])for(const dx of [0,5,-5,10,-10]){
  yield {x:MINI.x+dx,z:MINI.z+dz}
 }
}
export function createMini(id){
 return {id,...MINI,car:true,mini:true,seed:0,speed:0,steer:0,driver:null,integrity:100,destroyed:false,revive:0,fill:0}
}

// Tras una baja se repite la introducción sin renovar el plazo.
export function beginForage(now,carId,started=now){
 return {kind:'forage',started,since:now,phase:'intro',carId}
}
export function skipForageScene(m){
 if(m?.phase==='intro'||m?.phase==='outro')m.skip=m.phase
}
function change(m,phase,now){
 m.phase=phase
 m.since=now
}
function validCar(m,car){
 return car?.mini&&car.id===m.carId&&!car.destroyed
}
function drivingLines(m,now,car){
 if(Math.abs(car.speed)>.05)m.drivingAt??=now
 if(close(car,LOAD,65))m.callAt??=now
}
export function loadForage(m,now,car){
 if(m?.phase!=='load'||now-m.started>=LIMIT_MS||!validCar(m,car)||!atLoad(car))return false
 drivingLines(m,now,car)
 car.fill=1
 change(m,'return',now)
 return true
}
export function unloadForage(m,now,car){
 if(m?.phase!=='return'||now-m.started>=LIMIT_MS||!validCar(m,car)||!car.fill||!atDrop(car))return false
 car.fill=0
 change(m,'outro',now)
 m.deliveredAt=now
 m.delivered=true
 return true
}
export function advanceForage(m,now,car,driving){
 if(m.phase==='done')return
 // El tiempo se cierra al entregar. Ver entero el desenlace no penaliza el récord.
 if(m.phase!=='outro'&&now-m.started>=LIMIT_MS){
  change(m,'done',now)
  return 'timeout'
 }
 if(m.delivered){
  delete m.delivered
  return 'outro'
 }
 if(m.phase==='intro'&&(m.skip==='intro'||now-m.since>=INTRO_MS)){
  change(m,'board',now)
  return 'spawn'
 }
 if(m.phase==='outro'&&(m.skip==='outro'||now-m.since>=OUTRO_MS)){
  change(m,'done',now)
  return 'complete'
 }
 if(!driving||!validCar(m,car))return
 if(m.phase==='board')change(m,'load',now)
 if(m.phase==='load')drivingLines(m,now,car)
}
