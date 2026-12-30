import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {atWoodBuyer,woodPrice} from '../shared/woodBuyer.js'
import {onFoot} from '../shared/birds.js'
import {woodStock} from '../shared/woodStore.js'
import {freeze} from './missions.js'
import {annotate} from './wallet.js'

const unavailable={error:'Acércate a pie a la puerta del alguacil, sin encargos activos.'}
const stale='Ha cambiado la leña que llevas. Revisa la cantidad antes de vender.'
function film(match,p,phase,count=0){
 p.woodSale={kind:'woodSale',phase,since:match.now,started:match.now,count}
 freeze(p)
}

export async function woodTrade(users,match,p,q){
 const {id}=p
 const ready=()=>match.players.get(id)===p&&p.connected&&!match.duel&&onFoot(p)&&atWoodBuyer(p)&&
  !p.cinematic&&!p.swing&&!match.missionFor(p)&&!match.wood.busy.has(id)
 if(!ready()||p.trading)return unavailable
 if(q.op==='talk'){
  film(match,p,'offer')
  return {offer:true}
 }
 const {count,rev}=q
 if(q.op!=='sell'||!Number.isSafeInteger(count)||count<=0||!Number.isSafeInteger(rev)||rev<0||
  count>(p.wood?.logs??0)||rev!==p.wood?.rev)return {error:stale}
 const _id=new ObjectId(id),token=randomUUID(),amount=count*woodPrice
 const projection={coins:1,wood:1,woodSaleId:1}
 const label='Alguacil · Venta de leña · '+count+(count===1?' tronco':' troncos')
 const update=annotate({$inc:{'wood.logs':-count,'wood.rev':1,coins:amount},$set:{woodSaleId:token}},label)
 // El saldo, el extracto y la madera cambian juntos. La revisión también
 // protege la misma leña frente al taller y a los traslados al leñero.
 match.counter.beginTrade(p)
 try{
  const {receipt}=await match.publicCoins.board([id],async()=>{
   if(!ready())return {receipt:unavailable}
   const saved=await users.findOneAndUpdate({_id,'wood.rev':rev,'wood.logs':{$gte:count}},update,
    {returnDocument:'after',projection})??await users.findOne({_id},{projection})
   if(!saved)return {receipt:unavailable}
   const wood=woodStock(saved.wood)
   const result=saved.woodSaleId===token?{count,amount}:{error:stale}
   return {coins:{[id]:saved.coins},receipt:{...result,wood}}
  })
  const current=match.players.get(id)
  if(current&&receipt.wood&&receipt.wood.rev>=(current.wood?.rev??0))current.wood=receipt.wood
  if(receipt.amount&&ready())film(match,p,'sold',count)
  return receipt
 }finally{match.counter.endTrade(p)}
}
