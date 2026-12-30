import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {atBikeShop,bikeColors,bikeOrder,canSeeBikeShop,normalizeBike} from '../shared/vespino.js'
import {annotate} from './wallet.js'

const locked='Necesitas una huerta de la Vega y tu Vespino.'
const blocked='Acércate a pie a Cristóbal, sin encargos activos.'
const stale='Tu Vespino o tus huertas han cambiado. Vuelve a abrir el taller.'
const projection={vespino:1,bikeGarage:1,coins:1,bikeIntroSeen:1,bikeOp:1}
const reject=error=>({receipt:{error}})

export function setupBikeShop(users,match){
 // Al vender la última huerta se conserva la moto, incluida su preparación.
 async function pickup(id){
  const row=await users.findOne({_id:new ObjectId(id)},{projection:{vespino:1,bikeGarage:1}})
  if(!row?.vespino)return {}
  const garage=normalizeBike(row.vespino,row.bikeGarage)
  return {vespino:garage.color,bikeParts:garage.installed}
 }
 async function shop(p,q){
  const id=p.id
  const valid=()=>p.connected&&match.players.get(id)===p&&!match.duel&&canSeeBikeShop(p)&&atBikeShop(p)&&
   !p.dead&&!p.vehicle&&!p.copilot&&!p.cinematic&&!p.trading&&!p.jump&&!p.vy&&!p.vault&&!p.crossing&&
   !p.smoke&&!p.swing&&!p.hunt&&!p.kartTrial&&p.deck==null&&p.barSeat==null&&p.boardSeat==null&&!match.missionFor(p)
  if(!valid())return {error:blocked}
  const token=randomUUID(),identity={_id:new ObjectId(id),'vegaPlots.0':{$exists:true},vespino:{$in:Object.keys(bikeColors)}}
  let operation
  const {receipt}=await match.publicCoins.board([id],async()=>{
   if(!operation&&!valid())return reject(blocked)
   const row=await users.findOne(identity,{projection})
   if(!row)return reject(locked)
   function reply(account,detail){
    const coins=account.coins??0,garage=normalizeBike(account.vespino,account.bikeGarage)
    return {coins:{[id]:coins},receipt:{garage,coins,...detail}}
   }
   async function confirm(account){
    if(!operation.intro)return reply(account,operation)
    if(!valid()){
     // Si salió de la explanada antes de la respuesta, aún no ha visto la escena.
     await users.updateOne({_id:identity._id,bikeOp:token},{$unset:{bikeIntroSeen:1,bikeOp:1}})
     return reject(blocked)
    }
    match.showBikeIntro(p)
    return {receipt:{intro:true}}
   }
   // Un corte después de la escritura no repite la presentación ni el cobro.
   if(row.bikeOp===token)return confirm(row)
   if(!valid())return reject(blocked)
   const filter={...identity,vespino:row.vespino}
   const update={$set:{bikeOp:token}}
   if(row.bikeIntroSeen!==true){
    if(q.action!==undefined)return reject('Habla primero con Cristóbal.')
    filter.bikeIntroSeen={$ne:true}
    update.$set.bikeIntroSeen=true
    operation={intro:true}
   }else{
    if(q.action===undefined)return reply(row)
    const plan=bikeOrder(normalizeBike(row.vespino,row.bikeGarage),q)
    if(plan.error)return reply(row,{error:plan.error})
    const {amount,label,garage}=plan
    filter.bikeIntroSeen=true
    filter['bikeGarage.rev']=row.bikeGarage?.rev??null
    update.$set.vespino=garage.color
    update.$set.bikeGarage=garage
    if(amount<0){
     if((row.coins??0)<-amount)return reply(row,{error:'No tienes monedas suficientes.'})
     filter.coins={$gte:-amount}
     update.$inc={coins:amount}
     annotate(update,'Vespino · '+label,amount)
    }
    operation={amount,label}
   }
   const updated=await users.findOneAndUpdate(filter,update,{projection,returnDocument:'after'})
   return updated?confirm(updated):reject(stale)
  })
  if(receipt.amount!=null){
   // Cambia la misma máquina, sin moverla del aparcamiento ni tocar su carga.
   const bike=match.cars.find(c=>c.vespino&&c.owner===id)
   if(bike){
    bike.vespino=receipt.garage.color
    bike.bikeParts=receipt.garage.installed
    match.emit('parked',match.carState(bike))
   }
  }
  return receipt
 }
 return {shop,pickup}
}
