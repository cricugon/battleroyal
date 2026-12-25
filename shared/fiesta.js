import {roadX} from './bonanza.js'
import {roadCheck} from './cementerio.js'

// Tiempos de la simulación local o de la sala. El reloj corre también
// durante las conversaciones y se detiene al entregar el equipo o ser detenido.
export const TITLE='Que no pare la feria'
export const PRICE=10,REWARD=20,LIMIT_MS=600000
// Después de la última nota, dejar que los cinco saluden al público.
export const PERFORMANCE_AT=7,PERFORMANCE_SECONDS=49.3
export const OUTRO_SECONDS=Math.ceil(PERFORMANCE_AT+PERFORMANCE_SECONDS+2.1)
export const START={x:-145.8,z:-985.02,y:19.99,yaw:-.31}
export const START_RADIUS=2.28
export const PARK={x:-119,z:-978.6,y:20.32,yaw:1.9}
export const HOTEL={x:-22,z:-2343,y:-3.2,yaw:3.05}
export const STOP={x:45,z:-1146,y:18.948,yaw:-.59}
// Hay que dejar atrás el cruce del cementerio antes de que avise Rafa.
export const TURN={x:roadX(-1950),z:-1950}
export const CELL_AT=23
export const WARNING_RADIUS=255,TURN_RADIUS=17,DELIVERY_RADIUS=10
// Dar tiempo a leer a Curro y Santi también al volver a 100 km/h.
export const warningRadius=car=>WARNING_RADIUS*Math.max(1,Math.abs(car.speed??0)*3.6/60)
export const CLEARANCE=2.5
export const places={intro:'Recinto ferial',load:'Venta Bonanza',arrest:'Camino del cementerio',outro:'Casetas'}
export const dialogue={
 intro:[
  [0,8,'Fabio','¡Nene! Tengo al pueblo entero\nesperando el flamenco.'],
  [8,16,'Fabio','Al trío gitano se le ha roto la furgo\nen la Venta Bonanza.'],
  [16,23,'Fabio','Coge la pickup y tráelos.\n¡Y tráete los altavoces!'],
  [23,29,'Fabio','¡Que me están pidiendo\nque cante yo!']
 ],
 load:[
  [0,8,'Rafa','¡Payico, mi payo! Delante de Dios,\nqué alegría me da verte.'],
  [8,15,'Santi','Surmano, eso no es humo.\n¡Es una señal de socorro!'],
  [15,22,'Curro','Tú el cajón. Yo, los altavoces\ny los cables.'],
  [22,29,'Rafa','¡Mil gracias! La primera\nva por ti, artista.'],
  [29,31,'','']
 ],
 stop:[
  [0,7,'Guardia','¡Alto! ¡Apague el motor!\n¿Cómo van ustedes ahí?'],
  [7,14,'Guardia pelirrojo','¡Tres en la caja\ny uno con una guitarra!'],
  [14,21,'Tú','Son órdenes del alcalde. Si no llegamos,\ncanta él.'],
  [21,26,'Guardia','¿Y eso es una amenaza?'],
  [26,32,'Guardia pelirrojo','Diez monedas o media vuelta\na la Venta.']
 ],
 paid:[[0,9,'Guardia','Aquí tiene su recibo. Venga, siga.\n¡Y dígale a Fabio que no cante!']],
 refused:[[0,10,'Guardia pelirrojo','Pues media vuelta. Regresen a la Venta Bonanza\ny busquen otra manera de venir.']],
 arrest:[
  [0,7,'Guardia','¡Alto! ¡Ya está bien de fiesta!\nApague el motor.'],
  [7,14,'Tú','Si íbamos a dar la vuelta…\npor el camino largo.'],
  [14,CELL_AT,'Guardia pelirrojo','Pues se acabó la excursión.\nAl cuartel, detenidos los cuatro.'],
  [CELL_AT,26,'',''],
  [26,33,'Santi','¿Y ahora quién va a cantar\nen el ferial?'],
  [33,41,'Curro','Como se arranque el alcalde,\npido quedarme aquí.']
 ],
 outro:[
  [0,PERFORMANCE_AT,'',''],
  [PERFORMANCE_AT,16,'Fabio','¡Has salvado las fiestas! Anda, ven,\nque te voy a enseñar una cosa.'],
  [16,25,'Fabio','¡El teniente y el alguacil ya van borrachos\ny han cogido los micros!'],
  [25,32,'Teniente de alcalde','¡Robledo, esas palmas!\n¡Que se oigan en la Venta!'],
  [32,39,'Alguacil','¡Yo el estribillo,\nque el campo ya lo he regao!'],
  [39,OUTRO_SECONDS,'','']
 ]
}
export const isFilm=phase=>phase==='choice'||Object.hasOwn(dialogue,phase)
export const roadblockActive=m=>!!m&&!m.paid&&['return','detour','arrest'].includes(m.phase)
// Los guardias aparecen al aproximarse a la curva, nunca desde la nacional.
export const inSightOfPatrol=p=>Math.hypot(p.x-roadCheck.x,p.z-roadCheck.z)<62
// Medir el corte en el eje del camino y cubrir ambos márgenes al salir de la curva.
export function onShortcut(x,z,extra=0){
 const dx=x-roadCheck.x,dz=z-roadCheck.z
 if(Math.abs(dx)>18||Math.abs(dz)>18)return false
 const s=Math.sin(roadCheck.yaw),c=Math.cos(roadCheck.yaw)
 const along=s*dx+c*dz
 return Math.abs(c*dx-s*dz)<14&&along> -6+extra&&along<8
}
const near=(p,q,r)=>!!p&&Math.hypot(p.x-q.x,p.z-q.z)<=r
export const canStartFiesta=p=>!p.dead&&!p.vehicle&&!p.vault&&!p.crossing&&!p.jump&&!p.vy&&!p.tunnel&&p.deck==null&&near(p,START,START_RADIUS)
export function* parking(){
 for(const [x,z] of [[PARK.x,PARK.z],[-125,-977],[-113,-980],[-108,-982],[-131,-976],[-104,-984]])yield {x,z}
}
export const createPickup=id=>({id,...PARK,car:true,pickup:true,seed:0,speed:0,steer:0,driver:null,integrity:100,destroyed:false,revive:0,fill:0})
export const beginFiesta=(now,carId,started=now)=>({kind:'fiesta',phase:'intro',started,since:now,carId})
export function skipFiesta(m){
 if(m&&dialogue[m.phase])m.skip=true
}
function change(m,phase,now){
 m.phase=phase
 m.since=now
 delete m.skip
 delete m.error
 delete m.saving
}
export function decide(m,now,pay){
 if(m?.phase!=='choice'||now-m.started>=LIMIT_MS)return false
 if(pay)m.paid=true
 change(m,pay?'paid':'refused',now)
 return true
}
function stop(m,car,now,phase){
 car.speed=car.steer=0
 change(m,phase,now)
 return 'film'
}
export function advanceFiesta(m,now,car,driving){
 if(m.phase==='done')return
 if(m.phase!=='outro'&&m.phase!=='arrest'&&now-m.started>=LIMIT_MS){
  change(m,'done',now)
  return 'timeout'
 }
 if(m.phase==='choice')return
 if(isFilm(m.phase)){
  if(!m.skip&&now-m.since<dialogue[m.phase].at(-1)[1]*1000)return
  switch(m.phase){
   case 'intro':change(m,'board',now);return 'spawn'
   case 'outro':change(m,'done',now);return 'complete'
   case 'arrest':change(m,'done',now);return 'arrested'
   case 'stop':change(m,m.paid?'paid':'choice',now);return 'film'
   case 'load':
    car.fill=1
    // Un recibo pagado antes de una baja también vale en el reintento.
    if(m.paid){change(m,'fair',now);return 'resume'}
    // El corte afecta solo a esta pickup, incluso si cambia de conductor.
    car.stopZ=STOP.z-CLEARANCE
    change(m,'return',now)
    return 'resume'
   case 'paid':delete car.stopZ;change(m,'fair',now);return 'resume'
   case 'refused':change(m,'detour',now);return 'turn'
  }
 }
 // Solo el participante al volante de su vehículo puede avanzar.
 if(!driving||!car?.pickup||car.id!==m.carId||car.destroyed)return
 if(m.phase==='board')change(m,'outbound',now)
 if(m.phase==='outbound'&&near(car,HOTEL,8.5))return stop(m,car,now,'load')
 if(!car.fill)return
 if(roadblockActive(m)&&onShortcut(car.x,car.z))return stop(m,car,now,'arrest')
 if(m.phase==='return'){
  if(near(car,STOP,warningRadius(car)))m.warningAt??=now
  if(near(car,STOP,12))return stop(m,car,now,'stop')
 }
 // Una recolocación fuera de la carretera tampoco puede saltarse el control.
 if(m.phase==='detour'&&car.z>car.stopZ)return 'turn'
 if(m.phase==='detour'&&near(car,TURN,TURN_RADIUS)){
  delete car.stopZ
  change(m,'fair',now)
  m.clearAt=now
 }
 if(m.phase==='fair'&&near(car,PARK,DELIVERY_RADIUS)){
  m.deliveredAt=now
  car.fill=0
  stop(m,car,now,'outro')
  return 'outro'
 }
}
export function passengerLine(m,now){
 if(m?.phase==='return'){
  const age=now-m.warningAt
  if(age>=0&&age<7200)return {speaker:'Curro',text:'¡Delante de Dios, que son los civiles!',age}
  if(age>=7200&&age<14500)return {speaker:'Santi',text:'¡Nos van a ver aquí detrás! ¿Dónde me meto yo?',age:age-7200}
 }
 if(m?.phase==='fair'){
  const age=now-m.clearAt
  if(age>=0&&age<9200)return {speaker:'Rafa',text:'¡Vuelve, mi payo, que ya se han ido seguro! Tira al ferial.',age}
 }
}
