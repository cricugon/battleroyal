import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {atWoodBuyer,woodValue} from '../shared/woodBuyer.js'
import {onFoot} from '../shared/birds.js'
import {woodStock} from '../shared/woodStore.js'
import {atTrailer,truckAtBuyer,truckCapacity,truckFor} from '../shared/woodTruck.js'
import {inVega} from '../shared/vega.js'
import {logSpace} from '../shared/catalog.js'
import {loanTruck,returnTruck,truckInTown} from './woodTruck.js'
import {freeze} from './missions.js'
import {annotate} from './wallet.js'

const unavailable={error:'Acércate a pie a la puerta del alguacil, sin encargos activos.'}
const stale='Ha cambiado la leña que llevas. Revisa la cantidad.'
function film(match,p,phase,{count=0,amount}={}){
 p.woodSale={kind:'woodSale',phase,since:match.now,started:match.now,count}
 if(phase==='sold')p.woodSale.amount=amount
 freeze(p)
}

export async function woodTrade(users,match,p,q){
 const {id}=p,{op,rev}=q,car=truckFor(match.cars,id)
 const transfer=op==='load'||op==='unload',trailer=op==='sellTrailer'
 const ready=()=>match.players.get(id)===p&&p.connected&&!match.duel&&onFoot(p)&&
  (transfer?atTrailer(p,car):atWoodBuyer(p))&&
  !p.cinematic&&!p.swing&&!match.missionFor(p)&&!match.wood.busy.has(id)
 if(!ready()||p.trading)return transfer?{error:'Acércate a pie a tu remolque cuando esté parado.'}:unavailable
 if(op==='talk'){
  film(match,p,'offer')
  if(car)p.woodSale.truck=truckAtBuyer(car)?(p.wood?.trailer?'loaded':'empty'):'away'
  return {offer:true}
 }
 if(op==='borrow'){
  const result=loanTruck(match,p)
  if(result.error)return result
  const where=inVega(result.car.x,result.car.z)?'en la Vega':'junto a la casa del alguacil'
  return {wood:p.wood,message:'Todoterreno '+where+' · Remolque '+result.car.logs+' / '+truckCapacity+' troncos'}
 }
 if((op==='return'||trailer)&&!truckAtBuyer(car))return {error:'Aparca el todoterreno a menos de 20 m de la puerta.'}
 if(op==='return'){
  if(p.wood?.trailer||car.logs)return {error:'Descarga o vende la leña antes de devolver el todoterreno.'}
  const result=returnTruck(match,p)
  return result.error?result:{wood:p.wood,message:'Todoterreno y remolque devueltos al alguacil.'}
 }
 if(!Number.isSafeInteger(rev)||rev<0||rev!==p.wood?.rev)return {error:stale,wood:p.wood}
 if(transfer)return moveLogs(users,match,p,car,op==='load')
 const stock=trailer?'trailer':'logs',path='wood.'+stock
 const count=trailer?p.wood.trailer:q.count
 if(!trailer&&op!=='sell'||!Number.isSafeInteger(count)||count<=0||count>(p.wood[stock]??0))return {error:stale}
 const amount=woodValue(count)
 if(!Number.isSafeInteger(amount))return {error:stale}
 const _id=new ObjectId(id),token=randomUUID()
 const projection={coins:1,wood:1,woodSaleId:1}
 const label='Alguacil · Venta de leña · '+count+(count===1?' tronco':' troncos')+(trailer?' del remolque':'')
 const update=annotate({$inc:{[path]:-count,'wood.rev':1,coins:amount},$set:{woodSaleId:token}},label)
 // El saldo, el extracto y la madera cambian juntos. La revisión también
 // protege la misma leña frente al taller y a los traslados al leñero.
 match.counter.beginTrade(p)
 try{
  const {receipt}=await match.publicCoins.board([id],async()=>{
   if(!ready()||trailer&&(!truckAtBuyer(car)||truckFor(match.cars,id)!==car))return {receipt:unavailable}
   const saved=await users.findOneAndUpdate({_id,'wood.rev':rev,[path]:{$gte:count}},update,
    {returnDocument:'after',projection})??await users.findOne({_id},{projection})
   if(!saved)return {receipt:unavailable}
   const wood=woodStock(saved.wood)
   const result=saved.woodSaleId===token?{count,amount}:{error:stale}
   return {coins:{[id]:saved.coins},receipt:{...result,wood}}
  })
  syncCargo(match,id,receipt.wood)
  if(receipt.amount&&ready())film(match,p,'sold',receipt)
  return receipt
 }finally{match.counter.endTrade(p)}
}

export function syncCargo(match,id,wood){
 const current=match.players.get(id)
 if(!current||!wood||wood.rev<(current.wood?.rev??0))return
 current.wood=wood
 const truck=truckFor(match.cars,id)
 if(!truck||truck.logs===(wood.trailer??0))return
 truck.logs=wood.trailer??0
 match.emit('parked',match.carState(truck))
}

// La carga viaja en el vehículo. Solo la cuenta del dueño guarda las
// existencias. El coche es la representación visible, nunca otro almacén.
async function moveLogs(users,match,p,car,loading){
 const {id,wood}=p,{logs,trailer=0,rev}=wood
 const count=loading?Math.min(logs,truckCapacity-trailer):Math.min(trailer,logSpace(p))
 if(count<=0)return {error:loading?(logs?'El remolque está lleno.':'No llevas leña en la mochila.'):
  (trailer?'Haz hueco en la mochila. Cada tronco pesa 1 kg.':'El remolque está vacío.')}
 const change=loading?count:-count
 const _id=new ObjectId(id),projection={wood:1}
 const filter={_id,'wood.rev':rev,'wood.logs':logs,'wood.trailer':trailer||{$in:[null,0]}}
 const update={$inc:{'wood.logs':-change,'wood.trailer':change,'wood.rev':1},$set:{'wood.inTown':truckInTown(car)}}
 match.counter.beginTrade(p)
 try{
  const saved=await users.findOneAndUpdate(filter,update,{returnDocument:'after',projection})
  const result=woodStock((saved??await users.findOne({_id},{projection}))?.wood)
  syncCargo(match,id,result)
  if(!saved)return {error:stale,wood:result}
  const unit=count===1?' tronco':' troncos'
  const message=(loading?'Al remolque · ':'A la mochila · ')+count+unit+' · Carro '+(result.trailer??0)+' / '+truckCapacity
  return {wood:result,count,message}
 }finally{match.counter.endTrade(p)}
}
