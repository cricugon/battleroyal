import {START} from './fishing.js'
import {CAPACITY,ITEMS} from './catalog.js'
import {MAX_TRAPS} from './tackle.js'
import {RIVER_SPOTS,RIVER_PARK,RIVER_GATE,RIVER_ENTRY,RIVER_RETURN} from './river.js'

export {START}
export const TITLE='El rey del río',CLEARANCE=2.55
export const MIN_WAIT=20000,MAX_WAIT=60000,DEMO_WAIT=25000,MOTION=1800
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const near=(p,q,r)=>gap(p,q)<=r&&Math.abs(p.y-q.y)<2.2
export const canStart=p=>p.fishingDone&&!p.vehicle&&!p.jump&&!p.team&&!p.hunt&&!p.vault&&near(p,START,2.4)
export const atGate=p=>!p.team&&p.crayfishDone&&near(p,RIVER_GATE,15)
export const backInTown=p=>p.x>RIVER_GATE.x
export function onRoad(vehicle,entering,spot=entering?RIVER_ENTRY:RIVER_RETURN){
 Object.assign(vehicle,spot,{yaw:spot.yaw+Math.PI,speed:0,steer:0})
 if(entering)vehicle.harinaRoute='river'
 else delete vehicle.harinaRoute
}
export function* parking(){
 for(const [x,z] of [[-159,-1076],[-157,-1079],[-163,-1069],[-160,-1065],[-162,-1072]])yield {x,z,yaw:2.449}
}
export const createCar=id=>({id,car:true,crayfish:true,harinaRoute:'river',seed:1,speed:0,steer:0,driver:null,integrity:100,destroyed:false})
const scenes={
 intro:[
  ['¿?','¡Chis, chis! ¡Por aquí, detrás del árbol! Que se va a enterar el del sombrero.'],
  ['Nico','¿Ese te ha enseñado a pescar? Si las carpas de la charca no valen ni el pan que les echas.'],
  ['Tú','Pues dice que tiene negocios hasta en El Cairo.'],
  ['Nico','¿Y cuántos cangrejos se ha traído de Egipto? Anda, que te voy a enseñar yo a pescar de verdad.'],
  ['Nico','¿Ves el Ribera verde con las cañas en la baca? Tú al volante, que yo llevo las redes.'],
  ['Nico','Pasamos El Horcajo y Alcaraz y giramos a la derecha hacia Villanueva de la Fuente.']
 ],
 demo:[
  ['Nico','Mira bien. Esto es una cangrejera. Por el embudo entran de maravilla, pero luego no dan con la salida.'],
  ['Nico','Un trozo de hígado de cerdo bien sujeto en el centro. Si lo dejas junto a la malla, se lo comen desde fuera.'],
  ['Nico','La bajamos despacico junto a la orilla, con la boca dentro del agua. Y la cuerda se queda aquí, a mano.'],
  ['Nico','Ahora, quietos. Si la levantas cada dos segundos, lo único que pescas es un dolor de espalda.']
 ],
 show:[
  ['Nico','¡Tira de la cuerda recta, sin volcarla! ¿Ves cómo se mueven por el fondo?'],
  ['Tú','¡Si no cabe ni uno más! ¿Y esos de las pinzas colorás?'],
  ['Nico','A esos no les des la mano. Ahora prueba tú en el puesto de al lado. Te dejo mi otra red y un poco de hígado.']
 ],
 finish:[
  ['Tú','¡Anda la que he sacado! ¿Estos también se los vas a enseñar al del sombrero?'],
  ['Nico','Estos son tuyos. En Súper M y en el estanco te pagan a moneda por cangrejo. Allí venden redes e hígado.'],
  ['Nico','La red te dura siempre. Hasta tres a la vez, si tienes tres. Y al minuto ya la puedes sacar, que no entran más.'],
  ['Nico','Otra vez que vengas, coge la nacional de Alcaraz y elige ir al río. ¡Y del sitio, ni una palabra!']
 ]
}
const lines={}
for(const [phase,dialogue] of Object.entries(scenes)){
 let t=0
 lines[phase]=dialogue.map(([speaker,text])=>{
  const start=t
  t+=2.4+text.length/10
  return [start,t,speaker,text]
 })
}
export const isFilm=m=>!!(lines[m.phase]||m.motion)
export function line(m,t){return lines[m.phase]?.find(([a,b])=>t>=a&&t<b)}
function change(m,phase,now){
 m.phase=phase;m.since=now
 delete m.skip
 delete m.duration
 if(lines[phase])m.duration=Math.ceil(lines[phase].at(-1)[1]*1000)
}
export function begin(now,carId,started=now){
 const m={kind:'crayfish',carId,started,nets:[null,null,null]}
 change(m,'intro',now)
 return m
}
export const free=(now,carId)=>({kind:'river',phase:'free',carId,started:now,since:now,nets:[null,null,null]})
export function skip(m){if(isFilm(m))m.skip=true}
export function advance(m,now,car,driving,p){
 if(m.motion){
  if(!m.skip&&now-m.motion.at<MOTION)return
  delete m.motion
  delete m.skip
  return 'resume'
 }
 if(lines[m.phase]){
  if(!m.skip&&now-m.since<m.duration)return
  if(m.phase==='finish')return 'complete'
  if(m.phase==='intro'){change(m,'drive',now);return 'spawn'}
  if(m.phase==='demo'){
   m.nets[0]={since:now}
   change(m,'watch',now)
  }else change(m,'bait',now)
  return 'resume'
 }
 if(m.phase==='drive'&&car){
  if(driving){
   car.nico=true
   if(m.boardedAt==null)m.boardedAt=now
  }
  if(car.nico&&!p.vehicle&&!driving&&near(car,RIVER_PARK,11)&&gap(car,p)<6){
   car.nico=false
   change(m,'meet',now)
  }
 }
 if(m.phase==='meet'&&!p.vehicle&&!p.jump&&near(p,RIVER_SPOTS[0],3)){
  change(m,'demo',now)
  return 'film'
 }
}
const road=[
 [3200,'A mi abuelo le dije que iba a dar una vuelta al parque. No le dije a qué parque.'],
 [27000,'¿Ves los chopos de abajo? Si te pierdes, búscalos. Siempre te chivan por dónde va el agua.'],
 [56000,'El del sombrero decía que iba a comprar el Nilo. ¡Si no lo venden, que le pregunté a la maestra!'],
 [86000,'Ojo en Alcaraz. Pasa el pueblo y mira a la derecha, que el cruce bueno viene antes del de Povedilla.']
]
const watch=[
 [0,'Decía mi abuelo que una piedra que anda río arriba es un cangrejo con su casa.'],
 [9500,'Ayer un zorro se quedó mirándome en el ribazo. ¡Quería que le diera el hígado!'],
 [18800,'¿Ves cómo tiembla la cuerda? Eso no es la corriente…'],
 [DEMO_WAIT,'¡Ya han picado! Ven, que vamos a mirar la red.']
]
const wait=[
 [1800,'El campo enseña a esperar. Menos con las moras, que se las comen los mirlos.'],
 [11400,'Dales veinte segundos por lo menos. Pasado un minuto ya no entran más.'],
 [MIN_WAIT,'¡Hay uno tirando! Ya puedes recoger o esperar a que entren más.'],
 [34000,'Mira, por ahí cruza el jabalí de noche. Las huellas de al lado son de las crías. Esas pequeñicas, ¿las ves?'],
 [MAX_WAIT,'¡Sácala ya, que vas a tener que ponerles literas!']
]
export function aside(m,now,car){
 const riding=m.phase==='drive'&&car?.nico&&car.driver!=null
 const chatter=riding?road:m.phase==='watch'?watch:m.phase==='wait'?wait:null
 if(!chatter||m.motion)return
 const elapsed=now-(riding?m.boardedAt:m.since)
 for(const [at,text] of chatter){
  const age=elapsed-at
  if(age>=0&&age<text.length*100+2200)return {speaker:'Nico',text,age}
 }
}
export function catchCount(elapsed,luck=Math.random()){
 if(elapsed<MIN_WAIT)return 0
 return 5+Math.floor(10*Math.min(1,(elapsed-MIN_WAIT)/(MAX_WAIT-MIN_WAIT)))+Math.min(5,Math.floor(luck*6))
}
export function closestSpot(p){
 return RIVER_SPOTS.findIndex(spot=>near(p,spot,2.35))
}
export const readyIn=(m,i,now)=>Math.max(0,Math.ceil(((m.phase==='watch'?DEMO_WAIT:MIN_WAIT)+m.nets[i].since-now)/1000))
export function interaction(m,p,now){
 if(p.vehicle||p.jump||p.vault||isFilm(m))return
 const spot=closestSpot(p),free=m.kind==='river'
 if(spot<0)return
 if(m.phase==='watch'){
  if(spot===0&&!readyIn(m,0,now))return {spot,type:'show',prompt:'Revisar con Nico'}
  return
 }
 if(!free&&(spot!==1||!['bait','set','wait'].includes(m.phase)))return
 const net=m.nets[spot]
 if(net){
  const left=readyIn(m,spot,now)
  if(left)return {note:'Podrás recoger en '+left+' s'}
  return {spot,type:'lift',prompt:'Sacar cangrejera'}
 }
 if(free){
  if(!p.traps)return {note:'Compra cangrejeras en Súper M o en el estanco.'}
  if(m.nets.filter(Boolean).length>=Math.min(MAX_TRAPS,p.traps))return {note:'Todas tus redes están en el agua.'}
  if(!(p.bag?.liver>0))return {note:'Necesitas hígado de cerdo.'}
 }
 return m.baited===spot?{spot,type:'set',prompt:'Dejar en la orilla'}:{spot,type:'bait',prompt:'Poner hígado'}
}
// La acción, el puesto, el reloj y el peso se comprueban de nuevo donde se guarda la partida.
export function act(m,p,now,request,weight){
 const action=interaction(m,p,now)
 if(!action?.type||action.type!==request.op||action.spot!==request.spot)return
 const {type,spot}=action,free=m.kind==='river'
 let count
 if(type==='show'){
  m.nets[spot]=null
  change(m,'show',now)
  return 'film'
 }
 if(type==='bait'){
  m.baited=spot
  if(!free)change(m,'set',now)
 }else if(type==='set'){
  if(free){
   p.bag.liver--
   if(!p.bag.liver)delete p.bag.liver
  }
  delete m.baited
  m.nets[spot]={since:now}
  if(!free)change(m,'wait',now)
 }else{
  const net=m.nets[spot]
  // La suerte de una red no se vuelve a sortear si al primer intento falta espacio.
  net.luck??=Math.random()
  count=catchCount(now-net.since,net.luck)
  if(weight+count*ITEMS.crayfish.weight>CAPACITY+.0001)return 'full'
  m.nets[spot]=null
  if(!free){
   m.catchCount=count
   change(m,'finish',now)
   return 'film'
  }
  collect(p,count)
 }
 m.motion={type,spot,at:now,count}
 return 'film'
}
export function collect(p,count){
 p.bag??={}
 p.bag.crayfish=(p.bag.crayfish??0)+count
}
