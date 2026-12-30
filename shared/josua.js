import {scene} from './huntTutorial.js'

export const TITLE='A todo cerdo'
export const taskMs=3500
export const pigTasks=[
 {label:'Echar pienso',tip:'Vuelca el cubo en el comedero. ¡Verás qué pronto acuden!'},
 {label:'Retirar el estiércol',tip:'Arrima la pala al montón y saca la porquería.'},
 {label:'Fregar el barro',tip:'Dale con el cepillo al barro, que luego resbala.'},
 {label:'Llenar el bebedero',tip:'Agua limpia en el bebedero. Hasta la raya, sin tirar ni gota.'}
]

const J='Josua'
export const pigLines={
 intro:scene(
  [J,'¡Buenas! Soy Josua. ¿A ti te gustan\nlos gorrinos?'],
  ['Tú','Con patatas, sí. ¿Por qué lo dices?'],
  [J,'¡Pues estos comen antes que tú!\nMira cómo asoman el hocico.'],
  [J,'Si tienes tierra en la Nava, el purín\nte viene de perlas pa abonar.'],
  ['Tú','¿Y qué hay que hacer pa tenerlos así?'],
  [J,'Prueba con mis tres. Échales pienso\ny saca la mierda con la pala.'],
  [J,'Friega el barro y llena el bebedero.\nEl agua y el pienso los pongo yo.']
 ),
 finish:scene(
  [J,'¡Mira qué lustrosos! Ya puedes soltar\nel cubo, que también te lo comen.'],
  ['Tú','Y de purín, ¿cuánto saco de aquí?'],
  [J,'Por gorrino y día, pa dos mil metros\ncuadrados. Con veinte, cuatro hectáreas.'],
  [J,'Haz las cuatro faenas cada día y te lo\nguardo con el abono. La cuba la pones tú.'],
  ['Tú','¿Y si un día no puedo venir?'],
  [J,'Ese día te quedas sin purín. Pero ojo,\nque esto son animales.'],
  [J,'Si pasan cuatro días enteros seguidos\nsin atenderlos, se te mueren.'],
  [J,'Hay veinte corrales. Por 3.000 monedas\nte cedo uno pa ti solo.'],
  [J,'Te vendo los gorrinos a 500 cada uno.\nTe caben hasta veinte. ¿Te animas?']
 )
}
