import {insideStore,atCounter} from './superM.js'
import {insideEstanco,atEstancoCounter} from './estanco.js'
import {insideBar} from './barNuevo.js'
import {inPigBarn} from './pigBarn.js'
import {insideHall} from './townHall.js'

// La sala y el cliente usan los mismos límites de protección y de atención.
export function shopAt(p){
 if(insideStore(p))return 'super'
 if(insideEstanco(p))return 'estanco'
 return null
}
export const safeZone=p=>!!shopAt(p)||insideBar(p)||insideHall(p)||inPigBarn(p.x,p.z)

export function blockedInSafeZone(p,type){
 if(!safeZone(p))return false
 if(['fire','pickup','drop'].includes(type))return true
 return type==='enter'
}
export function counterAt(p){
 if(atCounter(p))return 'super'
 if(atEstancoCounter(p))return 'estanco'
 return null
}
