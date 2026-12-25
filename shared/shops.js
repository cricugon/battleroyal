import {insideStore,atCounter} from './superM.js'
import {insideEstanco,atEstancoCounter} from './estanco.js'
import {insideBar} from './barNuevo.js'

// La sala y el cliente usan los mismos límites de protección y de atención.
export function shopAt(p){
 if(insideStore(p))return 'super'
 if(insideEstanco(p))return 'estanco'
 return null
}
export const safeZone=p=>!!shopAt(p)||insideBar(p)
export function counterAt(p){
 if(atCounter(p))return 'super'
 if(atEstancoCounter(p))return 'estanco'
 return null
}
