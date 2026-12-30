import {scene} from './huntTutorial.js'

// El jugador puede conocer al chico antes o después del viaje a la Nava.
export const bikeLines=scene(
 ['Cristóbal','¡Eh! Soy Cristóbal. ¿Ves mi minimoto?\nMira cómo sale. ¡Y eso que es chica!'],
 ['Tú','¡Anda, si la has apañado tú!\n¿Y a mi Vespino qué le harías?'],
 ['Cristóbal','¿Al tuyo? Te lo dejo fino.\nCon el carburador ya vas a notar el tirón.'],
 ['Cristóbal','Y con el variador, hasta noventa.\nPero mira las ruedas y los frenos también.'],
 ['Tú','¿Y ese asiento tan chulo?\nEl mío parece una tabla.'],
 ['Cristóbal','¡Eso también! Elige el asiento y la pintura.\nQue te lo voy a poner guapo.'],
 ['Cristóbal','Y si pregunta mi padre, tú dile\nque solo le he dado un poco de brillo.']
)
export const bikeIntroMs=bikeLines.at(-1)[1]*1000
