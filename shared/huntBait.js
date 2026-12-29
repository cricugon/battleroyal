import {ITEMS} from './catalog.js'
import {inVega} from './vega.js'

export const baitOffers=['boarBait','deerBait'].map(id=>({
 id,item:id,name:ITEMS[id].name,info:ITEMS[id].info,group:'lures',price:15,count:1
}))

// La mochila y el servidor explican el mismo requisito. La posición del
// montón, el animal y el instante de llegada los calcula el servidor.
export function baitError(p){
 if(p.team||!p.huntUnlocked||p.huntPermit)return 'Completa «Doce puntas» con el Cazador.'
 if(!inVega(p.x,p.z))return 'Ve a la Vega y coloca el cebo desde la mochila.'
 if(p.huntWait)return 'Ya tienes un cebo puesto. Espera a que se consuma.'
 if(p.vehicle||p.deck!=null||p.jump||p.vault||p.crossing)return 'Ponte a pie en el suelo de la Vega.'
 if(p.hunt||p.smoke||p.mission||p.swing||p.cinematic)return 'Termina lo que estás haciendo antes de poner el cebo.'
}
