import {impactMs,scoldMs} from '../shared/boardKnocks.js'

const lines=[
 [
  '¡Ea, despacico con la mesa!',
  '¡Que os oigo desde la barra sin dar golpes!',
  '¡Hombre, que la mesa no tiene la culpa!',
  '¡Con tiento, que le acabo de poner el tapete!'
 ],
 [
  '¡Otra vez! ¡Que me bailan los vasos!',
  '¡Dejad la mesa quieta, que ya cojea de un lao!',
  '¡Anda, guardad los puños y seguid jugando!',
  '¡Ya vale de golpes, que se me corta la leche!'
 ],
 [
  '¡Se acabó el aporreo! ¡Que esto es un bar!',
  '¡La madre que os parió! ¡Dejad ya la mesa!',
  '¡Como partáis la mesa, jugáis en el suelo!',
  '¡A dar martillazos, a la obra! ¡Aquí se juega!'
 ]
]

const warnings=[
 '¡Ya está bien! A la próxima os echo a todos.',
 '¡Eh, artistas! Otra así y os vais a la calle.',
 '¡Que me partís la mesa! A la próxima, fuera.'
]
const expulsions=[
 '¡Os lo dije! Dejad eso ahí. ¡Todos fuera!',
 '¡A dar golpes a vuestra casa! ¡A la calle!',
 '¡Hala, coged los abrigos! ¡Fuera de mi bar!'
]

// El enfado es de toda la mesa. Cada golpe deja la mitad de su efecto
// a los cuatro segundos. Basta conservar la suma y una fecha por silla.
export class BoardKnocks{
 #total=0
 hands=[null,null,null,null]
 heat=0
 add(seat,now){
  const elapsed=now-(this.last??now)
  this.heat=1+this.heat*2**(-elapsed/4000)
  if(elapsed>=impactMs+scoldMs)this.next=this.reply=null
  this.last=now
  this.hands[seat]=now
  const at=now+impactMs
  // El tono se enfría, pero el Tabernero recuerda toda la partida.
  // Ni la cuenta ni los umbrales salen de la sala.
  this.#total++
  if(this.#total===10||this.#total===30){
   this.next=this.reply=null
   const expel=this.#total===30,options=expel?expulsions:warnings
   const start=at+200
   return {at:start,until:start+12000,expel,text:options[Math.floor(Math.random()*options.length)]}
  }
  const tier=this.heat<1.6?0:this.heat<2.8?1:2
  // Si varios golpean juntos se ve cada brazo. El Tabernero termina
  // la frase antes de pasar a la riña más fuerte, sin acumular una cola.
  if(this.next&&now>=this.next.at){
   this.reply=this.next
   this.next=null
  }
  if(this.next?.tier===tier||this.reply?.tier===tier&&at-this.reply.at<2300)return
  const choices=lines[tier].filter(text=>text!==this.reply?.text)
  this.next={tier,at:this.next?.at??Math.max(at,(this.reply?.at??-Infinity)+2300),
   text:choices[Math.floor(Math.random()*choices.length)]}
 }
 snapshot(now){
  if(this.last==null||now>=this.last+impactMs+scoldMs)return
  const reply=!this.reply||this.next&&this.next.at<=now?this.next:this.reply
  return {hands:[...this.hands],at:this.last+impactMs,
   anger:Math.min(1,this.heat/4.5),reply}
 }
}
