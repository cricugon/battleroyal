import {randomUUID} from 'node:crypto'
import {huntSaleLimit as limit} from '../shared/hunting.js'

// La sala pública numera los animales desde 1 en cada arranque. El prefijo
// distingue las piezas nuevas de las que sigan contando en la cuenta.
const run=randomUUID()
const hour=60*60*1000

// La oferta procede del animal o del lote de la mochila del servidor.
// hunt-42-hide, hunt-42-meat y hunt-42-trophy comparten la misma plaza.
function animalKey(offer){
 return run+'/'+offer.id.slice(0,offer.id.lastIndexOf('-'))
}

export async function sellHunt(users,offer,now,filter,update,options){
 if(offer.part==='small')return users.findOneAndUpdate(filter,update,options)
 const animal=animalKey(offer)
 const recent={$elemMatch:{animal,at:{$gt:now-hour}}}
 // Solo una escritura puede cobrar y ocupar la plaza. Guardamos las
 // últimas tres altas aparte de los recibos de compras corrientes.
 const room=[{['huntSales.'+(limit-1)]:{$exists:false}},{'huntSales.0.at':{$lte:now-hour}}]
 const eligible={...filter,$or:room,huntSales:{$not:recent}}
 // Una intervención exige una oferta válida, pero el decomiso no es una venta.
 if(update.$inc.coins<0)return users.findOneAndUpdate(eligible,update,options)
 const sale=await users.findOneAndUpdate(eligible,
  {...update,$push:{...update.$push,huntSales:{$each:[{animal,at:now}],$slice:-limit}}},options)
 if(sale||offer.part==='whole')return sale
 // Otra parte del mismo animal solo cobra su importe. No renueva la hora.
 return users.findOneAndUpdate({...filter,huntSales:recent},update,options)
}

export function huntLimitError(sales,offer,now){
 if(sales?.length!==limit||sales.some(s=>s.animal===animalKey(offer)))return
 const huntWaitMs=sales[0].at+hour-now
 if(huntWaitMs<=0)return
 const seconds=Math.ceil(huntWaitMs/1000)
 const minutes=Math.floor(seconds/60),rest=seconds%60
 const wait=[minutes&&minutes+' min',rest&&rest+' s'].filter(Boolean).join(' ')
 return {huntWaitMs,error:'Ya has vendido '+limit+' piezas en una hora. Podrás vender otra en '+wait+'.'}
}
