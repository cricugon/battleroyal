import {MAX_TRAPS,tackleError,practiceWeight,birdGear} from '../shared/tackle.js'
import {bagCapacity,ITEMS} from '../shared/catalog.js'
import {fishNames} from '../shared/fish.js'

// El material de práctica pertenece al perfil local, también sin conexión.
const key=account=>'robledo-royale-practice-'+(account||'guest')
export function restorePractice(p,account){
 let saved
 try{saved=JSON.parse(localStorage.getItem(key(account)))}catch{}
 p.fishingRod=p.fishingDone&&saved?.rod===true
 p.traps=p.crayfishDone&&Number.isSafeInteger(saved?.traps)&&saved.traps>=0?Math.min(saved.traps,MAX_TRAPS):0
 p.birdGear=birdGear(p.birdsDone?saved?.birdGear:null)
 p.bag={}
 delete p.fishBag
 for(const id of ['bait','liver','crayfish']){
  if(id==='bait'?!p.fishingDone:!p.crayfishDone)continue
  const n=saved?.[id]
  if(Number.isSafeInteger(n)&&n>0&&practiceWeight(p)+n*ITEMS[id].weight<=bagCapacity(p)+.0001)p.bag[id]=n
 }
 if(!p.fishingDone||!Array.isArray(saved?.fishBag))return
 const ids=new Set()
 let kg=practiceWeight(p)
 for(const fish of saved.fishBag){
  const {id,species,weight,price}=fish??{}
  if(typeof id!=='string'||!id.startsWith('fish-')||ids.has(id)||!Object.hasOwn(fishNames,species)||
   !Number.isFinite(weight)||weight<=0||kg+weight>bagCapacity(p)+.0001||!Number.isSafeInteger(price)||price<1)continue
  ids.add(id)
  kg+=weight
  ;(p.fishBag??=[]).push({id,species,name:fishNames[species],weight,price})
 }
}
export function savePractice(p,account){
 const gear={rod:!!p.fishingRod,bait:p.bag?.bait??0,traps:p.traps??0,liver:p.bag?.liver??0}
 if(p.bag?.crayfish)gear.crayfish=p.bag.crayfish
 if(p.fishBag?.length)gear.fishBag=p.fishBag
 if(p.birdsDone)gear.birdGear=birdGear(p.birdGear)
 try{localStorage.setItem(key(account),JSON.stringify(gear))}catch{}
}
export function practiceStock(p){
 return {soloPractice:true,...(p.bigBag&&{bigBag:true}),fishingDone:p.fishingDone,fishingRod:p.fishingRod,bait:p.bag?.bait??0,
  ...(p.birdsDone&&{birdsDone:true,birdGear:birdGear(p.birdGear)}),
  crayfishDone:p.crayfishDone,traps:p.traps??0,liver:p.bag?.liver??0,weight:practiceWeight(p)}
}
export function takePractice(p,account,offer){
 const error=tackleError(practiceStock(p),offer)
 if(error)return error
 if(offer.group==='birds'){
  p.birdGear??=birdGear()
  p.birdGear[offer.item]+=offer.count
 }else if(offer.id==='fishingRod')p.fishingRod=true
 else if(offer.id==='trap')p.traps=(p.traps??0)+1
 else if(ITEMS[offer.id]?.type==='bait')p.bag[offer.id]=(p.bag[offer.id]??0)+offer.count
 else return 'Artículo de práctica desconocido.'
 savePractice(p,account)
}
