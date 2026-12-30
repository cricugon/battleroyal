import {scene} from './huntTutorial.js'
import {woodPrice} from './woodBuyer.js'

export const woodRate=woodPrice+' moneda el tronco'
export const woodOffer=scene(
 ['Alguacil','¡Yee! ¿Tú no tendrás leña de chopo?\nQue tengo la estufa en los huesos.'],
 ['Tú','Depende. ¿A cuánto la pagas?'],
 ['Alguacil','A una moneda el tronco.\nY por apilarla ya no te cobro.']
)
const handover=scene(
 ['Alguacil','Aquí tienes lo tuyo. Y si vuelves,\ntráeme de los que caben por la puerta.']
)
export const woodLines=m=>m.phase==='offer'?woodOffer:handover
export const woodSaleMs=m=>woodLines(m).at(-1)[1]*1000
