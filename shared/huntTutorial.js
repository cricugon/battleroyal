import {trailHeads,trailZ,vegaEntry,vegaHeight} from './vega.js'
import {huntHouse} from './montero.js'

export const TITLE='Doce puntas'
export const START_RADIUS=1.6
export function canStartHunt(p){
 return !!p.huntEligible&&!p.team&&!p.hunt&&!p.dead&&!p.vehicle&&!p.jump&&!p.vy&&!p.vault&&!p.crossing&&
  Math.hypot(p.x-huntHouse.x,p.z-huntHouse.z)<=START_RADIUS&&Math.abs(p.y-huntHouse.y)<1.2
}

// En la primera senda del monte se ve el claro desde el camino y se
// puede llegar a pie sin atravesar una huerta ni saltar ninguna tapia.
export const HUNT_STOP={x:vegaEntry.x,z:trailHeads[0]+5,y:0}
const x=vegaEntry.x+17,z=trailZ(trailHeads[0],x)
export const HUNT_DEER={x,z,y:vegaHeight(x,z),yaw:-.19,species:'deer',points:6,size:1.24}

export const HUNTER='El Cazador'
// El reloj del servidor y los planos usan el mismo guion. Cada fila
// incluye el tiempo de escritura y algo más de dos segundos de lectura.
function scene(...beats){
 let cursor=0
 return beats.map(([speaker,text])=>{
  const start=cursor
  cursor+=Math.ceil(text.length/5)*.5+2.25
  return [start,cursor,speaker,text]
 })
}
export const huntLines={
 intro:scene(
  [HUNTER,'¡Chss! Esta mañana he visto un venao\nde doce puntas en la Vega.'],
  ['Tú','¿Te ha dado tiempo a contárselas?'],
  [HUNTER,'¡Llevo tres madrugadas contándoselas!\nUna más y le pongo nombre.'],
  [HUNTER,'Hoy tiras tú. Te enseño a cazar ciervos\ny jabalíes y esta pieza me la quedo yo.'],
  [HUNTER,'Toma las llaves del Montero. Tú conduce,\nque yo voy mirando las lindes.']
 ),
 arrival:scene(
  [HUNTER,'Mira las huertas. Bajan al río a beber.\nA ver si sigue el mío en la cuesta…'],
  [HUNTER,'¡Ahí! A la derecha, en la senda.\nSeis y seis. ¿Qué te decía yo?'],
  [HUNTER,'Deja el Montero y agáchate. Te presto mi escopeta.\nSi te oyen correr o tirar, salen pitando.'],
  [HUNTER,'A la cabeza cae de un tiro. En la tripa o las patas\nhuye herido y te pagan menos por la pieza.']
 ),
 outro:scene(
  [HUNTER,'¡Mira qué porte! Échame una mano con el portón,\nque a este lo meto yo en casa.'],
  [HUNTER,'Aquí, entera, de 20 a 200 monedas. Si cae\nen huerta ajena, el dueño se lleva el 30 %.'],
  ['Tú','¿Y se la planto al tendero en el mostrador, así, entera?'],
  [HUNTER,'¡Quita, que te echa! En Súper M y en el estanco\nsolo te la compran despellejada y troceada.'],
  [HUNTER,'La piel pierde mucho. La carne y las cuernas\no colmillos, poco. Guarda los lotes en la mochila.'],
  [HUNTER,'En un coche o en el Vespino llevas una pieza.\nEn mi Montero caben tres. Te lo dejo aquí.'],
  [HUNTER,'¡Anda, si le he puesto nombre!\nAbre, que entra don Eustaquio.']
 )
}
export const huntFilms=Object.fromEntries(Object.entries(huntLines).map(([name,lines])=>[name,lines.at(-1)[1]*1000]))
