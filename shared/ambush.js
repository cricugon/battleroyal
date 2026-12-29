import {HUNTER,scene} from './huntTutorial.js'
import {huntTowers} from './huntTowers.js'
import {vegaHeight} from './vega.js'

export const TITLE='A la espera'
export const TOWER=huntTowers[0]
export const BAIT={x:TOWER.x-20,z:TOWER.z,y:vegaHeight(TOWER.x-20,TOWER.z)}
export const AMBUSH_WAIT=60000

export const ambushLines={
 intro:scene(
  [HUNTER,'¡Chss! ¿Tú sabes lo que más le gustaba\na don Eustaquio?'],
  ['Tú','¿Que le contaras las puntas?'],
  [HUNTER,'¡Las manzanas! Me dejó el manzano pelado\ny a mí, con la escalera puesta.'],
  [HUNTER,'Hoy vamos a la espera. Tú pones el cebo\ny yo te enseño dónde esconderte.'],
  [HUNTER,'Lleva tú el Montero. Y deja la escopeta,\nque hoy solo vamos a mirar.']
 ),
 arrival:scene(
  [HUNTER,'¿Ves la primera senda a la derecha?\nPor ahí subimos la otra vez.'],
  [HUNTER,'A media cuesta, tira a la izquierda.\n¿Ves la torreta de madera? La primera.'],
  [HUNTER,'Te dejo estas manzanas. En el claro,\nabre la mochila y dale a «Poner».']
 ),
 bait:scene(
  [HUNTER,'Aquí mismo. Agáchate y déjalas juntas,\nque como rueden llegan al río.'],
  [HUNTER,'Manzanas para el venao. Si lo que quieres\nes que venga un jabalí, pon maíz.'],
  ['Tú','¿Y ahora nos quedamos aquí plantados?'],
  [HUNTER,'¡Aquí te va a oler hasta el de Alcaraz!\nSube por la escalera de la torreta.'],
  [HUNTER,'Desde arriba se ve todo el claro.\nEn un minuto o dos suele entrar alguno.']
 ),
 watch:scene(
  [HUNTER,'¡Chss! Ahí asoma uno. Mira el hocico…\nYa le ha llegao el olor.'],
  ['Tú','Va derechito a tus manzanas.'],
  [HUNTER,'Fíjate en las cuernas. Con cebo hay\nmás suerte con los buenos trofeos.'],
  [HUNTER,'Y más aún si esperas en una torreta\na ochenta metros del cebo o menos.'],
  ['Tú','Estás contando otra vez, ¿a que sí?'],
  [HUNTER,'Seis y… ¡Calla, que me pierdo!\nAnda, déjalo comer. Volvemos a Robledo.']
 ),
 outro:scene(
  [HUNTER,'En Súper M y en el estanco tienes\nmanzanas y maíz a quince monedas el cebo.'],
  ['Tú','¿Y al lince con qué lo llamas?'],
  [HUNTER,'Con plumas. Necesitas un gorrión y una\nperdiz, cada uno en su jaula.'],
  [HUNTER,'Con las que sueltan te sobra.\nLos dos pájaros se quedan tan campantes.'],
  [HUNTER,'Te dejo la receta del reclamo. Al nivel\nquince lo haces en la mesa de Axel.'],
  [HUNTER,'Solo uno al día y si queda cupo.\nY acuérdate de la multa, que sigue en pie.'],
  [HUNTER,'¡Hala, hasta otra! Voy a por la escalera,\nque aún la tengo en el manzano.']
 )
}
export const ambushFilms=Object.fromEntries(Object.entries(ambushLines).map(([name,lines])=>[name,lines.at(-1)[1]*1000]))
