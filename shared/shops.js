import {insideStore,atCounter} from './superM.js'
import {insideEstanco,atEstancoCounter} from './estanco.js'
import {insideBar} from './barNuevo.js'
import {insideHall} from './townHall.js'
import {inVega} from './vega.js'

// La sala y el cliente usan los mismos límites de protección y de atención.
export function shopAt(p){
 if(insideStore(p))return 'super'
 if(insideEstanco(p))return 'estanco'
 return null
}
export const safeZone=p=>inVega(p.x,p.z)||!!shopAt(p)||insideBar(p)||insideHall(p)

export function blockedInSafeZone(p,type){
 if(!safeZone(p))return false
 if(['fire','pickup','drop'].includes(type))return true
 // El camino de la Vega sigue abierto a los vehículos.
 return inVega(p.x,p.z)?['equip','holster','reload'].includes(type):type==='enter'
}
export function counterAt(p){
 if(atCounter(p))return 'super'
 if(atEstancoCounter(p))return 'estanco'
 return null
}
