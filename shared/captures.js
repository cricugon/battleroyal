import {ITEMS} from './catalog.js'

export const PAGE_SIZE=8

// Mantener solo los atributos de la captura. La mochila, los identificadores
// de la partida y el titular del coto pueden cambiar o dejar de existir.
export function fishRecord(run,at){
 const {species,weight,price}=run.fish
 return {kind:'fish',at,species,weight,price,tutorial:run.kind==='fishing',released:!!run.released}
}

export function huntRecord(animal,zone,at){
 const {species,size,damage,points,coto}=animal
 return {kind:'hunt',at,species,size,damage,points,zone,tutorial:!!animal.locked,
  ...(coto?.plot!=null&&{plot:coto.plot})}
}

export function crayfishRecord(count,tutorial,at){
 return {kind:'crayfish',at,species:'crayfish',count,tutorial,weight:Math.round(count*ITEMS.crayfish.weight*100)/100}
}

export function emptySummary(){
 return {fish:0,hunt:0,crayfish:0,bestFish:0,bestHunt:0,bestCrayfish:0}
}

export function addCapture(summary,row){
 if(row.kind==='fish'){
  summary.fish++
  summary.bestFish=Math.max(summary.bestFish,row.weight)
 }else if(row.kind==='hunt'){
  summary.hunt++
  summary.bestHunt=Math.max(summary.bestHunt,row.size)
 }else if(row.kind==='crayfish'){
  summary.crayfish+=row.count
  summary.bestCrayfish=Math.max(summary.bestCrayfish,row.count)
 }
 return summary
}
