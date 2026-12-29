import {randomUUID} from 'node:crypto'

// Los números de animales vuelven a empezar en cada arranque. Las partes
// de la misma pieza comparten identidad tanto en la mochila como en el cobertizo.
export const boot=randomUUID()
export function restoreLot({boot:origin,...lot}){
 if(origin&&origin!==boot&&/^hunt-\d+-/.test(lot.id))lot.id='hunt-'+origin+'-'+lot.id.slice(5)
 return lot
}
