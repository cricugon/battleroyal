import {scene} from './huntTutorial.js'
import {furniturePrice} from './furniture.js'

const seller='El Mueblista'
export const marketLines=scene(
 [seller,'¡Pasa, que no cobro por mirar!\nPor sentarte en la mesa, ya veremos.'],
 [seller,'El gallinero, a '+furniturePrice('coop')+'. Te lo llevas hecho,\naunque aún no sepas fabricarlo.'],
 [seller,'¿Ves esa mesa? La ha traído un vecino.\nAquí también puedes vender lo que hagas tú.'],
 [seller,'En el inventario, elige un mueble guardado,\npulsa «Poner en venta» y ponle precio.'],
 [seller,'Si te lo pagan, cobras al momento.\nSi regatean, tú decides en «Mis ventas».'],
 [seller,'Para comprar, vente aquí y compara.\n¡Y si lo ves más barato, no me lo enseñes!']
)
export const marketIntroMs=marketLines.at(-1)[1]*1000
