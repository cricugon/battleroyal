import {ObjectId} from 'mongodb'
import {ledger} from './wallet.js'

// El servidor también funciona con MongoDB sin transacciones entre cuentas.
// La venta deja el importe a pagar en la misma escritura que el precio neto.
// Guardamos un acumulado por pareja de cuentas, no una lista de animales.
export function setupCoto(users,onCredit){
 let retry=false
 function reserve(update,receipt,{coto,fee}){
  receipt.coto={...coto,fee}
  update.$inc['cotoPaid.'+coto.owner]=fee
  update.$addToSet={cotoPending:coto.owner}
 }
 async function pay(seller,owner){
  const _id=new ObjectId(seller),due='cotoPaid.'+owner
  const account=await users.findOne({_id,cotoPending:owner},{projection:{[due]:1}})
  if(!account)return
  const total=account.cotoPaid[owner]
  // Dos reintentos, incluso en orden inverso, solo cobran la diferencia
  // que falta. Una venta posterior mantendrá su propio aviso pendiente.
  const key='cotoFrom.'+seller,previous={$ifNull:['$'+key,0]}
  const amount={$max:[0,{$subtract:[total,previous]}]}
  const result=await users.updateOne({_id:new ObjectId(owner)},[{$set:{
   [key]:{$max:[previous,total]},
   coins:{$add:[{$ifNull:['$coins',0]},amount]},
   ...ledger('Coto de caza · Ingresos',amount),
   cotoIncome:{$add:[{$ifNull:['$cotoIncome',0]},amount]}
  }}])
  if(!result.matchedCount)return
  onCredit?.(owner)
  await users.updateOne({_id,[due]:total},{$pull:{cotoPending:owner}})
 }
 async function settle(seller,owner){
  // La venta ya está confirmada. Una caída del segundo pago nunca debe
  // devolver la pieza al vendedor ni descontarle el coto de nuevo.
  try{await pay(seller,owner)}
  catch(e){
   retry=true
   console.error('Pendiente de abonar un coto de caza',e.name)
  }
 }
 async function recoverCotos(){
  retry=false
  try{
   const pending=users.find({'cotoPending.0':{$exists:true}},{projection:{cotoPending:1}})
   for await(const row of pending)for(const owner of row.cotoPending)await settle(String(row._id),owner)
  }catch(e){retry=true;throw e}
 }
 return {reserve,settle,recoverCotos,schedule(){retry=true},retryCotos:async()=>{if(retry)await recoverCotos()}}
}
