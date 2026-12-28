import {mechanic} from './cubillo.js'

export const kartTitle='A ras de suelo'
export const trialLaps=2
export const trialLimit=10*60*1000
export const counter={x:mechanic.x,z:mechanic.z+1.85,y:0,yaw:0}
export const atMechanic=p=>!p.vehicle&&!p.dead&&Math.hypot(p.x-counter.x,p.z-counter.z)<2.35
const script={
 intro:[
  '¿Has visto lo que tengo aquí al lado? Llevo tres noches montando karts.',
  'Mira qué circuito. De la fuente por Correos, Huertas hasta Barcelona, la rotonda por la derecha y de Zapateros a Mayor.',
  'Como pille un bache en Correos, ¿quién me saca de la fuente?',
  'Tú prueba este primero. Dale dos vueltas a la explanada siguiendo las flechas.',
  'Acelera con tacto al salir de la curva. Como le metas el pie de golpe, te va a adelantar el culo.'
 ],
 outro:[
  '¡Eso es trazar! Has pasado a dos dedos del cono y ni lo has despeinado.',
  'Anda, quédate el kart. Te lo guardo para el circuito. Por la nacional, ni se te ocurra.',
  'Si quieres ganar punta, te alargo el desarrollo. Luego no me vengas diciendo que en Mayor no tira, ¿eh?',
  'Cuando quieras, pásate por el taller. Aquí comparamos tiempos y lo dejamos a tu gusto.'
 ]
}
export const films={}
for(const [phase,lines] of Object.entries(script)){
 let duration=0
 const beats=lines.map((text,i)=>{
  const at=duration
  duration+=text.length*94+2300
  return {text,at,until:duration,speaker:phase==='intro'&&i===2?'Tú':'Mecánico'}
 })
 films[phase]={duration,beats}
}
