import {bagCapacity,ITEMS,load} from './catalog.js'
import {practiceWeight} from './tackle.js'

// Comparar en gramos también cuando se quitan cartuchos de 12 o 17 g.
export const grams=kg=>Math.round(kg*1000)
export const carriedGrams=p=>grams(p.weapons?load(p):practiceWeight(p))
export const missingGrams=(p,fish)=>carriedGrams(p)+grams(fish.weight)-grams(bagCapacity(p))

// Solo se ofrecen artículos que pesan y se pueden soltar. Los efectos de
// tienda, la protección puesta y el equipo permanente siguen protegidos.
export function discardRows(p){
 const rows=[]
 for(const item of ['fish','game']){
  for(const lot of p[item+'Bag']??[])rows.push({key:item+':'+lot.id,item,lot,
   name:lot.name,count:1,unit:grams(lot.weight)})
 }
 for(const [item,count] of Object.entries(p.bag??{})){
  const def=ITEMS[item]
  if(def?.weight&&def.type!=='special'&&count>0)
   rows.push({key:'bag:'+item,item,name:def.name,count,unit:grams(def.weight)})
 }
 p.weapons?.forEach((w,slot)=>{
  if(w)rows.push({key:'slot:'+slot+':'+w.id,item:w.id,slot,mag:w.mag,
   name:ITEMS[w.id].name,count:1,unit:grams(ITEMS[w.id].weight)})
 })
 return rows
}

// La selección se prepara en el cliente. Se comprueba completa contra la
// mochila actual antes de soltar nada. El peso nunca viene del mensaje.
export function discardPlan(p,fish,choices){
 if(!Array.isArray(choices))return
 const available=new Map(discardRows(p).map(row=>[row.key,row]))
 if(choices.length>available.size)return
 const plan=[]
 let missing=missingGrams(p,fish)
 for(const choice of choices){
  if(!Array.isArray(choice)||choice.length!==2)return
  const [key,count]=choice,row=available.get(key)
  if(!row||!Number.isSafeInteger(count)||count<=0||count>row.count)return
  available.delete(key)
  missing-=row.unit*count
  plan.push({...row,count})
 }
 if(missing<=0)return plan
}
