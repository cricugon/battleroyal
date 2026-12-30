import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {pigPens} from '../shared/pigBarn.js'
import {buyPigs,careForPigs,dailyFarm,newPigFarm} from '../shared/pigCare.js'
import {madridDay} from './publicRewards.js'
import {annotate} from './wallet.js'

const owners={'pigFarm.id':{$exists:true}}
const details={pigFarm:1,'navaGear.stock.pig':1,coins:1}
const changed='Ha cambiado tu corral. Comprueba los gorrinos y las tareas de hoy.'
const blocked='Acércate a pie para hablar con Josua o atender tu corral.'
const full='Los veinte corrales ya tienen dueño. No se te ha cobrado nada.'
const messages={
 locked:'Necesitas una parcela de la Nava para comprar el corral.',
 completed:'Ya tienes tu corral. Habla con Josua para comprar gorrinos.',
 funds:'Necesitas 3.000 monedas para comprar el corral.'
}

export function snapshot(row,now){
 if(!row?.pigFarm)return null
 const {farm,missed,lost}=dailyFarm(row.pigFarm,madridDay(now))
 const {id,day,rev,mask,attended,lastCare}=farm
 return {id,day,rev,mask,attended,count:lastCare.length,missed,lost,stock:row.navaGear?.stock?.pig??0}
}

export async function setupPigFarm(db,match){
 const users=db.collection('users')
 await users.createIndex({'pigFarm.id':1},{unique:true,partialFilterExpression:owners})
 const clock=()=>match.now??Date.now()
 const reply=(row,detail)=>({farm:snapshot(row,clock()),coins:row?.coins??0,...detail})
 const read=(_id,projection=details)=>users.findOne({_id},{projection})
 const info=async p=>reply(await read(new ObjectId(p.id)))

 // Una consulta indexada sobre un máximo de veinte dueños. Los animales
 // y la suciedad cambian también si el propietario lleva días sin entrar.
 let cache
 function list(now=clock()){
  const day=madridDay(now)
  if(cache&&day===cache.day&&now>=cache.now&&now-cache.now<1000)return cache.pending
  const pending=load(day)
  cache={day,now,pending}
  pending.catch(()=>{if(cache?.pending===pending)cache=null})
  return pending
 }
 async function load(day){
  const rows=users.find(owners,{projection:{_id:0,name:1,pigFarm:1}}).sort({'pigFarm.id':1})
  const pens=[]
  for await(const row of rows){
   const {farm}=dailyFarm(row.pigFarm,day)
   pens.push({id:farm.id,owner:row.name,count:farm.lastCare.length,mask:farm.mask})
  }
  return pens
 }

 // Dos jugadores pueden aceptar la oferta a la vez. Solo se considera
 // vendido un corral al confirmar el cargo, la XP y el historial juntos.
 async function reserve(p,row,token,started,valid){
  if(row.pigFarm)return reply(row,{error:messages.completed})
  const taken=new Set(await users.distinct('pigFarm.id',owners))
  for(const {id} of pigPens){
   if(taken.has(id))continue
   if(!valid())return reply(row,{error:blocked})
   const now=clock(),elapsed=Math.max(1,now-started)
   try{
    const reward=await match.publicCoins.store.pigs(p.id,now,token,elapsed,id)
    if(reward.error)return reply(await read(row._id),{error:messages[reward.error]??changed})
    return reply({...row,pigFarm:newPigFarm(id,madridDay(now)),coins:reward.wallet},{reward})
   }catch(error){
    // Se adelantó otro comprador. El índice evita que paguen por el mismo.
    if(error.code!==11000||!error.keyPattern?.['pigFarm.id'])throw error
   }
  }
  return reply(row,{error:full})
 }

 async function tend(row,q,token){
  const now=clock(),{farm}=dailyFarm(row.pigFarm,madridDay(now))
  if(farm.rev!==q.rev)return reply(row,{error:changed})
  const plan=q.action==='buy'?buyPigs(farm,q.quantity):careForPigs(farm,q.index)
  if(plan.error)return reply(row,{error:plan.error})
  const filter={_id:row._id,'pigFarm.id':farm.id,'pigFarm.rev':row.pigFarm.rev}
  const produced=plan.produced??0
  const update={$set:{pigFarm:plan.farm,pigOp:{token,produced}}}
  if(plan.cost){
   if((row.coins??0)<plan.cost)return reply(row,{error:'No tienes monedas suficientes para esos gorrinos.'})
   filter.coins={$gte:plan.cost}
   update.$inc={coins:-plan.cost}
   annotate(update,'Josua · '+(q.quantity===1?'Un gorrino':q.quantity+' gorrinos'),-plan.cost,now)
  }else if(produced){
   // La tienda y las labores contrastan navaGear.rev al cambiar el equipo.
   // Incrementar solo el purín conserva los aperos y todas las demás reservas.
   update.$inc={'navaGear.stock.pig':produced,'navaGear.rev':1}
  }
  const saved=await users.findOneAndUpdate(filter,update,{projection:details,returnDocument:'after'})
  return saved?reply(saved,{produced}):reply(await read(row._id),{error:changed})
 }

 async function request(p,q,check=()=>true){
  if(match.duel||p.team||p.bot||!ObjectId.isValid(p.id))return {error:blocked}
  const _id=new ObjectId(p.id),token=randomUUID(),accept=q.action==='accept'
  const valid=()=>p.connected&&!p.dead&&!p.vehicle&&match.players.get(p.id)===p&&check()
  const projection=accept?{...details,'missions.pigs.receipts':1}:{...details,pigOp:1}
  const {receipt}=await match.publicCoins.board([p.id],async()=>{
   const row=await read(_id,projection)
   if(!row)return {receipt:{error:blocked}}
   // Ante una respuesta perdida de Mongo, consultar el recibo antes de
   // revalidar la posición o descontar el saldo por segunda vez.
   const saved=row.missions?.pigs?.receipts?.find(r=>r.token===token)
   let result
   if(saved)result=reply(row,{reward:{...saved.reward,wallet:row.coins}})
   else if(row.pigOp?.token===token)result=reply(row,{produced:row.pigOp.produced})
   else if(!valid())result=reply(row,{error:blocked})
   else if(accept)result=await reserve(p,row,token,q.started,valid)
   else if(!row.pigFarm||p.pigPen!==row.pigFarm.id)result=reply(row,{error:'Solo puedes atender tu propio corral.'})
   else result=await tend(row,q,token)
   return {coins:{[p.id]:result.coins},receipt:result}
  })
  if(!receipt.error)cache=null
  const player=match.players.get(p.id)
  if(player&&receipt.reward?.level>(player.level??1)){
   player.level=receipt.reward.level
   match.rosterVersion++
  }
  return receipt
 }

 return {list,info,snapshot,
  accept:(p,started,check)=>request(p,{action:'accept',started},check),
  buy:(p,quantity,rev,check)=>request(p,{action:'buy',quantity,rev},check),
  care:(p,index,rev,check)=>request(p,{action:'care',index,rev},check)}
}
