import {tackleError,practiceWeight} from '../shared/tackle.js'
import {CAPACITY,ITEMS} from '../shared/catalog.js'

// El material de práctica pertenece al perfil local, también sin conexión.
const key=account=>'robledo-royale-practice-'+(account||'guest')
export function restorePractice(p,account){
 let saved
 try{saved=JSON.parse(localStorage.getItem(key(account)))}catch{}
 p.fishingRod=p.fishingDone&&saved?.rod===true
 const n=saved?.bait
 p.bag=p.fishingDone&&Number.isSafeInteger(n)&&n>0&&n*ITEMS.bait.weight<=CAPACITY?{bait:n}:{}
}
export function savePractice(p,account){
 const gear={rod:!!p.fishingRod,bait:p.bag?.bait??0}
 try{localStorage.setItem(key(account),JSON.stringify(gear))}catch{}
}
export function practiceStock(p){
 return {soloPractice:true,fishingDone:p.fishingDone,fishingRod:p.fishingRod,bait:p.bag?.bait??0,weight:practiceWeight(p)}
}
export function takePractice(p,account,offer){
 const error=tackleError(practiceStock(p),offer)
 if(error)return error
 if(offer.id==='fishingRod')p.fishingRod=true
 else p.bag.bait=(p.bag.bait??0)+offer.count
 savePractice(p,account)
}
