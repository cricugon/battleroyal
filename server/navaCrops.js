import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {navaPlotAt} from '../shared/nava.js'
import {cropChoices} from '../shared/navaCrops.js'
import {atJulesShop,normalizeGear,shopOrder} from '../shared/navaShop.js'
import {annotate} from './wallet.js'

const locked='Completa «Por el surco» con Jules en Todos contra todos.'
const stale='La parcela o el equipo han cambiado. Vuelve a abrir la ficha.'
const busy='El tractor aún está trabajando. Espera a que termine la pasada.'
const reject=error=>({receipt:{error}})

// La parcela y su cosecha cambian de manos juntas. La maquinaria, las
// existencias y el saldo pertenecen siempre a la cuenta del agricultor.
export async function setupSecano(users,match,clock=Date.now){
 const state={}
 const projection={name:1,navaOwned:1,navaFields:1}
 const rows=users.find({'navaOwned.0':{$exists:true}},{projection})
 for await(const row of rows)for(const plot of row.navaOwned)state[plot]={...row.navaFields[plot],owner:row.name}
 function publish(plot,field){
  state[plot]=field
  match.emit('navaField',{plot,field})
 }
 match.navaChanged=(plot,owner,field)=>publish(plot,{...field,owner})

 async function request(p,q,plot){
  if(!p.navaUnlocked)return {error:locked}
  const key=plot?.id,id=p.id
  const valid=()=>p.connected&&!match.duel&&!p.bot&&!p.team&&!p.dead&&!p.vehicle&&!p.copilot&&
   !p.cinematic&&!p.trading&&!p.jump&&!p.vy&&!p.vault&&!p.crossing&&!p.hunt&&!p.swing&&!p.kartTrial&&
   !match.missionFor(p)&&(!match.players||match.players.get(id)===p)&&p.navaUnlocked&&
   (plot?p.navaOwned?.includes(key)&&navaPlotAt(p.x,p.z)===plot:atJulesShop(p))
  const denied=plot?'Entra a pie en tu parcela para trabajar.':'Acércate a Jules a pie y sin encargos activos.'
  if(!valid())return {error:denied}
  const identity={_id:new ObjectId(id),'missions.nava.runs':{$gt:0}}
  const fields={name:1,navaGear:1,coins:1,navaWorkUntil:1,navaOp:1}
  const path='navaFields.'+key
  if(plot){
   identity.navaOwned=key
   fields[path]=1
  }
  const token=randomUUID()
  let operation
  const result=await match.publicCoins.board([id],async()=>{
   if(!operation&&!valid())return reject(denied)
   const row=await users.findOne(identity,{projection:fields})
   if(!row)return reject(plot?stale:locked)
   const now=clock()
   function reply(account,detail={}){
    const gear=normalizeGear(account.navaGear),coins=account.coins??0
    const receipt={gear,coins,now,...detail}
    if(plot)receipt.field={...account.navaFields[key],owner:account.name}
    return {coins:{[id]:coins},receipt}
   }
   function done(account){
    const snapshot=reply(account,operation)
    if(plot)publish(key,snapshot.receipt.field)
    return snapshot
   }
   // Una respuesta perdida tras escribir no debe volver a cobrar, gastar
   // semillas ni dejar al resto de jugadores con una parcela desactualizada.
   if(row.navaOp===token)return done(row)
   if(!valid())return reject(denied)
   if(q.action===undefined)return reply(row)
   const gear=normalizeGear(row.navaGear)
   const filter={...identity,'navaGear.rev':row.navaGear?.rev??null}
   const update={$set:{navaOp:token}}
   let plan
   if(plot){
    const field=row.navaFields[key]
    if(!Number.isSafeInteger(q.rev)||field.rev!==q.rev||gear.rev!==q.gearRev)return reply(row,{error:stale})
    filter[path+'.rev']=field.rev
    plan=cropChoices(plot,field,now,gear).find(c=>c.action===q.action&&c.choice===q.choice)
    if(!plan)return reply(row,{error:'Esa labor no está disponible todavía.'})
    if(plan.error)return reply(row,{error:plan.error})
    const next={...plan.field,rev:field.rev+1,since:now,tool:plan.action}
    if(plan.action==='sell'){
     next.buyerAt={x:p.x,z:p.z,yaw:Number.isFinite(p.yaw)?p.yaw:0}
    }else if(plan.action!=='feed'||plan.choice!=='none'){
     // La misma máquina no puede estar en dos parcelas durante una pasada,
     // aunque el dueño cambie de parcela, venda la finca o se reconecte.
     if(row.navaWorkUntil>now)return reply(row,{error:busy})
     filter.navaWorkUntil=row.navaWorkUntil??null
     update.$set.navaWorkUntil=now+next.passMs
     next.rowZ=p.z<plot.z+10?p.z+7:p.z-7
    }
    update.$set[path]=next
   }else{
    if(q.rev!==gear.rev)return reply(row,{error:stale})
    plan=shopOrder(gear,q)
    if(plan.error)return reply(row,{error:plan.error})
   }
   if(plan.gear)update.$set.navaGear=plan.gear
   const {amount,label}=plan
   if(amount){
    if(amount<0&&(row.coins??0)<-amount)return reply(row,{error:'No tienes monedas suficientes para esta compra.'})
    if(!Number.isSafeInteger((row.coins??0)+amount))return reply(row,{error:'Revisa tu saldo antes de continuar.'})
    filter.coins=amount<0?{$gte:-amount}:{$lte:Number.MAX_SAFE_INTEGER-amount}
    update.$inc={coins:amount}
    annotate(update,(plot?'La Nava · '+key:'Jules')+' · '+label,amount,now)
   }
   operation={amount,label}
   const updated=await users.findOneAndUpdate(filter,update,{projection:fields,returnDocument:'after'})
   if(!updated)return reject(stale)
   return done(updated)
  })
  if(plot&&!result.receipt.error&&['sow','harvest'].includes(q.action))match.publicCoins.work?.(p,q.action,20)
  return result.receipt
 }
 function work(p,q){
  const plot=navaPlotAt(p.x,p.z)
  if(!plot||plot.id!==q.plot)return {error:'Entra a pie en tu parcela para trabajar.'}
  return request(p,q,plot)
 }
 return {work,shop:(p,q)=>request(p,q),state}
}
