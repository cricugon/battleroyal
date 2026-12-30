import {scene} from './huntTutorial.js'
import {woodPrice} from './woodBuyer.js'
import {truckCapacity} from './woodTruck.js'

export const woodMoney=amount=>amount+(amount===1?' moneda':' monedas')
export const woodRate=woodMoney(woodPrice)+' el tronco'
const spokenRate=woodPrice===2?'dos monedas el tronco':woodRate
// Las escenas antiguas solo traían el número de troncos, pagados a una moneda.
export const woodSaleTitle=m=>m.phase==='sold'?'Leña entregada · +'+woodMoney(m.amount??m.count):'El alguacil compra leña'
export const woodOffer=scene(
 ['Alguacil','¡Yee! ¿Tú no tendrás leña de chopo?\nQue tengo la estufa en los huesos.'],
 ['Tú','Depende. ¿A cuánto la pagas?'],
 ['Alguacil','A '+spokenRate+'.\nY por apilarla ya no te cobro.'],
 ['Alguacil','¡Pero quítate esa mochila, criatura!\nTe dejo mi todoterreno con el carro enganchao.'],
 ['Tú','¿Y eso me lo dejas de balde?'],
 ['Alguacil','¡Claro! Que como me la traigas a puñaos,\nme llega el verano con la estufa apagá.'],
 ['Alguacil','Arrímate al carro y echa la leña.\nCaben '+truckCapacity+' troncos. ¡Anda que no ahorras viajes!'],
 ['Alguacil','Me lo aparcas aquí al lao y llamas a la puerta.\nLa leña te la pago. ¡El carro me lo devuelves!']
)
const arrived=scene(
 ['Alguacil','¡Yee! Deja la leña en el carro,\nque ya me apaño yo pa descargarla.'],
 ['Alguacil','Te pago a '+spokenRate+'.\nLo de la mochila me lo cuentas aparte.']
)
const parked=scene(
 ['Alguacil','¿Me dejas ya el todoterreno o vas a por otra carga?\n¡Que me tenías mirando por la ventana!']
)
const away=scene(
 ['Alguacil','La de la mochila te la compro a '+spokenRate+'.\nPa vender la del carro, me lo arrimas aquí.']
)
const handover=scene(
 ['Alguacil','Aquí tienes lo tuyo. Y si vuelves,\ntráeme de los que caben por la puerta.']
)
export const woodLines=m=>m.phase==='sold'?handover:m.truck==='loaded'?arrived:
 m.truck==='empty'?parked:m.truck==='away'?away:woodOffer
export const woodSaleMs=m=>woodLines(m).at(-1)[1]*1000
