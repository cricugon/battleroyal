import {inVega} from './vega.js'
import {inNava} from './nava.js'
import {inLake} from './arquillo.js'
import {inCubillo} from './cubillo.js'
import {inBounds} from './perimeter.js'
import {roadX} from './bonanza.js'
import {inQuarry} from './quarry.js'

// null conserva la voz de proximidad. La posición basta también para
// pasajeros y para quienes coinciden allí por encargos diferentes.
export function voiceZone({x,z}){
 if(inVega(x,z))return 'la Vega'
 if(inNava(x,z))return 'la Nava'
 if(inLake(x,z))return 'la laguna del Arquillo'
 if(inCubillo(x,z))return 'El Cubillo'

 // Como en inBounds, solo hace falta comprobar el perímetro del casco
 // en las salidas norte y suroeste. El resto del pueblo es el caso común.
 if(z>=-1165&&x> -302||inBounds(x,z,0,true))return null
 if(z< -1165){
  if(!inBounds(x,z))return null
  if(z< -2250)return 'Venta Bonanza'
  return Math.abs(x-roadX(z))<15?'la N-322 hacia Albacete':'el camino del Cementerio'
 }

 // Ambos itinerarios comparten la nacional. Solo el desvío y el lugar
 // de pesca pertenecen al perímetro del río en exclusiva.
 if(inQuarry(x,z))return 'la cantera'
 if(inBounds(x,z,0,false,true))return z>1965&&x< -500?'Povedilla':'la N-322 hacia Jaén'
 return inBounds(x,z,0,false,'river')?'el río':null
}
