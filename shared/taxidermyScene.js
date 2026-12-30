import {HUNTER,scene} from './huntTutorial.js'

// La tercera salida no exige haber conocido a Axel ni tener una cabaña.
export const taxidermyIntro=scene(
 [HUNTER,'¡Chss! Mira a quién tengo en casa.\n¡A don Eustaquio!'],
 ['Tú','¿Y le sigues contando las puntas?'],
 [HUNTER,'Seis y seis. Lo he disecao yo.\nSi me traes una pieza entera, tú eliges.'],
 [HUNTER,'O te la compro o me pagas la taxidermia.\nSegún lo que valga, así te cobro.'],
 [HUNTER,'En una cabaña, las cabezas a la pared.\nLos bichos enteros, en un mueble.'],
 [HUNTER,'Y si te hago un venao, hazme el favor…\n¡Que no lo usen de perchero!']
)

const replies={
 deer:'Ya puedes contarle las puntas en casa.\n¡Y sin madrugar!',
 boar:'En la pared, a buena altura.\n¡Que te dejas la boina en un colmillo!',
 lynx:'Esos pinceles de las orejas…\n¡Si parece que te está escuchando!',
 rabbit:'Ponlo lejos del huerto, que a este\nle veo yo con ganas de lechuga.',
 partridge:'Mira qué pluma. Ponla en la vitrina,\nque a esta ya no le da por volar.',
 pigeon:'¡Vaya torcaz! Deja sitio en el estante,\nque parece que va a abrir las alas.',
 vulture:'¡Menudas alas! Busca una mesa buena,\nque este no cabe en la mesilla.'
}
const handoff=scene([HUNTER,'Dame la pieza.\nEspérame aquí un momentico.'])[0]
const orders=Object.fromEntries(Object.entries(replies).map(([species,reply])=>{
 const [,length,name,text]=scene([HUNTER,reply])[0]
 return [species,[handoff,[8.75,8.75+length,name,text]]]
}))
const noAntlers=scene([HUNTER,'Este no lleva cuernas.\n¡Hoy termino de contar en seguida!'])[0]
const plainDeer=[handoff,[8.75,8.75+noAntlers[1],HUNTER,noAntlers[3]]]
export function taxidermyLines(m){
 if(m.phase==='taxidermyIntro')return taxidermyIntro
 if(m.animal.species==='deer'&&!m.animal.points)return plainDeer
 return orders[m.animal.species]
}
export const taxidermyDuration=m=>taxidermyLines(m).at(-1)[1]*1000
