import {BIRDS_PER_HOUR} from './birdSales.js'

// Las mismas marcas de tiempo sirven al servidor y a los planos del cliente.
function timed(rows){
 let ticks=0
 return rows.map(([speaker,text])=>{
  const start=ticks
  ticks+=24+text.length
  return [start/10,ticks/10,speaker,text]
 })
}

const intro=timed([
 ['Axel','¡Chis, chis! ¡Aquí arriba!'],
 ['Tú','¿Axel? ¿Ahora pescas en los árboles?'],
 ['Axel','¡Habla bajico! Que llevo media tarde contando palomos.'],
 ['Axel','En el pueblo hay unos cuantos que los crían. Los tengo a todos localizaos.'],
 ['Tú','¿A los palomos?'],
 ['Axel','A los dueños. Los palomos se cambian de tejado.'],
 ['Axel','¿A que te enseño a conseguir buenos pájaros? Igual que te enseñé lo de los cangrejos.'],
 ['Axel','Te dejo una jaula y un palo con cebo. Vamos al otro extremo de la charca.']
])
const place=timed([
 ['Axel','Eso que brilla en el palo es la liga. Es pegamento.'],
 ['Axel','Al poner el palo ya va con el cebo. El pájaro se arrima a picar y se queda pegaíco.'],
 ['Tú','¿Y ahora toca esperar como en el río?'],
 ['Axel','Entre veinte segundos y un minuto. ¡Y sin dar voces!']
])
const collect=timed([
 ['Axel','¡Un jilguero! Mira qué careta más colorá.'],
 ['Axel','Despacico, a la jaula. Ahora ya puedes volver conmigo al árbol.']
])
function farewell(solo){
 const rules=solo?[
  ['Axel','Aquí puedes practicar con las jaulas y el cebo de las tiendas. Hasta tres jaulas, un pájaro en cada una.'],
  ['Axel','Tráeme los que pilles, de uno en uno. Eso sí, por practicar no se cobra.']
 ]:[
  ['Axel','En las tiendas te dan cinco cebos por una moneda. Las jaulas, a veinticinco. Esas te duran siempre.'],
  ['Axel','Hasta tres jaulas y un pájaro en cada una. Si pones tres palos, guarda sitio para los tres.'],
  ['Axel','Aquí hay mucho gorrión y algún palomo de los buenos. Pa perdices y torcaces, vete a la Vega.'],
  ['Tú','¿Y si me matan por el camino?'],
  ['Axel','Los de tus jaulas siguen contigo. Los que dejes en los palos se los puede llevar otro con jaula.'],
  ['Axel','Yo te compro hasta '+BIRDS_PER_HOUR+' pájaros por hora, de uno en uno. Miro qué pájaro es, el color y lo grande que sea.']
 ]
 return timed([
  ['Axel','Este me lo quedo yo. ¿Ves? Ya sabes hacerlo sin mí.'],
  ...rules,
  ['Tú','¿Y dónde te encuentro?'],
  ['Axel','Aquí. Si no me ves, ¡mira pa arriba!']
 ])
}
const outro=farewell(false),practice=farewell(true)

// El servidor elige la variante una sola vez. La frase no cambia al
// saltar de plano, al repetir un fotograma ni al recuperar la conexión.
const sales={
 gorrion:[
  'Este gorrión tiene cara de haberse desayunado mi bocadillo.',
  '¡Un gorrión! Con lo listos que son. Me ven venir desde la escuela.',
  'En la plaza hay uno igualico. Se sabe hasta la hora del recreo.'
 ],
 mirlo:[
  '¡Un mirlo! Ya sé quién se ha comido las moras del río.',
  'Si este mirlo silba como el de mi calle, mañana no hace falta despertador.',
  '¡Anda, un mirlo! Al de mi patio le silbo y me contesta mejor que mi padre.'
 ],
 jilguero:[
  'Con esa careta, a este jilguero solo le falta el disfraz.',
  '¡Un jilguero! Si canta la mitad de lo que presume, me lo llevo al ferial.',
  'Mira qué alas. Este jilguero parece que viene de estrenar traje.'
 ],
 canario:[
  '¡Un canario! En cuanto abra el pico se entera mi padre de dónde estoy.',
  'A este canario le enseñaré a silbar bajico. A ver si aprende antes que tú.',
  '¡Qué color tiene este canario! Hasta con niebla lo veo venir.'
 ],
 palomo:[
  'Este palomo me suena. El martes estaba dos tejados más allá.',
  '¡El palomo que me faltaba! Con razón no me salían las cuentas.',
  'A este palomo le he visto dar más vueltas a la torre que al reloj.'
 ],
 perdiz:[
  '¡Una perdiz! A ver quién le explica que en este árbol mando yo.',
  'A esa perdiz se le dan mejor las carreras que a mí el fútbol.',
  '¡Mira las patas de esa perdiz! Con esas botas iba yo a la feria.'
 ],
 torcaz:[
  '¡Una torcaz! Esta necesita rama propia.',
  'A esa torcaz le falta el sombrero y ya puede vender pisos.',
  '¡Menuda torcaz! A esta no la cuento entre los palomos del pueblo.'
 ]
}
let lastSale,receipt
function sale({bird,variant=0,solo}){
 const choices=sales[bird.species]||sales.gorrion
 const remark=choices[variant%choices.length]
 const answer=solo?'Te la cambio por la jaula vacía. ¡Cuando quieras, otra vuelta!':
  'Toma, '+bird.price+' monedas. Y la jaula, que es tuya.'
 const key=remark+answer
 if(key!==lastSale){
  lastSale=key
  receipt=timed([['Axel',remark],['Axel',answer]])
 }
 return receipt
}

export function lines(m){
 switch(m.phase){
  case 'intro':return intro
  case 'place':return place
  case 'collect':return collect
  case 'outro':return m.solo?practice:outro
  case 'sale':return sale(m)
  default:return []
 }
}
export const duration=m=>Math.round((lines(m).at(-1)?.[1]||0)*1000)
