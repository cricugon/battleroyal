import {ObjectId} from 'mongodb'
import {ledger} from './wallet.js'

const labels={sale:'Comisión de cosecha',daily:'Cuota diaria',cancel:'Indemnización'}

// El débito y lo que se debe al otro jugador se escriben siempre juntos.
// El acumulado por pareja, parcela y concepto permite liquidar incluso en
// Mongo sin réplica, después de reiniciar o ante dos reintentos en paralelo.
export function reserveRent(update,to,amount,plot,kind='sale'){
 if(!amount)return
 const key=[to,plot,kind].join('_')
 const inc=update.$inc??={},path='rentPaid.'+key
 inc[path]=(inc[path]??0)+amount
 const add=update.$addToSet??={}
 ;(add.rentPending??={$each:[]}).$each.push(key)
}

export async function settleRent(users,id,onCredit){
 const _id=new ObjectId(id)
 const row=await users.findOne({_id,'rentPending.0':{$exists:true}},{projection:{rentPending:1,rentPaid:1}})
 for(const key of row?.rentPending??[]){
  const [to,plot,kind]=key.split('_'),total=row.rentPaid[key]
  const path='rentFrom.'+[id,plot,kind].join('_'),previous={$ifNull:['$'+path,0]}
  const amount={$max:[0,{$subtract:[total,previous]}]}
  const sent=await users.updateOne({_id:new ObjectId(to)},[{$set:{
   [path]:{$max:[previous,total]},coins:{$add:[{$ifNull:['$coins',0]},amount]},
   ...ledger('Rento · '+plot+' · '+labels[kind],amount)
  }}])
  if(!sent.matchedCount)continue
  onCredit?.(to)
  await users.updateOne({_id,['rentPaid.'+key]:total},{$pull:{rentPending:key}})
 }
}

export async function payPendingRents(users,onCredit){
 for await(const row of users.find({'rentPending.0':{$exists:true}},{projection:{_id:1}})){
  await settleRent(users,String(row._id),onCredit)
 }
}
