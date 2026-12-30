import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {plots} from '../shared/vega.js'
import {coopCenter} from '../shared/coop.js'
import {dailyCoop,buyHens,careForHens,henStock} from '../shared/henCare.js'
import {madridDay} from './publicRewards.js'
import {annotate} from './wallet.js'

const changed='El gallinero ha cambiado. Comprueba las gallinas y las tareas de hoy.'
const blocked='Acércate a pie a Axel o a tu gallinero.'
const locked='Completa la lección de las gallinas con Axel.'
const denied='Solo puedes atender gallineros de tus propias huertas.'
const fields={vegaPlots:1,'missions.hens.runs':1,'wood.rev':1,woodStorage:1,coins:1,
 henStock:1,henOp:1,'navaGear.stock.poultry':1,
 ...Object.fromEntries(plots.map(plot=>['farms.'+plot.id+'.furniture',1]))}

function status({farm,missed,lost}){
 const {day,rev,mask,eggs,attended,lastCare,fed}=farm
 return {day,rev,mask,eggs,attended,missed,lost,count:lastCare.length,needFeed:lastCare.length-fed}
}

export function henSnapshot(raw,now){
 return status(dailyCoop(raw,madridDay(now)))
}

function state(row,day,detail){
 const coops=[]
 for(const plot of row.vegaPlots??[]){
  for(const piece of row.farms?.[plot]?.furniture??[]){
   if(piece.kind!=='coop')continue
   const cell=piece.cell,raw=row.woodStorage?.[plot]?.[cell]?.hens
   coops.push({plot,cell,...status(dailyCoop(raw,day))})
  }
 }
 return {coops,...henStock(row.henStock),stock:row.navaGear?.stock?.poultry??0,
  woodRev:row.wood?.rev??0,coins:row.coins??0,...detail}
}

export function setupHenFarm(db,match,random=Math.random){
 const users=db.collection('users')
 const read=_id=>users.findOne({_id},{projection:fields})

 async function request(p,q,check){
  if(match.duel||p.team||p.bot||!ObjectId.isValid(p.id)||!match.publicCoins||!q||typeof check!=='function')
   return {error:blocked}
  if(!p.hensDone)return {error:locked}
  const _id=new ObjectId(p.id),token=randomUUID()
  const run=async()=>{
   const row=await read(_id)
   if(!(row?.missions?.hens?.runs>0))return {error:locked}
   const now=match.now??Date.now(),day=madridDay(now)
   const result=detail=>state(row,day,detail)
   // Si se perdió la respuesta de Mongo, recuperar lo que ya se anotó,
   // aunque entretanto el jugador haya salido o cambiado de posición.
   if(row.henOp?.token===token)return result(row.henOp.result)
   if(!p.connected||p.dead||p.vehicle||p.cinematic||p.trading||p.jump||p.vault||p.smoke||
    match.players.get(p.id)!==p)return {error:blocked}
   if(q.action==='info')return check(null)?result():{error:blocked}
   if(q.action!=='buy'&&q.action!=='care')return {error:blocked}
   const plot=plots.find(t=>t.id===q.plot)
   if(!plot||!row.vegaPlots?.includes(plot.id)||!Number.isInteger(q.cell))return {error:denied}
   const piece=row.farms?.[plot.id]?.furniture?.find(m=>m.kind==='coop'&&m.cell===q.cell)
   if(!piece)return result({error:denied})
   if(!check(coopCenter(plot,piece)))return {error:blocked}
   const raw=row.woodStorage?.[plot.id]?.[piece.cell]?.hens
   const {farm}=dailyCoop(raw,day)
   if(q.rev!==farm.rev||q.woodRev!==(row.wood?.rev??0))return result({error:changed})
   const plan=q.action==='buy'?buyHens(farm,q.quantity):careForHens(farm,q.index,row.henStock?.feed??0,random)
   if(plan.error)return result({error:plan.error})
   const path='woodStorage.'+plot.id+'.'+piece.cell+'.hens'
   const filter={_id,'missions.hens.runs':{$gt:0},vegaPlots:plot.id,'wood.rev':row.wood?.rev??null,
    ['farms.'+plot.id+'.furniture']:{$elemMatch:{cell:piece.cell,kind:'coop'}},[path+'.rev']:raw?.rev??null}
   // Reservar el mismo número de revisión que la mesa impide que una
   // recogida o traslado concurrentes dejen animales en una casilla vacía.
   const detail={produced:plan.produced??0,collected:plan.collected??0}
   const update={$inc:{'wood.rev':1},$set:{[path]:plan.farm,henOp:{token,result:detail}}}
   if(plan.cost){
    if((row.coins??0)<plan.cost)return result({error:'No tienes monedas suficientes para esas gallinas.'})
    filter.coins={$gte:plan.cost}
    update.$inc.coins=-plan.cost
    annotate(update,'Axel · '+(q.quantity===1?'Una gallina':q.quantity+' gallinas'),-plan.cost,now)
   }
   if(plan.used){
    filter['henStock.feed']={$gte:plan.used}
    update.$inc['henStock.feed']=-plan.used
   }
   if(plan.produced){
    update.$inc['navaGear.stock.poultry']=plan.produced
    update.$inc['navaGear.rev']=1
   }
   if(plan.collected){
    update.$inc['henStock.eggs']=plan.collected
    update.$inc['henStock.value']=plan.value
   }
   const saved=await users.findOneAndUpdate(filter,update,{projection:fields,returnDocument:'after'})
   if(saved)return state(saved,day,detail)
   const current=await read(_id)
   return current?state(current,day,{error:changed}):{error:denied}
  }
  const {receipt}=await match.publicCoins.board([p.id],async()=>{
   const receipt=await run()
   return {coins:{[p.id]:receipt.coins},receipt}
  })
  const player=match.players.get(p.id)
  if(player&&receipt.coops){
   player.henStock=henStock(receipt)
   if(player.wood&&receipt.woodRev>player.wood.rev)player.wood={...player.wood,rev:receipt.woodRev}
  }
  return receipt
 }
 return {request}
}
