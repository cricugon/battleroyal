import {PARK,STOP,TURN,warningRadius,TURN_RADIUS,DELIVERY_RADIUS,passengerLine} from './shared/fiesta.js'

// El subtítulo revela diez letras por segundo y reserva tiempo para leer el remate.
function story(...lines){
 let duration=0
 const turns=lines.map(([speaker,text])=>{
  const start=duration
  duration+=Math.max(4500,text.length*100+2500)
  return {speaker,text,start}
 })
 return {turns,duration}
}

const tales=[
 story(['Rafa','Ayer di mi primera clase de guitarra.'],
       ['Curro','¿Qué tal el chiquillo?'],
       ['Rafa','Buenísimo. Ya sé poner el fa.']),
 story(['Santi','Mi niña ya me acompaña a las palmas.'],
       ['Rafa','¿Con cuatro meses, surmano?'],
       ['Curro','En cuanto deja de cantar, la cría aplaude.']),
 story(['Curro','Mi suegra me pidió algo triste pa la boda.'],
       ['Santi','¿Le cantaste una seguiriya?'],
       ['Curro','Le leí la factura del convite.']),
 story(['Rafa','¿Quién me ha metío una tortilla en la funda?'],
       ['Santi','Tu madre. Que no la pongas de canto.'],
       ['Rafa','¡Pues ya tengo cebolla hasta en las clavijas!']),
 story(['Santi','Curro, ¿tú duermes con las gafas de sol?'],
       ['Curro','Es que sueño que estoy en la playa.'],
       ['Rafa','Pues hoy sueña que arreglas la furgo, anda.']),
 story(['Curro','En Súper M me han vendido seis cuerdas.'],
       ['Rafa','¿Y qué tal suenan?'],
       ['Curro','Ni idea. He tendío dos lavadoras.']),
 story(['Santi','¿Os acordáis de la boda de mi prima?'],
       ['Curro','¿La que tiró el ramo y lo cogió tu padre?'],
       ['Santi','Pues lleva tres años con la florista.']),
 story(['Rafa','¿Dónde nos quedamos a dormir esta noche?'],
       ['Santi','Un señor con sombrero me ha ofrecido un piso.'],
       ['Curro','¡Dime que no le has dao las cien monedas!']),
 story(['Curro','Mi madre pregunta si hemos salío en la tele.'],
       ['Santi','Dile que sí, que nos han grabao de frente.'],
       ['Rafa','¡Santi, que eso era el radar!']),
 story(['Santi','Ayer me pidieron un bis en plena boda.'],
       ['Rafa','¿Repetiste la de tu abuelo?'],
       ['Santi','Repetí de arroz. Me pillaron comiendo.'])
]
const detours=[
 story(['Curro','¿Habéis visto cómo me miraba el guardia?'],
       ['Rafa','Te estabas tapando la cara con el cajón.'],
       ['Santi','¡Y mirando por el agujero, surmano!']),
 story(['Rafa','Santi, ¿qué le has firmao al guardia?'],
       ['Santi','Un autógrafo. Me ha dicho que aquí abajo.'],
       ['Curro','¿Y desde cuándo te quedas tú la copia rosa?']),
 story(['Santi','¿Por qué le has dao tu número al guardia?'],
       ['Curro','Que se le casa la hija en septiembre.'],
       ['Rafa','¡Dile que nos mande un taxi!'])
]
const paid=[
 story(['Rafa','Las diez monedas las ponemos entre todos.'],
       ['Curro','Yo pongo el «gracias».']),
 story(['Santi','¿Guardamos el recibo?'],
       ['Rafa','Sí, pa enseñárselo a Fabio en la primera fila.'])
]

// Se calcula en el cliente del conductor. No hay temporizadores ni mensajes
// de red. Cada trayecto tiene su pausa inicial y el aviso de ruta prevalece.
export function createFiestaChat(random=Math.random){
 let attempt,phase,pending,active,nextAt,lastOpening,special
 const index=n=>Math.floor(random()*n)
 const pick=list=>list[index(list.length)]
 return function chat(m,now,car){
  if(m?.kind!=='fiesta'||!car?.pickup||m.carId!==car.id||!car.fill||car.destroyed)return
  const returning=m.phase==='return',detour=m.phase==='detour'
  if(!returning&&!detour&&m.phase!=='fair')return
  if(returning&&m.warningAt!=null)return passengerLine(m,now)
  if(m.carId!==attempt){
   attempt=m.carId
   phase=null
   const pool=tales.filter(t=>t!==lastOpening)
   pending=[pick(pool)]
   lastOpening=pending[0]
   const rest=tales.filter(t=>t!==lastOpening)
   while(rest.length)pending.push(rest.splice(index(rest.length),1)[0])
  }
  if(m.phase!==phase){
   phase=m.phase
   active=null
   nextAt=m.clearAt!=null?m.clearAt+11500:m.since+(returning?3500:1800)
   special=detour?pick(detours):m.paid&&phase==='fair'?pick(paid):null
  }
  if(now<nextAt)return passengerLine(m,now)
  if(active&&now>=nextAt+active.duration){
   nextAt+=active.duration+5500
   active=null
   if(now<nextAt)return
  }
  if(!active){
   const next=special||pending[0]
   if(!(Math.abs(car.speed)>=1.5)||!next)return
   // A mayor velocidad, reservar más carretera para leer el remate
   // antes del aviso de la patrulla, la media vuelta o la entrega.
   const goal=returning?STOP:detour?TURN:PARK
   const radius=returning?warningRadius(car):detour?TURN_RADIUS:DELIVERY_RADIUS
   const metres=Math.hypot(car.x-goal.x,car.z-goal.z)-radius
   if((next.duration+500)*Math.max(60/3.6,Math.abs(car.speed))>metres*1000)return
   active=special||pending.shift()
   special=null
   nextAt=now
  }
  const elapsed=now-nextAt
  const {speaker,text,start}=active.turns.findLast(turn=>turn.start<=elapsed)
  return {speaker,text,age:elapsed-start}
 }
}
