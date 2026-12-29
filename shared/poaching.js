import {HUNTER,HUNT_DEER,scene} from './huntTutorial.js'
import {illegalPrices,huntFine,huntRisk} from './hunting.js'

export const TITLE='Ni un tiro más'
export const HUNT_BOAR={...HUNT_DEER,species:'boar',points:2,size:1.08}
export const huntingTrip=m=>m?.kind==='hunt'||m?.kind==='poaching'||m?.kind==='ambush'

// Los dos viajes comparten puesto y coche, pero en el segundo el jabalí
// queda en la senda. Las aves y el lince solo se ven desde el escondite.
export const poachingLines={
 intro:scene(
  [HUNTER,'¡Chss! ¿Te acuerdas de la senda\nde don Eustaquio?'],
  ['Tú','¿Has visto otro de doce puntas?'],
  [HUNTER,'He visto un jabalí. Pero hoy te quiero\nenseñar lo que pasa después.'],
  [HUNTER,'La pieza se queda en el monte.\nTú y yo nos escondemos y a esperar.'],
  [HUNTER,'Anda, toma las llaves. Yo pongo\nlos prismáticos y tú la paciencia.']
 ),
 arrival:scene(
  [HUNTER,'¿Ves la tierra levantá junto a la senda?\nMira un poco más arriba.'],
  [HUNTER,'Ahí anda el jabalí. Tiene medio monte\narado y aún le queda hambre.'],
  [HUNTER,'La escopeta te la dejo en el puesto.\nEn cuanto caiga, ni un tiro más.'],
  [HUNTER,'Déjalo donde caiga. Hoy vamos a ver\nquién se apunta al almuerzo.']
 ),
 watch:scene(
  [HUNTER,'¡Chss! Mira arriba… ¿Ves las alas?\nYa bajan los buitres.'],
  [HUNTER,'Uno, dos… y el rezagao. En cuanto\npiquen, olvídate del jabalí.'],
  [HUNTER,'Al primer disparo se va la bandada entera.\nQuédate quieto, que hay algo más.'],
  [HUNTER,'¿Ves esas dos orejas con pinceles?\nUn lince. Míralo bien, que se deja ver poco.'],
  ['Tú','¿Y esos también se venden?'],
  [HUNTER,'La caza del lince y del buitre es ilegal.\nSi te pillan, adiós a la pieza.'],
  [HUNTER,'Y '+huntFine+' monedas de multa. Si te faltan,\nlas dejas a deber. Vámonos al coche.']
 ),
 outro:scene(
  [HUNTER,'¿Tú ves esa ventana del cuartel?\nPues desde ahí ven mi puerta.'],
  [HUNTER,'Al intentar vender una de esas piezas\nhay un '+huntRisk+' % de que te pille la patrulla.'],
  ['Tú','¿Y por qué se la juega la gente?'],
  [HUNTER,'Por un buitre llegan a pagar '+illegalPrices.vulture+' monedas.\nPor un lince, '+illegalPrices.lynx+'. Si están enteritos.'],
  [HUNTER,'Si algún día apareces con uno…\nllama aquí. Ya veré cómo te echo una mano.'],
  [HUNTER,'Si te la juegas o no, eso es cosa tuya.\nY ahora, ¡chsss! Que tengo vecinos.']
 )
}
export const poachingFilms=Object.fromEntries(Object.entries(poachingLines).map(([name,lines])=>[name,lines.at(-1)[1]*1000]))
